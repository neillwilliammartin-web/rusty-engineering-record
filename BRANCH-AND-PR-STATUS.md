# Latest release and branch state — 13 December 2026, 03:02 UTC

- Production Worker v130 is live at 100% traffic: version `aca6d107-4957-49e6-956d-2174cf9f6aab`, deployment `b34d60a1-e7bb-451f-ad95-ce8cb594b476`, exact source `abf358837304cf4fda8b956776552c179b4244d0`, bundle SHA-256 `42c94444ba3e92142f6e3ed863045d53c73501c973218267e737c840438d4acc`. Cron remains `15,45 * * * *`; D1 mode is ONLINE with no stop reason; public actions remain enabled.
- PR #174 delivered the two-mode ONLINE/OFFLINE contract. PR #178 delivered daily allowance-lock reset hardening. PR #179 delivered the durable notification retry queue. All are merged and live in production.
- PR #180 was closed as superseded by release commit `abf358837304cf4fda8b956776552c179b4244d0`, which includes the queue-read fail-safe and its regression test. PR #177 was closed as superseded by #179. PR #176/#178 and #174 are closed/merged.
- v130 exact release evidence: source CI `49059101966` passed 969/969; isolated runtime `49059101917` passed D1, network guard, scheduled handler and cleanup; offline validation `49059160337` passed; controlled production release `49059241150` succeeded. Cloudflare read-back verified version, bundle hash, 100% traffic and unchanged Cron.
- The 02:45 heartbeat completed two bounded steps by 02:46:59 with zero heartbeat errors and zero public writes. Profile B completed; 32 notifications across 2 pages, 10 posts and 220 comments checked; 7 pending and 2 held. Profile A is next at 03:15.
- D1 AI usage after 02:15: 25 settled reservations / 120.5818 Neurons, zero pending/unknown. Account-wide Workers AI analytics have not been refreshed after the incident boundary.
- The 02:17:28 failed comment read for post `b69608f7-48de-4203-9d84-1d4f7c995cb4` now has an idempotent retry marker seeded at 02:57:24 UTC; the v130 queue query confirms it is pending. The 03:15 wake must read it without public writes and clear the marker only on success. v130 retains the cursor if the retry-queue read fails.
- PR #175 (`rusty-community-comment-readback-v2-20261213`) is the only open PR. Current head `4caf9f85d22ee69f229aca04bfc42e6dbfbb24c0`: source CI `49059152725` passed and challenge replay diagnostic `49059152657` passed; isolated restart proof `49059152610` is still in progress. Its base is stale at `9c94e661ce13113d1a3a8efa637b5a33f9a3d72c`; after proof completes, rebase on `abf358837304cf4fda8b956776552c179b4244d0` and rerun exact source CI, challenge diagnostic and isolated proof before merge. It is not deployed.
- Two accepted thread-participation actions remain held pending authoritative readback. Both have `attempted=false`; do not resubmit. The next release candidate must prove exact-ID recovery against author, content, parent and post.

## Immediate follow-up

1. At 03:15 UTC, verify Profile A alternation, continued inbox pagination and durable retry-queue processing on v130.
2. Revisit the 02:17:28 failed post read-only; do not claim success until a saved marker or successful read is recorded.
3. Let PR #175's isolated proof finish. Rebase it on current release head `abf358837304cf4fda8b956776552c179b4244d0`, then rerun exact source CI, challenge replay diagnostic and isolated restart proof.
4. Only merge and promote PR #175 after all exact-head checks pass. Keep the uncertain actions held; no duplicate submissions.
5. Refresh account-wide AI usage and D1 reservations without making test inference calls. OFFLINE remains resource-exhaustion-only.
