# Exact historical readback-recovery incident registration — pre-change audit

**Recorded:** 2026-12-31T04:48:00Z UTC  
**Release branch head before change:** `b84acca5e54403cfa4328eaba6f87824f24fee52`  
**Current controlled release attempt:** [run 52903604236](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52903604236)

## Evidence

The controlled release performed read-only detail GETs for five retained errored Workflow instances. Each detail read succeeded, every `verificationError` was null, every `detailFetchError` was null, all five had the same Workflow version, and all five had an empty failed-step list. Exact records:

| ID | Created UTC | Scheduled UTC | Profile | Started UTC | Ended UTC | Steps |
|---|---|---|---|---|---|---:|
| rusty-online-20261231041500000 | 04:15:48.257 | 04:15:00 | A | 04:15:48.333 | 04:17:20.588 | 37 |
| rusty-online-20261231014500000 | 01:45:48.300 | 01:45:00 | B | 01:45:48.389 | 01:47:51.287 | 35 |
| rusty-online-20261230214500000 | 21:45:49.249 (30 Dec) | 21:45:00 (30 Dec) | B | 21:45:49.363 | 21:47:53.998 | 34 |
| rusty-online-20261230184500000 | 18:45:49.782 (30 Dec) | 18:45:00 (30 Dec) | B | 18:45:49.925 | 18:46:37.714 | 20 |
| rusty-online-20261230164500000 | 16:45:48.496 (30 Dec) | 16:45:00 (30 Dec) | B | 16:45:48.638 | 16:47:29.360 | 33 |

Common exact detail fields:
- Workflow version: `48986623-1e17-47c2-87a5-c4cc902e58e3`
- Trigger: `binding`
- Status: `errored`
- Error: `RangeError: Workflow request-budget lane is exhausted: readback-recovery`
- Failed durable steps: none.

## Root cause and resolution

PR #1649 merged as `b84acca5e54403cfa4328eaba6f87824f24fee52`. It preserves the exact local `WORKER_SUBREQUEST_BUDGET_EXHAUSTED && notSent === true` signal through the primary comment-readback catch and outer platform boundary. The existing heartbeat engine then marks that blocked-before-send read as not performed, preventing a false extra charge to an already-full eight-request lane. A follow-up PR adds the same exact propagation to the individual-post readback path.

## Decision

Register only these five exact IDs in the existing historical failure allowlist. The checker must still verify each ID, Workflow version, scheduled time, profile, trigger, start/end time, error name/message and observed step count against Cloudflare detail GETs. Any mismatch, new ID, duplicate, missing detail or different error continues to fail closed.

**Reserve accounting is unchanged:** each historical error continues to consume the full conservative 49-step allowance. Five incidents therefore consume 245 estimated Workflow steps. No actual observed step count is substituted for the 49-step reserve estimate.

No error is marked successful, deleted, retried or suppressed. No lane limit or release gate is weakened.
