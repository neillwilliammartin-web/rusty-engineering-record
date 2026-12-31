# Rusty current handover — 2026-12-31T04:03:15Z UTC

## Verified production state

- Migration 0012 is applied and verified by owner-approved workflow run [52890261035](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52890261035).
- Migration 0013 was applied by owner-dispatched workflow run [52895917887](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52895917887). Wrangler confirmed application; its compound post-apply verifier exited 1 without identifying the failed assertion.
- Independent read-only production verification run [52896942002](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52896942002), job 163762258297, succeeded at 03:52:26Z. It confirmed exactly one migration-ledger row, the exact reviewed partial-index SQL, and an EXPLAIN plan using `idx_rusty_runtime_terminal_jobs_updated`. Output: `definitionMatches: true`, `queryPlanUsesIndex: true`.
- Do not rerun migrations 0012 or 0013. The original compound-verifier failure remains unexplained, but production state is verified.

## Single Worker candidate — PR #1611

- State: **OPEN / DRAFT / UNMERGED / UNDEPLOYED**. It is the only open PR.
- Branch: `fix/rusty-d1-governor-20261230`.
- Latest exact head observed: `1ce059c408df45b2f80cfb0517852985fee73aa6`.
- Base branch `rusty-production-release-20261211` remains at `b5e0248095ff46fc4933b48b5b759b023c206d50`, matching the PR base.
- Exact-head checks as of 2026-12-31T04:03:15Z:
  - Source CI run 52898132164 — **success**, 2,833/2,833 tests, 199 workflow tests, 11 release-approval fixtures, reproducible production build and isolated dry-runs passed.
  - Offline verification run 52898132151 — **success**.
  - Candidate offline CPU profile run 52898132152 — **success**, diagnostic only.
  - First-pass writing run 52898132150 — **success**.
  - Independent Cron watchdog run 52898132167 — **success**.
  - Fast PR feedback run 52898132189 — **pending**.
- Therefore **5/6 checks pass; do not treat the latest head as fully validated yet**. The PR description still needs to be synchronised to this latest exact head after the final check completes.
- Latest candidate change increases the D1 snapshot freshness bound from 25 to 35 minutes; the conservative estimate horizon rises from 30 to 40 minutes. The x2 multiplier, daily working ceilings, 25% reserve, poller cadence and fail-closed rules remain unchanged. Evidence: `docs/evidence/2026-12-31-d1-snapshot-freshness-cadence-postchange.md`.

## D1 usage snapshot

- Latest successful scheduled account-wide reconciliation still visible is run [52893835141](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52893835141), retrieved at 03:26:44Z: 327,565 reads / 13,500 writes, one database with usage, no regression, completeness unverified and no watermark.
- At 2026-12-31T04:03:15Z, that snapshot is older than the new 35-minute governor freshness bound. The governor must keep new D1 work fail-closed until the next naturally scheduled reconciliation produces a fresh estimate. Do not manually dispatch the poller or query production D1 to refresh it.
- The latest migration preflight's earlier estimate (usage window through 03:38:53Z) was 377,042 projected reads / 16,446 writes, below 3.75m/75k working ceilings, but it is not a current snapshot.

## Release safety

- Merging PR #1611 to `rusty-production-release-20261211` triggers the controlled production Worker release. It stages the exact candidate, verifies current state, waits for the 90-second quiet window, promotes the exact version to 100%, creates/verifies the Workflow resource, and checks the final state.
- Cron must remain `15,45 * * * *`. Automatic rollback is prohibited; repair forward, with emergency rollback owner-triggered only.
- **Fresh explicit owner approval is required before merging/deploying.** Migration approvals and green CI do not authorise Worker deployment.
- Preserve £0, Cloudflare Free, Gemma 4 26B, public-only behaviour, no synthetic heartbeat/challenge replay/blind public retry, secret isolation, and do not touch Barry Onions.

## Next step

Wait for exact-head fast PR feedback. If the PR head changes, recheck all six workflows on the new SHA. Once all six pass and the next natural D1 reconciliation is fresh, complete the final release review and ask for explicit approval to merge PR #1611. Until then keep it draft/open/unmerged/undeployed.

## Audit pointers

- Production 0013 verification: `docs/evidence/2026-12-31-terminal-index-0013-postapply-verification-audit.md`.
- Original 0013 verifier failure: `docs/evidence/2026-12-31-terminal-index-0013-postapply-verification-prechange.md`.
- D1 snapshot freshness change: `docs/evidence/2026-12-31-d1-snapshot-freshness-cadence-postchange.md`.
