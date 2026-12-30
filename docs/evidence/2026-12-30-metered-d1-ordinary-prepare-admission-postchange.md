# Metered D1 ordinary prepare admission — post-change evidence

**Recorded:** 2026-12-30T19:20:59.783Z UTC  
**PR:** #1611  
**Branch:** `fix/rusty-d1-governor-20261230`  
**Exact candidate head:** `e818812bfccb6ad50565f15fe94c23ff134725a9`

## Change verified

The shared query catalogue now supports exact-SQL admission in addition to query-ID admission. It matches the complete SQL string and validates the complete binding array against the registered validator(s) for that SQL shape.

When a shared catalogue is supplied to `createMeteredD1Database()`, ordinary `prepare(sql)` now defers the underlying provider `prepare()` until the binding values are available:
- `.bind(...values)` validates exact SQL and values before provider prepare;
- unbound `.all()`, `.run()` and `.first()` validate against a zero-binding catalogue entry before provider prepare;
- unknown SQL and invalid bindings fail closed;
- ordinary `batch()` rejects any statement that was not created through an admitted wrapped statement.

The existing explicit `prepareAdmitted(queryId,...values)` and `batchAdmitted()` paths remain intact. Unit-test adapters created without a shared catalogue retain their existing behaviour; production heartbeat construction supplies the shared catalogue.

## Regression coverage

New tests cover exact SQL matching, invalid bindings rejected before provider prepare, valid ordinary prepare executing once, and ordinary batch refusing unadmitted statements before provider batch.

## Remaining work

The final enforcement layer now exposes any remaining generic production SQL that lacks a catalogue entry. The remaining query shapes still need to be registered or converted to fixed admitted forms: due-job fresh/recovery selector variants, configuration-dependent usage-reservation insert, batched heartbeat-event insert/readback, and any other exact SQL reported by Source CI. Do not claim universal admission until every production query passes this boundary and exact-head Source CI is green.

## Validation boundary

No CI result is claimed for this exact head until its workflow runs finish. No production D1 query, Cloudflare API call, Worker deployment, Workflow dispatch, synthetic heartbeat, challenge replay or public Moltbook action was performed.

Offline CPU profiling is not Cloudflare production CPU evidence. Production CPU acceptance still requires an authorised deployment and natural production heartbeats. PR #1611 remains draft and undeployed.
