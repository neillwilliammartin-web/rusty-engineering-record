# Due-job recovery backlog starvation regression

**Recorded:** 2026-12-29T22:48:00Z UTC  
**Branch:** `fix/rusty-d1-daily-pacing-20261229`  
**Scope:** Repository-level offline regression added; execution result pending.

## Deterministic fixture

Added a regression to `tests/persistence/d1-heartbeat-repository.test.js` that calls the real `repository.listDueJobs(now, 4)` method.

The fixture creates:
- Eight same-priority held jobs with the eligible `public-readback-not-confirmed` recovery reason, scheduled earlier in the day.
- Two same-priority queued fresh community-comment jobs scheduled later.
- A requested result limit of four.

The required output is the two fresh jobs first, followed by the first two recovery jobs in their existing time/ID order. This is the established in-memory policy applied before the bounded result is returned.

## Baseline analysis

The current SQL orders by priority, then scheduled/created time, then ID, and applies `LIMIT 4`. The eight older recovery rows precede both fresh rows, so the SQL result is recovery-only. The in-memory comparator cannot restore fresh rows that SQL excluded.

This is a deterministic source-level reproduction encoded as a test. The new test has not yet been executed by a confirmed CI run; do not report it as a passing test or a production incident.

## Bounded-fix candidates and cost gates

1. **SQL recovery-aware ordering:** add a recovery classification before schedule time in the SQL order. This should correct the limit semantics in one query, but is expected to require a temporary sort because the current composite index orders only by priority/time/ID. Must measure the exact captured query plan and query work before considering it.
2. **Two bounded lanes:** select fresh work and recovery work separately, each with a finite limit, then merge using the existing comparator. This can preserve the current index order per lane, but duplicates the full eligibility selector and may scan the underlying due range twice. Must measure actual query count, rows read/VM work and output equivalence.
3. **Fixed over-fetch:** rejected as a correctness guarantee. Any fixed multiplier can still be filled by a larger recovery backlog.

No source or migration change was made. No GET-only recovery predicate, identity check, freshness rule, or public-action safeguard was altered.

## Next validation

- Obtain an actual CI execution for the deterministic regression and confirm the expected baseline failure.
- Benchmark candidate 1 and candidate 2 against the exact captured SQL/parameters using dense, sparse and recovery-heavy fixtures.
- Compare complete ordered payload IDs, action-intent flags, query plans, VM work and query count.
- Reject any candidate that weakens exact identity or GET-only recovery, introduces unbounded scans, or materially increases database work without an evidenced benefit.

No Cloudflare, D1, KV, Worker, Workflow, production or public Moltbook operation occurred.


## 2026-12-29T22:50:00Z UTC — first CI execution and fixture correction

The first latest-head Source CI full-suite execution reported 2,607 passed and one failed. The new regression failed during fixture setup in createJob: the generated held-job hour was malformed as T001:00. The test did not reach listDueJobs, so this run provides no observed baseline result for the starvation hypothesis.

Corrected the generated hour to use the two-digit hour directly (for example, T01:00) in commit cbf924de272f08ecdd10855b2f781e9dbd318971. The corrected test has not yet been executed. The earlier statement that a confirmed CI execution would establish the baseline failure remains pending.


## 2026-12-29T22:53:10Z UTC — reproduced by corrected full-suite CI

The corrected regression ran against exact PR head f175b1e405c466802a459d15024d194c8c9ce68b. The full offline suite reported 2,607 passed and one failed. The new test reached the repository assertion and observed four older recovery IDs in the bounded result, while the expected output was the two later fresh comment IDs followed by the first two older recovery IDs. This is a confirmed selector-ordering defect: SQL applies LIMIT before JavaScript reorders fresh and recovery jobs.

The failure is not a test setup error. It reproduces with the real repository method and its SQLite-backed test harness. No source fix has yet been adopted; the adaptive two-lane design remains a candidate pending comprehensive mixed-state differential coverage.


## 2026-12-29T22:55:40Z UTC — bounded lane fix and full-suite validation

The candidate fix now partitions the exact existing eligible result set using the same recovery classification as the JS comparator. It first reads fresh-lane rows in the existing priority/schedule/ID order. If fewer than the requested limit are found, it reads only the remaining recovery capacity. If the fresh lane fills the limit, it additionally reads only higher-priority recovery rows, because same-priority fresh rows remain ahead of recovery while higher-priority recovery must still preserve the primary priority ordering. The merged list is sorted by the existing comparator and capped at the requested limit.

The full existing eligibility predicate remains unchanged, including scheduled/next-attempt due checks, notification and discussion/follow freshness, stale-action recovery identity, matching intent/submission/outcome IDs and idempotency keys, uncertain accepted/timeout transport outcomes, and GET-only recovery semantics. The `has_action_intent` projection remains in use. New tests cover recovery backlog starvation and higher-priority recovery precedence; existing mixed-state, saved-intent, completed uncertain-thread and query-plan tests also ran.

Exact PR head `15639fa247ea9954cba434bf9f9124fc32af1329` Source CI completed successfully at 22:55 UTC: **2,609 tests passed, zero failed**. The full Source CI pipeline also passed exact-commit offline acceptance proof, production build dry run, byte-for-byte repeat build, deployable-asset hash/archive reproducibility, prebuilt candidate dry run, exact-SHA proof attachment, candidate/manifest artifact upload, and isolated build/runtime dry runs. First-pass writing, offline verification, and comparative CPU profile workflows passed. Fast PR feedback was still in progress at this timestamp.

This validates correctness and release reproducibility, not D1 rows-read/CPU savings. No D1-specific comparative benchmark for the final priority-aware lane implementation has yet been recorded; the earlier three-population SQLite exploration is only a directional proxy. Keep PR draft and do not deploy until query-cost evidence and the remaining checks are complete.


## 2026-12-29T22:58:10Z UTC — full mixed-state ordering and both lane plans verified

The mixed-state fixture was strengthened to compare the full ordered result, not just membership. Its expected order independently applies priority first, fresh before recovery within priority, and stable ID ordering. It includes queued and deferred fresh jobs, held readback recovery, running jobs with saved intents, running jobs with submission markers, and completed uncertain thread-participation recovery. The test also asserts that both SQL lanes are present and each query plan uses the composite due index without a temporary ORDER BY B-tree.

Exact head `d87fab052250348a6452cac398b9fbc02861aa33` completed all five workflows successfully. Source CI reported **2,609 passed, 0 failed** (18.77 seconds for the full test suite); fast PR feedback, offline verification, first-pass writing, and offline CPU profile all passed. Exact-commit offline proof, repeatable production build, reproducible deployable archive/hash, prebuilt candidate artifact and isolated build/runtime dry runs passed. This is offline validation only. No D1 rows-read or production CPU savings are claimed.
