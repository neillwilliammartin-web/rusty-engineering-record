# D1 metering boundary recheck

**Recorded:** 2026-12-30T13:09:12Z UTC  
**PR:** #1611  
**Branch:** `fix/rusty-d1-governor-20261230`  
**Code/test head reviewed:** `6cbeed60319a6761e1d28a5635615c2056a81afc`

## Scope

Rechecked the suspected raw-`env.DB` runtime path against `src/worker/index.js`, `src/worker/scheduled-handler.js`, `src/worker/runtime-factory.js`, `src/persistence/d1-heartbeat-runtime.js`, and `src/persistence/d1-usage-meter.js`.

## Finding — correct the earlier bypass interpretation

`runtime-factory.js` passes `env.DB` as the `db` argument to `createD1HeartbeatRuntime`. That alone is not an unmetered bypass: `createD1HeartbeatRuntime` immediately constructs `meteredDb = createMeteredD1Database(db, usageMeter)` and passes that wrapper to the heartbeat, research, and community-action repositories.

The scheduled handler also creates one `preflightD1UsageMeter`, passes it to operation-mode preflight, then passes the same meter into runtime creation. The preflight path wraps the binding before its query. Therefore the inspected standard scheduled path shares one usage meter across preflight and repository access. The previous concern that the repository path bypassed the meter merely because the factory passes raw `env.DB` was too broad and is corrected here.

## Remaining confirmed limitation

The meter is **post-execution accounting**, not a universal SQL pre-execution cost guard:

- `prepare(sql)` calls the underlying `db.prepare(sql)` before a query has been admitted by any SQL-cost policy.
- `all()`, `run()`, and `first()` invoke the underlying statement before recording returned D1 metadata.
- `batch()` invokes the underlying batch before recording result metadata.
- `exec()` invokes the underlying execution before recording metadata or marking it unknown.
- Unknown or missing result metadata is recorded as unknown after the call; this does not prevent the potentially expensive operation from having already run.

The current code therefore supports metering on the inspected standard scheduled path, but does not prove that every D1 operation is bounded before execution. The universal pre-execution SQL policy remains a hard release blocker. No claim is made here about every possible direct D1 consumer outside the inspected path.

## Exact-head CI status at record time

Workflow run [52755820452](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52755820452), exact head `6cbeed60319a6761e1d28a5635615c2056a81afc`:

- Targeted research/editorial regressions: passed.
- Full offline test suite: passed.
- Exact-commit offline acceptance proof generation: passed.
- Production build dry-run: passed.
- Repeated production build reproducibility check: passed.
- Deployable-asset/archive reproducibility: passed.
- Exact prebuilt upload dry-run and candidate artifact/manifest upload: passed.
- Isolated build dry-run: passed.
- Isolated runtime build with isolated D1/KV bindings: still in progress at this timestamp.

Other exact-head checks: independent Cron wake watchdog, offline CPU profile, first-pass writing regression, and fast PR feedback completed successfully. Offline CPU remains diagnostic only, not production CPU evidence.

## Release boundary

PR #1611 remains draft and unmerged. No code change, production deployment, live Cloudflare call, production D1 query/migration, synthetic heartbeat, manual workflow dispatch, challenge replay, or public Moltbook action was performed as part of this recheck. Existing release blockers remain: universal pre-execution SQL admission, production job-history count evidence, account-wide Insights completeness, natural production CPU proof, and the separate research-index migration decision/authorisation.

## Post-run exact-head CI confirmation

**Recorded:** 2026-12-30T13:09:33.470Z UTC

The source CI job for code/test head `6cbeed60319a6761e1d28a5635615c2056a81afc` subsequently completed successfully. Its logs report:
- Targeted research/editorial regression group: 192 passed, 0 failed.
- Release validator fixture group: 11 passed, 0 failed.
- Full offline test suite: **2,699 passed, 0 failed**.
- Exact-commit proof generation, production build dry-run, byte-for-byte repeat build, deployable archive check, exact-prebuilt candidate artifact/manifest upload, isolated build, and isolated D1/KV runtime dry-run all completed successfully.

This is source-CI evidence for the code/test commit above. The current PR head may be a later documentation-only commit; the successful run does not represent a rerun against that documentation commit and does not satisfy any production-only release gate.
