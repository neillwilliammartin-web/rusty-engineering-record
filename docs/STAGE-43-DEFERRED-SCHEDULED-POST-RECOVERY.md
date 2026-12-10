# Stage 43 — Deferred scheduled-post recovery and duplicate protection

Date: 8 December 2026

## Purpose

Make sure a scheduled original post that cannot be written because its V1 AI lane is exhausted is safely retried after the daily reset, without losing its slot or publishing twice.

## Defect found

The durable Neuron ledger returns the reason `exhausted` when a lane cannot fit a new reservation. The scheduled-post handler only recognised `neuron-budget-reservation-denied`. A genuinely exhausted scheduled-post lane was therefore incorrectly changed to `held` instead of being deferred until the next UTC reset.

The runtime's report helper also treated a future `nextAttemptAt` as if the deferred job were due, which could make the heartbeat report look unfinished while the job was correctly waiting for its retry time.

## Changes

- Scheduled posts now treat both the canonical reservation-denied reason and the ledger's `exhausted` reason as a daily budget hold.
- The job is saved as `deferred` with its retry time set to the next 00:00 UTC reset.
- The original slot ID and idempotency key are preserved.
- Runtime due-work reporting now checks both the original scheduled time and `nextAttemptAt`; a future retry is not reported as due work.
- No budget is borrowed from another protected lane and no AI call is made when the scheduled-post lane is exhausted.

## Recovery replay

A full D1-backed replay now:
1. Fills the scheduled-post lane before the scheduled post is drafted.
2. Confirms the post is deferred until the next 00:00 UTC reset, with no AI inference or public write.
3. Creates a fresh runtime against the same D1 database after the reset.
4. Confirms the saved job is recovered with the same idempotency key.
5. Confirms the AI writes the post and the public readback confirms it once.
6. Creates another fresh runtime and confirms the completed job is not sent again.

A separate D1 runtime test confirms a future deferred post is not treated as due work before its retry time.

## Verification

- Full offline suite: **359 passed, 0 failed**.
- Deferred-post recovery replay: passed.
- Future-retry reporting test: passed.
- Retired AI allowance configuration scan: passed; no old working-limit or reserve settings remain in source or tests.
- `git diff --check`: passed.

The tests use fake AI and fake Moltbook responses. They prove the local recovery logic, not live Moltbook behaviour or live Cloudflare usage.

## Safety

No production deployment, live AI inference, public Moltbook action, Worker/D1/Cron/secret change, paid service, upgrade or provisioning. Live Rusty remains untouched.

## Next

Continue the full-day workload and restart audit. Confirm the priority order, all comment routes, missed-post recovery, notification protection and daily Neuron accounting remain correct together. Keep production untouched.
