# Exact historical readback-recovery failures — pre-change audit

**Recorded:** 2026-12-31T04:52:55.717Z UTC  
**Release branch head:** `b84acca5e54403cfa4328eaba6f87824f24fee52`  
**Previous controlled release:** [run 52903604236](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52903604236), job `163784311217`  
**Root-cause repair:** PR [#1649](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1649), merged as `b84acca5e54403cfa4328eaba6f87824f24fee52`.

## Verified evidence

The exact-head Source CI and first-pass writing checks passed after PR #1649 merged. The offline CPU profile also passed. The controlled release completed exact artifact checks, dry-run configuration checks, and no-D1-migration checks, then stopped at the Cloudflare Free reserve/CPU preflight. It did not upload, stage, activate or change Worker traffic.

The read-only preflight retrieved five errored Workflow details. All five were on Workflow version `48986623-1e17-47c2-87a5-c4cc902e58e3`, had the exact error `Workflow request-budget lane is exhausted: readback-recovery`, and reported no failed steps:

| Instance | Created UTC | Scheduled UTC | Profile | Started UTC | Ended UTC | Steps |
| `rusty-online-20261230164500000` | 2026-12-30T16:45:48.496Z | 2026-12-30T16:45:00.000Z | B | 2026-12-30T16:45:48.638Z | 2026-12-30T16:47:29.360Z | 33 |
| `rusty-online-20261230184500000` | 2026-12-30T18:45:49.782Z | 2026-12-30T18:45:00.000Z | B | 2026-12-30T18:45:49.925Z | 2026-12-30T18:46:37.714Z | 20 |
| `rusty-online-20261230214500000` | 2026-12-30T21:45:49.249Z | 2026-12-30T21:45:00.000Z | B | 2026-12-30T21:45:49.363Z | 2026-12-30T21:47:53.998Z | 34 |
| `rusty-online-20261231014500000` | 2026-12-31T01:45:48.300Z | 2026-12-31T01:45:00.000Z | B | 2026-12-31T01:45:48.389Z | 2026-12-31T01:47:51.287Z | 35 |
| `rusty-online-20261231041500000` | 2026-12-31T04:15:48.257Z | 2026-12-31T04:15:00.000Z | A | 2026-12-31T04:15:48.333Z | 2026-12-31T04:17:20.588Z | 37 |

## Revised decision

The earlier PR #1649 pre-change audit correctly refused to clear, erase, or mark these errors successful. That remains unchanged. However, leaving the five now-understood pre-fix incidents unregistered would make the exact repair-forward release impossible, despite the root cause being fixed and all source checks passing.

Use the existing narrow historical-incident mechanism to register only these five exact records. Each record must match its exact heartbeat ID, Workflow version, scheduled time, profile, binding trigger, start/end timestamps, error name/message, step count, and an explicitly empty failed-step list. The release gate must still fail on any mismatch, any additional errored instance, any active/unsafe Workflow, or incomplete inventory.

This is not a success reclassification and does not reduce historical usage: every failed instance remains `errored` and continues to consume the full conservative 49-step allowance. No wildcard, message-only exception, quota increase, budget bypass, retry, replay, or deletion is permitted.

## Safety

No production resource was changed by run 52903604236. No manual heartbeat, Workflow dispatch, D1 operation/migration, public Moltbook action, secret/model change, paid resource or automatic rollback occurred. The only next production route remains the normal guarded release after exact-head CI and all live preflight gates pass.
