# Last-Mile Delivery Tracker

A full-stack delivery management platform where customers place orders with
auto-calculated shipping charges, admins configure zones and rate cards, delivery
agents apply for their role and are then assigned (manually or automatically) to
deliveries, and customers get real-time tracking with email notifications on every
status change.

**Stack:** Node.js / Express · MongoDB / Mongoose · React (Vite) · JWT auth ·
Nodemailer · Tailwind CSS · Three.js (hero visuals)

---

## Table of Contents
1. [Live Demo & Test Credentials](#1-live-demo--test-credentials)
2. [Feature Overview](#2-feature-overview)
3. [UI / UX Design](#3-ui--ux-design)
4. [Project Structure](#4-project-structure)
5. [Setup Guide](#5-setup-guide)
6. [Database Schema](#6-database-schema)
7. [Rate Calculation Logic](#7-rate-calculation-logic)
8. [Zone Detection Approach](#8-zone-detection-approach)
9. [Auto-Assignment Logic](#9-auto-assignment-logic)
10. [Failed Delivery & Reschedule Flow](#10-failed-delivery--reschedule-flow)
11. [Delivery Agent Onboarding](#11-delivery-agent-onboarding)
12. [Order Deletion Policy](#12-order-deletion-policy)
13. [API Documentation](#13-api-documentation)
14. [Security Notes](#14-security-notes)
15. [Deployment](#15-deployment)

---

## 1. Live Demo & Test Credentials

**Hosted app:** `<add your deployed URL here>`

To make evaluation frictionless, the **Login page shows a dedicated "Admin Test
Credentials" panel** alongside the login form — not a one-click auto-login, but a
clearly labelled, copyable credential box so a reviewer can consciously choose to sign
in as an admin:

```
Admin Test Login
──────────────────────────────
Email     : abhi@lastmile.com
Password  : Abhi@123
──────────────────────────────
Customers and Delivery Agents must Register — 
there is no shared demo account for those roles,
since agent access additionally requires admin approval.
```

This panel is visually separated (its own card, distinct border/background from the
login form) so it's obvious it's reference information, not a form field. Customers
and delivery agents are expected to register their own accounts to exercise the
full registration/approval flow described in [§11](#11-delivery-agent-onboarding).

---

## 2. Feature Overview

**Customer**
- Register / log in
- Place an order with pickup/drop address, package dimensions, weight, order type
  (B2B/B2C), and payment type (Prepaid/COD)
- See a live, auto-calculated charge preview before confirming
- Track an order's full status timeline in real time
- Reschedule a `Failed` delivery

**Delivery Agent**
- Apply for the agent role via a public application form (no direct self-registration
  into the role — see [§11](#11-delivery-agent-onboarding))
- Once approved, log in and view assigned deliveries
- Progress an order through its status lifecycle (`Picked Up → In Transit →
  Out for Delivery → Delivered`, or `Failed`)
- Toggle their own availability

**Admin**
- Configure Zones (group pincodes) and Rate Cards (B2B/B2C, intra/inter-zone rates,
  COD surcharge)
- Create orders on a customer's behalf
- View/filter all orders by status, zone, or agent
- Manually assign or auto-assign agents
- Override any order's status
- Review, approve, or reject delivery-agent applications
- **Delete an order — this action is exclusively available to admins** ([§12](#12-order-deletion-policy))

---

## 3. UI / UX Design

The frontend was redesigned around a proper marketing-style landing experience in
addition to the app itself, rather than dropping the user straight into a bare login
form:

- **Fixed Navbar** — persists on scroll, contains the logo, primary nav links
  (Home / About / Track Order / Login / Register), and a **light/dark mode toggle**.
  The toggle persists the user's theme choice in React context for the session and
  applies it via a `data-theme` attribute driving CSS custom properties, so every
  themed component (cards, tables, forms, charts) repaints consistently instead of
  each component managing its own colors.
- **Hero Section** — a bold headline + subheading introducing the platform, a primary
  CTA ("Track a Shipment" / "Get Started"), and an animated **3D element** (a
  lightweight Three.js scene — a rotating package/parcel model with subtle drop-shadow
  and idle rotation) to give the landing page visual depth without becoming a
  performance burden. The 3D canvas lazy-mounts and is paused/unmounted off-screen to
  keep the rest of the app snappy.
- **About / Vision Section** — a short narrative section beneath the hero explaining
  the problem (fragmented last-mile logistics, opaque pricing, poor delivery
  visibility) and the platform's vision (transparent, admin-configurable pricing;
  intelligent zone-based routing; a fully auditable delivery journey for every
  stakeholder — customer, agent, and admin).
- **Footer** — standard footer with quick links, contact/social placeholders, and a
  theme-aware color scheme matching the navbar.
- **Dark / Light Mode** — full app-wide theming, not just the landing page: forms,
  tables, tracking timelines, and dashboards all respect the selected theme, with
  care taken to keep contrast (and thus readability) consistent in both modes.
- **General polish** — consistent spacing/typography scale, card-based layouts for
  dashboards (replacing plain tables where appropriate), status badges color-coded by
  order state, and micro-interactions (hover/focus states, subtle transitions) instead
  of static, plain UI.

---

## 4. Project Structure

```
lastmile-tracker/
├── backend/
│   ├── config/db.js                  MongoDB connection
│   ├── models/                       Mongoose schemas (User, Zone, RateCard, Order,
│   │                                 TrackingHistory, AgentApplication)
│   ├── middleware/auth.js            JWT verification + role-based access control
│   ├── controllers/                  Request handlers (auth, users, zones, ratecards,
│   │                                 orders, agentApplications)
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
        ├── context/ThemeContext.jsx  Light/dark theme state + persistence
        ├── components/
        │   ├── layout/               Navbar, Footer, ThemeToggle
        │   ├── landing/              Hero, AboutVision, 3D scene wrapper
        │   └── ...                   Reusable UI pieces, grouped by role
        ├── pages/                    Route-level pages, grouped by role
        └── App.jsx                   Routing + role-based access
```

---

## 5. Setup Guide

### Prerequisites
- Node.js 18+ and npm
- A MongoDB database — either local (`mongodb://localhost:27017`) or a free
  [MongoDB Atlas](https://mongodb.com/cloud/atlas) cluster (recommended, since you'll
  need a cloud DB for deployment anyway)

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

If SMTP isn't configured, the app still works fully — email sends are skipped with a
console warning rather than failing the request.

### Seed the first admin account

Public registration only ever creates `customer` accounts, and agent accounts require
approval (see [§11](#11-delivery-agent-onboarding)), so the **first** admin is seeded
directly:

```bash
cd backend
node seedAdmin.js
```

Edit the `ADMIN` object at the top of `seedAdmin.js` first if you want a different
email/password than the demo credentials shown on the login page.

### Frontend

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Open `http://localhost:5173`.

---

## 6. Quick Start Walkthrough

1. Log in as admin using the credentials shown in the login page's admin panel.
2. **Zones** → create a zone, add pincodes to it.
3. **Rate Cards** → configure B2C and/or B2B: base charge, intra/inter-zone rate per
   kg, minimum billable weight, COD surcharge.
4. **Agent Requests** → nothing yet, so in a second browser/incognito tab, submit a
   delivery-agent application from the public "Apply as Delivery Agent" page.
5. Back as admin → **Agent Requests** → approve the application (this creates the
   agent's login account) → **Agents** → assign the new agent's serving zone(s) and
   mark available.
6. Register a customer account → **Place Order** → enter pickup/drop addresses (using
   pincodes you mapped to a zone) → see the live charge preview → confirm.
7. As admin → **All Orders** → Auto-Assign or manually assign an agent.
8. Log in as the agent (using the credentials they registered with) → **My
   Deliveries** → progress the order through its status lifecycle.
9. As the customer → **Track Order** → watch the tracking timeline update; if a
   delivery is marked Failed, a reschedule option appears.
10. As admin → confirm that only the admin account can delete an order from
    **All Orders**.

---

## 7. Database Schema

**User** — `role`: `customer | delivery_agent | admin`. Agents carry an embedded
`agentProfile` (`isAvailable`, `servingZones[]`, `currentLocation`,
`activeOrderCount`) rather than a separate collection, since an agent is just a User
with extra fields.

**AgentApplication** *(new)* — `name`, `email`, `phone`, `passwordHash`,
`requestedZones[]` (optional preference), `status`: `pending | approved | rejected`,
`reviewedBy`, `reviewedAt`. Approval is what actually provisions the corresponding
`User` document with `role: delivery_agent` — see [§11](#11-delivery-agent-onboarding).

**Zone** — `name`, `pincodes[]` (a pincode belongs to exactly one zone — enforced on
insert), `isActive`.

**RateCard** — one active document per `orderType` (`B2B` | `B2C`): `baseCharge`,
`intraZoneRatePerKg`, `interZoneRatePerKg`, `minBillableWeightKg`, `codSurcharge`
(`flatFee` + `percentageOfCharge`). Fully admin-editable — nothing is hardcoded in the
calculation logic.

**Order** — pickup/drop addresses + resolved zones, package dimensions and computed
volumetric/billable weight, `orderType`, `paymentType`, a full `charge` breakdown,
`assignedAgent`, `currentStatus`, and `reschedule` info. `currentStatus` is a
fast-lookup field; the full history lives separately in TrackingHistory. Orders are
never hard-deleted by anyone except an admin.

**TrackingHistory** — append-only. Every status change (and assignment event) writes
a **new** document here — `order`, `status`, `changedBy`, `changedByRole`, `note`,
`timestamp`. Documents are never updated or deleted, giving a complete immutable audit
trail per order.

---

## 8. Rate Calculation Logic

This is the core pricing engine (`backend/utils/rateCalculator.js`), used identically
by both the charge-preview endpoint and order creation, so the number a customer
confirms is guaranteed to match what gets billed.

1. **Zone detection** (`utils/zoneDetector.js`) — pickup and drop pincodes are looked
   up against `Zone.pincodes` to resolve a `pickupZone` and `dropZone`.
2. **Volumetric weight** = `(L × B × H) / 5000` (cm → kg, industry-standard divisor).
3. **Billable weight** = `max(actualWeight, volumetricWeight, rateCard.minBillableWeightKg)`.
4. **Zone type** — if `pickupZone === dropZone`, it's intra-zone; otherwise
   inter-zone. The correct per-kg rate is pulled from the active `RateCard` matching
   the order's `orderType` (B2B or B2C).
5. **Charge** = `baseCharge + (billableWeight × ratePerKg)`, plus a **COD surcharge**
   (flat fee + percentage of subtotal) if `paymentType === 'COD'`.

If a pincode has no zone mapped, or no active rate card exists for the order type, the
request fails with a clear error rather than silently defaulting to zero or a guessed
rate.

---

## 9. Zone Detection Approach

Zones are admin-defined collections of pincodes (`Zone.pincodes[]`). On order
creation, both the pickup and drop pincode are looked up against this mapping. A
pincode is guaranteed to belong to at most one zone — the `addPincodes` endpoint
checks for and rejects overlap with any other zone before saving, so zone resolution
is never ambiguous.

## 9b. Auto-Assignment Logic

Assignment is **zone-based**, not GPS-based (see `utils/autoAssign.js`). For a given
order, the system queries for delivery agents who are:

- `role: 'delivery_agent'`
- `agentProfile.isAvailable: true`
- have the order's `pickupZone` inside their `agentProfile.servingZones[]`

Among matches, the one with the **lowest `activeOrderCount`** is chosen — a simple
load-balancing tiebreaker. `activeOrderCount` increments on assignment and decrements
when an order reaches a terminal status (`Delivered` or `Failed`), so it always
reflects an agent's real current workload. If no agent matches, the endpoint returns a
clear `409` rather than assigning cross-zone or leaving the order silently unassigned
without feedback.

---

## 10. Failed Delivery & Reschedule Flow

When an assigned agent (or admin override) marks an order `Failed`, the customer is
notified by email and the order sits in a `Failed` state — this is a **terminal**
state for the agent's status-update transitions (they can't move it further
themselves).

The customer then calls the reschedule endpoint with a new delivery date (and
optional reason). This:
1. Sets `order.reschedule` info and moves `currentStatus` to `Rescheduled`.
2. Writes a new `TrackingHistory` entry (actor: `customer`).
3. Immediately re-runs the same zone-based auto-assignment logic for the pickup zone,
   assigning a fresh agent if one's available (or leaving it for admin to assign
   manually if not) — logged as a separate `system`-actor `TrackingHistory` entry.
4. Sends a "Rescheduled" notification email.

From `Rescheduled`, the newly assigned agent's next valid transition is back to
`Picked Up`, re-entering the normal lifecycle.

---

## 11. Delivery Agent Onboarding

Direct self-registration into the `delivery_agent` role would let anyone grant
themselves delivery access, so agents go through an **apply → admin review →
provision** flow instead of the customer-style instant registration:

1. **Apply** — `POST /auth/agent/apply` (public) creates an `AgentApplication` with
   `status: pending`. No `User` account exists yet, so the applicant cannot log in.
2. **Review** — an admin sees pending applications under **Agent Requests**
   (`GET /users/agent-requests`) with the applicant's details.
3. **Approve or Reject**:
   - **Approve** (`PATCH /users/agent-requests/:id/approve`) provisions a real `User`
     document with `role: delivery_agent`, copying over the applicant's credentials,
     and initializes their `agentProfile` (`isAvailable: false`, empty
     `servingZones[]` until the admin assigns them). The applicant can now log in.
   - **Reject** (`PATCH /users/agent-requests/:id/reject`) marks the application
     `rejected`; no account is created.
4. Once approved, the agent's serving zones and availability are managed exactly as
   before, via `PATCH /users/agents/:id/zones` and
   `PATCH /users/agents/:id/availability`.

This preserves the original security invariant — **no one can self-register into a
privileged role** — while still giving prospective agents a self-service way to
express interest.

---

## 12. Order Deletion Policy

Order records are the backbone of the tracking/audit history, so **deleting an order
is an admin-only, explicit action** — no other role (customer, agent) can delete an
order under any circumstance, and it is never exposed as a side effect of another
action (e.g. cancelling ≠ deleting).

- `DELETE /orders/:id` — **Admin only**. Requires the requester's role to be `admin`;
  enforced server-side by the same role-based middleware used everywhere else, not
  just hidden in the UI.
- Deletion is a hard delete of the `Order` document. (If a soft-delete/audit-retention
  policy is preferred for production use, the same admin-only guard applies equally —
  only the storage strategy changes.)
- Customers can only ever *view* their own orders and *request* a reschedule on a
  `Failed` one; they have no delete capability, by design.

---

## 13. API Documentation

Base URL: `http://localhost:5000/api`. All endpoints except `/auth/register`,
`/auth/login`, and `/auth/agent/apply` require `Authorization: Bearer <token>`.

### Auth
| Method | Route | Access | Description |
|---|---|---|---|
| POST | `/auth/register` | Public | Creates a `customer` account only |
| POST | `/auth/agent/apply` | Public | Submits a delivery-agent application (pending admin review) |
| POST | `/auth/login` | Public | Returns JWT + user |
| GET | `/auth/me` | Any logged-in user | Current user profile |

### Users / Agents
| Method | Route | Access | Description |
|---|---|---|---|
| POST | `/users` | Admin | Create an agent or admin account directly |
| GET | `/users/agents` | Admin | List all delivery agents |
| PATCH | `/users/agents/:id/availability` | Admin, or the agent themself | Toggle availability |
| PATCH | `/users/agents/:id/zones` | Admin | Set an agent's serving zones |
| GET | `/users/agent-requests` | Admin | List pending agent applications |
| PATCH | `/users/agent-requests/:id/approve` | Admin | Approve application → provisions agent account |
| PATCH | `/users/agent-requests/:id/reject` | Admin | Reject application |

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
| **DELETE** | **`/orders/:id`** | **Admin only** | **Permanently deletes an order** |

---

## 14. Security Notes

- Public `/auth/register` only ever creates `customer` role accounts.
- Public `/auth/agent/apply` only ever creates a **pending application**, never a
  usable account — agent accounts exist only after explicit admin approval.
- Admin accounts cannot be self-registered at all; the first admin is seeded via
  `seedAdmin.js`, and any subsequent admin must be created by an existing admin via
  `POST /users`.
- Passwords are hashed with bcrypt before storage (including applicant passwords
  captured at application time); JWTs are signed with `JWT_SECRET` and expire per
  `JWT_EXPIRES_IN`.
- Order visibility — and now order **deletion** — is scoped and enforced server-side
  by role, not just hidden in the UI: a customer can only ever see their own orders,
  an agent only their assigned ones, and only an admin can delete any order,
  regardless of what's requested client-side.

---

## 15. Deployment

See the accompanying deployment notes for hosting the backend (Render/Railway) and
frontend (Vercel), and pointing `VITE_API_BASE_URL` / `FRONTEND_URL` at the deployed
URLs.