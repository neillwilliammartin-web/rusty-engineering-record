# Rusty D1 usage poller review — 2027-01-02

**Scope:** source-only review of the scheduled Rusty D1 account-usage poller and its offline tests. No workflow was manually dispatched; no D1/AI/public-action test was run.

## Existing production workflow

- Scheduled at `10,40 * * * *`, before the main Worker Cron at `:15,`:45.
- Concurrency group serialises poller runs; `cancel-in-progress: false`.
- The workflow checks out `${{ github.sha }}` and runs offline poller regression/contract tests before the Cloudflare reconciliation step.
- The workflow has no explicit GitHub Environment declaration/approval gate. Exact repository secret/token scope remains UNKNOWN.

The candidate branch's workflow was missing the exact-SHA checkout and preflight test step. It has been updated from the current main workflow, and the corresponding offline workflow contract test has been restored to this branch. No schedule was manually triggered.

## Snapshot semantics

The candidate poller deliberately marks the snapshot `estimated` and leaves the completeness watermark absent when the provider supplies no documented completeness evidence. Do not upgrade this to verified based on a query-window end alone.

The candidate script detects a same-day total regression or earlier query-window end and sets `snapshotRegression=true`, but still performs an unconditional `INSERT … ON CONFLICT DO UPDATE` replacing the `latest` payload. The current regression test verifies the flag and the write, but does not verify preservation of the previous high-water. A lower/regressed response can therefore replace a higher previous estimate.

Required correction before release:
- On regression, retain the prior high-water (or retain separate observed/high-water fields and make the estimate use the conservative high-water).
- Guard the read/compute/write with payload CAS or an equivalent monotonic predicate.
- Use `RETURNING` plus exact readback for ambiguous outcomes; `meta.changes` alone is insufficient.
- Add offline tests for lower totals, earlier query-window end, stale previous payload/concurrent writer, timeout-after-commit and same-window idempotency.
- Keep provider completeness status estimated unless documented completeness evidence is present.

## Account boundary and privacy

The poller queries account-wide D1 Insights because the D1 allowance is account-scoped. Its test fixtures include synthetic names such as `barry-db` and `ai-factory-db`; these are test data only, not evidence of live resources. Do not query or change Barry. The exact Cloudflare API token scope and account boundary remain UNKNOWN; keep database names out of routine logs and do not claim per-database token isolation.

## Release classification

- Schedule/concurrency and preflight test contract: source verified.
- Current snapshot completeness: estimated/unverified; no watermark PASS.
- Regression-safe monotonic write/CAS: NOT IMPLEMENTED.
- Exact GitHub secret token scope/environment protection: UNKNOWN.
- Production poller: not manually run for this review.
- Production release: NO-GO until all independent gates pass.
