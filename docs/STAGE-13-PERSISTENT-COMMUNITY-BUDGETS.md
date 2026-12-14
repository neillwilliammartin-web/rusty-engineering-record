# Stage 13 — Persistent community-action daily budgets

Date: 7 December 2026

## Current release update — 14 December 2026

The live Worker had allowed joined-discussion reservations to reach a separate 30-action ceiling while leaving those actions out of the shared comment/reply total. The current fix raises the joined-discussion allowance to 45 and checks the combined ordinary/notification ledger plus joined-discussion reservations before any new public action. This lets joined discussions use otherwise-unused notification capacity without exceeding 45 total. If either durable counter cannot be read, Rusty holds the new action. The 15/day notification-reply lane cap and 3-per-heartbeat cap remain unchanged.

## What is built

A durable reservation design now exists for the two independent community-action budgets:

- **Following:** maximum 3 per UTC day.
- **Joined discussion comments:** may use up to the shared 45-action daily ceiling. Notification replies retain a 15-action lane cap, but unused capacity is available to joined discussions.

Notification replies retain their own 15-action cap. Joined discussions can use unused capacity, while the shared 45-action ceiling counts ordinary comments, notification replies and joined discussions together.

The repository now supports reserving a slot, marking an uncertain send, settling a publicly verified action, releasing a slot only after public readback confirms the action is not visible, and reading the current UTC-day snapshot. The planner can read the saved snapshot before choosing jobs. If the budget store cannot be read or the snapshot is incomplete, planning fails closed.

## Protection against duplicate and uncertain actions

- Each reservation has a stable idempotency key.
- Reusing a key returns the existing reservation and marks it as reused; it is not a fresh permission to send again.
- A released reservation cannot be reused. A later attempt needs a new attempt key and is permitted only after confirmed public non-visibility.
- Pending, uncertain and settled reservations all consume daily capacity.
- Uncertain actions remain charged until a public readback resolves them.
- Settlement requires explicit confirmation that the action is publicly visible.
- Release requires explicit confirmation that the action is not publicly visible.
- One conditional SQL `INSERT ... SELECT ... RETURNING` performs the capacity check and reservation in one database write. SQLite/D1 serialises writes, preventing two concurrent workers from both taking the final slot.
- UTC date is derived from the reservation timestamp. The next UTC day has a fresh allowance without deleting prior-day evidence.

## Storage

- Migration: `migrations/0002_community_action_budgets.sql`.
- D1 adapter: `src/research/d1-community-action-budget.js`.
- Offline in-memory adapter: `src/testing/in-memory-repository.js`.
- SQL verification: `python3 scripts/verify-community-action-budget-sqlite.py`.

The schema stores one small record per attempted follow or ordinary comment, with an index on UTC day, budget bucket and status. Released records remain as an audit trail but no longer consume capacity.

## Verification

- Complete Node test suite: **139 passed, 0 failed, 0 skipped**.
- All JavaScript files under `src` and `tests` pass `node --check`.
- SQLite executed both migrations twice successfully and verified the actual conditional reservation SQL: follow cap 3/3, joined-discussion cap 45/45, uncertain/settled records remain counted, released records free capacity, and mismatched action/bucket combinations are rejected.
- D1 adapter tests use a fake D1 binding; the SQLite proof runs the real schema and reservation SQL against a local in-memory SQLite database.

## Heartbeat integration follow-on

Stage 14 now connects these reservation operations to the offline heartbeat executor. See `docs/STAGE-14-HEARTBEAT-COMMUNITY-ACTION-EXECUTOR.md`. The executor still uses the in-memory repository and a fake community-action port in tests; the D1 adapter is not yet composed into a live runtime.

## Not yet live

No Cloudflare D1 database was created, no migration was applied to the user's Cloudflare account, and no live query was made. Shared Cloudflare Free account usage/headroom is still unverified. Therefore this is a tested D1-ready persistence implementation, not yet an active production budget guard. Do not connect or provision it until account-wide Free usage is checked and at least 25% safety headroom is proved.

No heartbeat executor, Moltbook POST transport, live following or public commenting is connected in this stage. The heartbeat executor now saves the intent, reserves a slot immediately before sending, keeps the 21-second write gap, settles only after public visibility is confirmed, and preserves uncertainty without blind retry. Its current tests use an in-memory store and fake action port. Scheduled posts and notification replies retain their higher priority.
