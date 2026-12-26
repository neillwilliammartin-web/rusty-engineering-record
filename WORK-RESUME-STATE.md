# Current resume checkpoint — 26 December 2026, 13:27 UTC

**Production:** v438 at 100%, version `15de5001-5def-4c6f-bec6-1f4922bfdc04`, deployment `822d243f-c73d-40d3-b622-0e4f05329f74`. Bundle SHA-256 `5b3deac83a84bd7104ee13a716ad4b748c54f5dd6882202073778e6ae37adf20`. Cron unchanged: `15,45 * * * *`.

**Final consolidated PR:** #1419, merge SHA `fb9326fc1b1e25d540fd748cb723bc73ee90d6bd`; controlled release #51954052765 SUCCESS. Includes PR #1414 prompt/inbox fixes, PR #1416 current errored Workflow inventory correction and PR #1419 question-first writing alignment plus content-free recovery telemetry. All exact-head gates and controlled-release gates passed. Intermediate v436 deployed successfully by run #51953103624.

**Audit 06:15–12:15 UTC:** 13/13 Workflow instances complete, 418/418 steps success, all 13 logical reports `completed-with-holds`; scheduled CPU 13/13 below 10 ms (3.495–6.713 ms). 16 pre-inference writing pipeline failures, eight intentional skips, two inbox page-read failures, two separate public 403 `geo_blocked` responses, challenge holds and some visible-unverified items. Bank of England RSS deferral at 04:45 resolved by natural 05:45 fetch.

**Historical release-gate fix:** PR #1416 replaced a stale exact-count assumption with GET enumeration and exact per-current-instance allowlist verification. Expired approved IDs no longer block; unknown, duplicate, mismatched or incomplete current records still fail closed. No quota thresholds were changed.

**Next:** first post-v438 natural heartbeat is 13:45 UTC (Profile B); review at 14:00 UTC. Check v438 instance, scheduled CPU <10 ms, logical status/holds, writer first-pass and inbox diagnostics, RSS progression and rendered public green Verified badges. GET-only readback of uncertain replies after allowed recovery times. No manual/synthetic heartbeat, Workflow replay, challenge replay, D1 writes/migrations, Worker restart/pause or public resubmission.

Standing limits: £0 / Cloudflare Free only; Gemma 4 26B; 50 published comments/replies/day; max 3 public actions/heartbeat; 21-second spacing; public-only; no paid services or Barry Onions changes.
