# Readback recovery lane exhaustion — post-change audit

**Recorded:** 2026-12-31T04:42:30Z UTC  
**Branch:** `fix/rusty-release-gate-owner-approved-20261231`  
**Pre-change head:** `573c3d86eccd567054202e828f10a7804b607497`

## Change

- `consumeWorkflowRequestLane` now accepts zero additional consumption so callers can reconcile observed budget usage without inventing a request.
- The public-action preparation path now reconciles the actual runtime snapshot for public readbacks with zero synthetic increment. Any real GET is already reflected by the budgeted fetch; a `notSent` rejection does not consume a request.
- The public-write lane continues to require and consume one request for a reported public write. No write accounting or public-action limits changed.
- Added an integration regression where readback-only preparation returns an unavailable readback with the recovery lane already at 8/8 and unchanged. The expected result remains held/readback-only, the envelope advances safely to `public-readback`, and the lane remains exactly 8/8 without a RangeError.

## Safety

This is a repository-only code/test change. It does not increase the lane limit, permit a new public write, retry an uncertain submission, change the historical errored-Workflow allowlist, or bypass release checks. No production API, D1, Workflow, heartbeat, Worker or Moltbook action occurred.
