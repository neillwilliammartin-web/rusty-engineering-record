# Exact-head schedule and D1 regression failures — pre-change audit

**Recorded:** 2026-12-30T18:05:47.682Z UTC
**PR:** #1611
**Reviewed candidate head:** 567a17d73b5232fb20e86ad4cc4a43e60e4c80fb
**Workflow evidence:** Source CI run 52808830409; offline CPU profile run 52808830312.

## Confirmed schedule failures

- `src/application/heartbeat-scheduler.js` still maps wake minutes 10/40 to profiles A/B.
- `src/application/heartbeat-engine.js` research-phase selection still maps scheduled minutes 10/40 to profiles A/B.
- D1 preflight fixtures in `tests/worker/index.test.js` still pass :40 as the Worker scheduled slot, although :40 belongs to the separate account-wide usage poller. The Worker slot is :45; the poller snapshot timestamp and query watermark at :40 must remain unchanged.
- Two scheduler test expectations retain the wrong logical heartbeat ID: a :15 wake expected an ID for :45, and a held Profile A heartbeat with a :15 slot expected an ID for :45.
- The heartbeat-engine test that expects Profile A supplies a :45 scheduled slot and must use :15 to match its assertion.

## Other observed failure family

Runtime tests also reject catalogue operations `research-records-by-kind-lane-read` and `research-records-by-kind-read` before D1 provider execution. This is a separate query-catalogue binding/admission issue and must be investigated against the exact SQL templates and actual bindings. Do not weaken default-deny or strict binding checks to make tests pass.

One prompt wording assertion and one community-budget assertion also fail in the full suite; inspect their source/test contract separately rather than treating them as schedule failures.

## Planned correction and boundary

- Restore the remaining profile-minute selectors to :15/:45.
- Correct only Worker scheduled-slot fixtures; retain :10/:40 poller snapshot times.
- Keep D1 query admission strict and fix the exact catalogue binding mismatch after source inspection.
- Re-run the full exact-head test and CPU profile workflows.
- No live Cloudflare, D1, Worker, Workflow, poller or Moltbook action.
