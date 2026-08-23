# Last-Mile Delivery Tracker

A full-stack delivery management platform where customers place orders with auto-calculated
shipping charges, admins configure zones and rate cards, agents are assigned (manually or
automatically) to deliveries, and customers get real-time tracking with email notifications
on every status change.

**Stack:** Node.js / Express · MongoDB / Mongoose · React (Vite) · JWT auth · Nodemailer

---

## 1. Project Structure

```
lastmile-tracker/
├── backend/
│   ├── config/db.js                  MongoDB connection
│   ├── models/                       Mongoose schemas (User, Zone, RateCard, Order, TrackingHistory)
│   ├── middleware/auth.js            JWT verification + role-based access control
│   ├── controllers/                  Request handlers (auth, users, zones, ratecards, orders)
│   ├── routes/                       Express route definitions
│   ├── utils/                        Business logic: rate calculator, zone detector,
│   │                                 auto-assignment, email notifications
│   ├── seedAdmin.js                  One-off script to create the first admin account
│   ├── .env.example
│   └── server.js                     Entry point
└── frontend/
    └── src/
        ├── api/axiosClient.js        Axios instance with JWT auto-attached
        ├── context/AuthContext.jsx   Login state, persisted via localStorage
        ├── components/               Reusable UI pieces, grouped by role
        ├── pages/                    Route-level pages, grouped by role
        └── App.jsx                   Routing + role-based access
```

---

## 2. Setup Guide

### Prerequisites
- Node.js 18+ and npm
- A MongoDB database — either local (`mongodb://localhost:27017`) or a free
  [MongoDB Atlas](https://mongodb.com/cloud/atlas) cluster (recommended, since you'll need
  a cloud DB for deployment anyway)

### Backend

```bash
cd backend
npm install
cp .env.example .env
# edit .env with your own MONGO_URI, JWT_SECRET, and SMTP credentials (see below)
node server.js
```

You should see:
```
Server running on port 5000
MongoDB connected: <host>
```

**Environment variables** (`backend/.env`):

| Variable | Description |
|---|---|
| `PORT` | Backend server port (default 5000) |
| `MONGO_URI` | MongoDB connection string |
| `JWT_SECRET` | Random secret for signing JWTs — generate with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
| `JWT_EXPIRES_IN` | Token lifetime, e.g. `7d` |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASS` | SMTP credentials for email notifications (any free provider — Gmail App Password, Brevo, Mailtrap) |
| `EMAIL_FROM` | Sender name/address shown on outgoing emails |
| `FRONTEND_URL` | Your frontend's origin, for CORS/reference |

If SMTP isn't configured, the app still works fully — email sends are skipped with a console
warning rather than failing the request.

### Seed the first admin account

Public registration only creates `customer` accounts (by design — see Security Notes below).
To create your first admin:

```bash
cd backend
node seedAdmin.js
```

Edit the `ADMIN` object at the top of `seedAdmin.js` first if you want a different
email/password than the default. Delivery agents are created afterwards by the admin,
through the Agents page in the app.

### Frontend

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Open `http://localhost:5173`.

---

## 3. Quick Start Walkthrough

1. Log in as admin (from `seedAdmin.js`)
2. **Zones** → create a zone, add pincodes to it
3. **Rate Cards** → configure B2C and/or B2B: base charge, intra/inter-zone rate per kg,
   minimum billable weight, COD surcharge
4. **Agents** → create a delivery agent, assign them to serving zone(s), mark available
5. Register a customer account → **Place Order** → enter pickup/drop addresses (using
   pincodes you mapped to a zone) → see the live charge preview → confirm
6. As admin → **All Orders** → Auto-Assign or manually assign an agent
7. Log in as the agent → **My Deliveries** → progress the order through its status lifecycle
8. As the customer → **Track Order** → watch the tracking timeline update; if a delivery
   is marked Failed, a reschedule option appears

---

## 4. Database Schema

**User** — `role`: `customer | delivery_agent | admin`. Agents carry an embedded
`agentProfile` (`isAvailable`, `servingZones[]`, `currentLocation`, `activeOrderCount`)
rather than a separate collection, since an agent is just a User with extra fields.

**Zone** — `name`, `pincodes[]` (a pincode belongs to exactly one zone — enforced on
insert), `isActive`.

**RateCard** — one active document per `orderType` (`B2B` | `B2C`): `baseCharge`,
`intraZoneRatePerKg`, `interZoneRatePerKg`, `minBillableWeightKg`, `codSurcharge`
(`flatFee` + `percentageOfCharge`). Fully admin-editable — nothing is hardcoded in the
calculation logic.

**Order** — pickup/drop addresses + resolved zones, package dimensions and computed
volumetric/billable weight, `orderType`, `paymentType`, a full `charge` breakdown,
`assignedAgent`, `currentStatus`, and `reschedule` info. `currentStatus` is a fast-lookup
field; the full history lives separately in TrackingHistory.

**TrackingHistory** — append-only. Every status change (and assignment event) writes a
**new** document here — `order`, `status`, `changedBy`, `changedByRole`, `note`,
`timestamp`. Documents are never updated or deleted, giving a complete immutable audit
trail per order.

---

## 5. Rate Calculation Logic

This is the core pricing engine (`backend/utils/rateCalculator.js`), used identically by
both the charge-preview endpoint and order creation, so the number a customer confirms is
guaranteed to match what gets billed.

1. **Zone detection** (`utils/zoneDetector.js`) — pickup and drop pincodes are looked up
   against `Zone.pincodes` to resolve a `pickupZone` and `dropZone`.
2. **Volumetric weight** = `(L × B × H) / 5000` (cm → kg, industry-standard divisor).
3. **Billable weight** = `max(actualWeight, volumetricWeight, rateCard.minBillableWeightKg)`.
4. **Zone type** — if `pickupZone === dropZone`, it's intra-zone; otherwise inter-zone.
   The correct per-kg rate is pulled from the active `RateCard` matching the order's
   `orderType` (B2B or B2C).
5. **Charge** = `baseCharge + (billableWeight × ratePerKg)`, plus a **COD surcharge**
   (flat fee + percentage of subtotal) if `paymentType === 'COD'`.

If a pincode has no zone mapped, or no active rate card exists for the order type, the
request fails with a clear error rather than silently defaulting to zero or a guessed rate.

---

## 6. Zone Detection Approach

Zones are admin-defined collections of pincodes (`Zone.pincodes[]`). On order creation,
both the pickup and drop pincode are looked up against this mapping. A pincode is
guaranteed to belong to at most one zone — the `addPincodes` endpoint checks for and
rejects overlap with any other zone before saving, so zone resolution is never ambiguous.

## 7. Auto-Assignment Logic

Assignment is **zone-based**, not GPS-based (see `utils/autoAssign.js`). For a given
order, the system queries for delivery agents who are:

- `role: 'delivery_agent'`
- `agentProfile.isAvailable: true`
- have the order's `pickupZone` inside their `agentProfile.servingZones[]`

Among matches, the one with the **lowest `activeOrderCount`** is chosen — a simple
load-balancing tiebreaker. `activeOrderCount` increments on assignment and decrements
when an order reaches a terminal status (`Delivered` or `Failed`), so it always reflects
an agent's real current workload. If no agent matches, the endpoint returns a clear `409`
rather than assigning cross-zone or leaving the order silently unassigned without
feedback.

## 8. Failed Delivery Handling

When an assigned agent (or admin override) marks an order `Failed`, the customer is
notified by email and the order sits in a `Failed` state — this is a **terminal** state
for the agent's status-update transitions (they can't move it further themselves).

The customer then calls the reschedule endpoint with a new delivery date (and optional
reason). This:
1. Sets `order.reschedule` info and moves `currentStatus` to `Rescheduled`
2. Writes a new `TrackingHistory` entry (actor: `customer`)
3. Immediately re-runs the same zone-based auto-assignment logic for the pickup zone,
   assigning a fresh agent if one's available (or leaving it for admin to assign manually
   if not) — logged as a separate `system`-actor `TrackingHistory` entry
4. Sends a "Rescheduled" notification email

From `Rescheduled`, the newly assigned agent's next valid transition is back to
`Picked Up`, re-entering the normal lifecycle.

---

## 9. API Documentation

Base URL: `http://localhost:5000/api`. All endpoints except `/auth/register` and
`/auth/login` require `Authorization: Bearer <token>`.

### Auth
| Method | Route | Access | Description |
|---|---|---|---|
| POST | `/auth/register` | Public | Creates a `customer` account only |
| POST | `/auth/login` | Public | Returns JWT + user |
| GET | `/auth/me` | Any logged-in user | Current user profile |

### Users / Agents
| Method | Route | Access | Description |
|---|---|---|---|
| POST | `/users` | Admin | Create an agent or admin account |
| GET | `/users/agents` | Admin | List all delivery agents |
| PATCH | `/users/agents/:id/availability` | Admin, or the agent themself | Toggle availability |
| PATCH | `/users/agents/:id/zones` | Admin | Set an agent's serving zones |

### Zones
| Method | Route | Access | Description |
|---|---|---|---|
| POST | `/zones` | Admin | Create a zone |
| GET | `/zones` | Any logged-in user | List active zones |
| GET | `/zones/:id` | Any logged-in user | Get one zone |
| PUT | `/zones/:id` | Admin | Update a zone |
| POST | `/zones/:id/pincodes` | Admin | Add pincodes to a zone |
| DELETE | `/zones/:id` | Admin | Soft-delete a zone |

### Rate Cards
| Method | Route | Access | Description |
|---|---|---|---|
| POST | `/ratecards` | Admin | Create/update (upsert) a rate card by order type |
| GET | `/ratecards` | Admin | List all rate cards |
| GET | `/ratecards/:orderType` | Admin | Get one rate card |

### Orders
| Method | Route | Access | Description |
|---|---|---|---|
| POST | `/orders/preview-charge` | Customer, Admin | Compute charge without creating an order |
| POST | `/orders` | Customer, Admin | Create an order |
| GET | `/orders` | Role-scoped | List orders (own for customer, assigned for agent, all + filterable for admin via `?status=&zone=&agent=`) |
| GET | `/orders/:id` | Owner/assigned agent/admin | Order details + full tracking history |
| PATCH | `/orders/:id/assign` | Admin | Manually assign an agent, `{ agentId }` |
| PATCH | `/orders/:id/auto-assign` | Admin | Trigger zone-based auto-assignment |
| PATCH | `/orders/:id/status` | Assigned agent (lifecycle-constrained), Admin (override) | `{ status, note }` |
| PATCH | `/orders/:id/reschedule` | Customer | `{ newDeliveryDate, reason }`, only valid when order is `Failed` |

---

## 10. Security Notes

- Public `/auth/register` only ever creates `customer` role accounts. Admin and agent
  accounts must be created by an existing admin via `/api/users` — prevents anyone from
  self-registering into a privileged role.
- Passwords are hashed with bcrypt before storage; JWTs are signed with `JWT_SECRET` and
  expire per `JWT_EXPIRES_IN`.
- Order visibility is scoped server-side by role — a customer can only ever see their own
  orders, an agent only their assigned ones, regardless of what's requested client-side.

---

## 11. Deployment

See the accompanying deployment notes for hosting the backend (Render/Railway) and
frontend (Vercel), and pointing `VITE_API_BASE_URL` / `FRONTEND_URL` at the deployed URLs.