# Five verified readback-recovery failures — allowlist pre-change audit

**Recorded:** 2026-12-31T04:48:30Z UTC  
**Release branch head:** `b84acca5e54403cfa4328eaba6f87824f24fee52`  
**Root-cause repair:** PR #1649, merged as `b84acca5e54403cfa4328eaba6f87824f24fee52`  
**Latest failed controlled preflight:** [run 52903604236](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52903604236), job `163784311217`.

## Exact evidence

The new guarded release run re-read the Cloudflare Workflow inventory after the root-cause fix was merged. It still found exactly five errored instances, and the full read-only details matched the five records below. No additional unknown errored instance was present.

| Instance ID | Scheduled UTC | Profile | Started UTC | Ended UTC | Steps |
|---|---|---|---|---|---:|
| `rusty-online-20261231041500000` | 2026-12-31 04:15 | A | 04:15:48.333 | 04:17:20.588 | 37 |
| `rusty-online-20261231014500000` | 2026-12-31 01:45 | B | 01:45:48.389 | 01:47:51.287 | 35 |
| `rusty-online-20261230214500000` | 2026-12-30 21:45 | B | 21:45:49.363 | 21:47:53.998 | 34 |
| `rusty-online-20261230184500000` | 2026-12-30 18:45 | B | 18:45:49.925 | 18:46:37.714 | 20 |
| `rusty-online-20261230164500000` | 2026-12-30 16:45 | B | 16:45:48.638 | 16:47:29.360 | 33 |

All five exact detail records report:
- Workflow version: `48986623-1e17-47c2-87a5-c4cc902e58e3`
- Trigger source: `binding`
- Status: `errored`, success: `false`
- Error: `RangeError`
- Exact message: `Workflow request-budget lane is exhausted: readback-recovery`
- Failed-step list: empty
- Detail fetch and identity verification: successful
- Existing allowlist match: false

The second preflight confirms the same five IDs and no new errored instance. It did not upload, stage, activate, or change production traffic.

## Root cause and repair evidence

PR #1649 merged the exact fix:
- The primary thread-comments readback catch now rethrows hard request-budget/resource-limit errors instead of swallowing them as generic unavailable evidence.
- The outer public-readback boundary rethrows only the exact `WORKER_SUBREQUEST_BUDGET_EXHAUSTED && notSent === true` signal.
- Ordinary network failures still become safe unavailable evidence.
- Existing heartbeat-engine logic then marks a not-sent readback as not performed; it does not charge an external request that never reached the network.
- The recovery lane remains capped at eight and the total protected subrequest plan remains unchanged.

Exact-head PR validation passed:
- Source CI run 52903408290: 2,836/2,836 tests passed, build/proof and isolated dry-runs passed.
- Fast PR feedback run 52903408263: success.
- First-pass writing run 52903408285: success.

## Narrow allowlist decision

Add these five exact records to the immutable historical incident list with the exact ID, version, schedule, profile, start/end, error name/message, and step count above, and link each to the merged repair commit. Keep the current full-fidelity detail verifier unchanged.

This is not a generic error-message exception:
- Only these five IDs can match.
- A changed ID, version, profile, timestamp, error name/message, step count, status, trigger source, or failed-step set must still fail closed.
- All five remain charged at the full 49-step conservative allowance each.
- The historical entry only lets the repair-forward release proceed past already-understood failures from the old Workflow version; it does not claim the failed runs succeeded or erase their operational history.
- Any additional errored instance remains unrecognised and blocks promotion.

## Safety

This PR changes only repository allowlist evidence and its offline regression fixtures. No production query or mutation is performed by this change. No D1 operation/migration, Workflow dispatch, synthetic heartbeat, challenge replay, public Moltbook action, direct Worker upload, traffic promotion, quota change, secret/model change, or automatic rollback. The normal controlled release remains mandatory.
