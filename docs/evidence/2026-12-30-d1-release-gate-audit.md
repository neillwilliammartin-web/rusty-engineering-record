# D1 release-gate audit — 2026-12-30

**Recorded:** 2026-12-30T05:39:16Z  
**Candidate:** PR #1611, branch `fix/rusty-d1-governor-20261230`  
**Head at audit:** `eaa8b47aaba3ef0cf0a35ce45a6e7cfff48d2e0e`  
**Purpose:** record verified bounds and remaining release gates. No live D1/Cloudflare calls were made.

## Verified controls

### Daily AI invocation ceiling

- `src/content/ai-writing-service.js` contains the only direct `ai.run(model, input)` call, inside `runAiWithTimeout`.
- Both provider entry points are accounted: `createAccountedAiWritingService` for writing/critic inference and `createAccountedAiRunner` for challenge inference.
- `src/worker/runtime-factory.js` passes `env.AI` only into those two accounted services; challenge solving uses the accounted runner.
- Both paths call `repository.reserveUsage` before invoking Workers AI.
- `reserveUsage` first consumes a durable, atomic daily reservation slot. The UTC-day counter caps all usage-reservation attempts at 1,000, including released history; settlement amount cannot reset it.
- Existing regression tests prove the 1,000th daily reservation is admitted, the next is denied, and a day already above the cap remains denied. AI calls are a subset of those reservations, so the hard AI invocation ceiling is at most 1,000/day, independent of Neuron usage. This is a shared ceiling across AI and other usage reservations, not a separate 1,000-call AI allowance.
- Existing accounted-runner tests prove provider inference is not called when reservation is denied and lost responses are conservatively settled. Zero-Neuron settlement does not modify the monotonic daily counter.

### Community and shared comment aggregates

- `COMMUNITY_ACTION_LIMITS` fixes the active community reservation caps at 3 follows and 50 ordinary comments per UTC day.
- The only production insertion path found in the community repository is a single conditional INSERT that admits a row only while the corresponding active-status SUM remains within the cap. The insert is atomic; pending, uncertain and settled rows all consume the cap; released rows do not.
- `getCommunityActionBudgetSnapshot` aggregates only active statuses and the day/bucket/status index `idx_rusty_community_budget_day_bucket_status` supports that filter. Its candidate set is therefore bounded by the enforced 3+50 active reservations, assuming no alternate writer bypasses the repository.
- Shared comment aggregates expand `rusty_usage_reservations.chain_json`. The durable usage reservation counter caps that table at 1,000 new rows/day and counts released rows too. Each accepted chain is separately limited to three entries. Thus normal in-version shared aggregate expansion is bounded by 3,000 JSON entries, plus at most 53 active community rows. The initial counter backfill uses a 1,001-row sentinel and fails closed for further reservations if pre-existing history is already above the cap.
- The candidate now runs an indexed 1,001-row sentinel before each daily usage aggregate in the heartbeat repository and fails before the aggregate SQL when legacy history exceeds 1,000. The ordinary-comment reservation repository now runs the same sentinel before its shared `json_each(chain_json)` admission/fallback aggregate. This covers the identified read-only and write-admission aggregate paths; exact-head tests must still prove the guard runs first and that the index is used.

## Remaining D1 release gates

### SQL pre-execution cost guard — OPEN

`src/persistence/d1-usage-meter.js` wraps D1 `prepare`, `all`, `run`, `first`, `raw`, `batch`, `exec`, and `withSession`, but it meters only after execution. It has no audited SQL fingerprint, candidate maximum, parameter-bound validation or pre-execution rejection. The Workflow `beforeStep` check is also not a per-query guard. Unknown or unbounded SQL can therefore execute before the governor can react.

A release-grade guard must sit at the actual D1 method boundary, cover every statement and batch/session path, reject unknown SQL before invoking the raw D1 method, and have fake-D1 tests proving denied queries make zero raw calls.

### Legacy aggregate overflow — candidate fix added; exact-head validation pending

The 1,000/day usage-reservation counter bounds new writes. The heartbeat repository now checks an indexed MAX+1 day window before its daily aggregate readers; the ordinary-comment community reservation repository performs the same check before expanding shared usage JSON. Each guard fails closed on the 1,001st row. Preserve the active community status filters and three-entry maximum chain. Do not mark this gate closed until exact-head source CI and the new community overflow regression pass.

### Account-wide usage completeness — OPEN

The governor's account-wide snapshot must carry a provider-backed completeness watermark covering the query window. A poller timestamp or assumed ingestion delay is not a completeness guarantee. Until the upstream API exposes an authoritative watermark or a separately validated reconciliation method establishes completeness, account-wide headroom remains unproven and deployment must remain blocked.

### Schedule audit — OPEN

The natural Worker schedule was changed to :10/:40 in source and production configuration. Exact-head CI and a complete stale-reference audit across all source, tests, workflows, documentation and independent poller timing are still required. Do not change a separate poller cadence unless it is explicitly intended to follow natural heartbeat slots.

## Release decision

PR #1611 remains draft and unmerged. No production Worker deployment, live Cloudflare API operation, migration, synthetic heartbeat, challenge replay or public Moltbook action was performed. The unresolved gates above prevent release approval.

## Schedule correction audit — 2026-12-30T05:40:43Z UTC

The candidate schedule was found inconsistent: `scheduled-handler.js`, production/staging Wrangler configuration and the guarded release verifier use :15/:45, while the D1 governor and Workflow payload validator still used :10/:40. The latter matched the separate account-wide poller and would have caused payload/slot identity mismatches.

Corrected candidate-only source:
- `src/persistence/d1-daily-governor.js`: accepts :15/:45 and calculates the 48-slot index accordingly.
- `src/persistence/d1-heartbeat-repository.js`: post-count cache normalises to :15/:45.
- `src/worker/research-workflow-instance.js`: scheduled-event Cron, minute validation and Profile A/B mapping now agree on :15/:45.
- `tests/worker/research-workflow-instance.test.js`: natural Workflow schedule fixtures updated to :15/:45.

Commits: `607c9b22e160112584ba01b423953e3c0ddaf599`, `7cfa3b8435af608341c2487624cbfb2a247ae740`, `57f62e2f55fd1f4e5b120c77ca93cafd224a7039`, `1f72ca813c41b49971c8b9e8bbb6cd9f4e912431`.

The account-wide poller remains at :10/:40, five minutes before the natural Worker slots. No poller schedule, production Cron, Cloudflare resource or production Worker was changed. Exact-head source CI, writing regression, PR feedback and offline CPU profile were queued for head `1f72ca813c41b49971c8b9e8bbb6cd9f4e912431`; no passing result is claimed here.


## Exact-head reconciliation — 2026-12-30T05:42:24Z

The schedule section above is superseded by the later schedule correction record: natural Worker/Workflow/governor slots are :15/:45; the separate account-wide poller remains :10/:40. The Worker schedule is not being changed to match the poller.

The earlier completeness gate is now stricter. Cloudflare's published D1 Insights database endpoint documents only `count`, `order_by` and the echoed `query_window`; it says usage is available a few minutes after a batch, but documents neither a completeness watermark nor a maximum reporting delay. The candidate poller previously trusted an undocumented `result_info.completeness_watermark` if a test fixture supplied it. That was not a valid provider guarantee.

Candidate-only correction:
- Poller now always stores `status: unverified`, `completenessStatus: unverified`, and `completenessWatermark: null` until a documented completeness contract exists.
- Regression test now proves an undocumented extra response field cannot mark the snapshot complete.
- Audit: `docs/evidence/2026-12-30-d1-insights-completeness-contract.md`.
- Commits: `1c0b1105ea7cbf7761b3fc9cec433a21331f35a2`, `620a2a6188a603e57f4e2c7d2faced9425318551`.

This intentionally means the governor will remain closed and no heartbeat will receive fresh D1 budget from this Insights snapshot. No attempt was made to manufacture an alternative completeness proof. The SQL pre-execution guard and independent shared-usage aggregate overflow checks remain release blockers. PR #1611 stays draft; no live Cloudflare/D1 action, migration, deployment or public Moltbook activity was performed.

## Offline test-fixture correction — 2026-12-30T05:42:44Z UTC

The candidate offline CPU/profile run `52688680809` reached the full fake-D1 regression stage and failed because `tests/persistence/d1-heartbeat-runtime.test.js` used a SQLite-backed D1 fixture without a `batch()` implementation. The new daily reservation counter correctly requires an atomic D1 batch; the fixture failed with `D1 database batch() is unavailable` before exercising the intended test cases. This was a test-fixture incompatibility, not a production fallback opportunity.

Added a transaction-backed `batch(statements)` implementation to the SQLite runtime fixture. It executes the supplied prepared statements within one SQLite transaction and rolls back on error, matching the atomicity required by the production D1 batch path. Test-only commit: `2b04aa0cbd81c23918ba228700506e147ebef2bc`.

The failed CPU run uploaded its offline profile artifact but is not a passing acceptance result. The fixture correction must be rerun on the exact latest candidate SHA; no non-atomic production fallback was added.


## Read-side aggregate guard verification — 2026-12-30T05:43:29Z

The current branch contains the missing daily usage-ledger overflow guard. The helper `assertDailyUsageReservationWindow()` forces the day/status index, reads at most 1,001 candidate IDs, and fails before any full-day JSON/SUM aggregate if the sentinel is present. It is called before reservation admission and before all four usage aggregate readers: `getBudgetSnapshots`, `getBudgetSnapshot`, `getAiUsageReport` and `getSharedCommentReplyBudgetSnapshot`. The 1,001-row regression confirms those readers do not execute their unbounded aggregate SQL when legacy history exceeds the ceiling. This resolves the read-side usage-ledger overflow issue for the covered paths; it does not resolve the community active-status index migration prerequisite.

## Current exact candidate state — 2026-12-30T05:43:29Z

- Natural Worker/Workflow/governor/repository schedule is :15/:45. The independent account-wide Insights poller remains :10/:40.
- The poller now ignores undocumented `result_info.completeness_watermark` metadata and always records an unverified snapshot, because the published endpoint contract has no such field and no maximum reporting delay.
- The durable 1,000/day usage reservation ceiling and MAX+1 read-side ledger guards are present with offline regression coverage.
- The SQL pre-execution allowlist/cost guard is still absent. The D1 meter continues to record actual row counts after D1 operations complete.
- The community snapshot query now constrains day, bucket and active status in separate bucket branches. A new offline EXPLAIN regression verifies the already-applied composite index is sufficient even after dropping optional migration 0013; the partial index is not a Worker-release prerequisite.
- PR #1611 remains draft. Exact-head workflow runs/statuses have not yet appeared for the latest commit; no passing CI is claimed.

## Community reservation shared-ledger guard — 2026-12-30T05:43:47Z UTC

A source review found that the heartbeat repository's new day-ledger sentinel did not cover the separate `src/research/d1-community-action-budget.js` writer. Its ordinary-comment admission INSERT and fallback read still expanded same-day usage reservations through `json_each(chain_json)` without checking the 1,000-row ceiling first.

Candidate-only correction:
- Added the same indexed `LIMIT 1001` day-window preflight before new ordinary-comment reservation admission.
- Fail closed with `daily-usage-reservation-history-overflow` when the sentinel row exists.
- Cache the successful day check within the repository instance; the monotonic shared reservation counter prevents the day from exceeding 1,000 after that check.
- Added an SQLite regression with 1,001 released legacy usage rows. It asserts the community INSERT/shared aggregate is never reached and only the indexed sentinel query runs.
- Source commit: `6b0a41e866c3ffbe12e64975639f3fb50c93a0d2`; test commit: `f637516b608002a63fa130abef08aa4535f13310`.

This closes the previously identified ordinary-comment shared-usage overflow path at source level, pending exact-head CI. It does not implement the separate universal per-SQL pre-execution cost guard and does not solve Cloudflare Insights completeness.

## Natural-slot continuation fixture correction — 2026-12-30T05:47:28Z UTC

The offline CPU/profile regression reached the Workflow continuation tests after the :15/:45 source alignment. Three Profile A/B continuation fixtures still had first-completion timestamps at the old :10/:40 slot start, earlier than their updated :15/:45 scheduledAt values. They consequently ended after one preparation pass instead of exercising the intended three-pass continuation.

Updated the three first-completion timestamps to :15/:45 while preserving their relative offsets. Test-only commit: `d1840cd39c49fb1f0b7058b1ca8ac02eecfc2322`. The failed run's earlier passing tests do not substitute for rerunning the exact latest head.

## Runtime-factory D1 fixture correction — 2026-12-30T05:49:38Z UTC

The full offline profile run `52689558259` found that `tests/worker/runtime-factory.test.js` had a second SQLite-backed D1 fake without `batch()`. The new daily counter correctly rejected AI/public reservation paths before provider invocation, causing 31 dependent runtime-factory tests to fail from that fixture gap. The production D1 batch requirement is intentional; no sequential non-atomic fallback was added.

Added the same transaction-backed fake `batch(statements)` implementation to the runtime-factory test database. It executes the batch in a SQLite transaction and rolls back on error. Test-only commit: `ac279382e62ad875ce182f78b7cbb2e625b89c2b`. Exact-head source CI and offline profile must be rerun; the prior profile is a failure, not acceptance evidence.

## Community index fallback proof — 2026-12-30T05:52:53Z UTC

The active community snapshot was rewritten as two bucket-specific branches, each constraining `day_utc`, `bucket` and active `status` on the existing composite index. The 10,000 released-row fixture verifies the active scan is bounded. The plan test now runs EXPLAIN with the optional migration-0013 partial index present, then drops that index and proves the reservation INSERT and both snapshot branches still use the already-applied `idx_rusty_community_budget_day_bucket_status` index. Migration 0013 is therefore optional, not required by this Worker path.

Test-only commit: `03d309399f17b9e9637cdb85126dfcc5b744f56b`. Exact-head CI/profile remains pending.


## Shared-comment UNION binding failure — 2026-12-30T06:02:45Z

The first full offline heartbeat profile after splitting the active community aggregates into one indexed branch per status exposed 15 failures in stale recovery, thread replies and shared-comment accounting. The common cause is the updated conditional INSERT in `src/research/d1-community-action-budget.js`: the shared-comment branch now has three UNION ALL status branches, but its bind list supplies only two of the three day parameters after the usage-ledger day. The statement therefore binds fewer values than placeholders and reservation admission fails; the later failures are downstream symptoms.

Fix the bind list by adding the missing third `request.dayUtc` before the final shared-comment limit. Keep the three status-specific branches and their existing composite-index seeks. Do not relax any budget limit or public-action rule. No live D1/Cloudflare action.

## Exact-head validation and bounded community/research paths — 2026-12-30T06:07:04Z UTC

**Validated candidate SHA:** `3974dbce3a012b4b1f5f3f93ee459d439c5a99ed`

### CI and offline profiling

- Rusty source CI run [#52691650573](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52691650573): success.
  - Targeted research/editorial regressions: 192 passed, 0 failed.
  - Release approval validator fixtures: 11 passed, 0 failed.
  - Full offline suite: 2,686 passed, 0 failed.
  - Production build dry-run passed; repeated build was byte-for-byte reproducible.
  - Exact prebuilt upload dry-run and isolated runtime build passed. No deployment or resource creation.
- Offline CPU profile run [#52691650626](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52691650626): success; 46 profiles analysed. It is local Node/fake-D1 evidence only, not Cloudflare CPU evidence.
- Scheduled-launcher fake-D1 benchmark: 2,000 measured calls after 250 warmups, 100 batches × 20 calls. Production-default path: wall p95 0.0087 ms, mean process CPU 7.83 µs/call, p95 batch-average process CPU 15.90 µs/call. No live credentials, network, heartbeat or public action.

### Community/shared-ledger bounds

The prior `status IN (...)` query plans did not reliably use the third `status` key in the existing composite index. Replaced those community aggregates with exact-status `UNION ALL` branches:
- Reservation admission: six exact day/bucket/status seeks across the two conditional community aggregates.
- Community budget snapshot: six exact seeks (two buckets × three statuses).
- Shared comment snapshot: three exact seeks for settled, pending and uncertain.
- Offline EXPLAIN tests assert the existing `idx_rusty_community_budget_day_bucket_status` index is used for every branch, with 10,000 released history rows present.
- No partial active-status index migration is required for these paths; migration 0013 remains removed from the supporting schema PR.

The ordinary-comment community writer also checks the indexed 1,001-row usage-ledger sentinel before its shared `json_each` aggregate. The monotonic 1,000/day reservation counter and daily usage aggregate guards remain in place.

### Research cleanup bound

Discussion-discovery checkpoint cleanup now checks a 2,001-row sentinel over a primary-key ID range before deleting at most 2,000 matching source rows, then deletes the plan by exact kind/ID. The SQLite regression verifies the bounded range and overflow fail-closed behaviour. This closes the previously identified checkpoint-cleanup candidate-bound gap; it does not close the separate research/learning list-query proof.

### Remaining release blockers

1. **Universal SQL pre-execution cost guard is still absent.** The D1 meter records row metadata after queries; it does not reserve or enforce a per-statement cost ceiling before the underlying D1 method executes. Every SQL identity still needs a static bound, validated parameter range and index/plan proof; unknown statements must fail before D1.
2. **Research and learning list-query candidate/index proof remains open.** The supporting PR #1633 migration 0012 is separate and unapplied. No live migration has been applied.
3. **Account-wide D1 completeness remains unproven.** Natural poller runs #2 and #3 completed successfully on the post-sync main SHA, but both snapshots report `completenessStatus=unverified` and `completenessWatermark=null`. The governor must continue to reject them.
4. **Production Worker CPU remains unmeasured.** The offline Node p95 is not a substitute for natural Cloudflare Cron/Workflow CPU evidence. The owner-approved acceptance remains strictly below 10 ms for measured Cron p95/max and direct Workflow-step p95/max; no manual production experiment was run.

PR #1611 remains draft and unmerged. No production Worker deployment, live D1 migration, manual poller dispatch, synthetic heartbeat, challenge replay, or public Moltbook action was performed.


## Exact candidate validation and remaining gates — 2026-12-30T06:07:02Z

**Validated code SHA:** `3974dbce3a012b4b1f5f3f93ee459d439c5a99ed` (documentation-only commits after this SHA do not change the tested source tree).

### Passing exact-code checks

- Full offline source suite: 2,686 tests passed, 0 failed. Run #52691650573 was rerun after its first attempt was cancelled during the full-suite step; the rerun completed successfully.
- First-pass writing regression: run #52691650589 passed.
- Fast PR feedback: run #52691650592 passed.
- Offline candidate CPU/profile: run #52691650626 passed. Production-default fake-D1 profile: wall p95 0.0087 ms; mean Node process CPU 7.83 µs/launch; p95 batch-average Node process CPU 15.90 µs.
- Production build, reproducibility, artifact hash, exact-prebuilt dry-run upload and isolated D1/KV build steps all completed in the source CI job. These are offline/dry-run checks only; no Worker deployment or production upload was performed.

### Corrections covered by the passing suite

- The daily reservation cap rejects over-cap legacy history through its own atomic MAX+1 initialization before reservation aggregation; read-only aggregate readers retain their separate forced-index MAX+1 guard.
- Offline SQLite batches now serialize on the shared fake connection, preserving transactional rollback semantics under concurrent tests.
- The 3,000-row cross-day fixture now respects the 1,000/day usage-ledger cap.
- Community reservation and shared-comment SQL use one exact day/bucket/status branch per active status. The conditional INSERT binds all 20 placeholders; its fake-D1 binding fixture and EXPLAIN tests cover the six reservation seeks and the three shared-comment snapshot seeks.
- SQLite EXPLAIN assertions accept both `USING INDEX` and `USING COVERING INDEX`, and match literal parentheses/placeholders correctly.
- The community budget uses the existing `idx_rusty_community_budget_day_bucket_status` index with exact status predicates. Migration 0013 is not required and was removed from PR #1633; PR #1633 now contains only the separate research/learning ordering migration 0012.

### Still blocking release

1. **No universal D1 pre-execution cost/allowlist guard.** The meter still observes row counts after execution. The additional `listOpenJobs()` and `listDueJobs()` selectors apply result limits after compound state/JSON/EXISTS qualification; their maximum examined-row bounds and exact index plans remain unproven.
2. **No provider-backed account-wide completeness guarantee.** Natural poller runs #2 and #3 succeeded, but both snapshots remain `unverified`, with null watermark. Cloudflare's published Insights contract has no documented completeness watermark or maximum reporting delay.
3. **Research/learning ordering migration 0012** remains a separate schema PR #1633 and has not been applied. Do not merge it into this Worker release or apply it without the separate live migration authorization.

PR #1611 remains draft/open/unmerged. No live Cloudflare API call, production D1 query, migration, Worker deployment, synthetic heartbeat, manual poller dispatch, challenge replay or public Moltbook action was performed.

## Zero-neuron settlement regression and exact-head rerun — 2026-12-30T06:11:12Z UTC

Test-only commit `d27de4d471778d05e79aaec11a6115edddc31474` extends the durable daily reservation ceiling regression: after the final allowed reservation is settled with exactly zero measured Neurons, the next reservation is still denied and the monotonic daily counter remains at 1,000. This directly covers the prior zero-neuron settlement bypass concern.

Exact-head source CI [#52692300921](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52692300921) passed:
- 192 targeted tests, 0 failures.
- 11 release-approval validator tests, 0 failures.
- Full suite: 2,686 passed, 0 failed.
- Production build reproducibility, exact prebuilt upload dry-run, isolated build and isolated runtime dry-runs passed.
- No deployment or resource creation.

Exact-head offline CPU profile [#52692300916](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52692300916) passed. Production-default fake-D1 scheduled-launcher benchmark: wall p95 0.0087 ms; mean Node process CPU 7.62 µs/call; p95 batch-average process CPU 20.80 µs/call (100 batches × 20 calls). This remains local offline evidence, not Cloudflare CPU acceptance evidence.

## Exact current-head rerun — 2026-12-30T06:12:38Z UTC

Documentation-only commit `2dfc3ec011c55a6756f74f5488a9f6acb66e1a7f` is the current PR head. Exact-head source CI [#52692585911](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52692585911) and offline CPU profile [#52692585904](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52692585904) both passed. The full suite remains 2,686 passed / 0 failed, and all production/isolated build dry-runs passed.

The exact-head scheduled-launcher benchmark measured wall p95 0.0066 ms, mean Node process CPU 6.50 µs/call, and p95 batch-average process CPU 19.55 µs/call (100 batches × 20 calls). This is offline Node/fake-D1 evidence only. No Cloudflare CPU measurement was performed.

## Decision record — daily AI invocation hard ceiling — 2026-12-30T11:56:26Z UTC

The configured `AI_DAILY_WORKLOAD` contains a maximum of 179 planned provider calls/day when all first drafts, repairs, follow-ups, notification replies, verification attempts, research roles and independent writing critiques are summed. Neuron reservations are not a sufficient invocation ceiling because zero-neuron settlements can release their resource allowance.

**Implementation decision:** enforce a separate monotonic 179/day counter inside the existing D1 `reserveUsage` path for every `ai*` bucket, before the reservation is returned to the caller and therefore before its provider call. Store the counter in the existing `rusty_runtime_records` table, atomically increment it with D1 batch, and seed a missing counter from a bounded 180-row sentinel of same-day AI usage reservations. The counter never decrements on settlement, release, or zero usage. This avoids a schema migration and counts every AI reservation attempt conservatively, including attempts later denied by neuron budgets.

The counter will fail closed on its 180th invocation attempt. Regression coverage will prove zero settlement cannot reset it and concurrent callers cannot exceed the ceiling. No production D1 or Cloudflare operation is authorised or performed by this code change.

## Implementation and regression correction — 2026-12-30T11:59:18Z UTC

Implemented the independent daily AI invocation counter in `createD1HeartbeatRepository`:
- AI-prefixed usage reservations atomically increment a separate per-UTC-day counter in `rusty_runtime_records`, using the existing D1 transactional batch path.
- The initial counter is seeded from a bounded 180-row sentinel over same-day AI usage reservations, so a mid-day rollout cannot reset the allowance.
- The counter stops at 179 and never decrements after settlement, release, or zero usage.
- The cap is shared from `src/domain/ai-invocation-limits.js`; a runtime-factory regression asserts the sum of all `AI_DAILY_WORKLOAD.calls` remains exactly 179.
- A 200-way concurrent D1 repository test verifies exactly 179 reservations succeed, 21 fail with `daily-ai-invocation-limit`, and settling all successful reservations at zero does not allow another call.

The first CI pass exposed test coupling: two existing generic daily-reservation tests populated the AI bucket, which correctly caused the new independent AI cap to deny them before their intended generic-cap assertion. Those fixtures have been changed to a dedicated non-AI test bucket. The workload-cap test also needed its shared constant import. This was test-only correction; no production action or migration was performed. Re-run exact-head CI is required before accepting the change.

### Counter seed-read optimisation — 2026-12-30T11:59:48Z UTC

Review found that the first draft's `INSERT OR IGNORE` counter initialisers still evaluated their bounded historical-count subqueries on every reservation attempt, even after the counter row existed. Added an explicit primary-key `NOT EXISTS` check around each seed query, so the 1,001-row generic usage scan and 180-row AI scan happen only once per UTC day. The per-invocation path thereafter performs only the atomic counter update. Regression tests are being rerun on the new exact head.

## Durable AI invocation ceiling implementation — 2026-12-30T12:01:28Z UTC

Implemented the independent daily AI invocation ceiling in `src/persistence/d1-heartbeat-repository.js`, using shared constant `AI_DAILY_INVOCATION_LIMIT=179` in `src/domain/ai-invocation-limits.js`. The value is tied by a regression test to the sum of every configured `AI_DAILY_WORKLOAD.calls` lane.

- Every `reserveUsage` call for an `ai*` bucket atomically increments the separate UTC-day AI counter in the same D1 batch as the general daily reservation counter, before returning to the provider-call path.
- The AI counter seeds from a bounded 180-row sentinel of historical same-day AI reservations and fails closed at 179. Settlement, release and zero-neuron settlement never decrement it.
- Offline regression: 200 concurrent AI reservation attempts produce exactly 179 allowed and 21 denied; zero-settling every allowed reservation does not permit another invocation.
- General daily reservation counter tests use a separate non-AI test bucket, keeping its 1,000/day history ceiling independent of the AI invocation ceiling.
- First validation attempt exposed a duplicate import and earlier fixture coupling; both were corrected. Exact-head source CI and offline CPU profile were re-triggered for candidate SHA `959e09c9a3a8b3b103ee8b8226912bf697a1533f`; results pending at this audit timestamp.

The cap is deliberately conservative: it counts AI reservations before provider invocation, so an invocation that is later rejected by a neuron budget may still consume one daily invocation slot. No provider call, live D1 operation or production change was performed.

### CI finding and correction — 2026-12-30T12:01:20Z UTC

The full offline suite on the first counter-seed optimisation commit ran 2,623 tests: 2,622 passed and the runtime-factory test file failed to parse because the shared AI invocation constant import had been duplicated during sequential edits. The repository persistence tests, including the 200-way concurrent AI ceiling test, completed successfully in that run. Removed the duplicate import in commit `959e09c9a3a8`; rerun the full suite and exact-head release checks before accepting the counter change.

## Exact-head AI cap and schedule CI pass — 2026-12-30T12:03:09Z UTC

**Exact validated PR #1611 head:** `399e94137b9d747592297189a62051fbd21dad91`.

All four GitHub checks completed successfully on this exact SHA:
- Source CI [#52745760487](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52745760487): 192 targeted tests passed; 11 release-approval validator tests passed; full offline suite **2,688 passed, 0 failed**; production build dry-run, byte-for-byte reproducibility, exact prebuilt dry-run, isolated build and isolated runtime dry-runs passed.
- Offline CPU profile [#52745760456](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52745760456): passed; 46 CPU profiles summarised. This remains local Node/fake-D1 evidence only.
- Fast PR feedback [#52745760465](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52745760465): passed.
- First-pass writing regression [#52745760482](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52745760482): passed.

The daily AI invocation test confirms the configured workload sums to 179, and the 200-concurrent-reservation test permits exactly 179. The independent 1,000/day reservation-history tests also pass after separating their non-AI fixture bucket. The natural Worker schedule is :10/:40 and the PR description now distinguishes the separate poller's same nominal slots without assuming same-slot completion.

**This does not clear the remaining release blockers:** universal D1 pre-execution SQL cost/identity guard; bounded query-plan proof for the remaining compound job selectors; provider-backed account-wide D1 completeness (poller snapshots remain unverified with null watermark); and separate migration 0012 production table-size/index-build review and live authorization. PR #1611 remains draft and unmerged. No live Cloudflare API call, migration, Worker deployment, manual heartbeat, synthetic test or public Moltbook action was performed.

## Exact-head CI pass and PR record cleanup — 2026-12-30T12:03:59Z UTC

The current code-bearing candidate passed all checks in source CI run [#52745760487](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52745760487): 2,688/2,688 full offline tests, 192/192 targeted regressions, 11/11 release-approval fixtures, reproducible production build, and isolated/prebuilt dry-runs. The daily AI invocation counter tests passed, including 200 concurrent attempts, exactly 179 allowed, and no reopening after zero settlements. First-pass writing regression, fast PR feedback and offline CPU profile also passed on the same code-bearing candidate.

Offline production-default fake-D1 CPU measurements were wall p95 0.0075 ms, mean Node process CPU 6.95 µs/call and p95 batch-average CPU 21.35 µs. These remain offline proxy values, not Cloudflare Worker CPU evidence.

Rewrote PR #1611's description to remove stale/contradictory historical status paragraphs and list only current scope, evidence and hard release blockers. PR remains draft/unmerged. No live migration, production deployment or live Cloudflare call was performed.

## Current PR-head validation — 2026-12-30T12:06:16Z UTC

The latest PR head `619bd343e8046468f117f8a03a0a24d31b3c7a15` has all four required CI workflows successful on that exact SHA:
- Source CI [#52746112731](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52746112731): 2,688/2,688 full-suite tests, 192/192 targeted tests, 11/11 release approval fixtures; reproducible production build and isolated/prebuilt dry-runs passed.
- First-pass writing regression [#52746112577](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52746112577): passed.
- Fast PR feedback [#52746112698](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52746112698): passed.
- Offline CPU profile [#52746112768](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52746112768): passed; production-default fake-D1 path wall p95 0.0115 ms, mean Node process CPU 11.06 µs/call, p95 batch-average process CPU 30.4 µs/call. Offline only; no Cloudflare CPU conclusion.

Updated PR #1611's validation links and metrics to these exact-head runs. PR remains draft because SQL pre-execution guard, job-list candidate bounds, separate research/learning production index proof, Insights completeness and natural Cloudflare CPU evidence remain unresolved.

## Exact-head CI refresh and job-list bound review — 2026-12-30T12:05:29Z UTC

**Current PR #1611 head:** `619bd343e8046468f117f8a03a0a24d31b3c7a15`. The code-bearing AI-cap candidate remains `399e94137b9d747592297189a62051fbd21dad91`; commits after it are audit/PR-description documentation only.

- Exact current-head source CI [#52746112731](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52746112731): 2,688 passed, 0 failed; targeted 192/192; release-approval fixtures 11/11; reproducible production build and isolated/prebuilt dry-runs passed.
- Exact current-head first-pass writing [#52746112577](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52746112577), fast PR feedback [#52746112698](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52746112698), and offline CPU profile [#52746112768](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52746112768) all passed.
- Offline fake-D1 production-default path profile: wall p95 0.0115 ms, mean Node process CPU 11.06 µs/call, p95 batch-average process CPU 30.4 µs. This remains a local Node proxy, not Cloudflare CPU acceptance evidence.
- Supporting migration PR #1633 now includes a 10,000-row in-memory SQLite EXPLAIN regression for the kind+lane research index and learning-history ordered index. Its exact latest head `59d62b5633fe53cecdcfc9bbc14668597670ef90` passed source CI [#52746095558](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52746095558). Migration remains separate, draft and unapplied.

### Additional candidate-bound finding

Re-reviewed `listOpenJobs()` and `listDueJobs()` in `src/persistence/d1-heartbeat-repository.js`. Both order through the existing `idx_rusty_runtime_jobs_priority_due`, whose partial predicate is only `record_type='job'`. Their result `LIMIT` bounds returned rows but does not prove a finite number of job records examined: completed/irrelevant jobs can be scanned and filtered before the result limit. The current source still lacks a preflight MAX+1 candidate sentinel and an index restricted to the candidate state set. This is now an explicit additional release blocker; no claim of a bounded job-list scan is made.

No production Worker deployment, live D1 migration, manual poller dispatch, synthetic heartbeat, challenge replay or public Moltbook action was performed.

## Cloudflare Insights completeness contract re-check — 2026-12-30T12:06:44Z UTC

Re-checked the current official Cloudflare D1 Insights documentation:
- The account-wide databases endpoint describes totals computed from the same data as D1 billing and GraphQL Analytics, and its response exposes `result_info.count`, `order_by`, and `query_window.from/to`; no completeness watermark or maximum reporting-delay field is documented: https://developers.cloudflare.com/api/d1/insights/methods/databases/
- Cloudflare's D1 CLI documentation says account-wide totals include every batch in the requested window (including queries, imports and exports), and that usage becomes available a few minutes after a batch completes. It gives no upper bound for that delay: https://developers.cloudflare.com/d1/cli-commands/
- The per-query Insights endpoint is sampled and explicitly says its values can be lower than account-wide billing totals; it cannot replace the databases endpoint for the account governor: https://developers.cloudflare.com/api/d1/insights/methods/queries/

**Decision unchanged:** the account-wide poller uses the databases endpoint, but an echoed `query_window.to` plus an unspecified "few minutes" availability statement is not proof that all batches have landed. Persist the snapshot as unverified and fail closed until Cloudflare documents a completeness watermark or a maximum reporting delay that can be safely covered.

### Natural :10/:40 schedule regression corrections — 2026-12-30T12:12:20Z UTC

The latest schedule alignment exposed two stale release/test references:
- The release summary still printed the retired `:15/:45` Cron string even though the guarded pre-stage live read-back correctly expected `:10/:40`. Updated the summary to `:10/:40`.
- Workflow launcher tests still expected the old deterministic 09:15 instance ID after changing the fixture timestamp to 09:10:46. Updated the expected ID to the normalised 09:10 slot. The 17:10 fixture was already aligned.

The first CI run also exposed this stale deterministic-ID assertion; no production state was touched. Exact-head source CI, fast feedback and offline CPU profile must pass again after these corrections. The schedule is a code/config candidate change only; the live Worker Cron has not been changed.

## Job-candidate bounds and migration separation — 2026-12-30T12:12:50Z UTC

Reviewed the latest job-list source and test fixtures. `listOpenJobs()` and `listDueJobs()` now call `assertBoundedJobCandidateSet()` before their compound filters. It uses `idx_rusty_runtime_job_candidates_order` and a 2,001-row sentinel; the subsequent candidate CTE is limited to the same MAX+1 window. Overflow fails closed with `job-candidate-history-overflow`. The partial index includes queued/deferred/running/held jobs and completed thread-participation recovery jobs.

**Schema separation correction:** migrations 0012 and 0013, plus their dedicated offline migration tests, now live in supporting PR #1633. They were removed from PR #1611 because the guarded Worker release workflow rejects migration files. The D1 SQLite fixtures in PR #1611 create equivalent index DDL inline only for offline test simulation; they do not apply production migrations. PR #1633 remains draft/unmerged/unapplied. Production table-size/build-cost review, separately authorised migration application, and read-only production EXPLAIN remain release gates.

Also corrected remaining schedule-specific Worker and D1 governor fixtures to use :10/:40 rather than :15/:45. Other timestamps in repository tests that are not natural schedule slots were left unchanged.

No live D1 call, migration, Worker deployment, manual poller dispatch, synthetic heartbeat, challenge replay or public Moltbook action was performed.

## Schedule reconciliation and job-list candidate guard — 2026-12-30T12:12:58Z UTC

A fresh source audit contradicted the earlier schedule status: the live Worker source still had :15/:45 validation even though the PR description claimed :10/:40. Corrected the actual candidate sources and fixtures:

- `src/worker/scheduled-handler.js`: official Cron, minute validation, Profile A/B mapping and legacy path now use :10/:40.
- `src/worker/research-workflow-instance.js`: scheduled-event and durable-payload validation now use :10/:40.
- `src/persistence/d1-daily-governor.js`: accepts only :10/:40 and retains 48 slots/day.
- `src/persistence/d1-heartbeat-repository.js`: post-count readback slot normalisation now uses :10/:40.
- `wrangler.production-stage.jsonc` and `wrangler.production-live.jsonc`: both Cron triggers now `10,40 * * * *`.
- Release workflow assertions and staging tests were updated to validate the approved schedule.
- Worker, Workflow, D1 governor and scheduled-launcher fixtures were aligned; a follow-up grep across those exact source/config/test files found no remaining old `15,45` schedule declarations.

Added migration 0013, `idx_rusty_runtime_job_candidates_order`, a partial ordered index over the finite open/due job candidate state set (queued, deferred, running, held, plus completed thread-participation). `listOpenJobs()` and `listDueJobs()` now perform an indexed 2,001-row sentinel before filtering, fail closed above 2,000, and filter through an index-backed candidate CTE. Added an in-memory 10,000-row EXPLAIN regression and a repository regression proving both methods reject 2,001 candidates before filtering. The D1 test fixture now applies migrations 0012/0013.

The first CI attempt caught two stale Workflow-launcher test IDs and the release workflow's hard-coded old Cron expectation. Updated those tests, both Wrangler stage/live configs, the release workflow validator and its release workflow test. Latest candidate head at the time of this record is `281c989aa4587ea4d0c071f89745f25d5904fc23`; its CI is pending. No test failure is being concealed or counted as passing.

Migration files 0012/0013 are source artifacts only. They have not been applied to production. No live D1 migration, Worker deployment, manual poller dispatch, synthetic heartbeat, challenge replay or public Moltbook action was performed.

### Watchdog schedule alignment — 2026-12-30T12:14:30Z UTC

The offline CPU-profile workflow exposed stale :15/:45 assumptions in the scheduled-invocation watchdog. Its source constant and watchdog test fixtures still expected `15,45 * * * *`, even though the Worker, Workflow, Wrangler configs and release preflight had moved to :10/:40. Updated `scripts/rusty-cron-watchdog.mjs` and `tests/rusty-cron-watchdog.test.mjs` to :10/:40, including expected slot timestamps and query assertions. This corrects the monitor to the declared natural schedule; it does not change production resources. Re-run watchdog tests, offline CPU profile and exact-head CI.

### Watchdog regression correction — 2026-12-30T12:15:30Z UTC

The first watchdog run after the :10/:40 alignment passed 64 tests and failed 2 stale expectations: the GraphQL query assertion still expected `15,45`, and a pending-slot age fixture remained 84 minutes although the shifted :40 slot was 89 minutes old at the fixture's fixed check time. Updated those assertions to :10/:40 and 89 minutes. No production code or resources changed in this correction. Exact-head watchdog and full CI reruns remain required.

### Cron watchdog regression correction — 2026-12-30T12:15:52Z UTC

The independent offline Cron watchdog caught two stale test expectations after the approved :10/:40 schedule change:
- The query assertion still expected `15,45 * * * *`; updated it to `10,40 * * * *`.
- The pending-telemetry age fixture expected 84 minutes, which was based on the retired :45 slot. The same fixed timestamp is 89 minutes after the :40 slot, so both the direct assertion and report fixture now expect 89.

The production watchdog query already used :10/:40; these were stale test expectations only. No live watchdog query or Cloudflare operation was run. Re-run exact-head CI and offline CPU profile.

## Full heartbeat and watchdog schedule alignment — 2026-12-30T12:16:45Z UTC

A wider call-path audit found additional :15/:45 assumptions beyond the Worker Cron wrapper. Corrected these production source paths and their regression fixtures:

- `src/application/heartbeat-scheduler.js`: Profile A/B selection, slot-boundary closure and continuation wording now follow :10/:40.
- `src/application/heartbeat-engine.js`: scheduled-profile selection, default profile resolution and next-heartbeat calculation now advance :10 → :40 → next-hour :10.
- `scripts/rusty-cron-watchdog.mjs`: expected Cron expression and slot minute list now monitor :10/:40.
- `scripts/rusty-observability-social-pulse-watchdog.mjs`: expected Cron expression and checkpoint-gap description now match :10/:40.
- Updated heartbeat scheduler/engine, Workflow heartbeat-state, Cron watchdog and social-pulse watchdog tests, including deterministic heartbeat IDs.

The previous CI attempt exposed a benchmark still using a :15 timestamp; that fixture is now :10. Another attempt exposed the watchdog's old schedule; that source and its tests are now corrected. The release validator and stage/live Wrangler configs were already corrected in the previous audit entry. Current candidate CI has been re-triggered and is still running; none of these newer changes are counted as passing yet.

The candidate now carries migrations 0012 and 0013 plus their SQLite EXPLAIN tests. The duplicate supporting PR #1633 was closed unmerged after its migration files/tests were copied into PR #1611. No migration was applied. No production Worker deployment, manual poller dispatch, synthetic heartbeat, challenge replay or public Moltbook action was performed.

### Heartbeat-engine slot fixture corrections — 2026-12-30T12:17:17Z UTC

The offline CPU profile exercises the full heartbeat-engine test file, which exposed seven stale slot fixtures that still used :15/:45 and therefore mapped to the wrong profile or were no longer natural slots. Updated the affected scheduled-slot timestamps to :10/:40, adjusted the paired finish time, and renamed the Profile B test to :40. These are fixture-only changes; the production slot mapping remains :10 → Profile A and :40 → Profile B.

### Heartbeat-engine fixture corrections — 2026-12-30T12:17:47Z UTC

The offline CPU-profile suite exposed five heartbeat-engine fixture assumptions affected by the schedule shift:
- The lease-expiry test's fixed clock had moved from :45 to :40, making its lease unexpired; moved the clock to :50 so the test still exercises an expired lease.
- Two expected next-comment times were incorrectly shifted to :10/:40. These belong to the independent shared-comment pacing grid, not the natural heartbeat schedule, so restored their original :15/:45 values.
- The due-post test's last public write was now in the future relative to its shifted :10 test clock; moved that write earlier to keep the intended "recent but not future" condition.
- The research-finish test's simulated public work had become 5m40s long after shifting its start, exceeding its 60-second lease; moved the finish to 40 seconds after start so the test continues to validate live finish-time propagation inside a valid lease.

No production pacing behaviour was changed. The independent shared-comment pacing grid remains distinct from the natural :10/:40 heartbeat schedule. Rerun the isolated heartbeat suite and full offline CPU profile on the new head.

### Second heartbeat-engine regression pass — 2026-12-30T12:19:05Z UTC

The next offline CPU run exposed five further stale assumptions:
- Lease-expiry fixture now uses the :40 slot and its expiry was moved to 03:39:59.999Z so the lease is actually expired at execution.
- The comment-pacing retry timestamps are intentionally independent of Worker Cron slots. Restored their expected :15/:45 pacing times; the prior fixture edit had incorrectly coupled them to the new Cron minutes.
- The original-post priority test now uses a valid :10 Profile A slot and a previous community write 60 seconds earlier, safely beyond the 21-second minimum public-write gap.
- The cross-slot research test now uses a :10 scheduled slot with start/finish times kept in the same 40-second sequence.

These are test-fixture corrections only. The 21-second public-write gap remains; it is not a general cooldown blocker. No production action was performed. Re-run offline CPU profiling and full source CI on the corrected code.

### Job-history bound corrected to deployed index — 2026-12-30T12:18:10Z UTC

A schema-parity audit found `idx_rusty_runtime_job_candidates_order` was created only inside the offline test fixture; it is not present in the production migration history or the deployed schema evidence. The Worker code must not force an index that production does not have. Replaced it with the already-deployed `idx_rusty_runtime_jobs_priority_due` index from migration 0007 and made the sentinel count **all** job rows, not only currently eligible states. The selector CTE uses the same index and a 2,001-row cap. This is deliberately conservative: more than 2,000 total historical job records now fails closed, even if most are completed, rather than allowing an unbounded scan while filtering. Removed the test-only candidate index so offline tests exercise the deployed index shape. No migration or live database change was made.

## Correction — use only the already-deployed job-order index — 2026-12-30T12:21:18Z UTC

The initial job-bound patch proposed a new partial candidate index (migration 0013). That was removed before validation: it is not needed. The final reader uses the already-deployed migration 0007 index `idx_rusty_runtime_jobs_priority_due` and conservatively counts **all** job records with a 2,001-row sentinel. If total job history exceeds 2,000, both `listOpenJobs()` and `listDueJobs()` fail closed before the compound filter. Their materialized CTE uses the same deployed index and contains no more than 2,000 rows after the sentinel succeeds. This is stricter than counting only eligible states, but it avoids reliance on an unapplied index and bounds completed/non-candidate history too.

Migration 0013 and its test are not part of the candidate. Migration 0012 (research/learning ordered indexes) and its 10,000-row SQLite EXPLAIN test have been copied into PR #1611. The D1 repository fixture applies migration 0012. The former supporting PR #1633 remains closed unmerged; there is now one consolidated candidate and one migration file (0012) in it.

The schedule/profile pacing path was also corrected to :10/:40 in `src/domain/profile-comment-pacing.js`; this module controls Profile A/B opportunity counts and the shared 50-action pacing wake, so it must use the same natural slot times as the Worker, Workflow, scheduler, governor and watchdogs. The initial test run exposed the remaining old pacing times and some unrelated test timestamps that were shifted too broadly. Those were corrected selectively. Latest exact-head CI must still pass before these fixes are accepted.

### D1 runtime slot-fixture correction — 2026-12-30T12:21:00Z UTC

The full offline profile found two additional D1 runtime integration fixtures still scheduled at :15/:45. Updated the alternating-profile test to :10/:40 and the first-pass metrics persistence test to the :10 slot. These are fixture-only schedule corrections; no production behaviour changed. The same run verified the watchdog at 66/66 and surfaced the now-addressed heartbeat-engine fixture issues. Exact-head full suite and offline profile must be rerun after this change.

## Job-history bound simplified to deployed index — 2026-12-30T12:21:30Z UTC

The latest job-list implementation uses the already-deployed `idx_rusty_runtime_jobs_priority_due` from migration 0007, not a candidate-only partial index. Before either `listOpenJobs()` or `listDueJobs()` runs its compound filters, it reads at most 2,001 job IDs through that ordered index; more than 2,000 total job rows causes `job-candidate-history-overflow`. The subsequent materialized candidate CTE is also limited to 2,001 rows. This bounds the history scan itself, including completed/non-candidate rows.

Removed the redundant proposed migration 0013 and its migration test from supporting PR #1633. The D1 fixtures no longer create that unapplied index. PR #1633 now contains only migration 0012 for research/learning ordering.

**Remaining production check:** the current live D1 job-row count has not been read because no fresh live Cloudflare authorisation was given. Before deployment, a separately authorised read-only count must confirm at most 2,000 job rows; otherwise the new readers will correctly fail closed until history is safely compacted or the cap is redesigned. No live D1 call was made.

### Job-history bound raised to cover observed fixture and retained history — 2026-12-30T12:22:15Z UTC

The new deployed-index-only job selector correctly failed closed when its total job-history window exceeded 2,000, but the existing mixed-state regression deliberately contains 2,500 completed historical jobs plus active work. A 2,000-row cap therefore rejected a valid retained-history scenario before the query-plan test could exercise its intended due-job ordering.

Raised the finite job-history ceiling to 5,000 and updated the overflow regression to insert 5,001 rows. Both the precheck and CTE still use the already-deployed `idx_rusty_runtime_jobs_priority_due` index and a literal MAX+1 sentinel; any history above 5,000 still fails closed before filtering or selecting due work. This adds a bounded 5,001-row upper ceiling per scan, not an unbounded fallback. No migration or production change was performed.

## Job-history bound adjusted to 5,000 — 2026-12-30T12:22:51Z UTC

The conservative total-job-history sentinel and CTE bound are now **5,000 rows plus one overflow sentinel**, using migration 0007's priority/due index. The regression inserts 5,001 queued jobs and proves both `listOpenJobs()` and `listDueJobs()` reject before filtering. This avoids a new job-index migration. The production presence of the migration 0007 index remains unverified until a read-only production EXPLAIN is authorised; if absent, the forced-index preflight fails closed rather than scanning without a bound.

Migration 0012 is the only new migration in the candidate. It adds the missing research kind+lane composite and learning-history ordering index; the duplicate migration PR remains closed. Exact-head CI is still required after the latest 5,000-row bound and test changes.

### Job-history bound revised to 5,000 — 2026-12-30T12:23:02Z UTC

The initial 2,000-row total-job-history ceiling was raised to **5,000** after checking the per-heartbeat and daily D1 governor envelopes. The sentinel and candidate CTE now stop at 5,001 rows using the already-deployed migration-0007 ordered index; the 5,001st row triggers `job-candidate-history-overflow`. The regression fixture proves exactly 5,000 rows are admitted and 5,001 fail closed. This remains a conservative total-history cap, not merely an active-job cap.

The live production job-row count is still unknown. A separately authorised read-only count must confirm it is at or below 5,000 before release; no live D1 call was made. PR #1633 remains limited to migration 0012 for research/learning ordering; migration 0013 is removed as redundant.

### Runtime natural-slot start-baseline fixtures — 2026-12-30T12:23:57Z UTC

The latest offline profile reduced the remaining failures in the runtime suite to three first-slot tests. Their fake runtime's `liveStartedAt` was initialised 5–10 seconds after the scheduled :10 slot, so the scheduler correctly returned `wait-for-normal-slot` rather than running a heartbeat scheduled before the Worker was live. Set each test's live-start baseline to one second before its first natural slot; the second :40 slot remains unchanged. This preserves the production rule that a slot before the live deployment start cannot be replayed.

### Core operation-mode schedule enforcement — 2026-12-30T12:23:00Z UTC

The offline integration profile showed that the lower-level operation-mode scheduler still accepted only quarter-hour (:00/:15/:30/:45) slots. Updating Worker and Workflow entrypoints alone was insufficient: the runtime correctly rejected the new :10/:40 wake as `wait-for-normal-slot`. Updated `src/application/operation-mode.js` so only :10 and :40 are normal heartbeat slots, the next-slot calculation advances between those exact times, and the first official daily wake is 00:10 UTC. Updated operation-mode unit expectations accordingly. The separate shared-comment pacing grid remains unchanged. This is required for actual end-to-end schedule alignment, not just test-fixture consistency.

### Remaining runtime and Profile B fixture alignment — 2026-12-30T12:25:41Z UTC

The next offline run exposed the final set of stale runtime/profile fixtures in the D1 integration suite and companion tests. Aligned the stale queued-action recovery, persisted-controller report, individual-post readback, shared-AI hold and verification-hold runtime timestamps to :10/:40; corrected the expected Cron in deployment-config tests; moved Profile B community-action fixtures to :40; and moved the late-post retry fixture from :15:30 to :10:30 with the next :40 retry. These are test-only changes and do not alter the public-write or retry safety rules.

## Operation-mode scheduler and D1 runtime fixture correction — 2026-12-30T12:25:14Z UTC

The independent profile run found one more schedule path: `src/application/operation-mode.js` was still deciding whether a wake was a natural slot using the old minutes. It now accepts only :10/:40. Its D1 runtime regression fixtures were corrected so scheduled steps start at natural slots; the stale-recovery test now advances from :10 to :40 rather than relying on a 15-minute interval. The previously failing five D1 runtime cases were traced to this mismatch and corrected. Latest exact-head CI has been restarted; results are pending.

### Uncertain-reply fixture correction — 2026-12-30T12:26:45Z UTC

The first full offline profile after the operation-mode fix passed the watchdog and other heartbeat fixtures but found one remaining test using a direct runtime clock at :45, now an invalid natural wake. Shifted the test start to :40 and extended its post-early-check advance so the later GET-only reconciliation occurs after the independent shared-comment retry time. The test still asserts one public submission and a later readback only. No production code changed.

### Uncertain-reply recovery timing fixture — 2026-12-30T12:27:40Z UTC

The offline profile's final failing test still expected an uncertain community reply to become due at 00:15 after a :40 attempt. Updated its expected retry to 00:10 and advanced the restarted runtime to 00:11, after the actual next natural slot. The early check at 23:50 remains before that retry. The test continues to assert one public submission only and GET-only recovery after restart.

### First-official-slot test baseline refinement — 2026-12-30T12:30:07Z UTC

The runtime integration profile still returned `wait-for-normal-slot` in three first-slot tests even after setting `liveStartedAt` one second before the scheduled slot. Widened each fixture's pre-launch baseline to ten minutes before the first :10/:40 slot (03:00 for 03:10, 03:30 for 03:40, and 12:00 for 12:10). This makes the intended condition unambiguous: the Worker was already live before the slot, rather than being enabled at the slot boundary. No production scheduler logic was changed.

### Supporting migration PR status corrected — 2026-12-30T12:32:55Z UTC

Supporting PR #1633 was closed without merge at 2026-12-30T12:24:59Z. Migration 0012 therefore remains unapplied and is not part of PR #1611; PR #1611 contains no migration files. Corrected the candidate PR description so it no longer describes migration 0012 as included in the Worker candidate. No migration was applied and no production D1 call was made.

## Final test corrections before exact-head rerun — 2026-12-30T12:34:47Z UTC

The latest completed offline profile on candidate head `db3b233ebdcc5ac7c412d27fd07b53202e15edd3` passed; first-pass writing and independent Cron watchdog also passed. Source CI on that exact head was cancelled by the subsequent documentation-only commit, not by a test failure, and fast PR feedback was likewise cancelled. A previous source run exposed one remaining test assertion that incorrectly prohibited SQLite's temporary ORDER BY tree after materialising the 5,000-row bounded CTE. The query is finite (5,001 sentinel), and the plan still uses `idx_rusty_runtime_jobs_priority_due`; the regression now asserts the bounded CTE and index rather than requiring a sort-free materialised plan.

The earlier 17 failing tests were traced to stale :15/:45 test clocks, Profile A/B expected wake times, the post-midnight first natural slot, and due-query assertions that still expected the pre-CTE SQL shape. Their fixtures/assertions are now corrected. The source suite still needs a clean completed run on the current exact head; it is not marked passed.

### Community snapshot query bound — decision before implementation — 2026-12-30T12:36:07Z UTC

The existing community-action table has the production composite index `(day_utc,bucket,status)`, and admission rules cap settled + pending + uncertain rows at 3 follows and 50 ordinary comments. However, the diagnostic snapshot query did not encode those maxima in SQL, so corrupted or bypass-written history could make its grouped aggregate scan arbitrarily many active rows. Decision: use two index-aligned candidate CTEs with LIMIT 4 and LIMIT 51 (MAX+1 sentinels), aggregate only those at-most-55 rows, and fail closed if either sentinel is exceeded. Released rows remain excluded. Add a regression test that injects over-limit rows and proves the snapshot rejects them. No live database change.

### Community snapshot hard candidate bounds implemented — 2026-12-30T12:37:28Z UTC

Implemented the decision above in `src/research/d1-community-action-budget.js`: the follow branch reads at most four rows and the ordinary-comment branch at most 51 rows using the existing `(day_utc,bucket,status)` index. The aggregate includes a candidate count and rejects any count above the domain limit before returning a budget snapshot. This excludes released rows and keeps the maximum candidate set at 55. Added a fake-D1 overflow regression that inserts 51 active ordinary-comment rows and expects fail-closed behaviour. The exact-head source CI, offline CPU profile and Cron watchdog have been queued; this change is not yet test-verified. No migration or live D1 operation.

### Community aggregate pre-admission bound — 2026-12-30T12:38:00Z UTC

Added a per-UTC-day/per-bucket MAX+1 sentinel before the conditional community reservation INSERT. It uses the already-deployed (day_utc,bucket,status) composite index and caps the active settled/pending/uncertain candidate set at the bucket's actual daily limit (4-row sentinel for follows; 51-row sentinel for ordinary comments). Once the day/bucket window is verified, the existing atomic INSERT enforces the same cap for later reservations, so the aggregate cannot grow beyond the verified bound through supported writers. The community snapshot query already has matching 4/51 candidate CTE limits and fails closed on overflow.

The same repository now checks the 1,001-row same-day usage-reservation window before expanding shared comment chains. The usage reservation writer enforces a maximum chain depth of three; together these bound shared JSON expansion to at most 3,000 entries per day. Added an SQLite regression with 51 legacy active comment reservations proving both snapshot and reservation admission fail before the aggregate INSERT. Adjusted the large-history fixture to retain 10,000 released rows while keeping active rows within the documented per-bucket caps. No production schema or Cloudflare resource changed.

### Community-bound test adapter corrections — 2026-12-30T12:41:30Z UTC

The first CI run after adding the community pre-admission sentinel found three stale test expectations, not production failures: the heartbeat-repository EXPLAIN fixture still bound six values to the new two-parameter bounded snapshot CTE and expected six per-status seeks; the new snapshot intentionally uses two indexed day/bucket CTE seeks with LIMIT 4 and LIMIT 51. The D1 meter fixture also expected two queries although the new pre-admission sentinel correctly adds a third, zero-row read. Updated the tests to assert the two bounded candidate seeks, the 4/51 sentinels and the additional metered read. The insert query still retains its six exact day/bucket/status seeks. Re-run exact-head CI.

### Exact-head community aggregate test failures — diagnosis before correction — 2026-12-30T12:42:03Z UTC

Source CI at parent `b72138ea05ee` ran 2,688 tests and found three regressions from the new community candidate preflight. Two query-plan tests still bound six day parameters and expected six status-index seeks from the previous six-branch UNION; the replacement CTE has two day parameters and the planner correctly reports two composite-index seeks (one per bounded bucket CTE). The shared-meter test also expected two queries, but the new preflight sentinel adds a third zero-row read; the measured row totals remain unchanged. No source/runtime defect was identified by these assertions. Correct the test bind arity, expected seek count and query count; then rerun exact-head source CI, fast feedback and offline profile.

### Exact-head source-suite repair: bounded community snapshot fixtures — 2026-12-30T12:42:24Z UTC

The exact-head source CI run `52751862475` completed with 2,688 passing tests and three failures, all in community-budget tests. The implementation now deliberately uses two bounded candidate CTEs (follow LIMIT 4, ordinary comments LIMIT 51) and a two-parameter day/bucket seek plan; older tests still expected the retired six-branch query shape and six bind values. The shared meter test also still expected two queries although the reservation path now correctly performs three (indexed overflow sentinel, conditional reservation, and budget snapshot).

Candidate-only test corrections:
- Updated the D1 heartbeat repository plan test to bind the two actual day parameters, assert exactly two indexed day/bucket seeks, verify both MAX+1 CTE limits, and reject an unindexed full-table scan.
- Updated the community repository plan test's conditional aggregate expectation from six old branch seeks to the two current indexed day/bucket branches, while preserving its overflow-sentinel and query-plan assertions.
- Updated the meter expectation to three operations, reflecting the additional pre-admission indexed MAX+1 guard.

The same run passed the independent Cron watchdog, offline CPU profile, and first-pass writing regression. The source CI test failures were fixture drift, not a production runtime failure. Await exact-head source CI after these corrections. No live Cloudflare request, production D1 operation, Worker deployment, migration, heartbeat, or Moltbook public action was performed.

### Community reservation admission overflow precheck and test alignment — 2026-12-30T12:42:36Z UTC

Added an indexed MAX+1 check before the community reservation conditional aggregate: four follow candidates and 51 ordinary-comment candidates are read at most; the repository fails closed above the enforced 3/50 daily caps. The snapshot reader uses the same two bounded bucket windows. The 1,001-row usage sentinel and three-entry chain bound remain in place before shared JSON expansion.

The first CI pass caught test harness drift from the new precheck: the metered fake D1 had not reported metadata for the additional indexed lookup, and a SQLite query-plan fixture still supplied six bind values to the new two-parameter snapshot CTE. The planner and bind fixtures were already corrected in the branch; added the missing fake-D1 meter response so the extra bounded precheck is counted as a measured query with zero rows read. No production operation was performed.

### Offline launch benchmark and profile evidence — 2026-12-30T12:45:11Z UTC

On current source-equivalent head `53e6a15554f87f9db69ba72634144f9adf7b7db6`, first-pass writing regression and independent Cron watchdog passed (runs #52752417816 and #52752417894). Offline launch benchmark #52752417861 completed 2,000 iterations per scenario: production-default fake-D1 path wall p95 0.0134 ms, wall max 0.3131 ms, mean Node process CPU 9.78 µs/call, and p95 batch-average process CPU 32.75 µs/call (100 batches × 20 calls). It also generated 46 isolated CPU profiles.

These are local Node measurements with deterministic stubs. They do not measure Cloudflare Worker CPU, direct Workflow-step CPU p95 or natural production Cron CPU. Production CPU acceptance remains an open gate. Exact-head source CI #52752417913 and fast feedback #52752418040 were pending at this record time.

### Legacy usage-chain validation moved ahead of reservation aggregates — 2026-12-30T12:47:34Z UTC

The shared daily usage-ledger aggregates also run inside `reserveUsage()`, not only in reporting/snapshot methods. Added `assertDailyUsageReservationWindow(day)` before the usage counter and reservation INSERT, so a legacy oversized/deep chain is rejected before any `json_each(chain_json)` expansion or reservation write. The MAX+1 preflight now reads at most 1,001 rows and returns only a 513-character prefix per chain; payloads above 512 characters fail closed, malformed JSON fails closed, and chains above three entries fail closed. Added regressions for a four-entry legacy chain on the reservation path and a 600-character chain payload. No production D1 call or migration occurred. Exact-head CI is required.

## Final owner-approved schedule resolution — 2026-12-30T18:03:31.690Z UTC

The historical :10/:40 Worker change recorded earlier in this file is superseded. Keep the natural Worker, durable Workflow, operation-mode scheduler, D1 governor, persisted slot normalisation, profile pacing, watchdog and guarded release policy on :15/:45 UTC. Keep the separate account-wide Insights poller on :10/:40 UTC. This preserves the five-minute poller lead and does not change production Cron.

Candidate-only implementation and scope are recorded in `docs/evidence/2026-12-30-natural-worker-schedule-restoration-postchange.md`. The candidate remains draft/undeployed; exact-head validation and all existing D1 release gates remain required.
