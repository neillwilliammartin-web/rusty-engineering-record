# Notification cursor delete admission — post-change evidence

**Recorded:** 2026-12-30T19:09:20.622Z UTC  
**PR:** #1611  
**Branch:** `fix/rusty-d1-governor-20261230`  
**Exact candidate head:** `25c9ae255b379a5a498405d5c3989ec2595c23e2`

## Change verified

Two notification cleanup writes in `src/persistence/d1-heartbeat-repository.js` now use fixed catalogue IDs and `runAdmitted()`:

- `heartbeat-notification-draft-pacing-release-write`: validates the exact singleton record type/ID and timestamp before the compare-and-delete.
- `heartbeat-notification-comment-page-state-delete-write`: validates the fixed cursor record type and safe post ID before deletion.

The compare-and-delete condition and existing method return behaviour are preserved.

## Regression coverage

The provider-boundary test rejects a wrong singleton ID, invalid timestamp, wrong cursor record type and a control-character ID before any provider `prepare()` call. Both valid write shapes are then confirmed to prepare exactly once.

## Remaining release blocker

This closes only the two listed writes. Other generic reads/writes remain in the heartbeat repository and ordinary `prepare(sql)` remains exposed by the metered wrapper. Universal D1 pre-execution admission is not complete.

## Validation boundary

No CI result is claimed for this exact head until its workflow runs finish. No production D1 query, Cloudflare API call, Worker deployment, Workflow dispatch, synthetic heartbeat, challenge replay or public Moltbook action was performed.

Offline CPU profiling is not Cloudflare production CPU evidence. Production CPU acceptance still requires an authorised deployment and natural production heartbeats. PR #1611 remains draft and undeployed.
