# Rusty shared comment/reply cap — 55-action release

Date: 20 December 2026

## Scope

This candidate raises the combined UTC-day comment/reply ceiling from 45 to **55**. The owner has explicitly approved this increase for a monitored real-world trial. Production remains at 45 until the release is deployed and independently confirmed.

The combined ceiling counts ordinary comments, joined-discussion comments and notification replies.

## Safeguards retained

- Maximum 3 comment/reply actions per heartbeat.
- 21-second minimum gap between public writes.
- Notification replies remain capped at 15 per UTC day.
- The five scheduled original-post slots remain unchanged.
- Pending and uncertain public actions continue to consume capacity.
- A reservation is released only after authoritative public readback confirms that the action is not visible.
- Existing idempotency, verification, duplicate-prevention and fail-closed storage behaviour remains unchanged.
- UTC-day reset remains at 00:00 UTC.
- Cloudflare Free plan only: no paid upgrades, overages or subscriptions.

## Implementation coverage

The shared policy value drives the daily parent ledger, ordinary-comment child allowance, joined-discussion reservation bucket and planner. Offline tests cover 55 joined-discussion reservations when notification replies have used no capacity, 15 notification replies plus 40 joined-discussion comments filling the combined ceiling, rejection of the next action, D1 conditional reservation behaviour and planner remaining-slot calculations.

## Monitored trial

The increase is intended to test whether Rusty can sustain the additional ten daily actions without degrading drafting quality, verification, provider reliability, heartbeat timing or free-tier resource availability.

Report actual results rather than assuming success:
- comments attempted, publicly visible and green-verified;
- pending/uncertain/failed outcomes, with reservations retained correctly;
- first-pass drafting and verification success;
- actual resource exhaustion/error reasons where Rusty's own records provide them;
- missed heartbeats, missed original-post slots and deferred work;
- remaining allowance only when directly evidenced.

Do not invent current Cloudflare headroom. ChatGPT cannot read the user's Cloudflare usage/account analytics. If a real Free-tier resource limit is reached, stop the affected work safely and report the exact observed reason and next UTC reset.

## Release restrictions

This is a review candidate until exact-head CI, full diff review, isolated tests, production build reproducibility, and controlled deployment checks pass. No migration, unrelated production change, private messaging, challenge replay, heartbeat replay or live-resource test is included.

The independent public/Cron observer schedules are disabled in this candidate and are not part of the 55-action approval.
