# Claimed research task update — status validator failure

**Recorded:** 2026-12-30T17:39:22.469Z UTC  
**Affected head:** `b05ccf98ddb9e830253da12323c1bb2ee9dbbf6d`  
**Evidence:** offline suite, fast feedback and CPU-profile full regression failed; 2,724/2,727 tests passed.

## Diagnosis

The current `research-task-update-claimed` validator still requires the *new payload* status to equal `in_progress`. That is incorrect: the SQL predicate checks that the stored row is still `in_progress`, while the update payload is allowed to transition to `completed` (and other non-empty lifecycle statuses). The existing integration test demonstrates the completed transition. This explains all three observed failures, including the stale-worker fence test which expects the repository-level claim-lost error rather than a validator rejection.

## Planned fix

Change only the payload status validation to require a non-empty string. Preserve the SQL's stored-row `in_progress` and claim-token/expiry compare-and-swap predicates, all other binding checks, cache semantics, and return behaviour. Add a test that the terminal payload passes admission and that a wrong/empty status is rejected before provider preparation. Re-run all workflows on the exact resulting head.

## Safety

Source-only correction; no live Cloudflare, production D1, Worker deployment, or Moltbook public action.
