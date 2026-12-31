# Rusty current handover — 2026-12-31T03:59:14Z UTC

## Current verified state

### Production D1 migrations

- Migration 0012 is applied and verified by owner-approved workflow run [52890261035](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52890261035).
- Migration 0013 was applied by owner-dispatched workflow run [52895917887](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52895917887). Wrangler confirmed application. Its compound post-apply verifier exited 1 without identifying the failed assertion.
- The production state was independently verified by the separate read-only workflow run [52896942002](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52896942002), job 163762258297, completed successfully at 2026-12-31T03:52:26Z:
  - exactly one migration-ledger entry for `0013_rusty_terminal_job_updated_index.sql`;
  - exact expected index name `idx_rusty_runtime_terminal_jobs_updated`;
  - exact reviewed partial-index SQL definition;
  - `EXPLAIN QUERY PLAN` names the index for the terminal-job query.
- The verifier output was `definitionMatches: true` and `queryPlanUsesIndex: true`.
- The original compound-verifier failure remains undiagnosed. The production migration and index state are no longer uncertain.
- Do not rerun migrations 0012 or 0013.

### Worker candidate PR #1611

- State: **OPEN / DRAFT / UNMERGED / UNDEPLOYED**.
- Branch: `fix/rusty-d1-governor-20261230`.
- Exact candidate head: `a596405365a0f31b35fa066608036e53e8f5cb23`.
- Base: `rusty-production-release-20261211`, exact current base SHA `b5e0248095ff46fc4933b48b5b759b023c206d50` (base is current).
- All six exact-head pull-request workflows pass:
  - Source CI: run 52895485549.
  - Fast PR feedback: run 52895485511.
  - Offline CPU profile: run 52895485554 (diagnostic only).
  - Offline verification: run 52895485448.
  - First-pass writing: run 52895485544.
  - Independent Cron watchdog: run 52895485482.
- Source CI reports 2,832 tests passed with zero failures; 199 workflow tests and 11 release-validator tests also passed. Production/isolated build dry-runs and exact artifact checks passed.
- PR #1611 description has been corrected to include the successful production 0013 readback.

### D1 account headroom evidence

- The most recent available migration preflight snapshot was from usage window `2026-12-31T00:00:00Z` to `2026-12-31T03:38:53Z`, read during run 52895917887.
- It reported 327,567 account-wide rows read and 13,501 written, plus a conservative five-minute tail estimate of 7,483 reads and 309 writes.
- Projected totals were **377,042 reads / 16,446 writes**, below the protected working ceilings of **3,750,000 reads / 75,000 writes**.
- This remains an **unverified estimate**, not a provider-certified completeness guarantee. The account-wide poller and governor must preserve the estimate label and fail closed on stale, regressed, malformed or insufficient snapshots.
- The controlled Worker release itself performs no production D1 row reads, writes or migrations; its release workflow independently checks the other Cloudflare Free reserves, CPU evidence, Cron, Workflow inventory, idle window and exact artifact before promotion.

## Release workflow and safety

- Merging PR #1611 to `rusty-production-release-20261211` starts the controlled production Worker release. It stages the exact candidate, checks current deployment/Workflow/Cron state, waits for the 90-second quiet window, promotes the exact version to 100%, creates/verifies the production Workflow resource and verifies the final state.
- Production Cron must remain `15,45 * * * *`.
- Automatic rollback is prohibited. A failed post-promotion gate means attention-required and manual repair-forward; emergency rollback is owner-triggered only.
- **No Worker deployment approval is inferred from the migration approvals or green CI.** Fresh explicit owner approval is still required before merging PR #1611.
- Preserve £0, Cloudflare Free, Gemma 4 26B, public-only behaviour, no synthetic heartbeats, no challenge replay, no blind public retry, and no secret exposure. Do not touch Barry Onions.

## Next action

Complete one final read-only release review if needed, then ask the owner for explicit approval to merge PR #1611 and start the controlled Worker deployment. Until that approval is given, keep PR #1611 draft/open/unmerged and make no production Worker, Cron, Workflow or public Moltbook changes.

## Latest audit pointers

- Production 0013 verification: `docs/evidence/2026-12-31-terminal-index-0013-postapply-verification-audit.md`.
- Migration preflight and original post-apply failure: `docs/evidence/2026-12-31-terminal-index-0013-postapply-verification-prechange.md`.
- Current status and branch/PR status are updated at the top of `CURRENT-STATUS.md`, `BRANCH-AND-PR-STATUS.md` and `WORK-RESUME-STATE.md`.
