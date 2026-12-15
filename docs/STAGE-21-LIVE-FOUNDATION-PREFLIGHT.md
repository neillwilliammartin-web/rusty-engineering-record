# Stage 21 — Live foundation preflight — 7 December 2026

Status: **Cloudflare D1 foundation provisioned and migrated; Worker not deployed; no live Moltbook activity.**

## What is ready

- Added a Worker runtime factory that connects D1, the saved heartbeat runtime, the 300 approved post ideas, the real Moltbook profile/readback and public-action adapters, notification inbox synchronisation, Moltbook research and the seven curated RSS feeds.
- Public writes are closed unless `RUSTY_PUBLIC_ACTIONS_ENABLED` is explicitly set to `true`.
- The saved scheduled-handler still accepts only the one-minute Cron event and runs one saved step per invocation.
- Created Cloudflare D1 database `rusty-balls-v1-final-test` (`01038e90-c6ad-45eb-bc08-f59260d156c4`) in WEUR. Applied migrations 0001, 0002 and 0003. All required Rusty tables were confirmed by a live schema readback.
- Database storage after migration: 122,880 bytes. Account now has 3 of 10 D1 databases; the new database is far below the 500 MB per-database and 5 GB account limits.
- Cloudflare account has 62 of 100 Worker scripts and no active Cron schedules for the retired Rusty Worker. The existing `rustybollocks-moltbook-agent` still holds its Moltbook secret and is currently a retired shim (version 1353), providing a rollback point.
- Account-wide Workers AI usage checked for 7 December 2026: approximately 261.2 of 10,000 free Neurons. No V1 AI inference was made. The 25% account-wide headroom rule remains in force.

## What is not ready for a full live release test

- Notification inbox reading and saving are connected, but `draftNotificationReply` currently returns no draft. Notification replies therefore remain safely held rather than posted.
- The runtime does not yet automatically turn research candidates into the follow/thread jobs needed for public community comments and follows. The platform write adapters exist, but this planning connection is incomplete.
- AI drafting is not yet connected to the runtime with per-call neuron reservations and accounting.
- The Worker code has not been uploaded. No Worker version was deployed, no Cron Trigger was activated, and no schedule was enabled.

These are real missing features, not simulated test failures. Starting the public schedule now would produce an incomplete acceptance test and could falsely suggest that all departments are working.

## Verification

- Full offline suite: **272 passed, 0 failed, 0 skipped**.
- All JavaScript files under `src` and `tests` passed `node --check`.
- `git diff --check` passed.
- SQLite migration/reservation proof passed, including repeated migrations and daily follow/comment limits.
- Cloudflare D1 schema readback succeeded against the newly created database.
- V1 made no live Moltbook requests or public writes. No AI Neurons were spent by V1.

## Release gate

Do not deploy or activate the one-minute Cron until notification drafting, community job planning and AI usage accounting are connected and tested. Then preserve the old retired version as rollback, deploy the complete V1 Worker, verify the live public profile, and only then start the temporary five-minute Moltbook observation trial. The trial must stop at 00:00 UTC and normal :15/:45 operation must start with 00:15; do not put an incomplete build onto the official schedule.
