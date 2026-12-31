# Public-action submission start admission — post-change evidence

**Recorded:** 2026-12-30T19:18:14.550Z UTC  
**PR:** #1611  
**Branch:** `fix/rusty-d1-governor-20261230`  
**Exact candidate head:** `d5a3d626c378bc06256f80fa311f1607eb51b55b`

## Change verified

The public-action submission start claim now uses the fixed catalogue query `heartbeat-public-action-submission-start-write` through `runAdmitted()`. Its SQL still performs the single-writer compare-and-set transition and rechecks, in the same update:
- the owning job is running;
- no terminal action outcome exists;
- any associated usage reservation remains pending and matches the job/bucket.

The binding validator checks all 12 positions, including the target/prior states, timestamp, JSON payload identity, action/job IDs, nullable reservation ID and allowed reservation bucket. The SQL and binding order are unchanged.

## Regression coverage

The provider-boundary test rejects wrong target/prior states, invalid timestamp, payload identity mismatch, wrong record type, control-character action ID and reservation/bucket mismatch before provider prepare. The valid exact binding set prepares once.

## Remaining release blocker

Other generic D1 reads/writes remain in the heartbeat repository and ordinary `prepare(sql)` remains exposed by the metered wrapper. Universal D1 pre-execution admission is not complete.

## Validation boundary

No CI result is claimed for this exact head until its workflow runs finish. No public POST, Moltbook action, challenge replay, production D1 query, Cloudflare API call, Worker deployment or Workflow dispatch was performed.

Offline CPU profiling is not Cloudflare production CPU evidence. Production CPU acceptance still requires an authorised deployment and natural production heartbeats. PR #1611 remains draft and undeployed.
