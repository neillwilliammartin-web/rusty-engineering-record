# Rusty D1 query-cost and completeness ledger

**Reviewed:** 2026-12-30T23:37:28.694Z UTC  
**Exact candidate head:** `dc9c0f5683092227643312c36ab5cb9527f45017`  
**Scope:** heartbeat repository SQL catalogue, research repository history windows, stale-action recovery and known source bounds.

## Heartbeat repository inventory

The heartbeat repository contains 57 SQL catalogue statements. The initial inventory found 28 statements with an explicit SQL `LIMIT`; the remaining statements are writes, point lookups, aggregates, or reads whose input/source is bounded by validated IDs, day counters or caller caps. No further confirmed unbounded fan-out was found after the stale-action fix.

| Read/write family | Bound or protection | Assessment |
|---|---|---|
| Job candidate history | 5,001-row sentinel against 5,000-record cap; indexed by runtime job priority/due fields | Bounded; current authorised production count is 1,330 jobs |
| Stale running jobs | 2,000 per recovery pass; next pass sees remaining rows after resolved jobs leave the running state | Bounded batches; unresolved work keeps lease held |
| Stale public-action owners | 2,000 owner windows plus overflow detection; latest intent only per owner via `idx_rusty_runtime_action_parent_created` | Historical retry fan-out removed; latest uncertain intent remains held |
| Public-action state by job IDs | Validated JSON ID list, max 90; one latest-intent lookup per owner | Bounded indexed lookups |
| Pending public submissions | Candidate window 2,000, output max 50 | Bounded |
| Pending notifications | Output max 500; notification/page-state ID lookups are capped | Bounded |
| Public-action history | Source window 2,000; returned page max 200 | Bounded |
| Daily usage reservation window | 1,001-row sentinel; max 1,000 reservation attempts/day; chain depth max 3 | Aggregate reads have explicit source and JSON expansion bounds |
| Shared comment-reply budget | Published comment ceiling 50/day across profiles; reservation and latest-intent lookups use exact job/idempotency keys | Bounded by daily action budget |
| Submitted-post attempt count | Day-scoped indexed range; constrained by 5 original posts/day and 48 recovery-attempt cap | Bounded by business limits, not SQL LIMIT |
| Events and runtime records | Bulk event writes max 100; event/job ID lists validated; singleton updates use primary keys | Bounded inputs/point writes |

## Research repository history

- Discovery context keeps lifetime joined-discussion, joined-conversation and muted-discussion blockers, each with a 2,001-row sentinel. Only unjoined discussion candidates are filtered to the existing 72-hour eligibility window and use their own 2,001-row source sentinel.
- Candidate-window overflow is counted before payload-status filtering, so 2,000 filtered output candidates cannot conceal a truncated source window.
- If any lifetime blocker window or the fresh candidate window is incomplete, new thread reads/drafts/public-action jobs are held. Discovered candidate records can still be persisted.
- The existing due-joined-conversation selector still takes a 2,000-record recent window before due filtering and returns at most 100. This can delay/starve older due conversations if the history grows beyond the window. It is a throughput limitation requiring durable keyset cursor paging; it is not silently claimed complete.
- Profile B discussion-candidate selection keeps its 24-record per-query cap. Completed work-unit IDs are now excluded inside the source CTE before that cap, so completed rows no longer consume slots. The completed-key list is capped at 50; conservative planning allows up to 50 additional indexed candidate entries examined when those IDs match. Other ineligible rows (queued/terminal/cooldown/future retry) still consume source slots; bounded resumable candidate paging remains the intended fix. Do not raise 24.

## Free-plan usage controls

- Provider hard limits remain 5m rows read and 100k rows written/day.
- Working ceilings remain 3.75m reads and 75k writes (25% reserve).
- Fresh Insights snapshots without provider completeness watermark are explicitly estimated, not verified. The estimate includes a 30-minute tail horizon and 2x historical/current-day rate allowance. Missing/stale/regressed/inconsistent snapshots remain blocked.
- Candidate migration 0010 adds the conversation cursor and history-generation triggers; it is not applied to production. The D1 estimate itself still uses the existing snapshot record and adds no migration.

## Production evidence and boundaries

- One owner-authorised read-only production D1 job-history count returned 1,330 rows, read 1,330 and wrote zero. No other production D1 query was run for this audit.
- No production D1 migration/write, Worker deployment, Workflow dispatch, synthetic heartbeat, challenge replay or public Moltbook action was performed.
- The offline CPU profile is not Cloudflare CPU evidence. Production CPU acceptance remains post-deployment natural :15/:45 observations, with Cron and direct Workflow-step p95 and max each strictly below 10 ms.
- No automatic rollback; repair-forward only. Barry Onions untouched.


## Latest candidate test checkpoint — 2026-12-30T22:56:39.469Z UTC

- Candidate head `6b1b82954e414e8706acb01cf038ed2ca8c1fd92` passed all six GitHub Actions workflows.
- Full offline suite 2,789 passed, zero failed. Five production/isolated Worker dry-runs completed; the candidate artifact was produced. Offline CPU profiling generated 46 isolated Node/V8 profiles and remains diagnostic only.
- The discussion-history correction preserves lifetime joined/muted blockers and applies the 72-hour cutoff only to unjoined candidates. The regression for old joined/muted blockers and stale candidates passed.
- PR #1611 remains draft/open/mergeable/unmerged. No production deployment, D1 write/migration, Workflow dispatch or public Moltbook action was performed.


## Profile B completed-candidate source-window correction — 2026-12-30T23:37:28.694Z UTC

- Moving completed IDs into the source CTE keeps the returned source page capped at 24 while allowing the indexed scan to step past completed rows. Maximum completed-key list size is 50; plan for at most 50 extra index entries examined when all keys are present in the scanned range.
- This is a conservative query-planning allowance only. No production measurement of the additional rows read was made. The 24-record limit remains unchanged.


## Latest scheduled account-wide snapshot — 2026-12-30T23:38:44.165Z

- Source: existing scheduled reconciliation run `52863614764` on `main` (`7d4bcd2617daa69f943967ae057a56d4204e9ec3`); retrieved from its GitHub Actions log, not a new Cloudflare call by this continuation.
- Provider-reported window counters: **3,652,747 rows read**, **21,437 rows written**, one database with usage, 20 poller calls today, `snapshotRegression=false`. The production `main` snapshot is still `unverified` and has no completeness watermark.
- Applying the candidate conservative estimator (30-minute tail; maximum of fixed historical and current-day-average rates; 2× multiplier) yields a read tail allowance of **616,164** and write tail allowance of **942**, for estimated totals **4,268,911 reads** and **22,379 writes**.
- Estimated reads exceed the 3.75m working ceiling by **518,911** but remain below the 5m hard ceiling. Estimated writes remain below the 75k working ceiling. Keep new D1 spending closed. This projection is not provider-verified and does not block a code-only release with no production D1 usage.


## Profile B candidate cursor — 2026-12-30T23:59:04.687Z UTC

- Profile B now has a separate resumable candidate scan. Each source query remains capped at 24 and keyset-paged on the existing kind/created index. A single invocation scans at most four pages (96 returned rows) before yielding; up to 50 completed candidate IDs may be stepped past in the same scan. Plan conservatively for 146 candidate index entries examined, plus cursor/generation metadata reads and writes. This is not a measured provider billing figure.
- Candidate scans use the existing candidate-history generation trigger. The scan definition also fences recent community history, completed candidate keys, freshness and prompt version. A pending scan holds the Profile B research lane before conversation/RSS; it does not consume an external Moltbook thread read.
- The 24-row per-query limit remains unchanged. Candidate migration 0010 is still unapplied in production.
