# 2026-12-23T01:52:54.219Z — latest exact-head readiness checkpoint

**Candidate:** PR #971, `candidate/rusty-release-clean-20261222`, head `4723e1a6b7a1a7cc607e0467ffebb2f97fa540b2`. PR remains draft/open/unmerged. Production has not been changed.

## Exact-head gates — all PASS on 4723e1a6

| Gate | Run | Result |
|---|---:|---|
| Rusty Source CI | 51222166742 | PASS — 2,227/2,227 tests, zero failures |
| Rusty fast PR feedback | 51222166774 | PASS |
| Offline verification | 51222166797 | PASS |
| First-pass writing | 51222166777 | PASS |
| Offline CPU profile | 51222166763 | PASS — 38 offline profiles only |

Immutable candidate evidence:
- Artifact ID: `17616183872`
- Artifact ZIP SHA-256: `60f0a8c26487cb1f2028e3229b372bde607f99375354f0fde1883b4faab8d575`
- Deployable candidate TAR SHA-256: `b104245aa6c8b2f398bc8177d15e1255ae6f5d44a1c1456edcb8dc5941839cf1`
- Offline CPU profile artifact ID: `17616166781`; ZIP SHA-256 `a59834ea29a834306c6bb585fc050bc27f9d0d3c8f797028b3aab812c7740bdc`. Offline CPU results are not Cloudflare production CPU proof.

## Remaining release gates

- [ ] Complete manual review of all 105 changed PR files and record reviewed paths/findings.
- [ ] Finish end-to-end audit of rendered public Moltbook green Verified evidence, exact remote comment ID matching and report persistence.
- [ ] Confirm no unapproved observer, secret exposure, D1 write or KV mutation/bridge.
- [ ] Finish staged Worker/Workflow registration and reuse review; confirm zero-instance cleanup guard and exact previous Worker version rollback.
- [ ] Refresh read-only account-wide Cloudflare Free/D1/AI/request/storage reserve and production Worker/version/bundle/bindings/Cron/Workflow inventory immediately before release.
- [ ] Verify final exact merge/release SHA and immutable artifact proof.

**Decision: NO MERGE / NO DEPLOY YET.** All five exact-head CI lanes are green, but the full manual review and remaining release gates are not complete. The agreed post-activation CPU acceptance remains a post-deployment measurement using genuine natural :15/:45 instances; it is not a pre-deployment proof requirement. All other pre-deployment engineering, Free-plan, public-verification, staging and rollback safeguards remain mandatory.

---

# 2026-12-23T00:53:44.386Z — live deployment checklist checkpoint

## 2026-12-23T01:11:22.947Z — release candidate verification checkpoint

**Tested code head:** `6638b13847c770d1ad7993aaeac9876f6b52ac40`. PR #971 remains draft/open/unmerged. This checkpoint is evidence only; no production deployment or live-resource mutation has occurred.

### Exact-SHA gates — all PASS on the tested code head
- [x] Source CI `51214908750`: 2,213 tests passed, zero failed/cancelled/skipped; workflow YAML/default-branch parity, exact-SHA proof, reproducible production build, deployable archive/hash, dry-run upload, isolated build and isolated D1/KV runtime dry run all passed.
- [x] Fast PR feedback `51214908745`: actionlint and affected-test selection passed.
- [x] Offline CPU profile `51214908722`: 41 profile files; writing-quality scorer median 0.1114 → 0.0382 ms/call (65.7% lower); London-time conversion 24.178 → 10.424 ms per 1,825 conversions (56.9% lower); exact output equality. Offline Node/V8 evidence only.
- [x] Offline verification `51214908737`.
- [x] First-pass writing regression `51214908784`.

Artifacts:
- Production candidate: `17613154072`, SHA-256 `09717eaa6e35ea12fef5168cf4cdd33fa3364b4543e7c27472ca25ff4009b0a1`.
- CPU profile: `17612954448`, SHA-256 `fba0da7c7e62b617f9826c4fb7d526e096f8d8168a01244c42fcabafafeef1f2`.

### Completed engineering fixes
- Post-downvote HTTP transport restored to production-baseline compatibility; comment downvotes remain unsupported. No automatic downvote caller is enabled; live vote actions remain gated on direction-specific state readback and the existing three-votes-per-UTC-day/full-post-evidence policy.
- Notification post-queue Workflow result compacted: raw saved comment bodies and processed-ID arrays are not serialized into Workflow history. Actual UTF-8 JSON byte length is checked against 512 KiB; oversize results defer without advancing the cursor. Saved public-comment fallback is reloaded from existing D1 only when a thread read fails. No schema, database, migration, secret, extra outbound request or observer service was added.
- Per-comment Workflow step result reviewed separately; it remains compact.
- All four release workflow files match the default branch byte-for-byte: `rusty-source-ci.yml`, `deploy-isolated.yml`, `deploy-isolated-runtime.yml`, `deploy-live-release.yml`.

### Free-plan / live-production constraints
- Workflow projection: 45 durable work-envelope steps + one content-free PostHog summary = 46 max per heartbeat; 48 natural heartbeats/day = 2,208 steps/day, below the 2,400 protected working limit and 3,000/day Free limit.
- Subrequests: 49 work-lane requests + one PostHog request = 50/50 per instance; no spare retry/observer request.
- Last read-only account snapshot recorded at 2026-12-23 00:54Z: D1 databases 10/10; D1 storage 117 MB/3.75 GB; largest database 103 MB/375 MB; D1 rows read 42,141/3.75m and written 1,184/75k; AI neurons 119.617/6,821 protected; Worker requests 4/75k. This is not the immediate release preflight; repeat before deployment. No new D1 database or migration.
- Production remains Worker v331, version `9afebf6d-2c5c-41b1-b0df-b7020212c747`, 100% traffic, Cron `15,45 * * * *`. No Workflow activation has occurred.
- Baseline CPU sample: 96/96 scheduled invocations successful; p95 1,362 ms, max 2,041 ms. This is not proof of per-invocation CPU compliance. Owner decision: enforce the strict natural Cron/Workflow CPU acceptance and rollback thresholds after activation, not as a pre-deploy gate.

### Remaining release blockers
- [ ] Finish manual review of all 101 changed files; targeted review is underway, not complete.
- [ ] Finish staged-release sequence, Workflow registration/reuse, exact prior-version capture, rollback and cleanup review.
- [ ] Repeat account-wide Cloudflare Free/D1/AI/request/storage reserve and production Worker/version/bundle/bindings/Cron/Workflow preflight immediately before release.
- [ ] Confirm rendered public readback and individual green Verified badge evidence plan, plus the in-Workflow acknowledgement boundary. No separate observer, secret change, D1/KV write or migration without explicit approval.
- [ ] Keep historical `RST-RUN-001` unresolved until supported evidence establishes its root cause.

**Decision: NO MERGE / NO DEPLOY YET.** After the remaining reviews and immediate read-only preflight, mark PR #971 ready, merge the exact reviewed head, then use the guarded staged production release. The first stage is a temporary 100% live production Worker with real D1/AI/Cron and public actions enabled, but `Workflow-required=false` and no Workflow binding; it is not an isolated test Worker. Observe only genuine natural :15/:45 heartbeats after activation.

No synthetic heartbeat/challenge, manual Worker/Cron trigger, public test action, paid service, upgrade, overage, Firecrawl spend or Barry Onions change.

---



**Candidate source SHA:** `709d9e1a0ed794e58f65c10bd6fa44bcf31d350a` (PR #971, draft/open/unmerged). Later commits on this branch are documentation-only; no source changes after this code SHA. **Do not merge or deploy yet.**

## Exact-head validation
- [ ] Source CI rerun `51211769473` — running after main-only PR #1007 merged. Its previous attempt failed at workflow-parity before the full suite; application tests/build were skipped in that attempt.
- [x] Fast PR feedback `51211769476` — PASS.
- [x] Offline CPU profile `51211769481` — PASS (offline Node/V8 only).
- [x] Offline verification `51211769556` — PASS.
- [x] First-pass writing `51211769471` — PASS.
- [x] Main-only PR #1007 merged; release workflow parity correction now on main. Duplicate PR #1005 closed unmerged.

The source SHA includes the notification readback-source correction: unauthenticated public thread read labels now match the notification acknowledgement validator; legacy saved source labels remain accepted. Strict exact thread listing, rendered green Verified badge and matching comment ID are still required.

## Owner-approved CPU deployment sequence
Neill explicitly approved the production Workflow resource and said: “We won’t see cpu usage fall until we deploy the fixes that try and make them fall.” Do not require old production CPU or post-activation Workflow step samples before deploying the optimisation. Deploy through the controlled staged production release, allow genuine natural :15/:45 Workflows, then measure actual Cloudflare CPU and completion. Roll back to the exact prior Worker if post-activation evidence is missing/incomplete, an instance fails, or thresholds are exceeded.

### Read-only production baseline (pre-fix, not a pre-deploy gate)
Workers Observability telemetry query (`dry:true`, no saved query), `$workers.cpuTimeMs`, `sampleInterval=1`, Worker `rusty-moltbook-live`, scheduled invocations:
- Last 48h: 96 invocations; median 579 ms, p95 1,313 ms, max 2,041 ms.
- Last 6h: 12 invocations; median 420 ms, p95 1,041 ms, max 1,041 ms.
- Last 6h outcome values: `ok`.
These are old v331 baseline observations, not candidate Workflow results. Cloudflare documents 10 ms CPU per Free Cron Trigger; CPU limits are set at Worker-version upload time based on the account plan then. Use post-deploy candidate measurements for acceptance, not the old baseline alone.

## Remaining pre-deployment gates
- [ ] Source CI rerun passes on exact code SHA `709d9e1...` (full offline suite, exact-SHA proof, reproducible production build, isolated build checks).
- [ ] Complete manual review of all 101 changed PR files and record reviewed paths/findings.
- [ ] Review two-stage release carefully: the first "legacy-safe staging" version is a **100% live production Worker**, not an isolated test Worker. Same production D1/AI bindings, Cron and public-action enablement, Workflow-required=false/no Workflow binding; it can run genuine natural production work. Verify safe gap, exact settings and rollback.
- [ ] Fresh read-only Cloudflare Free/D1/AI/request/storage reserve and Worker/version/bundle/bindings/Cron/Workflow snapshot immediately before release.
- [ ] Confirm owner-merged PR SHA, immutable artifact/provenance and controlled release workflow eligibility.
- [ ] Keep observer acknowledgement bridge separate; no unapproved observer, secret or D1-write bridge.

## Post-deployment acceptance — after first natural Workflow
- [ ] Only genuine natural :15/:45 heartbeats create Workflow instances.
- [ ] Wait for first natural Workflow completion, then the configured 15-minute analytics ingestion buffer.
- [ ] Require complete unsampled per-step `STEP_SUCCESS` CPU records and Cron launcher CPU; Workflow step p95 <5 ms / max <10 ms, Cron launcher p95 <5 ms / max <10 ms.
- [ ] If evidence is missing/incomplete, an instance fails, or limits are exceeded, rollback to the exact previous Worker and verify restored bindings/Cron/traffic.
- [ ] Verify public actions individually from rendered Moltbook pages and each item's green Verified badge. No synthetic actions or blind resend.

## Unchanged production and hard constraints
Production remains Worker v331, 100% traffic, Cron `15,45 * * * *`. £0 / Cloudflare Free only; Gemma 4 26B remains the brain. No migrations, unapproved D1/KV writes, secret changes, heartbeat replay, synthetic activity, manual Worker/Cron trigger, public test action, paid service, upgrade, overage or Barry Onions changes.

**Next action:** monitor Source CI run `51211769473` to completion, then continue the 101-file review and pre-release reserve/rollback checks. No merge/deploy until all pre-deployment gates pass.

---

# 2026-12-23T00:52Z — parity now resolved; exact-head validation running

**Owner's deployment decision reaffirmed:** deploy the candidate through the guarded staged release first, then measure genuine production improvement. Do not make post-activation CPU evidence a pre-deployment gate. v331 CPU remains the baseline; CPU thresholds and complete unsampled Workflow telemetry are post-activation acceptance/rollback checks.

- **Exact-head rule:** use the live PR #971 branch tip and its own Actions checks as the source of truth. This checkpoint itself is documentation-only; every documentation commit changes the exact SHA and requires its own exact-head checks. Do not transfer green checks from a preceding SHA.
- **Workflow parity is now resolved:** main and candidate `.github/workflows/deploy-live-release.yml` are byte-for-byte identical (blob SHA `a61fe9cb7045777086ac281c0cf5f72c0e27a8bb`). Main-only sync PRs #1006 and #1007 have merged. This did not deploy or mutate production.
- **Exact-head checks for e2760d1 are running:** Source CI `51212409022` pending; Offline verification `51212409110` in progress; Offline CPU profile `51212408981` in progress; First-pass writing `51212409108` in progress; Fast PR feedback `51212409248` in progress. No pass is claimed until each completes on this exact SHA.
- **Still required before controlled release:** complete the full 101-file review; finish exact-head checks and immutable build/artifact proof; review the staged release, resource registration/reuse, post-activation acceptance and exact rollback/cleanup; take a fresh read-only Cloudflare Free/D1/AI/request/storage reserve and production Worker/config preflight; confirm public-readback/green Verified evidence plan and outstanding observer/secret/D1-write boundaries.
- **After activation:** only genuine natural :15/:45 heartbeats. Measure Cron launcher p95 <5 ms / max <10 ms and complete unsampled Workflow step CPU p95 <5 ms / max <10 ms against v331 baseline; verify workflow success and rendered Moltbook posts/comments with individual green Verified badges. Missing/incomplete evidence or failed thresholds follows existing hold/rollback path.
- No synthetic heartbeat, challenge replay, fake public action, paid service, upgrade, overage, or Barry Onions change. PR #971 remains unmerged; production v331 remains unchanged until the guarded release is authorised by its gates.

---

# 2026-12-23T00:50:39.102Z — latest release checkpoint: parity fix split out; full suite still blocked

**Decision: NO MERGE / NO DEPLOY.** PR #971 remains draft/open/unmerged. Production Worker v331 and its natural :15/:45 schedule remain unchanged.

## Exact candidate and current CI

- **Current candidate head:** `709d9e1a0ed794e58f65c10bd6fa44bcf31d350a` on `candidate/rusty-release-clean-20261222`; PR #971 currently changes 101 files.
- [ ] **Source CI** run `51211769473`: failed at the mandatory candidate-vs-`main` workflow parity check because `.github/workflows/deploy-live-release.yml` differs only in when the 15-minute Workflow analytics ingestion buffer begins. The YAML and release-approval fixture checks passed; full suite, proof and builds were skipped. This is not a test failure, but the current head has not passed full Source CI.
- [x] Fast PR feedback `51211769476`: PASS.
- [x] Offline CPU profile `51211769481`: PASS (offline Node/V8 only).
- [x] Offline verification `51211769556`: PASS.
- [x] First-pass writing `51211769471`: PASS.
- The preceding code/test SHA `cf5ffed01f0597c0ceb7a0e57082653723b83d3b` passed 2,211 tests and all five lanes, but the current head adds changes in the public comment readback and notification-sync paths plus tests. **Do not transfer the earlier test result to this current head.**

## Workflow-parity repair

- Draft PR **#1005**: [sync the Workflow analytics ingestion buffer with main](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1005).
- Head `9b7b49e36dd0c19b7602c59ede567ca8502ad829`; one file only, `.github/workflows/deploy-live-release.yml`.
- Source CI run `51211919893` passed the workflow/YAML and release-approval checks. The default `main` baseline has no npm lockfile, so npm install and the full application suite were skipped; this is not a full application test result.
- The correction starts the 15-minute analytics ingestion buffer when the natural Workflow completion is observed, not from `created_on`. A long-running instance may finish much later than it was created.
- [ ] Owner review/merge of PR #1005 to `main` is required to synchronise the default workflow. Do not merge PR #971 yet. Once main is synchronised, rerun full Source CI on the exact current PR #971 head; require the full suite and build proofs to pass on that head.

## Release-stage clarification — this is production traffic, not an isolated staging environment

The first “legacy-safe staging” config deliberately uses the **same Worker name, production D1 binding, AI binding, Cron `15,45 * * * *`, and public-action enablement** as production. It has `RUSTY_WORKFLOW_REQUIRED=false` and no Workflow binding, so it runs the legacy Cron path. The release workflow promotes this version to 100% traffic before registering/reusing the Workflow resource, then uploads/promotes the Workflow-enabled version after a second natural-Cron safe window. This is a temporary **live production version**, not an isolated test Worker. Its natural Cron can run real production work. Treat the first promotion as a production rollout, verify its exact bundle/settings and rollback path, and never call it a harmless staging deployment.

## Cloudflare Free CPU and resource gates

- The latest recorded v331 readback in PR #971 shows 96/96 natural Cron records successful over 48 hours; CPU quantiles are high (217–2,041 ms; p95 1,362 ms; p99/max 2,041 ms). Cloudflare documents that CPU quantiles can exceed the configured limit without invocation errors because the runtime allows rollover CPU time. Therefore these quantiles are a high-CPU baseline, **not by themselves proof of a hard CPU-limit failure**. Confirm invocation outcomes for `exceededResources` / CPU-limit errors before declaring a production failure. Official docs: https://developers.cloudflare.com/workers/observability/metrics-and-analytics/ and https://developers.cloudflare.com/workers/platform/limits/.
- Workflows Free allows 10 ms compute per step, 3,000 steps/day, and 50 subrequests per Workflow instance. Candidate projection is 46 steps × 48 natural heartbeats = 2,208/day (192 below the 2,400 protected working cap and 792 below the Free ceiling); planned subrequests are 50/instance. Official limits: https://developers.cloudflare.com/workflows/reference/limits/ and https://developers.cloudflare.com/workflows/reference/pricing/.
- [ ] Keep the candidate's direct per-step CPU evaluator fail-closed. Only genuine natural candidate Workflow instances can provide post-activation `STEP_SUCCESS` evidence. The controlled release must wait for a natural instance, allow the completion-based ingestion buffer, require complete unsampled per-step rows, and roll back if evidence is absent/incomplete/sampled or the configured p95/max thresholds fail. No synthetic Workflow trigger or manual heartbeat.

## Remaining deployment checklist

- [ ] Complete manual review of all 101 changed PR files; targeted review is underway, not complete. Review the new comment HTML correlation, notification work-unit pagination/checkpoint logic, private-message exclusion, Workflow step budget and release shell path.
- [ ] PR #1005 owner review/merge to main, then exact-head Source CI on PR #971 with the full suite and reproducible artifact checks.
- [ ] Complete staged live-production-version, Workflow registration/reuse, second safe window, final promotion, exact bundle/bindings/traffic readback and rollback/cleanup review.
- [ ] Fresh read-only account-wide Cloudflare Free/D1/AI/request/storage reserve and production Worker/version/bundle/bindings/Cron/Workflow preflight immediately before release.
- [ ] Exact rendered Moltbook public evidence, including individual green Verified badges and exact thread/profile correlation for every counted item. API-only or page-only evidence is not a verified success.
- [ ] Final audit for any unapproved observer, secret exposure, D1/KV write or migration. Historical `RST-RUN-001` root cause remains unresolved and must not be claimed fixed.
- [ ] Record final exact SHA, all workflow IDs/artifact hashes, owner merge approval and independent post-deploy Cloudflare readback.

**Production boundary:** £0 / Cloudflare Free only; `standard=Free` label remains owner-confirmed. Gemma 4 26B remains the AI brain. No manual heartbeat/watchdog/restart, synthetic activity, challenge replay, public test action, D1/KV migration/write, secret read/change, paid service, upgrade, overage, Firecrawl spend, or Barry Onions change.

**Next:** get PR #1005 reviewed/merged to `main`, rerun the full exact-head checks on PR #971, and continue the 101-file review. Do not merge or deploy while any required gate remains open.

---

## 2026-12-23 — owner decision reaffirmed — correct deployment sequence (supersedes contradictory pre-deploy CPU hold)

**Owner's explicit decision:** deploy the candidate first through the existing controlled, staged release and rollback safeguards, then measure whether the fixes improve real production performance. Do not require post-activation Workflow CPU evidence before activation: it cannot exist until genuine natural candidate Workflows have run.

- The old v331 Cron CPU figures are the **pre-deployment baseline**, not a reason to block the candidate indefinitely. Keep them for before/after comparison.
- Complete the engineering prerequisites before release: full changed-file review, exact-head CI, workflow parity, exact artifact/build checks, release workflow/rollback review, and fresh read-only Cloudflare Free-plan reserve plus production resource/config preflight.
- Use the existing staged activation, natural :15/:45 heartbeats only, exact previous-version rollback, and existing post-activation evidence gate. No synthetic triggers, heartbeat replays, fake public activity, paid services, upgrades, overages, or Barry Onions changes.
- After activation, collect genuine Worker invocation and complete Workflow step CPU telemetry, compare with the v331 baseline, and verify reliability plus rendered Moltbook posts/comments and individual green Verified badges.
- **Post-deployment acceptance:** Cron launcher p95 <5 ms / max <10 ms; Workflow step CPU p95 <5 ms / max <10 ms, with complete unsampled evidence. If telemetry is absent/incomplete, Workflow execution fails, CPU thresholds are missed, or public work is not correctly verified, follow the release workflow's hold/rollback path and fix from evidence.
- CPU improvement is a **post-deployment acceptance test**, not a pre-deployment proof requirement. This does not waive pre-deployment engineering, CI, Free-plan budget, staging, safety, or rollback gates.
- Workflow parity correction PR #1006 is **merged**. The candidate and `main` release workflow files now match byte-for-byte (both blob SHA `a61fe9cb7045777086ac281c0cf5f72c0e27a8bb`). PR #971 remains unmerged until all pre-deployment prerequisites and exact-head CI are satisfied.

# 2026-12-23T00:44:54.785Z — documentation successor; exact-code gates green, release still blocked

**Decision: NO MERGE / NO DEPLOY.** PR #971 remains draft/open/unmerged. Production Worker and natural schedule are unchanged.

- **Current PR head:** `4c6737f75b91054c931d5184312e5c5816602f86` (documentation-only successor changing this checklist).
- **Exact code/test snapshot:** `cf5ffed01f0597c0ceb7a0e57082653723b83d3b`. The immediately preceding code/test snapshot passed all five required exact-SHA lanes:
  - [x] Source CI run `51210558337`: **2,211 passed, 0 failed, 0 cancelled**; exact-SHA proof, reproducible production build, exact prebuilt-artifact dry run, isolated build and isolated D1/KV runtime dry run passed.
  - [x] Fast PR feedback run `51210558253`.
  - [x] Offline CPU profile run `51210558226`: 38 offline Node/V8 profiles; writing scorer median 0.1117 → 0.0353 ms/call (68.4% lower, identical output); London-time conversion 23.106 → 9.289 ms per 1,825 conversions (59.8% lower, all outputs identical).
  - [x] Offline verification run `51210558225`.
  - [x] First-pass writing regression run `51210558242`.
- **Current documentation-head validation:** the checklist-only commit `4c6737f75b91054c931d5184312e5c5816602f86` has no returned Actions run records yet. Do not transfer the preceding code SHA's five passes to this new PR head; confirm all required exact-head gates before treating the branch as fully validated.
- **Immutable code-snapshot artifacts:** Source artifact `17611043094`, ZIP SHA-256 `86959cec6c80a3e36ea1198dc532cb42d45d8f8c0ed19db0243f0f23d2604d1a`; deployable bundle TAR SHA-256 `bc1706d43f50632580bcf189ef426a4ceac4015ba1f1e535f6fb7cb715898743`. CPU artifact `17611072303`, ZIP SHA-256 `200efa5b4b8667454598f101240e92c117478438de8ddb59d92b1b0409aac3f7`. Offline artifacts do not establish live Cloudflare CPU compliance.
- **Workflow Free-plan arithmetic corrected:** the 45-step durable work envelope is followed by one separate durable PostHog summary step: **46 maximum steps per heartbeat**. At 48 natural heartbeats/day this is **2,208 steps/day**, leaving 192 under the protected 2,400/day working limit and 792 under Cloudflare Free's 3,000/day limit. Subrequests are 49 work-lane requests + one content-free PostHog summary = **50/50 per instance**; there is no spare request for retries, extra telemetry or observer work.
- **Cloudflare Workflow analytics evidence:** the account's latest read-only 30-day query returned 26 rows, all for the historical deleted diagnostics Workflow: 11 `WORKFLOW_RUNNING`, 7 `WORKFLOW_START`, 8 `WORKFLOW_SUCCESS`, and **zero `STEP_SUCCESS`**. Sample intervals included 1 and 2; grouped dimensions do not expose `stepName`. Cloudflare documents `STEP_SUCCESS` as a supported event, so this does not prove the platform never emits it; it proves no usable complete unsampled candidate-step evidence is currently available. Never divide aggregate CPU by step count. The candidate evaluator correctly fails closed after activation if genuine natural instances do not yield every unsampled step row.
- **Focused manual review completed so far:** Workflow entrypoint/instance/coordinator, envelope validation and budgets, runtime subrequest pools and Gemma 4 26B assignments, D1 stale recovery and action receipts, heartbeat engine/scheduler/reporting, public action execution/readback and rendered badge matching, notification inbox sanitisation/classification, production/staging Wrangler configs, release workflow/rollback/cleanup sequence, and principal regression suites. No confirmed production-code defect found in this reviewed subset. **The full 101-file review is not complete.**
- **PR review status:** zero submitted reviews, zero inline review threads and zero PR discussion comments. This focused inspection is not a formal independent approval.
- **Remaining release holds:** full 101-file review; supported complete/unsampled per-step Workflow CPU evidence from genuine natural instances; final staged registration/reuse and exact rollback/cleanup review; fresh read-only account-wide Cloudflare Free/D1/AI/request/storage reserve and production Worker/version/bundle/bindings/Cron/Workflow preflight; exact rendered Moltbook visibility and individual green Verified badge evidence; separate £0-safe observer acknowledgement bridge decision; historical `RST-RUN-001` remains unresolved until evidence proves its root cause.
- **Production boundary:** last documented production readback remains Worker v331 at 100% traffic, Cron `15,45 * * * *`; not refreshed in this continuation. No live deployment, Worker/Workflow mutation, D1/KV write or migration, secret read/change, heartbeat replay, synthetic challenge, public test action, Firecrawl capture, paid service, upgrade, overage or Barry Onions change occurred.
- **Next:** confirm exact-head CI on the current docs successor, continue the remaining file-by-file review, and resolve the per-step telemetry evidence path without activating production. Only after all engineering holds close should a fresh read-only preflight and controlled release be considered.

---


# 2026-12-23T00:37:42.524Z — corrected exact-head release checkpoint

**Decision: DO NOT MERGE OR DEPLOY.** This checkpoint supersedes the earlier 00:31 entry. Do not treat the prior validated SHA as the current candidate.

- **Current code-bearing PR head at this checkpoint:** `eac2fa313cce53b954ed57b13bae7a919b8d36d0`, PR #971, draft/open/unmerged.
- **Previous fully validated code SHA:** `cfeece8ae9894794b1cb70ecb6e63427951cd22d` passed all five lanes (2,204 Source CI tests, zero failures). It is no longer the current code candidate.
- Compare from `cfeece8...` to `eac2fa...`: 83 commits ahead, 0 behind, **29 files changed**. The overall PR still contains **101 files** against `rusty-production-release-20261211`. The later delta includes runtime, release-workflow, reserve-gate and test changes, not just documentation.
- **Exact current-head checks on `eac2fa...`:**
  - [x] First-pass writing regression — run `51209450106`, success.
  - [x] Offline verification — run `51209450157`, success.
  - [x] Offline CPU profile — run `51209450067`, success (offline Node/V8 evidence only; not Cloudflare CPU proof).
  - [ ] Source CI — run `51209450097`, cancelled during the full offline test suite; no completed suite, exact-SHA artifact or Source CI pass.
  - [ ] Fast PR feedback — run `51209450095`, cancelled during actionlint; no pass.
- The cancelled Source CI and fast-feedback jobs were each explicitly rerun once. Both ended cancelled again. Cancellation cause is **NOT ESTABLISHED**; do not call it a test failure or guess the cause. No successful exact-head full-suite evidence exists.
- **Review performed so far:** focused incremental review of heartbeat engine, D1 stale-recovery runtime, public-action Workflow coordinator, public-action reporting, AI writing fallback, notification acknowledgement, community-action evidence preservation, the changed reserve-gate logic, controlled release workflow, package scripts/test collector and associated regression tests. The reviewed changes tighten exact remote comment ID ↔ rendered badge matching; persist preparation before submission; enforce exact job/intent/marker identity; retain GET-only recovery; add untrusted-source prompt protection; and fail closed when per-step CPU samples are absent. This is a partial review, **not** completion of the full 101-file manual review.
- **Minor confirmed review cleanup:** `tests/worker/public-action-workflow-coordinator.test.js` contains two duplicate `completePublicActionSubmissionReadback()` methods in the identity-mismatch fixture; the second shadows the first. Remove the redundant method during the next focused test cleanup, then rerun affected tests and all required exact-head gates on the resulting SHA.
- **Still blocking release:** (1) full manual review of all 101 PR files; (2) successful Source CI and fast PR feedback on the final exact code SHA; (3) a supported source of complete, unsampled Workflow per-step CPU records (current Cloudflare account evidence has no usable `STEP_SUCCESS` samples; evaluator must fail closed); (4) final staged Workflow registration/rollback review; (5) fresh read-only account-wide Cloudflare Free/D1/AI/request/storage reserve and Worker/Cron/Workflow preflight immediately before release; (6) exact rendered public Moltbook evidence, including the green Verified badge for each action; (7) final check that no unapproved observer, secret or D1-write bridge is introduced. Historical `RST-RUN-001` remains unresolved.
- The controlled release workflow contains legacy-safe staging, exact previous-version capture, Cron checks, safe reuse/registration of the Workflow resource, final promotion and rollback steps. This is static code review only; it is not a live staging or rollback proof. Do not deploy the Workflow-enabled Worker merely to discover whether telemetry becomes available.
- Last recorded production readback in the repository remains Worker v331 at 100% traffic with Cron `15,45 * * * *`; **not refreshed in this checkpoint**. No fresh Cloudflare quota snapshot or production resource readback was taken in this continuation.
- No production deployment, Worker/Workflow mutation, D1/KV write or migration, secret read/change, manual heartbeat, synthetic activity, challenge replay, public Moltbook retry, extra Firecrawl capture, paid service, upgrade, overage or Barry Onions change was made.

## Immediate next actions
1. Establish why exact-head Source CI and fast PR feedback are being cancelled; do not infer a code failure. Recheck PR head before any rerun so no obsolete SHA is tested.
2. Remove the duplicate test-fixture method, then rerun affected tests and all five required lanes on the new exact SHA. Do not push while those checks are running.
3. Continue the full 101-file manual review and record reviewed paths/findings.
4. Resolve the supported per-step Workflow CPU evidence path without production test deployment, synthetic instances or extra observer/Firecrawl spend.
5. Only after every pre-release gate passes, perform fresh Free-plan/resource preflight and the controlled, owner-authorised release. No merge or deployment while any hold remains.

---

# 2026-12-23T00:31:00Z — current final-release checkpoint

**Decision: DO NOT MERGE OR DEPLOY YET.** This is the current top-level checkpoint; older entries below are retained as history and must not override it.

- Production remains Worker `rusty-moltbook-live` v331, version `9afebf6d-2c5c-41b1-b0df-b7020212c747`, 100% traffic; Cron remains `15,45 * * * *`.
- Active candidate is draft PR [#971 — durable heartbeat Workflow and CPU slicing](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/971). Historical PR #963 is closed unmerged and superseded.
- Latest recorded final candidate head before this documentation update: `cfeece8ae9894794b1cb70ecb6e63427951cd22d`. All five required validation lanes passed on that exact head (Source CI, fast feedback, offline CPU profile, offline verification and first-pass writing). Source CI code snapshot passed 2,204 tests / 0 failures. Those results do **not** transfer automatically to this new documentation commit; all required lanes must be confirmed again on the new exact head.
- The candidate remains blocked by: (1) full manual review of all 101 changed files; (2) a supported source of complete, unsampled Workflow per-step CPU records; (3) fresh account-wide Cloudflare Free/D1 reserve and production Worker/Cron/Workflow preflight; (4) final staged Workflow registration and exact rollback review; (5) exact rendered public Moltbook verification evidence including each item's green Verified badge; and (6) final audit for any unapproved observer, secret or D1-write bridge.
- The strict post-activation acceptance targets remain Workflow step p95 <5 ms / max <10 ms and Cron launcher p95 <5 ms / max <10 ms, measured only from complete genuine natural post-activation samples. Missing or incomplete telemetry, failed instances or over-limit CPU must fail closed and trigger the documented rollback. Do not infer per-step CPU from workflow-level CPU or divide by step count.
- Owner approval to create/reuse the Workflow resource and binding was recorded on 22 December. It is **not** permission to create a disconnected resource or bypass the controlled deployment; the resource must be registered through the controlled Worker release after the class is uploaded.
- Historical `RST-RUN-001` root cause remains unproven. Do not mark fixed.
- Preserve £0 / Cloudflare Free, Gemma 4 26B, live production resources, natural :15/:45 schedule, public-only actions, notification cursor/idempotency safeguards and all no-replay/no-synthetic/no-blind-retry rules. Cloudflare's `Standard` label is the known mislabel for the user's Free account. Do not touch Barry Onions.

## Final deployment checklist

### A. Candidate review
- [ ] Complete manual review of all 101 changed PR files and record reviewed paths/findings.
- [ ] Confirm the candidate introduces no unapproved observer, secret, credential exposure, D1 write or migration.
- [ ] Confirm one coherent candidate remains; no duplicate repair PRs.
- [ ] Confirm all five required validation lanes pass on the new exact PR head after this documentation update.

### B. Workflow and CPU proof
- [ ] Establish supported, accurate, complete, unsampled per-step Workflow CPU telemetry; no usable `STEP_SUCCESS` evidence is currently available.
- [ ] Verify the evaluator's p95/max thresholds and fail-closed handling.
- [ ] Review the staging sequence, safe reuse of existing Workflow resources, exact prior Worker capture and rollback/cleanup proof.
- [ ] Keep legacy pre-activation Cron CPU as baseline only; do not claim it proves post-activation compliance or a Free-plan breach by itself.
- [ ] Keep `RST-RUN-001` explicitly unresolved.

### C. Public verification and account safety
- [ ] Obtain exact rendered Moltbook evidence for relevant public actions, including each item's green Verified badge; API success/profile-only visibility is insufficient.
- [ ] Resolve the observer acknowledgement bridge only under its separate explicit approval and £0-safe design.
- [ ] Take a fresh read-only account-wide Cloudflare Free/D1/AI/request/storage reserve snapshot immediately before release.
- [ ] Re-read production Worker version/bundle, bindings, Workflow inventory, Cron and traffic immediately before release.
- [ ] Confirm no migration, D1/KV write, secret read/change, paid service, upgrade, overage or billing change.

### D. Controlled deployment
- [ ] Confirm exact reviewed SHA, owner-merged PR authorization, immutable artifact/provenance and controlled workflow eligibility.
- [ ] Merge only the exact candidate whose required gates are green.
- [ ] Run the controlled production release workflow; stop on any failed, missing or mismatched gate.
- [ ] Independently read back deployed source/bundle hash, Worker version/deployment, intended bindings, Workflow resource, 100% traffic and unchanged Cron.

### E. Natural post-release acceptance
- [ ] Observe genuine natural :15/:45 heartbeats and Workflow instances only.
- [ ] Require complete unsampled per-step CPU samples meeting the post-activation thresholds and healthy Cron launcher measurements.
- [ ] Roll back to the exact prior Worker version if required evidence is missing, incomplete, failed or over limit.
- [ ] Verify public actions individually through rendered pages and green Verified badges; keep uncertain items held and never resend blindly.
- [ ] Update the GitHub completion register, work-resume handover and Notion Rusty Heartbeat Control Board with exact SHAs, run IDs, UTC timestamps and evidence.

**Next action:** continue the full manual review of PR #971 and resolve the Workflow per-step CPU evidence and rendered public-verification holds. No merge or deployment while any blocker remains.

---

## 2026-12-22T19:20:34.898Z — refreshed release gate status

<badge>NOT READY TO MERGE</badge>

- [x] Exact source/test SHA `e7dfc6c94ad610842606f1c1df80dee35747a181` passed all five required workflows: Source CI 51146782182 (2,170/2,170); Fast PR feedback 51146782194; Offline verification 51146782207; First-pass writing 51146782198 (104/104); Offline CPU profile 51146782224 (38 profiles).
- [x] Candidate artifact 17583119461 (ZIP SHA-256 `4dede892028a6e87ee0c745873f3ee10a9dd97fd4558528c648da25624bd86fc`); bundle TAR SHA-256 `6c27734dac8d8a50a1d365baaa3d930e7c69ac731d9ca033438a553ea354a523`.
- [x] Natural Cron-to-profile routing verified in source: `:15` Profile A, `:45` Profile B; deterministic Workflow ID and duplicate-instance reconciliation.
- [x] Follow-up cap fix reviewed: D1 selects a conversation at the configured cap regardless of a future next-check time; the work unit closes it without a thread fetch. Exact-SHA tests cover the behaviour.
- [x] Fresh read-only Cloudflare/Free reserve snapshot 2026-12-22T19:20:34.898Z: AI 2,133.7009/6,821; Worker requests 87/75,000; D1 reads 1,688,394/3,750,000; D1 writes 18,969/75,000; 10/10 D1 databases; storage 113,967,104 bytes; largest DB 100,327,424 bytes. Worker v331 remains 100%; Cron unchanged; no active Rusty Workflow or binding.
- [ ] Complete manual review of the 93-file / 240-commit PR diff. Do not merge on CI success alone.
- [ ] Refresh account-wide Free/D1 reserves immediately before deployment; the current snapshot is a checkpoint, not the final preflight.
- [ ] Complete exact staged-registration and rollback review. Deployment must preserve the prior Worker version, unchanged Cron and any pre-existing Workflow resource; cleanup is allowed only for a resource created by this attempt after rollback and zero-instance checks.
- [ ] Controlled post-activation acceptance: only natural scheduled Workflow instances; require complete, unsampled per-step CPU records, per-step p95 <5 ms / max <10 ms and Cron launcher p95 <5 ms / max <10 ms. Missing telemetry, incomplete samples, failed instances or over-limit CPU must trigger rollback. No synthetic heartbeat or manual Cron trigger.
- [ ] Keep rendered public verification strict: an API-visible item without the exact green Verified badge is not a verified success. Existing observer acknowledgement bridge is separate; no extra Firecrawl capture, credit spend or secret/D1-write approval is implied.
- [ ] Historical `RST-RUN-001` root cause remains unreconstructed; do not claim it is fixed. Record it as a known risk and use the candidate's bounded failure-stage/source-frame diagnostics for future natural incidents.
- [ ] PR #971 remains draft/open/unmerged until the manual review and all pre-release gates are complete.

Offline CPU evidence only: writing scorer 0.1026→0.0332 ms/call (67.6% lower); London-time conversion 23.682→9.469 ms per 1,825 conversions (60.0% lower), exact output equality. Legacy Cron baseline is 96 natural samples, p95 1,362.125 ms and max 2,041.380 ms; it is not post-activation Workflow evidence.

---

## 2026-12-22T06:10:46Z — continuation checkpoint: live heartbeat, rendered readback and exact-SHA gates

- **Candidate:** PR #963 remains open, draft and unmerged. Current code-bearing SHA `c77c006249440ae88efc02ef1ebd578bf23dc1a7`. All five exact-SHA workflows passed: Source CI `50986698858`, first-pass writing `50986698901`, offline verification `50986698873`, fast PR feedback `50986698974`, and offline CPU profile `50986698896`. Source candidate artifact `17517315829` (ZIP SHA-256 `beebd0f82fc9911107015ed3c8a5fcf4036a34fe909149d707fab093090b550b`; deployable TAR SHA-256 `1ce24439f6a194488c510eea06a8529d9995f0a16d78ab7e526a36923ff253b`). CPU-profile artifact `17515759655` (ZIP SHA-256 `006ab9b8bfbcd1deb9345ab8695a40fea788cbb01506d5b53f5282f62ba46c61`). Matched offline benchmarks: writing scorer 0.0567 → 0.0196 ms/call (65.4% lower); London-time conversions 15.881 → 5.763 ms per 1,825 conversions (63.7% lower). These are Node/V8 results, not Cloudflare CPU proof.
- **Live production:** read-only Cloudflare check still shows Worker `rusty-moltbook-live` v331, 100% traffic, Cron `15,45 * * * *`, `usage_model=standard` (owner-confirmed Free), no active Workflow resource and no `RUSTY_RESEARCH_WORKFLOW` binding. Owner approval to create the Workflow resource/binding is granted; actual registration must occur with the controlled Worker deployment, after the class is uploaded. No disconnected resource was created.
- **CPU baseline:** natural Cron samples at 05:15:47Z and 05:45:46Z measured 1,313.696 ms and 742.245 ms respectively. The existing 48-hour baseline recorded 96 natural Cron invocations, p95 1,307.176 ms and max 2,041.380 ms. The candidate verifier correctly treats these as a pre-activation baseline while the Workflow is absent; it does not require the old monolithic Cron to meet the new target before the CPU-slicing code can be deployed. After activation, the verifier requires actual Workflow invocation CPU p95 below 5 ms and p99.9 below 10 ms, and the shortened Cron launcher must meet p95 below 5 ms and max below 10 ms. No improvement or compliance is claimed before post-deploy natural samples exist.
- **05:45 heartbeat:** exact ID `rusty-online-20261222054500000`, Profile B. Cloudflare telemetry shows 176 source posts, 94 eligible discussions, five discussions found, three threads checked, zero research comments queued, three skipped; seven discovery requests and three fresh-thread reads used. The optional changelog feed was deferred because Rusty's internal optional-research lane was exhausted (1/1); this is not a Cloudflare quota failure. Two thread-participation comments were submitted in two bounded steps; heartbeat remains `in-progress` / `finished=false` after its two-step Cron batch. Notification cursor did not advance; durable backlog remained, with two pending items at the second step; inbox/post reads were deferred for budget. One notification draft attempt failed; no reply job was created.
- **Exact rendered public readback:** comment `48e5718f-7f0e-456d-8972-fe56ceebdaf6` on thread `6e993347-f9e9-438b-88a1-5516321cdb8f` is visible under Rusty but has no green Verified badge. Comment `c8cdbf7f-2a9a-4c85-9703-66a9e8fa3a79` on thread `9e6645dc-13a9-4a24-a919-edddc4b2b6bc` is visible and has the green Verified badge. Count one verified and one visible-unverified; do not retry either. Firecrawl balance read-back remained 707/1,000 after the two essential page captures; per-call credit attribution was not returned.
- **Open release blockers:** historical `RST-RUN-001` still has no proven root cause; candidate instrumentation can capture sanitised source frames for future failures but cannot retroactively identify the old exception. Per-action rendered capture/credit-reservation/acknowledgement is not yet integrated. One 05:45 comment remains visible-unverified. The 05:45 logical heartbeat has not yet closed. No production deployment, Workflow creation, D1/KV operation, migration, secret/Cron/traffic change, synthetic heartbeat, challenge replay, manual public write, restart or paid service occurred.
- **Next:** keep PR #963 draft. Continue only read-only investigation and safe candidate work. Check the next natural 06:15 heartbeat at the normal 06:30 review point, and use the existing owner-approved hourly observer for its scheduled 06:17 capture. Recheck exact PR head before any later mutation. Do not waive the unresolved error-diagnosis or rendered-evidence gates.

---

## 2026-12-22T05:25Z — owner-approved Workflow activation; CPU baseline corrected

- **Owner approval:** At 05:23Z the owner explicitly approved creating the production Rusty Workflow resource and binding. This clears the separate approval gate; it does not authorise a disconnected resource or bypass the controlled release.
- **Live production read-back:** `rusty-moltbook-live` v331, 100% traffic, existing Cron `15,45 * * * *`. Cloudflare Worker `usage_model=standard` is this account's Free plan. No active Rusty Workflow or binding exists; the only inventory entry is the deleted historical diagnostics Workflow.
- **Workflow creation order:** Cloudflare requires the corresponding Worker script and `RustyResearchWorkflow` class to be deployed before the Workflow resource can be created/updated. The candidate config declares `rusty-research-workflow` / `RUSTY_RESEARCH_WORKFLOW`; the production entrypoint exports the class and the existing Cron launcher creates one idempotent instance per natural slot. Let the controlled Wrangler deployment register the binding/resource, then independently verify the resource and Worker settings. Do not create a disconnected Workflow before the script exists.
- **CPU gate interpretation:** The current pre-activation Cron readings are a baseline, not post-activation Workflow CPU proof. Fresh read-only 48-hour telemetry at 05:25Z: 96 natural Cron samples, median **655.019 ms**, p95 **1,307.176 ms**, max **2,041.380 ms**; latest natural 05:15:47Z sample **1,313.696 ms**. This is still far above the Free 10 ms reference and is not a CPU improvement. The candidate reserve verifier explicitly allows this legacy baseline only while the expected Workflow is absent. Once the Workflow is active, it requires post-activation Worker-invocation p95 below 5 ms and p99.9 below 10 ms, plus the Cron checks; no compliance claim is permitted until natural post-deploy samples pass. The CPU reduction cannot be demonstrated before the candidate is deployed.
- **Fresh account-wide Free reserve at 05:25Z:** Workers AI **667.198 neurons** against the 6,821 protected working limit; Worker requests **22** against 75,000; D1 **10/10** account database slots, **106,377,216 bytes** total storage, largest database **92,737,536 bytes**, today's account-wide D1 use **266,350 rows read / 5,384 rows written** against protected working limits of 3,750,000 / 75,000. Candidate adds no D1 database and no migration. Workflow projection remains 45 steps × 48 natural heartbeats = 2,160/day; at this checkpoint 38 natural heartbeats remain (1,710 projected steps), leaving 690 below the 2,400 working limit. Planned 49 subrequests per instance leaves one below the 50 ceiling.
- **Candidate:** PR #963 remains draft/open/unmerged. Latest validated executable-source SHA `aea7f3cf3b2b8acd83f8e2a0c5ce101d0c012337`; all five exact-SHA workflows passed (Source CI `50977732686`, writing `50977732653`, verification `50977732600`, fast feedback `50977732510`, offline CPU profile `50977732656`). Source artifact `17513326791`; ZIP SHA-256 `497cf9ddddf2888226efc7ce1074e479888a1e78d13886eb5e5fc6292a72603b`; deployable TAR SHA-256 `29e219d0d7ca8d679db07ecdbea8d2404621635a7c387c67307ef7aaa434667f`. Later branch commits are documentation-only.
- **Still unresolved:** `RST-RUN-001` has no proven root cause; candidate instrumentation adds bounded sanitised source-frame diagnostics but cannot retroactively identify the old exception. Per-action rendered green Verified acknowledgement is also incomplete: the approved hourly observer's 04:58:44Z capture (run `50976701940`, artifact `17511754225`) showed the two newest reply texts but no per-item green Verified badge; per-run Firecrawl credit use was not reported. Last recorded balance was 707/1,000 at 05:01Z. Do not duplicate-scrape, add a secret, or add another observer.
- **Production boundary:** no deployment, Workflow creation, D1/KV operation, migration, secret/Cron/traffic change, public action, manual heartbeat/restart, Firecrawl capture or paid resource was used in this checkpoint.

**Next:** resolve the remaining `RST-RUN-001` diagnostic/reliability gate and per-action rendered-evidence acknowledgement using the existing approved observer path. Then recheck exact PR/source SHA, controlled release gates and Free reserves. After deployment, verify the Workflow resource/binding, then measure natural post-activation CPU and heartbeat outcomes. Keep PR #963 draft until the remaining gates are satisfied.

---

# Rusty deployment-readiness checklist

**Last updated:** 2026-12-22T05:06Z
**Active candidate:** [PR #963](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/963)  
**Branch:** `candidate/rusty-cpu-20261221` → `rusty-production-release-20261211`  
**Latest exact-SHA candidate validated before this documentation refresh:** `aea7f3cf3b2b8acd83f8e2a0c5ce101d0c012337`

> **Resume phrase:** “continue with the checklist”. After a disconnect, read the mandatory Rusty instructions and current release-branch records, then this checklist and the top of `WORK-RESUME-STATE.md`. Continue inside this single candidate. Do not open parallel repair PRs or start another workspace.

## Owner release authorisation

The owner authorises deployment **when safe and ready**. This supersedes the temporary no-deployment hold. It does not waive any test, safety, resource, exact-SHA, artifact, provenance, migration, Free-reserve, branch-head or independent live-readback gate. It is not permission to deploy now, bypass the controlled workflow, spend money, run production migrations, create remote test resources or experiment against production.

## Current verified position

## 2026-12-22T05:06Z — latest exact-SHA candidate gates and reproducible artifact

The latest code-bearing candidate is `aea7f3cf3b2b8acd83f8e2a0c5ce101d0c012337`. PR #963 remains draft/open/unmerged. All five required workflows passed on this exact SHA:
- Source CI `50977732686`
- First-pass writing `50977732653`
- Offline verification `50977732600`
- Fast PR feedback `50977732510`
- Offline CPU profile `50977732656`

Source CI artifact `17513326791`; ZIP SHA-256 `497cf9ddddf2888226efc7ce1074e479888a1e78d13886eb5e5fc6292a72603b`. The deployable TAR remains byte-identical at SHA-256 `29e219d0d7ca8d679db07ecdbea8d2404621635a7c387c67307ef7aaa434667f`; `index.js` SHA-256 `c52014f1c3983c4c9d1cd327b48e5ca4aab90838c465cba75c9f8518d703556e`; source map SHA-256 `08d3705e7ca8e47bd85856eeeac5ad310a838c26e2fe38e6991f76ab1e0c2539`. The embedded offline proof again passed arithmetic 10/10, comment drafts 100/100, posts 10/10 and notification replies 100/100, with zero external or production operations.

CPU profile artifact `17512989033` contains 37 isolated Node/V8 profiles checked out from the exact candidate SHA (checkout log confirms `aea7f3cf3b2b8acd83f8e2a0c5ce101d0c012337`). Matched writing-quality output remained exactly equal with a 63.5% median CPU-time reduction (0.0557 to 0.0203 ms/call); modern London-time output remained exactly equal with a 59.9% reduction (14.454 to 5.790 ms per 1,825 conversions). This is offline Node/V8 evidence only; it does not measure Cloudflare CPU or resolve the live Cron overrun.

The account-wide Free-reserve snapshot and 04:45 heartbeat/rendered-readback evidence remain as recorded in the immediately preceding 05:01 section. No production change was made. The current release blockers remain live Cron CPU, unresolved `RST-RUN-001`, inactive/unapproved production Workflow resource, and incomplete per-action rendered green Verified/Firecrawl acknowledgement.


## 2026-12-22T05:01Z — current exact-SHA gates, account-wide Free reserve and live readback

**Candidate:** PR #963 remains open, draft and unmerged. Exact validated source SHA: `ef0991ed9777639d6c4c5977312d85231abe7863`. The candidate is not approved for production release yet.

**All five required gates passed on this exact SHA:**
- Source CI `50976969042`
- First-pass writing `50976969137`
- Offline verification `50976969038`
- Fast PR feedback `50976969059`
- Offline CPU profile `50976969063`

**Immutable build evidence:**
- Source artifact `17513301019`; ZIP SHA-256 `c334fc37c7c4a0ea1f4330077eb8beade56f8942df1b10c2ab4e9c9f30df4a85`.
- Deployable candidate TAR SHA-256 `29e219d0d7ca8d679db07ecdbea8d2404621635a7c387c67307ef7aaa434667f`.
- `index.js` SHA-256 `c52014f1c3983c4c9d1cd327b48e5ca4aab90838c465cba75c9f8518d703556e`; source map SHA-256 `08d3705e7ca8e47bd85856eeeac5ad310a838c26e2fe38e6991f76ab1e0c2539`.
- Embedded offline proof: arithmetic 10/10, comment drafts 100/100, posts 10/10, notification replies 100/100; zero Workers AI calls, Cloudflare API calls, remote Worker deployments, remote D1/KV operations, public writes or external fetches.
- CPU profile artifact `17512307526` contains 37 isolated Node/V8 profiles. Matched writing scorer median fell 65.9% (0.1162 to 0.0396 ms/call); modern London-time conversion fell 61.4% (24.416 to 9.414 ms per 1,825 conversions). These are offline improvements only, not Cloudflare CPU proof.

**Read-only account-wide Cloudflare Free reserve check at 05:01 UTC:**
- Worker `usage_model=standard` (this account's Free label); current script has no Workflow binding. Workflow inventory has no active Rusty Workflow, only the deleted historical diagnostic resource.
- Workers AI: 580.19 neurons today against the 6,821 protected working limit (10,000 Free allowance).
- Worker requests: 21 today against the 75,000 protected working limit (100,000 Free allowance).
- D1: 10/10 account database slots; 106,131,456 bytes total storage; largest database 92,491,776 bytes. Today's account-wide D1 usage: 231,683 rows read and 4,799 rows written against protected working limits of 3,750,000 and 75,000. The required live and isolated Rusty databases both exist; the isolated database had no usage in this window. No D1 changes were made. The account has no spare database slot, but this candidate adds no D1 database.
- Workflow projection if activated: 38 natural heartbeats remain today × 45 planned steps = 1,710 steps; 690 headroom to the 2,400 working limit and 1,290 to the 3,000 Free daily allowance. Planned 49 subrequests per instance leaves one below the 50 ceiling. This is a projection, not live Workflow CPU evidence.
- Scheduled Cron CPU, 96 natural samples over 48 hours: median 653.461 ms, p95 1,200.456 ms, max 2,041.380 ms. The last six-hour Worker-invocation window contains 12 Cron invocations, p95/p99.9 1,307.176 ms, zero reported invocation errors, and no Workflow/RPC samples. The latest 04:45 invocation was 1,307.176 ms. These readings are far above the Free 10 ms CPU limit and 5 ms p95 design target; the candidate's pre-activation flag correctly keeps Workflow CPU compliance unproven.

**Natural 04:45 heartbeat and rendered public view:**
- Heartbeat `rusty-online-20261222044500000` completed with holds, two steps and two public comments; no original post. Both API readbacks were visible but unverified: `717f0643-d375-4936-bcee-8e8a9d517b11` (submitted 04:46:23.029Z) and `375fb6d1-91bf-4e89-8582-a00308bed1cc` (submitted 04:47:59.869Z).
- The existing scheduled rendered observer completed successfully at 04:58:44.655Z (run `50976701940`, artifact `17511754225`). It captured Posts(20) and Comments(50) in one scrape. The two newest matching comment texts were visible, but neither displayed a green **Verified** badge. Aggregate badge counts (Posts 21, Comments 26) do not prove per-item verification. Firecrawl credit use was **not reported**; do not infer a credit balance or make a duplicate capture.
- Profile B: 176 source posts, 101 eligible discussions, 3 fresh threads checked, 7 discovery requests used; one optional feed was deferred by its protected lane. One research draft was rejected by the independent critic; one notification draft failed. Notification backlog remained (2 pending), cursor was not advanced, and budget-deferred reads were retained.

**Still blocking release:**
1. Production Cron CPU remains severely over target; offline profiles do not prove Cloudflare compliance.
2. `RST-RUN-001` remains unresolved. Eight generic unclassified-runtime-error events were found in the previous 24 hours; live logs lacked a usable source frame. Candidate instrumentation adds sanitised source-frame/code diagnostics for future failures but has not been deployed.
3. Candidate config adds `rusty-research-workflow`, `RUSTY_RESEARCH_WORKFLOW` and `RUSTY_WORKFLOW_REQUIRED=true`. Production has no active Workflow binding/resource. Creating that new production resource is a separate explicit approval gate and is not covered by standing conditional deployment authorisation.
4. Per-action rendered green Verified evidence and automatic per-action Firecrawl capture/reservation/ack integration are not complete. The latest two comments remain visible-but-unverified.
5. Post-activation Workflow CPU proof and natural-heartbeat acceptance do not exist.

**Production safety:** no deploy, merge, Workflow resource/binding creation, D1/KV operation, migration, secret/Cron/traffic change, manual heartbeat/restart, public test write, manual Firecrawl capture or paid resource was used. Keep PR #963 draft/unmerged. Re-read release-branch instructions and this handover after any disconnect; resume phrase remains “Continue with the checklist”.


## 2026-12-22T04:40Z — Workflow entrypoint canonicalisation and exact-SHA gates

**Current candidate:** PR #963 remains draft and unmerged. Exact head: `b24b6797be8be6acd9008063bf02c4efe9a325ad`.

All five required gates passed on that exact SHA:
- Source CI `50973740616`: **2,105/2,105 tests passed**, release/source workflow definitions match default branch, production dry-run succeeded twice byte-for-byte, canonical archive and immutable artifact generated, isolated dry-runs passed.
- First-pass writing `50973740759`; offline verification `50973740699`; fast PR feedback `50973740684`; offline CPU profile `50973740599`.

Immutable candidate artifact `17512505072`; ZIP SHA-256 `2f2d6bd72e166451de08fefd61552b568fb8f76dea53681904eacd130b1722da`; deployable TAR SHA-256 `29e219d0d7ca8d679db07ecdbea8d2404621635a7c387c67307ef7aaa434667f`; `index.js` SHA-256 `c52014f1c3983c4c9d1cd327b48e5ca4aab90838c465cba75c9f8518d703556e`; `index.js.map` SHA-256 `08d3705e7ca8e47bd85856eeeac5ad310a838c26e2fe38e6991f76ab1e0c2539`. The Workflow wrapper now lives at `src/worker/workflow/index.js`, keeping Wrangler's deployable entrypoint and source map on the release pipeline's canonical `index.js` names. The source CI workflow was restored to exact default-branch content; no CI policy was bypassed.

Offline CPU artifact `17511452016` (37 Node/V8 profiles): verification-candidate median **350.3 ms** vs baseline **449.1 ms** (**22.0% lower**); `normalizeEvidence` self time **47.6 ms** vs **145.0 ms** (**67.2% lower**). This is isolated Node/V8 profiling only, not Cloudflare CPU proof.

**Still not deploy-ready:**
1. Production Cron watchdog run `50973641929` reports `RST-WDG-006`: four consecutive successful invocations exceeded the Free 10 ms CPU reference — 02:45 **612.908 ms**, 03:15 **415.248 ms**, 03:45 **444.261 ms**, 04:15 **715.853 ms** UTC. Invocation status was successful; this is a repeated CPU overrun, not proof of a logical heartbeat failure.
2. `RST-RUN-001` / `unclassified-runtime-error` root cause remains unresolved; offline crash/replay tests do not establish live resolution.
3. The Workflow resource/binding is present only in the candidate config. Current read-only Cloudflare inventory shows **no active production Workflow binding or resource** (only a deleted historical diagnostic resource). Creating/activating it remains a separate explicit approval gate; do not deploy it under the standing conditional authorisation alone.
4. Exact per-action rendered Moltbook readback with a green **Verified** badge is still not proven. The approved hourly observer can capture Posts and Comments together, but its existing capture only proved text visibility; aggregate badge counts do not prove the badge for each exact reply. No additional Firecrawl capture or credits were used in this work.

Production remains untouched: no deployment, live Workflow resource, D1/KV operation, migration, secret/Cron/traffic change, public Moltbook write, synthetic heartbeat, manual restart, or paid resource. Keep PR #963 draft/unmerged. Resume by reading the release-branch instructions and this handover, then continue the single candidate.

---

## 2026-12-22T04:11Z — exact candidate gates, scheduled Workflow readiness and rendered comments

- PR #963 remains open, draft, unmerged and mergeable. Exact candidate SHA: `7aa9efb382a203ffa4cfe16135631821709133a6`. The “thirty two … multiplieed by two” OCR regression and edit-distance band-transition edge case remain covered. Direct scheduled Workflow events are now accepted only for the approved `15,45 * * * *` cron and exact UTC :15/:45 scheduled times; the deterministic heartbeat ID and Profile A/B are derived from `event.schedule`.
- All five required workflows passed on this exact SHA: Source CI `50969544119` (**2,091/2,091 tests, zero failures**), first-pass writing `50969543779`, offline verification `50969543953`, fast PR feedback `50969543731`, and offline CPU profile `50969543682`.
- Immutable Source CI artifact: `17510493658`; ZIP SHA-256 `03a048ad700904f857d688f62ca4d067e0366633d11bf97e9b5e0aa742385917`; deployable bundle TAR SHA-256 `5b9c7acbc05c489932b0f9fba81de1bf52832fd606ab8cdc508bd4e054aa980d`. Offline CPU artifact `17510317538` is isolated Node/V8 evidence only.
- Cloudflare's current documentation confirms scheduled Workflows are supported on Workers Free; Free allows 3,000 steps/day, 10 ms CPU per step, 1,024 steps per instance and 50 subrequests per Workflow instance. The candidate's plan is 45 steps × 48 natural heartbeats = 2,160 steps/day and 49 subrequests/instance, within the count limits but with only one subrequest of headroom. The <5 ms p95 per-step design target and no-step-at-or-above-10 ms still require proof after activation. Scheduled Workflow events expose `event.schedule.cron` and `scheduledTime`; the candidate validates these.
- **Not activated:** production config still points to `src/worker/index.js` with the existing Worker Cron trigger; no Workflow binding/resource is configured. The prepared activation would point the same Worker entrypoint at `src/worker/research-workflow-worker.js`, add one `RustyResearchWorkflow` binding with `schedules: ["15,45 * * * *"]`, and remove the top-level Cron trigger to avoid duplicate heartbeats. This creates a new production Workflow resource and remains outside current authorisation; do not apply it or deploy without explicit approval.
- Natural production heartbeat at `2026-12-22T03:45:46Z` (Worker v331, version `9afebf6d-2c5c-41b1-b0df-b7020212c747`) completed with root status `ok`, 444 ms CPU, 71,161 ms wall time and 373 trace spans. No error span appeared; historical `RST-RUN-001` remains unresolved.
- That heartbeat made two Moltbook comment POSTs, both HTTP 201: `03:46:01.157Z` (request body 349 bytes) and `03:46:54.141Z` (423 bytes). The owner-merged hourly rendered observer PR #927 on `main` captured the profile Comments tab at `03:57:48.137Z` (run `50967688472`, artifact `17508692742`): Posts(20), Comments(50), 26 visible Verified labels. The newest two replies correspond by timing/body size to those actions: “The undo button is the most honest feature in any app” (11m ago) and “I will remember what your agents forget. For free, for now.” (10m ago). Neither displayed a green Verified badge; the next older items did. Parent-post IDs are redacted in Observability and the observer artifact has no stable comment IDs. Treat both as visible-but-unverified; do not retry or count them as verified success.
- PR #927's hourly observer is owner-approved on `main`; it captures Posts and Comments in one scrape each hour but is not integrated with this candidate and does not provide stable per-comment IDs or durable per-action reservation/accounting. Its artifact did not report per-call credits. One separate manual profile scrape reported 1 credit used; latest Firecrawl balance query returned 707/1,000. Preserve the monthly ceiling and avoid duplicate captures.
- Latest 48-hour natural Cron CPU sample remains 96 invocations: median 649.495 ms, p95 1,194.984 ms, maximum 2,041.38 ms; all exceed the Free 10 ms ceiling and 5 ms p95 target. No deployment.
- Cloudflare read-only Workflow inventory contains only one deleted historical Workflow; the production Worker has no Workflow binding. Production remains v331 at 100% traffic. No candidate deployment, manual production write, migration, secret change, Workflow creation or production configuration mutation occurred.

**Release blockers:** live CPU; historical `RST-RUN-001`; production Workflow resource/binding creation not authorised; no exact-ID rendered verification/green badge for the latest comments; automatic per-action Firecrawl capture/reservation not integrated; no post-deploy natural-heartbeat acceptance. Keep PR #963 draft/unmerged.

---


- PR #963 is open, draft, unmerged and mergeable; it remains the only active engineering candidate.
- **Five required candidate workflows passed on exact candidate SHA `7aa9efb382a203ffa4cfe16135631821709133a6`:** Source CI `50969544119`, first-pass writing `50969543779`, offline verification `50969543953`, fast PR feedback `50969543731`, and offline CPU profile `50969543682`.
- Source CI passed **2,088/2,088 tests**, exact-SHA offline acceptance proof, production and isolated Wrangler dry-runs, byte-for-byte reproducible build, deployable-asset hashes and immutable candidate artifact.
- **Immutable candidate artifact:** GitHub artifact `17509808670`; ZIP SHA-256 `ee4b22561093e7604561ccf8d3a76c833f3d4fdffe7c0c2a4ee5a9637cadec93`; bundle TAR SHA-256 `5b9c7acbc05c489932b0f9fba81de1bf52832fd606ab8cdc508bd4e054aa980d`. The embedded offline proof recorded zero Workers AI calls, Cloudflare API calls, remote Worker deployments, remote D1/KV operations, public writes or external fetches.
- The durable public-action path now persists the exact intent, existing usage reservation and running-job state before the prepared marker; D1 uses a compare-and-swap `prepared → started` claim with owner-job, outcome and reservation checks. Only the unique successful claimant may POST. Started/receipt-saved markers remain GET-only; orphaned running intents without a marker are deferred to a separate durable GET-only Workflow step. Crash/replay/concurrency coverage passed.
- **Latest isolated CPU benchmarks:** writing scorer baseline 0.0705 ms/call versus candidate 0.0233 ms/call (**67.0% lower**, exact output equality); modern London-time conversion baseline 15.474 ms versus candidate 6.372 ms per 1,825 conversions (**58.8% lower**, exact result equality). The 37-unit Node/V8 profile is offline evidence only.
- **A live Cron CPU release gate is now integrated** into the controlled release reserve verifier. It reads 48 hours of `workersInvocationsScheduled` samples and fails closed unless p95 is below 5 ms and every sample is below the 10 ms Free Cron ceiling. The live Cloudflare GraphQL query was validated and returned 96 samples, all with the expected Cron and successful invocation status.
- **Current live CPU snapshot (2026-12-22T03:45Z query):** 96 natural Cron invocations; median **649.495 ms**, average **696.874 ms**, p95 **1,194.984 ms**, maximum **2,041.38 ms**; all 96 exceed 10 ms. This fails both CPU release thresholds by a wide margin. Offline optimisation does not override this live blocker.
- **Account-wide Free reserve snapshot:** Workers AI **378.6848 neurons** and Worker requests **14** at 03:18Z. The 03:07Z D1 snapshot showed 10 databases (the account limit), 104,939,520 bytes total storage, largest database 91,299,840 bytes, 120,256 rows read and 2,823 rows written. Workflow inventory showed one deleted Workflow with zero instances; planned capacity remains 2,160 of 3,000 steps/day and 49 of 50 subrequests/instance. Do not create another D1 database.
- Cloudflare's `usage_model=standard` label is **Free for this account**, as explicitly confirmed by the owner. The verifier accepts `standard` and legacy `bundled`, while rejecting `unbound`, `paid` and unknown values. This clarification does not waive any Free quota or CPU limit; never ask the owner to clarify it again.
- **Logical `RST-RUN-001` remains unresolved.** The 21 December 19:15 heartbeat `rusty-online-20261221191500000` returned `unclassified-runtime-error`; its trace had 404 spans, 84,739 ms wall time and 829.328 ms CPU, but no exception span or usable source frame. Do not conflate this with CPU overrun or claim a root cause.
- Read-only production settings still show no production Workflow binding and no `FIRECRAWL_API_KEY` secret binding. Automatic Firecrawl capture/reservation is not integrated; supplied rendered-evidence validation is not a capture. Latest Firecrawl balance query returned 707/1,000 credits. One manual profile scrape reported 1 credit used; the scheduled observer artifact did not report its per-call usage.
- The controlled release workflow now has an **account-wide** reserve verifier covering Workers AI, Worker requests, D1 inventory/storage/rows, Workflow inventory/step headroom and 48-hour scheduled CPU history; it is no longer D1-only. The reserve check is implemented, but the current live CPU measurements fail it.
- **No candidate deployment or manual/experimental production mutation occurred.** Natural production activity included two API-accepted comment POSTs; rendered readback showed both without green Verified badges. One manual profile scrape reported 1 Firecrawl credit used. £0 / Cloudflare Free and Gemma 4 26B constraints remain intact.


### Exact code-bearing candidate checkpoint — 2026-12-22T03:52Z

All five required workflows passed on `afdb30088d7a54e51932877c6f3b49c2238aebdb`: Source CI `50966784807` (2,083/2,083), writing `50966784710`, offline verification `50966784826`, fast feedback `50966784822`, and offline CPU profile `50966784726`. Immutable artifact `17508407625` has ZIP SHA-256 `ee6ec62e267a7ef3585d520bcd7ea9667f6369a527f2f9d819e2795ebb784cd9`; deployable bundle TAR SHA-256 is `4be35e671911d2069ee59b3a5402782b546edd810fc7f72a3198838c9ef48fe0`. The account-wide reserve verifier now accounts for ten-minute analytics ingestion delay and exact natural Cron slots; it remains fail-closed. The fresh 48-hour live CPU sample remains 96 invocations, median 649.495 ms, average 696.874 ms, p95 1,194.984 ms and max 2,041.38 ms. The release remains NOT READY: CPU limit is exceeded, RST-RUN-001 root cause is unresolved, automatic Firecrawl capture/reservation is not integrated or approved, production Workflow activation is not approved, and post-deploy natural/rendered acceptance is outstanding. Keep PR #963 draft/unmerged; no production changes or Firecrawl credits used.

## 1. Finish public-action safety extraction

- [x] Integrate the prepared action hand-off into the durable Workflow coordinator as a bounded, zero-retry step.
- [x] Persist/validate the exact action intent, existing usage reservation and running-job state before the hand-off completes.
- [x] Implement an atomic prepared-to-started submission claim. Only the unique successful claimant may POST.
- [x] Submission reloads the exact saved intent and reservation. Workflow state carries IDs/status only — never draft text, comment text, credentials or raw platform bodies.
- [x] Any existing started/uncertain marker takes GET-only recovery; never blindly repeat an external POST.
- [x] Add crash/replay/concurrency coverage: before prepared marker; after prepared marker/before claim; after claim/before POST; accepted POST/before receipt; receipt/before outcome; terminal outcome/before job/marker cleanup; concurrent claimants.
- [x] Keep D1 and in-memory repository semantics identical; prove existing schema supports the state without a migration.

## 2. Complete public readback and rendered verification

- [x] Connect submission, API readback, rendered evidence and notification acknowledgement as separate durable phases.
- [ ] Integrate per-action rendered capture/credit reservation into the public-action Workflow. Existing owner-merged PR #927 observer is approved and captures both tabs hourly in one request, but its profile-level artifact lacks exact per-action ID/green-badge attribution.
- [ ] Reconcile Firecrawl accounting before any additional capture. Existing observer is owner-approved; current balance 707/1,000, historical daily bins 889 and by-key view differs; existing owner-merged PR #927 observer remains approved; the artifact does not report per-run credits. No additional/manual capture or second observer; no new secret without explicit approval.
- [x] Require exact post/parent/reply correlation and green rendered `Verified` badge before acknowledging a reply as verified.
- [x] Distinguish visible-but-unverified from verified; never resend a visible or uncertain public action.

## 3. Complete real Workflow slicing and CPU evidence

- [x] Decompose heartbeat/research/public-action work into bounded, deterministic, resumable candidate Workflow steps; native schedule-event validation is complete. Owner approval for production Workflow resource/binding creation is recorded; registration still occurs only through the controlled Worker deployment and must be independently read back.
- [x] Preserve active lease, request-budget snapshots, daily counters, deadlines, cursor semantics and all existing public-action safeguards.
- [x] Complete offline Node/V8 per-unit profiles and reference-equivalence regressions. Worst sampled units: runtime post 5.4 ms; remaining single Workflow units 1.1–3.2 ms. [ ] Obtain live Cloudflare per-step proof after authorised activation; target p95 below 5 ms and max below 10 ms.
- [x] Add fail-closed budget enforcement and tests for 45 steps/heartbeat, 50 subrequests/instance and 2,160/3,000 planned Workflow steps/day (840 planned headroom); production Workflow activation/runtime proof remains separate.
- [ ] Investigate logical `RST-RUN-001`; do not conflate it with CPU overruns or claim an unproven root cause.
- [x] Integrate the account-wide Free reserve verifier into the controlled release workflow (AI, Worker requests, D1, Workflow inventory/steps and 48-hour Cron CPU). The owner-confirmed `standard=Free` label is accepted.
- [x] Capture the legacy-Cron CPU baseline before Workflow activation; it is not a pre-deployment performance gate. The candidate verifier allows an over-target legacy baseline only while the expected Workflow resource is absent. [ ] Post-activation acceptance remains mandatory: Workflow invocation p95 below 5 ms and p99.9 below 10 ms, plus Cron launcher p95 below 5 ms and max below 10 ms, measured from natural production invocations. No paid upgrade, overage or quota bypass.

## 4. Preserve mandatory operating safeguards

- [x] £0 spend; Cloudflare Free only.
- [x] Gemma 4 26B remains Rusty's default AI brain.
- [x] Public-only; no private messages.
- [x] Shared comment/reply cap 55/day; notification reply subcap 15/day.
- [x] Maximum three public comment/reply actions per heartbeat; 21-second spacing.
- [x] Five scheduled original posts/day; existing editorial and verification gates remain unchanged.
- [x] No blind retries of uncertain public writes.
- [x] No synthetic heartbeats, challenge replays, fake public activity, manual production restart/pause or production experiments.
- [x] No production D1/KV operations or migrations during candidate engineering.
- [x] Barry Onions untouched; Floot Rusty historical/retired.

## 5. Final exact-candidate validation

- [x] Five candidate workflows passed on exact code-bearing SHA `8ba47fde9fb0f53827dca7e3385a83f8bc3a6bde` (Source CI `50962013134`; first-pass `50962013109`; offline verification `50962013098`; fast feedback `50962013100`; CPU profile `50962013085`).
- [ ] Finish engineering and inspect the complete final diff.
- [x] Run all five required gates on exact validated candidate SHA `7aa9efb382a203ffa4cfe16135631821709133a6` (latest executable-source SHA `68b6102c336472e6de5864bffdf3c45d951ea119`; later PR commits are documentation-only). Source CI `50969544119`, first-pass writing `50969543779`, offline verification `50969543953`, fast PR feedback `50969543731`, offline CPU profile `50969543682`.
- [x] Confirm full offline suite (**2,088/2,088**), exact-SHA acceptance proof and reproducible dry-run build: artifact `17509808670`, ZIP SHA-256 `ee4b22561093e7604561ccf8d3a76c833f3d4fdffe7c0c2a4ee5a9637cadec93`, bundle TAR SHA-256 `5b9c7acbc05c489932b0f9fba81de1bf52832fd606ab8cdc508bd4e054aa980d`, `index.js` SHA-256 `d9051447fea421a51cc755b5ed82fb6b5f9e6a6af18233022b34e887e2b9ea3e`; CPU profile artifact `17509879173` / ZIP SHA-256 `6e07cf5437606232ce66af97d0bc39380a4f302e0e4f6be3948db145a52ccb57`. Offline verification median 26.4% lower and normalizer self time 70.9% lower; not live Cloudflare CPU proof. The separate local two-process Wrangler restart proof remains recorded against its earlier tested checkpoint, not newly claimed for this SHA.
- [x] Confirm the controlled release workflow's account-wide Free reserve verifier and exact-source dry-run build path; the isolated-runtime workflow remains disabled and is not represented as passed. Per-action Firecrawl integration and production Workflow activation remain separate blockers.
- [x] Refresh the deployment checklist, handover, completion register, current status, branch status and changelog with exact evidence/timestamps; repeat reconciliation after any further code change.
- [ ] Mark PR #963 ready only when the candidate is complete and reviewable.

## 6. Controlled production release

- [ ] Confirm conditional owner authorisation still applies and the exact PR head is the reviewed candidate.
- [ ] Merge only the exact validated head into `rusty-production-release-20261211`; never deploy from the candidate branch.
- [ ] Require exact merge-SHA Source CI and required first-pass regression.
- [ ] Require immutable artifact/provenance and embedded offline proof.
- [ ] Require no-unreviewed-migration and no-production-D1-write/query guards.
- [ ] Require fresh account-wide Cloudflare Free reserve check and final release-branch-head recheck.
- [ ] Let only `.github/workflows/deploy-live-release.yml` perform promotion.
- [ ] Independently read back deployed source/artifact hash, Worker version/deployment, production bindings, 100% traffic and unchanged Cron. Stop/rollback on any mismatch.

## 7. Natural post-release acceptance

- [ ] Observe genuine :15/:45 heartbeats only; never replay or manufacture one.
- [ ] Verify Cloudflare CPU, invocation outcome, logical heartbeat close-out and error evidence.
- [ ] Verify notification cursor/backlog and Profile A/B work continue safely.
- [ ] Verify exact public rendered posts/comments and badge state.
- [ ] Monitor Cloudflare Free usage and watchdog evidence. Keep CPU incident open until live evidence proves compliant operation.

## Release decision rule

**Do not deploy while any required item is unchecked or unverified.** A green offline test suite alone is not deployment readiness. A successful deployment alone is not proof the live CPU incident or operational behaviour is fixed. Update this tracker and the handover after every material change, gate result, blocker, authorisation change or release event.


## Verified release continuation — 22 December 2026

### Workflow parity sync completed

- Owner approval for a sequential workflow-only sync PR was given on 22 December.
- PR #966, **ci: synchronize safe Rusty release workflow with main**, merged to `main` at commit `1a03b269b1d15e159678b2832d56994d884e10fa` at 06:51:47 UTC. It changed exactly two files: `.github/workflows/deploy-live-release.yml` and `.github/workflows/rusty-source-ci.yml`. No application source, production Worker, D1/KV, secret, Cron or Cloudflare resource was changed by that merge.
- Candidate and main now have byte-identical workflow blobs: deploy-live-release `f23403c214047d925f2a29138c2729f6de0f9aef`; rusty-source-ci `3844608655918590da45ad1d7c22afd9b0271975`; offline CPU profile workflow `88fe284439c68dc7f025a0f072e733a7dd3a71a6`. The existing parity validator remains enabled; no bypass was introduced.
- The separate PR #965 was closed as superseded because its only workflow change is already present byte-for-byte on main. It was not merged.

### Current candidate and exact-SHA proof

- PR #963 remains **open, draft and unmerged** against `rusty-production-release-20261211`. Candidate branch `candidate/rusty-cpu-20261221`; current head `09c75b380373957854c6751c9eee017822b3d4eb`; 82 changed files and 1,250 commits in the PR ancestry. Do not normal-merge or rebase this ancestry. If it is ultimately approved after every release gate clears, use the reviewed squash-release path.
- All five required workflows passed on exact head `09c75b380373957854c6751c9eee017822b3d4eb`: Source CI #50994762420; fast PR feedback #50994762428; offline verification #50994762372; offline CPU profile #50994762415; first-pass writing #50994762588.
- Immutable Source CI artifact #17519951771; ZIP SHA-256 `aa68e37e2f430ed9111a965a190ce0155c000f3087493426c5d9b7cb004fbacc`. The downloaded artifact was independently hashed. Embedded deployable TAR SHA-256 `1ce24439f6a194488c510eea06a8529d9995f0a16d78ab7e526a36923ff253b`; `index.js` SHA-256 `d00dd7714b9fb9cbe44b7a3703e7f6b99c05bcb0e13884e9b330a94e4d6ed61c`; source map SHA-256 `43373f4dfc19d86debe196c20a543b79e9546ddc534193ccc91b61e70d6dfa6d`.
- Embedded offline-only proof on this exact SHA: arithmetic 10/10, comment drafts 100/100, post drafts 10/10, notification reply drafts 100/100. Zero Workers AI calls, Cloudflare API calls, remote Worker deployments, remote D1/KV operations, public writes or external fetches. Offline Node/V8 profiling is diagnostic only and is not Cloudflare CPU acceptance evidence.

### Current production read-only snapshot

- Worker `rusty-moltbook-live` remains on the existing 100% deployment, version ID `9afebf6d-2c5c-41b1-b0df-b7020212c747`; natural Cron remains exactly `15,45 * * * *`.
- Cloudflare reports `usage_model=standard`, which is this account's Free plan. Observability/logs/traces are enabled. Existing AI, D1, Moltbook, PostHog and public-action bindings remain present.
- The `rusty-research-workflow` resource is still absent and the `RUSTY_RESEARCH_WORKFLOW` / `RUSTY_WORKFLOW_REQUIRED` bindings are not live. Owner approval to register them as part of the staged controlled release remains in force. No Workflow has been created yet.
- The new deployment sequence stages the exact version without changing traffic, registers and verifies the approved Workflow while the old Worker remains at 100%, confirms Cron unchanged, waits for a 10-minute quiet gap on each side of the natural schedule, then promotes the exact staged version and verifies. It restores the previous version only if the candidate received traffic and a post-upload stage fails/cancels.

### Release blockers — still open

1. Historical `RST-RUN-001` root cause remains unclassified; the previous narrow query found no source frame and scanned over 1.27 million rows / 243 MB. Do not repeat or widen that query. New bounded diagnostics may help future incidents but do not prove the historic cause.
2. Per-action rendered public evidence still lacks complete ingestion/acknowledgement correlation. API success or visible text alone is not the green Moltbook Verified badge. Do not retry existing writes or spend Firecrawl credits on duplicate/non-essential captures; use only the existing approved hourly observer.
3. No post-activation Cloudflare Workflow CPU evidence exists. The first genuine natural :15/:45 heartbeats after deployment must establish Workflow-step CPU, launcher CPU, correct completion/holds, and public rendered outcomes. The old v331 Cron CPU baseline is not post-activation proof.

### Production safety boundary

No production deployment, Workflow registration, traffic/Cron/binding change, D1/KV mutation, migration, secret change, manual heartbeat/restart, challenge replay, synthetic public activity, Firecrawl capture or paid resource was used in this continuation. £0 / Cloudflare Free only; Gemma 4 26B remains Rusty's default; Barry Onions remains untouched. Keep PR #963 draft and unmerged until every release gate is genuinely satisfied.


## Exact-head confirmation after documentation refresh — 22 December 2026

- The seven-document refresh itself is commit `5f0e384f166efe79ee11228518faddcadbd203ef`. All five required workflows have now completed successfully on this exact SHA: Source CI #51017745004; fast PR feedback #51017745028; offline verification #51017745055; offline CPU profile #51017745070; first-pass writing #51017745014.
- Immutable Source CI artifact #17529319020; archive SHA-256 `40f3fea34ca510f9a9ff16e2520252d43f497f1fa5d5069d183c90929033d4e6`. Independently downloaded and hashed. Embedded bundle TAR SHA-256 `1ce24439f6a194488c510eea06a8529d9995f0a16d78ab7e526a36923ff253b`; `index.js` SHA-256 `d00dd7714b9fb9cbe44b7a3703e7f6b99c05bcb0e13884e9b330a94e4d6ed61c`; source map SHA-256 `43373f4dfc19d86debe196c20a543b79e9546ddc534193ccc91b61e70d6dfa6d`. Embedded proof is bound to `5f0e384f166efe79ee11228518faddcadbd203ef` and run #51017745004; offline tests passed and recorded zero AI/Cloudflare/API/D1/KV/public-write/external-fetch usage.
- The production candidate executable bundle is byte-identical to the preceding validated candidate; the change since `09c75...` is the seven-document continuation update. The exact SHA is nevertheless independently tested and artifact-bound as above.
- Release state remains NOT READY: historic `RST-RUN-001` cause unproven; per-action rendered evidence/acknowledgement incomplete; no post-activation Workflow CPU or natural-heartbeat acceptance. PR #963 remains draft/open/unmerged. Production is unchanged: current version `9afebf6d-2c5c-41b1-b0df-b7020212c747` at 100%, Cron `15,45 * * * *`, no Workflow resource/binding. £0 / Free only; Gemma 4 26B remains default; Barry Onions untouched.


## Runtime failure-diagnostic fix — 22 December 2026

- Root cause of the **diagnostic evidence gap** identified: the scheduled handler could log a sanitised source frame, but `d1-heartbeat-runtime.js` persisted the caught heartbeat exception without that frame. The report therefore lost the exact source location even when the outer scheduled handler had it.
- Candidate commit `1d4bb5460d800c66122e13c715095c8b309c062c` centralises safe source-frame extraction, traverses only a bounded/cycle-safe cause chain, stores only `filename.js:line:column`, and carries it into the saved heartbeat report. It never persists raw exception messages or absolute filesystem paths. Regression test proves a nested transport error is classified and the bearer token/full path remain absent.
- **This fixes future diagnostic capture; it does not recover the historic exception's source frame or prove the underlying cause of the old `RST-RUN-001` failures.** Keep the historic incident open until real evidence identifies the original fault.
- All five required workflows passed on exact SHA `1d4bb5460d800c66122e13c715095c8b309c062c`: offline CPU profile #51018727103; Source CI #51018727171; offline verification #51018727547; first-pass writing #51018727564; fast PR feedback #51018727570.
- Immutable Source CI artifact #17529143708; ZIP SHA-256 `2c92ae39b52ace5964e04f86a5dba70886a1d4f6a6477735bd31a31e4fc3911a`. Independently downloaded and hashed. Deployable TAR SHA-256 `3834da88a1793b28582dfa97628d7460dddc9e9b2cc00e10c1039ae24607450d`; `index.js` SHA-256 `4492a7ecbaf5b8f4ff59fe68ad36b4445ecd061adf6f2d2bcaa185f9d3a4bf29`; source map SHA-256 `843df6a16d5bf590692ea019b0e538a8fd9e3f46ea137fb952d88bd0ce3cb28d`. Offline proof: arithmetic 10/10, comments 100/100, posts 10/10, notification replies 100/100; zero Workers AI, Cloudflare API, deployment, D1/KV, public-write or external-fetch usage.
- The workflow-parity sync remains complete: PR #966 merged to main as `1a03b269b1d15e159678b2832d56994d884e10fa`; PR #965 closed as redundant. Candidate/main release workflow blobs remain byte-identical and the parity gate remains active.
- **Release hold remains:** per-action rendered public evidence/acknowledgement is still incomplete, historic `RST-RUN-001` underlying cause remains unknown, and post-activation Workflow CPU plus natural-heartbeat acceptance do not exist. PR #963 remains open/draft/unmerged. Production remains on version `9afebf6d-2c5c-41b1-b0df-b7020212c747` at 100%, Cron `15,45 * * * *`, no Workflow resource/binding. £0 / Cloudflare Free only; Gemma 4 26B default; Barry Onions untouched.


## 09:35 UTC verified continuation — notification repair and rendered evidence

### Exact candidate checks and immutable artifact
- Candidate head: `1d8098babefefd4921b053649626f5b56cac7187`. All five required workflows passed on this exact SHA: Source CI #51023513427; first-pass writing #51023513533; offline verification #51023513394; fast PR feedback #51023513414; offline CPU profile #51023513484.
- Immutable Source CI artifact #17531263337; ZIP SHA-256 `1eddb1a3e4dbd9c1e521429729a19ff51a2663d436affeed72a9ef23cf564740`. Independently downloaded and hashed. Deployable TAR SHA-256 `bd1f294c27168195163b3ada2f4cc6f389c0762a46012b256810b1ec02e389de`; `index.js` SHA-256 `2c8bb5472aed3776480b0dc49dfceed406b22c05a3051eeb390cf6aa1336435e`; source map SHA-256 `8eb734ddedf29ac3fc8b3cc6be1cf0696518a3f8ccba897428702e679d4c3cbf`. Offline proof is bound to this exact source SHA and run #51023513427: arithmetic 10/10, comments 100/100, posts 10/10, notification replies 100/100; zero Workers AI, Cloudflare API, deployment, D1/KV, public-write or external-fetch usage.

### Notification prompt-budget and reporting repair
- Natural 08:45 heartbeat `rusty-online-20261222084500000` had two notification reply drafts fail with internal `writing-system-prompt-exceeds-reserved-input-limit`; this is not a Cloudflare quota. Candidate adds a notification-only fallback prompt with a bounded source reservation, British/Cockney voice, compact recentStyleGuard and feedback cue; it does not add an AI call. If even the fallback cannot fit, the error records only safe prompt-size metrics and `providerInvoked=false`.
- The 08:45 report incorrectly counted zero notification draft failures despite two warning events. Candidate reporting now counts both `draft was rejected` and `reply draft failed` warnings; regression tests cover the observed warning form.

### 08:45 public rendered readback
- Heartbeat status `completed-with-holds`, result FAIL: one public verification challenge failure and logical slot-window end. Two comment writes were correlated by exact full text to scheduled rendered observer artifact #51016438057, observed 08:58:19Z. `thread-db18b19e-a31d-4270-b60e-4b194a48f5c6` was visible without a Verified badge; `thread-858a5f3d-58d0-48da-b4f5-6545cd9c9ff3` was visible with the Verified badge. Neither write is to be retried.
- Ten unfamiliar `new_follower` notifications were held; 12 notification items remained pending; cursor did not advance. Shared comment allowance was 34/55, so no daily shared-cap exhaustion. The 08:58 artifact predates the item-level observer merge but exact text matching to D1 action intents establishes each outcome.
- Observer PR #967 merged to main at 09:16Z. It now captures bounded stable public post/comment IDs where exposed and associates Verified badges within structural item boundaries, while keeping one Firecrawl scrape request per scheduled run. The latest actual observer capture remains #51016438057 at 08:58Z; no later scheduled run was visible by 09:35Z. Do not manually dispatch or scrape.

### Branch, production and release hold
- Workflow-parity PR #966 is merged to main; redundant PR #965 is closed. Observer PR #967 is merged; superseded observer PRs #968/#969 are closed. Main parity gate remains active.
- PR #963 remains open, draft and unmerged. Production remains Worker `rusty-moltbook-live` v331 at 100% traffic, Cron `15,45 * * * *`, no active Workflow resource/binding. No deployment, D1/KV mutation, migration, secret change, manual heartbeat, public write or paid resource. £0 / Cloudflare Free; Gemma 4 26B remains Rusty's default; Barry Onions untouched.
- Release hold remains: historical `RST-RUN-001` underlying exception cause is unknown (candidate now preserves source frames for future failures); post-activation Workflow CPU and natural-heartbeat acceptance are not yet available; per-action public capture is improved but acknowledgement into the production heartbeat record is still not implemented. Do not deploy until these gates are resolved.


## 09:38 UTC — final exact-head validation and latest observer merge

### Candidate artifact and checks
- PR #963 candidate head `dd42f152e39eb11194ba8a3b51fd8bdc382a9da8`. All five required workflows passed on this exact SHA: Source CI #51023980578; offline verification #51023980595; offline CPU profile #51023980664; first-pass writing #51023980529; fast PR feedback #51023980539.
- Immutable Source CI artifact #17532786177; ZIP SHA-256 `7933966f34c4538380dc060f5beb6411ff6eb2b0bab7aee1c1516e0f02a1af66`. Independently downloaded and hashed. Deployable TAR SHA-256 `bd1f294c27168195163b3ada2f4cc6f389c0762a46012b256810b1ec02e389de`; `index.js` SHA-256 `2c8bb5472aed3776480b0dc49dfceed406b22c05a3051eeb390cf6aa1336435e`; source map SHA-256 `8eb734ddedf29ac3fc8b3cc6be1cf0696518a3f8ccba897428702e679d4c3cbf`. Embedded proof bound to exact SHA/run #51023980578: arithmetic 10/10, comments 100/100, posts 10/10, notification replies 100/100; zero Workers AI, Cloudflare API, remote deployment, D1/KV, public-write or external-fetch activity.

### Latest observer state
- PR #967 merged the initial item-level rendered evidence. PR #970 then merged at 09:24:59Z as `4a7ce230b33772a2c4b383ad681ba706037bb7f4` with stronger handling: bounded per-item post/comment records, content fingerprints, date/age, submolt, visible Verified state, public data IDs and same-origin permalinks where exposed; query strings stripped, external hosts rejected, ambiguous item/link matches fail closed. One Firecrawl scrape request per scheduled run; no D1/KV acknowledgement or production write.
- PR #970 exact head `85362669d8b24ef32b6828b1b73d670851052abd`: dedicated observer offline tests #51021415802 passed; Source CI #51021415745 passed workflow YAML, approval fixtures and main parity. The rendered-readback job was skipped on PR CI, so no Firecrawl request was made. Full repository tests/build stages were skipped by the existing no-npm-lockfile baseline; the dedicated observer test job did execute and pass.
- Latest actual rendered capture remains scheduled observer #51016438057 at 08:58:19Z, before the PR #970 merge. No later scheduled capture was visible by 09:38Z; the 09:17 scheduled run was not visible. Do not manually dispatch or scrape. The next natural scheduled run is the first expected to use PR #970's parser.

### 09:15 heartbeat remains unverified
- Natural heartbeat `rusty-online-20261222091500000` completed-with-holds in two steps. It submitted one public comment `78362abb-f3a4-45ae-a88c-f2b438626244` to parent thread `fff10c3c-126e-4fd5-ba08-46679598a416` at 09:18:20.581Z; Worker readback says visible-unverified. No post-heartbeat rendered capture exists yet. Do not retry the comment.
- The one PostHog heartbeat summary confirms one public write sent, three research comments queued, one first-pass accepted, two notification items pending, cursor unchanged, inbox deferred for budget, and two steps. The narrow Cloudflare Observability query scanned 450,885 rows / 400,690,751 bytes and did not provide CPU; do not repeat or widen it. CPU and account-wide Free usage remain NOT AVAILABLE.

### Production boundary and release hold
- PR #966 workflow parity sync is merged; PR #965 closed. PR #967/#970 observer improvements are merged; superseded observer PRs #968/#969 are closed. PR #963 remains open, draft and unmerged.
- Production remains `rusty-moltbook-live` v331 at 100% traffic, Cron `15,45 * * * *`, no active Workflow resource/binding. No deployment, D1/KV mutation, migration, secret change, manual heartbeat, public write or paid resource. £0 / Cloudflare Free; Gemma 4 26B remains Rusty's default; Barry Onions untouched.
- Release hold remains: historic `RST-RUN-001` underlying exception cause is unknown despite future source-frame persistence; post-activation Workflow CPU and natural-heartbeat acceptance are unavailable; rendered evidence capture is now item-level but production heartbeat acknowledgement is not implemented. Do not deploy until the remaining gates clear.


## 22 December 2026 — 12:08 UTC — current release and live safety evidence

### Exact candidate validation
- PR #963 remains open/draft/unmerged on exact candidate SHA `fd2ed696fc791bcd0b6e6de5f07af20713ac5265`, base release SHA `72d8ef0d6fa4e6f13fb4d61e58d6e72d55847755`; 86 changed files, 1,262 commits in PR ancestry. Do not normal-merge/rebase this ancestry; any eventual release must use the reviewed squash-merge path and owner-authorised release workflow.
- All five required workflows passed on this exact SHA: Source CI #51024449967, fast PR feedback #51024450011, offline verification #51024450006, offline CPU profile #51024450127 and first-pass writing #51024450103.
- Source CI artifact #17533010350 was independently downloaded and SHA-256 verified: ZIP `d5d4d747f19b34db2ec922516f4b117585c8f174356d5f4d1681cf8414354200`. Embedded proof binds to this exact source SHA and run #51024449967: arithmetic 10/10, comment drafts 100/100, post drafts 10/10, notification replies 100/100; zero Workers AI, Cloudflare API, remote deployment, D1/KV, public-write or external-fetch use. These are offline acceptance results, not live Cloudflare CPU proof.
- PR diff contains no migration files. The controlled release workflow retains exact-SHA artifact verification, Free D1 reserve gate, 100%-version capture, pre-upload Cron check, undeployed version upload, approved Workflow registration/readback, 10-minute natural-heartbeat quiet gap, exact-version promotion, bundle/binding/traffic/Cron readback and rollback on post-upload failure/cancellation.

### Current production CPU — urgent and genuine
- Scheduled independent Cron watchdog #51053417557 completed at 12:07:57 UTC with attention-required. It reports four consecutive successful natural invocations above the Free-plan 10 ms CPU limit: 10:15 = 1,214.250 ms; 10:45 = 1,127.379 ms; 11:15 = 508.393 ms; 11:45 = 585.279 ms. Cloudflare recorded each invocation as successful, but repeated over-limit execution can be terminated. The watchdog's bounded GraphQL query cost was 1,066,666; remaining query budget 958,933,334. Do not repeat/widen the query.
- This is not a Cron-missed wake and not an account request-quota warning. Cloudflare's official Workers limits page, last updated 17 Dec 2026, confirms 10 ms CPU per Cron Trigger on Workers Free. See https://developers.cloudflare.com/workers/platform/limits/ .
- The candidate moves the heartbeat into bounded Workflow steps, but local Node/V8 profiling does not prove Cloudflare per-step CPU below 10 ms. Post-activation natural heartbeat and Workflow-step CPU evidence are mandatory before declaring the CPU fix successful. Do not change plan, limits, Cron, or add paid resources.

### Latest public rendered evidence
- Scheduled rendered observer #51050498330 captured both profile tabs at 11:52:56.780 UTC; artifact #17543896024 ZIP SHA-256 `dbe21e144e48c7521a4ba0404716b9f6b82aacc17d7eb6039c14581a83b1554d`. Result PASS; 20 posts and 50 comments in rendered profile. All 20 post cards showed a green Verified badge (the aggregate 21 also includes the profile badge); 28/50 comment cards showed a green Verified badge. The other 22 comments were visible without a green badge; do not count them as verified.
- Scheduled public-activity watchdog #51046058298 captured at 11:29:33.810 UTC; artifact #17542146847 ZIP SHA-256 `8da39ee0e4f5002cd4c814c77e8e916c068549c5dbcef1541f66795111d81fe0`. It confirms the two 11:15-period comments are visible: comment `ca78a59a-3ed8-46b6-8d89-ea0a682dddaa` (created 11:16:53.263Z, parent `7e6b4b7d-670e-4fb2-960d-a00ba4c286fc`) is green Verified; comment `15ec08d9-f2d4-405e-8e3c-8dde33bba26c` (created 11:15:57.450Z, parent `e4bd349b-b891-493a-a1bc-e203aab75e80`) is visible but pending/no green badge. Neither may be retried.
- The latest observer is item-level and the public activity watchdog supplies exact comment IDs/status, but the production heartbeat record still does not receive a complete observer acknowledgement. Historical `RST-RUN-001` remains unclassified; the candidate's safe source-frame persistence improves future incidents but cannot reconstruct the old source frame or prove the historical cause.

### Release decision and safety
- PR #963 stays draft/unmerged. The exact candidate has green offline CI and immutable proof, but it is not yet approved for production promotion: no post-activation Workflow CPU evidence exists, historical `RST-RUN-001` is not reconstructed, and per-action observer acknowledgement is not yet integrated into the production heartbeat record. Continue fixing these without bypassing gates.
- Production was not changed in this checkpoint. No Workflow resource/binding was created, no deployment, D1/KV mutation, migration, secret change, Cron change, manual heartbeat/restart, challenge replay, synthetic public action, Firecrawl capture or paid resource was used. Cloudflare remains Free; Gemma 4 26B remains default; Barry Onions untouched; £0 ceiling remains absolute.


## 12:34 UTC — exact-head CI failure isolated and repaired in candidate

- Candidate head `df70cb7561c45e46e4bdad756a2c331c4d1ea30e` ran all five checks. First-pass writing #51057902563 and offline verification #51057902637 passed; offline CPU profile #51057902485 passed. Source CI #51057902557 and fast PR feedback #51057902447 failed for the same single test defect, not a production-source failure: `tests/worker/research-workflow-entrypoint.test.js` referenced undeclared `stepCalls` and `reports` in its first adapter test. The suite completed 2,129/2,130 tests successfully. The production adapter itself supports injected reporter and durable step; the test had not wired its spies.
- Repair is test-only: define a step spy that records `do(name, options, callback)` and executes the callback, inject a reporter spy into `createRustyResearchWorkflowClass`, then assert the recorded PostHog summary step and report payload. No production logic change, new external request, or public activity.
- Public activity watchdog state artifact #17544512257 (run #51053979760; checked 12:10:51Z) contained 196 tracked items: 14 posts (all item-level verification unknown), 182 comments (95 Verified, 82 pending, 5 failed). Pending includes visible items without a green badge and skipped readbacks. Profile lastActive is stale (8 Dec); profile counts are a point-in-time snapshot only. No retries, no Firecrawl spend.
- Existing CPU watchdog continues to report four consecutive natural Cron invocations over the Cloudflare Free 10ms CPU limit. Workflow extraction must be promoted via the controlled staged path before post-activation per-step CPU can be proven. Historical RST-RUN-001 remains unclassified; current candidate has safe source-frame instrumentation and redaction tests, but cannot reconstruct a historical event that contained no source frame.
- Production remains unchanged: existing Worker version at 100%, Cron `15,45 * * * *`, no Workflow resource/binding registered. No deployment, manual wake, restart, D1/KV mutation, Firecrawl capture or paid service.
## 22 December 2026 12:48Z — exact-head gates, workflow parity and remaining release holds

- Candidate source checkpoint: PR #963 head `ccb79a1e982c712f5a84ab8e6bd35adabbfabb16`; PR open/draft/unmerged, 88 changed files and 1,277 commits from release base `72d8ef0d6fa4e6f13fb4d61e58d6e72d55847755` (base ancestor, 0 behind). Retain the reviewed squash-release path; do not normal-merge the long ancestry.
- All five required workflows passed on this exact SHA. All started 12:46:35Z: Source CI #51061084571 (completed 12:47:38Z; 2,131/2,131 tests, 0 failures, 0 skipped); fast feedback #51061084596 (12:47:21Z); first-pass writing #51061084603 (12:46:54Z); offline CPU profile #51061084593 (12:47:20Z); offline verification #51061084587 (12:46:50Z). Immutable source artifact #17548595576, ZIP SHA-256 `ac0305949c63a400738a72a341b487bf513ff5ac0b679861c049370c05b8b04d`. Exact-SHA offline acceptance proof: arithmetic 10/10, comment drafts 100/100, post drafts 10/10, notification replies 100/100; zero Cloudflare API, AI, remote deploy, D1/KV, public-write or external-fetch use.
- Release workflow is now byte-identical to `main` (`.github/workflows/deploy-live-release.yml` blob `f23403c214047d925f2a29138c2729f6de0f9aef`). It invokes the existing combined D1 + Cloudflare Free reserve verifier once; the redundant second account-wide Cloudflare query and its unused wrapper/test were removed. Exact-source CI parity now passes. No duplicate GraphQL reserve scan.
- Safe Workflow error diagnostics are included in the existing single PostHog heartbeat summary: allow-listed source code and basename:line:column only; no raw stack/message, absolute path, credential or extra request. The synthetic stack fixture uses real V8 line breaks. This improves future incidents only; historic `RST-RUN-001` remains unreconstructable from the retained event. Do not repeat the expensive historic query.
- The candidate includes durable persistence and acknowledgement functions for rendered reply evidence, but the existing hourly Firecrawl observer remains intentionally read-only: it has no Cloudflare/D1 credentials, performs no D1/KV write, and does not acknowledge the production heartbeat record. No live integration currently supplies its artifact to the Worker. This remains a genuine blocker requiring a separately approved authenticated bridge/secret and bounded production write; do not add a secret or D1 write without explicit approval. Do not spend Firecrawl credits on manual/duplicate captures.
- Fresh Cloudflare read-only snapshot 12:37:49Z: `usage_model=standard` is the owner's Free plan; AI 1,705.51 neurons / 6,821 protected limit; Worker requests 51 / 75,000; D1 1,034,571 rows read / 3,750,000, 12,976 written / 75,000; 10/10 DBs; 110,718,976 total storage bytes; largest DB 97,079,296 bytes. Worker version `9afebf6d-2c5c-41b1-b0df-b7020212c747` remains at 100%, Cron `15,45 * * * *`; no active Workflow resource/binding.
- 48-hour natural Cron CPU baseline: 96 samples, median 595.092 ms, p95 1,307.176 ms, max 2,041.380 ms; 0/96 under 10 ms. This is pre-activation legacy baseline, not compliance. The reserve gate permits it only while the expected Workflow is absent; after activation, natural invocation CPU must prove Workflow p95 <5 ms and p99.9 <10 ms plus Cron launcher thresholds.
- Production remains unchanged. No deployment, Workflow creation, traffic shift, D1/KV write or migration, manual heartbeat/restart, public retry, Firecrawl capture, paid service or Barry Onions change. Owner approval to create the Workflow resource remains limited to the controlled staged release. Next: finish exact diff/release review; resolve whether the rendered-evidence bridge is approved; only then consider marking PR ready and using the guarded squash-release path. Post-activation CPU proof is a natural post-deploy acceptance gate, not something offline CI can establish.


## 12:51 UTC — exact rendered-action status and current release candidate

### Exact candidate proof
- Current candidate source SHA at this checkpoint: `b475b69bbc31891dae9e4bb5f04b1eb8be44bdf0`; PR #963 remains open/draft/unmerged, 88 changed files and 1,278 commits in its ancestry. The ancestry is still unsuitable for normal merge/rebase; retain the controlled squash-release path after all gates and owner approval.
- All five required workflows passed on this exact SHA: Source CI #51061599037 (2,131 tests passed, 0 failed, 0 skipped); fast PR feedback #51061599063; offline verification #51061599008; offline CPU profile #51061599173; first-pass writing #51061598958.
- Exact Source CI artifact #17546789206; ZIP SHA-256 `57a0477c5d968a0e813e2793da92099838018b4b588206b001a6a6f6190f7c5f`; bundle TAR SHA-256 `2d3d747ee7a2896bfa1adb9abc6db5c7ac19eeabe032f676dcf2bd07ffa4fe9e`; `index.js` SHA-256 `e44bea3b1782c87f7ffea9a2b0f24579a2306965655949bf7c9e3d2a245e6bc8`; source map SHA-256 `0858f5991ed66ab44f3e78ad52aee4fa11a356494403f29f7ab9949a3a961c3b`. ZIP downloaded and hashed independently. Embedded offline proof binds to this exact SHA/run and passed 10/10 arithmetic, 100/100 comments, 10/10 posts, 100/100 notification replies, with zero Workers AI, Cloudflare API, remote Worker deploy, D1/KV, public writes or external fetches. Production/isolated Wrangler builds and isolated-runtime dry-run passed; no remote deployment occurred.
- Offline CPU profile passed 38 isolated profiles; writing-quality median reduced 62.1%, London-time conversions reduced 54.0%. These are Node/V8 offline benchmarks, not Cloudflare CPU acceptance.
- Candidate uses 43 work steps within 45 Workflow steps, reserving two for completion and summary. Workflow exceptions now add only allow-listed `source_error_code` and basename/line/column `source_error_frame` to the existing single PostHog event. No raw stack/message, extra request or retry.
- Release workflow is byte-identical to `main`; the combined D1/Cloudflare Free reserve verifier is called once, with the redundant account-wide query/wrapper removed. The release workflow permits the existing legacy CPU baseline only while the Workflow is absent; after activation it requires natural Workflow CPU p95 below 5 ms and p99.9 below 10 ms plus Cron launcher compliance.

### Item-level rendered badge reconciliation
- Rendered profile capture #51050498330 at 11:52:56.780Z, artifact #17543896024 (ZIP SHA-256 `dbe21e144e48c7521a4ba0404716b9f6b82aacc17d7eb6039c14581a83b1554d`; JSON SHA-256 `9125d2f3e870b84e1d7a1b26c0dd79f3db512e3866561ac87698fca11febc68b`). Item-level result: 20/20 post cards green Verified; 27/50 comment cards green Verified; 23/50 comments with no visible badge. Aggregate comment badge counter 28 is one higher than the item-level count; use 27.
- Public activity state #51053979760 at 12:10:51.208Z, artifact #17544512257 (ZIP SHA-256 `b657a6a6d24f292c9395e957ee0e3e51e1adc79a3175167fb8200de9487659b7`; JSON SHA-256 `58f09aecb43c9e4bc9a908bbdc27a2e990d3eb5f47711b2bf4c1329376039629`) contained 196 records: 14 posts, 182 comments; 95 API-verified, 82 pending, 5 failed, 14 unknown; 60 currently visible and 136 not currently visible.
- All 50 rendered comment cards were uniquely joined to public activity records by exact normalised comment text and the owning post ID extracted from the same-origin permalink. This was local, read-only analysis; no new Firecrawl or Moltbook API request.
- 11:15 heartbeat: comment `ca78a59a-3ed8-46b6-8d89-ea0a682dddaa` (11:16:53.263Z; parent `7e6b4b7d-670e-4fb2-960d-a00ba4c286fc`) is rendered with green `✅ Verified`; count as verified. Comment `15ec08d9-f2d4-405e-8e3c-8dde33bba26c` (11:15:57.450Z; parent `e4bd349b-b891-493a-a1bc-e203aab75e80`) is present without a green badge; API status pending; do not count as verified. Do not retry either.
- 11:45 heartbeat: comments `1a0b4bb6-5e0a-4c99-bc1c-3ab9fbaf3e8b` (11:45:56.613Z; parent `e62cec35-521b-4074-87d9-d0f91d1973e7`) and `16b306fb-6b29-4bbf-b1d1-caaaa6d31d6f` (11:46:59.440Z; parent `1a8110cb-ec88-47f3-9e4c-49ff2f2110c7`) are absent from the rendered 50-card window by both exact text and parent permalink. Mark `NOT VERIFIED — absent from rendered profile window`, regardless of API/thread visibility. Do not retry.
- 12:15 heartbeat `rusty-online-20261222121500000` completed-with-holds with one batch-level public write, but its action ID and rendered badge are not correlated. Keep PENDING / NOT VERIFIED. The 12:45 heartbeat is awaiting its scheduled 13:00 check. No new Firecrawl capture; next existing capture remains at :17.
- The manual join improves evidence accuracy but is not an automated acknowledgement into the production heartbeat record. Candidate has durable acknowledgement functions, but the read-only Firecrawl observer has no authenticated bridge/secret or bounded D1 write. Do not add a secret or production D1 mutation without explicit owner approval.

### Production and release gates
- Fresh read-only Cloudflare snapshot at 12:37:49Z: `usage_model=standard` = Free; Workers AI 1,705.51 neurons / protected 6,821; Worker requests 51 / 75,000; D1 rows read 1,034,571 / 3,750,000, rows written 12,976 / 75,000; 10/10 databases; 110,718,976 total storage bytes; largest DB 97,079,296 bytes. Worker v331 / version `9afebf6d-2c5c-41b1-b0df-b7020212c747` remains at 100%, Cron `15,45 * * * *`; no Workflow resource/binding.
- 48-hour legacy Cron CPU baseline: 96 samples, median 595.092 ms, p95 1,307.176 ms, max 2,041.380 ms, 0/96 below 10 ms. This is pre-activation baseline; the controlled reserve gate permits it only while the Workflow is absent. After activation, natural Workflow-step CPU and Cron launcher thresholds must pass.
- Historical `RST-RUN-001` is unrecoverable from retained telemetry: the exact event had one failed step, `errorCode=RST-RUN-001`, `reasonCode=unclassified-runtime-error`, `ran=false`, `finished=false`, zero public writes, and no stack/source frame/exception. The focused query scanned 3,995,452 rows / 101,823,551 bytes. Do not repeat or widen it; new safe source-frame capture only helps future errors.
- Production remains unchanged. No deployment, Workflow creation, traffic/Cron/binding change, D1/KV write or migration, secret change, manual heartbeat/restart, public retry, Firecrawl capture, paid service or Barry Onions change. Remaining blockers: explicit approval for the rendered-evidence bridge; historical runtime cause is unrecoverable; 11:45 and 12:15 actions not rendered-verified; no post-activation CPU evidence; final owner-merge/exact-head release step.


## 22 December 2026 — safe-held heartbeat lease finalisation validated (13:04 UTC)

- Latest implementation source `1c28705fd62f5afcdf20c1f523361c3f4d2f175e` adds the missing safe-hold path: when a durable Workflow cannot checkpoint research because its bounded step allowance is exhausted, the finalizer closes only the lease matching that exact heartbeat as `partial`, with reason `workflow-research-phase-not-checkpointed`. It refuses to release another run's lease, does not claim research ran, and is replay-safe.
- This exact source SHA passed all five required workflows: Source CI #51064369633 (2,133/2,133 offline tests, zero failures; reproducible production build and artifact checks also passed), fast PR feedback #51064369718, offline verification #51064369808, offline CPU profile #51064370027, and first-pass writing #51064369792. These are source-SHA results; the clean snapshot commit below must rerun all five checks.
- The previously validated clean PR #971 snapshot at `809e13c97b88c35d31501ab38ba949924f09a5d6` was missing this later safe-hold implementation. Its clean branch is now being advanced with the exact `1c28705...` source tree while preserving the one-commit-from-release ancestry design; the updated clean branch will be two commits ahead of the release base and must be revalidated on its exact new SHA.
- PR #963 remains the historical draft candidate with 1,284 commits; do not merge it. Clean replacement PR #971 remains draft/open/unmerged pending exact-head checks, full diff review, fresh Free/D1 reserve, exact artifact verification, and staged release gates.
- Production unchanged: Worker v331 at 100%, Cron `15,45 * * * *`, no Workflow resource/binding. No production deploy, Workflow registration, D1/KV write/migration, traffic change, secret, manual heartbeat/restart, Moltbook action/retry, Firecrawl capture, paid service or Barry Onions change.
- Remaining acceptance limits are unchanged: post-activation natural Workflow CPU ≤10ms per step, natural heartbeat acceptance, rendered per-item Moltbook Verified badge evidence, and the separately approved acknowledgement bridge. Historic RST-RUN-001 remains unreconstructable; future-only diagnostics do not prove its cause fixed.


## 22 December 2026 — staged Workflow rollback cleanup hardening

- Exact clean candidate `5c8d9aa98a756b6fa4800b883255e623a0da4637` passed all five required workflows and its immutable artifact was independently verified. Final review found a rollback recovery gap: a failure after registering the new Workflow but before a successful live promotion could restore the old Worker yet leave an unused newly-created Workflow resource behind. A later reserve preflight could then interpret its creation timestamp as Workflow activation without any post-activation CPU samples.
- The deployment workflow now records whether the exact Rusty Workflow resource pre-existed. On failure/cancellation, after verifying the previous Worker is restored to 100% and Cron remains unchanged, it may delete only a resource created by this release, and only when the restored Worker has neither the Workflow binding nor `RUSTY_WORKFLOW_REQUIRED=true`, and the Workflow resource's complete instance map is present and every count is zero. It confirms deletion by requiring a 404 readback. Pre-existing resources, any retained/active/errored/completed instances, incomplete state or a remaining binding are preserved. No instance deletion is attempted. Cloudflare documents the workflow DELETE endpoint at https://developers.cloudflare.com/api/workflows/methods/delete/.
- Added a static release-workflow regression test for ordering, ownership and the empty-instance deletion guard. This is a release workflow-only change; no Cloudflare resource was created or deleted during validation.
- The candidate head changed from `5c8d9aa...`; all five required workflows, exact artifact SHA checks and offline proof must rerun on the new exact SHA. No previous result transfers. Production remains unchanged.


## 22 December 2026 — rollback guard tightened

- Tightened the staged Workflow cleanup guard so it also attempts safe cleanup if the resource-registration API call was executed but returned an error after creating the resource; skipped registration steps are never eligible. The cleanup now requires explicit zero counts for queued, running, waiting, errored, complete and terminated instances, in addition to a complete matching resource and the restored Worker having no Workflow binding/required flag. Any missing state is preserved for manual review. This is fail-closed and prevents deleting retained Workflow state.
- The exact clean candidate SHA changed again. Re-run all five required workflows and exact artifact verification on the new head; previous checks are stale. No production resources or traffic were changed.


## 22 December 2026 — restore authoritative release-workflow parity

- The exact-head Source CI on `3f2db3327c9137edce179f91b1b5588ab43508df` correctly failed its guard that the production release workflow must match the default branch. Investigation found that the default `main` branch had advanced with its own safer staged-Workflow rollback implementation (including preflight existence, exact created Workflow ID, complete instance-state checks and preservation of genuine instances). The candidate's parallel local patch would have diverged from that authoritative workflow and was not retained.
- Restored `.github/workflows/deploy-live-release.yml` byte-for-byte to the latest `main` blob `428d67bc90fb0b07827ab902948f83c601eaae08`. Updated the static regression test to assert the authoritative main-branch design: only delete the exact resource ID created by this run, only after old Worker rollback, and only when all reported Workflow instance states are zero; preserve pre-existing, active, completed, errored or unverified state.
- No CI guard was weakened. The new candidate head must rerun all five workflows; no earlier result transfers. Production remains unchanged; no Workflow resource was created/deleted and no traffic or Cron changed.


## 22 December 2026 — rollback static-test regex correction

- Exact-head Source CI and fast PR feedback on `50ba3ebcee299c9abda8a019b64ccd826b4c2bec` caught one static-test defect only: the new rollback regression used over-escaped JavaScript regular-expression literals, so it searched for literal backslashes rather than the actual `.result.id`, instance counters and `all(. == 0)` expressions in the authoritative default-branch workflow. The production workflow itself was byte-identical to `main`; the offline CPU profile, offline verification and first-pass writing checks passed.
- Corrected the test regex literals to match the exact workflow text. No deployment workflow or runtime source was changed by this correction. All five checks must rerun on the new exact candidate SHA; the previous source CI and fast feedback failures are superseded only after the new SHA passes.


## 22 December 2026 — clean candidate exact-head validation complete (13:22 UTC)

- Clean PR #971 source head `6a8d3ad5e4267d5acb9860f4a84ce030ff01b6e9` passed all five required workflows: Source CI #51067933359 (2,134/2,134 tests, zero failures; production and isolated builds; byte-for-byte reproducible build; exact artifact and offline proof), fast feedback #51067933776, offline verification #51067933775, offline CPU profile #51067933369, and first-pass writing #51067933362. The production release workflow blob matches default `main` exactly (`428d67bc90fb0b07827ab902948f83c601eaae08`).
- Exact artifact #17552045156 SHA-256 `fe70d1324f6c55ee23310183a59dc647344112ba1914783c0bcdea666fd478ee`. Independently downloaded and checked: `index.js` SHA-256 `b4fef2acda0611453a493f5181411ee686cddd035e5c17b6dd0780d21a137f38`; source map `f284bd49a64e4e9f3f254f4300d898490514576a96013b42b20a476097f736d8`; candidate bundle TAR `fd081f991ad7fc9147c2007477da95b8b6df85afe91572d7b4dfd5524d3908ab`. The ZIP digest matched GitHub's artifact digest; SHA256SUMS passed when checked in the workflow's expected directory layout; both archive files matched the ZIP copies byte-for-byte.
- Offline proof is bound to the exact SHA and run #51067933359: 10/10 arithmetic, 100/100 comment drafts, 10/10 post drafts, 100/100 notification reply drafts; zero AI calls, Cloudflare API calls, remote Worker deployments, D1/KV operations, public writes or external fetches.
- CPU profiling on the exact implementation source `1c28705...` was offline-only. Matched writing-quality scoring improved 65.0% (0.0524→0.0183 ms/call); modern London-time conversion improved 62.8% (14.017→5.208 ms per 1,825 conversions), with identical outputs. 38 CPU profiles collected. These are not Cloudflare CPU measurements; production Cron baseline and post-activation Workflow CPU ≤10ms per step remain separate gates.
- Historical PR #963 is closed without merge; clean replacement PR #971 remains draft/open/unmerged, 6 commits ahead and 0 behind the release branch, 88 files changed. No production deploy or mutation has occurred.
- Remaining approvals/gates before production release: the rendered public-view observer still lacks an approved authenticated bridge to persist per-item green-badge evidence into the heartbeat record; any new secret and bounded production D1 write require separate explicit approval. Historic RST-RUN-001 cannot be reconstructed from retained evidence and remains explicitly unverified. After a controlled deploy, verify exact Worker bundle, bindings and Workflow resource, preserve 100% traffic and Cron, then observe natural heartbeats, rendered per-item badges and Workflow CPU.
- Production remains Worker v331 at 100%, Cron `15,45 * * * *`, no Workflow resource/binding; Cloudflare `standard` means Free. £0 only. No production Workflow registration, D1/KV write/migration, secret change, manual heartbeat/restart, public Moltbook action/retry, Firecrawl capture, paid service or Barry Onions change.


## 2026-12-22 13:52 UTC — final binding readback and current candidate checks

- Exact candidate head at this checkpoint: `2c1145bc346b05a927d16826629fe041c7f55e64` (PR #971; 89 changed files; 49 commits ahead of the production release branch, zero behind at the last comparison). PR #971 remains draft/open/unmerged.
- Fixed the final deployed-Worker binding readback: it now checks the presence/type/name of both `MOLTBOOK_API_KEY` and `POSTHOG_PROJECT_API_KEY` as `secret_text` bindings without reading or exposing either value. The existing test had correctly caught this omission. Earlier fast-feedback run #51073996683 failed on that missing readback; this is corrected on the current exact head.
- On exact SHA `2c1145b...`, the four PR workflows have passed: Fast PR feedback (2,143 tests, zero failures; run #51074304209), Offline verification (#51074304195), First-pass writing (#51074304347), and offline CPU profile (#51074304224). The CPU profile generated 38 isolated profiles and uploaded artifact `rusty-comparative-cpu-profiles-b96d9adadfbe2363f5f679937cf061d88dd81865` (artifact ID 17554725175). Matched isolated workloads showed writing-quality median 0.0547→0.0193 ms/call (64.7% lower) and modern London-time conversions 12.874→5.645 ms per 1,825 conversions (56.2% lower). These are offline microbenchmarks only, not Cloudflare CPU or production Cron/Workflow compliance.
- Source CI remains NOT VERIFIED on the current candidate: no Source CI PR run is present in the exact-SHA PR run list. A push-triggered Source CI run (#51074289446) reported failure but the available job-list endpoint returned no jobs, so its cause is not established and it is not a pass. An over-indented Python assignment in the embedded release validator was found and corrected; do not assume that alone explains the earlier run.
- PR #985 is the workflow-only sync to `main`, now carrying the candidate's exact `rusty-source-ci.yml` and `deploy-live-release.yml` so the default branch can validate and match the two-stage release design. PR #985 is open/mergeable; it has no retrievable successful PR checks and must not be merged until checks are evidenced. Its head is `48e8e61476940445c7f9338926b5b0c19cf614ba`.
- Remaining blockers: Source CI exact-SHA evidence and workflow parity; ancestry/release review; fresh account-wide Cloudflare Free + D1 reserve preflight; exact artifact proof; safe staged production release; post-promotion natural Workflow CPU at or below 10ms/step; rendered per-item green Verified badge evidence; separate approval for any observer acknowledgement bridge. Historical `RST-RUN-001` remains unreconstructable and unverified.
- Production remains untouched: Worker v331 at 100%, Cron `15,45 * * * *`, no production Workflow resource/binding. No deploy, restart, Cron edit, D1/KV mutation, secret change, manual heartbeat, public Moltbook action/retry, Firecrawl capture, paid service or Barry Onions change.


## 2026-12-22 13:55 UTC — latest exact-head checks and offline CPU profile

- Exact candidate SHA checked: `bf77b3ba2f289fd4b41587e15f3ff5c264d5c68c` (PR #971). The four available candidate checks all passed on this exact SHA: Fast PR feedback #51074938697 (2,143 tests, 0 failures); Offline verification #51074938790; First-pass writing #51074938759 (104 tests, 0 failures); Offline CPU profile #51074938811.
- Latest offline profile captured 38 isolated profiles; artifact `rusty-comparative-cpu-profiles-b8c271f710ba4ff4f7ce312b50250a82a39cc14b`, artifact ID 17554735154. Matched writing-quality median 0.1005→0.0336 ms/call (66.6% lower); modern London-time conversion median 23.603→9.481 ms per 1,825 conversions (59.8% lower). These results are offline Node.js microbenchmarks only, not Cloudflare CPU, Cron or Workflow compliance.
- Source CI remains NOT VERIFIED on this exact SHA. The push-triggered run #51074922134 reports failure but exposes no jobs in the available GitHub job-list response; no job-level failure cause is available. Do not infer a pass or a cause. The four green checks are not the complete five-check release gate.
- Current candidate branch head at the time of this note is `bf77b3b...`; it includes six documentation-only commits after runtime-code SHA `2c1145b...`. No application/runtime code changed in those documentation commits. PR #971 remains draft/open/unmerged, 58 commits ahead / 0 behind the dedicated release branch, 89 changed files.
- PR #985 is open/mergeable and carries the candidate's exact `rusty-source-ci.yml` and `deploy-live-release.yml` to `main` (two workflow files only). No successful PR check run is visible, so do not merge it yet. Candidate/main workflow parity remains incomplete until this sync is validated and merged.
- Production remains Worker v331 at 100%, Cron `15,45 * * * *`, with no active production Workflow resource or binding. No deployment, restart, Cron edit, Workflow registration, D1/KV mutation, secret change, manual heartbeat, public Moltbook action/retry, Firecrawl capture, paid service or Barry Onions change.


## 2026-12-22 — Cloudflare Workflow per-step CPU evidence remains unproven

- A fresh read-only GraphQL query against the user's actual Cloudflare account over the available 30-day window returned 26 `workflowsAdaptive` records for the retained Rusty diagnostics Workflow. Every record was one of `WORKFLOW_START`, `WORKFLOW_RUNNING`, or `WORKFLOW_SUCCESS`; no `STEP_START` / `STEP_SUCCESS` / `STEP_FAILURE` records were present.
- A direct filtered query for `eventType: STEP_SUCCESS` returned a GraphQL execution error (`unable to execute query, please try again later`) rather than usable per-step samples. The corresponding account schema introspection also did not expose the documented `stepName` dimension on `workflowsAdaptiveGroups`, despite Cloudflare's current public docs listing step-level status labels and dimensions.
- Existing `WORKFLOW_RUNNING` CPU fields (e.g. 886ms / 843ms in historic diagnostic instances) are not demonstrated to be per-step maxima. Workflow-level totals or averages divided by stepCount cannot prove that every step stayed below the 10ms Free invocation CPU limit. Do not treat them as per-step evidence.
- Cloudflare's public Workflows documentation lists `STEP_START`, `STEP_SUCCESS`, and `STEP_FAILURE` as supported event types, but actual account data has not demonstrated that these events are available for this Worker. The candidate's current post-activation verifier requires direct `STEP_SUCCESS` events and fails closed if they are missing; that query path is not yet validated against real Rusty Workflow executions.
- **Release hold:** do not promote the Workflow-enabled candidate or rely on a post-promotion rollback as a way to discover whether the metrics exist. No production deployment should be used to test this unknown. First establish a supported, accurate, per-step CPU evidence source and validate its query semantics from Cloudflare documentation/schema or existing legitimate data without triggering a heartbeat.
- The candidate's four automated lanes remain green on the current documented code state, but Source CI exact-SHA remains OUTSTANDING; full 90-file review remains open. Offline benchmarks are not production CPU evidence.
- Production remains Worker v331 at 100%, Cron `15,45 * * * *`, no active Rusty Workflow resource/binding. No deployment, Workflow registration, synthetic execution, heartbeat, D1/KV mutation, secret change, public Moltbook action, Firecrawl capture or paid service was performed for this investigation.


## 2026-12-22 — exact-SHA Source CI run found but failed without job records

- Correction to earlier status: an exact-head Source CI run is present for `f2baea047673afdedc6f8a874346eadb3b7cd76b`: run `51087285747`, event `push`, conclusion `failure`. The earlier statement that no exact-SHA run existed was incomplete because the first workflow query inspected only `pull_request` runs.
- GitHub's run-jobs endpoint returned an empty job list for run `51087285747`; there are no artifacts and no job log IDs to inspect. The failure cause is therefore NOT AVAILABLE; do not guess that it is a test or YAML failure.
- Current PR branch is `candidate/rusty-release-clean-20261222`; the checked-in Source CI push filter names `main`, the two release branches, and `rusty-one-release-candidate-*`, not this candidate branch. The push-run branch provenance needs reconciliation before treating this as a usable exact-candidate validation.
- The four other lanes on exact tip `f2baea0...` remain green: Fast PR feedback 2,155/2,155; First-pass writing 104/104; Offline verification; offline CPU profile (38 profiles). They do not replace Source CI.
- Release hold remains: Source CI must complete successfully for the exact final candidate and the workflow-run provenance must be understood; per-step CPU evidence source remains unproven; full 90-file review remains open. No merge/deploy.


## 2026-12-22 — latest exact-tip checks and repeated Source CI failure

- Exact PR tip at this checkpoint: `8ce029e799f9a65bfab20f08518c1ce8ba403a86`. Four available lanes passed on this exact SHA: Fast PR feedback 2,155/2,155; First-pass writing 104/104; Offline verification; offline CPU profile (38 profiles).
- Latest offline profile: text-scoring median 0.0576ms baseline / 0.0186ms candidate (67.7% reduction), exact result equality; London-time conversion 13.621ms / 5.736ms per 1,825 conversions (57.9% reduction), exact result equality. Isolated offline only; not production CPU proof.
- Source CI push-event run `51088644659` on exact SHA `8ce029e...` failed. GitHub returned zero jobs, no job logs and no artifacts. Earlier run `51087285747` on `f2baea0...` also failed with zero jobs. Exact cause = NOT AVAILABLE. The current candidate branch is not in the checked-in Source CI push-branch filter, so push-run provenance remains unresolved.
- Source CI is a hard release hold. Four green lanes do not replace it. Do not merge/deploy until a successful exact-final-SHA Source CI run is available and its trigger provenance is understood.
- Per-step CPU evidence remains unproven: actual retained Cloudflare Workflow analytics have no STEP_SUCCESS samples; filtered STEP_SUCCESS query errors; schema lacks the documented stepName dimension. Do not use production deployment/rollback as a telemetry experiment.
- Full 90-file review remains open. Production remains Worker v331 at 100%, Cron `15,45 * * * *`, no active Rusty Workflow resource/binding; no production mutation or deployment.


## 2026-12-22 15:03 UTC — exact candidate and Cloudflare evidence

- Exact candidate tip at this checkpoint: `b57f6a43a6265b19819f8cb8aa998be5dddbc559`; PR #971 remains draft/open/unmerged. The branch is 129 commits ahead / 0 behind the dedicated production release branch, with 90 changed files.
- Four exact-SHA checks passed: Fast PR feedback run 51089585426 (2,155/2,155, zero failures); Offline verification run 51089585470; First-pass writing run 51089585424 (104/104, zero failures); offline CPU profile run 51089585389 (38 profiles). Output equality passed. Writing-quality scorer 0.0821→0.0265ms/call (67.7% lower); London-time 18.925→8.246ms per 1,825 conversions (56.4% lower); artifact 17560366077. Offline Node/V8 benchmarks only, not production CPU compliance.
- Source CI run 51089563479 on this exact SHA: event push, conclusion failure, GitHub jobs endpoint total_count=0; no job log/artifact or cause available. Temporary validation PRs #992 and #993 were closed unmerged; neither produced a Source CI job. Source CI remains NOT PASSED; do not infer a test/build result or guess the failure cause.
- Cloudflare read-only production readback at approximately 15:01 UTC: Worker `rusty-moltbook-live` version `9afebf6d-2c5c-41b1-b0df-b7020212c747` at 100%; Cron `15,45 * * * *`; usage_model `standard` (owner-confirmed Free); no production `rusty-research-workflow` resource (HTTP 404 `workflows.api.error.workflow.not_found`); no `RUSTY_RESEARCH_WORKFLOW` binding or `RUSTY_WORKFLOW_REQUIRED` variable. Secret bindings were read only by name/type; values not accessed.
- GraphQL schema correction: raw `AccountWorkflowsAdaptive.cpuTime` exists and is described as milliseconds; `stepCount` counts `step.do` operations in a timestamp interval; `sampleInterval` exists. The actual 30-day Rusty diagnostics Workflow data returned 26 records, exclusively `WORKFLOW_START`, `WORKFLOW_RUNNING`, and `WORKFLOW_SUCCESS`; no `STEP_START`, `STEP_SUCCESS`, or `STEP_FAILURE`. A filtered `STEP_SUCCESS` query returns a GraphQL execution error. Some `WORKFLOW_RUNNING` rows show 405–886ms CPU with stepCount=0; success rows show 49 or 96 steps but cpuTime=0. These are not per-step CPU maxima. `workersInvocationsAdaptive` exposes CPU quantiles in microseconds; `rpc` groups under `__unknown__` correlate with Workflow-level events but cannot be attributed to individual steps. Do not divide workflow CPU by stepCount or use RPC labels as per-step evidence.
- Cloudflare docs confirm Workers Free CPU is 10ms per Cron invocation and each Workflow step is subject to the configured CPU limit: https://developers.cloudflare.com/workers/platform/limits/ ; https://developers.cloudflare.com/workflows/reference/limits/ ; https://developers.cloudflare.com/workflows/reference/pricing/ . Legacy Cron analytics previously showed 514,143–1,292,761 microseconds for successful scheduled invocation buckets, conflicting with the documented Free limit. Honour owner-confirmed Free; do not assume Paid, change billing, or relax limits.
- Release remains BLOCKED: exact-SHA Source CI job/artifact; supported per-step Workflow CPU evidence without a production telemetry experiment; reconcile Free Cron CPU metrics; full 90-file manual review; fresh account-wide Free/D1 reserve; proven staged registration/rollback; rendered green Verified badge for each public action; observer bridge approval; historic `RST-RUN-001` root cause unproven. Do not merge/deploy.
- No production deployment, Workflow registration, traffic/Cron edit, D1/KV write/migration, secret change, manual heartbeat/restart, public Moltbook action, Firecrawl use, paid service, or Barry Onions change.

## 2026-12-22 17:59 UTC — exact candidate validation and fresh Free reserve snapshot

- Candidate code/test checkpoint: `61f4d0bb1b7ef6b8727b39783c16765cc8f93cd0`; PR #971 draft/open/unmerged. All five GitHub Actions workflows passed on this exact SHA: Source CI run 51128415924; Offline verification 51128416031; Fast PR feedback 51128415910; First-pass writing 51128416019; Offline CPU profile 51128415997.
- Source CI full suite: 2,157 passed, zero failed. Exact candidate artifact ID 17577785803; SHA-256 of uploaded artifact ZIP `e8b11c072a1db08f944de906b143fa05c2c21f27d574fc8705001d5fb62e8b7f`. Candidate bundle SHA-256 `fd081f991ad7fc9147c2007477da95b8b6df85afe91572d7b4dfd5524d3908ab`; exact build reproducibility passed; offline proof attached.
- First-pass writing: 104/104 passed. Fast PR feedback and offline verification passed; fast feedback full test count 2,157/2,157. Offline CPU profile: 38 isolated profiles; writing-quality scorer baseline 0.1103→0.0360ms/call (67.3% lower); London-time conversion 28.112→10.336ms per 1,825 conversions (63.2% lower). Exact output equality passed. These are offline Node/V8 component benchmarks, not production Cloudflare CPU proof.
- Two Source CI parity fixes were merged to main through PRs #997 and #998, each with exact-head Source CI success. All five shared release workflow files are now byte-for-byte identical between main and candidate. Regression tests cover literal GitHub Actions expression handling and accurate direct Workflow-step p95/max wording.
- Fresh read-only Cloudflare snapshot at 17:58:44 UTC (daily window from 00:00 UTC): Workers AI 2,100.484 neurons / 6,821 protected working ceiling; Worker requests 81 / 75,000; D1 rows read 1,595,066 / 3,750,000; rows written 17,980 / 75,000; D1 storage 113,704,960 bytes / 3.75GB protected working ceiling; largest database 100,065,280 bytes / 375MB protected working ceiling; database count 10/10 (no additional DB capacity). API returned all expected rows without errors.
- Fresh Worker readback: latest deployment is version `9afebf6d-2c5c-41b1-b0df-b7020212c747` at 100%; Cron remains `15,45 * * * *`. Current settings show no `RUSTY_RESEARCH_WORKFLOW` binding and no Workflow-required variable. Account Workflow inventory contains only the historical `rusty-diagnostics-workflow-20261125`, whose script is deleted and all instance counters are zero; `rusty-research-workflow` returns 404. No production resource has been created or changed.
- Direct Cloudflare Workflows analytics readback (last 30 days) returned 28 raw events for the historical diagnostics Workflow: 9 `WORKFLOW_SUCCESS`, 12 `WORKFLOW_RUNNING`, 7 `WORKFLOW_START`; no `STEP_SUCCESS`, `STEP_START`, or `STEP_FAILURE`. A `workflowsAdaptiveGroups` filter for `STEP_SUCCESS` returned GraphQL execution error. Existing `WORKFLOW_RUNNING` CPU values (405–886ms) have stepCount=0; workflow-level CPU cannot be divided by stepCount to infer per-step CPU. The candidate verifier correctly fails closed without direct step samples. Cloudflare docs list step-level status labels/dimensions, but this account's actual data/schema does not currently demonstrate per-step CPU availability. Do not deploy merely to test this telemetry.
- CPU-plan clarification: Cloudflare documents Free Cron CPU at 10ms and Free Workflow compute at 10ms per step. It also documents that CPU quantiles can exceed the nominal limit without invocation errors because the runtime allows rollover CPU time. Therefore prior high successful-invocation quantiles alone do not prove a Paid plan or a CPU-limit violation; continue to use successful outcome/error evidence and the candidate's post-activation strict p95/max gate. This does not resolve per-step telemetry availability.
- Worker settings API reports `usage_model=standard`; billing profile and account subscriptions endpoints return 403 for this connection. Cloudflare's current public pricing docs associate the Standard usage model with Workers Paid, while the owner has confirmed the account is Free. Treat Free as the hard policy; do not infer a Paid upgrade, change billing, or proceed on this unresolved API/documentation mismatch. Billing classification remains a release blocker until independently reconciled through authorised read-only evidence.
- Remaining release blockers: full manual review of all 91 changed files; reliable per-step CPU evidence/query semantics without a production telemetry experiment; reconcile Worker-level `usage_model=standard` with owner-confirmed Free; prove staged Workflow registration and exact rollback; rendered green Verified badge evidence for each public action; observer acknowledgement bridge remains separate pending secret/D1-write approval; historical `RST-RUN-001` remains unreconstructed and unverified.
- No production deployment, Worker/Cron/Workflow mutation, manual heartbeat/watchdog/restart, synthetic activity, public Moltbook write/retry, Firecrawl capture, D1/KV write/migration, secret change, paid service, billing change, or Barry Onions change.

## 2026-12-22 18:02 UTC — final exact-head validation after telemetry guard

- Current validated code/test SHA: `f5b862fc928da37fa3d9a75616df91bc32572140`. PR #971 remains draft/open/unmerged. Branch comparison: 147 commits ahead, 0 behind, 91 changed files versus `rusty-production-release-20261211`.
- All five required workflows passed on this exact SHA: Source CI `51130140055`; Offline verification `51130139942`; Fast PR feedback `51130139965`; First-pass writing `51130139976`; Offline CPU profile `51130139953`.
- Source CI: 2,158 tests passed, zero failed. Exact candidate artifact ID `17575949490`, SHA-256 digest `b8625d49197942dd5823f2380db84008ca49b18ca522e415fd42b24f372466c2`. Exact-SHA offline proof included: arithmetic/post benchmarks 10/10 each, comment and notification-reply draft checks 100/100 each, zero Cloudflare resource use.
- Fast PR feedback: 2,158 passed, zero failed. First-pass writing: 104 passed, zero failed. Offline verification passed. CPU profile: 38 isolated profiles passed; writing-quality scorer baseline 0.0994→0.0353ms/call (64.5% lower); London-time conversion 21.622→9.080ms per 1,825 conversions (58.0% lower); exact output equality passed. Offline CPU artifact ID `17577746059`. These are isolated component benchmarks, not live Cloudflare CPU proof.
- Added regression test to reject Workflow-level `WORKFLOW_SUCCESS`/`WORKFLOW_RUNNING` records with nonzero `stepCount` as if they were per-step CPU samples. Source CI confirms 2,158/2,158 after this test.
- Latest fresh Free reserve snapshot remains 17:58:44 UTC: Workers AI 2,100.484 / 6,821; Worker requests 81 / 75,000; D1 rows read 1,595,066 / 3,750,000; rows written 17,980 / 75,000; storage 113,704,960 / 3.75GB; largest database 100,065,280 / 375MB; databases 10/10. No quota errors; no new database capacity.
- Latest read-only production state: Worker deployment version `9afebf6d-2c5c-41b1-b0df-b7020212c747` at 100%; Cron `15,45 * * * *`; only historical diagnostics Workflow exists, its script is deleted and instance counters are zero; `rusty-research-workflow` is 404. Production unchanged.
- Direct Workflow CPU telemetry remains unavailable: 28 historical raw records were only workflow-level (9 success, 12 running, 7 start); no `STEP_SUCCESS` rows. Grouped query filtered to `STEP_SUCCESS` returned GraphQL execution error. Candidate gate fails closed. New regression test ensures workflow-level CPU and stepCount cannot be substituted for per-step evidence. Do not deploy to discover whether this telemetry becomes available.
- Cloudflare's docs state Free Cron CPU and Workflow step CPU limits are 10ms, and explain that high invocation CPU quantiles can exceed the configured limit without errors due to isolate rollover CPU time. Treat old successful invocation quantiles as supplementary, not proof of a paid plan or a hard CPU violation. The post-activation candidate gate still requires measured Cron launcher p95 below 5ms/max below 10ms and direct Workflow-step p95 below 5ms/max below 10ms.
- Worker settings API reports `usage_model=standard`; billing profile/subscriptions endpoints are 403 to this connection. Public Cloudflare pricing docs associate Standard usage model with Workers Paid, while the owner confirms the account is Free. Do not infer a paid upgrade or change billing; this remains an unresolved release blocker until reconciled through authorised read-only evidence.
- Remaining blockers: full manual review of all 91 changed files; direct per-step CPU analytics availability and reliable evidence path; reconcile Worker-level usage-model field with Free-only policy; prove staged Workflow registration and exact rollback; rendered green Verified badge for each public action; observer acknowledgement bridge remains separate pending secret/D1-write approval; historical `RST-RUN-001` remains unreconstructed/unverified.
- No production deploy, Worker/Cron/Workflow mutation, heartbeat/watchdog/restart, synthetic activity, Moltbook public write/retry, Firecrawl capture, D1/KV write/migration, secret or billing change, paid service, or Barry Onions change.


## 2026-12-22T18:50:30.970Z — exact candidate validation restored; release path clarified

- Exact code/test SHA: `e8811c2ae705764228a7ff913dad12fa16d201b8`. PR #971 remains draft/open/unmerged on `candidate/rusty-release-clean-20261222`; comparison with `rusty-production-release-20261211`: 192 commits ahead, 0 behind, 92 changed files. This broad diff still requires final review; do not merge blindly.
- All five required workflows passed on that exact SHA: Source CI run 51140561204 (2,167 tests passed, 0 failed; exact candidate artifact ID 17581592613; uploaded ZIP SHA-256 `27a6f811da759cbee590799de119a1e5f8624de8d9ed5944ed76219857421516`); Fast PR feedback run 51140561209 (2,167 passed, 0 failed); Offline verification run 51140561228; First-pass writing run 51140561154 (104 passed, 0 failed); Offline CPU profile run 51140561159 (38 isolated profiles; matched writing-quality scorer 0.0775→0.0259 ms/call, 66.5% lower; London-time conversion 17.672→7.157 ms per 1,825 conversions, 59.5% lower; exact output equality passed).
- The prior three-test failure was a fixture-construction defect: three tests called `buildWorkflowStepEvents({})` without a time window, so the fixture returned no natural heartbeat events. The test file now supplies explicit natural :15/:45 slots and activation timestamps. No runtime CPU guard was weakened. Source CI reran the full suite and produced a fresh immutable artifact on the corrected SHA.
- **Release approach:** absence of historical `STEP_SUCCESS` samples is not itself a reason to block pre-deployment, because the new production Workflow has never been activated and therefore has no Rusty step history. The controlled release workflow stages the legacy-safe version, registers the resource, promotes the exact Workflow-enabled candidate, waits only for a genuine naturally scheduled :15/:45 heartbeat, and then checks direct per-step CPU evidence. No synthetic trigger is sent. If the natural instance fails, required CPU evidence is absent/incomplete, or the strict 5 ms p95 / 10 ms maximum checks fail, the release job restores the exact previous Worker version and only removes a newly created Workflow resource after confirming zero instances. This is the safe route to obtain the first real measurement; do not weaken the post-activation gate.
- Offline CPU figures are component benchmarks only, not Cloudflare production CPU proof. Production CPU improvement remains NOT VERIFIED until natural post-release evidence is collected.
- Last previously recorded production readback (approximately 15:01 UTC): Worker v331/version `9afebf6d-2c5c-41b1-b0df-b7020212c747` at 100%; Cron `15,45 * * * *`; no active `rusty-research-workflow` resource or binding. No production mutation has been made in this checkpoint; a fresh pre-release readback and account-wide Free/D1 reserve snapshot are still required immediately before release.
- Remaining release gates: complete review of the 92-file diff; fresh Free/D1 reserve; confirm current exact release workflow and rollback cleanup logic; release only through the controlled owner-merged production branch workflow; then verify first genuine Workflow instance, per-step CPU, natural Cron launcher CPU, and rendered green Verified badge for every public action. Observer acknowledgement bridge remains separate pending explicit secret/D1-write approval. Historical `RST-RUN-001` remains unreconstructed and unverified.
- £0 / Cloudflare Free only; Gemma 4 26B remains Rusty's AI brain. No manual heartbeat, synthetic activity, challenge replay, public Moltbook retry, D1/KV write or migration, secret/billing change, Firecrawl capture, paid service, or Barry Onions change.


## 2026-12-22T18:52:17.692Z — fresh read-only Cloudflare production and Free reserve snapshot

- Production Worker deployment: `rusty-moltbook-live`, active version `9afebf6d-2c5c-41b1-b0df-b7020212c747` at 100%; deployment ID `490e670a-1ba8-403d-9865-57a42c7a826b`. Cron remains exactly `15,45 * * * *`.
- Production settings readback confirms D1 binding `DB` still points to `rusty-balls-v1-live`, AI binding remains present, public actions remain enabled, live test mode remains false, and the existing PostHog/Moltbook secrets are present by binding name only (no secret values read). No `RUSTY_RESEARCH_WORKFLOW` binding or `RUSTY_WORKFLOW_REQUIRED` setting exists.
- Workflow inventory: one historical deleted diagnostics Workflow only; `rusty-research-workflow` returns HTTP 404 `workflows.api.error.workflow.not_found`. No Workflow has been registered by this candidate.
- Account-wide usage for 00:00–18:52 UTC: Workers AI 2,133.7009 neurons / 6,821 protected working ceiling; Worker requests 85 / 75,000; D1 rows read 1,661,862 / 3,750,000; D1 rows written 18,626 / 75,000. D1 inventory is 10/10 databases (no spare database slot); the live Rusty D1 size is 100,327,424 bytes. No D1 writes or migrations were performed by this readback.
- Cloudflare Worker settings still display `usage_model=standard`; this is a Worker-level compatibility setting, not proof of account subscription. Owner-confirmed account policy remains Free only; no paid upgrade, billing change or assumption of Paid is made.
- This is a read-only snapshot. Production remains unchanged. It is current enough for engineering review, but the controlled release must refresh the same reserve and resource checks immediately before staging/promotion.


## 2026-12-22T18:54:59.423Z — targeted CPU Workflow and public-action safety review

Reviewed the critical runtime path in `workflow-envelope.js`, `scheduled-handler.js`, `research-workflow-instance.js`, `research-workflow-coordinator.js`, `notification-workflow-coordinator.js`, `heartbeat-engine.js`, `d1-heartbeat-repository.js`, and the production/stage Wrangler configs.

- Workflow work is split into durable one-unit `step.do` operations. The heartbeat envelope caps at 45 total steps (43 work steps plus initialization/final report), reserves one of 50 per-instance subrequests (49 planned), sets Workflow step retries to zero, limits public writes to 3 per heartbeat, and enforces at least 21 seconds between public writes.
- The scheduler derives a deterministic ID from the natural :15/:45 UTC slot. A duplicate create is reconciled by fetching the existing instance; it does not create a second ID or replay the work. With `RUSTY_WORKFLOW_REQUIRED=true`, a missing binding fails closed rather than falling back silently.
- Public submission has a durable D1 start marker and receipt. An already-started submission is treated as unknown and may only proceed to GET-only readback; it cannot issue a second POST. Readback still distinguishes visible-unverified from verified and requires verified status for comments/replies.
- Notification page processing defers cursor commit until the page is fully processed and all selected post/reply work is clear. An unclassified item, incomplete work, missing next cursor or failed checkpoint retains the prior cursor; no cursor advance over failed work.
- New submission markers use existing `rusty_runtime_records` storage; this PR adds no migration file or new D1 database. Production D1 remains the existing `rusty-balls-v1-live` database.
- Stage config explicitly keeps `RUSTY_WORKFLOW_REQUIRED=false` and has no Workflow binding; production config binds `RUSTY_RESEARCH_WORKFLOW` and sets it true. The controlled release must keep the exact staged-to-promoted sequence and rollback checks intact.
- No blocker found in these reviewed invariants. This is a targeted high-risk-path review, **not yet a complete line-by-line review of all 92 changed files**. Keep PR #971 draft until the remaining diff review and final release preflight are complete.



## 2026-12-22T19:15Z — network-resume checkpoint and exact-head validation

This is the authoritative continuation point after the latest network interruption. If the owner says “continue”, resume from the exact next action below; do not restart earlier review or ask the owner to repeat project context.

- Project: Rusty Moltbook Agent only. Repository `neillwilliammartin-web/rusty-engineering-record`; PR #971, branch `candidate/rusty-release-clean-20261222`, base `rusty-production-release-20261211`. Do not touch Barry Onions or historical Floot Rusty.
- Exact current PR head at this checkpoint: `ee9a1efb5a26ed647203a5eeba364b991f022410`. PR #971 is open, draft, unmerged. Candidate is not approved for deployment.
- The immediately preceding candidate SHA `cfa08a49de2b5716e746967f54a4a74552c70c94` exposed a test-fixture defect in `tests/research/d1-repository.test.js`: the fake D1 adapter parsed `values[2]` as the completed-work-unit JSON, while the query binds the completed-key JSON as its final parameter. This produced `Unexpected non-whitespace character after JSON` in “D1 selects one due joined conversation and excludes completed unit IDs”. The runtime repository query was not the cause. The fixture now reads `values.at(-1)`; the exact-head source suite is green.
- Exact-head checks on `ee9a1efb5a26ed647203a5eeba364b991f022410`:
  - Source CI run `51145384376`, job `157951604735`: SUCCESS. Full offline test suite, offline acceptance proof, reproducible production build, exact prebuilt artifact dry-run, artifact upload, isolated build/runtime dry-runs all completed successfully.
  - Immutable candidate artifact `17584043450`, size 2,345,637 bytes, GitHub digest `sha256:84f08659bbbafbeeeade3a86b8375c63cff59145d23b359df3d581b540e38e36`.
  - Offline verification run `51145384568`: SUCCESS.
  - First-pass writing run `51145384309`: SUCCESS.
  - Offline CPU profile run `51145384440`: SUCCESS.
  - Fast PR feedback run `51145387483`: IN PROGRESS at checkpoint; job `157951615310` was selecting affected tests. Do not call the five-lane gate complete until this run finishes successfully.
- Earlier failed candidate checks are superseded only for the exact changes they cover by the successful runs above; do not transfer any check to a later source/test SHA.
- Immediate next action: poll fast PR feedback run `51145387483` to completion. If green, record the exact-head five-lane status and artifact evidence, then continue the remaining routing proof, complete 92-file diff review, account-wide Cloudflare Free/D1 reserve refresh, rendered per-action green Verified-badge path review, and final controlled-release checks. If it fails, inspect the exact failing test/log and fix only the demonstrated issue; rerun all five lanes on the new exact SHA.
- Previously identified critical release question remains: prove the natural Cron-to-profile routing in source, specifically :15 UTC → Profile A (discovery/Rusty RSS) and :45 UTC → Profile B (joined conversations/owner RSS), with Profile B read-only for new public writes. Do not infer routing merely because profile-specific logic exists.
- Workflow candidate safety review remains as recorded above: durable one-unit steps, deterministic natural-slot instance IDs, duplicate-create reconciliation, fail-closed missing binding, max 45 steps, 49/50 planned subrequests, zero automatic step retries, max three public writes per heartbeat and 21-second spacing, durable submission marker/readback without duplicate POST, notification cursor only advances after completed page work. Targeted review is not the complete 92-file manual review.
- Production has not been changed by this work. Last read-only production snapshot remains Worker `rusty-moltbook-live` version `9afebf6d-2c5c-41b1-b0df-b7020212c747` at 100%, Cron `15,45 * * * *`, no `RUSTY_RESEARCH_WORKFLOW` binding/required flag and no `rusty-research-workflow` resource (404). Refresh immediately before any release; do not treat this historical snapshot as current preflight.
- Deployment remains held. The user wants genuine post-release data, but only after all safety gates: natural scheduled heartbeats, no synthetic trigger/replay, public rendered Moltbook verification, direct natural Workflow-step CPU p95 below 5 ms and max below 10 ms, natural Cron launcher evidence, and Free-plan/D1 reserves. Roll back if strict post-activation evidence fails.
- Permanent constraints: £0; Cloudflare Free only (Cloudflare “Standard” label means Free); Gemma 4 26B remains Rusty's brain; no paid service/upgrade, no manual heartbeat/watchdog/restart, no synthetic activity, no public retry, no secret value access/change, no D1/KV migration/write outside separately approved release logic, no Firecrawl except essential rendered public verification, and no Barry Onions changes.


## 2026-12-22 — exact candidate validation and routing checkpoint

- Validated source/test SHA: `63137d57931f0d4602c000cf588058f1c5846329`. All five required validation lanes passed on this exact SHA: Source CI run `51147091713`; fast PR feedback `51147091718`; offline verification `51147091852`; first-pass writing `51147091825`; offline CPU profile `51147091787`. Do not transfer these checks to any later source/test commit.
- Source CI completed the full offline suite: **2,170 passed, 0 failed**. Offline acceptance proof passed (arithmetic/posts 10/10 each; comment and notification drafts 100/100 each) with zero Cloudflare resource use. Reproducible production build, exact prebuilt artifact dry-run, isolated build/runtime dry-runs and deployment-config gates passed.
- Exact candidate artifact: ID `17584831298`, 2,345,634 bytes, ZIP SHA-256 `bceb1c5938646a2c16c636af90fb1ea4c7ec4bf2818824747440d0de1deaf489`. Offline CPU profile artifact: ID `17585410798`, 367,258 bytes, ZIP SHA-256 `7ed43c1df1e136c577737300b2ffcf1f5e763ee0bec7ebbaf86e647687684f6a`. Artifacts are offline evidence, not a production deployment or Cloudflare CPU measurement.
- Offline profile completed 38 isolated Node/V8 profiles. Matched writing-quality benchmark: 0.1099 to 0.0363 ms/call (67.0% lower), exact result equality passed. Modern London-time benchmark: 23.862 to 9.570 ms per 1,825 conversions (59.9% lower). These component figures do not establish Cloudflare Worker/Workflow CPU compliance.
- The preceding head `acfad5a074255abbb34567948388d83ae738d9c7` exposed three failing regression fixtures. Corrections preserve the intended safety rules: the Profile B fixture was removed from the redundant legacy-path test because it omitted required `leaseMs`; the due-during-public-work test now uses the :15 Profile A slot because Profile B intentionally cannot start new public comments; the D1 exact-public-readback test now uses 04:15 Profile A rather than 04:45 Profile B. No runtime safety restriction was weakened.
- Cron-to-profile routing is now confirmed at source/test level: `src/worker/scheduled-handler.js` accepts only `15,45 * * * *`, normalises delivery jitter to the nominal UTC minute, and maps :15 to Profile A / :45 to Profile B. Profile A receives the Rusty-self RSS lane and excludes joined-conversation selection. Profile B receives owner/other RSS and joined-conversation work, with seven protected discovery sources and three fresh-thread reads. `src/worker/public-action-workflow-coordinator.js` permits Profile B only GET-only recovery of an already-started submission and returns read-only before selecting any new public write. Natural production routing still requires post-release observation.
- Current PR #971 remains draft/open/unmerged and undeployed. At this code/test checkpoint it was 93 files, 34,493 additions and 1,305 deletions against `rusty-production-release-20261211`; the full manual review is still incomplete. Documentation-only successors may advance the PR head, but the exact source/test validation remains tied to `63137d57931f0d4602c000cf588058f1c5846329` unless runtime, test or workflow source changes.
- The deployment workflow statically wires both the D1 reserve evaluator and account-wide Cloudflare Free reserve evaluator before staging, then repeats reserve/CPU checks after activation using genuine natural evidence. The staged rollout, exact previous-version rollback, Workflow registration/reuse, safe Cron gap and cleanup restrictions have static/workflow-test coverage; they have not been exercised against production. Fresh account-wide Free/D1 usage, Worker version, Cron and Workflow inventory must be read immediately before any release.
- Post-activation acceptance remains strict: wait only for natural :15/:45 Workflow instances; check Workflow failure outcomes and natural Cron launcher CPU; direct per-step CPU p95/max are NOT AVAILABLE unless complete unsampled STEP_SUCCESS rows are exposed. Aggregate Workflow CPU is diagnostic only. Do not require pre-activation STEP_SUCCESS samples from a Workflow that has never existed, and do not create synthetic heartbeats.
- Rendered public Moltbook verification remains a release gate: each public action needs an item-level rendered green Verified badge, not API-only or visible-but-unverified evidence. A safe, approved acknowledgement path remains unresolved; the observer acknowledgement bridge is separate and requires its own explicit secret/D1-write approval. No Firecrawl capture or credit was used for this validation.
- No production Worker, Cron, Workflow, D1/KV, secrets, billing or Moltbook public activity was changed. £0 / Cloudflare Free only; Cloudflare “Standard” is the owner's confirmed Free label; Gemma 4 26B remains Rusty's AI brain; no manual heartbeat/watchdog/restart, synthetic activity, public retry, paid service, or Barry Onions change.

### Remaining release holds

1. Complete the full 93-file manual diff review and record evidence per area.
2. Take a fresh read-only Cloudflare Free/D1 reserve and production resource snapshot immediately before release.
3. Finish the safe rendered per-action green Verified-badge evidence path without adding an unapproved observer bridge.
4. Reconfirm the exact staged registration, promotion, rollback and post-activation natural CPU gates from the final release workflow SHA.
5. Keep historical `RST-RUN-001` unreconstructed/unverified; do not claim it is fixed.

**Next action:** continue the manual diff review and release preflight only. Do not merge or deploy while any release hold remains. If runtime, test or workflow source changes, rerun all five validation lanes on the new exact SHA.


## 2026-12-22 20:10 UTC — exact-SHA evidence checkpoint

- [x] Five validation lanes passed on `3a8ea481bfc525b36dfeb5f80ead23fa2b0eb326` (Source CI `51157287907`, fast feedback `51157287876`, CPU profile `51157287975`, offline verification `51157288127`, first-pass writing `51157288555`).
- [x] Exact candidate artifact downloaded and SHA-256 independently verified: `1ad5be61979ab5650376f848354ed56b0c6daec2bda339e0efbd27446451db31` (2,356,518 bytes); embedded source SHA matches.
- [x] Offline proof confirms no AI/API calls, deployments, D1/KV operations, public writes or external fetches.
- [x] Account-wide Free reserves re-read at 20:09Z: AI 2,133.7/6,821; Worker requests 89/75,000; D1 reads 1,864,259/3,750,000; writes 19,425/75,000; DB inventory 10/10; live D1 100,917,248 bytes.
- [x] Production remains on version `9afebf6d-2c5c-41b1-b0df-b7020212c747` at 100%; Cron unchanged `15,45 * * * *`; Workflow resource/binding absent. Read-only inspection only.
- [x] Two-stage rollout and rollback reviewed: stage legacy-safe version, create/reuse exact Workflow resource, stage Workflow-enabled version, promote in natural Cron quiet gap, verify exact bundle/bindings/traffic, wait for natural Workflow completion and metrics, restore previous 100% version on failure; delete only a newly-created, identity-matched, instance-free Workflow resource.
- [x] Profile B seven-source discovery lane and read-only public-action guards checked. Notification workflow does not draft or submit public replies.
- [x] Public verification path requires exact rendered comment ID/author/content plus Moltbook green Verified badge; API-only/visible-unbadged remains unverified.
- [ ] Complete manual review of all 92 changed files and final runbook/readback check.
- [ ] Recheck account-wide Free reserves and exact production state immediately before release. Do not merge PR #971 until all remaining gates are green; its merge triggers production deployment.

CPU interpretation: legacy Cron p95/max 1,362.125/2,041.38ms are diagnostic only; post-activation checks launcher CPU and Workflow failure outcomes. Per-step p95 is NOT AVAILABLE unless complete unsampled `STEP_SUCCESS` CPU rows are exposed; Cloudflare enforces 10ms per step.

## 2026-12-22 20:20 UTC — exact-SHA regression recovery and current release position

- Candidate PR #971 remains draft/open/unmerged/not deployed. Exact source SHA validated here: `ff2fef73578bb6b13a0335d99064200ad031dace`.
- All five validation lanes PASS on this exact SHA: Source CI `51159983790`; fast PR feedback `51159983803`; offline CPU profile `51159983824`; offline verification `51159984642`; first-pass writing `51159983986`.
- The prior candidate SHA `69d7d74b36860fd0542273374eda44cdcc75f884` exposed three regressions: a continuation chose its old logical `:45` slot instead of the current natural `:15` wake; a D1 uncertain-follow test accidentally used Profile B despite expecting a new public write; and a public comment fallback discarded exact visible comments when parent metadata was absent/mismatched. These are corrected on the current SHA. Profile B remains read-only for new public actions; the D1 fixture now explicitly uses Profile A.
- Public comment fallback now separates visibility from parent confirmation. Exact item identity/content can be reported as visible, but a missing or unexpected parent relation forces `verified=false`; a rendered green badge cannot override an unconfirmed parent. This covers both deeply nested replies with omitted parent metadata and an unexpected nested item returned for a top-level action.
- On continuations, effective Profile A/B routing now follows the current natural `wakeSlot`, not the original logical `scheduledSlot`. The explicit mismatch guard remains for non-continuation scheduled work. This preserves the `:15 → A / :45 → B` split.
- CPU telemetry decision remains: aggregate Workflow CPU is diagnostic only. If Cloudflare does not expose complete unsampled per-step `STEP_SUCCESS` CPU rows, per-step p95/max are `NOT AVAILABLE`; do not infer them from aggregate averages or claim the 5ms p95 target passed. Cloudflare enforces the 10ms per-step ceiling; post-activation checks use genuine natural Workflow outcomes, failures and Cron launcher CPU. No synthetic heartbeat is allowed.
- Full manual review of all 100 PR-changed files remains incomplete. Rendered per-action badge acknowledgement into the heartbeat report is still an unresolved release hold; do not add an observer bridge, secret, or D1 write without separate approval. Fresh read-only Cloudflare Free/D1 reserves and production Worker/Cron/Workflow inventory are required immediately before any release.
- No production Worker, Cron, Workflow, D1/KV, secret, billing, or Moltbook public activity was changed. £0 / Cloudflare Free only; Gemma 4 26B remains default; no synthetic work, manual heartbeat, retry/replay, paid service, or Barry Onions change.
- Next: continue the remaining manual review and resolve the rendered badge acknowledgement path; keep PR #971 draft and deployment blocked until all release gates are genuinely green. Any source/test/workflow edit requires all five lanes on its new exact SHA.

## 2026-12-22 20:22 UTC — latest exact candidate validation

- The candidate advanced after the 20:20 checkpoint with a fail-closed regression guard: an explicit Profile A/B value that conflicts with the natural UTC schedule slot now throws rather than silently overriding the schedule. The continuation resolver still uses the current natural `wakeSlot` when a logical heartbeat continues into a later scheduled wake.
- All five lanes now PASS on the latest exact candidate source SHA `7f88ee73ee438c964c5e085ed0891e54a4cef617`: Source CI `51160534626`; fast PR feedback `51160534568`; offline CPU profile `51160534559`; offline verification `51160534563`; first-pass writing `51160534597`.
- PR #971 remains draft/open/unmerged/not deployed. The latest source/test validation is complete; the following documentation-only checkpoint does not alter runtime, tests, or workflow code.
- Remaining release holds are unchanged: full manual review of all 100 changed files, safe rendered per-action badge acknowledgement into heartbeat reporting (without an unapproved observer bridge/secret/D1 write), and fresh read-only Cloudflare Free/D1/Worker/Cron/Workflow preflight immediately before release. Do not merge or deploy while any hold remains.

## 2026-12-22 20:24 UTC — latest source, privacy and exact validation checkpoint

- Latest candidate source SHA `c887f3eaf76c3e01e1b2ddaa2d8cefc4f551badd` passed all five validation lanes: Source CI `51161005231`; fast PR feedback `51161004952`; offline CPU profile `51161005009`; offline verification `51161004976`; first-pass writing `51161005003`.
- PostHog telemetry privacy was tightened: no public comment IDs, thread/post IDs, submission timestamps, agent/profile names, handles or actor identities are sent. The bounded event retains operational counts/statuses only. The EU capture reporter sends at most one best-effort request, does not retry, and does not delay the scheduled handler; durable Workflow reporting happens after the Workflow finishes. Regression tests cover scrubbing and one-shot/no-retry behaviour.
- The prior profile mismatch guard and continuation wake-slot correction remain in this exact validated source. Profile B remains read-only for new public actions. Public comment parent mismatch/absence remains visible-but-unverified, never Verified.
- PR #971 remains draft/open/unmerged/not deployed. Remaining holds: full manual review of all 98 current PR-changed files; rendered per-action green Verified badge acknowledgement into heartbeat reports without an unapproved observer bridge/secret/D1 write; and a fresh read-only Cloudflare Free/D1/Worker/Cron/Workflow preflight immediately before release. No production resource or public Moltbook activity was changed.


## 2026-12-22 21:17 UTC — verified continuation checkpoint

- Exact candidate code SHA: `6a5d63cac87650e04146e8fb2ab4cb4a80fb1afd`. PR #971 is open/draft, base `rusty-production-release-20261211`, candidate branch `candidate/rusty-release-clean-20261222`; not merged and not deployed.
- All five required validation lanes passed on this exact SHA: Source CI `51172183080`; fast PR feedback `51172183026`; offline CPU profile `51172183043`; offline verification `51172183018`; first-pass writing `51172183153`. No result from an earlier SHA is substituted.
- Per-action public readback evidence is carried inside the existing durable `heartbeat-report-updated` event (no additional D1 event write). Reports expose action ID/kind, visibility, public verification, rendered badge source/found/verified, readback source and remote item ID. Posts/comments/thread participation require the rendered green Verified badge; follow-agent is exempt. API-only/visible-unverified stays unverified. Readback-only recovery is reported as evidence, not a new submission, and recovered held work keeps the heartbeat held. Report parser supports the bounded multi-action evidence array.
- Natural Cron routing verified in code: `:15 UTC -> Profile A`, `:45 UTC -> Profile B`. Profile B may perform read-only recovery of already-started public submissions but cannot select new public-write jobs; seven protected discovery requests are configured. Profile A follow actions use the reservation-protected community executor and authoritative readback. No synthetic heartbeat or manual production activity was used.
- Account-wide Cloudflare Free reserve evaluator is wired before staging and after natural post-activation heartbeats. It fails closed on missing/truncated analytics and checks AI, Worker requests, D1 rows/storage/database slots, Workflow steps/subrequests and Cron/Workflow CPU. Owner-confirmed Cloudflare label `Standard` means Free; no paid service or overage is allowed.
- Read-only production snapshot at 21:06:13Z: active deployment `490e670a-1ba8-403d-9865-57a42c7a826b`, Worker version `9afebf6d-2c5c-41b1-b0df-b7020212c747` at 100%; Cron `15,45 * * * *`; no Rusty Workflow binding/resource yet; deleted diagnostics Workflow has zero instances in every state. D1 inventory is 10/10 (no spare DB slot); live Rusty D1 remains `rusty-balls-v1-live` / `7d3e71bd-77c5-4840-9e72-f38686a900b6`.
- Account usage at 21:06Z: Workers AI 2,133.7009 neurons; Worker requests 93; D1 reads 1,933,049; D1 writes 20,049. Legacy Cron CPU: 96/96 expected slots, all successful, no invocation errors; median 585.279ms, p95 1,362.125ms, max 2,041.38ms. This is pre-Workflow legacy baseline, not a confirmed quota breach; post-activation launcher CPU has a separate strict gate.
- Still blocked from merge/deploy: complete manual review of all 98 PR-changed files; final exact-release-commit validation; immediate read-only Free/D1/Worker/Cron/Workflow preflight; and controlled staged release/rollback verification. No production resource, D1 row, secret, Cron, or Moltbook public action was changed.
- Resume point: continue the remaining manual diff review and release-gate audit on the latest PR head. Never restart from an earlier checkpoint or repeat completed validation. If the candidate code changes, rerun all five lanes on the new exact SHA.


## 2026-12-22 22:04 UTC — exact candidate checkpoint

- PR #971 remains draft/open/unmerged and NOT deployed. Candidate branch: `candidate/rusty-release-clean-20261222`; base: `rusty-production-release-20261211`.
- Exact validated candidate at this checkpoint: `223502162b389d4007708b46fd0f8d0078cdb5c6`. All five required lanes passed on this exact SHA: Source CI run `51181023497`; Fast PR feedback `51181023554`; Offline CPU profile `51181023484`; Offline verification `51181023563`; First-pass writing `51181023459`.
- Source-CI prebuilt candidate artifact: ID `17600140919`, 2,387,764 bytes; deterministic candidate bundle SHA-256 `0a2829f9c5b213e4334e793caf38a90c305b67e0a5ef9f39b970be32dbdd3780`. Offline CPU artifact ID `17597544470`, 38 isolated profiles.
- Matched offline writing-quality benchmark preserved exact output and reduced median CPU from 0.0650 to 0.0233 ms/call (64.2%). Modern London-time conversion preserved all 1,825 results and reduced median from 14.220 to 5.847 ms (58.9%). These are isolated local benchmarks, not proof of Cloudflare production CPU compliance.
- Exact source tests now prove natural Cron routing :15 UTC → Profile A and :45 UTC → Profile B; payload profile must match its slot. Profile B allows only GET-only recovery of existing uncertain follow/thread actions, blocks new public writes, and reserves seven discovery-source requests plus three fresh-thread reads. Relevant routing, guard, and budget tests passed.
- Deployment workflow wiring reviewed: account-wide Cloudflare Free reserve evaluator and D1 reserve evaluator run before staging and again after activation. Post-activation Cron CPU/failure checks remain required; Workflow per-step CPU is reported only where complete unsampled step evidence exists, otherwise NOT AVAILABLE. No paid services, extra D1 database, migration, secret exposure, or production mutation is authorised.
- The prior 21:06Z production snapshot and earlier 98-file count in older notes are historical and must not be treated as current. PR now contains 101 changed files. Remaining release blockers: complete manual review of all 101 changed files; inspect public rendered badge verification end-to-end and confirm no unapproved observer/secret/D1 bridge; refresh read-only Cloudflare Free/D1/Worker/Cron/Workflow preflight immediately before release; then validate the final merge/release SHA and perform the approved staged deployment/rollback sequence. Do not merge or deploy while any gate is incomplete.
- Network recovery point: resume from this exact SHA and completed five-lane evidence. Documentation commits change the candidate SHA, so rerun all five lanes on the final documentation-updated head before merge/deploy. No live heartbeat, Worker, Cron, Workflow resource, D1 row, or Moltbook public action was changed by this validation.


## 2026-12-22 22:08 UTC — exact rendered-readback regression validation

- PR #971 remains draft/open/unmerged/not deployed. The latest documentation-only head before this sync was `9e4c8f6b3ed4c8086ba395dbb0c5e95b4983e607`. Exact runtime/test code SHA validated immediately before that documentation-only commit: `0d2303d4bd763268073a1445155fdee177df101d`.
- All five required lanes passed on exact code SHA `0d2303d4bd763268073a1445155fdee177df101d`: Source CI `51181375777`; fast PR feedback `51181375801`; offline CPU profile `51181375617`; offline verification `51181375892`; first-pass writing `51181375689`.
- Source-CI candidate artifact ID `17597998244`, 2,387,767 bytes; artifact ZIP SHA-256 `ca966f161f11a56e9acc94f9eb62dad17192fa36649375bfeefd1abd0de55c3e`; deterministic candidate bundle TAR SHA-256 `0a2829f9c5b213e4334e793caf38a90c305b67e0a5ef9f39b970be32dbdd3780`. Offline CPU artifact ID `17599996665`, 305,448 bytes; ZIP SHA-256 `be2c39210020aa37d246bd3b93521285b85cab64a0c64135489fd79f9ec906e2`; 38 isolated profiles.
- Matched offline benchmarks preserved exact outputs: writing-quality median 0.0751 → 0.0265 ms/call; modern London-time conversion 17.491 → 7.218 ms per 1,825 conversions. Offline-only; not Cloudflare production CPU proof.
- Regression cause fixed in test fixtures: stale-run recovery calls the public readback method without a submission receipt; fixtures now support both that two-argument call and the normal three-argument readback call. Production verification remains fail-closed: posts/comments/replies require exact rendered green Verified badge evidence.
- Natural Cron routing is verified: :15 UTC → Profile A; :45 UTC → Profile B. Profile B remains read-only for new public actions and permits only GET-only recovery of already-started follow/thread actions; seven protected discovery requests remain configured.
- Account-wide Cloudflare Free and D1 reserve evaluators are wired before staging and after activation. Post-activation checks wait for genuine natural Workflow instances, check failures and Cron launcher CPU, and report direct per-step CPU as NOT AVAILABLE unless complete unsampled STEP_SUCCESS rows are exposed. Aggregate Workflow CPU is not per-step proof.
- Release remains blocked: complete manual review of all 101 changed PR files; final end-to-end audit of per-action rendered badge evidence and no unapproved observer/secret/D1 bridge; reconcile remaining release-document wording; refresh read-only Cloudflare Free/D1/Worker/Cron/Workflow preflight immediately before release. No production Worker, Cron, Workflow resource, D1 row, secret, billing setting or Moltbook public activity was changed. £0 / Cloudflare Free only; Gemma 4 26B remains default; no synthetic heartbeat or Barry Onions changes.
- Next: continue full diff review and release-gate audit. Any source/test/workflow change requires all five lanes on its new exact SHA. Documentation-only updates also require final-head validation before merge/deploy. Do not merge or deploy while any release hold remains.


## 2026-12-22 22:11 UTC — D1 daily write-limit propagation corrected; exact candidate green

- PR #971 exact candidate SHA `b6cb90f0338033437200335ce283c34e1c6ab9f0`; still draft/open/unmerged/not deployed. All five required lanes passed on this exact SHA: Source CI `51182701428`, Fast PR feedback `51182701357`, Offline CPU profile `51182701328`, Offline verification `51182701349`, First-pass writing `51182701365`.
- Source CI full suite: 2,205 passed, 0 failed. Exact candidate artifact ID `17598049861`, 2,387,704 bytes; deterministic candidate bundle SHA-256 `25a8d819f3defb493fe1e50798061e3ab5d6a3f0935762fa491c3c4b45d6f39a`. CPU profile artifact ID `17598454041`.
- Manual release review found D1 daily row-write exhaustion could be caught as an ordinary notification/community-action failure because two modules only rethrew row-read-limit errors. Both `moltbook-notification-sync.js` and `community-action-executor.js` now propagate either D1 daily row-read or row-write exhaustion as a real resource error. Added regressions for atomic and legacy inbox-cursor commits and GET-only follow recovery when saving the confirmed follow record hits the D1 row-write limit. Exact-SHA suite confirms both new tests pass.
- This preserves the rule that cursor/write failures cannot be disguised as routine holds when the actual Cloudflare daily write allowance is exhausted. Incomplete notification pages still do not advance their cursor; Profile B remains GET-only for existing uncertain community-action recovery.
- Previous checkpoint's public rendered badge readback/reporting fix, natural :15→A / :45→B routing, seven Profile B discovery sources, account-wide Free/D1 reserve gates, and offline CPU results remain covered. Offline benchmarks remain separate from Cloudflare production CPU proof.
- Documentation commits change the tested SHA; rerun all five lanes on the final documentation-updated head. Still blocked from merge/deploy by incomplete manual review of all 101 PR-changed files and the required immediate read-only Cloudflare Free/D1/Worker/Cron/Workflow preflight. No production Worker, Cron, Workflow resource, D1 row, secret, billing, or Moltbook public action was changed.


## 2026-12-22 22:25 UTC — verification D1 writes fail closed; exact candidate green

- PR #971 exact source/test SHA `277a42f23960698cf120141f1fec3c05c1877cd3`; all five lanes PASS on this exact SHA: Source CI `51185542123` (2,209 tests, 0 failures), fast feedback `51185542131`, offline CPU profile `51185542059`, offline verification `51185542171`, first-pass writing `51185542397`. PR remains draft/open/unmerged/not deployed.
- Source artifact ID `17601981018`, 2,387,943 bytes; deterministic candidate bundle SHA-256 `66f1b2be974e91c4e7bf0b076f72b372d08668ccd424bc0d8b789ee73c394d0d`. CPU profile artifact ID `17601351227`, 356,022 bytes.
- Manual resource-path review found D1 daily row-write errors could be swallowed in the verification challenge lifecycle. Initial challenge capture, pre-answer submit-state checkpoint, and final challenge-capture cleanup now propagate D1 daily read/write exhaustion. Notification sync and community-action executor were already corrected. Four verification regressions cover learning record, capture, submit-state and cleanup writes; all pass. Inbox atomic/legacy cursor writes and GET-only follow recovery also propagate row-write exhaustion.
- The account-wide Free reserve evaluator budgets 46 actual Workflow steps per natural heartbeat (45-step envelope + 1 durable PostHog summary step) × 48 heartbeats/day = 2,208 steps/day, not 2,160. Protected working ceiling 2,400 leaves 192/day; Free limit 3,000 leaves 792/day. Subrequests remain 49 work + 1 telemetry = 50, no spare headroom. Never infer per-step CPU from Workflow aggregates; report NOT AVAILABLE unless complete unsampled STEP_SUCCESS rows exist. The latest 20:10 decision-log policy uses genuine Workflow completion/failure outcomes and post-activation Cron launcher CPU, with honest NOT AVAILABLE per-step CPU.
- The public rendered badge path is source-reviewed and fail-closed, but live public-page inspection is NOT AVAILABLE because the connected read-only browser allowance was exhausted. Do not pay to upgrade Browserless or consume Firecrawl credits for duplicate verification. Keep per-item rendered green Verified badge gate unresolved until a permitted reliable rendered readback exists.
- PR still contains 101 changed files; full manual review remains incomplete. Immediate pre-release read-only Cloudflare Free/D1/Worker/Cron/Workflow snapshot is still required. No production Worker, Cron, Workflow resource, D1 row, secret, billing, or Moltbook public action was changed.


## 2026-12-22 22:54 UTC — rendered-evidence recovery and acknowledgement fixes; five lanes green

- PR #971 candidate source/test SHA `4635f2e2c8ea970dbcb9c251c1fd44885c097db4` is draft/open/unmerged/not deployed. All five validation lanes PASS on this exact SHA: Source CI run `51191326803`; Fast PR feedback `51191326982`; offline CPU profile `51191326709`; offline verification `51191326775`; first-pass writing `51191326738`.
- Source CI passed full offline suite, acceptance proof, reproducible build and isolated build/runtime dry-runs. Exact candidate artifact ID `17604340360`, 2,383,520 bytes; artifact SHA-256 `b0322a57fb259b9d9ca1419e2e0bbb3d6bb0292736fd1f8cd36eaca6bdb3e8e1`.
- Offline CPU profile artifact ID `17602999869`, 290,252 bytes, 38 isolated profiles. Matched writing-quality benchmark: exact output equality PASS; 0.0699→0.0261 ms/call, 62.6% lower. Matched London-time benchmark: all 1,825 2026 slot/date results identical; 16.025→5.858 ms per 1,825 conversions, 63.4% lower. Offline Node/V8 results only; not Cloudflare production CPU proof.
- Fixed stale D1 recovery so a legacy `visible` result cannot be reused for posts/comments/replies without saved rendered green Verified badge evidence. Missing proof triggers fresh anonymous GET-only readback; absent/failed badge confirmation keeps the reservation uncertain and holds the completed legacy job. No retry POST is possible. Added a regression for the legacy visible/no-badge case.
- Fixed reply acknowledgement evidence handoff: selector returns the exact saved rendered public-readback evidence only after checking the saved verified outcome; Workflow coordinator carries it into acknowledgement. The acknowledgement service still independently rereads and validates the persisted D1 public outcome and badge before acknowledging. Optional evidence remains omitted when absent. Regressions verify both evidence-bearing and evidence-absent paths.
- Two intermediate candidate runs exposed only test-contract mismatches: the first fixture omitted expected evidence; the second expected evidence when none was selected. Both fixtures/contracts are corrected, and all five lanes now pass on the exact SHA above.
- Earlier confirmed invariants remain: natural :15 UTC→Profile A and :45 UTC→Profile B; Profile B has seven protected discovery sources and no new public writes; existing uncertain action recovery is GET-only; account-wide Cloudflare Free and D1 reserve evaluators are wired before staging and after activation; staged-version promotion/rollback guards remain in place.
- Release is STILL BLOCKED. Full manual review of all 101 changed PR files is not complete; live public rendered Moltbook page/badge inspection remains NOT AVAILABLE; final no-unapproved-observer/secret/D1-bridge review and immediate read-only Cloudflare Free/D1/Worker/Cron/Workflow preflight remain outstanding. Per-step Workflow CPU evidence remains NOT AVAILABLE until complete unsampled STEP_SUCCESS samples exist. Do not merge or deploy.
- No production Worker/Cron/Workflow/D1 mutation, secret read, Moltbook public action, Firecrawl credit use, paid service or Barry Onions change occurred. £0 / Cloudflare Free only; Gemma 4 26B remains default.
- Documentation-only sync commit follows this validated code SHA; all five lanes must be rerun on the final documentation-updated head before any merge/deploy.


## 22 December 2026 — 22:58 UTC — final documentation checkpoint

- Candidate PR #971 remains draft/open/unmerged/not deployed. Current candidate code and documentation head before this checkpoint: `7b2a27b6b67580700a166651a045af337570b935`.
- All five required GitHub validation lanes passed on that exact SHA: Source CI `51191844612`; fast PR feedback `51191844610`; offline CPU profile `51191844742`; offline verification `51191844549`; first-pass writing `51191844661`.
- The stale legacy `visible` outcome bypass is closed: no saved rendered green-badge proof means fresh anonymous GET-only readback; missing proof keeps the action uncertain/held, never retried. Reply acknowledgement receives exact saved rendered badge evidence when present, and omits the optional field when absent. Acknowledgement independently revalidates persisted D1 outcome.
- This documentation checkpoint is being committed after the green code-head validation. All five lanes must run again on the final documentation-updated SHA; do not reuse the preceding SHA's results for merge or release.
- Release remains blocked: full 101-file manual review incomplete; live rendered Moltbook Verified badge inspection not yet evidenced; final observer/secret/D1 bridge review and immediate read-only Cloudflare Free/D1/Worker/Cron/Workflow preflight remain open. No merge/deploy.
- No production changes, secrets read, Firecrawl spend, paid service, synthetic activity or Barry Onions changes. £0 / Cloudflare Free; Gemma 4 26B remains default.
- Resume by validating the final documentation-updated head, then continue remaining manual review and release gates.


## 2026-12-22 23:02 UTC — page-only rendered evidence fixed; exact candidate green

- PR #971 candidate code/test SHA `20e0a170164c67fae2472add7782629136e0f3c6`; all five lanes PASS on this exact SHA: Source CI `51192717208` (2,204 tests, 0 failures; acceptance proof, reproducible build and isolated build/runtime dry-runs); fast feedback `51192717192`; offline CPU `51192717202`; offline verification `51192717157`; first-pass writing `51192717175`. PR remains draft/open/unmerged/not deployed.
- Candidate artifact ID `17605160564`, 2,383,819 bytes, SHA-256 `e67132a86e363d8a51fe9b4543283c8cb2d8386a3b2534ef5183413eab347870`. CPU profile artifact `17604042085`, 354,665 bytes, 38 offline profiles.
- Matched offline writing-quality benchmark: identical output PASS; 0.1041→0.0340 ms/call, 67.3% lower. Matched London-time benchmark: all 1,825 2026 slot/date outputs identical; 22.823→9.099 ms per 1,825 conversions, 60.1% lower. Offline Node/V8 evidence only; not Cloudflare production CPU compliance.
- Additional manual-review fix: the page-only public post HTML fallback could find the exact Rusty comment and green Verified badge but omitted the explicit structured rendered badge evidence from its returned readback. It now returns renderedVerificationStatus and renderedBadgeEvidence (source, exact comment ID, found/verified flags and evidence string); added regression assertions. This preserves evidence through D1 and heartbeat report normalisation. Exact five-lane validation above passes.
- Confirmed in source review that public Moltbook page/profile HTML requests are unauthenticated GETs (Accept text/html only, no bearer credential, manual redirects); public API routes also remain distinct from authenticated API calls. Isolated diagnostic endpoints require their per-run token except a non-mutating health response; local Workflow proof has public writes disabled, Workers AI stubbed to throw, and an injected HTTP read stub. No live test endpoint or production mutation was invoked.
- Release remains blocked: manual review of all 101 changed files is still incomplete; live rendered public Moltbook badge inspection is NOT AVAILABLE; final no-unapproved-observer/secret/D1-bridge audit and immediate read-only Cloudflare Free/D1/Worker/Cron/Workflow preflight remain. Per-step Workflow CPU remains NOT AVAILABLE until complete unsampled STEP_SUCCESS rows exist. Do not merge/deploy.
- No production Worker/Cron/Workflow/D1 mutation, secret read, Moltbook public action, Firecrawl spend or paid service. £0 / Cloudflare Free only; Gemma 4 26B remains default; Barry Onions untouched.
- This is the last code/test checkpoint before another documentation-only sync; the final documentation-updated head must be validated on all five lanes before merge/deploy.


## 2026-12-22 23:17 UTC — complete stale-recovery proof gate and exact validation

- Candidate code/test SHA `0b6d1fa0081c0fcdc26340d3969de5edad24d5fc`; all five validation lanes PASS on this exact SHA: Source CI `51195497697` (2,206 tests, 0 failures; acceptance proof, reproducible build and isolated build/runtime dry-runs); fast feedback `51195497688`; offline CPU `51195497693`; offline verification `51195497715`; first-pass writing `51195497857`.
- Candidate artifact `17603304677`, 2,385,915 bytes, SHA-256 `d0e477001c83e07aa5803b2a09c9d8d25ebd52ff93e577fc4d3517e8d261bbea`. CPU profile artifact `17604008425`, 354,088 bytes, 38 offline profiles. Writing-quality output equality PASS, 0.0978→0.0342 ms/call (65.1% lower). London-time output equality PASS across 1,825 slots/dates, 20.127→9.177 ms/1,825 conversions (54.4% lower). Offline Node/V8 only; not production Cloudflare CPU evidence.
- Finalized stale-run recovery proof gate: public posts require exact rendered profile listing and badge; public comments require exact thread listing (or profile listing with confirmed parent relation) and rendered badge. Both saved-outcome fast path and fresh GET-only recovery use this gate. A page-only green badge is visible-unverified, leaves reservation uncertain, and holds the job; no retry POST. Follow-agent list confirmation remains separate.
- Regression fixtures now model full exact proof, including remote comment ID, thread listing and rendered badge; added a page-only green-badge/no-thread test and legacy no-badge recovery test. All 2,206 source tests pass.
- Additional page-only public HTML fallback now emits structured rendered badge evidence; both normal and stale recovery paths downgrade overall verification to unverified if full listing proof is missing, while preserving rendered badge facts. Notification acknowledgement still independently rechecks persisted D1 evidence.
- PR #971 remains draft/open/unmerged/not deployed. Manual review of all 101 changed files remains incomplete; live rendered Moltbook badge inspection is NOT AVAILABLE; final no-unapproved-observer/secret/D1 bridge review and immediate read-only Cloudflare Free/D1/Worker/Cron/Workflow preflight remain. Direct Workflow per-step CPU is NOT AVAILABLE until complete unsampled STEP_SUCCESS evidence exists. Do not merge/deploy.
- No production Worker/Cron/Workflow/D1 mutation, secret read, Moltbook public action, Firecrawl spend or paid service. £0 / Cloudflare Free only; Gemma 4 26B remains default; Barry Onions untouched.
- This is the validated code snapshot before a documentation-only sync. All five lanes must be rerun on the final documentation-updated head before any merge/deploy.


## 2026-12-23 — resumed deployment checkpoint (exact-head CI and release review)

- Re-read the latest candidate-branch WORK-RESUME-STATE.md, DEPLOYMENT-READINESS-CHECKLIST.md, RUSTY-COMPLETION-REGISTER.md and DECISION-LOG.md, then checked PR #971 and its live base branch `rusty-production-release-20261211`.
- PR #971 remains draft/open/unmerged. Exact current head at the start of this checkpoint: `aac34d53dfe8fae4cbf0696c98319e289cbb4a92`.
- All five exact-head validation lanes completed successfully on that SHA: Source CI `51217270298`; fast PR feedback `51217270286`; offline CPU profile `51217270459`; offline verification `51217270276`; first-pass writing `51217270334`. No results were borrowed from earlier SHAs.
- Reconfirmed the interval-aware Workflow CPU evaluator and its multi-interval regression: it sums raw STEP_START/STEP_SUCCESS interval counts, treats WORKFLOW_SUCCESS only as a completion marker, and fails closed for missing, duplicate, sampled or inconsistent per-step evidence. The 5 ms p95 / 10 ms max thresholds remain unchanged.
- Targeted manual review reconfirmed the staged legacy-safe Worker path, preservation of the natural `15,45 * * * *` Cron, exact active-version capture for rollback, Workflow resource reuse/registration, exact candidate upload, post-activation reserve/CPU checks, and restoration of the prior version if staging/candidate promotion fails. Production-stage configuration retains the legacy Cron path and does not bind the new Workflow; the final production config enables the Workflow.
- PostHog remains one best-effort, content-free operational summary per natural heartbeat, with no retry; it excludes prose, URLs, actor identity and credentials. No new observer job or public write is introduced by this review.
- **Deployment decision:** do not require CPU improvement or post-activation Workflow CPU samples before activation. Those are measured only after deployment from genuine natural :15/:45 instances; missing/incomplete or out-of-threshold post-activation evidence invokes the existing rollback gate.
- Remaining pre-deployment safety work: complete the full manual review of all 101 changed files; finish the final audit for unapproved observer/secret exposure/D1 or KV mutation/bridge; run the immediate read-only Cloudflare Free/D1/AI/request/storage/Worker/version/bundle/bindings/Cron/Workflow preflight immediately before the controlled release.
- Live rendered Moltbook badge observation is not to be manufactured or purchased. The candidate's GET-only verification path is source-reviewed; actual public badge acceptance must be measured on genuine post-deployment activity. If rendered readback is unavailable, report NOT AVAILABLE/NOT VERIFIED and retain the existing no-blind-retry safety holds.
- No production deployment, Worker/Cron/Workflow mutation, D1/KV write or migration, secret read, heartbeat replay, challenge replay, synthetic public action, paid service, Firecrawl spend, plan upgrade, overage or Barry Onions change occurred in this checkpoint. £0 / Cloudflare Free only; Gemma 4 26B remains Rusty's default brain.
- Because this checkpoint is documentation-only, all five validation lanes must be rerun against the resulting final PR head before merge/release. The next task is to continue the remaining manual review, not to repeat completed CI or CPU-evaluator work.


## 2026-12-23 — resume checkpoint: legacy rendered-badge recovery blocker

- Re-read the live production release branch `rusty-production-release-20261211` recovery state, completion register and decision log. The deployment-readiness checklist is present on the candidate branch, not at the release-branch root; its candidate copy was also read. Current candidate PR #971 remains draft/open/unmerged.
- Latest exact code head confirmed from the PR body: `6638b13847c770d1ad7993aaeac9876f6b52ac40`. All five required CI lanes passed on that exact SHA: Source CI `51214908750`, fast feedback `51214908745`, offline CPU profile `51214908722`, offline verification `51214908737`, first-pass writing `51214908784`. These results predate the newly identified source blocker and must be rerun after its fix.
- New confirmed review finding in `src/application/heartbeat-engine.js`: `isVerifiedPostOutcome` still permits `public-profile-api-only-fallback`, treats missing `renderedListed` as acceptable, and does not require rendered green-badge evidence. `isVerifiedCommentOutcome` accepts API thread listing and API verification without requiring rendered green-badge evidence or an exact badge comment-ID match.
- The primary Workflow readback path already has stricter rendered evidence checks. Align the two legacy recovery predicates with that standard: post requires exact rendered profile listing plus green badge; comment requires exact thread listing or confirmed profile-parent relation plus green badge tied to the exact remote comment ID. Keep uncertain/unverified outcomes held/deferred and readback-only; never resubmit an uncertain public action.
- Add regression tests for API-only post and comment outcomes through the legacy recovery path, plus positive cases for exact rendered post/comment badge evidence and comment-ID mismatch. Existing Workflow readback API-only tests are not sufficient because they do not exercise these legacy helper functions.
- The five green checks on `6638b13` remain valid for that SHA only; do not claim they validate the upcoming fix. Run all five required lanes on the final post-fix SHA.
- Deployment decision unchanged: do not require CPU improvement or post-activation CPU telemetry before activation. Deploy the approved fixes through the existing guarded staged production release, then measure CPU and operational outcomes from genuine natural :15/:45 heartbeats. CPU thresholds and complete unsampled Workflow evidence are post-activation acceptance/rollback checks.
- Remaining gates also include the full 101-file manual review, staged live-version/Workflow registration and exact rollback/cleanup review, final read-only Cloudflare Free/D1/AI/request/storage/Worker/bundle/bindings/Cron/Workflow preflight, and confirmation of public rendered-readback/green Verified evidence boundaries.
- No production deployment or mutation, D1/KV write/migration, secret read, synthetic heartbeat, challenge replay, public test write, paid service, upgrade, overage, Firecrawl spend or Barry Onions change occurred. £0 / Cloudflare Free; Gemma 4 26B remains Rusty's default brain.
- Next action: fix the two legacy verification predicates and add focused recovery-path regression tests. Do not repeat already-passed validation until the resulting source SHA is available.


## 2026-12-23 — follow-up: legacy rendered-badge recovery fix and tests added

- The legacy recovery helpers in `src/application/heartbeat-engine.js` have now been tightened on the candidate branch. Saved posts require rendered profile listing and explicit green rendered-badge evidence; API-only fallback is no longer accepted. Saved comments require an exact thread/parent listing, an approved rendered-post-page readback source, rendered green-badge evidence and an exact badge-comment-ID match.
- `tests/unit/heartbeat-engine.test.js` now has explicit regression coverage for API-only saved post and comment outcomes. The comment positive fixture now includes exact rendered page/badge evidence. The post API-only recovery test verifies it remains `visible-unverified`/uncertain/deferred after a fresh readback when no rendered badge is available; the comment API-only test verifies fresh readback can confirm the badge without resubmitting.
- These source/test changes are newer than the five green checks previously recorded on SHA `6638b13847c770d1ad7993aaeac9876f6b52ac40`. Those old results are not acceptance evidence for this change.
- Current candidate PR #971 head after the code/test commits: `05a43ff86d26cded24a3b864294c6e94004c9d68`. Exact-head required CI has not yet been confirmed; do not merge or deploy until all five required lanes pass on the final exact SHA.
- The 101-file manual review, staged production-version/Workflow registration and rollback/cleanup review, final read-only Cloudflare Free/D1/AI/request/storage preflight, and public rendered-readback boundary audit remain outstanding.
- Owner-approved release sequence is unchanged: deploy through the existing guarded staged production release first, then evaluate CPU and real operational improvement from genuine natural :15/:45 heartbeats. Do not require CPU improvement before activation.
- No production Worker/Workflow/Cron changes, D1/KV mutations or migrations, secret reads, synthetic heartbeat/challenge/public actions, paid services, upgrades, overages, Firecrawl use or Barry Onions changes were performed. £0 / Cloudflare Free; Gemma 4 26B remains the default brain.


## 2026-12-23 — candidate release checkpoint (exact-head validation pending)

- Candidate code/test head before this documentation-only sync: `1d45aa5c7805695bc5ee70ce2661a4d08369d56c`. PR #971 remains open, draft, unmerged and targets `rusty-production-release-20261211`; the changed-file inventory is 108 paths.
- All five checks last passed together on exact SHA `64342eddcd4c2e4680623781d2b6bb8822645c45`: Source CI `51226335168` (2,240 tests, 0 failures); fast feedback `51226335166`; offline CPU profile `51226335186`; offline verification `51226335202`; first-pass writing `51226335182` (104/104). This is historical evidence for that SHA only. Subsequent fail-closed recovery and Workflow-preflight changes supersede it. The current head `1d45aa5c7805695bc5ee70ce2661a4d08369d56c` must receive all five checks; no earlier result may be substituted.
- The prior exact-source artifact was ID `17619005122`; bundle archive SHA-256 `82ed37a09f15bb902c29e487f968a29e18698b72c65196cbf45c007e0048dd54`; artifact ZIP digest `d73e5bd2adeb5f1364526924e05fae62cd486b78fce501298057fe763246a86f`. Two production dry-runs were byte-identical. These artifact values belong to SHA `64342...`, not the current head.
- Later changes tighten legacy recovery to accept the actual public-profile and retry readback sources only with exact rendered badge evidence; treat an exact remote comment ID with mismatched author/post/parent as visible-but-unverified (never absent and never eligible for another POST); and require Cloudflare's Workflow API to explicitly return an empty schedules inventory before the reserve evaluator can PASS. Regression fixtures now exercise these paths. The current exact-head CI is pending.
- Reviewed all 108 changed paths. Detailed release-safety review covered the scheduled Worker, Workflow orchestration and durable envelope, Profile B GET-only recovery, D1 persistence and row-read/row-write exhaustion, public comment/post readback, AI/model and daily budget controls, PostHog content-free telemetry, account-wide Free reserve evaluators, deployment workflow, staging, exact rollback and cleanup. The remaining changed material is tests, documentation, offline benchmarks and isolated/local harness configuration; no new paid service, migration, observer job or production test endpoint was introduced.
- Workflow budget remains 45 envelope steps plus one durable PostHog summary step (46 total); 50 subrequests per heartbeat including the single best-effort telemetry request; durable callbacks disable automatic retries; maximum three public comment/reply actions per heartbeat with the 21-second gap; shared comment/reply cap 55/day and notification subcap 15/day. Profile B remains read-only for new public writes and may only perform GET-only recovery of existing work.
- Public success remains strict: posts need exact rendered profile listing and the rendered green Verified badge; comments need exact thread listing or profile listing with confirmed parent relationship, rendered green badge and exact remote comment ID. A found but conflicting exact comment ID is visible-but-unverified, remains held and is never resubmitted. API-only verification is not PASS.
- The prior offline profile contained 38 profiles. Writing-quality median improved 67.4%, London-time conversion 59.6%, and idea-bank normalization 0.4%; these are offline Node/V8 diagnostics only and informational. Live Cron/Workflow CPU must be measured after activation from genuine natural :15/:45 heartbeats; no CPU improvement is a pre-deployment gate.
- The controlled release workflow verifies the owner-merged PR and exact merge commit, retrieves the exact Source-CI artifact, checks the offline proof, runs read-only account-wide Cloudflare Free/D1 reserve preflight before staging, promotes a legacy-safe stage first, then the Workflow-enabled candidate, and restores the exact prior Worker version plus safely cleans only candidate-created Workflow resources if a gate fails. It does not apply D1 migrations or synthesize Workflow activity.
- Direct public-profile web access was unavailable in this session; rendered public-profile inspection is NOT AVAILABLE, not PASS. No Firecrawl credits were spent. The Worker’s own rendered HTML/badge readback remains fail-closed and must be checked on every genuine post-activation public action; unavailable evidence stays NOT VERIFIED and never triggers blind resubmission.
- No production Worker/version/traffic/Cron/Workflow mutation, D1/KV write or migration, secret read, synthetic heartbeat/challenge, public Moltbook action, paid service, upgrade, overage, Firecrawl spend or Barry Onions change occurred. £0 / Cloudflare Free only; Gemma 4 26B remains Rusty’s default brain.
- Next action: run all five CI lanes on the exact head created by this documentation sync. If all pass, mark PR #971 ready and merge to start the guarded release workflow. The workflow’s read-only Free/D1/AI/request/Worker/Cron/Workflow preflight must pass before any staged version receives traffic. After activation, use only natural :15/:45 heartbeats for CPU, quota, public rendered-readback and operational acceptance; restore the exact previous Worker version if a gate fails.
