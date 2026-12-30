# Vote-decision admission regression — failure diagnosis

**Recorded:** 2026-12-30T16:26:38.846Z UTC  
**Branch:** `fix/rusty-d1-governor-20261230`  
**PR:** #1611  
**Failing head:** `11a24c565636115fcda6ef90f146065eaa1ec1db`

## Evidence

The exact-head Source CI run `52778701257` failed two tests (2,722 passed, 2 failed). Fast PR feedback `52778701304` and offline CPU profile `52778701302` also failed because they run the same relevant D1 repository regression.

Both failing tests report `d1-query-bindings-not-admitted:research-vote-decision-claim`:
- Existing atomic/unique vote claim: `tests/research/d1-repository.test.js:578`.
- New provider-boundary regression: `tests/research/d1-research-repository.test.js:1024`.

## Root cause

The new catalogue validator incorrectly required `payload.lane === 'moltbook'`. The repository's existing vote-decision payload does not contain a `lane` property; `moltbook` is the fixed SQL lane binding only. This made otherwise valid vote claims fail closed before provider preparation.

## Corrective action

Remove only the unsupported payload-lane equality requirement. Keep the SQL lane binding fixed to `moltbook`, and retain the other payload identity, timestamp, pending status, direction and target-type checks. Preserve the new invalid-binding/no-provider-call regression.

No production calls or public actions were involved. This is a source/test correction only.
