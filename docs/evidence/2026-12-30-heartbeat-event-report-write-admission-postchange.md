# Single heartbeat event and report write admission — post-change evidence

**Recorded:** 2026-12-30T19:13:24.816Z UTC  
**PR:** #1611  
**Branch:** `fix/rusty-d1-governor-20261230`  
**Exact candidate head at recording:** `42be753b1bbbcd9d4726f9de471436714f9d80f1`

## Change verified

The two fixed single-record writes in `src/persistence/d1-heartbeat-repository.js` now use catalogue IDs and `firstAdmitted()`:

- `heartbeat-event-insert-returning`: validates event ID, heartbeat ID, matching creation/update timestamps and payload identity before provider prepare. Insert-if-absent and RETURNING semantics are unchanged.
- `heartbeat-report-upsert-returning`: validates matching report/parent heartbeat ID, start/update timestamps and payload identity before provider prepare. Existing upsert and RETURNING semantics are unchanged.

The multi-event dynamic batch insert remains outside this narrow change and still requires a separate admission design.

## Regression coverage

Provider-boundary tests reject invalid event IDs, mismatched timestamps, payload identity mismatches, report parent mismatches and invalid report timestamps before provider prepare. Valid event and report shapes prepare once. The NUL-containing event-ID fixture is a single JavaScript Unicode escape so it exercises the real control-character rejection.

## Remaining release blocker

Other generic D1 reads/writes remain in the heartbeat repository, and ordinary `prepare(sql)` remains exposed by the metered wrapper. Universal D1 pre-execution admission is not complete.

## Validation boundary

No CI result is claimed for this exact head until its workflow runs finish. No production D1 query, Cloudflare API call, Worker deployment, Workflow dispatch, synthetic heartbeat, challenge replay or public Moltbook action was performed.

Offline CPU profiling is not Cloudflare production CPU evidence. Production CPU acceptance still requires an authorised deployment and natural production heartbeats. PR #1611 remains draft and undeployed.
