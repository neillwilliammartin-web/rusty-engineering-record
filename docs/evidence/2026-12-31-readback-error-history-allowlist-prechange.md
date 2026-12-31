# Exact readback-recovery failure history — pre-change audit

**Recorded:** 2026-12-31T04:47:12Z UTC  
**Production release branch before change:** `rusty-production-release-20261211`  
**Exact branch head:** `b84acca5e54403cfa4328eaba6f87824f24fee52`  
**Candidate repair:** PR #1649, merged as `b84acca5e54403cfa4328eaba6f87824f24fee52`.  
**Latest controlled release attempt:** [run 52903604236](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52903604236).

## Why an exact historical record is required

- The release's read-only Cloudflare inventory returned five retained errored Workflow instances, all from the pre-fix Workflow version `48986623-1e17-47c2-87a5-c4cc902e58e3`.
- The detailed records were emitted by the controlled release preflight in run 52902416794. All five share the exact RangeError `Workflow request-budget lane is exhausted: readback-recovery`, and all report an empty failed-step list.
- The root cause was verified in source: a request rejected before network I/O was swallowed by the primary comment readback catch, causing the Workflow envelope to charge an extra request that was never sent.
- PR #1649 fixes that path and its platform regression test; existing coordinator regression proves the held action stays held, no public POST is issued and the lane is not overcharged. Its exact-head Source CI passed 2,836/2,836 tests; fast feedback and first-pass writing passed.
- PR #1611 alone did not contain this fix. The corrected candidate has not yet been deployed or validated by a natural production heartbeat.
- Release run 52903604236 failed at the exact errored-instance reconciliation gate before artifact upload, staging, activation or traffic change. Production remains unchanged by that run.

## Exact instances proposed for narrow reconciliation

| ID | Scheduled UTC | Profile | Started UTC | Ended UTC | Steps |
|---|---|---:|---|---|---:|
| `rusty-online-20261231041500000` | 2026-12-31 04:15 | A | 04:15:48.333 | 04:17:20.588 | 37 |
| `rusty-online-20261231014500000` | 2026-12-31 01:45 | B | 01:45:48.389 | 01:47:51.287 | 35 |
| `rusty-online-20261230214500000` | 2026-12-30 21:45 | B | 21:45:49.363 | 21:47:53.998 | 34 |
| `rusty-online-20261230184500000` | 2026-12-30 18:45 | B | 18:45:49.925 | 18:46:37.714 | 20 |
| `rusty-online-20261230164500000` | 2026-12-30 16:45 | B | 16:45:48.638 | 16:47:29.360 | 33 |

For every ID, the exact version is `48986623-1e17-47c2-87a5-c4cc902e58e3`, the trigger source is `binding`, the status is `errored`, success is false, and the error is `RangeError: Workflow request-budget lane is exhausted: readback-recovery`. Each record has `steps: []`.

## Planned narrow correction

- Add only these five exact IDs to `KNOWN_HISTORICAL_ERRORED_WORKFLOW_INSTANCES`, with exact version, schedule, profile, start/end, error, step count and an explicit empty `failedStepNames: []`.
- Tighten the verifier so an explicitly declared empty `failedStepNames: []` requires the instance to have zero failed steps. Entries that omit the field retain their legacy compatibility.
- Add exact-detail tests for every instance, reject changed error text/step count/extra failed steps, and prove the five historical failures still consume the full conservative 49-step estimate each (245 total). Omitting any one verification must continue to block the reserve gate.
- Record the repair commit as the candidate resolution, but keep live operational confirmation pending until deployment and subsequent natural heartbeats. Do not call the old instances successful or delete them.

## Safety

This is not a generic error allowance. No pattern, date range, workflow version wildcard or error-class wildcard is added. No request budget, reserve, CPU threshold, retry policy, D1 limit, Cron schedule, public-action cap or traffic policy changes. The five failed instances remain visible and charged at the full conservative step ceiling. No direct Cloudflare query, D1 operation/migration, manual Workflow dispatch, synthetic heartbeat, challenge replay, public Moltbook action, paid service, secret/model/quota change or automatic rollback is performed by this repository change.