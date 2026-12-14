# Stage 13 — Persistent community-action daily budgets

Date: 7 December 2026

## Current release update — 14 December 2026

Live D1 evidence from the 14 December 2026 17:15 heartbeat showed 30 joined-discussion reservations while the shared comment/reply counter showed only 1. The production Worker was therefore enforcing two separate ledgers instead of one shared 45-action ceiling. This release candidate removes that gap: joined discussions can use spare capacity, while an atomic D1 reservation check combines the ordinary/notification ledger with joined-discussion reservations and blocks action 46. It also checks the combined balance before spending AI on new discussion drafts. If either durable counter cannot be read, new joined-discussion work is held safely. The notification-reply lane cap of 15, the 3-per-heartbeat cap and the 21-second public-write gap remain unchanged. This candidate is not yet deployed to production.

## What is built

A durable reservation design now exists for the two independent community-action budgets:

- **Following:** maximum 3 per UTC day.
- **Joined discussion comments:** may use any remaining space within the shared 45-action daily ceiling. Notification replies retain a 15-action lane cap, but unused capacity is available to joined discussions.

Notification replies retain their own 15-action cap. Joined discussions can use unused capacity, while the shared 45-action ceiling counts ordinary comments, notification replies and joined discussions together.

The repository supports reserving a slot, marking an uncertain send, settling a publicly verified action, releasing a slot only after public readback confirms the action is not visible, and reading the current UTC-day snapshot. Discussion planning subtracts ordinary comments and notification replies from joined-discussion capacity before drafting; the executor checks again immediately before sending. The D1 insert independently enforces the combined ceiling atomically, so a race cannot overrun it. Follow planning remains independent of comment-budget availability.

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

## Verification for this release candidate

- Regression coverage now checks borrowing unused notification capacity, stopping exactly at 45 combined actions, failing closed on missing/stale snapshots, avoiding AI drafting when the shared allowance is exhausted, and keeping follow planning independent.
- The SQLite proof script now exercises the combined SQL against the actual migration schema, including 14 shared actions plus 31 joined actions and 15 shared actions plus 30 joined actions.
- The exact-source CI, complete offline test suite, reproducible build and isolated runtime checks must all pass before production promotion. Results will be recorded here after CI completes.

## Heartbeat integration follow-on

Stage 14 now connects these reservation operations to the offline heartbeat executor. See `docs/STAGE-14-HEARTBEAT-COMMUNITY-ACTION-EXECUTOR.md`. The executor still uses the in-memory repository and a fake community-action port in tests; the D1 adapter is not yet composed into a live runtime.

## Production status

The production D1 database and community-action reservation table already exist; a read-only D1 inspection confirmed the 17:15 UTC accounting mismatch. No production code has been changed by this release candidate yet. The current Worker remains live and unchanged until exact-source tests, the reproducible build and isolated runtime validation all pass. No schema migration or paid Cloudflare feature is required for this correction.

The live heartbeat executor already saves the intent, reserves a slot immediately before sending, keeps the 21-second write gap, settles only after public visibility is confirmed, and preserves uncertainty without blind retry. This change corrects the shared daily budget accounting around those existing protections.
