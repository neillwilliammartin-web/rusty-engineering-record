# Reserve-verifier release trigger — pre-change audit

**Recorded:** 2026-12-31T04:31:57Z UTC  
**Production release branch before change:** `rusty-production-release-20261211`  
**Exact branch head:** `c1ef339be63fea521d6997b3f1ef6d6de61f2144`  
**Merged diagnostics PR:** [#1641](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1641).

## Observed facts

- PR #1641 merged successfully as `c1ef339be63fea521d6997b3f1ef6d6de61f2144`.
- Its exact final PR head `beedf53e30593a15f917efb98ae825848689a66f` passed Source CI (2,834/2,834 tests, reproducible builds and isolated dry-runs), fast PR feedback, first-pass writing regression and offline CPU profile.
- The merge triggered Source CI and first-pass writing workflows on the release branch, but no controlled production release run.
- `.github/workflows/deploy-live-release.yml` includes `scripts/**` in its push paths while explicitly excluding `scripts/verify-rusty-d1-free-reserve.mjs` and `scripts/verify-rusty-cloudflare-free-reserve.mjs`.
- PR #1641 changed only the reserve-verifier helper, tests and evidence. It therefore did not match the controlled release path filter. The previous statement that the merge would restart the release was incorrect.
- The current approved Worker candidate from PR #1611 remains undeployed. The failed controlled release run 52900426640 stopped before artifact upload, staging or traffic changes; no production state changed.

## Planned narrow correction

- Treat both Cloudflare Free reserve verifier scripts as part of the controlled release acceptance path. A change to either verifier must rerun the full controlled release against the exact current release head; changing a release safety decision must not silently leave a pending approved candidate un-rechecked.
- Remove only the two reserve-verifier exclusions from the path filter. Keep `scripts/verify-rusty-release-approval.mjs` excluded so authorization-validator maintenance does not silently trigger promotion.
- Add a regression test that proves the reserve verifiers are included and the release-approval validator remains excluded.
- Add an explanatory source comment in the D1 reserve verifier so the same merge includes a verifier-path change and triggers the newly expanded path filter.
- Preserve the existing owner-identity, merged-PR, exact-head, concurrency, 90-second quiet guard, non-D1 reserve, CPU, D1 fail-closed, staging, exact-artifact and 100%-traffic checks. No manual dispatch or direct deployment.

## Safety

This changes only the release workflow's path filter and its offline regression test; it does not change Worker runtime code or bypass any gate. No direct Cloudflare query, D1 read/write/migration, Worker/Workflow/Cron mutation, manual Workflow dispatch, synthetic heartbeat, challenge replay, public Moltbook action, secret/model/quota change, paid service or automatic rollback is authorised or planned. The same owner-approved PR #1611 Worker candidate is the only deployment target.