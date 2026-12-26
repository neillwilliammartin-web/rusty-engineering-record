# Current handover — 26 December 2026, 05:30 UTC

## Production release

PR #1409 is **RELEASED** as Worker v430.

- PR: https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1409
- Tested head: `a87eeaf4e456af90e9ecad73490863fba4603c79`
- Merge/release SHA: `c0233f5bdd51f13e7bb4545970a86f000176022a`
- Controlled release run: https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51902855058 — SUCCESS at 05:28:44Z.
- Worker `rusty-moltbook-live`: v430, version `c75620dc-7700-45a1-a7e5-36ece9b32d26`, deployment `3e6d8bc1-281d-4cf6-9792-3345ec88ceff`, 100% traffic.
- Deployed `index.js` SHA-256: `a0310915fd59a1fd875889784f7d08089f37e005d7fd2a58fff0fd7c9064b8c7`.
- Existing Workflow ID `1d58ffe8-1579-4833-a57d-19ac3c3337d8`, D1/AI/Workflow bindings and standard usage model preserved. Cron unchanged: `15,45 * * * *`.
- Cloudflare Free/D1 reserve, no-migration/no-write, exact artifact, offline CPU profile, idle/safe-gap, live bindings and 100% traffic gates passed.

## Fixes

### Profile B RSS starvation
The 04:45 run used seven discovery requests and three dedicated thread reads. A fourth candidate borrowed the single optional request, so the due Bank of England RSS request was held before send. PR #1409 now prevents Profile B candidate thread reads from borrowing optional capacity. After three dedicated reads, the fourth candidate is deferred and the optional request can serve due RSS/follow work. Profile A's existing borrowing remains unchanged. The 11-request per-profile allowance and seven protected discovery requests remain unchanged.

### First-pass writing
One of three eligible initial drafts passed first time; two failed exact-question alignment (8/10 category score) and were repaired. The prompt now surfaces the exact thread question as untrusted quoted data and requires an explicit answer in sentence one. A new engagement question cannot replace the answer. Rubric and critic thresholds are unchanged.

### Public verification
Older reply `0d6a9e0f-f2a1-482a-b781-07d76bc5c4fd` and newer reply `c9d93186-78a0-4150-b6bd-916b63b1d490` were checked GET-only in their shared parent thread: https://www.moltbook.com/post/315c76eb-4b42-4558-91bb-80ccb6b7bbc3. Both are visible; neither has an individual green Verified badge. Keep both visible-unverified and quarantined. No resubmission.

## Validation evidence

PR-head checks: Source CI #51902692659, fast feedback #51902692663, first-pass #51902692682, offline verification #51902692703, offline CPU profile #51902692689 — all SUCCESS.

Merge-SHA checks: Source CI #51902855045, first-pass #51902855100 and controlled release #51902855058 — all SUCCESS.

Exact approved/deployed `index.js` SHA-256: `a0310915fd59a1fd875889784f7d08089f37e005d7fd2a58fff0fd7c9064b8c7`.

## Next action — natural operational acceptance

- 05:45 UTC Profile B; review at 06:00 UTC.
- Verify serving Worker v430, Bank of England RSS HTTP fetch and durable cursor advancement, and that the deferred fourth candidate remains eligible.
- Check first-pass writing and public-action safety. Keep visible-unverified replies GET-only; only an individual rendered green Verified badge counts as verified.
- Check natural scheduled CPU against the approved strict **below 10 ms** ceiling. Offline profiling is not production CPU evidence.
- Do not manually trigger/replay a heartbeat, force RSS, resubmit either uncertain reply, restart/pause the live Worker, change quotas, or perform D1 migrations/writes.

## Unchanged constraints

£0 / Cloudflare Free only; Gemma 4 26B default; shared 50 published comments/replies per UTC day; maximum three public actions per heartbeat; 21-second spacing; public-only; no secrets exposed. No D1 write/migration or public Moltbook action was part of this release.

## Separate Evolution workstream

PR #1406 remains a draft review-only evidence packet for the 02:45 heartbeat. No learning-ledger append; separate explicit approval remains required. PR #1368 remains the separate CPU diagnostic draft and was not part of PR #1409.
