# Latest release and branch state — 13 December 2026, 02:54 UTC

- Production Worker v128 is live at 100% traffic: version `36651719-8b00-49bb-942c-aa47c49195e4`, deployment `5d65a38d-aa03-4ef0-b57b-c48054c4e3e6`, exact source `9c94e661ce13113d1a3a8efa637b5a33f9a3d72c`, bundle SHA-256 `08fbb1d1827ece4f485555f3843f917e7c36abf4f9ba781e67fd2090743436b5`. Cron remains `15,45 * * * *`; mode is ONLINE; public actions remain enabled.
- PR #174 delivered the two-mode ONLINE/OFFLINE contract. PR #178 delivered daily allowance-lock reset hardening. Both are merged and deployed in v128.
- PR #179 is merged as release-branch commit `68696e1aa9eda7b863357386b36f93e6a017a465`. Its PR-head source CI `49058601278` and isolated restart proof `49058601267` passed on `315f45f5037dc224402bbfff56a18ae2786ec634`. The merge commit has not yet completed exact release-branch source CI/isolated runtime validation or controlled promotion; durable cross-page retry queue is not yet live.
- PR #177 was closed as superseded by #179. PR #176 and #178 are closed/merged. PR #174 is closed/merged. No other PR is open except #175.
- PR #175 (`rusty-community-comment-readback-v2-20261213`) remains open and blocked. Source CI on head `d08d1402b00d9c9e537a7a9782e51d1d6485be1c` failed three tests: the wrong-author test expected `available=true` instead of false; the fallback expiry was calculated but not passed into the final verification decision; and the reused-reservation test expected the later outcome timestamp to be passed as submission evidence. Fix these, then require exact-head source CI and isolated restart proof before merge.
- The first post-release wake at 02:45 normalized D1 from legacy observation to ONLINE and completed two bounded steps by 02:46:59. Profile B completed; 32 notifications across 2 pages, 10 posts, 220 comments, 7 pending, 2 held, zero heartbeat errors and zero public writes. Profile A is next at :15.
- The 02:17:28 comment-read failure for post `b69608f7-48de-4203-9d84-1d4f7c995cb4` has no persisted retry marker yet; the exact post has not been proven retried. Keep it read-only and do not resubmit public actions.
- D1 AI usage for 13 December: 25 settled reservations / 120.5818 Neurons, zero pending/unknown. Account-wide Workers AI analytics have not been refreshed after 02:15.

## Immediate follow-up

1. Trigger exact release-branch source CI and isolated runtime validation for merge commit `68696e1aa9eda7b863357386b36f93e6a017a465`; promote only after both pass and the guarded workflow verifies the exact artifact.
2. At 03:15 UTC, confirm Profile A alternation and continued inbox pagination. Keep uncertain public actions held.
3. Revisit the 02:17:28 failed post read-only; do not claim retry success until the exact post has a saved retry marker or a successful read.
4. Repair PR #175's three regression failures, then rerun source CI and isolated restart proof on its exact updated head.
5. Keep D1 and account-wide usage evidence separate; no test inference calls.
