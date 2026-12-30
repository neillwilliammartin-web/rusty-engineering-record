# D1 candidate-boundary recheck

**Recorded:** 2026-12-30T13:00:11Z UTC  
**PR:** #1611  
**Reviewed head:** `664b3dc290a81f708a711699b4770be87a4c70df`  
**Scope:** offline source and test review only.

## Correction: repository D1 metering path

The Worker runtime factory passes `env.DB` into `createD1HeartbeatRuntime`. That runtime immediately creates one `createMeteredD1Database(db, usageMeter)` wrapper and passes the wrapped binding to the heartbeat repository, research repository and community-action budget repository.

Therefore the raw argument at the runtime-factory call site is not, by itself, evidence of a repository metering bypass. The preflight path and Workflow-step path create their own wrappers for their own D1 operations. This corrects the earlier diagnosis that the three runtime repositories receive an unmetered binding.

The remaining limitation is unchanged: `createMeteredD1Database` records D1 row metadata after operations return. It does not deny an individual SQL statement before D1 executes it.

## Candidate bounds confirmed in current source

- **Job selectors:** `d1-heartbeat-repository.js` sets `maxJobCandidates = 5000`. `assertBoundedJobCandidateSet()` reads at most 5,001 job IDs through `idx_rusty_runtime_jobs_priority_due` and rejects overflow. Both `listOpenJobs` and `listDueJobs` call this check; their shared candidate CTE also has a hard `LIMIT 5001`. The offline regression inserts 5,001 job rows and asserts both selectors reject with `job-candidate-history-overflow`.
- **Usage reservation ledger:** the repository's durable daily counter is initialised from a day-indexed `LIMIT 1001` candidate query and can be incremented only while below 1,000. The same-day validation query also reads at most 1,001 rows and rejects overflow. This gives the subsequent same-day usage aggregates a source-enforced maximum of 1,000 reservation attempts, provided all reservation creation continues to pass through this repository path.
- **Community action ledger:** the current bucket limits are three follows and the configured ordinary/joined comment daily limit. Reservation admission checks an indexed `dailyLimit + 1` window and rejects overflow; the budget snapshot query separately caps follow and comment candidate CTEs at four and 51 rows. The shared comment aggregate also relies on the usage-ledger ceiling above.

These controls are finite candidate bounds for the reviewed paths. They do not establish a universal pre-execution SQL policy for every D1 call in the Worker.

## Remaining release gate

PR #1611 still requires a complete reachable-query inventory and an enforceable pre-execution policy for any statement whose examined-row or changed-row maximum is not already proven by a source-enforced candidate/input bound and exact schema/index evidence. Unknown or over-bound operations must be rejected before the underlying D1 method is called. Post-operation meter totals remain secondary reconciliation, not a substitute.

At the time of this review, exact-head checks on `664b3dc290a81f708a711699b4770be87a4c70df` were:
- Rusty source CI: in progress.
- Rusty fast PR feedback: in progress.
- Independent Cron wake watchdog: success.
- First-pass writing regression: success.
- Offline candidate CPU profile: success.

These are status observations for that exact head only; no full-green result is claimed.

## Safety

No production Cloudflare API or D1 calls, migrations, Worker configuration changes, deployments, synthetic heartbeats, manual Workflow triggers, challenge replays or Moltbook public actions were performed.
