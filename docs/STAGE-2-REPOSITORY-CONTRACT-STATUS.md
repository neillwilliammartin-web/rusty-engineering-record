# Stage 2 — Offline repository contract

Date: 7 December 2026

## Verified result
- Focused repository contract tests: 14 passed, 0 failed.
- Full suite: 54 passed, 0 failed, 0 skipped.
- JavaScript syntax checks: all source and test files passed.
- No Neon branch, schema, database query or credential was used.

## What is covered
- Repository port checks that every required method exists.
- Jobs are saved once by ID and idempotency key.
- Due work is ordered by priority and scheduled time; reads are bounded.
- Public action intents are unique and must exist before outcomes.
- An uncertain action can later be reconciled by public readback, but cannot be retried.
- A retry is allowed only after a confirmed no-send.
- Post slots are idempotent.
- Notifications are deduplicated, ordered, and read with a bounded queue.
- A notification cannot be acknowledged until its reply job is saved.
- Only one heartbeat lease owner can complete the run.
- Resource reservations preserve separate comment and notification budgets.

## Scope boundary
This is a local in-memory adapter for tests. It is not a Neon/Postgres adapter and it does not persist data across restarts. The real Neon schema and adapter remain deferred until the full 30-day workload replay proves the design fits the £0 Neon Free limits with safety headroom, and the owner approves that step.
