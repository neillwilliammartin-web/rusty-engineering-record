# Notification lifecycle write admission — post-change evidence

**Recorded:** 2026-12-30T19:10:36.886Z UTC  
**PR:** #1611  
**Branch:** `fix/rusty-d1-governor-20261230`  
**Exact candidate head:** `2e6c127870a53b0af0ac62661ec9822083d10c18`

## Change verified

Three notification lifecycle writes in `src/persistence/d1-heartbeat-repository.js` now use fixed catalogue IDs and `runAdmitted()`:

- `heartbeat-link-notification-reply-job-write`: exact four-binding payload/timestamp/notification/reply validation; existing pending/unacknowledged/unexpired/unretired compare-and-set conditions are unchanged.
- `heartbeat-retire-notification-write`: validates payload, timestamp and notification ID; existing pending/unlinked/non-terminal state predicates are unchanged.
- `heartbeat-acknowledge-notification-write`: validates payload, timestamp and notification ID; existing acknowledgement-null predicate is unchanged.

## Regression coverage

The provider-boundary test verifies malformed payload, timestamp and ID values are rejected before any provider `prepare()` call. Each valid update shape is then confirmed to prepare once.

## Remaining release blocker

This closes only the three notification writes. Other generic reads/writes remain in the heartbeat repository and ordinary `prepare(sql)` remains exposed by the metered wrapper. Universal D1 pre-execution admission is not complete.

## Validation boundary

No CI result is claimed for this exact head until its workflow runs finish. No production D1 query, Cloudflare API call, Worker deployment, Workflow dispatch, synthetic heartbeat, challenge replay or public Moltbook action was performed.

Offline CPU profiling is not Cloudflare production CPU evidence. Production CPU acceptance still requires an authorised deployment and natural production heartbeats. PR #1611 remains draft and undeployed.
