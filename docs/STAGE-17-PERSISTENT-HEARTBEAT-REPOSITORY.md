# Stage 17 — Persistent heartbeat repository and offline runtime

**Status: In progress — offline implementation, task claims and restart tests passing; not a release.**

## What was added

- `migrations/0003_persistent_heartbeat_runtime.sql` adds durable records for jobs, public-action intents and outcomes, heartbeat state, post slots, notifications, idea use, verified idea performance and saved post drafts.
- `rusty_usage_reservations` stores daily resource reservations. A single conditional SQL insert checks every bucket in the parent chain before it accepts a reservation.
- `src/persistence/d1-heartbeat-repository.js` implements the full repository contract and connects the existing D1 community-action budget adapter.
- `src/persistence/d1-heartbeat-runtime.js` loads saved jobs and heartbeat state, then runs the existing heartbeat engine using the persistent repository for leases, action records, resource reservations and settlement. It also exposes the existing D1 research repository.
- `src/application/heartbeat-engine.js` can now use persistent storage for heartbeat leases and resource accounting while keeping its in-memory test path working.
- `scripts/verify-heartbeat-runtime-sqlite.py` checks that all three migrations can be applied twice and that key tables, indexes, parent-budget accounting and idea-card uniqueness are present.

## Fresh test evidence

- Latest full suite: **207 passed, 0 failed, 0 skipped**. All JavaScript syntax checks and both SQLite proofs passed.
- All JavaScript files in `src` and `tests` passed `node --check`.
- SQLite proof: all 3 migrations applied twice; required tables and indexes found; parent usage correctly aggregated; a used idea card cannot be reserved twice.
- The new persistence tests cover saved jobs and drafts, action intent/outcome history, verified-absence retry rules, durable heartbeat leases, concurrent lease claims, shared parent-budget limits, concurrent resource reservations, notification acknowledgement, post-slot history, and restart-safe 21-second write spacing.
- The runtime tests run the real heartbeat engine against a local SQLite database wrapped in a fake D1 interface. The platform is fake.

The runtime also exercises the community follow path through the persistent daily follow budget and an authoritative fake public readback. Fake discussion scans and fake RSS feed scans now run through the persistent heartbeat runtime, save their discoveries in separate research lanes, and obey their independent schedules. These tests do not fetch live RSS feeds. Persistent learning records accept only verified public-post observations. An uncertain community write is held durably and is not blindly sent again. Stale-run recovery now reads the saved action intent and checks for positive public evidence. A positive match completes the job and settles its saved budgets. If public evidence is unavailable or not authoritative, recovery marks the result uncertain, holds only that job, counts any possibly-used ordinary resource conservatively, and keeps any community reservation uncertain. The expired heartbeat lease can then be released for unrelated safe work, but the held job cannot be sent again automatically. Orphaned reservations still block release.

## Important limits

- This is an offline D1 adapter candidate, not proof of a live Cloudflare D1 connection.
- No D1 database was created or queried. No migration was applied to the Cloudflare account.
- No live Moltbook request, public post, comment, reply, follow, vote or profile change occurred.
- No RSS fetch, AI inference, shared Neuron use, deployment, paid service or billing change occurred.
- SQLite proves the SQL and repository behaviour in the local test harness. It does not prove D1 account permissions, live D1 performance, production concurrency or the final hosting choice.
- The Neon project already exists and the project rules describe Neon as the preferred runtime candidate; this D1 adapter must not be treated as a final provider decision. Keep the database/provider decision open until the complete workload and free-tier headroom are proved.
- The stage is not complete. Stale public actions are now reconciled when positive evidence exists; otherwise only the affected job is held and its budget remains protected while unrelated safe work can continue. A/B source archives, separate clean restores, a wider failure/restart replay, live-feed selection remains outstanding; research-to-task scheduling needs broader proof; final provider choice and independent-provider backup are still outstanding.

## Next work

1. Expand the new stale-run recovery through more interruption points and a longer restart replay; keep uncertain jobs held and never automatically resend them.
2. Expand failure-injection and restart tests around unknown outcomes, duplicate prevention and the complete daily workload.
3. Finish the runtime composition for community actions and research using fake platform adapters only.
4. Reconcile the final Neon-versus-D1 runtime decision against the current project rules without provisioning either service.
5. Re-run the full test suite, syntax checks and SQLite proof after the remaining changes.
6. Only when Stage 17 is stable, create two complete named archives, restore each separately, verify every checksum and rerun all tests. Do not move to the next stage before that proof.


## Multi-worker research task claims

- `claimNextResearchTask` now requires a repository-level atomic claim method. Listing candidate tasks is only a hint; a single conditional database update decides which worker wins.
- Each claim records the worker ID, a unique claim token, claim time, expiry time and claim attempt count. An active claim cannot be stolen. An expired claim can be recovered by another worker.
- The D1 adapter uses a single conditional `UPDATE` with the expected record version and saved task status/expiry. It cannot succeed for a second worker after the first worker changes the task to `in_progress`, even if both updates happen within the same millisecond.
- Claimed task updates are fenced by the claim token. A worker whose lease has expired cannot complete or hold a task after a replacement worker has claimed it.
- The JSON repository implements the same claim contract for single-process offline tests. It is not a multi-process production store.
- Tests cover two workers racing for one task, an active claim, recovery after expiry, rejection of a stale worker token and successful completion by the replacement worker. A separate SQLite test uses the actual D1 SQL statements and proves exactly one winner plus stale-worker rejection.

## Longer workload and restart replay

- A persistent runtime replay now runs **672 heartbeats over seven simulated days**, at 15-minute intervals.
- The runtime wrapper is recreated every eight heartbeats, producing **84 runtime restarts** while retaining the same SQLite database.
- All 672 profile checks completed, no fake public writes occurred, the final heartbeat record was saved, and no lease remained active.
- Existing 30-day and 60-day workload/content replays remain part of the full suite. These are offline simulations, not live production endurance tests.

## Hosting and database decision

- Selected architecture: **Cloudflare Workers Free + Cloudflare D1 Free**. This is a design decision only; no resources were created or changed.
- A read-only account inspection found 62 Worker scripts, 25 scheduled-handler exports and no active schedules returned by the schedules API for those scripts. One V1 Worker and one 15-minute UTC Cron Trigger fit the published Free limits, subject to a fresh check before deployment.
- The account's previously measured D1 position remains two databases and 155,648 bytes total storage, with eight database slots available. Re-check immediately before provisioning.
- The Worker Free 10 ms CPU limit must be measured on the real Worker runtime before release. If it cannot fit, stop and redesign rather than paying or upgrading.
- Neon Free is not selected because D1 is the simpler integrated fit for the Cloudflare Worker runtime. Vercel Hobby is not a production-host option for commercial use because its terms restrict Hobby to personal/non-commercial use. See `docs/STAGE-17-HOSTING-DATABASE-DECISION.md`.
- No Worker, D1 database, Neon resource, secret, schedule, billing setting or live Moltbook configuration was changed.

## Stage 17 A/B backup restore proof

- Created backups/Rusty-Balls-V1-Stage-17-Complete-Backup-A.zip and backups/Rusty-Balls-V1-Stage-17-Complete-Backup-B.zip from the same clean source snapshot.
- Both ZIPs passed archive-integrity checks and were extracted into separate, empty restore directories.
- Each restored copy passed all 135 SHA-256 entries, the complete 210 passed, 0 failed, 0 skipped test suite, all JavaScript syntax checks and both SQLite proof scripts.
- The two archive files are stored in the persistent Vercel Drive source workspace. They are two copies on the same provider, not independent-provider backups.
- An independent-provider binary backup remains outstanding. Stage 17 must not be marked complete until that gap and the remaining RSS/real-runtime checks are resolved.

## Curated RSS sources

- Added seven default research feeds, split into three separate lanes: Rusty's own improvement (arXiv cs.AI and Hugging Face), the AI Commercial Factory (OpenAI News and Cloudflare Changelog), and stocks/shares research (Bank of England News, Federal Reserve press releases and SEC press releases).
- The D1 runtime now uses this list when research is enabled and no explicit feed override is supplied. An explicit empty or custom feed list still overrides the defaults.
- Tests prove the seven feeds have unique IDs and URLs, use public HTTPS addresses and supported lanes, and that the runtime passes the expected feed IDs and URLs to its read-only source adapter.
- Full suite now: **210 passed, 0 failed, 0 skipped**. All JavaScript syntax checks and both SQLite proofs passed.
- Source URLs were checked against publisher documentation or current feed directories. This is not a live fetch by Rusty: the Vercel build sandbox is deny-all network, and no real feed XML has yet been downloaded or parsed by the Rusty runtime.
- Feed register: docs/STAGE-17-RSS-FEED-REGISTER.md. The shortlist is research-only and does not authorize posting, following, or investment recommendations.
