# Release-gate diagnostic trigger — pre-change audit

**Recorded:** 2026-12-31T04:34Z UTC  
**Release branch head:** `c1ef339be63fea521d6997b3f1ef6d6de61f2144`  
**Merged diagnostic PR:** [#1641](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1641)

## Observed facts

- PR #1641 merged the read-only unknown-Workflow diagnostic into the dedicated production release branch.
- Exact tested code head `9e68072a8c61cb11c70eeca9ff566c7c16806f9b` passed Source CI (2,834/2,834 tests), fast feedback, first-pass writing regression and offline CPU profile. The final evidence-only commit's Source CI and first-pass writing checks also passed.
- The controlled release workflow's push path filter explicitly excludes `scripts/verify-rusty-d1-free-reserve.mjs`. Therefore merging the diagnostic fix did not trigger another controlled release preflight.
- The original candidate remains undeployed after release run 52900426640 stopped at the unknown errored-Workflow gate. That failure remains unverified and must continue to block traffic promotion until the exact current incident is diagnosed and safely resolved.

## Decision

Remove only the exclusion for `scripts/verify-rusty-d1-free-reserve.mjs` so changes to the release reserve gate itself trigger the existing controlled release workflow. Add a source comment documenting why its diagnostics are release-critical. Keep the exclusions for the other two scripts, every existing release guard, exact owner-merged-PR authorization, all Free-plan limits and the unknown-error fail-closed condition unchanged.

This makes a change to the critical release gate run its own full preflight; it does not dispatch a live Cloudflare Workflow, poller or heartbeat manually.

## Safety

No production API call, D1 query/migration, Cloudflare Workflow dispatch, synthetic heartbeat, Worker deployment, public Moltbook action, quota change or automatic rollback is performed by this repository-only patch. The next deployment attempt must still pass the full controlled release.
