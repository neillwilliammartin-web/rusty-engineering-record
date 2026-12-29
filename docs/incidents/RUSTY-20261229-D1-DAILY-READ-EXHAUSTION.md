# Rusty 2026-12-29 D1 daily-read exhaustion — evidence-limited incident record

**Incident date:** 2026-12-29 UTC (workstream date; exact onset time not established here)  
**Status:** investigation and offline remediation in progress  
**Production evidence level:** limited — no live Cloudflare usage or Worker telemetry was queried during this engineering pass.

## Executive summary

This workstream addresses a D1 daily-read exhaustion concern and the risk that Rusty's scheduled work can be blocked before the UTC day is complete. The Free account ceilings used by the project are 5,000,000 rows read and 100,000 rows written per UTC day. The objective is to pace actual usage across 48 natural heartbeat slots without hiding real failures or weakening public-action safety.

This record deliberately does not state an exact production exhaustion timestamp, actual daily row total, or a proven single root cause: current Cloudflare usage and production logs were not queried because live Cloudflare calls are not authorised for engineering/diagnostics. The repository's offline query evidence identifies inefficient history scans and a confirmed due-job ordering defect, but those findings are not proof that any one query caused the production exhaustion concern.

## What is established

- The project must stay on Cloudflare Free with a £0 budget; no paid fallback or quota increase is in scope.
- The daily D1 account ceilings are 5,000,000 rows read and 100,000 rows written.
- The account-wide verifier covers two D1 databases. The Worker runtime meter currently observes only rusty-balls-v1-live; the second required database is not directly metered by the runtime.
- The user has explicitly confirmed that all Cloudflare account resources and allowances are for Rusty. No hypothetical non-Rusty capacity reserve should be deducted. Actual usage from both databases still counts against the same account ceiling.
- Historical account evidence from 2026-12-08 recorded 2,611 rows read and 868 rows written account-wide, including 141 reads and 47 writes outside the Worker-bound database. This is a partial-day historical observation, not current usage or a safe daily maximum.
- Phase 1 D1 metering is implemented in PR #1587. It records rows read/written and unknown metadata for the Worker-bound D1 adapter, carries summaries through durable Workflow results, and reuses stored summaries on replay without re-executing D1.
- The confirmed due-job starvation defect was reproduced by a deterministic repository-level test: SQL LIMIT selected older recovery jobs before the JS fresh-before-recovery ordering, omitting later fresh comments. The priority-aware bounded-lane correction now passes the full offline suite.

## Offline query evidence

- RSS self-context lookup: a dedicated partial index reduced local SQLite VM work by about 98.5% in the sparse 50k-record fixture and reduced the no-match fixture from about 200,030 to 10 VM steps. Candidate migration 0010 remains un-applied; no live migration is authorised.
- Public-comment history: candidate indexes had workload-sensitive scan benefits but material synthetic write/storage costs or adverse dense-outcome behaviour. No index change was adopted.
- Open-job listing: branch-split partial-index experiments had mixed results and material write/storage trade-offs. No source or migration change was adopted.
- Primary due-job selector: the confirmed starvation issue was fixed using bounded fresh/recovery lanes. Both query plans use the existing composite due index without a temporary ORDER BY B-tree in the exact mixed-state fixture. The final implementation passed 2,609 offline tests with zero failures.
- SQLite VM steps are local proxies only. They are not D1 rows_read, billed usage, production latency or production CPU measurements.

## Root cause status

**No single production root cause is asserted in this record.** The evidence supports two separate findings:

1. The metering gap: runtime usage snapshots cover one Worker-bound D1 database, while the account-wide allowance is shared across two required databases. A Worker-only counter cannot prove remaining account-wide allowance.
2. The selector correctness issue: SQL LIMIT was applied before fresh-before-recovery reordering, which could starve fresh work behind an older recovery backlog. This is a confirmed code defect and has been corrected offline; it is not established as the cause of daily-read exhaustion.

Potential scan-heavy hot paths were investigated offline, but no live usage distribution or query-level production attribution was collected. Further attribution requires an already-authorised evidence source or fresh explicit permission for an appropriate production observation; it must not be inferred from synthetic fixtures.

## Actions completed

- Implemented Worker-bound D1 metering across the heartbeat, research and community-action-budget repositories, Cron preflight and durable Workflow step/replay boundaries.
- Preserved partial usage on failure and marks missing/legacy metadata unknown rather than zero.
- Added offline query-plan and differential evidence for RSS context, public-comment history, open jobs and the primary due-job selector.
- Fixed due-job recovery backlog starvation while preserving priority, GET-only recovery, exact identity checks and public-action safeguards.
- Passed exact source CI on source/test head d87fab052250348a6452cac398b9fbc02861aa33: 2,609 passed, zero failed. Fast feedback, offline verification, first-pass writing and offline CPU profile also passed. Reproducible build/archive and isolated build/runtime dry runs passed.
- Created a separate Phase 2 account-wide governor design. It remains blocked until actual use of both databases can be reconciled without an extra per-heartbeat Cloudflare request; fail closed while the account-wide total is unknown.

## Actions not taken

- No current Cloudflare account usage or production Workers Observability data fetched.
- No D1/KV reads, writes, schema migrations or index changes in production.
- No Worker/Workflow deployment, restart, pause or manual trigger.
- No synthetic heartbeat, challenge replay, public Moltbook post/comment/reply or other fake interaction.
- No paid plan, paid fallback, model switch, secret change or quota increase.

## Remaining work

1. Complete offline cost comparison for the final priority-aware due-job lane implementation and clearly separate SQLite VM proxy results from D1 measurements.
2. Finish Task 4's exact-query plan and scan-bound evidence for all hot runtime/research paths, including randomized result-order and freshness cases where required.
3. Inventory all account D1 consumers from already-authorised GitHub source/config evidence. If the second database cannot be fully accounted for, retain fail-closed Phase 2 behaviour.
4. Implement the daily governor only in a separate PR after account-wide accounting is demonstrably complete and the 48-slot concurrency, replay, interruption and UTC rollover tests pass.
5. Keep PR #1587 draft, unmerged and undeployed until the separate release decision and any required migration authorisation.

## Safety and reporting

All findings in this record are evidence-scoped. Offline tests, SQLite VM proxies, build dry runs and source audits must never be presented as live production proof. Any future production observation must have fresh explicit authorisation, a narrow query scope and a timestamped audit entry. Genuine platform failures and unknown public outcomes remain visible; no uncertain action is to be relabelled as success.

## 2026-12-29T23:00Z UTC — further offline evidence and account analytics option

### Final due-job lane cost comparison

The final priority-aware conditional lane implementation has now been benchmarked against one-query SQL recovery-aware ordering on 100,000 historical completed rows and six synthetic fresh/recovery/priority distributions. Both strategies returned identical ordered IDs. The lane queries used the existing due index without a temporary ORDER BY B-tree. The final lanes were much cheaper in fresh-heavy same-priority fixtures, close to the SQL CASE strategy in recovery-heavy fixtures, but about 2.35× its VM proxy in one case with 2,000 priority-2 fresh jobs and 500 priority-1 recovery jobs. A more complex priority-probe variant was tested and rejected. These are approximate local SQLite VM instructions, not D1 rows_read or CPU. Full figures and limitations: `docs/evidence/2026-12-29-due-job-final-priority-lane-vm-benchmark.md`.

### Account-wide reconciliation source

Public Cloudflare documentation identifies a beta D1 Insights databases endpoint that reports rows_read/rows_written by database over an explicit time window, with totals Cloudflare says match billing and include queries, imports, exports, successful and failed batches. Usage appears a few minutes after a batch. This may provide a periodic account-wide reconciliation source without a D1 query on every heartbeat. It does not remove the reporting-delay tail: the governor must retain the exact confirmed `query_window` watermark and fail closed or establish an evidence-backed upper bound for second-database use after that watermark. No account API call, token, live usage or Cloudflare resource was accessed. Full evidence: `docs/evidence/2026-12-29-d1-account-wide-insights-reconciliation-design.md`.

### Updated remaining-work status

1. **Final due-job lane offline cost comparison: complete.** It is documented with explicit trade-offs and no D1 savings claim.
2. **Task 4 all-hot-path query evidence: still in progress.** Existing evidence covers RSS context, public-comment history, open jobs, discussion-candidate ordering and due-job selection. Remaining audit should check other high-volume repository/runtime reads and record where no change is justified.
3. **Account D1 consumer inventory and account-wide reconciliation: still in progress.** The public Insights endpoint is a candidate, not an implemented or live-validated source. No live calls without fresh authorisation.
4. **Phase 2 governor: still separate and not implemented.** It must handle watermark delay, both databases, reservations, concurrent work, replay, interruption and UTC rollover, and fail closed while actual account-wide usage is unknown.

No production, Cloudflare/D1/KV, Worker/Workflow or public Moltbook operation occurred.

## 2026-12-29T23:15:00Z UTC — offline query audit and account source inventory checkpoint

### Latest exact-source validation

- Corrected the underfilled fresh-lane selector so the recovery query retains the full requested limit when higher-priority recoveries may displace lower-priority fresh jobs. The regression with three priority-1 recoveries, one priority-2 fresh job and limit three now passes.
- Added a 10,000-row SQLite community-budget fixture covering the real day/bucket aggregate and conditional reservation SQL. Its plans use the community-budget, usage-reservation and idempotency indexes without a full reservation-table scan.
- Exact source/test head dca3ab9dfd8d7e5a7d3cdb47acdeb4147220c99d passed all five workflows: Source CI, fast PR feedback, offline verification, first-pass writing and offline CPU profile. The full offline suite, exact-SHA acceptance proof, repeatable production build/archive and isolated build/runtime dry-runs passed. PR head e4295d1efefd38b58cc87cf9c0d40ecb7e3ecf3f is later documentation-only. No deployment or production operation.

### Repository-level D1 consumer inventory

- wrangler.production-live.jsonc and wrangler.production-stage.jsonc bind only rusty-balls-v1-live (primary database).
- wrangler.isolated-runtime.jsonc is the only repository configuration binding rusty-isolated-clean-test-20261210 (the second database). The source CI only runs a local wrangler deploy --dry-run against this config. The isolated-runtime deployment workflow is permanently disabled; it is not a live consumer in the current repository workflow.
- Offline/default and local restart-test configs have no real account D1 binding or use a synthetic all-zero local database ID. The second database is therefore test-only in the repository's current deployment configuration.
- This is a repository-level finding, not proof that no other account Worker/script can access the second database. The account-wide D1 Insights endpoint must still count every database and any external consumer. No live account inventory or usage was queried.

### Existing D1 operational headroom policy

- Hard Cloudflare Free ceilings remain 5,000,000 rows read and 100,000 rows written per UTC day; the full account allocation belongs to Rusty. No hypothetical non-Rusty share is deducted.
- The existing release verifier uses 3,750,000 reads and 75,000 writes as its normal working ceilings, leaving 1,250,000 reads and 25,000 writes as protected operational headroom. This is an existing safety policy, not a reservation for another user. The 2026-12-27 release record documents a genuine breach of the working read ceiling (3,765,789 reads; 8,347 writes), which stopped the release before upload/staging/traffic changes.
- Do not silently remove or enlarge this established headroom while designing the governor. It remains Rusty's own operational safety margin inside the full account limits. Any change requires evidence and a separate owner decision; no new arbitrary reserve is proposed.

### Task 4 closure boundary

The offline query-plan and scan-bound review is complete for the reviewed runtime/research paths, including the 10,000-row community-budget fixture and the exact public-action submission scan probe. Five residual scans remain deliberately unbounded by row count: newest-10 visible-comment qualification, dynamic 72-hour candidate selection, broad held-job recovery, pending public-action submission selection, and pending usage-reservation recovery lookup. Existing differential and write/storage evidence does not justify early caps or new indexes. The repository has no authoritative production D1 query-level usage frames for these paths, and no live Cloudflare telemetry was accessed; no production root cause is claimed.

## Live read-only confirmation — 2026-12-29T23:56:53Z UTC

A fresh owner-authorised, read-only Cloudflare investigation supersedes the earlier evidence-limited statement that no live usage or Workflow telemetry had been queried. No production mutation, D1/KV query, Worker trigger, Workflow restart, public Moltbook action or deployment was performed.

### Account-wide D1 Insights result

The account D1 Insights databases endpoint was queried for the exact UTC window `2026-12-29T00:00:00Z` through `2026-12-30T00:00:00Z`. Cloudflare returned the same requested `query_window` and one database with activity:

| Database | Rows read | Rows written | Queries |
|---|---:|---:|---:|
| `rusty-balls-v1-live` (`7d3e71bd-77c5-4840-9e72-f38686a900b6`) | 6,389,923 | 1,917 | 1,959 |

The isolated database `rusty-isolated-clean-test-20261210` (`beef045c-1d5a-416d-b76b-0468a1065167`) was not returned in the usage result, consistent with no recorded activity in this window. This is an account-wide billing-matched D1 Insights response, not a per-query attribution report.

The observed read total exceeds the 5,000,000-row Free daily hard limit by 1,389,923 and the existing 3,750,000-row working ceiling by 2,639,923. Writes remain below both the 100,000 hard limit and 75,000 working ceiling. The response confirms the requested time window but does not prove ingestion completeness through the current time; Cloudflare documents a few-minute delay without a maximum or complete-through watermark.

### Workflow failure inventory

The account Workflow inventory returned 47 retained errored Rusty research instances. They divide into:

- 39 instances on 29 December, from the 04:45 through 23:45 scheduled slots, spanning both profiles and Workflow version `33ca2c2e`. Read-only detail inspection confirmed daily D1 rows-read exhaustion as the cause in the inspected instances; the complete inventory was retained for exact-instance matching.
- 8 earlier, distinct historical incidents already covered by the narrow exact-instance register: five readback-recovery budget failures, one Profile B permission violation, one Worker request-limit failure and one heartbeat event-ID conflict.

Do not add the 39 current D1-exhaustion instances to the historical allowlist as though they were harmless pre-release defects. They are genuine resource-exhaustion failures and must remain visible until the code prevents recurrence and the natural production evidence confirms recovery.

### Engineering consequence

PR #1587 Phase 1 metering is merged in source but not deployed. It measures the Worker-bound database per durable step; it is not the account-wide governor. The account-wide Phase 2 design still lacks a defensible delayed-tail policy and proof that every possible account consumer is covered. A Worker-only counter or a `query_window.to` value must not be represented as a complete account-wide watermark.

The consolidated candidate must therefore:

1. Prevent new D1 work from starting when the daily allowance cannot be safely established or the protected working ceiling has been breached.
2. Preserve the existing 1,250,000-read / 25,000-write operational headroom inside Rusty's full Free allocation.
3. Account for measured D1 use and unknown/failed-query metadata without counting durable Workflow replays twice.
4. Prove safe pacing across all 48 natural slots, both profiles, overlapping/replayed work and UTC rollover; no guessed delay bound or arbitrary reserve.
5. Keep the account-wide release check hard-failing on this observed 29 December total; do not bypass it to force deployment.

**Current disposition:** production remains unchanged. The existing release workflow is held at the unexplained errored Workflow-instance gate; the 29 December D1 exhaustion is now explained by direct account-wide usage evidence. A single consolidated candidate is being prepared from the production release branch. It is not yet code-complete, validated, merged or deployed.


## Offline runtime and release-gate source audit — 2026-12-29T23:56:53Z UTC

Reviewed the exact source on the candidate branch (based on the production release commit):

- `src/worker/scheduled-handler.js` creates a D1 meter for Cron preflight and carries its snapshot into the Workflow payload. It stops early when Cloudflare itself returns a recognised D1 daily-limit error (including provider error 7500). It does not reserve or enforce a daily per-slot read/write allowance before starting work.
- `src/persistence/d1-usage-meter.js` measures provider rows-read/rows-written metadata after each query and marks missing/invalid/failed metadata unknown. It does not enforce a daily budget or share an account-wide reservation across Workflow instances.
- `src/worker/d1-metered-workflow-step.js` preserves per-step usage in durable results and restores saved usage on replay without double-counting completed steps. This is measurement, not a cross-heartbeat daily governor.
- `scripts/verify-rusty-d1-free-reserve.mjs` is a pure evaluator over supplied account snapshots. It validates exact requested time bounds, complete account database inventory, and the 3.75m/75k working ceilings. The source audit found no live D1 Insights poller feeding this evaluator during normal heartbeats.

This establishes the missing safety layer: existing code can identify provider exhaustion and report measured usage, but it cannot prevent a new heartbeat from consuming more than its fair share of the daily allowance. A naive post-query per-slot cap cannot guarantee the hard ceiling because the query that crosses the cap has already consumed its rows, and the reviewed residual scans have no proven maximum D1 rows-read cost. Do not claim a strict governor without a defensible bound or complete metering/reservation of every account consumer.

**Candidate decision:** keep Phase 2 fail-closed until the governor design is proven. Do not add a D1 migration to this candidate (the protected release workflow rejects migration diffs), do not add an extra D1 query per statement, and do not invent a Cloudflare Insights delay maximum. This is a real release blocker, not a documentation-only warning.
