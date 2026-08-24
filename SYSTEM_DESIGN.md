# System Design Write-Up: Last-Mile Delivery Tracker

## 1. Rate Calculation Engine

The rate engine (`utils/rateCalculator.js`) is a single, pure function called identically from two places: `/orders/preview-charge` (read-only, shown to the customer before confirmation) and `/orders` (order creation). Routing both through one function guarantees the price a customer sees and confirms is exactly the price that gets billed — there is no separate "preview" calculation that could drift from the "real" one.

The computation runs in five steps. First, volumetric weight is derived from package dimensions as `(L × B × H) / 5000`, the standard courier-industry divisor. Second, billable weight is the maximum of actual weight, volumetric weight, and an admin-configurable floor (`minBillableWeightKg`) — this stops trivially small, dense packages from being billed near-zero. Third, the pickup and drop zones (resolved earlier by zone detection) are compared: equal zones mean an intra-zone shipment, unequal zones mean inter-zone, and each has its own per-kg rate. Fourth, the correct `RateCard` is selected by matching the order's `orderType` (B2B or B2C) — each type carries its own base charge, both zone rates, and its own COD surcharge structure (a flat fee plus a percentage of the subtotal). Fifth, if `paymentType` is COD, that surcharge is added to `baseCharge + weightCharge` to produce the total.

Every number here — base charge, both per-kg rates, the minimum billable weight, and the COD surcharge — lives in the `RateCard` collection and is edited entirely through the admin UI. Nothing is hardcoded in the calculation logic; adjusting B2C inter-zone pricing is a form submission, not a code change. If no active rate card exists for a requested order type, or a pincode resolves to no zone, the engine fails with a specific error rather than silently defaulting to zero or guessing.

## 2. Zone Detection Approach

Zones are admin-defined groupings of pincodes, stored as `Zone.pincodes[]`. Rather than any geocoding or distance calculation, zone resolution is a direct lookup: given a pickup or drop pincode, the system finds the one `Zone` document whose `pincodes` array contains it. This keeps detection O(1) at the database level (an indexed field lookup) and fully deterministic — there's no ambiguity about which zone an address falls into.

To keep that determinism guaranteed, the `addPincodes` endpoint rejects assigning a pincode to a zone if it's already present in a different zone. This means a pincode belongs to exactly one zone at all times, so zone lookups during order creation can never return multiple candidates or require a tie-breaking rule. The trade-off is that this approach is only as good as the admin's pincode-to-zone mapping — an unmapped pincode can't be shipped to until an admin adds it, treated as a deliberate configuration gap rather than a bug to silently work around.

## 3. Auto-Assignment Logic

Auto-assignment (`utils/autoAssign.js`) is zone-based rather than GPS/distance-based, by design choice for this build: it queries for delivery agents where `role` is `delivery_agent`, `agentProfile.isAvailable` is `true`, and the order's `pickupZone` is present in the agent's `agentProfile.servingZones[]`. Among all matches, the one with the lowest `agentProfile.activeOrderCount` is selected — a simple load-balancing rule that prevents one agent in a zone from being stacked with work while another sits idle.

`activeOrderCount` is the piece that keeps this logic honest over time: it increments on every assignment (manual or automatic) and decrements the moment an order reaches a terminal status (`Delivered` or `Failed`), so it always reflects real current workload, not just historical assignment count. If no agent matches — no one available, or no one covering that zone — the endpoint returns a clear `409` response rather than assigning cross-zone or leaving the order in a silently-broken unassigned state; the admin sees exactly why assignment failed and can either add zone coverage or assign manually.

Agents themselves only enter this pool once an admin has approved their application (a request → review → provision flow, rather than open self-registration) and been given serving zones — keeping the assignment pool trustworthy by construction, not just by runtime filtering.

## 4. Failed Delivery Handling

When an order is marked `Failed` (by the assigned agent, or an admin override), it enters a terminal state as far as the standard agent-driven lifecycle is concerned — an agent cannot move a `Failed` order forward themselves. The customer is immediately emailed and sees a reschedule option on their tracking page.

Rescheduling is a customer-initiated action: they submit a new delivery date and optional reason. This sets `order.reschedule` metadata, transitions `currentStatus` to `Rescheduled`, and writes a new `TrackingHistory` entry attributed to the customer. The system then immediately re-runs the exact same zone-based auto-assignment logic used at order creation, attempting to hand the rescheduled order to a fresh available agent in the same pickup zone — logged as a separate `system`-actor history entry so it's clear the reassignment was automatic, not manual. If no agent is currently free, the order remains correctly flagged `Rescheduled` and unassigned, visible to admin for manual intervention, rather than blocking the customer's reschedule request. From
`Rescheduled`, the newly assigned agent's valid next step is `Picked Up`, re-entering the normal status lifecycle for a second delivery attempt.

Note the order record itself is never destroyed by this flow, or by any non-admin action — deletion of an `Order` document is restricted to the admin role alone, keeping the append-only `TrackingHistory` audit trail meaningful for every order that ever existed in the system.