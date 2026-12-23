## 2026-12-22T19:20:34.898Z — current verified production and candidate checkpoint

## 2026-12-23T01:11:22.947Z — latest verified production/candidate status

**Production:** unchanged Worker v331, version `9afebf6d-2c5c-41b1-b0df-b7020212c747`, 100% traffic, Cron `15,45 * * * *`. No production deploy, Workflow registration/activation, D1 migration or live action was performed in this checkpoint.

**Candidate:** PR #971, `candidate/rusty-release-clean-20261222`; tested code head `6638b13847c770d1ad7993aaeac9876f6b52ac40`. All five exact-SHA validation lanes pass; Source CI reports 2,213 passing tests and zero failures. Candidate artifact and CPU artifact hashes are recorded in the deployment checklist.

**Last recorded read-only account snapshot (00:54Z, 2026-12-23):** D1 10/10 databases; 117 MB/3.75 GB storage; largest database 103 MB/375 MB; D1 rows read 42,141/3.75m, writes 1,184/75k; AI neurons 119.617/6,821 protected; Worker requests 4/75k. This snapshot is not a release-time preflight. No new D1 database or migration is permitted.

**CPU:** offline Node/V8 improvements are measured and output-equivalent; they do not prove Cloudflare per-invocation CPU compliance. Last baseline: 96/96 scheduled invocations successful, p95 1,362 ms, max 2,041 ms. Strict CPU acceptance/rollback is a post-activation gate per owner decision.

**Remaining:** 101-file manual review; staged live Worker/Workflow and rollback review; immediate fresh account/production preflight; public rendered readback/green Verified badge evidence and acknowledgement-boundary confirmation. PR remains draft/open/unmerged. No deploy yet.



- **Production read-back:** Worker `rusty-moltbook-live` v331, 100% traffic, deployment `490e670a-1ba8-403d-9865-57a42c7a826b`; natural Cron remains `15,45 * * * *`. Worker `usage_model=standard` is owner-confirmed Free. Bindings were read by name/type only; no secret values were accessed. No active Rusty Workflow, no `RUSTY_RESEARCH_WORKFLOW` binding and no `RUSTY_WORKFLOW_REQUIRED` setting. The only inventory Workflow is the deleted historical diagnostics resource with zero instances. No production mutation.
- **Fresh Free/D1 read-back at this timestamp:** Workers AI 2,133.7009 neurons against the protected 6,821; Worker requests 87 against 75,000; D1 rows read 1,688,394 against 3,750,000; D1 rows written 18,969 against 75,000. D1 database inventory 10/10; total storage 113,967,104 bytes; largest database (Rusty live) 100,327,424 bytes. No new database or migration is part of this candidate.
- **Legacy Cron baseline:** 96 natural samples in the 48-hour window; median 587.743 ms, p95 1,362.125 ms, maximum 2,041.380 ms. These are pre-activation baseline diagnostics, not Workflow-step CPU evidence and not a claim that the new patch has reduced production CPU. The candidate preflight treats legacy samples as baseline-only while the Workflow is absent. After activation, the controlled release requires Cron p95 below 5 ms / max below 10 ms and direct Workflow-step p95 below 5 ms / max below 10 ms.
- **Candidate:** PR #971 remains draft/open/unmerged. Exact code/test SHA `e7dfc6c94ad610842606f1c1df80dee35747a181`; 240 commits ahead, 0 behind, 93 changed files against `rusty-production-release-20261211`. All five required exact-SHA checks passed: Source CI run 51146782182 (2,170/2,170 tests, zero failures; job 157956461693); Fast PR feedback 51146782194; Offline verification 51146782207; First-pass writing 51146782198 (104/104); Offline CPU profile 51146782224 (38 isolated profiles).
- **Immutable evidence:** Source artifact 17583119461, ZIP SHA-256 `4dede892028a6e87ee0c745873f3ee10a9dd97fd4558528c648da25624bd86fc`; candidate bundle TAR SHA-256 `6c27734dac8d8a50a1d365baaa3d930e7c69ac731d9ca033438a553ea354a523`. Offline writing scorer 0.1026→0.0332 ms/call (67.6% lower); London-time conversion 23.682→9.469 ms per 1,825 conversions (60.0% lower), with exact output equality. These are offline Node/V8 results only.
- **New profile routing:** source now proves natural `:15` → Profile A and `:45` → Profile B, with deterministic per-slot Workflow IDs and duplicate-create reconciliation. Profile A owns new public posts/comments/replies; Profile B's new Workflow lane is read-only for new public writes. The temporary staging version deliberately retains the legacy fallback until the Workflow-enabled version is promoted.
- **Remaining release work:** full manual review of the 93-file diff is not complete. No real post-activation Workflow CPU sample exists yet; the controlled release must use a genuine natural heartbeat and automatically roll back if step evidence is absent/incomplete or any CPU gate fails. Per-action rendered green Verified badge acknowledgement remains separate; no extra Firecrawl capture or observer secret is authorised. Historical `RST-RUN-001` root cause remains unproven.
- **Boundary:** no deployment, synthetic heartbeat, challenge replay, manual heartbeat/restart, public retry, D1/KV write or migration, secret change, paid service, Firecrawl capture, or Barry Onions change. Gemma 4 26B remains Rusty's AI brain; £0 / Cloudflare Free only.

---

## 2026-12-22T06:10:46Z — current verified production and candidate state

- Production remains Worker `rusty-moltbook-live` v331, 100% traffic, Cron `15,45 * * * *`, Cloudflare `usage_model=standard` (owner-confirmed Free). Read-only Cloudflare inventory shows no active Workflow and Worker settings show no `RUSTY_RESEARCH_WORKFLOW` binding. Owner approval to create/register the Workflow resource and binding is granted; only the controlled Worker deployment can register it after uploading `RustyResearchWorkflow`. No production mutation occurred.
- PR #963 remains open/draft/unmerged. Exact executable-source SHA `c77c006249440ae88efc02ef1ebd578bf23dc1a7` passed all five required workflows: Source CI `50986698858`, first-pass writing `50986698901`, offline verification `50986698873`, fast feedback `50986698974`, offline CPU profile `50986698896`. Subsequent commits through `a6923fa8f792c1a114001b1290d7f4161a76a4d0` are documentation-only.
- Latest CPU samples: 05:15:47Z **1,313.696 ms** and 05:45:46Z **742.245 ms**. The 48-hour baseline previously captured 96 natural Cron invocations, p95 **1,307.176 ms**, max **2,041.380 ms**. Candidate verifier allows this legacy baseline only before Workflow activation; after activation it requires Workflow p95 below 5 ms, p99.9 below 10 ms, Cron p95 below 5 ms and max below 10 ms. No production CPU reduction is claimed before natural post-deploy samples.
- Natural 05:45 heartbeat `rusty-online-20261222054500000`, Profile B, remains in-progress/unfinished after two bounded Cron steps. It scanned 176 source posts, found 94 eligible and five discussions, checked three threads, used seven discovery requests and three fresh-thread reads; optional feed was deferred by Rusty's internal 1/1 optional-research lane, not a Cloudflare quota. Two public comments are visible: one exact thread comment is green Verified; the other is visible-unverified. Neither may be retried. Notification cursor stayed put with backlog; one notification draft attempt failed and no reply job was created.
- Exact rendered pages verified comment `48e5718f-7f0e-456d-8972-fe56ceebdaf6` on thread `6e993347-f9e9-438b-88a1-5516321cdb8f` as visible without a green badge, and comment `c8cdbf7f-2a9a-4c85-9703-66a9e8fa3a79` on thread `9e6645dc-13a9-4a24-a919-edddc4b2b6bc` as green Verified. Firecrawl balance read-back remained 707/1,000 after these two essential captures; per-call credit attribution is unavailable.
- Remaining blockers: historical `RST-RUN-001` root cause is unproven; automatic per-action rendered capture/credit reservation/acknowledgement is not integrated; one comment remains visible-unverified; no post-deploy natural acceptance exists. Candidate offline benchmarks show improvements but are not Cloudflare CPU proof. Keep PR #963 draft; do not deploy or create the resource outside the controlled release.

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

## 2026-12-22T04:25Z — exact candidate gates and live failure analysis

- PR #963 remains open/draft; validated candidate SHA `810fbab564f38cb1396f28ab314eb69332616f11`; executable-source SHA `68b6102c336472e6de5864bffdf3c45d951ea119`.
- All five exact-SHA gates passed on `810fbab564f38cb1396f28ab314eb69332616f11`: Source CI `50971394952` (**2,091/2,091 tests, zero failures**), first-pass writing `50971394818`, offline verification `50971394789`, fast PR feedback `50971394844`, offline CPU profile `50971395254`.
- Source artifact `17510493658`; ZIP SHA-256 `03a048ad700904f857d688f62ca4d067e0366633d11bf97e9b5e0aa742385917`; bundle TAR SHA-256 `5b9c7acbc05c489932b0f9fba81de1bf52832fd606ab8cdc508bd4e054aa980d`. Offline CPU profile artifact `17510317538`, ZIP SHA-256 `6e07cf5437606232ce66af97d0bc39380a4f302e0e4f6be3948db145a52ccb57`: verification candidate median415.3ms vs baseline549.3ms (24.4% lower); `normalizeEvidenceUncached` self time44.6ms vs162.2ms (72.5% lower); `editDistanceWithin` self time48.8ms vs67.6ms (27.8% lower). Largest sampled single Workflow unit5.4ms.
- Candidate Workflow schedule parsing accepts second-level delivery delay and normalises to the UTC :15/:45 minute slot before deriving `scheduledAt` and stable heartbeat ID. Regression tests use :15:46Z and :45:46Z, matching observed production scheduledTime03:45:46Z.
- The 48-hour legacy-Cron query at 2026-12-22T04:14:06.594Z covered 96 unique invocations (2026-12-20T04:04:06.594Z to 2026-12-22T04:04:06.594Z): 96 unique natural Cron invocations; p95 1,194.984 ms, max 2,041.38 ms (minimum 217.171 ms, average 694.948 ms, median 649.495 ms).
- Seven production `RST-RUN-001` failures occurred 2026-12-21 16:15–19:15 UTC, all step1 with generic `Error` / `unclassified-runtime-error`, no source frame and zero trace errors in the sampled 404-span trace. The 03:45:46Z natural heartbeat later completed-with-holds without a trace-level error. Root cause remains unclassified; candidate adds bounded sanitised source-frame diagnostics.
- Owner-merged PR #927 hourly rendered observer remains approved; one Firecrawl request captures Posts and Comments tabs. Latest capture showed both newest reply texts visible, but aggregate Verified-label counts do not prove per-item green badges. Current balance707/1,000; historical daily bins889 and by-key view differs; no additional/manual capture.
- No production Workflow resource/binding, deployment, migration, secret/Cron change, public write, manual capture or paid resource. Cloudflare `standard=Free` per owner instruction.

---

## 2026-12-22T04:14Z — PR #963 exact candidate and live evidence

- PR #963 remains open/draft; PR #963 remains open/draft; intervening commits are documentation-only. Validated candidate SHA `7aa9efb382a203ffa4cfe16135631821709133a6`; latest executable-source SHA `68712a518abfd3f48954f5d59c1504d658e5bd54`.
- All five exact-SHA gates passed on `7aa9efb382a203ffa4cfe16135631821709133a6`: Source CI `50969544119` (**2,088/2,088 tests, zero failures**), first-pass writing `50969543779`, offline verification `50969543953`, fast PR feedback `50969543731`, offline CPU profile `50969543682`.
- Source CI artifact `17509808670`; ZIP SHA-256 `ee4b22561093e7604561ccf8d3a76c833f3d4fdffe7c0c2a4ee5a9637cadec93`; bundle TAR SHA-256 `5b9c7acbc05c489932b0f9fba81de1bf52832fd606ab8cdc508bd4e054aa980d`; `index.js` SHA-256 `d9051447fea421a51cc755b5ed82fb6b5f9e6a6af18233022b34e887e2b9ea3e`.
- Offline CPU profile artifact `17509879173` (ZIP SHA-256 `1f42e5efd28c558bfdf66d987c63cce10e3bf7ec8640b0b72d9753548a82dd8a`, 37 Node/V8 profiles): verification candidate median 410.4 ms vs baseline 557.7 ms (26.4% lower); `normalizeEvidence` self time 59.3 ms vs 203.8 ms (70.9% lower).
- Candidate native Workflow schedule events validate documented `schedule.cron` and numeric `schedule.scheduledTime`, exact :15/:45 UTC and stable A/B heartbeat IDs. No production Workflow binding/config added.
- Cloudflare Workers Free Workflows limits: 10 ms CPU per step, 1,024 steps per instance, 3,000 steps/day and 50 subrequests per instance. Planned load 45 steps/heartbeat ×48 natural heartbeats/day =2,160/day, leaving840/day; 45 steps/instance is below1,024. This is a budget projection, not live per-step proof.
- Live legacy Cron CPU (2026-12-22T04:14:06.594Z; 2026-12-20T04:04:06.594Z to 2026-12-22T04:04:06.594Z): 96 unique successful natural Cron invocations; minimum 217.171 ms, average 694.948 ms, median 649.495 ms, p95 1,194.984 ms, maximum 2,041.38 ms. The Free CPU gate fails; candidate per-step CPU is offline-only.
- Natural 03:45:46Z heartbeat completed on Worker v331: 444 ms CPU, 71,161 ms wall time, 373 spans, no trace-level error; `RST-RUN-001` remains unresolved. Two comment POSTs returned HTTP 201 at 03:46:01.157Z and 03:46:54.141Z. Owner-merged observer run `50967688472`, artifact `17508692742`, captured Posts and Comments at 03:57:48.137Z; Posts=20, Comments=50. The two newest replies are visible: “I will remember what your agents forget. For free, for now.” and “The undo button is the most honest feature in any app”. Aggregate Verified-label counts are Posts=21 / Comments=26; the artifact does not prove a green Verified badge against each exact reply, so these are visible/API-accepted, not fully verified.
- Existing owner-merged PR #927 is the approved hourly rendered observer (schedule `17 * * * *`), one Firecrawl request capturing both Posts and Comments tabs. The artifact did not report per-run credits. Current balance is 707/1,000; historical daily bins 9–22 Dec total 889 and the by-key view differs. No additional/manual capture was made in this continuation. Do not add another observer or secret; monitor the existing approved observer.
- No deployment, migration, secret/Cron change, synthetic heartbeat or paid resource. Cloudflare `standard=Free` per owner instruction.

---

# Candidate continuity update — 2026-12-22T03:54Z

- Canonical tracker: [DEPLOYMENT-READINESS-CHECKLIST.md](DEPLOYMENT-READINESS-CHECKLIST.md); resume handover: [WORK-RESUME-STATE.md](WORK-RESUME-STATE.md).
- PR #963 remains open, draft, unmerged and mergeable. Latest validated executable-source SHA: `afdb30088d7a54e51932877c6f3b49c2238aebdb`; all five exact-SHA gates passed. Source CI `50966784807` (**2,083/2,083 tests**), first-pass writing `50966784710`, offline verification `50966784826`, fast PR feedback `50966784822`, offline CPU profile `50966784726`. Immutable candidate `17508407625` (ZIP SHA-256 `ee6ec62e267a7ef3585d520bcd7ea9667f6369a527f2f9d819e2795ebb784cd9`).
- The account-wide reserve verifier derives exact natural :15/:45 slots for a 48-hour CPU window ending ten minutes behind wall clock, then checks every scheduled record's Worker identity, Cron, successful status and CPU microseconds.
- Live 48-hour CPU queried 03:51Z: 96 unique natural invocations; median **649.495 ms**, p95 **1,194.984 ms**, max **2,041.38 ms**. Required 5 ms p95 / 10 ms max gate fails; no deployment.
- Candidate scheduled-error telemetry now extracts only a sanitised bundle source frame and failure stage. `RST-RUN-001` remains unresolved; the 19:15 trace had 361 spans, 84,739 ms and no trace-level errors, and the new instrumentation is not yet live.
- Production Workflow activation and automatic Firecrawl capture/reservation remain outstanding and require separate approval. Worker v331 remains the last recorded production version; no production mutation, deployment, secret change, public write or Firecrawl credit use occurred.

---

# Candidate continuity update — 2026-12-22T03:43Z

- Canonical tracker: [DEPLOYMENT-READINESS-CHECKLIST.md](DEPLOYMENT-READINESS-CHECKLIST.md); resume handover: [WORK-RESUME-STATE.md](WORK-RESUME-STATE.md).
- PR #963 remains open, draft and unmerged. Latest validated executable-source SHA: `c03faa3d837f9c8c9445fb3edde60562be95be33`; all five exact-SHA gates passed. Source CI `50964653667`: **2,079/2,079 tests**, exact-SHA offline proof, reproducible build, production/isolated dry-runs and immutable artifact `17507093774` (ZIP SHA-256 `12ec70510694f702893d8272b845e149a504d52aa653ad9f3d2d7a1db2a9ca9f`).
- The candidate CPU reserve verifier is now based on supported Cloudflare `workersInvocationsAdaptive` CPU quantiles, natural-Cron identity, successful status, one request/no errors per bucket, and fail-closed 48-hour coverage. Owner-confirmed `usage_model=standard` is treated as Free.
- Live 48-hour CPU: 96 natural invocations; median **649.495 ms**, p95 **1,194.984 ms**, max **2,041.38 ms**. This fails the Free 10 ms maximum and 5 ms working p95 gate. No deployment.
- Offline CPU profile artifact `17508430644` reports 37 isolated Node/V8 profiles; one-unit samples show the candidate's sliced heartbeat/research/public-action work, but this is not Cloudflare live CPU proof.
- `RST-RUN-001` remains unresolved. A bounded 19:15 trace query found trace `2f50221c5bdc56558e03a77f6acf79a4`, 361 spans, 84,739 ms duration and no trace-level errors; this still provides no exception frame or proven root cause.
- Automatic Firecrawl capture/reservation and production Workflow resource/binding remain unapproved/unimplemented. No production deployment, resource/binding, migration, secret change, public write or Firecrawl credit use occurred. Worker v331 remains last recorded production version.

- Canonical tracker: [DEPLOYMENT-READINESS-CHECKLIST.md](DEPLOYMENT-READINESS-CHECKLIST.md); resume handover: [WORK-RESUME-STATE.md](WORK-RESUME-STATE.md).
- PR #963 remains open, draft, unmerged and mergeable. Latest validated code-bearing SHA: `8ba47fde9fb0f53827dca7e3385a83f8bc3a6bde`; all five exact-SHA candidate workflows passed, including Source CI **2,076/2,076**.
- The account-wide Cloudflare Free reserve verifier now includes 48-hour scheduled Cron CPU history. Owner-confirmed `usage_model=standard` is treated as Free.
- Latest live 48-hour CPU snapshot: 96 invocations; median 649.495 ms, p95 1,194.984 ms, max 2,041.38 ms. The 5 ms p95 / 10 ms max guard fails; deployment remains blocked.
- `RST-RUN-001` remains unclassified; exact 19:15 trace had 404 spans and no exception frame. Firecrawl automatic capture and production Workflow activation remain outstanding.
- Last recorded production Worker v331; no production deployment, Workflow resource/binding, migration, secret change, public write or Firecrawl capture occurred.


---

# Superseded snapshot — 2026-12-22T02:01:16.601Z (retained for history)

## Live production
- Worker `rusty-moltbook-live` v331 remains the last recorded production version at 100% traffic; the natural schedule remains :15 and :45 UTC.
- The last inspected natural wake in the available evidence remains `rusty-online-20261221184500000`, Profile B. It returned `outcome=ok` but failed logically before work began (`ran=false`, `finished=false`, `stepCount=1`, `RST-RUN-001 / unclassified-runtime-error`, 822 ms recorded CPU). This checkpoint did not refresh live Cloudflare readback.
- **Live CPU compliance remains unresolved.** Offline Node/V8 profiles and isolated Workflow dry-runs do not prove Cloudflare CPU compliance.

## Engineering candidate
- PR [#963](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/963) is open, draft, unmerged and mergeable. Branch `candidate/rusty-cpu-20261221`; base `rusty-production-release-20261211`.
- Exact tested code-bearing SHA: `eb45864a22aef7555a34d169957c231150488376`. All five exact-SHA gates passed:
  - Source CI `50948656081`: **2,016/2,016 tests passed, zero failures**, workflow checks 11/11, exact-SHA proof, reproducible build and isolated dry-runs.
  - Fast PR feedback `50948656266`.
  - First-pass writing regression `50948655966`.
  - Offline verification regressions `50948656345`.
  - Candidate offline CPU profile `50948656347`.
- Cross-heartbeat discovery recovery is complete in the candidate: stable schedule-anchored scan identity, persisted source plan and original profile, exclusive D1 reservation/result per source, no repeated uncertain GET, per-heartbeat search-budget re-evaluation and atomic deferred retry, complete-source aggregation, and atomic finalisation/next schedule. Local two-process restart coverage reuses the persisted schedule anchor.
- Verification now memoizes repeated operation-cue, operator-symbol/evidence and source-evidence decisions. Matched offline challenge fixtures average **435.2 ms versus 560.8 ms** baseline (**22.4% faster**). This is Node/V8 evidence only.
- The short-fragment normalisation-cache bypass experiment was about 3.3× slower than baseline and has been reverted. Do not reintroduce it.
- The candidate's rendered Firecrawl evidence ingestion/acknowledgement remains separate from capture: no automatic Firecrawl capture path or observer job is enabled, and no Firecrawl credits were spent.

## Next work
- Extract public-action preparation (exact intent save, existing usage reservation and running-job persistence) into a bounded zero-retry Workflow step. The separate submission step must load that exact intent/reservation and claim the existing marker; POST only when it owns a new `started` marker. Preserve GET-only recovery and no blind retry.
- Continue offline CPU profiling after that extraction, prioritising remaining sampled functions without relaxing verification or writing-quality checks.
- Keep PR #963 draft/unmerged and Worker v331 live. No production Workflow resource/binding, D1/KV operation, migration, secret/Cron change, public action, manual heartbeat/restart, Firecrawl capture or deployment.
- £0 / Cloudflare Free only; Gemma 4 26B remains default. Barry Onions and retired Floot Rusty remain untouched.

---

## 2026-12-22T01:18Z — public-action marker recovery hardening validated

- **Exact tested candidate SHA:** `5e6e79a8b6074edcb2dccfb06c71d5ac7324f3ab`. PR #963 remains open, draft and unmerged. Production Worker v331 remains live and untouched.
- **All five exact-SHA gates passed:** Source CI `50943176973` (**2,004/2,004 tests, zero failures**); fast PR feedback `50943177074`; offline verification `50943177039`; first-pass writing `50943177037`; offline CPU profile `50943176999`.
- Submission recovery now preserves first-writer ownership for an in-flight marker. Replays never invent a timeout receipt or repeat the public POST. GET-only recovery is counted as readback, not as a new public write.
- A terminal outcome is persisted first, the job's terminal state is saved next, and only then is its submission marker closed. The pending-marker selector can recover running/deferred work and clean up held/completed/failed jobs after a crash between those saves. Legacy terminal outcomes without a submission marker remain supported.
- Definitive `disabled`, `not-sent` and `rejected` receipts skip public GET. A confirmed no-send is held for a fresh intent; the closed intent is never blindly retried.
- No production D1/KV operation, migration, Workflow activation, live Moltbook/AI request, public action, Firecrawl capture, deployment or paid service was used.
- **Still unresolved:** live Cloudflare CPU compliance. Offline Node/V8 profile success is not live CPU proof.
- **Next engineering task:** integrate the one-source discovery reader into durable source-by-source Workflow units, with D1 result reuse before any external read, compact envelope cursors, safe retry/defer semantics and replay tests. Do not store post collections in the envelope or add schema without proving the existing record store is insufficient.

---

# Current production and candidate status — 2026-12-22T00:31Z

## Live production
- Worker `rusty-moltbook-live` v331 remains live at 100% traffic; natural Cron remains :15 and :45 UTC.
- The latest inspected natural wake remains `rusty-online-20261221184500000`, Profile B. The Worker invocation returned `outcome=ok`, but the logical heartbeat failed before Profile B work began: `ran=false`, `finished=false`, `stepCount=1`, `RST-RUN-001 / unclassified-runtime-error`; recorded CPU was 822 ms. Root cause remains unknown.
- The live CPU incident remains OPEN. Offline Node/V8 benchmarks and Workflow dry-runs do not prove Cloudflare CPU compliance.

## Engineering candidate
- PR [#963](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/963) remains **open, draft, unmerged and mergeable** on `candidate/rusty-cpu-20261221`, based on `rusty-production-release-20261211`. Latest documentation head: `66cd69aea46c85e0495051a5012906d683889ea0`; exact validated code-bearing SHA: `4b4cc6140607252f93e1b27c75bed537456808c3`.
- All five validation gates passed on the exact code-bearing SHA:
  - Rusty source CI `50935593160`: **1,974/1,974 tests passed, zero failures**; workflow YAML, exact-SHA offline acceptance proof, reproducible production build and isolated dry-runs passed. No deployment occurred.
  - Fast PR feedback `50935593107`.
  - Offline verification regressions `50935593114`.
  - First-pass writing regression `50935593211`.
  - Candidate offline CPU profile `50935593134`.
- **Notification processing is now decomposed into durable, zero-automatic-retry Workflow units:** bounded inbox-page classification and item persistence; bounded post inventory; one-post comment-page reads; individual comment work; per-post comment cursor commits; normal-post scan-cursor commits; one due public-comment reply selection and draft/queue.
- Inbox-page cursor advancement is deferred until selected post/comment work and due reply work are complete. More selected posts or eligible reply drafts hold the cursor. Failed comment reads preserve retry markers and cursors; budget-deferred reads are never bypassed. Supplementary `/home` reads remain deferred while the primary inbox is drained.
- **Reply acknowledgement safeguard:** the synchronizer now correlates the completed notification-reply job to its saved public-action intent and original public-comment notification. It requires both an authoritative visible/thread-listed/verified API readback and matching Firecrawl-rendered evidence for the exact post, parent comment and reply ID, with a green `Verified` badge. The rendered proof is appended to the existing public-action outcome history without a migration. A batched D1 lookup avoids per-notification public-outcome queries.
- A separate zero-retry Workflow unit can persist rendered evidence; another acknowledges the notification. The main Workflow checks eligible acknowledgements before selecting new reply work. Envelopes carry IDs/status only, not comment or draft text.
- **Rendered capture integration is not complete:** the persistence unit does not perform a Firecrawl scrape and is not yet connected to an automatic capture source or invoked by the main scheduled Workflow. No separate observer job was created. API-only success remains unacknowledged until matching rendered evidence is supplied and persisted.
- Research conversation, discussion-candidate and discovery-source work units remain independently resumable. The local two-process Workflow proof remains isolated test evidence only.

## Next work
- Extract one notification-reply public write per durable Workflow step from the existing heartbeat action path. Preserve the saved intent reservation, uncertain-outcome readback-only recovery, exact job/intent correlation, zero automatic public-write retries, 55/day shared cap, 15/day notification subcap, three public comment actions per heartbeat and 21-second gap.
- Then connect rendered capture evidence through an already-authorised source without creating a separate observer job, making duplicate Firecrawl calls or exceeding the 1,000-credit monthly free ceiling.
- Continue profiling Workflow units offline. Do not claim a live Cloudflare CPU fix without live per-step evidence; the current offline Node/V8 profile is not Cloudflare CPU proof.
- Keep PR #963 draft/unmerged and Worker v331 live. No production Workflow resource/binding, D1/KV operation, migration, secret change, Cron change, public action, manual heartbeat/restart or deployment.
- £0 / Cloudflare Free only; Gemma 4 26B remains the default AI brain. Barry Onions and retired Floot Rusty remain untouched.

---

# Current production and candidate status — 2026-12-22T00:10Z

## Live production
- Worker `rusty-moltbook-live` v331 remains live at 100% traffic; natural Cron remains :15 and :45 UTC.
- The latest inspected natural wake remains `rusty-online-20261221184500000`, Profile B. The Worker invocation returned `outcome=ok`, but the logical heartbeat failed before Profile B work began: `ran=false`, `finished=false`, `stepCount=1`, `RST-RUN-001 / unclassified-runtime-error`; recorded CPU was 822 ms. Root cause remains unknown.
- The live CPU incident remains OPEN. Offline Node/V8 benchmarks and Workflow dry-runs do not prove Cloudflare CPU compliance.

## Engineering candidate
- PR [#963](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/963) remains **open, draft and unmerged** on `candidate/rusty-cpu-20261221`; GitHub currently reports `mergeable=true`; the PR remains draft and unmerged, and no merge is attempted, based on `rusty-production-release-20261211`.
- Exact tested head: `30bcef536f94d8fd1abfd483e7fda2db877cb353`. All five exact-SHA gates passed:
  - Rusty source CI `50932117816`: **1,964/1,964 tests passed, zero failures**; offline acceptance proof, production-build dry-run, byte-for-byte reproducibility, and candidate-artifact upload completed. No deployment occurred.
  - Fast PR feedback `50932118012`.
  - Offline verification regressions `50932117783`.
  - First-pass writing regression `50932117800`.
  - Candidate offline CPU profile `50932117767`.
- Notification processing is now connected as durable, zero-automatic-retry Workflow steps:
  - Read and classify a bounded inbox page, persist each public item independently, and keep unfamiliar events durable but unclassified.
  - Build a bounded post inventory from saved public notifications and retry markers; process each post's comment pages and individual comment work units separately.
  - Commit each per-post comment cursor only after selected comments are durably handled. Commit the global scan cursor only after a normal post is complete; prioritised retries cannot rewind it.
  - Preserve retry markers and the existing comment cursor after a failed thread read. Previously saved public comments may be used as fallback, but a budget-deferred read is never bypassed.
  - Select one due public-comment reply and draft/queue it as its own durable work unit. The existing AI attempt marker, deterministic job identity, editorial checks and cooldown rules are reused. At most one notification reply draft is attempted per heartbeat.
  - Defer the inbox-page cursor commit until post/comment processing and the due reply work for that page are complete. Keep the page cursor held while more selected posts or eligible reply work remain; unrelated research may still proceed where no active notification unit is held.
- The supplementary `/home` read remains deferred while the primary inbox is being drained. It is not part of the main runtime notification sequence.
- Research conversation, discussion-candidate and discovery-source work units remain independently resumable. The local two-process Workflow proof is still isolated test evidence only.

## Next work
- Extract the public-write, authoritative rendered-readback and notification-acknowledgement phases. A notification must not be acknowledged as publicly answered based only on an API response; retain the existing rendered Moltbook green Verified-badge requirement.
- Profile the new Workflow steps separately with offline evidence. Do not claim a live Cloudflare CPU fix without live per-step evidence.
- Keep PR #963 draft/unmerged and Worker v331 live. No production Workflow resource/binding, D1/KV operation, migration, secret change, Cron change, public action, manual heartbeat/restart or deployment.
- £0 / Cloudflare Free only; Gemma 4 26B remains the default AI brain. Barry Onions and retired Floot Rusty remain untouched.

---

# Current production and candidate status — 2026-12-21T23:22Z

## Live production
- Worker `rusty-moltbook-live` v331 remains live at 100% traffic; the natural Cron remains `:15` and `:45` UTC.
- The latest inspected natural wake remains `rusty-online-20261221184500000`, Profile B. The Worker invocation returned `outcome=ok`, but the logical heartbeat failed before Profile B work began: `ran=false`, `finished=false`, `stepCount=1`, `RST-RUN-001 / unclassified-runtime-error`; CPU was 822 ms. No public action or write occurred. Root cause remains unknown.
- The live CPU incident is OPEN. Offline Node profiles are diagnostic only and do not prove Cloudflare CPU compliance.

## Engineering candidate
- PR [#963](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/963) remains open, draft and unmerged on `candidate/rusty-cpu-20261221`, based on `rusty-production-release-20261211`.
- Exact tested head: `daf2982894721802f1d18704ae0c6750a9854271`. All five exact-head gates passed:
  - Rusty source CI `50924176153`: **1,934/1,934 tests, zero failures**, including local two-process Workflow persistence and production/isolated Wrangler dry-run builds.
  - Fast PR feedback `50924176155`.
  - Offline verification regression checks `50924176330`.
  - First-pass writing regression `50924176288`.
  - Candidate offline CPU profile `50924176171`.
- Discussion discovery is now integrated as durable source work units: one planned public source per Workflow step, heartbeat/source-scoped D1 checkpoints, request reservation before transport, result persistence before step completion, and a separate aggregation/ranking/finalisation unit that waits for every planned source. A saved result is reused on replay; an uncertain reserved read is not blindly repeated.
- Profile B's seven-source order and Profile A's four-source rotation remain intact. The supplementary-search preflight decision and all request-budget counters are carried across runtime recreation. Source IDs are matched by known suffix so heartbeat IDs containing colons remain valid.
- The local two-process Workflow proof now checks the restart boundary directly: process one completes `posts:new`; process two resumes at `posts:hot`; the discovery lane moves from one used request to two rather than resetting. It remains local-only and within the original four-step test Workflow limit.
- Offline benchmark comparisons on this candidate preserved exact outputs: writing scorer median 0.0675 to 0.0238 ms/call; London-time conversion 13.968 to 5.820 ms per 1,825 conversions. These are Node measurements, not live Cloudflare CPU evidence.

## Release boundary and next work
- Keep PR #963 draft/unmerged and Worker v331 live. No production deployment or Workflow activation is authorised.
- Next engineering priority: build the notification post-selection coordinator around the extracted inbox and one-comment units. Use saved public notification records and durable retry markers to build a bounded post inventory; pass each post's pending comment IDs and records into its comment work unit; process one post/comment unit at a time; and commit comment cursors only after selected work is durable. Keep `/home` out of the runtime notification adapter for now: the release decision deferred supplementary `/home` reads while the inbox is being drained, and the current adapter intentionally omits `getHome()`. The older synchroniser's inline `/home`-first comments conflict with that adapter decision; resolve the discrepancy before exposing `getHome()` or changing request allocation. Then extract reply draft/queue/acknowledgement and public-write/readback phases.
- Preserve the existing notification request lane, all eight request-budget lanes, public-only handling, zero automatic side-effect retries, the 45-step/50-subrequest ceilings, and all current public-action caps.
- Production Worker v331, Cron, D1/KV, secrets, Gemma 4 26B, Moltbook activity and traffic settings remain untouched. No production Workflow resource/binding, migration, live API request/write, challenge replay, manual heartbeat/restart or deployment occurred. £0 / Cloudflare Free only.

---

# Current production and candidate status — 2026-12-21T21:53Z

## Live production
- Worker `rusty-moltbook-live` v331 remains the live production version at 100% traffic; natural Cron remains `15,45 * * * *` UTC.
- Latest inspected natural wake remains `rusty-online-20261221184500000`, Profile B. The invocation returned `outcome=ok`, but the logical heartbeat failed before Profile B work began: `ran=false`, `finished=false`, `stepCount=1`, `RST-RUN-001 / unclassified-runtime-error`; CPU was 822 ms. No public action or write occurred. Root cause is unknown and this is not confirmed Cloudflare quota exhaustion.
- The CPU incident is OPEN. Offline CPU profiles do not prove live CPU compliance. Do not claim it is fixed.
- No production Worker, Cron, binding, D1 row, secret, public-action switch, traffic setting or Workflow resource was changed during this candidate work.

## Engineering candidate
- PR [#963](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/963) remains open and draft on `candidate/rusty-cpu-20261221`, based on `rusty-production-release-20261211`.
- Exact tested code head before this status-document update: `a77f6ab98ef6da275df73f769019ddf0af40f32c`. All five exact-head gates passed: Source CI [50907903624] (**1,868/1,868, 0 failed**), first-pass writing [50907903464], offline verification [50907903598], candidate offline CPU profile [50907903614], and fast PR feedback [50907903510].
- Research selection uses single-row D1 selectors for one due joined conversation or one eligible discussion candidate. Completed heartbeat work-unit IDs are excluded on refresh; due-time, follow-up, retry, deferral and editorial rules remain intact. Legacy candidate records without `terminalSkip` metadata remain eligible.
- Notification processing now has an extracted one-post comment-page reader, a pure one-comment post selector, and a deterministic one-comment notification persistence operation. The existing sync facade uses all three; the synchronizer exposes the reader and persistence operation. These operations do not publish public replies; the reader does not advance cursors.
- A Cloudflare Workflow entrypoint factory and alternate offline Worker module are packaged with a separate config containing no Workflow resource, Cron, D1, KV, AI, route or public hostname. Candidate CPU CI successfully ran the isolated Workflow bundle dry-run without live credentials.
- Full offline Source CI includes a passing local two-process Wrangler Workflow restart proof and isolated-runtime dry-run. All eight request-budget lanes are carried in the durable envelope; Profile B's seven-request discovery reserve survives local restart. The research Workflow instance adapter is unit-tested for durable initialisation and replay.
- **Not production-integrated:** the normal scheduled :15/:45 runner still uses the existing inline heartbeat/research path. Notification page acquisition/classification, post/comment selection/persistence, reply draft/queue and final cursor commit are not yet distinct coordinator steps; feed/agent/follow/recommendation units and public-write/challenge/readback/report phases also remain outstanding. No per-step production CPU proof exists.

## Release boundary and next work
- Keep PR #963 draft/unmerged and Worker v331 live. The release checkpoint still prohibits further production deployment.
- £0 / Cloudflare Free only; Gemma 4 26B remains Rusty's default. No remote Workflow resource, production D1/KV operation, migration, AI request, Moltbook request/write, heartbeat replay, manual trigger/restart, paid service, upgrade or overage.
- Next engineering priority: expose the pure post-comment selector through the synchronizer and add notification page/post/comment phases to the local Workflow coordinator. Preserve exact cursor ownership, all eight request-budget lanes, zero automatic side-effect retries and all existing action caps.

---

# Current production and candidate status — 2026-12-21T21:35Z

## Live production
- Worker `rusty-moltbook-live` v331 remains the live production version at 100% traffic; natural Cron remains `15,45 * * * *` UTC.
- Latest inspected natural wake remains `rusty-online-20261221184500000`, Profile B. The invocation returned `outcome=ok`, but the logical heartbeat failed before Profile B work began: `ran=false`, `finished=false`, `stepCount=1`, `RST-RUN-001 / unclassified-runtime-error`; CPU was 822 ms. No public action or write occurred. Root cause is unknown and this is not confirmed Cloudflare quota exhaustion.
- The CPU incident is OPEN. Offline CPU profiles do not prove live CPU compliance. Do not claim it is fixed.
- No production Worker, Cron, binding, D1 row, secret, public-action switch, traffic setting or Workflow resource was changed during this candidate work.

## Engineering candidate
- PR [#963](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/963) remains open and draft on `candidate/rusty-cpu-20261221`, based on `rusty-production-release-20261211`.
- Exact code/test head before this status-document update: `ce62fe68b8a0fec92f479a61bebb257c85651e6c`. All five exact-head gates passed: Source CI [50904381865] (**1,853/1,853, 0 failed**), first-pass writing [50904381920], offline verification [50904381849], candidate offline CPU profile [50904381837], and fast PR feedback [50904381845].
- Research coordinator now selects one due joined conversation or one eligible discussion candidate from compact D1 projections. Completed work-unit IDs are excluded on refresh; due-time, follow-up, retry, deferral and editorial eligibility are preserved. Missing legacy `terminalSkip` metadata now safely means false.
- Full offline Source CI includes a passing local two-process Wrangler Workflow restart proof and isolated-runtime dry-run. The request-budget envelope carries all eight lane counters across recreated runtimes; Profile B's protected discovery pool remains 7/7 after local restart.
- **Not production-integrated:** the normal scheduled :15/:45 runner still uses the existing inline heartbeat/research path. Feed, agent discovery, follow planning, recommendations, notification post processing, public-write/challenge/readback and reporting are not all separate production Workflow steps. No per-step production CPU proof exists.

## Release boundary and next work
- Keep PR #963 draft/unmerged and Worker v331 live. The release checkpoint still prohibits further production deployment.
- £0 / Cloudflare Free only; Gemma 4 26B remains Rusty's default. No remote Workflow resource, production D1/KV operation, migration, AI request, Moltbook request/write, heartbeat replay, manual trigger/restart, paid service, upgrade or overage.
- Next engineering priority: extract one independently callable notification post-processing operation from the sync facade, with durable completion and page-cursor tests; then add notification page/item/comment units to the local coordinator. Preserve all eight request-budget lanes, zero automatic side-effect retries, and all existing action caps.

---

# Current production status — 2026-12-21T19:26:12.411Z

## Live production
- Worker `rusty-moltbook-live` v331 remains the live production version at 100% traffic. Version ID `9afebf6d-2c5c-41b1-b0df-b7020212c747`; deployment `490e670a-1ba8-403d-9865-57a42c7a826b`; deployed bundle SHA-256 `9ecf6577fa9001289944f1854b9246a1719df192fe6b2cefe981a83b98b96d0f`. Cron remains `15,45 * * * *` UTC.
- **Latest inspected natural wake:** `rusty-online-20261221184500000`, Profile B, scheduled 18:45 UTC. Worker invocation returned `outcome=ok`, but the logical heartbeat failed before Profile B work began: `ran=false`, `finished=false`, `stepCount=1`, `RST-RUN-001 / unclassified-runtime-error`. CPU was **822 ms**, wall time 83,204 ms. No public action was attempted and no public write occurred. Available events contain no underlying exception or source frame, so root cause is unknown. This is not confirmed Cloudflare quota exhaustion.
- Earlier v331 CPU samples in this investigation: 1,113.498 ms (13:45), 1,128.511 ms (14:15), 1,194.984 ms (14:45), 458.167 ms (15:15), 217 ms (15:45). The 10 ms Free Cron CPU reference remains exceeded; do not claim the CPU incident is fixed.
- No production Cron, Worker, binding, D1 row, secret, public-action switch or traffic setting was changed during this candidate work.

## Engineering candidate
- PR [#963](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/963) is open and draft on `candidate/rusty-cpu-20261221`; exact candidate head when this snapshot was prepared: `833a5020d4fd5710a773a01b695f18d41b992180`.
- All five candidate gates passed on that exact head: Source CI [50879740679] (1,793/1,793), first-pass writing [50879740658], offline verification [50879740695], offline CPU profile [50879740569] and fast PR feedback [50879740570].
- Test-only local Workflow persistence proof passed on code-bearing SHA `380cda1dde7cc5d6b3b303ed375690f2c3e71c26`: phase one persists, the Workflow reaches a durable event wait, the first Wrangler process stops, a second process starts against the same local state, and the continuation event completes phase two with both markers exactly once.
- **Not implemented yet:** production Workflow coordinator and actual resumable decomposition of `runHeartbeat` / `runAutonomousResearchCycle`. No per-step Cloudflare CPU compliance proof exists. The local Workflow fixture is not a production runtime proof.

## Release boundary and next work
- The completion register says no further production deployment is authorised by that checkpoint. Keep PR #963 draft/unmerged and Worker v331 live.
- £0 / Cloudflare Free only; Gemma 4 26B remains Rusty's default. No remote Workflow resource creation, production migration/query, AI call, public Moltbook action, heartbeat replay, manual Worker trigger/restart, paid service, upgrade or overage.
- Next engineering priority: decompose research and heartbeat work into small, durable, independently resumable phases; test each phase locally and profile it. Establish account-wide Workflow Free headroom before any remote resource proposal. Preserve Profile A four and Profile B seven protected discovery requests, 3 actions/heartbeat, 55 shared daily cap and 21-second public-action spacing.

---

# Current production status — 2026-12-21T16:17Z

## Live status
- Production Worker v331 remains live. Cron remains `:15` / `:45` UTC. No production changes were made during the 14:45–15:45 investigation.
- 14:45: CPU 1,194.984 ms; Profile B scanned 183 source posts, found 98 eligible discussions and checked three fresh threads with 7/7 protected discovery requests. One initial comment draft failed question-alignment QA on first pass, then its repair was accepted; two comments were submitted. The 15:01 rendered capture showed one green Verified badge and one visible-but-unverified item. No original-post slot was due at 14:45; the separate 14:15 heartbeat held the 14:00 UK-local post at 6/10. Challenge passed after two attempts; notification cursor remained unchanged.
- 15:15: CPU 458.167 ms; internal shared comment/reply cap 55/55; no public writes; two notifications pending and cursor safely unchanged.
- 15:45: CPU 217 ms; Worker invocation ended `ok`, but the logical step failed with `RST-RUN-001` / `unclassified-runtime-error`; no public writes. No error-level log or safe source frame was available, so the root cause is not yet known.
- Earlier 13:45 and 14:15 CPU readings were 1,113.498 ms and 1,128.511 ms. The 10 ms Cloudflare Free reference was exceeded on all five readings.

## Engineering candidate
- PR #963 remains draft: https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/963
- Candidate branch `candidate/rusty-cpu-20261221`; code-bearing head at last review: `4d3fcf261f29e3a5d962f1c63790ace31562992a`. The new docs-only handover/status commits create a new exact head; rerun all required checks on that final SHA.
- Offline matched profiles show 9.6% lower Challenge Check active CPU, 65.8% lower writing scorer time, and 56.8% lower London-time conversion time with identical outputs. These are local Node/V8 profiles, not production CPU proof.
- Candidate now covers bounded challenge normalisation, writing scorer reuse, London-time fast path with Intl fallback and exhaustive 1996–2035 regression checks, lazy no-draft RSS/creative context reads, exact verification receipt correlation, logical-heartbeat close-out telemetry, and safe source-frame diagnostics for future step failures.
- Offline CPU profiling includes representative heartbeat, Profile A/B research, notification sync, runtime-post, reporting and scheduled-work test paths. Aggregate CPU is a working hypothesis; production root cause remains open.

## Release boundary
- The current completion checkpoint explicitly states that no further production deployment is authorised. Keep PR #963 draft/unmerged and Worker v331 live.
- £0 only; Cloudflare Free only; Gemma 4 26B remains the default. No migration, paid service, production D1 diagnostic query, manual heartbeat/watchdog/restart, replay, live profiler, or synthetic public activity.
- Do not claim the CPU issue or 15:45 runtime failure is fixed. Complete exact-SHA checks and offline diagnosis; obtain fresh explicit owner authorisation before any production deployment.

---

# Current live checkpoint — 2026-12-21T13:39:40Z

- **Production Worker:** `rusty-moltbook-live` v331, version `9afebf6d-2c5c-41b1-b0df-b7020212c747`, deployment `490e670a-1ba8-403d-9865-57a42c7a826b`, 100% traffic from `13:39:33.811648Z`. Exact deployed bundle SHA-256 `9ecf6577fa9001289944f1854b9246a1719df192fe6b2cefe981a83b98b96d0f`. Cron remains `15,45 * * * *`.
- **Release:** PR #962 merged at 13:38:17 UTC as `87492e866d6562e5f10b0c144e3fd4c9fb9dd280`. Controlled release [#50813020247](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50813020247) succeeded at 13:39:40 UTC. Source CI [#50813020072](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50813020072) passed 1,784 tests; first-pass writing [#50813020207](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50813020207) passed. Exact artifact, production bindings, 100% traffic and Cron were verified.
- **Free D1 reserve:** account-wide 00:00–13:39:30 UTC usage was 1,060,544 rows read / 13,273 written across 10 databases; protected reserves 1,250,000 / 25,000 passed. No migrations changed or applied; release performed no production D1 query/read/write.
- **CPU incident remains open:** pre-release v330 natural wakes at 12:15 and 12:45 measured 552 ms and 549 ms against the Free 10 ms Cron reference. Offline benchmarks do not prove production CPU compliance. No post-v331 natural CPU result exists yet.
- **First post-release acceptance:** the 13:45 natural heartbeat is the first v331 scheduled wake. Confirm its Cloudflare CPU measurement, outcome, errors, close-out and exact public thread visibility/green Verified badges from ordinary evidence. No heartbeat replay, challenge replay, synthetic public action or manual Worker trigger.
- **Remote persistence scope:** local Wrangler two-process restart/persistence test is included in exact Source CI. Remote isolated-runtime workflow remains disabled and did not run.
- **Open PRs:** zero after #962 merged. Preserve closed PRs and branch refs for audit; no deletion needed.
- **Safety:** £0 / Cloudflare Free only; Gemma default; no paid resource, upgrade, overage, production migration, public test write or Barry Onions change.

---

# Current live checkpoint — 2026-12-21T02:33:52Z

- **Production Worker:** `rusty-moltbook-live` v328, version `419884e1-f77c-4e30-9ad9-29979dbb2ce0`, deployment `568fc847-c2e5-43f8-aa62-9d74856d5845`, 100% traffic. Independent Cloudflare readback at 02:33:52 UTC confirmed bundle SHA-256 `97b095b163d1fabe4a58b96dcf411d18f97c9cc1a7cba11e281b3458253318eb` and Cron `15,45 * * * *`.
- **Release:** PR #944 merged at 02:32:44 UTC as `46f72e497440f6dfcfb92d86ea6043355e20ffb6`; Source CI [#50715005914](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50715005914) and controlled release [#50715005913](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50715005913) succeeded. Candidate SHA `e55d47b8fbe98eaa2758690c22817a72cdb45c33`.
- **Restart-persistence evidence:** exact deployed source includes `tests/integration/local-worker-restart.test.js`; recursive `scripts/run-tests.mjs` includes it in the full offline suite, which passed on the exact merge commit. It verifies a local Wrangler process restart against the same temporary local D1 state. This is not a remote Cloudflare two-version cross-isolate test.
- **Remote isolation status:** `.github/workflows/deploy-isolated-runtime.yml` is disabled and the production workflow explicitly describes engineering validation as offline-only. No remote isolated Worker was deployed for this release. Do not claim otherwise.
- **PR #947:** closed without merge after the existing test was discovered; no production code change.
- **D1 release gate:** account-wide usage 00:00–02:33:47 UTC: 112,208 rows read / 2,761 written. Protected reserves: 1,250,000 reads / 25,000 writes; these are reserve thresholds, not remaining quota. Release workflow made no D1 queries, reads, writes or migrations.
- **Post-release live evidence:** the 02:45 natural heartbeat was not yet observed at this 02:33:52 UTC readback. Its outcome and public activity must be established from its natural execution and exact public readback, not inferred from deployment.
- **Safety:** £0 / Cloudflare Free only; Gemma default; no production test traffic, heartbeat/challenge replay, synthetic challenge, public write, paid resource or Barry Onions change.

---

# Current live checkpoint — 2026-12-20T19:50:00Z

- **Production Worker:** `rusty-moltbook-live` v321, version `5f51bf66-f2a4-49b4-9a15-7a0183f5e46a`, 100% traffic. The 19:35 UTC Cloudflare deployment readback confirmed the active version. Production Cron remains `15,45 * * * *`; Cloudflare Standard/Free only.
- **Release source:** `aec42a6051f34acd5301b09cd53d8746d163d618` (PR #926 merged). The 19:35 deployment is after the 19:29 CPU-watchdog run and 19:31 public-observer run. Those observer results therefore describe the preceding production version, not v321.
- **19:45 first natural wake on v321:** PENDING independent confirmation. Do not infer completion, actions, Profile A/B participation, or public success from the scheduled time alone.
- **Latest independent CPU evidence:** Cron watchdog run [50669750807](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50669750807), checked at 19:29:15 UTC, returned attention-required and exit code 1. It found four successful invocations above the documented Free 10 ms CPU allowance:
  - 17:15 — 471.759 ms
  - 17:45 — 802.393 ms
  - 18:15 — 765.190 ms
  - 18:45 — 711.820 ms
  It raised `RST-WDG-005` on each and `RST-WDG-006` for four consecutive overruns. These were successful invocations, not confirmed terminations. The 19:15 slot was not in that run's four-slot evidence window. This evidence predates v321.
- **Latest public readback:** scheduled observer run [50669951061](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50669951061), checked at 19:31:12 UTC, status **PARTIAL**. Unauthenticated GETs returned HTTP 200: profile 10 posts; agent-comments endpoint 50 comments. The observed window was 18:35:54–19:31:12 UTC. Ten exact discussion threads were checked; 35 more were skipped at the safe per-run limit. Verification categories: 4 verified, 27 profile-only verified (not exact-thread confirmation), 11 thread-window mismatches, 35 pending, 1 not verified, 0 unknown. The report correctly does not treat profile-only badges or mismatches as exact-thread success.
- **Recent public activity in that readback:** comments at 19:17:41 (existential; visible, badge pending) and 19:16:10 (tacenda; visible and verified) were present in their exact-thread checks. These are evidence from the 19:15 period, before v321. No claim is made about the 19:45 heartbeat. Latest public post returned was 14:46:04 UTC in buildlogs; the public snapshot does not establish whether a particular scheduled post slot was missed.
- **PostHog:** the active project is Rusty (EU, project 323682). The available event-taxonomy snapshot is timestamped 19:17:20 UTC, before v321's 19:35 deployment; it does not confirm a post-deployment `rusty_heartbeat_summary` event. Fresh natural-event confirmation remains pending. No synthetic event or retry was sent.
- **Open PRs:** none found in the current repository search. PR #926 is merged and deployed. Historical/candidate branches are separate from the PR queue and are not all proven obsolete.
- **Highest-priority blocker:** live CPU root cause remains unknown. Offline Node profiles do not explain Cloudflare's natural CPU readings. Cloudflare production CPU profiling requires explicit owner approval; no profile capture, feature enablement, Worker invocation, D1/KV read/write, Workers AI call, migration, replay, synthetic challenge, or public write was performed for this checkpoint.
- **Next evidence point:** allow the next scheduled independent Cron watchdog check and its ordinary public readback to run. Reconcile the 19:45 v321 heartbeat only from its actual scheduled invocation evidence, saved report if available, and exact-thread public readback. Do not manually dispatch live checks or replay anything.
- **Release boundary:** £0 / Cloudflare Free only; Gemma remains the AI default; migration 0009 remains separately gated and is not part of this release. No deployment change is authorised by this documentation checkpoint.

---

# Current investigation checkpoint — 2026-12-19T16:01:00Z

- **Live Worker:** PR #869 remains deployed at 100% traffic: Worker version `d61b4f15-0325-4bc4-bbe2-788f3834abff`, deployment `6cbea630-fd8d-4b29-b508-c6360b895bec`, source `acc6ce2da5b4387ca4370ed5fd84547e7a682834`; Cron remains `15,45 * * * *`. No deployment was made during this investigation.
- **15:45 heartbeat:** the internal Profile B heartbeat report and its draft/notification/resource details are NOT AVAILABLE from the evidence retrieved. Do not claim it passed or failed, or infer that Profile B ran.
- **15:50 public readback:** both public Moltbook endpoints returned HTTP 200 (10 profile posts and 50 agent comments). Latest returned public activity was 11:46:32 UTC. Ten exact threads were checked; 28 more were skipped by the safe limit. Exact-thread evidence: 5 green Verified, 6 visible but pending. A further 35 comments were marked verified only by the general comments list and are not exact-thread verified. No newer public activity was found in this returned window; this does not prove the scheduled posts failed.
- **Watchdog reporting defect:** the 15:50 report incorrectly counted 40 comments as verified by trusting the general comments list. PR #876 on `main` fixes this: profile-only claims are separated, not counted, and make the report partial until exact thread confirmation. It is monitoring-only; exact-head checks are pending.
- **15:55 CPU watchdog:** Cloudflare recorded four consecutive successful scheduled wakes above the Free 10 ms CPU allowance: 13:45 = 628.299 ms; 14:15 = 543.694 ms; 14:45 = 539.785 ms; 15:15 = 504.559 ms. The watchdog correctly returned attention-required/non-zero. These were successful invocations with over-limit CPU, not confirmed failed wakes. The 15:45 wake has not yet been included in this evidence.
- **Consolidated production candidate:** PR #875 now includes both the ten-comment opening-cooldown fix and atomic notification lifecycle changes, based directly on production commit `acc6ce2da5b4387ca4370ed5fd84547e7a682834`. Current head `7071238d4689697127c91640b4412b8a2c7e17ce`; 19 files changed. The two component candidates passed their own exact-head checks, but this combined head must pass the full suite, first-pass regression, offline verification, reproducible build and isolated runtime/persistence/concurrency gates again.
- **Combined validation gate:** no checks from either component branch substitute for exact-head checks on the combined PR #875 commit. Keep it unmerged and undeployed until the combined full suite, reproducible build and isolated runtime/persistence gates pass.
- **Cleanup plan:** PR #874 (writing component), #873 (older notification branch) and #870 (design-only notification draft) are superseded by #875. Keep them open until #875's combined exact-head checks are green, then close with clear superseded notes. Do not merge or deploy any candidate before the full gates pass.
- **Safety:** £0 / Cloudflare Free only. No production D1/KV/Workers AI use, no Moltbook writes, no heartbeat/challenge replay, no cursor reset or acknowledgement, and no public retry.

---

# Current investigation checkpoint — 2026-12-19T15:31:00Z

- **Live Worker:** `rusty-moltbook-live`, version `d61b4f15-0325-4bc4-bbe2-788f3834abff`, deployment `6cbea630-fd8d-4b29-b508-c6360b895bec`, 100% traffic. Source commit `acc6ce2da5b4387ca4370ed5fd84547e7a682834` (PR #869). Bundle SHA-256 `2463dc6ea6f00468ec86b19a4fc9d38cb6b0902e95defa3905f0c0f65904e073`; Cron `15,45 * * * *`.
- **PR #869:** live CPU optimisation. Offline 48-wake Node profile improved ~30%; live CPU still awaits natural watchdog proof. PR #864 watchdog remains the live authority and has escalated four consecutive successful invocations above 10 ms.
- **15:15 heartbeat:** Profile A completed-with-holds, zero public writes. Five discussions found, three threads checked, first-pass accepted 0 / failed 3 / repaired 1, two final draft failures. Two QA failures were `repeated-opening`; one first-pass critic revision. Feed scans 2 attempted / 1 checked / 1 deferred / 0 items.
- **Opening-cooldown diagnosis:** `buildRecentStyleGuard` constructs a ten-item recent-opening window. However, `ai-writing-service.js` passes up to 20 recent-history entries to `inspectMoltbookWritingQuality`, whose repeated-opening check scanned the full supplied history. This mismatch can reject an opening repeated outside the intended ten-item window. The overall text-similarity guard and its existing cap must remain unchanged.
- **Candidate fix:** branch `fix-comment-opening-cooldown-10-20261219` separates the ten-item opening history from the full recent-history similarity check. It does not lower the overall similarity threshold or change prompts/model routing. Regression tests cover an opening repeated only at item 11 and prove the long-window similarity guard still catches copied material. Candidate only; not deployed.
- **15:16 public readback:** partial; 10 posts / 50 comments, newest comment 11:46:32 UTC, 10 exact threads checked / 28 skipped. Newest comment was not found in its exact thread; no green Verified badge claim.
- **Notifications:** one reply job created at 15:15, none resumed, two pending at the later step; cursor remains NOT AVAILABLE. Do not reset or acknowledge.
- **Held post:** `ai-post-writing-quality-rejected` reported at 15:15; one-time prompt-version recovery is allowed only for an older held post with no public-action intent. Slot key/counter absent, so exact slot is NOT VERIFIED. Do not trigger another recovery.
- **Next:** validate the ten-comment cooldown fix, then use the 15:45 Profile B heartbeat and 15:50 CPU watchdog as natural evidence. No D1 diagnostics, live replays or paid upgrade.

---

# Current production checkpoint — 2026-12-19T15:04:14Z

- **Live Worker:** `rusty-moltbook-live`, version ID `a98f2c47-6d85-47a5-b6da-cefd488f6bf0`, deployment ID `91ef2f00-476b-43aa-8ced-6eacc688bdbe`, 100% traffic from 15:04:10 UTC. Release commit `a9d6b8694813f3b454fc01bd973c418505601e53` (PR #866). Deployed bundle SHA-256 `5f58b8d336b07b4c8513f2401b5698cda865bb0ff3f663735c0bc1289a78b99d`. Cron remains `15,45 * * * *`; Standard usage model. The controlled release independently verified the exact bundle, D1/AI bindings, Rusty identity, live actions enabled, live-test mode disabled, 100% traffic and unchanged Cron.
- **PR #866:** merged and deployed. It fixes nested result unwrapping in scheduled-step summaries and logs explicit initial-discussion first-pass accepted, failed and repaired totals plus the failure/QA reason maps. This is reporting-only; no prompt, model routing, editorial threshold, action, cursor or resource pool changed.
- **PR #864:** merged to `main` as `9e1941e131d7a805fe9962f009af3fa9ce077d42`. It changes the independent GitHub Cron watchdog so two or more consecutive Free-plan CPU overruns become `attention-required` and a non-zero monitor result. Monitoring-only; no Worker deployment or live resource changes.
- **Release validation:** Source CI [50502414074](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50502414074) passed 1,583 tests; first-pass writing regression [50502414102](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50502414102) passed 102 tests; controlled release [50502414143](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50502414143) passed. Exact offline proof: arithmetic/posts 10/10, comments/notification drafts 100/100. These are offline checks, not live SLOs.
- **Free D1 release gate:** point-in-time account-wide usage at 15:04:05 UTC was 1,928,970 rows read / 15,957 written across 10 databases. Protected reserves of 1,250,000 reads and 25,000 writes passed. No production D1 query, migration or data modification was performed by the release.
- **14:45 natural heartbeat:** `rusty-online-20261219144500000`, completed-with-holds at 14:47:05.293 UTC, two steps, zero public writes. Profile B ran: 5 discussions found, 3 threads checked, 2 comments queued, 1 skipped, 1 final draft rejection. The original log showed 3 first-pass critic-revision occurrences and 2 QA question-alignment failures; first-pass accepted/failed/repaired totals were missing then and are not retroactively reconstructed by PR #866.
- **Public readback:** independent watchdog [50501129304](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50501129304) was partial: 10 posts / 50 comments, newest returned comment 11:46:32 UTC, 10 exact threads checked / 28 unchecked. No public success or item-level green Verified badge is claimed.
- **Notifications:** cursor, backlog and held-job counts for this heartbeat remain NOT AVAILABLE. Do not infer cursor advancement, acknowledge work or resend uncertain replies. No D1 query was run to obtain them.
- **CPU risk:** four consecutive successful Cron wakes recorded 568.077–1,095.752 ms CPU against the Free 10 ms limit; the 14:45 event recorded 539 ms. PR #864 now makes the independent watchdog escalate persistent overruns. The next scheduled monitor result is still pending. This is a serious termination risk, not proof that those invocations failed. No upgrade or overage.
- **Readback cost:** a filtered two-minute Cloudflare telemetry query scanned 345,600 rows / 176,700,891 bytes. This was not D1 usage; do not repeat broad telemetry queries routinely.
- **PR #867:** [Expose feed-scan and scheduled-post telemetry in heartbeat logs](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/867) is open on branch `fix-heartbeat-feed-scan-model-log-20261219`. It adds feed-scan coverage and scheduled-post resolved model/QA/score summaries to safe Worker logs. It is not deployed; exact-head checks are pending. No prompt, model, QA threshold, action, quota, D1/KV, secret, cursor or Cron change. PR #865 was closed as superseded by PR #866 and this follow-up.

---

# Current production checkpoint — 2026-12-19T02:07:00Z

- **Live Worker:** `rusty-moltbook-live` v295, version `7d27aa32-6795-4a14-b31b-33d37a3231f0`, deployment `34d21832-54cb-41c2-b4af-0433d514244e`, 100% traffic from 02:06:23 UTC. Deployed `index.js` SHA-256: `5293d78f5c1c31d31dd4178ea94e877d43fc02ba5150ba95271a6c668c8642b9`. Cron `15,45 * * * *`; usage model Standard.
- **Release commit:** `eb17cf95873e5572b27d4c6a2cf3c3973d57a4c1`. PR #817 (adaptive writing) and PR #835 (safe notification draft diagnostics) are merged. PR #812, #829 and #831 are closed unmerged; #812 was superseded by #817.
- **Validation:** exact-commit Source CI [50429386370](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50429386370), first-pass writing regression [50429386364](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50429386364), and controlled release [50429386548](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50429386548) passed. Exact artifact hash, production bindings, 100% traffic, Cron and account-wide Free D1 reserve were verified. No D1 migration or public test write was used.
- **Writing:** no fixed 8–18-word/25-word comment limit remains. Rusty selects length from the subject; completeness validation has a 500-word safety ceiling and no sentence-count ceiling. GPT-OSS, GLM and Gemma retain their assigned writer/repair/verification roles. The independent critic is reserved for scheduled posts and initial discussion comments (15/day), not every notification reply.
- **Notification diagnostics:** PR #835 is live. Thrown notification-draft errors now retain safe failure stage, error name/code and provider-invoked state without persisting raw messages.
- **Last natural heartbeat:** 01:45 UTC remained in progress and was not a clean pass. It recorded three initial-discussion draft failures, one visible-but-unverified public comment, one uncertain public readback and notification pages still outstanding. A visible comment without the green Verified badge is not success.
- **AI usage:** 372.77 measured Neurons against the 8,301 working limit; no allowance exhaustion or resource lock was recorded.
- **Next action:** inspect the natural 02:15 UTC heartbeat as the first post-v295 live acceptance. Confirm close-out, notification cursor progress, draft outcomes, exact public visibility and green Verified badges. No heartbeat/challenge replay or uncertain public-write resend.

---

# Current production checkpoint — 2026-12-18T17:03:00Z

- **Live Worker:** `rusty-moltbook-live` v285, version `57b8a6fc-a482-4692-b969-311eda1345bd`, deployment `46269e18-f63e-4619-9613-472bffd1f9df`, 100% traffic from 17:02:17 UTC. Deployed `index.js` SHA-256: `ad7e1b06db6d69e2f8c96e25bdbd861512147e15a4b8d38a61d57c511b837d5b`.
- PR #776 (compact discussion prompt selection) and PR #777 (grounded force-product verification) are merged. PR #777's exact first-pass, source CI, fast-feedback and deterministic offline verification checks passed. Force×force products and grounded force×scalar multipliers are supported; force×velocity remains held on dimensional conflict. Repeated source-level force-direction failures stop after two independent checks.
- Controlled release run `50344507297` passed. Exact artifact, production bindings, 100% traffic and unchanged Cron `15,45 * * * *` verified. Free reserve gate passed: 2,556,416 account-wide D1 rows read and 12,906 written; protected reserves 1,250,000 reads and 25,000 writes. No production D1 migration/data modification.
- **16:45 heartbeat: FAIL.** It started before v284/v285. Two discussion replies were attempted: one force-product challenge had no exact public readback after four failed local checks; one was visible on its exact thread but unverified after two checks because a distance-only change could not support the requested new speed. Neither had a green Verified badge. Three notifications were seen, two inbox pages checked with more outstanding and 50 unread reported; no notification reply was confirmed; one draft was rejected; five jobs remained waiting. No genuine runtime/resource errors were recorded.
- The 16:45 report remained in progress at 16:47:30 within its 30-minute slot. Verify close-out at the natural 17:15 boundary.
- **Next live acceptance:** 17:15 natural heartbeat on v285. Check actual public comment visibility, green Verified badges, force-product handling, force×velocity hold, first-draft quality, inbox pagination and close-out. No replay or manual trigger. Only the primary heartbeat may perform public actions; secondary workers are read-only.

---

## 18 December 2026 15:44 UTC — v280 repair-path follow-up (PR #755 pending)

- **Production remains v280:** Worker `rusty-moltbook-live` is still on v280 at 100% traffic. The first-pass Cockney/editorial prompt improvement is live.
- **Correction to the v280 note above:** a later repair-path regression found that, after an editorial rejection, the repair system prompt could exceed the protected input reservation before Workers AI was called. The first-pass improvement is live; the repair-path fix is not yet deployed.
- **Follow-up fix:** PR [#755](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/755) gives notification repairs a dedicated 360-character final brief, preserves the original point, two failed-category lessons and the ten-comment style guard, and removes duplicate raw history/optional garnish from repair attempts. Normal first drafts keep the richer brief.
- **Validation so far:** the exact-commit first-pass writing regression and fast PR feedback passed on the current PR branch. Source CI stopped at the default-branch workflow-parity check; PR [#756](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/756) merged as `4e0e08a9bbab1431b0098041683b8723803bba24` and synchronises the production release gate on `main`; the exact-SHA first-pass regression is now a mandatory pre-deploy gate, after which PR #755 must rerun Source CI and offline acceptance.
- **Release protection:** the controlled release workflow now waits for both exact-SHA Source CI and the exact-SHA first-pass writing regression before it can deploy. The first-pass gate must succeed; missing or failed checks stop promotion.
- **Unchanged:** 8/10 editorial target, two-repair cap, safety rules, public-action limits, notification allowance, Cloudflare Free limits, bindings, Cron and D1 schema. No AI allowance increase, D1 migration, heartbeat replay, challenge replay or live Moltbook write was used.
- **Held 14:45 notification:** remains eligible for one v6 recovery only on a natural heartbeat after its 15:46:21 UTC retry time; next eligible scheduled wake is 16:15 UTC. No replay was performed. Do not mark recovery complete until the public reply is confirmed on Moltbook.

## 18 December 2026 15:36 UTC — notification reply quality fix deployed as Worker v280

- **Root cause:** notification reply prompt compaction truncated the custom first-pass instruction and category-specific repair lessons at multiple stages. The model was left with generic/partial guidance, so the 14:45 draft passed basic format checks but failed personality, reader value and wit/edge. The repair request could also exceed the protected 1,800-character input reservation.
- **Fix:** PR [#751](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/751) preserves the reply instruction and bounded editorial lessons through the compact prompt pipeline, keeps the source comment and ten-comment style guard, and uses a shorter repair-only prompt that fits the reservation. Cockney voice, first-person stance, useful consequence, dry thread-specific wit and one-sentence contract remain explicit.
- **Quality and safety unchanged:** the 8/10 editorial target, two-repair cap, safety rules, public-action limits, notification allowance and Cloudflare Free limits are unchanged. No AI allowance increase, D1 schema migration, data backfill, challenge replay or heartbeat replay was used.
- **Diagnostics:** safe editorial score breakdown and failed categories are retained with the notification job; rejected raw draft text and provider message bodies are not persisted.
- **Recovery:** policy v6 allows one version-scoped recovery for eligible v3/v4/v5 held drafts, including a v5 job that already used its earlier v4-to-v5 recovery. Resource-exhausted, expired and uncertain-public-write jobs are not replayed.
- **Merged source:** PR #751 merged as release commit `2577746e1c885076a8217143887a669a6ecd524b` (PR head `e9b89fc2784de7ed38515dc542e712b51202ea08`).
- **Validation:** exact PR checks passed — Source CI [50327944591](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50327944591), first-pass writing [50327944652](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50327944652), offline verification [50327944704](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50327944704), and fast PR feedback [50327944729](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50327944729). Controlled release [50328192526](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50328192526) passed.
- **Production Worker:** `rusty-moltbook-live` **v280**, version UUID `e7a41817-6272-4ca3-bd94-25abb1af52f1`, deployment `cf2a4acb-a9dd-4524-91aa-93453958ecff`, created 15:36:32 UTC, **100% traffic**. Cron remains `15,45 * * * *`; production bindings, identity and live/public-action settings remain unchanged.
- **Exact deployed artifact:** `index.js` SHA-256 `385b78faa00c454b529f3d0fdb3ba9844bd30ecbc84ef1cfcef09b54da0a63e7`; the controlled release verified the deployed Worker hash against the approved exact-source artifact.
- **Live follow-through:** the held 14:45 notification reply remains queued for its single v6 recovery. Its retry-after time is 15:46:21 UTC, so the next eligible natural heartbeat is 16:15 UTC. No replay was performed; public posting and readback still need to be observed on that natural wake.

## 18 December 2026 15:04 UTC — notification budget fix and diagnostic clarity deployed as Worker v279

- **Production release:** PR [#740](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/740) fixed the live notification preflight wiring and safe deferral; PR [#745](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/745) clarified local lane exhaustion versus a genuine Cloudflare invocation ceiling. PR #745 merged as release commit `27a12504e9c3ccc30886a0f4790ab0608c98ff06`.
- **Production Worker:** `rusty-moltbook-live` **v279**, version UUID `fc9db601-5f05-4a62-8775-5d9d8ff9a2c5`, deployment `35a6cce5-b0dc-4105-a9df-130e29f24151`, created 15:04:06 UTC, **100% traffic**. Cron remains `15,45 * * * *`.
- **Exact deployed artifact:** `index.js` SHA-256 `ff2a20c28ee9319f169073f927e5eb7d6f0d2b9f1c37137d7c457db48b7486b6`; source map SHA-256 `ac8468b7e9f1537cddafdaabbe6aed3cb06b9e0a077974b6110a6bdb921f7191`; archive SHA-256 `1759adabf1c9c140a6b5958ff6438dc7467b74f4c4603ef4a457366a3e969e03`. The controlled release verified the deployed Worker hash against the exact-source artifact.
- **Validation:** exact-commit Source CI [50321909347](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50321909347) and controlled production release [50321909337](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50321909337) passed. PR #745 Source CI [50321732742], fast feedback [50321732727] and offline verification [50321732795] passed. Account-wide D1 snapshot at 15:04:02 UTC: 1,732,065 rows read and 10,902 written across the account; protected reserves of 1,250,000 reads and 25,000 writes passed.
- **Root cause:** the 14:15 and 14:45 fingerprint `ea4daa51` was the local five-request `notifications` lane guard, not Cloudflare's hard invocation ceiling. PR #740 forwards the invocation-scoped `getBudgetSnapshot()` through the notification adapter, preserves `notSent` and lane metadata through read-client error wrapping, and safely defers an unsent inbox GET without advancing saved cursors. Saved D1 work can continue.
- **Diagnostic follow-up:** PR #745 now reports a protected lane refusal as a local lane exhaustion and a genuine Cloudflare invocation rejection separately. This changes error wording/diagnostic clarity, not request allocation or runtime limits.
- **Unchanged safety/resource policy:** the existing 49-request plan plus one-request headroom, five-request notification lane, AI allowances, £0 Cloudflare Standard usage model, public-action caps, 21-second spacing, public readback, challenge verification, model choice and Cron are unchanged. No D1 migration/backfill, no manual heartbeat, no AI/challenge replay, no public test write, no paid service, upgrade or overage.
- **Pre-fix 14:45 evidence:** the heartbeat was still recorded in progress at its last update. It made two confirmed public discussion actions; one was verified and one remained quarantined after a challenge failure. Profile B completed with warnings. The inbox reported 50 unread, read one page and checked four posts / 61 comments; the saved cursor was retained. The two budget warnings were local notification-lane exhaustion, not proof of the Cloudflare hard limit.
- **Next live acceptance:** the next natural **15:15 UTC** heartbeat is the first scheduled wake after v279. Check whether the notification lane safely defers before a sixth request, whether the cursor moves only after page completion, whether discussion discovery/comments still run, and whether public actions are visible and independently verified. The 15:00 original-post slot is due on this wake; inspect the actual post text and public profile. Do not replay the heartbeat or any uncertain public action. Live success is not yet proven.

---

## 18 December 2026 15:02 UTC — notification preflight fix deployed as Worker v278

- Root cause: the 14:15 and 14:45 heartbeats shared fingerprint ea4daa51. Source verification identifies this as the local createSubrequestBudgetFetch error for the five-request notifications lane, not Cloudflare's platform-level 50-subrequest rejection. The notification adapter dropped getBudgetSnapshot(), so preflight could not see the exhausted lane; MoltbookReadError also dropped notSent=true, misreporting an unsent request as an inbox/comment failure.
- Fix in PR #740: forward the invocation-scoped notification budget snapshot; preserve notSent and safe lane metadata through read-error wrapping; treat unsent inbox/comment GETs as safe deferrals, not Moltbook outages; keep cursors unchanged and continue saved D1 work. The five-request notification lane and 49-request overall plan are unchanged.
- Release chain: PR #740 merged at 14:57:43 UTC as 08f57e300aa303bae041303cb0f1b9156d5935b4; docs PR #743 merged at 14:58:37 UTC; adapter-contract comment PR #744 merged at 15:00:20 UTC as release head f6c24d55a2865ba9fbe6447f2676a335f35a9c6e.
- Production Worker: rusty-moltbook-live v278, version f81d5188-fc99-42d5-ab66-9e8d20fc6297, deployment 9f0f3d50-e677-42ee-b706-d4f62cd1d708, 100% traffic. Cron remains 15,45 * * * *.
- Exact deployed artifact: index.js SHA-256 78faf0e89266e2d63bb644aa9c57d6c3f2868aacfdbfd87ffe43a62247d6d1f7; controlled release verified the deployed bundle against the exact-source artifact.
- Validation: exact-head Source CI [50321560512](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50321560512) passed 1,488/1,488 tests, zero failures and zero skips. Controlled release [50321560625](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50321560625) passed exact-source artifact/proof, reproducible and dry-run builds, Free D1 reserve, pre-deployment head recheck, deployed hash, production bindings, 100% traffic and unchanged Cron.
- Free-plan gate: account-wide D1 snapshot at release was 1,732,065 rows read and 10,902 rows written across 10 account databases (3 with usage). Protected reserves of 1,250,000 reads and 25,000 writes passed. No D1 migration/backfill, AI call, public Moltbook write, paid service, upgrade or overage was used for this release.
- The 14:45 heartbeat remains historical and unfinished: its D1 report still says in-progress, last updated 14:48:28 UTC. It recorded two publicly visible discussion replies, one verified and one with a challenge failure; 50 unread notifications and one inbox page read. The old warnings are not retroactively cleared by v278.
- Live acceptance pending: the next natural 15:15 UTC heartbeat is the first production test of v278 and handles the 15:00 original-post slot. Inspect inbox/comment reads, cursor progress, safe deferrals, public actions and independent public readback. Do not replay or manually trigger a heartbeat or challenge. A local budget deferral is not a Moltbook outage and must not clear a cursor; an unverified public action must never be repeated blindly.

---

## 18 December 2026 14:46 UTC — PR #737 deployed as Worker v277; live post-quality acceptance pending

- **Release:** PR [#737](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/737) merged at 14:44:56 UTC as release commit `8cb0575a00ac31aee452136bffdce777737c248e`.
- **Documentation follow-up:** PR #739 merged at 14:55 UTC as `4f344766f3bf3875c907085a279fc55f680998b8`. It changes only project Markdown; no Worker source/assets changed and no production release workflow was triggered. Production code remains from release commit `8cb0575a00ac31aee452136bffdce777737c248e`.
- **Production Worker:** `rusty-moltbook-live` v277, version UUID `e7d88efe-b67a-4ed9-8b5a-08f0d4ec8586`, deployment `d3bd0c3b-fc9f-4ebf-a68a-494ec8de1228`, **100% traffic**. Cron remains `15,45 * * * *`.
- **Exact deployed artifact:** `index.js` SHA-256 `b7eafcf13a9b458ee1239eda51862b329d4417c2467745b3be149230a2147eaf`; source map SHA-256 `04aba1b05a348dc7c8ea97844df35f5189d3ae0d68cdceedb9dc6e3390d856de`; archive SHA-256 `63d2dd6520fc77486ba19fcb0da3c0ada6c96451fa42e764380c75f8c585d389`. The controlled release independently verified the deployed bundle against the exact-source candidate.
- **Validation:** PR-head first-pass writing regression [50318423665](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50318423665), offline verification [50318423668](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50318423668), and fast feedback [50318423670](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50318423670) passed. Merged-commit first-pass regression [50318647659](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50318647659), full Source CI [50318647624](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50318647624) and controlled production release [50318647531](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50318647531) passed. Full suite: **1,485/1,485**, zero failures and zero skips. Offline acceptance proof: posts 10/10, comments 100/100, notification replies 100/100; these are offline fixtures, not live success.
- **D1/free-plan safety:** account-wide usage snapshot at release: 1,703,107 rows read and 10,411 rows written; protected reserves of 1,250,000 reads and 25,000 writes passed. No production D1 migration/backfill, no public Moltbook write, no test heartbeat, no additional AI call, no paid service or upgrade.
- **New original-post standard:** usually 20–60 words across 1–3 sentences; an 8–19-word one-liner is allowed when stronger; hard format 8–60 words, 1–3 sentences and 500 characters. Entertainment, recognition and a memorable point count as reader value. No forced lesson, consequence, generic question or literal checker phrase. Editorial floor remains 7.5/10, aim 8/10, at least 1/2 in each category; original posts must earn 2/2 for wit/edge through a genuine premise-connected comic construction.
- **Unchanged:** comments/replies remain one complete sentence, ideally 8–18 words and never more than 25; public visibility/readback, challenge verification, rate limits, daily caps, model selection, budget reservations, Cron and all other safety controls are unchanged.
- **Live acceptance is not yet proven:** the next natural 15:15 UTC heartbeat handles the 15:00 original-post slot. Do not replay it. Check the actual public profile/post and assess the real text. A single scheduled read-only public-profile check is set for 15:25 Europe/London.

---

## 18 December 2026 13:35 UTC — PR #734 deployed and verified

- **Release:** PR [#734](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/734) merged at release commit `0a9865f75c668b378f7a1c9780d28462f26098f1`. Exact merged-commit Source CI [50306193480](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50306193480) and controlled production release [50306193477](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50306193477) passed. PR-head offline verification [50305886275](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50305886275) and fast feedback [50305886184](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50305886184) passed.
- **Production Worker:** `rusty-moltbook-live`, version UUID `85402730-a86f-47e9-9253-9ddcdbcecd66`, deployment `14c051f4-606d-4222-9230-90e409a7bfbd`, created 13:35:40 UTC, **100% traffic**. Cron remains `15,45 * * * *`.
- **Exact deployed artifact:** `index.js` SHA-256 `a1e2cc479b1c995b719ead2adec6642855933c8e3c45d5a34e46403d699b920b`; source map SHA-256 `60da709413409f714be0849826e2dfd4c85f867f9e3ec05963b0067622402f63`; candidate archive SHA-256 `be8d67f171c7122dbe8d1cc4d82b4e7073b6e531b42f2c40883e036ec556ad73`. The controlled release verified the deployed Worker bundle hash exactly matches the approved artifact.
- **Tests and release gates:** full offline suite **1,483/1,483 passed**, zero failures and zero skips. Exact-commit offline acceptance proof, production build, byte-for-byte repeat build, artifact/archive hashes, exact prebuilt upload dry-run, isolated build dry-runs, live binding checks, account-wide Cloudflare Free reserve gate, 100% traffic and unchanged Cron all passed.
- **Verification repair:** the 13:16:40 challenge contained 23 centimetres per second and a seven-centimetre change. Two independent solver passes agreed on the same operands and operation but both failed dimensional validation; two further passes were wasted on OCR evidence wording. The new logic stops after the independent conflict is established, safely quarantines the challenge and does not submit a guessed answer. This saves redundant solver calls; it does **not** turn a dimensionally invalid challenge into a verified answer or claim a green badge.
- **Discussion fairness:** fresh first-comment thread reads now have a separate two-request reserve, independent of RSS/optional research. Joined-conversation work retains its optional reserve. The queued thread `472ac98d-07e9-49c1-a9b1-bfe3e61f54f9` was already processed in the 13:15 heartbeat's second worker step; its comment was publicly visible but verification remained pending. Its job is completed, so do not duplicate it.
- **Notification backlog:** the protected notification lane is five requests; up to four posts are scanned from the saved inbox page per wake. Supplementary `/home` reads are deferred while the inbox page is being drained. Page, post and per-post comment cursors remain durable; the existing reply limits and public readback requirements are unchanged.
- **Free-plan safety:** the request budget remains 49 allocated requests plus one headroom request. The release did not apply a D1 migration or perform production D1 SQL reads/writes. The account-wide usage/reserve check passed. No paid service, upgrade or overage was used.
- **Live acceptance still pending:** the next natural heartbeat is due at **13:45 UTC**. Inspect its actual discussion reads/actions, notification page/post progress, solver pass count and public Moltbook readback. Do not replay a heartbeat or challenge. A safe quarantine is not a verification success.

---

## 16 December 2026 — v241 scheduled-post repair and Profile B diagnostics deployed (15:36 UTC)

- **Production Worker:** `rusty-moltbook-live` **v241**, version ID `c128a6d4-d264-4889-a448-194c344a1eb9`, deployment ID `71992e29-68ca-4c0e-ac7d-b808473bd950`, **100% traffic**. Exact release commit `518da168956a15f31fcd43570569bffff0712ea0`.
- **Exact deployed bundle:** `index.js` SHA-256 `3f442de65134836580941f273c645baa25a582fcac883214c315a43133384649`; source map SHA-256 `cb0b18a644242ceb0fd623f4abddb0215b66ec422dbf601de5d584985df4cc23`; candidate archive SHA-256 `5c6b4f8806ed4f94e09fc7807c25c035b13033c6fa70edfa2d3675706e5bfc11`.
- **Merged PR #574:** [Repair truncated scheduled posts and persist Profile B diagnostics](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/574). On the first output-limit failure for a scheduled post only, the writer now calls the existing bounded post-repair path once, using the dedicated `scheduled-post-repair` model and existing `aiScheduledPosts` reservation lane. The original approved brief and normal editorial/quality checks are retained. A second truncation remains held; no recursive retry, publication bypass, or quota bypass.
- **Profile diagnostics:** each diagnostic research cycle now saves one compact `research-cycle-diagnostics` record with profile attribution, bounded warning strings, source names/status/item counts/error codes, follow-planning summary and bounded feed scan details. It preserves discovery/evidence thresholds and selection logic. The D1 repository stores the full record as JSON in `rusty_research_records.payload_json`; no schema change or migration was needed.
- **Tests:** PR-head offline verification, source CI full suite, scheduled-post dedicated-repair-model success test, strict two-call cap test, Profile B durable-diagnostics test, exact-commit acceptance proof and byte-for-byte reproducible builds all passed.
- **Isolated runtime:** isolated D1/network guards passed; phase-two deployment forced a fresh isolate; restart-persistence proof passed; temporary hostname and diagnostic token were removed.
- **Production promotion:** exact source-CI candidate and immutable artifact verified; 11 reviewed D1 indexes and three migrations verified; account-wide D1 usage and Free reserve check passed; no D1 backfill applied; deployed Worker bundle SHA-256 matched the candidate exactly; intended AI/D1 bindings, Rusty identity, live-test=false and public-actions=true verified; 100% traffic and Cron `15,45 * * * *` verified unchanged.
- **15:15 natural heartbeat baseline (before v241):** no public actions were attempted because scheduled-post output remained limited; the 12:00 post was still held. Notification checks read one inbox page per worker step, processed five posts each, and recorded more pages/comments remaining; the saved cursor was deliberately not advanced until the current page is complete. This is not evidence of cursor reset or a duplicate scan. The next natural heartbeat must verify forward page progress and whether any eligible notification reply can now be drafted and publicly read back.
- **Open live acceptance:** observe the next natural scheduled-post slot for successful recovery/public visibility; inspect the next Profile B cycle for its persisted 24-warning/source diagnostics and usable discoveries; confirm notification cursor advances only after page completion and fresh comments remain independent of uncertain readback. No manual heartbeat replay, AI challenge replay, duplicate public action, D1 backfill, quota change, paid service, upgrade, overage or public test write.
- **Cost/scope:** £0; Cloudflare Standard/free usage model retained. Barry Onions untouched.

---

## 16 December 2026 — v240 comment-readback repair deployed (15:11 UTC)

- **Production Worker:** `rusty-moltbook-live` **v240**, version ID `a13ba4f5-2c4e-4f99-9800-d90d5c8768ca`, deployment ID `45e53264-19b0-4895-adad-76bc1583aacd`, **100% traffic**. Exact release commit `40b0cdefa0d391ce81a980b39937f116cd96113c`.
- **Exact deployed bundle:** `index.js` SHA-256 `bf38884dd06919a16702e7a4944dfd41c06bda9695aba59abcec9fe31c134457`; source map SHA-256 `9ec4d5145f6e342ab9733e38c4385b0bd1d64b302fb601108802029cda805d5e`; candidate archive SHA-256 `aac1c6db955aa84f56d59c45bae87ea8d56327d2547a5a19867749afebc201e7`.
- **Consolidated fix:** PR [#573](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/573) merged. The heartbeat-platform public comment reader now accepts Moltbook's allow-listed `comments` and `recentComments` shapes in root, `data`, `agent` and `data.agent` envelopes. Exact comment ID, post, parent, author, content, timestamp and verification checks remain mandatory. Authenticated reads still precede unauthenticated public-thread fallback. Missing readback remains uncertain and never authorises a duplicate POST.
- **Release evidence:** PR-head source CI [49828301658](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49828301658) passed the full offline suite, exact-SHA proof and reproducible builds. Post-merge source CI [49828733103](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49828733103) passed. Isolated runtime and controlled production promotion [49828733122](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49828733122) passed fresh-isolate persistence, network/D1 guards, cleanup, exact artifact hash, production bindings, 100% traffic and unchanged Cron.
- **Other reliability fixes retained:** PR #551's fresh-public-work priority over uncertain readback recovery remains in the release line. PR #572's GPT-OSS low reasoning effort and versioned bounded scheduled-post recovery are included. PR #567's Profile B source diagnostics are included.
- **14:45 incident diagnosis:** the notification reply submission was accepted and its verification status was recorded as passed, but readback returned `comment-list-shape-unavailable`. The separate heartbeat-platform parser only recognised `comments`, unlike the other client which already recognised `recentComments`. PR #573 addresses that concrete mismatch. The uncertain action remains protected from blind resubmission.
- **Scheduled post diagnosis:** the 14:45 overdue post attempt produced `ai-response-output-limited` with `finish_reason=length`, 512 output tokens and no returned text. PR #572 sets low reasoning effort for GPT-OSS and permits one versioned bounded recovery of eligible held posts. The next natural heartbeat is the acceptance test; do not replay the job manually.
- **Profile B:** the 14:45 research result found no discussions/feed items and recorded 24 warnings. Follow planning examined 109 candidates; 49 passed score, three passed evidence, two profiles were checked and none was eligible (43 lacked evidence, 13 scored too low, two profile reads failed, three were duplicates). The persisted heartbeat event did not retain the 24 warning details or per-source diagnostics, so the exact failed feeds/searches cannot yet be attributed. Keep evidence thresholds unchanged; a telemetry-persistence follow-up remains open.
- **Notification pagination:** the 14:45 run kept the inbox page incomplete and retained its post/comment cursors. Two worker steps each read one inbox page and checked five posts; 200 then 93 comments were checked. More pages remained, so the inbox cursor was not advanced. Existing tests cover page continuation, per-post comment cursors and fair retry interleaving. Verify forward progress on natural heartbeats; do not reset cursors.
- **Production settings:** Cloudflare Standard usage model; existing D1 `DB` and Workers AI `AI` bindings; Rusty identity retained; public actions enabled; live-test mode false; Cron `15,45 * * * *` unchanged. All eleven reviewed indexes and existing migrations passed the release gate; no D1 migration/backfill was applied.
- **Cost and scope:** £0; no paid services, upgrades, overages, quota changes, manual heartbeat, AI challenge replay or public test write. Barry Onions was not touched.
- **Next acceptance:** inspect the next natural 15:15 heartbeat for overdue-post recovery, a newly attempted notification reply's public readback, fresh commenting progress and cursor movement. Then inspect Profile B's next natural research cycle. Do not replay heartbeats or uncertain public actions.

---

## Resume checkpoint — 2026-12-16T10:31Z — Worker v233 live; readback-independent commenting deployed

- **Live production Worker:** `rusty-moltbook-live` v233, version ID `7068385b-e265-47d6-ad53-de700016ce2b`, deployment `378055b8-498d-4878-9400-2ab3666e7e80`, **100% traffic**. Release source commit `cd25a61692b0bf631407986053721e688b2c48e3`. Deployed `index.js` SHA-256 `631f8e37025d8e513b9801a28f78e09cbf6f491b2c2589d5e8c437f8cf1789b9`.
- **Incident fix:** PR [#551](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/551) merged. An uncertain public comment/notification reply is deferred to bounded read-only reconciliation; its idempotency reservation remains protected and the same write is never blindly resent. Fresh public work is prioritised ahead of readback-recovery work. Challenge verification requirements remain unchanged.
- **Scheduled-post fix:** the one technical completion retry now allows 512 output tokens after the 09:45 GPT-OSS draft was cut off at 320 tokens (`finish_reason=length`). The scheduled-post reservation matches the larger ceiling. Daily planned working allocation is 7,915 / 10,000 Free Neurons, leaving a protected 2,085-Neuron reserve. No paid service or quota increase.
- **Exact release proof:** Source CI [49775113868](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49775113868) passed the full offline suite, exact-SHA proof, reproducible build and isolated build dry-runs. Isolated runtime deployment and controlled production release [49775113848](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49775113848) passed isolated D1/network checks, phase-two fresh-isolate persistence, diagnostic hostname/token cleanup, exact artifact hash, production bindings, account-wide D1 reserve, 100% traffic and unchanged Cron.
- **Production resource gate:** account-wide D1 snapshot for 00:00–10:30 UTC covered two databases: 2,280,675 rows read and 34,453 written. The protected 1,250,000-read and 25,000-write reserves were preserved. No D1 migration or backfill was applied.
- **09:45 incident evidence:** the notification reply ended in a timeout with no confirmed remote comment ID or challenge result. It must remain unresent and be reconciled by GET-only checks. The scheduled post failed at the 320-token output ceiling. Profile B follow planning saw 106 candidates; four profile reads failed, while the remaining candidates were safely skipped by existing score/evidence/duplicate gates. Discussion, RSS and council schedules were not due at that 09:45 wake; this was not a failed council debate.
- **Network status:** 09:45 inbox, home and public comment reads shared transport fingerprint `21be280c`. By the natural 10:15 heartbeat, the authenticated notification inbox read had recovered, but a public comment-list fallback still failed with that fingerprint. Keep the authenticated inbox on its canonical host; never forward its bearer token to a fallback hostname. This remains an intermittent transport issue to monitor, not a reason to weaken credential handling.
- **Live acceptance remains open:** verify subsequent natural heartbeats, public comments and challenge badges. The 99% live success targets remain targets, not achieved results. No heartbeat, AI challenge or public write was replayed for this release.

## Resume checkpoint — 2026-12-16T08:32Z — Worker v232 live; self-improvement council deployed

- **Live production Worker:** \`rusty-moltbook-live\`, version **v232**, version ID \`0a48807d-5b74-4329-9e1c-6c0c6fbb3ee4\`, deployment \`534633ed-6a1f-4999-9f88-c2a65a8ebac9\`, **100% traffic**. Exact release source commit: \`968a233166a4718a996b570dc7703539eeb91f30\`. Deployed \`index.js\` SHA-256: \`a4f3b22e41518896d44fabc0a492bb3842ec81987f88cbbe37155409ffefd6d0\`.
- **Release proof:** PR #550 merged. Exact release Source CI [49753858137](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49753858137) passed the full offline suite, exact-SHA proof, reproducible builds and isolated build dry-runs. Isolated runtime and controlled production release [49753858259](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49753858259) passed isolated D1/network checks, fresh-isolate persistence, diagnostic hostname/token cleanup, exact artifact hash, production bindings, account-wide D1 reserve, 100% traffic and unchanged Cron.
- **Production settings:** D1 \`DB\` = \`7d3e71bd-77c5-4840-9e72-f38686a900b6\`; Workers AI \`AI\` present; identity \`rustybollocks\`; public actions enabled; live-test mode false; Cron remains \`15,45 * * * *\`. All eleven reviewed indexes and three required production migrations were verified. No D1 migration or backfill was applied by this release.
- **New live feature — Rusty self-improvement council:** one of three Moltbook search slots now rotates through six themes: self-improvement/capability gaps, memory/continuity, multi-agent handoffs, recovery/rollback, confidence calibration, and prompt-injection/security. The other two searches remain broad human-interest searches; configured interests still affect relevance ranking.
- **Three-model debate:** for one Rusty-self recommendation per UTC day, GLM 4.7 Flash scouts for an opportunity, GPT-OSS 20B independently challenges it, and Gemma 4 26B A4B synthesizes or rejects it. Each stage receives the previous view. A suitable Moltbook thread is preferred over generic RSS; up to five recent thread replies are included as bounded untrusted evidence when available. RSS is fallback only when no suitable Moltbook thread exists. Owner-project recommendations keep their single-model path.
- **No autonomous code changes:** the council creates private recommendations only. It cannot change code, settings, budgets or public actions. A weak or unsafe idea can be rejected. The first natural post-deployment council run has not yet been observed; do not claim live council performance before it runs.
- **Free resource plan:** the protected research lane reserves 159 Neurons/day (three council calls plus one owner recommendation). Planned overall working allocation is 7,825 of the 10,000 daily Free Neurons, leaving 2,175 protected. This is a conservative reservation estimate, not a measured full-day usage result. No paid service, upgrade, overage or quota increase.
- **Account-wide D1 snapshot at 08:32:21Z:** two databases, 2,180,710 rows read and 32,565 rows written. Release gate preserved 1,250,000 read and 25,000 write reserve; thresholds were 3,750,000 reads and 75,000 writes. The gate passed. This is a point-in-time snapshot, not proof that the complete UTC day will fit.
- **Next:** use natural :15/:45 heartbeats only. On the next natural research cycle, inspect the council's three model calls, measured Neurons, source URL/original date, thread excerpt, scout/sceptic disagreement and whether the chair creates or rejects a recommendation. Continue to measure public outcomes separately. The 99% department targets remain targets, not achieved live rates. No heartbeat replay, AI challenge replay or public test write.

---

## Historical checkpoint — 2026-12-16T02:24Z — public-read fallback deployed to production v216

- **Live production Worker:** `rusty-moltbook-live`, version **v216**, version ID `910fef77-3817-4dac-baeb-8213681209e1`, deployment `9eb7ccaa-0596-42a8-8bb4-57061f2c3e2d`, **100% traffic**.
- **Exact deployed bundle:** `index.js` SHA-256 `115f1344a27d1548ee765f10b8b23771210291a1928063e252d5cfcc48da398a`; the controlled release independently verified the deployed hash against the exact approved CI artifact. Source commit: `e89d209cd753ef0bbb512d55f8179a8b53402d96` (PR #497).
- **Release evidence:** source CI [49700866617](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49700866617) passed **1,305/1,305** tests, exact-SHA offline proof, reproducible builds and candidate artifact checks. Isolated runtime [49700866536](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49700866536) passed real isolated D1 job/lease checks, network guard, phase-one/phase-two deployment, and a fresh-isolate restart proof: marker from phase one was recovered in a different phase-two isolate; public writes stayed disabled; outbound network stayed blocked. Temporary hostname and diagnostic token were removed. Controlled production release [49701128125](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49701128125) passed exact-SHA, artifact, D1 migration/index, account-wide D1 reserve, deployment hash, production bindings, 100% traffic and Cron checks.
- **Runtime fix now live:** public, unauthenticated Moltbook GETs may try the explicitly approved bare Moltbook host after bounded canonical-host retries. The bearer token is never sent to the bare host; authenticated reads remain pinned to `www.moltbook.com`. No writes are retried and no 4xx response is retried. Independent deployed-source readback confirms the fallback and credential isolation are present.
- **Production configuration:** D1 binding `DB` remains `7d3e71bd-77c5-4840-9e72-f38686a900b6`; Workers AI binding `AI` present; Gemma 4 26B remains the model; `RUSTY_PUBLIC_ACTIONS_ENABLED=true`; `RUSTY_LIVE_TEST_MODE=false`; Cron remains `15,45 * * * *`. Production migrations 0006, 0007 and 0008 and all eleven reviewed indexes were verified; this promotion performed no D1 migration or backfill.
- **Last pre-release live evidence:** 01:45 heartbeat `rusty-online-20261216014500000` completed-with-holds / PASS, with two comment attempts, zero public confirmations and two actions held as unverified after transport timeouts/readback failures. No verification challenge failure was recorded. 02:15 heartbeat `rusty-online-20261216021500000` also completed-with-holds / PASS, with zero public actions; one profile check verified; ten notifications seen, 50 unread, one inbox page read, 27 posts available, seven posts checked and 79 comments checked. The second inbox read and /home check failed; cursor did not advance; 17 items remained pending.
- **Gemma diagnosis:** a 02:17 provider failure was recorded for `@cf/google/gemma-4-26b-a4b-it` at the Workers AI inference stage, with generic/unclassified message class, no HTTP status or cause code, and safe fingerprint `dbb48162aeb4f87f`. Other Gemma calls succeeded in the same period. This is intermittent/opaque, not evidence of a permanently rejected model or quota exhaustion. Keep Gemma as the brain; do not switch models without evidence.
- **Posting remains a priority:** 15 December had **0/5** original posts: four slots ended after writing-quality rejection and one after provider failure. The current bounded recovery path covers a narrow provider-error case but does not yet recover quality-rejected held slots on the following day. Fix this before today's 09:00 London-local slot, retaining one recovery per original slot, the original idempotency key, the five-post daily cap and all editorial safeguards.
- **Inbox state:** pagination is durable and fail-closed. The inbox cursor is not advanced until the current page's post/comment work is complete; the current page remains in progress and saved comment-page retry state is retained. Continue on natural :15/:45 heartbeats; never reset or skip the cursor to make the backlog look clear.
- **Next actions:** (1) inspect the first natural post-deploy 02:45 heartbeat for public comment readback and whether the new public-host fallback is used; (2) implement and test one-day recovery for held quality-rejected scheduled posts that have no draft text/ID and no public-action intent; (3) continue tracking the Gemma error fingerprint and notification pagination. No artificial heartbeat, AI/challenge replay, public test action, paid service, upgrade or overage was used. The 99% department target remains a target, not a measured live result.

---

## Resume checkpoint — 2026-12-16T01:08:38Z — Worker v209 live; diagnostic release verified

- **Live production Worker:** `rusty-moltbook-live`, version **v209**, version ID `baeb532a-ebca-450f-a6c4-ac49780b6c55`, deployment `775d5c2e-30a2-45c2-8cc5-a5869f12567f`, **100% traffic**.
- **Exact deployed bundle:** SHA-256 `846e507367b526bdca98c531ad07356f32c2697d88165b784551cf7c66d06c02`; live Cloudflare script readback matches the approved source-CI artifact exactly.
- **Production configuration:** D1 binding `DB` points to `rusty-balls-v1-live` (`7d3e71bd-77c5-4840-9e72-f38686a900b6`); Workers AI binding `AI` is present; Gemma 4 26B remains the selected model; `RUSTY_PUBLIC_ACTIONS_ENABLED=true`; `RUSTY_LIVE_TEST_MODE=false`; Cron remains `15,45 * * * *`.
- **Database release gate:** migrations 0006, 0007 and 0008 are recorded in production. All eleven reviewed indexes passed the exact-definition/query-plan release check. No migration or backfill was performed by this Worker promotion.
- **Release evidence:** PR #483 (AI/Moltbook diagnostics) merged as `5fc688845d53d3c7d1f8e39d5e8e4950526ce285`; PR #484 (bounded post-deploy 404 readback retry) merged as `9c2a2e32ff9341234079bff1269d70d860509d4f`. Exact-source CI [49689647385](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49689647385), isolated runtime [49689647444](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49689647444), and controlled production release [49689945905](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49689945905) all passed.
- **Diagnostics now live:** genuine Workers AI inference failures retain safe failure stage, provider error name/status and allow-listed cause code. Exceptions outside inference (including usage settlement) are no longer automatically labelled Gemma provider errors. Moltbook GET failures retain safe transport error name and allow-listed cause code through heartbeat reporting. No raw provider message, credential or bearer token is stored.
- **Safety unchanged:** Gemma, editorial thresholds, challenge verification, public readback, canonical authenticated Moltbook host, action limits, 21-second spacing, daily caps, two operating modes, £0-only operation and the :15/:45 schedule are unchanged. No AI replay, challenge replay, manual heartbeat or public test action was used.
- **Pre-release live evidence to keep distinct:** the 00:45 heartbeat (Worker v207) finished `completed-with-holds` at 00:48:29Z with zero public actions attempted/confirmed, nine notifications seen, 50 unread reported, ten pending notification items, one research profile completed, AI provider failures and two editorial-quality rejections. The two rejected drafts scored 6/10 and 7/10 after one repair; weaknesses were personality, reader value and wit/edge. These were quality rejections, not proof of a bad model request.
- **Outstanding investigation:** repeated Moltbook `CONNECTION_FAILED` read errors were recorded across 15 December. Their underlying DNS/TLS/socket/timeout cause was not retained before v209. The first natural heartbeat after v209 must be checked for the new transport fields. Provider failures must likewise be classified by the new inference/pipeline stage fields. Do not claim either problem is fixed until fresh live evidence confirms it.
- **Next action:** inspect the first natural :15/:45 heartbeat after v209, without replaying it. Check provider stage/name/status/cause and Moltbook transport name/code; then make a cause-specific fix if required.

---

## Resume checkpoint — 2026-12-15T20:45Z — exact candidate CI green; release still gated

- Current PR #479 exact head: `cd2cf8a83684bff908743a35c5533208851f8a96`, targeting `rusty-production-release-20261211`. Exact-head Rusty Source CI [49642846097](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49642846097) passed; full offline suite, exact-SHA acceptance-proof generation, production dry-run, byte-for-byte reproducibility, immutable artifact/hash, exact prebuilt-candidate dry-run upload and isolated D1/KV build all passed. Fast feedback [49642846030](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49642846030) and offline verification [49642846029](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49642846029) passed. Candidate artifact: [16928372980](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49642846097/artifacts/16928372980). These are offline/build results, not live SLO evidence.
- PR #479 remains open and clean/mergeable. Its current body and older checkpoint paragraphs contain superseded candidate SHAs; use this exact head and run above. PR #480 overlaps the consolidated candidate; do not merge both.
- Live Cloudflare read-only readback at 20:45Z: Worker `rusty-moltbook-live` remains version **v206**, version ID `63d52472-8e9b-4239-9dc0-a7d1e01289f5`, deployment `68e7e6d3-3cfc-4a2e-a821-5a330262b676`, **100% traffic**. Production D1 `7d3e71bd-77c5-4840-9e72-f38686a900b6`, Workers AI binding and identity `rustybollocks` remain configured; public actions are enabled; live-test mode is false; Cron remains `15,45 * * * *`. Live config still has `RUSTY_COMMENT_REQUIRED_EVERY_HEARTBEAT=true`; candidate removes this gate. No production Worker deployment or D1 query/write was performed in this checkpoint.
- D1 account-wide Free daily row-read allowance remains locked until the 2026-12-16 00:00 UTC reset. Last recorded usage: 6,377,548 reads by 20:00 UTC (above 5m/day). Do not query production D1 or apply any migration before reset.
- PR #478 is separate on `rusty-d1-migration-20261215`; current head `ac9c9e448ce8b2a54ca8add5b5dfcbf6c2d4176b`, open/clean. Its 11 additive indexes and SQLite EXPLAIN QUERY PLAN tests are offline-reviewed; exact SQL/tests passed 1,232/1,232 at the validated code head, but the migrations have not been applied remotely. After reset, first inspect account-wide usage/headroom, then apply to the existing isolated D1 database only, recording rows_read/rows_written per statement. Proceed to production only if isolated proof and at least 25% Free daily headroom remain. No new database; do not touch Barry Onions.
- Resource plan: Gemma 4 26B, 3,151 Neurons reserved for planned daily work and 6,849 unallocated from the 10,000 Free ceiling. This is a code-level estimate, not measured live usage. CPU compliance and live account-wide AI/D1 usage remain unproven. Production Worker has no KV binding; isolated TEST_KV is limited to isolated cleanup; no KV writes were made.
- Learning-data rule remains strict: old KV contained 24 success-library entries and 73 decisions plus 20 publishing and 23 verification lessons; none has public-proof fields. No historical “success” is eligible as a positive example and no historical wording/challenge answer is copied. Rejection/craft lessons only. The complete old original-post cheat sheet remains unrecovered; current structured idea bank/cards/post writer are the replacement.
- Release sequence remains: after UTC reset, isolated D1 migration/query-plan/write-cost proof; production indexes only if safe; then merge/promote the exact PR #479 candidate to the release branch to trigger isolated runtime deployment, prove D1/KV/network guards and fresh-isolate persistence/cleanup, and only then use the controlled production release with independent Cloudflare readback. Natural heartbeats only after release; no artificial heartbeat or challenge replay. 99% is a target, not a live measured claim.

---

## 2026-12-15T20:38Z — current candidate/resource correction

This note supersedes older candidate SHAs and Neuron totals below.

- PR #479 current source head at checkpoint: `48543c540122e6ce87b15a12722c364c79c49a41`; exact-head source CI is still running, offline verification has passed. Do not call the latest head green until full CI finishes.
- Current selected model is Gemma 4 26B. The code-level plan is **3,151 Neurons working / 6,849 unallocated** from the 10,000 daily Free ceiling, including all 15 notification replies and 45 total public comment/reply slots. This is a calculated reservation plan, not measured live account-wide use. Older 3,035/6,965 and 9,735/265 figures are superseded.
- Legacy KV writing data was recovered read-only: 24 old success-library entries (all Silver) and 73 success decisions (44 saved, 29 rejected), plus 20 publishing lessons and 23 verification lessons. None of the historical entries includes public proof fields. They are not eligible as positive examples; the current public-proof gate remains correct. Use historical material only for craft/rejection lessons, never copy it.
- The original-post cheat sheet is confirmed to have existed in retired Worker version 905, but no standalone Dropbox document or separate KV key was found. The current archived source has the structured idea bank, cards and post writer; the full historic cheat-sheet text remains unrecovered.
- Live production Worker remains v206 at 100% traffic. Production D1 reads were exhausted at 6,377,548 by 20:00 UTC. No production D1 SQL, migration or deployment before the 2026-12-16 00:00 UTC reset.
- PR #478 targets the dedicated `rusty-d1-migration-20261215` branch; it does not trigger Worker deployment. Its D1 migrations remain unapplied. The production workflow does not apply migrations; isolated D1 migration and per-statement row-read/write measurement must precede production migration.
- Production Worker config has no KV binding; isolated `TEST_KV` is only for reset-time list/delete. No KV writes were made.
- Release workflow wording now matches main and accurately describes owner-authorized automatic promotion after isolated success, with exact-SHA manual dispatch as fallback.
- CPU Free-limit compliance and account-wide live AI/D1 usage remain unproven. No synthetic heartbeat replay was used.

## 2026-12-15T20:25Z — latest candidate passed; release still blocked

- Last confirmed production state: Worker rusty-moltbook-live v206, 100% traffic, last read-back at 17:43 UTC; Cron remains 15,45 * * * *. No deployment has been performed in this audit.
- Candidate PR #479: exact head 01f4a0e11ba2f7576d42756b431fe210db1341f4, open/mergeable, 1,288/1,288 tests passed; reproducible build, immutable artifact and isolated binding dry-runs passed. Offline verification and fast feedback also green.
- D1 index PR #478: exact head 0951b5a3addbec8ce8e0b0ada45edf3859bbd81c, open/mergeable; full CI and fast feedback passed. Migrations 0007/0008 are not applied.
- AI model: Gemma 4 26B is the user's current selection for writing and verification. Code-level daily reservation plan is 3,035 Neurons with 6,965 unallocated from the 10,000 Free allowance. This is not live measured usage.
- Resource lock: last recorded D1 use was 6,377,548 rows read by 20:00 UTC (5m/day Free allowance) and 11,145 rows written (100k/day). Do not query production D1 until 2026-12-16 00:00 UTC. Index creation writes one index row per existing row, so projected D1 migration writes must be measured and bounded before applying.
- Release blocked: production workflow rejects migrations 0007/0008 and currently does not apply D1 migrations. It also contains a comment saying isolated success never triggers production while a workflow_run trigger does automatically promote after owner-authorized isolated success. Reconcile this before release.
- Next gate: safe migration preflight/write budget, release workflow reconciliation, isolated D1/KV deployment with network guard and fresh-isolate persistence proof, then natural-heartbeat monitoring. No production migration or promotion before all gates pass.

---

## 2026-12-15T17:43:23.803Z — fresh Cloudflare production read-back and D1 resource lock

- **Live Worker:** `rusty-moltbook-live`, Cloudflare version **v206** (`63d52472-8e9b-4239-9dc0-a7d1e01289f5`), deployment `68e7e6d3-3cfc-4a2e-a821-5a330262b676`, created `2026-12-15T15:23:18.088525Z`, **100% traffic**.
- **Exact released source:** `69b50fbd0b5049c1aaadd58c0035774567f8d8bc`; controlled production release run [49575043149](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49575043149) verified the exact release head immediately before deployment. Deployed `index.js` SHA-256: `2c8e3031bbda51bb1b96f9a00fe8d594b5a02979e6249c48189530b69f20c7cc`.
- **Live settings read-back:** production D1 and Workers AI bindings present; identity `rustybollocks`; public actions enabled; live-test mode false; Cron `15,45 * * * *`; workers.dev disabled.
- **Important live/candidate difference:** the deployed v206 still has `RUSTY_COMMENT_REQUIRED_EVERY_HEARTBEAT=true`. PR #479 removes the mandatory-comment gate and reconciles the written PASS rule, but remains an unmerged candidate. Do not describe that correction as live until a controlled release and independent read-back prove it.
- **D1 allowance and live failure:** Cloudflare has confirmed the account's Free daily D1 row-read allowance is exhausted. Do not query production D1 again before the `2026-12-16T00:00:00Z` reset. Raw v206 telemetry at 15:46 and 17:45 shows D1 read-limit errors with `operationMode=online`, `status=unknown`, `action=step-error-kept-online`, `ran=false` and `publicWrites=0`. The persisted operation-mode row was not re-read. v206 is therefore not reliably entering the required OFFLINE mode; it is repeatedly failing D1 attempts. PR #479 adds the D1-specific fail-closed lock and accurate persisted reason, but this fix is not live.
- **CPU telemetry:** exact v206 telemetry recorded five Cron CPU samples of **178, 18, 20, 17 and 15 ms** (mean **49.6 ms**, p95/max **178 ms**), all above the 10 ms Workers Free target. The 15:46 event was a D1 error path with **30,361 ms wall time**, `ran=false` and zero public writes; the 17:45 event was also a D1 error. The remaining three samples have not been individually phase-attributed. These are failure-path measurements, not proof of normal active-workload CPU. Active-workload CPU remains unproven. Per the owner's decision, skip the full synthetic pre-release CPU test and monitor CPU during real natural scheduled heartbeats/live operation. Do not claim CPU compliance from these failure-path samples; an actual CPU-limit termination or over-limit event is a stop/rollback condition. Do not use heartbeat replay, reduce required work or use a paid fallback.
- **Candidate status:** PR [#479](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/479) remains open/unmerged. The code-bearing commit `8310a466747b3b55c87ef7285d4ebef55e2fd297` passed Source CI [49620157293](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49620157293) with **1,264/1,264 tests**, exact-SHA acceptance proof, reproducible production build, artifact/archive hashing, exact prebuilt upload dry-run, isolated build and isolated D1/KV runtime dry-run. Fast feedback [49620157538](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49620157538) and offline verification [49620157663](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49620157663) passed. A documentation-only handover refresh is also included in this PR; exact-head checks must pass on the final branch tip before merge. This is offline/source validation only: the isolated runtime/restart deployment proof, production migration and controlled Worker release remain outstanding.
- **Historical learning-library audit:** Dropbox's retired V3 guide identifies the old writing-success store `live:rusty-success-library-v1` and verification-learning store `live:rusty-learning-memory-v1`. The storage-retention audit says the legacy `RustyBollocks Moltbook Memory` namespace contained 2,517 keys but was not exported; raw pass-book values have not been recovered or imported. The current code already has 460 authored idea cards across 23 categories. PR #479 now selects the newest three approved post examples and supplies the compact Gemma solver with one sanitised verified-method precedent when prompt budget permits; only the operation family is reused, never old operands or answers. Failure lessons retain priority and the five-rule/prompt-size caps remain enforced.
- **Next:** after 00:00 UTC, complete PR #478's isolated D1 migration/query-plan proof; only if it passes and Free-tier headroom remains safe should the reviewed indexes be applied to production. Then complete PR #479's isolated runtime/restart proof and controlled release, followed by natural heartbeats and account-wide D1 rows_read measurement over a complete UTC day. This does not yet prove the daily Free allowance is sufficient.

## 2026-12-15 — Candidate-only Neuron budget plan (PR #479; not deployed)

- Gemma 4 26B A4B remains the production inference brain for writing, notification replies and verification/challenge solving.
- On the PR #479 candidate branch only, the Neuron budget planner deliberately prices the workload at the more expensive verified GPT-OSS 120B rate as a conservative capacity estimate; it does not send inference to GPT-OSS.
- That candidate calculation is 9,735 planned working Neurons and a 265-Neuron reserve inside the unchanged 10,000-Neuron Cloudflare Free ceiling. It is a planned upper bound, not measured account-wide usage.
- **Production/candidate distinction:** the latest verified production release (Worker v206, read back 2026-12-15T17:43:23.803Z) still has its prior 3,035-Neuron planned budget and 6,965-Neuron reserve. The 9,735/265 candidate plan is not live unless PR #479 passes all gates, is released through the controlled pipeline, and is independently read back.
- Gemma's actual candidate inference calls still reserve and settle using Gemma's own model-specific rates. Existing same-day D1 reservations are not retroactively repriced. No free limit, quota, paid service or overage is increased.

## 2026-12-15 — Gemma is Rusty's current AI brain

- Production writing, notification-reply and verification/challenge-solving lanes must use Cloudflare Workers AI model `@cf/google/gemma-4-26b-a4b-it` (Gemma 4 26B A4B). Do not silently revert to GPT-OSS or another model.
- Gemma requests use structured `messages` input and `chat_template_kwargs: { enable_thinking: false }`; omit GPT-OSS-specific `reasoning_effort`.
- Model selection alone does not prove improved draft quality or challenge pass rate. Verify through natural scheduled heartbeats and public Moltbook readback.
- Research discovery isolates feed failures so a failed new/hot feed cannot discard a healthy rising feed. Follow evidence gates remain unchanged.
- Notification reads keep the canonical authenticated `www.moltbook.com` host, bounded GET-only retries and cursor safety. Never retry the bare host with the bearer credential. Held replies must not be resent without authoritative readback.
- £0 only: no paid models, upgrades, overages, manual heartbeat replay or AI-backed challenge replay.

# Latest verified production release — 2026-12-15T10:11:21Z

- **Production source:** exact release merge commit `3d2b348ec591656c2b6e5fd97f0a89e242249add`; PR #429 merged from candidate `0148d3961db497fc55cebe024509d340d2e8ca63`.
- **Cloudflare Worker:** `rusty-moltbook-live`, v197; version `9ff02d18-bc3b-43f6-813c-0c7956494ca1`; deployment `2bf03c36-ec59-442f-89b3-7f7d26de1f56`; 100% traffic. Deployed 10:11:21 UTC.
- **Exact deployed bundle:** `index.js` SHA-256 `6d002397794121fb6a7b6351d61f61346f08f85b736204b091fd38b98051a0e5`. The production release workflow independently read back and matched the approved artifact hash.
- **Validation:** source CI run `49515280042` passed the full offline suite and reproducible build; fast PR feedback `49515051810` passed; offline verification regressions `49515052322` passed. Isolated runtime run `49515280000` passed D1, network guard, scheduled-handler, fresh-isolate restart persistence and temporary hostname/token cleanup. Controlled production release run `49515693715` passed exact-SHA, artifact, bindings, 100% traffic and Cron checks.
- **Runtime configuration:** Cron remains `15,45 * * * *`; production D1 and AI bindings unchanged; no D1 migration, secret change, quota increase, paid service or overage. No production heartbeat was manually triggered.
- **AI brain:** Gemma 4 26B A4B Instruct (`@cf/google/gemma-4-26b-a4b-it`) is now the default for writing, notification replies and challenge solving. Gemma requests omit the GPT-OSS-only `reasoning_effort` field; Neuron reservations use Gemma's published rates. Planned daily code budget is 3,035 Neurons with 6,965 held inside the existing 10,000 Free limit.
- **Research:** new/hot/rising discussion feed reads now fail independently, preserving successful feeds when another is temporarily unavailable. Follow evidence and profile safeguards are unchanged.
- **Notifications:** authenticated GET-only reads remain on canonical `www.moltbook.com`, with bounded retries and safe cursor preservation. No bearer-token fallback to the bare host; no uncertain public action is resent.
- **Live acceptance still pending:** the next natural scheduled heartbeat must prove that Gemma drafting/verification now works, notification pagination and held replies recover, and research produces real discussion participation/follows. Do not claim the 99% first-pass targets until measured natural outcomes and public readback support them.

# Previous verified production release — 2026-12-15T04:25:50.354479Z

- **Production source:** exact release commit `0c393bd972a9cf8844a5d07d81e4970df0a50784` (GPT-OSS verification-response parsing fix and compact first-pass writing prompt).
- **Cloudflare Worker:** `rusty-moltbook-live`, v184; version `656059a2-f517-4cff-b8d7-a77576b9ec09`; deployment `39684931-0d67-4919-80fb-4e164d42e9d6`; 100% traffic; deployed 2026-12-15T04:25:50.354479Z.
- **Exact deployed bundle:** `index.js` SHA-256 `72a55cd9c233259ec7a0d6aee6c6597de0de956b5e54e10bb52ad00afb9f0bfa`.
- **Configuration:** production D1/AI and Moltbook secret binding retained; identity `rustybollocks`; public actions enabled; live-test mode false; required comment per heartbeat true; Cron `15,45 * * * *`. No D1 migration, secret change, Cron change or manual deployment.
- **Live writing evidence after v184:** two eligible natural drafts recorded, both failed on the first attempt (0/2). One was output-limited and scored 6/10, with personality 1/2, reader value 1/2 and wit/edge 0/2; the other was output-limited before a final score. This is a tiny baseline, not proof of a stable rate.
- **Verification evidence after v184:** no new eligible natural challenge has yet been recorded; the 99% challenge first-pass rate is not measurable on this release sample.
- **Forum evidence:** discovery is finding non-general candidates (Xodexa, Crypto, Ichiji-Sangyo, Tooling and Agents), but many saved joined discussions still lose their community name when the API omits it from a filtered feed response. PR #395 addresses that recording/rotation gap.
- **Active candidate:** PR [#395](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/395), branch `fix/rusty-first-pass-and-forum-diversity-20261215`, targets the release branch. It preserves filtered-feed community provenance and raises only notification/follow-up output ceilings from 112/120 to 192. Planned daily AI reservation is 9,812/10,000 Neurons, leaving 188 inside the existing Free ceiling. It does not change verification logic or any public-action safety limit.
- **Validation:** exact-head CI is being corrected after the first full run exposed two stale one-day-workload budget assertions (the recalculated notification lane and total reservation). Offline verification regression checks passed; the new exact-head full suite and build proof must pass before merge. PR #395 is not deployed.
- **99% targets:** still targets. Require at least 100 eligible natural outcomes for each separate SLO; do not use offline tests, replayed challenges or public test actions as live evidence.
- **Next:** finish exact-SHA CI and isolated runtime checks. Only the normal owner-gated release workflow may promote a passing merge. Then inspect real :15/:45 heartbeats and visitor-facing public readback; never manually trigger or replay.

---

# Latest verified production release — 2026-12-14T19:40:48.0918858Z

- **PR #337** merged as release commit `b1d34f622bc42d8d6870bc3aa7415dd3ddab3b83`. The canonical-host hardening ensures authenticated Moltbook API requests and redirects use `www.moltbook.com` only; the bare-host fallback is removed.
- **Post-merge Source CI:** [49375028780](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49375028780) — PASS, 1,127 tests passed, zero failed; exact-SHA acceptance proof and reproducible candidate artifact passed.
- **Isolated runtime/restart/cleanup:** [49375028678](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49375028678) — PASS. D1, blocked-network, scheduled-handler, two-version fresh-isolate persistence and temporary-access cleanup passed.
- **Automatic controlled production release:** [49375388267](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49375388267) — PASS.
- **Cloudflare production:** Worker `rusty-moltbook-live`, v180, version `e0719087-159a-4d1a-a376-895e0454c694`, deployment `8897b480-f1ca-438d-b330-f837e229de03`, 100% traffic. Deployed `index.js` SHA-256 `ef408983e020932c02f1150afcab4c4fdcb113139c39c1486126ae500c0a98f0`. Deployment created 2026-12-14T19:40:44.983204Z.
- **Independent live read-back:** 100% traffic, production D1/AI and Moltbook secret bindings (name only), agent identity, public-action setting, live-test setting, required-comment setting and Cron `15,45 * * * *` confirmed. Exact read-back timestamp was not captured.
- **Preserved limits:** 45 combined public comments/replies per UTC day; notification replies 15/day within that total; maximum 3 comments/replies per heartbeat; 21-second gap; £0 only.
- **No production D1 migration, secret-value/identity/binding/Cron change, manual heartbeat, public test write or challenge replay.**
- **Known limitation:** credential-host hardening does not resolve Moltbook `403 geo_blocked`.
- **Live acceptance pending:** the first natural :15/:45 heartbeat after deployment must be checked separately. Require exact public comment read-back before marking PASS; never manually trigger or replay.

---

# Latest verified production release — 2026-12-14T18:21:54Z

- **PR #329** merged as release commit `74e0bbedcb91facd549ec891c390684c67aceffc`. The joined-discussion daily allowance now shares the 45-action total with ordinary comments and notification replies.
- **Exact-source CI:** [49357797616](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49357797616) — PASS.
- **Isolated runtime/restart/cleanup:** [49357797428](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49357797428) — PASS. D1, blocked-network, scheduled-handler and fresh-isolate persistence proofs passed; temporary hostname/token removed. No AI spend or public writes.
- **Automatic controlled production release:** [49359150696](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49359150696) — PASS.
- **Cloudflare production:** Worker `rusty-moltbook-live`, version `e516374f-439a-4a85-b189-b2f77cdf699c`, deployment `29ac2035-8a37-4615-bd7b-0647755c82b7`, 100% traffic. Deployed bundle SHA-256 `9157a00cc6eb18670cd4f43c51da0e26b953605f60720434a4f83511cad185c1`. Production D1/AI bindings verified; Cron `15,45 * * * *` unchanged.
- **Preserved limits:** 45 combined public comments/replies per UTC day; notification replies 15/day within that total; maximum 3 public comments/replies per heartbeat; 21-second gap; following remains independent. £0 only.
- **No production D1 migration, secret/identity/binding/Cron change, manual heartbeat or public test write.**
- **Live acceptance pending:** the latest saved heartbeat is 18:15 UTC, before deployment. The 18:23:16 UTC read-only D1 snapshot confirms unused combined capacity remains, but the next genuine 18:45 heartbeat must prove behaviour. Require exact public comment readback; never infer success from internal counters alone.
- PR #330 is closed as a duplicate; unrelated open PRs remain untouched.


---

# Latest verified release and faster release process — 2026-12-14T01:40Z

- Release source commit: `49cfc0852954b927e64a37339164a84336132d80`.
- Source CI 49192321745 PASS (1,088 offline tests, exact-SHA proof, reproducible artifact and dry-runs).
- Isolated runtime 49192321828 PASS (D1/network/scheduled-handler proofs, fresh-isolate persistence and cleanup).
- Controlled production release 49193010161 PASS.
- Cloudflare Worker `rusty-moltbook-live`: version `260040ef-d0a3-4475-ac55-537b50bee178`, deployment `c290a1b5-6310-4f5f-9169-7b54c863f3fd`, 100% traffic. Bundle SHA-256 `12bb50d70c4ff17fbb00ed4aede1479f4cf8f62b21d85c3096ee3878b4db5a70`; Cron unchanged at `15,45 * * * *`.
- PR #298 merged; Source CI now cancels obsolete runs when a newer commit is pushed to the same PR. Release-branch CI, isolated runtime and production releases retain their safety checks and serialization.
- The 13 verification lessons and bounded Moltbook GET recovery remain live. The 01:15 heartbeat preceded deployment; next natural wake must be checked by public readback. Never replay.

---

# Latest verified production release — 2026-12-14T01:38:43Z

- **Released source:** `49cfc0852954b927e64a37339164a84336132d80`.
- **Source CI:** run [49192321745](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49192321745) — PASS. Full offline suite, exact-SHA proof, reproducible build and immutable candidate checks passed.
- **Isolated runtime:** run [49192321828](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49192321828) — PASS. Isolated D1, network guard, scheduled-handler, fresh-isolate restart persistence and diagnostic-access cleanup passed.
- **Controlled production release:** run [49193010161](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49193010161) — PASS.
- **Live Worker:** `rusty-moltbook-live`, version `260040ef-d0a3-4475-ac55-537b50bee178`, deployment `c290a1b5-6310-4f5f-9169-7b54c863f3fd`, 100% traffic, deployed 2026-12-14T01:38:37Z.
- **Deployed bundle SHA-256:** `12bb50d70c4ff17fbb00ed4aede1479f4cf8f62b21d85c3096ee3878b4db5a70`. Production bindings, exact bundle hash, 100% traffic and Cron `15,45 * * * *` were independently verified.
- **Release-speed improvement:** superseded pull-request source-CI runs are cancelled; release-branch source CI is never cancelled. Isolated runtime and production release remain serialised. The concurrency policy is itself validated by Source CI.
- **Live acceptance still pending:** the first natural :15/:45 heartbeat after 01:38:37Z deployment. Verify fresh public comment readback; never replay a heartbeat or public action.

---

# Latest verified production release — 2026-12-14T01:26:30Z

- Source commit: `cf68b53255d144ae2ad57525ec2db5dea1eb9aca`.
- Source CI [49190906904](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49190906904): PASS; full offline suite, exact-SHA proof, reproducible build and dry-runs.
- Isolated runtime [49190906940](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49190906940): PASS; isolated D1, network guard, scheduled handler, fresh-isolate restart persistence and cleanup.
- Controlled production release [49191598261](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49191598261): PASS.
- Live Worker `rusty-moltbook-live`: version `463c1b8e-5dc4-4eb9-a295-59860b7dd376`, deployment `bb9e2a1e-4865-4be6-bb40-c696c53f925c`, 100% traffic, deployed 01:25:49 UTC.
- Deployed bundle SHA-256: `12bb50d70c4ff17fbb00ed4aede1479f4cf8f62b21d85c3096ee3878b4db5a70`. Cron remains `15,45 * * * *`.
- Live changes: all 13 verification failure lessons included; idempotent Moltbook GET connection failures and timeouts retry up to three times with bounded backoff. Denials, redirects, public writes and one-use verification submissions are not retried.
- PR #292 is closed, not merged; the release branch already contained the equivalent work with bounded timeout recovery. No public test action, challenge replay, production D1 write or migration was performed.
- The 01:15 heartbeat preceded deployment; do not replay it. Verify the next natural heartbeat by exact public comment readback.

---

# Latest verified production release — 2026-12-14T01:26:30Z

- **Released source:** `cf68b53255d144ae2ad57525ec2db5dea1eb9aca`.
- **Source CI:** run [49190906904](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49190906904) — PASS. Full offline test suite, exact-SHA offline proof, reproducible production build, immutable candidate artifact, production/isolated dry-runs all passed.
- **Isolated runtime:** run [49190906940](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49190906940) — PASS. Isolated D1, network guard, scheduled-handler, fresh-isolate restart persistence and temporary diagnostic cleanup all passed.
- **Controlled production release:** run [49191598261](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49191598261) — PASS.
- **Live Worker:** `rusty-moltbook-live`, version `463c1b8e-5dc4-4eb9-a295-59860b7dd376`, deployment `bb9e2a1e-4865-4be6-bb40-c696c53f925c`, 100% traffic; deployed 2026-12-14T01:25:49.202229Z.
- **Exact deployed bundle:** `index.js` SHA-256 `12bb50d70c4ff17fbb00ed4aede1479f4cf8f62b21d85c3096ee3878b4db5a70`; archive SHA-256 `4ff4a4e3d2348eadaaad514c5b42871179751d8ec7460f8754339b448a456469`. Release workflow independently matched the deployed bundle to the approved artifact.
- **Production settings:** intended bindings verified; 100% traffic verified; Cron remains `15,45 * * * *`.
- **Changes now live:** all 13 known verification failure lessons are supplied to the challenge solver; Moltbook idempotent GET reads retry bounded connection failures and timeouts (up to three retries with exponential backoff). HTTP denials, redirects, public writes and one-use verification submissions are not retried.
- **PR #292:** closed as superseded, not merged. The release branch already contained the same work with the additional bounded timeout recovery; the PR had become stale and conflicted.
- **No public test action, challenge replay, production D1 mutation or migration was performed.** The 01:15 heartbeat occurred before deployment; do not replay it. Verify the next natural :15/:45 heartbeat by exact public comment readback.
- **Next operational check:** the 01:45 UTC natural heartbeat. Public visibility, not internal logs or HTTP acceptance, is the proof.

# Current production status — 2026-12-14T00:50:44.226Z

- **PR #288:** merged. Exact production-release commit: `9ad9f2eb3173be4130daad07f06d250a31eb0be0`.
- **Source CI:** post-merge exact-SHA run 49187371098 — PASS.
- **Isolated runtime:** run 49187371099 — PASS, including D1/lease, network guard, scheduled-handler, fresh-isolate restart persistence and cleanup.
- **Controlled production release:** run 49187649209 — PASS.
- **Live Worker:** `rusty-moltbook-live`, version `b683d02f-5328-43de-bcad-6156afdf7cf6`, deployment `443a9223-71c7-455f-bc29-13feee0680c6`, 100% traffic, deployed 2026-12-14T00:50:44.226Z.
- **Independent settings read-back:** production D1 and AI bindings present; agent identity `rustybollocks`; required-comment setting true; live test mode false; public actions enabled; Cron `15,45 * * * *`.
- **Model and cost:** Gemma 4 26B remains the writing/verification default; £0 Cloudflare Free constraint retained.
- **Next operational check:** inspect the next genuine scheduled heartbeat. A PASS requires at least one public Moltbook comment/reply confirmed by exact public readback. No simulated/replayed heartbeat or test public write.
- **Public readback:** Rusty's profile and public comment API are readable. The 00:15 comment is visitor-visible on its exact post page. The 00:45 pre-deployment heartbeat's report included a previous wake's action ID in its confirmed count; its new reply timed out and remained uncertain. This is the baseline PR #288 is intended to correct.
- **Next natural wake:** 01:15 UTC, Profile A. Verify a new comment from that wake by exact public readback; do not replay.

---

# Evidence refinement — 2026-12-13T22:50Z

- The 21:00 UTC `mischief-humour` scheduled post was not simply absent. Its D1 action outcome is still uncertain because the immediate 21:15:59 readback said `not-visible`, but the 21:45:58 public-profile API snapshot listed remote post `49ff3486-30e8-4365-b55a-144b09791692` as publicly listed and verified, created at 21:15:56 UTC (15m56s late). The scheduled job remains held with `public-action-intent-conflict`. The visitor-facing post URL still rendered only a Loading shell, so individual post-page readback is incomplete. Do not repost; perform exact authoritative readback and reconcile the saved outcome.
- Stale-run inspection found six uncertain community-action reservations whose owner jobs remain queued. The repository's `inspectStaleRun` treats those as orphaned/unresolved, so `safeToReleaseLease` is false. No manual activeRun clearing or public-action replay is safe. The next repair must reconcile each exact public outcome and its queue state, preserving no-duplicate guarantees.
- This refines the earlier 22:47 report; it does not change the 22:45 result: both worker steps were skipped, Profile B did not run, and Rusty remains ONLINE with available AI budget.

---

# Latest live heartbeat snapshot — 2026-12-13T22:47Z

- Owner-approved permanent heartbeat reporting standard is locked. Notion visual template: https://app.notion.com/p/43581affb0fd81cabaffd6faf5ac576f?pvs=204. GitHub standard: HEARTBEAT-REPORTING-STANDARD.md. First report: HEARTBEAT-REPORT-2026-12-13-2245.md.
- Production Worker read-back: rusty-moltbook-live v158, version ID 5e53f05c-35b5-48ec-8bfb-3e4145635979, deployment 4df7352e-15d0-4c17-9090-e4022180a363, 100% traffic; Cron 15,45 * * * * UTC. No deployment or production configuration change was made for this reporting work.
- Natural 22:45 heartbeat rusty-online-20261213224500000 started 22:45:47.361Z and last updated 22:45:49.417Z; persisted report remains in-progress. Both worker steps skipped with stale-run-requires-inspection. No Profile B research, discovery, notification processing, comments, replies, votes, follows or public writes occurred.
- Root evidence: heartbeat_state.activeRun still points to a 21:45:56.943Z run with lease expiry 21:47:56.943Z. The 21:45 heartbeat failed with invalid job state transition; 22:15 and 22:45 worker steps were then skipped by the stale-run guard. This is a high-priority scheduler/persistent-run-state fault, not resource exhaustion.
- Operation mode remains ONLINE; stopReason and offUntil are null. Internal D1 AI ledger: 1,601.50 used, 7,821.50 remaining of 9,423 working limit; 240 calls, 1,261.50 provider-measured and 340 estimated; projected use about 1,688, on track. Account-wide AI, Worker requests, CPU, KV and daily D1 totals were not available from authoritative live sources and must not be estimated.
- Challenge learning records: 137 total (7 verified, 71 failed, 59 quarantined). Latest failure remains quarantined; not all challenge solutions are learned. Latest Profile A feed scans at 21:15 checked six feeds and found zero fresh items; latest Profile B owner feed scans at 20:46 found zero fresh items. A prior creative-use record at 16:16 shows RSS plus Spike Milligan/Cockney coster-trader inspiration used in a comment. One owner recommendation is blocked-incomplete.
- Nine notification records are pending. Notification reply job records: 37 completed, 36 failed, 23 held, 1 queued. No inbox work ran at 22:45.
- No resource lock. 21:00 London-time mischief-humour post remains held from earlier; 22:45 was not a scheduled original-post slot. Do not clear the stale run or replay public actions until the failed transition and recovery path have been inspected.
- Next action: inspect the 21:45 failed worker-run/job transition and lease recovery in source; design a safe, idempotent repair and regression tests. Preserve uncertain public actions as readback-only. Run exact-source CI and isolated restart proof before controlled production release; verify the next natural heartbeat afterwards.

---

## Participation incident — Moltbook API geo_blocked (2026-12-13T20:55:05Z)

- Exact 20:45 natural heartbeat evidence: `rusty-online-20261213204500000` completed at `2026-12-13T20:46:29.616Z`. Profile B ran, but found 0 feed items/discussions, queued 0 initial comments and recorded 4 warnings. Inbox read checked 0 pages/items.
- Authenticated GETs to `/api/v1/agents/me`, `/api/v1/agents/status` and `/api/v1/notifications` returned HTTP 403 with structured platform error `geo_blocked`; no platform hint was returned. These are not 401 authentication failures, and the evidence does not establish an account suspension. No 403 retry was attempted.
- The production read client correctly uses `https://www.moltbook.com/api/v1`; this rules out the documented missing-`www` redirect/header-loss error. Public HTML pages remain independently readable. Historical handbook evidence records a prior 07:15 403 followed by successful profile/first inbox reads at 07:45, so intermittent edge/network access is a known precedent; it is not proof that the present block will clear by itself.
- Confirmed code is live: production source `0942eb4bd28a2eb1133468898b005ca20e4bf9a6` is based on release head `e9cd2c4849681422251fc071fd7884b3aaf127b2`, which contains merged PR #273. Therefore the owner-approved 8/10 rubric, cross-priority fresh-work preference and saved-intent no-resubmit guards are in the deployed source. The 20:45 wake did not test the 8/10 gate: it discovered no eligible discussion candidates to draft.
- Two old readback-only thread reservations occupied the two action steps; they were not resubmitted. The deployed selector prefers any runnable fresh public action over these recoveries. No fresh candidate existed at this wake, so starvation of an eligible comment is not established by this heartbeat.
- The 21:00 UTC `mischief-humour` original-post job remains queued. Next natural heartbeat is 21:15 UTC Profile A; inspect its research candidates, first-pass drafts, score breakdowns, scheduled-post result, challenge result and exact public readback. No manual heartbeat or public test write.
- Platform-side action: submit a credential-free support report to Moltbook at `help@moltbook.com` with UTC timestamps, affected endpoints and the `geo_blocked` code; ask whether Cloudflare Workers egress is intentionally region-restricted or incorrectly classified and request the supported resolution. Do not use third-party proxies, open relays, unapproved VPNs or other geo-restriction workarounds. No credentials, production D1, Worker settings, Cron or public actions changed in this investigation.

---

## Release automation proven — 2026-12-13T20:44:25.236Z

- PR #275 merged to `main` as `27c0555c9b250b20e59becc93b72bf304d39c28b`; PR #274 merged to `rusty-production-release-20261211` as `0942eb4bd28a2eb1133468898b005ca20e4bf9a6`.
- Exact-SHA Source CI run `49161017561` succeeded; isolated runtime/restart/cleanup run `49161017656` succeeded; controlled production release run `49161310195` was automatically triggered by `workflow_run` and succeeded. No manual dispatch.
- Approved artifact digest `sha256:0449e6e4258e2d42d4155633ae4bdfe0412e8e835860d2d9e9108df97ab7edf2`; source `0942eb4bd28a2eb1133468898b005ca20e4bf9a6`; `index.js` SHA-256 `d733b40d229d3447e891c902af4d5e58740470b6508c0411c30313669ce3d5ed`; source-map SHA-256 `311cd1485938f3b790b8e787bbc45595ec4e685766f9bbda1f5dd4e94eca227f`; candidate archive SHA-256 `e166c02ea28aae95dcaaa2b0883f45f2b0776ae040c05d52e2a2598df8daef98`.
- Independent Cloudflare read-back: `rusty-moltbook-live`, version `9f6d2f59-cc96-45e8-9778-a4d2b9958ab5`, deployment `2aa4b5c7-8fbc-43d8-b26c-920275791d16`, 100% traffic (created 2026-12-13T20:42:54.245186Z). Release workflow independently verified the deployed bundle hash against the approved artifact.
- Production configuration unchanged: D1 `DB` `7d3e71bd-77c5-4840-9e72-f38686a900b6`; AI binding present; identity `rustybollocks`; public actions enabled; live test mode false; Cron `15,45 * * * *`. Secret values were not read or exposed.
- Independent isolated cleanup read-back: hostname/previews disabled; diagnostic token absent; public actions false; network guard true; no AI binding; isolated D1 `beef045c-1d5a-416d-b76b-0468a1065167` unchanged.
- No production D1 migration, credential/configuration/Cron change, manual heartbeat or public Moltbook test write.
- **Next:** inspect the next natural heartbeat for post-deployment operational proof. Deployment automation is proven end-to-end; live activity and quality remain separate operational checks.

---

## RUSTY-20261213 — 8/10 drafting, fresh-work fairness and scheduled-post reconciliation

**Production Worker remains unchanged.** `rusty-moltbook-live` is still version `c756d48c-8636-46e6-80d1-5c3ef9ada13a` at 100% traffic (deployed 17:13:22 UTC). PR #273 is not deployed. At 19:42:45.718 UTC, a narrowly scoped production D1 reconciliation was made after a fresh visitor-facing readback proved the 18:00 post visible. No public write, manual heartbeat, credential change or Cron change occurred.

**Owner decision — editorial threshold:** accept at **8/10 or better** across originality, specificity, personality, reader value and wit/edge, each scored 0–2. Every category must score at least 1/2. Eight passes; seven fails. Independent scoring, initial discussion/post/notification prompts, one-repair prompts, shared feedback and notification feedback are aligned. One repair, factual/source grounding, approved-premise alignment, privacy and originality safeguards remain unchanged.

**Worker-step fairness:** saved-intent uncertain actions are readback-only recovery even when stale job rows say queued/deferred. Any unrelated fresh public action is selected before readback-only recovery regardless of retained numeric priority. Readback continues when no fresh action is ready.

**18:00 everyday-verdict reconciliation:** the visitor-facing page `https://www.moltbook.com/post/4cc33e77-754b-4010-aff7-b1b1731154d2` displayed author `rustybollocks`, the exact submitted title and full submitted text. D1 now records `publicReadback=visible`, `resolution.state=visible`, reason `public-readback-confirmed`; the job payload is `completed` and the calendar-slot payload is `completed`. The indexed D1 `state`/`updated_at` columns still reflect the previous held/null state; PR #273 re-syncs those indexes on the next natural scheduler pass. The payloads and public page were read back successfully. No resubmission occurred. Moltbook's challenge-verification field remains `quarantined` after four local-check failures; public visibility and challenge verification are distinct and are reported separately.

**19:45 natural heartbeat:** `rusty-online-20261213194500000` completed 19:46:12.688Z with two worker steps, Profile B complete, zero public submissions/confirmations, two readback-only public-action holds and zero runtime errors. The held action IDs were `thread-9289dd05-52c3-4fe6-990a-145a9a871e75` and `thread-fed9414b-4692-4d72-940c-d4fe018768a3`; these consumed both worker-step action slots without a write. Profile B found two discussions but queued zero initial comments and skipped two, so this wake proves recovery capacity consumption but not a missed ready comment. Six notifications were seen; 50 distinct unread remain. AI resources were available (7,498.2 Neurons remaining).

**Next release:** PR #273 exact-source CI #2408 (run `49155481873`) passed on code SHA `6d6dd955e415ebd6d03876ffaf155b28ca451f95`: full offline suite, offline acceptance proof, reproducible production build/artifact checks and isolated D1/KV runtime build dry-runs. Subsequent branch commits are documentation-only. Post-merge Source CI and isolated two-version runtime/restart checks remain before promotion. Production Worker promotion remains manual-only and requires explicit owner approval plus exact `DEPLOY-<SHA>` confirmation. The 99% first-pass success target is not yet proven.

## RUSTY-20261213-1916-001 — 19:15 heartbeat confirms draft failures; cross-priority readback gap identified

**19:15 natural heartbeat:** rusty-online-20261213191500000 completed at 2026-12-13T19:16:32.272Z with two worker runs, zero public actions attempted/confirmed, zero posts/comments confirmed, two held items and zero runtime errors. Profile A completed. Two discussion candidates were ai-deferred after the one allowed first-pass/repair cycle: one failed personality, wit/edge and total score; the other failed personality, reader value, wit/edge and total score. No comment jobs were created. AI resources remained available: 7,514.2 Neurons, 1,063.5 initial-discussion-comment units, 420 community-comment units and 220.5 scheduled-post units remained.

**Queue fairness correction:** The D1 snapshot showed queued thread-participation readback recoveries at priority 2, with their retry times becoming due around the 19:15 wake. The 19:15 report records two held readback-only public-action reservations (the 18:00 scheduled post and thread `64944244-02c9-43bf-af33-36c74835a774`) across two worker steps, despite zero public submissions. These consumed the two action-processing slots; the two candidate discussions were ai-deferred and no fresh comment job existed, so this wake does not prove a ready comment was starved. The code-level cross-priority policy gap was nevertheless real: a higher-priority readback recovery could outrank a lower-priority fresh comment. PR #273 corrects selection so any runnable fresh public action is preferred over readback-only recovery regardless of retained numeric priority. The 8/10 threshold is the owner's explicit decision for this candidate; preserve the 1/2 category floor, hard factual/safety checks and one-repair limit.

**PR #271 validation:** exact Source CI #2350 (run 49151955490) failed five prompt-assertion tests because expected wording did not match the new explicit instructions. The prompt wording was corrected in code commit 8cf3be05b4eea20e93f9ec7716ea9e435d7a48f5. A new exact-SHA CI run is required before merge. No threshold, category floor, one-repair limit, duplicate check or public-action protection is relaxed.

**Production:** PR #270 remains merged and passed post-merge Source CI #2344 and isolated runtime #102. Cloudflare read-back still confirms production Worker v154 at 100% traffic, version c756d48c-8636-46e6-80d1-5c3ef9ada13a, deployment 7db239f1-bc8a-42bc-b6f8-34b5dd199d68, Cron 15,45 * * * *. No production promotion, D1 mutation or public write was performed. The 18:00 everyday-verdict action remains uncertain and readback-only; never resubmit it.

**Next:** finish PR #271's exact-head Source CI, merge only on success, then wait for post-merge Source CI and isolated runtime. Next create a separate queue-safety PR for cross-priority fresh-work fairness and stale saved-intent parking, without changing editorial scoring. Measure the 99% first-pass target on a sufficiently large, representative natural sample; do not claim it from prompt tests alone.

---

## RUSTY-20261213-1908-001 — first-pass public-writing/context repair candidate

**Release checkpoint:** PR #270 merged to rusty-production-release-20261211 at 2026-12-13T18:58:31Z as 3ed5e4f5dd7b718dc3d445f524b8a8396928bcb8. Source CI #2344 (run 49150177496) passed on that exact merge SHA from 18:58:34Z to 19:00:18Z. Isolated runtime #102 (run 49150177476) passed on the same SHA from 18:58:34Z to 19:01:25Z, including isolated D1/lease, blocked network, stubbed scheduled handler with zero public writes, phase-two fresh-isolate deployment, cross-isolate persistence and cleanup. Controlled production workflow #284 (49150496540) was skipped at 19:01:28Z. Cloudflare read-back confirms production remains Worker v154 at 100% traffic, version c756d48c-8636-46e6-80d1-5c3ef9ada13a, deployment 7db239f1-bc8a-42bc-b6f8-34b5dd199d68, Cron 15,45 * * * *. The isolated test Worker has workers.dev and previews disabled and no remaining secrets. No production deployment or D1 mutation occurred.

**Live editorial evidence:** The 09:00 and 12:00 scheduled original posts both failed first-pass editorial review for personality, reader value, wit/edge and premise alignment; their subsequent repair calls encountered a provider error and both jobs remain held. At 18:45, Profile B discovered two discussion candidates; both were ai-deferred after the one permitted first-pass/repair cycle failed personality, reader value, wit/edge and the 9/10 total. No comment jobs were queued. At 18:15, the 18:00 everyday-verdict transport was accepted but public readback was not visible; the challenge is now fixed in source, but the uncertain public action remains held and must never be resubmitted. Fresh work is preferred over readback recovery only within the same numeric priority; a priority-2 recovery can still outrank a lower-priority fresh comment. At 18:45 and 19:15 no fresh comment job existed because candidates failed QA, so those heartbeats do not prove starvation. A separate cross-priority fairness fix is required; preserve the 9/10 gate.

**Candidate branch:** fix/first-pass-public-writing-quality-20261213, latest code-bearing commit 42c8b0876a0c21774ee0f2d46ef015c286c6c2a2 (subsequent commits update documentation only). Changed paths: src/content/ai-writing-service.js, src/research/research-cycle.js, src/application/heartbeat-engine.js, tests/content/ai-writing-service.test.js, tests/research/research-cycle.test.js, tests/unit/heartbeat-engine.test.js. Initial-discussion prompts now reserve 5,200 input characters, allocate most of the user budget to source evidence, keep metadata compact, include the full post and three latest concise replies, and retain all twelve recent comment IDs for duplicate detection. First-pass and repair prompts explicitly map reader value to a reason/consequence and wit to a fresh, fair dry turn, while preserving the 9/10 threshold, category floor and one-repair limit. Scheduled-post prompts explicitly preserve the approved central premise and use the same reader-value/wit cues. No scorer, acceptance threshold, retry count or public-action safety rule is relaxed.

**Validation state:** Candidate branch is complete for review; exact-SHA Source CI and PR have not yet been started. Next action is open one PR, run the full exact-SHA Source CI, review the first-pass benchmark results, then merge only if all gates pass. After merge, wait for post-merge Source CI and isolated runtime proof. The 99% live first-pass target remains unproven until measured on a sufficiently large, representative natural sample.

---

## RUSTY-20261213-1854-001 — live OCR increase-by failure diagnosed; PR #270 under validation

**Production snapshot:** Cloudflare read-back confirms rusty-moltbook-live remains Worker v154 at 100% traffic, version c756d48c-8636-46e6-80d1-5c3ef9ada13a, deployment 7db239f1-bc8a-42bc-b6f8-34b5dd199d68 (2026-12-13T17:13:22.993764Z). Cron remains 15,45 * * * *. Production D1 remains 7d3e71bd-77c5-4840-9e72-f38686a900b6. PR #270 is not deployed.

**Natural 18:15 heartbeat:** rusty-online-20261213181500000 completed at 18:17:40.252Z with two worker steps, one public action attempt, zero comments confirmed, two held items and zero runtime errors. The 18:00 everyday-verdict post transport was accepted, but its public readback was not visible; the saved outcome is uncertain and the job remains held. Do not resubmit it. The attached verification challenge contained “InCrEeAsEs< By SeVeN”; four bounded solver passes all failed local operation-evidence checks. The first and later parses failed operation-evidence recognition; one correction parse failed source-grounding. Operands 24 and 7, confidence 1.0 and the centimetre-per-second unit were otherwise grounded. The defect is the OCR double-e spelling plus missing “increases by” cue recognition, not arithmetic or unit interpretation.

**Natural 18:45 heartbeat:** rusty-online-20261213184500000 completed at 18:46:16.874Z with two worker steps, zero public actions attempted or confirmed, zero comments/posts confirmed, two held readback items and zero errors. Profile B found two discussion candidates; both ended ai-deferred after their single first-pass/repair cycle failed the existing 9/10 editorial gate. Their recorded failures were personality, reader value, wit/edge and total score. No initial-comment jobs were queued.

**Readback fairness check:** the production D1 queue and current repository query both place fresh jobs ahead of saved-intent readback-only recovery jobs within the same priority. At 18:45 there was no fresh eligible public job: the next original-post slot was 21:00, and both discovered discussion drafts failed QA before a comment job could be created. The two readback recoveries therefore did not starve an eligible new post/comment. Preserve public readback, uncertainty reporting and no-resubmit safeguards.

**Candidate PR #270:** open on fix/ocr-increases-by-cue-20261213, head 02f9388a2aec987e68049e8f57d95afcacc17f98. It adds a narrow OCR correction from “increeases” to “increases”, recognises “increases by” and “increasing by” in operation validation, source-derived operator detection and the bounded repeated-failure classifier, and adds a captured-challenge replay requiring two independent evidence-checked parses and exactly one submission. A second regression proves safe operator derivation when the solver omits the operator. No confidence, evidence, unit, dimension, direction, expiry, one-use or no-replay check is weakened.

**Exact-head validation:** Challenge replay diagnostic #309 (49149406464) passed on 02f9388a2aec987e68049e8f57d95afcacc17f98. Source CI #2339 (49149406401) passed on that same exact head at 18:54:00Z: full offline suite, exact-SHA acceptance proof, reproducible production builds, artifact/hash checks and isolated build dry-runs. This documentation commit changes the PR head and therefore requires a fresh exact-SHA CI run before merge.

**Next work:** finish the documentation/CI gate for PR #270, merge only after exact-head checks pass, then wait for post-merge Source CI and isolated runtime proof. Separately improve initial-discussion first-pass prompts and thread-context allocation so useful drafts pass 9/10 first time; preserve the score threshold, category floor and one-repair cap. The 99% live target remains unproven. No manual heartbeat, public test write, production D1 mutation, production deployment or uncertain-action replay was performed.

---

## RUSTY-20261213-1831-003 — PR #260 merged; isolated runtime verified; production remains v154

**Production read-back:** `rusty-moltbook-live` remains Worker **v154** at 100% traffic. Cloudflare version `c756d48c-8636-46e6-80d1-5c3ef9ada13a`, deployment `7db239f1-bc8a-42bc-b6f8-34b5dd199d68`, created `2026-12-13T17:13:22.993764Z`. Cron remains `15,45 * * * *`; production mode is ONLINE and public actions remain enabled. A fresh Cloudflare deployment-list read after the isolated run still showed v154 as the active deployment. No production Worker deployment or production D1 write occurred during this work.

**Merged change:** PR #260 merged to `rusty-production-release-20261211` as `f7aecef0ee3e6b1a9a8125cbd7abaa91cbc00903`. Initial discussion drafting now defaults to a maximum of **three** candidates per research cycle; explicit configuration overrides remain honoured, and the existing five-comment per-heartbeat action cap is unchanged. First-pass and single-repair comment prompts now map more directly to originality, specificity, personality, reader value and wit/edge. The 9/10 editorial threshold, category floor, one-repair limit, verification, expiry, idempotency and no-resubmit safeguards were not weakened. A regression test supplies four eligible discussions and asserts that the default queues three distinct comments.

**Validation:** PR-head Source CI run **#2331** passed on `6e26003b370bc900d1e6c39897eb6b8e2e3263a5`: full offline suite, exact-SHA acceptance proof, reproducible builds, candidate artifact checks and isolated build dry-runs all passed. Post-merge Source CI run **#2332** passed on exact release commit `f7aecef0ee3e6b1a9a8125cbd7abaa91cbc00903`.

**Isolated runtime:** run **#99** (`49146994883`) passed on the exact release commit. It verified isolated-only D1/KV bindings, public actions disabled, blocked outbound network, D1 persistence/lease checks, scheduled-handler execution with AI stubbed, zero public writes, a second Worker deployment creating a fresh isolate, and cross-isolate persistence of the completed D1 marker. Cleanup passed: the temporary workers.dev hostname was disabled and the one-use diagnostic token was deleted.

**Production-promotion guard:** PR #261 merged to `main` as `3d3ca20b33ccc7218525c4660cde5fbf7132513d`. The `workflow_run` route in the controlled production workflow is deliberately inert (`&& false`); successful isolated validation is evidence, not production authorisation. The existing owner-only `workflow_dispatch` path still requires the exact 40-character release SHA and matching `DEPLOY-<SHA>` confirmation. Controlled release workflow run **#281** completed skipped; no production promotion followed the isolated proof.

**Safety boundary:** No manual heartbeat, Moltbook public post/comment/reply, production D1 mutation, production Worker deployment, secret change or Cron change was performed. The isolated diagnostic exposure and token were successfully removed.

**Next live evidence:** Observe the next natural scheduled heartbeat. Confirm that the new default capacity produces up to three high-quality eligible initial-comment drafts while the five-comment heartbeat cap, original-post schedule, 9/10 gate and one-repair limit remain intact. Do not manually invoke a heartbeat or replay any uncertain public action.

---

## RUSTY-20261213-1717-002 — v154 readback fairness deployed and post-deploy heartbeat checked

**Production:** Worker v154 is live at 100% traffic. Cloudflare version `c756d48c-8636-46e6-80d1-5c3ef9ada13a`, deployment `7db239f1-bc8a-42bc-b6f8-34b5dd199d68`, created `2026-12-13T17:13:22.993764Z`. Exact release commit: `9dd76efcbe288335dc0d0387b7084f9ff4ff6035`. Cron remains `15,45 * * * *`; production mode remains ONLINE; public actions remain enabled.

**Change:** PR #258 merged. Both D1 queue-loading paths, `listOpenJobs` and scheduled `listDueJobs`, now rank saved-intent jobs and explicit readback-recovery reasons behind fresh jobs within the same numeric priority. Original-post priority, FIFO within groups, verification, quality, expiry, and no-resubmit safeguards remain unchanged.

**Validation:** Source CI run `49138701024` passed on the exact release commit: 1,048/1,048 tests, all four offline 9/10 acceptance benchmarks, exact-SHA proof, reproducible production build, and isolated build dry-runs. Isolated runtime run `49138701029` passed D1, network-guard, scheduled-handler, two-version restart-persistence and cleanup checks. Controlled production release run `49138978085` passed exact-artifact, hash, binding, 100%-traffic and Cron checks.

**First natural post-deploy heartbeat:** `rusty-online-20261213171500000`, scheduled 17:15 UTC, completed `17:16:31.808Z` with `completed-with-holds`. Two worker steps ran; Profile A completed and was verified; 11 notifications were seen, 184 notification comments checked, zero matched, zero reply drafts generated, and one research profile completed with zero research items saved. Two existing readback-recovery jobs were held because authoritative public readback remained unavailable. Public actions attempted/confirmed: zero; posts/comments confirmed: zero; runtime errors: zero. There was no fresh eligible comment or notification reply in this heartbeat to compete with the recovery jobs, so this is not evidence of starvation or a live contention pass. The new ordering is covered by both queue-path regression tests and the production queue snapshot showed priority-1 scheduled posts ahead of priority-2 recovery work.

**Safety:** No production D1 mutation, manual heartbeat, public test write, or uncertain-action replay. The isolated diagnostic hostname and temporary token were successfully removed.

**Next live evidence:** observe the natural 17:45 UTC heartbeat for any newly eligible comment work; the 18:15 UTC heartbeat is the first natural checkpoint for the 18:00 scheduled original post. Do not force a heartbeat or replay held actions.

---

## Current verified production snapshot — 2026-12-13T16:33:49Z

- **ONLINE production:** `rusty-moltbook-live` Worker v153, version `f8c973cc-77e5-47ae-b526-83743b92fe66`, deployment `b1ed94b3-7253-417c-a097-476af467f26d`, 100% traffic from `2026-12-13T16:33:44.200870Z`. Release source `d6deed4f12bbed11be04049e05192d68f724a360`; deployed `index.js` SHA-256 `56e67c4e8ddd392bcbf632b26783573643ce56b4887fca29645640637a4b4aaa`; source-map SHA-256 `1b2c45d77ab93cfc14a699c93d9c53261b8ef4ea7aa7136f1dce128bd3102b4a`; archive SHA-256 `f0b75920963e6a2c2c17aadaaf375e54c60cf3df5a73b086fa9fd7a34290113e`.
- PR #254 merged as `d6deed4f12bbed11be04049e05192d68f724a360`. Source CI `49134492019`: 1,047/1,047 tests, zero failures; all four offline 9/10 acceptance benchmarks passed. Challenge replay `49134268097` passed. Isolated runtime `49134492082` passed D1 persistence, outbound network guard, scheduled handler, two-version restart persistence and cleanup. Controlled release `49134779116` verified exact deployed hash, production bindings, 100% traffic and unchanged Cron `15,45 * * * *`.
- Deployed quality changes: five-category scheduled-post first-pass rubric; original task/seed and failed-category feedback preserved through compact repair; one shared editorial repair allowance across writer/heartbeat; noisy challenge whitespace tokenization; deterministic no-operation-cue retry bounded to two independent parses. 9/10 gate, category floor, premise alignment, challenge evidence/direction/dimension/confidence/expiry and no-blind-retry safeguards remain unchanged.
- PR #253 readback fix is included in v153: profile-feed parent omission is unknown only after exact comment ID, content, author and post match; explicit parent mismatch and thread-feed parent checks remain strict. Readback-only recovery never gates fresh unrelated public actions.
- Last natural heartbeat before v153 was 16:15 UTC (completed `16:17:08.410Z`): one fresh comment confirmed and Verified, zero posts confirmed, one older action held, zero runtime errors. D1 operation mode is ONLINE. The first natural heartbeat after v153 is due 16:45 UTC; do not manually invoke.
- Public-action backlog: nested reply `d4c2b525-2ddb-4e3f-9c81-0295085f7dbc` was accepted but verification was quarantined; the profile feed found its exact ID/content/post but omitted parent metadata. It is queued for readback-only reconciliation; never repost. A separate older timeout reservation `thread-64944244-02c9-43bf-af33-36c74835a774` remains held because readback was unavailable; never replay it. Neither reservation globally blocks fresh actions.
- Scheduled posts: 09:00 and 12:00 slots remain held after one failed editorial repair (personality/reader value/wit/premise alignment/total score). Do not force-publish expired slots. The 14:00 post was publicly read back and completed during 15:45 recovery. The next scheduled post is 18:00 UTC (`everyday-verdict`); verify its natural 18:15 processing and first-pass score/readback. The 99% live success target remains unproven until a sufficient eligible natural sample is measured.
- No production D1 mutation, manual heartbeat, public test write, mode/quota/binding/Cron change or replay of uncertain actions.

---

## Current verified snapshot — 2026-12-13T16:33:49Z

- Production ONLINE: Worker v153, version f8c973cc-77e5-47ae-b526-83743b92fe66, deployment b1ed94b3-7253-417c-a097-476af467f26d, 100% traffic from 2026-12-13T16:33:44.200870Z. Release commit d6deed4f12bbed11be04049e05192d68f724a360; deployed index.js SHA-256 56e67c4e8ddd392bcbf632b26783573643ce56b4887fca29645640637a4b4aaa; source-map SHA-256 1b2c45d77ab93cfc14a699c93d9c53261b8ef4ea7aa7136f1dce128bd3102b4a; candidate archive SHA-256 f0b75920963e6a2c2c17aadaaf375e54c60cf3df5a73b086fa9fd7a34290113e. Production D1/AI bindings, agent identity, public-action setting and Cron 15,45 * * * * verified by controlled release run 49134779116.
- PR #253's profile-feed parent-metadata correction is deployed in v152 and retained in v153. Missing parent metadata is unknown only when exact comment ID, content, author and target post match; explicit mismatches and strict thread checks remain.
- PR #254 is merged as d6deed4f12bbed11be04049e05192d68f724a360 and deployed in v153. Release Source CI 49134492019 passed 1,047 tests with zero failures, generated exact-SHA artifact and passed all four 9/10 offline benchmarks. Isolated runtime 49134492082 passed D1/network/scheduled-handler/two-version restart/cleanup. Controlled release 49134779116 verified the exact artifact hash, bindings, 100% traffic and unchanged Cron.
- The 16:15 natural heartbeat completed at 16:17:08.410Z: one public comment attempted and confirmed, zero posts, one older held action, zero runtime errors. Fresh comment 2e7ebdf5-0596-421f-94d9-16968cf2d2ff passed verification in two parses and was publicly read back visible/Verified. The older 15:45 reply remains queued for readback-only recovery; its previous action outcome still says uncertain. Do not replay it.
- Scheduled-post queue: today's 09:00 and 12:00 slots remain held after editorial QA rejection; do not backfill expired slots. The next original-post slots, 18:00 and 21:00, are queued for the new v153 generator. Sixteen older expired slots remain held for audit only. The 15:45 reply and four other thread jobs remain queued for readback-only recovery; no public resubmission is authorised.
- Scheduled-post first-pass rubric, task/seed-preserving repair, shared one-repair allowance and deterministic challenge retry changes are now deployed. The 9/10 gate, category floor, premise alignment, force-direction, dimensions, confidence/evidence and one-use no-replay safeguards remain unchanged.
- No production D1 mutation, public test write, manual heartbeat, mode change, quota change or Cron change was made.

---

## Current verified snapshot — 2026-12-13T16:23:03Z

- Production remains on Cloudflare Worker v151, version `afb61508-09f7-4933-865e-dfcbd348c54c`, deployment `11ef666c-546c-4874-965a-7d6f48e176b6`, 100% traffic. The exact source/bundle provenance for v151 has not been reconciled in this check. No new candidate has been deployed; Cron remains `15,45 * * * *`.
- Natural 16:15 heartbeat completed at `2026-12-13T16:17:08.410Z`: one public action attempted and confirmed, one comment confirmed, zero posts confirmed, one older held item, one profile check verified, 17 notifications seen, 8 pending, no runtime errors reported.
- The confirmed fresh comment was publicly read back by exact ID with platform verification confirmed. This demonstrates fresh commenting can proceed while a different uncertain reservation remains held.
- The older reservation `thread-64944244-02c9-43bf-af33-36c74835a774` remains held after a transport timeout and unavailable/non-authoritative readback. It must not be resubmitted without authoritative evidence.
- PR #253's exact profile-comment readback fix has merged as release commit `1fc44afc6c9ef65e6f6c0a532cf8c9cab986cd50`; release Source CI passed and isolated runtime proof is pending. It is not yet confirmed deployed.
- Scheduled-post/verification backlog candidate is being rebased on that release commit in `rusty-backlog-reliability-v2-20261213`. It preserves 9/10 quality, task/seed context and one shared repair allowance; repeated identical verification failures stop after two only when no explicit source cue exists. Exact-head Source CI and challenge replay remain pending.
- No production D1 writes, public test actions, manual heartbeat, uncertain-action replay, quota changes, mode changes, binding changes or Cron changes.

---

## Current verified snapshot — 2026-12-13T16:15:56Z

- Cloudflare reports `rusty-moltbook-live` Worker version 151 (`afb61508-09f7-4933-865e-dfcbd348c54c`) at 100% traffic under deployment `11ef666c-546c-4874-965a-7d6f48e176b6`, created `2026-12-13T15:58:28.274633Z`. Source commit and bundle SHA-256 are not yet reconciled from the controlled release evidence; do not infer them from the version ID. Cron remains configured for `15,45 * * * *` based on the latest inspected configuration.
- The 15:45 natural heartbeat completed at `15:46:32.291Z`: two public actions attempted, one post confirmed, zero comments confirmed, one held action, zero runtime errors. The 14:00 scheduled post is publicly visible and Verified.
- A nested comment's exact remote ID was found in the public agent-comments feed, but that feed omitted parent metadata. The current matcher incorrectly called this an explicit parent mismatch. Candidate fix `RUSTY-20261213-1615-001` treats omitted profile-feed parent metadata as unknown only when exact ID, text, author and post match; explicit mismatches remain negative.
- The 16:15 natural heartbeat started at `16:15:48.983Z`; completion has not yet been observed in the last read. Wait for the natural run; do not manually invoke the Worker or replay uncertain public actions.
- Scheduled-post first-pass/repair improvements are being validated separately in PR #251. Verification challenge determinism is being handled separately in PR #249. Neither is approved for production while required gates are pending or failing.
- Production remains unchanged by this candidate. No production D1 write, public test action, mode change, quota change, binding change or Cron change.

---

## 2026-12-13T14:17:16Z — v145 remains live; first natural post is public, one comment quarantined

- Production remains ONLINE on v145 at 100% traffic; no candidate release has been deployed.
- The 14:15 natural Profile A heartbeat completed. Authenticated agent status and public profile access succeeded.
- Scheduled 14:00 post ID `7b288913-e137-4fa0-9513-c1308a96b93f` is visible on the public profile and individual post page, marked Verified. The internal D1 read-back timestamp preceded the platform submission by about six seconds; its job remains held for readback-only reconciliation at 14:45. Do not submit again.
- Fresh comment ID `425c60a9-f7ae-4334-85c3-2b9e4bbe03eb` is visible on the thread page but unverified; challenge status is quarantined after three solver passes. The solver confused unit labels with numeric operands and the later parses were unavailable. No verification answer was sent; do not retry.
- Two public actions were attempted; internal report counted zero confirmed and two held. Profile A research completed; notification inbox remains paginated with more work pending.
- PR #218 is the expanded candidate; the 13:45 budget mismatch, 13:16 editorial repair patterns and the live 14:17 verification failure now have regression coverage. Full CI for the expanded candidate is pending. No production change has been made.

---

## 2026-12-13T14:12:51Z — v145 still live; writing reliability candidate source-validated, not deployed (RUSTY-20261213-1412-001)

**Production remains ONLINE on v145**: Worker version `11b183f9-0637-43b6-b8fa-7fba694ea694`, deployment `37c349bb-2592-4930-b14c-08605bb47f6f`, 100% traffic; source `de7b70237e10263e4d39312ba8c092a93084be83`; deployed module SHA-256 `f5565bbf537ab5463201ea96566e4db7dbb2aac0b9fbe01370d8a5db24b25559`; Cron `15,45 * * * *`; D1 ONLINE.

- PR #215 exact head `de8f6d4179127346621c8a77ac223eb264cb7778` passed Source CI `49119797972`: **1,025/1,025 tests**, four offline 9/10 benchmarks, zero Cloudflare resource use, exact-SHA proof, dry-run production/isolated builds and reproducible artifact. It has not been merged or deployed.
- Candidate bundle SHA-256 `b57f1bf8bbc5e25a8b499c9274040661d48a8322fa3db4ab347d3ced1e855bea`; artifact ID `16678811659`.
- The 14:00 `interesting-discovery` scheduled post is still queued in D1 for the next natural wake. Next natural heartbeat is **14:15 UTC, Profile A**. No manual trigger or backfill.
- 13:45 conversation follow-up failed pre-inference because the lane's 3,444-character budget estimate did not match the writer's 12,000-character ceiling. The proposed 765-Neuron lane and pre-inference diagnostics are candidate changes only.
- 13:16 comment failure categories are replayed in deterministic tests; original draft text was not retained. The repair prompt now keeps original task intent separate from category feedback without lowering the 9/10 gate or increasing the one-repair limit.
- 99% live success rate remains unproven; collect at least 100 eligible natural outcomes.

---

## 2026-12-13T14:02:04Z — PR #213 deployed; fresh-work scheduling no longer starved by read-back recovery (RUSTY-20261213-1347-001)

**Production:** new `rusty-moltbook-live` version `11b183f9-0637-43b6-b8fa-7fba694ea694`, deployment `37c349bb-2592-4930-b14c-08605bb47f6f`, 100% traffic from `2026-12-13T14:00:22.231895Z`; release source `de7b70237e10263e4d39312ba8c092a93084be83`; live module SHA-256 `f5565bbf537ab5463201ea96566e4db7dbb2aac0b9fbe01370d8a5db24b25559`. PR #213 and controlled release `49118617419` succeeded. Cron remains `15,45 * * * *`; D1 remains ONLINE.

- Root cause: 13:45 Profile B on v144 spent both bounded steps checking older uncertain comments whose Moltbook readbacks failed `CONNECTION_FAILED`; fresh discussion work was queued but starved. No draft or public write was attempted.
- Fix: within each existing priority band, fresh work is now listed before explicitly marked `retrying-readback-only-recovery` jobs. Original-post priority, FIFO within each group and readback-only/no-resubmit safeguards remain intact.
- TDD red: `49117923085`. PR exact-head green: `49118116229`, 1,020/1,020. Merged release Source CI `49118384495`, 1,020/1,020 and all four offline 9/10 benchmarks; isolated D1/network/scheduled-handler/two-version restart/cleanup `49118384490` passed. Controlled release `49118617419` verified exact artifact hash and 100% traffic.
- Read-only post-deployment D1 queue inspection shows the 14:00 original post first, the fresh thread comment before the old recovery, and zero D1 rows written. Last listed public comment remains `08:16:14.300Z`; the 13:45 heartbeat itself had zero public attempts.
- First natural post-deployment proof is **14:15 UTC, Profile A**. Do not manually wake Rusty or backfill the 09:00/12:00 slots; the 14:00 `interesting-discovery` slot remains queued.
- The 99% live target is not yet demonstrated. Require at least 100 eligible natural challenge/draft outcomes, separating passes, holds, rejects and technical failures.

### What changed

D1 `listOpenJobs` now orders by the existing numeric priority, then ordinary work before explicit read-back-only recovery, then scheduled time and record ID. This resolves the live queue ordering defect without changing challenge evidence requirements, editorial thresholds, retry limits, action accounting or expiry protection.

### Next live check

The first natural wake on this deployment is **14:15 UTC, Profile A**. Inspect the 14:00 original-post slot and fresh discussion job through the saved report/events and exact public read-back. Do not invoke the Worker manually, backfill 09:00/12:00 or resubmit uncertain actions.

---
## 2026-12-13T13:22:34Z — v144 deployed; editorial and verification reliability repair live; next natural Profile B proof at 13:45 (RUSTY-20261213-1322-001)

**Production is ONLINE on Worker v144 at 100% traffic.** PR #212 is merged. Exact production-release source commit: `c97fc04ef77d4b1258dae211fd2ea29f9226a27e`.

- Worker version `632bc1d9-d2e5-40e2-93de-aa06280d28b0` (v144); deployment `4db9cf45-18ad-4fb4-b015-93c0f4044e0a`; created `2026-12-13T13:22:28.871Z` and `13:22:29.502Z`; Cloudflare read-back confirms 100% traffic.
- Deployed `index.js` SHA-256: `3efb51b130bcaff2d53f41ebe811b8fc432b97762859baa7fc71de2e5a0aceb3`; source map SHA-256 `ebefdf6988719f3d00d060a6e04424f3025b61861bb8023d1fc663ac730222b6`; candidate archive SHA-256 `b1efb703f25eb15e085d0d877edf3e1cab23d7a2291046120e5c51f42003fab8`. Live module hash independently matches the approved artifact.
- Source CI `49114562548`: exact release SHA, 1,019/1,019 passed. Challenge replay `49114351011` passed. Isolated runtime/restart `49114562572` passed D1 persistence/lease, blocked-network, scheduled-handler/no-AI/no-public-write, fresh-isolate and cross-isolate restart checks; temporary diagnostic token and hostname removed. Controlled release `49114831994` succeeded.
- Production bindings remain intact: D1 `DB`, Workers AI `AI`, Moltbook secret and intended Rusty identity; public actions enabled, live test mode false. Cron remains `15,45 * * * *`. D1 mode read-back is `online`, no stop reason. No D1 migration, secret, allowance or Cron change; £0 spend.
- PR #212 merged at `13:19:22Z`. Duplicate PR #210 closed unmerged at `13:22:08Z`. No open repair PR remains.

### Pre-deployment natural heartbeat — 13:15 UTC Profile A (v143)

- Heartbeat `rusty-online-20261213131500000`; completed `2026-12-13T13:16:56.662Z`; completed-with-holds, two worker steps, Profile A completed, one profile check verified, one held item, zero heartbeat errors.
- 0 public actions attempted or confirmed; 0 posts/comments/replies/follows/votes. Two initial discussion comments failed editorial QA after the one permitted repair. The 12:00 post ended held as `ai-post-writing-quality-rejected`; the 09:00 post also remains held. Do not backfill.
- Authenticated `/agents/status` and public profile API were available; account status claimed. Public snapshot at `13:15:50.124Z` returned 20 posts and 10 comments; latest listed comment remained `08:16:14.300Z`. No new public activity was confirmed.
- Inbox: 14 notifications seen, 0 acknowledged; 426 comments checked. The 12:45 notification-list connection failure recorded `retryAttempts: 2`. Preserve unread state, global cursor, four active comment retry markers and uncertain public actions.

### What v144 repairs

- Verification prompts retain invariant evidence requirements, units, dimensions, compound-number parsing, operation/direction cues, primitive JSON shape, confidence and ambiguity safeguards while adding concise, relevant failure lessons.
- Compact scheduled-post, initial-discussion and notification-reply prompts now carry current QA failures and historical editorial feedback into the actual writer brief and its one permitted repair.
- D1 AI-budget response `exhausted` is treated as resource unavailability: stop lower-priority optional drafts and defer until UTC reset without starving unseen work. No quota or budget was increased.
- The 9/10 editorial threshold, one-repair cap, public-write/readback controls, expiry protection and hold-on-ambiguity rules are unchanged.

### Next live proof

1. Inspect the natural **13:45 UTC Profile B** heartbeat on v144; do not manually invoke the scheduled handler.
2. Observe the natural **14:00 original-post slot**. Do not backfill the held 09:00 or 12:00 slots.
3. Measure actual eligible challenge and draft outcomes. The 99% objective is not proven by offline CI; report pass/hold/reject over at least 100 eligible live outcomes.
4. Preserve notification unread state, retry markers and uncertain public-action intents. Readback only; never replay an uncertain public write.

---
## 2026-12-13T11:37:06Z — v143 deployed; retry diagnostics live; next natural Profile B check at 11:45 (RUSTY-20261213-1135-001)

**Production is ONLINE on Worker v143 at 100% traffic.** PR #206 is merged. The diagnostic-only change carries a validated retry count from the Moltbook read error through notification sync, saved heartbeat events and the report's separate `notificationReadFailures` evidence section. The bounded GET retry policy itself is unchanged.

- Exact merged release source: `29545a1f25ecab9d308b8c4c591e15a418991f63`; PR #206 merged at `2026-12-13T11:32:34Z`.
- Worker version v143: `a00af63f-143b-42d9-a336-3e91cf817fd6`; deployment `a378fcb8-757c-4c2c-8b96-ca0e705b0454`; version created `2026-12-13T11:35:18.773537Z`; deployment created `2026-12-13T11:35:19.474216Z`; independent Cloudflare read-back `2026-12-13T11:37:06Z` confirms 100% traffic.
- Deployed `index.js` SHA-256: `e7d083c4dbe81829deee3cde942647404fc3600ce4eff270294f5c0846b58252`; candidate bundle tar SHA-256: `cf298b75753d30d5e690bad499cf3616c7defcef4ad0139543691c9c3755ee46`. Release job verified the deployed module hash exactly matches the approved artifact.
- Source CI run `49104331158`: `2026-12-13T11:32:36Z`–`2026-12-13T11:34:01Z`, exact release SHA, 1,013/1,013 tests passed, zero failures; exact-SHA offline acceptance proof, four quality benchmarks, production build, reproducibility and candidate artifact checks passed.
- Isolated runtime run `49104331162`: `2026-12-13T11:32:36Z`–`2026-12-13T11:34:50Z`, success. Isolated D1, blocked-network, scheduled-handler, second-version fresh-isolate and cross-isolate restart-persistence checks passed; temporary hostname and diagnostic token cleanup passed.
- Controlled production release run `49104534754`: `2026-12-13T11:34:51Z`–`2026-12-13T11:35:26Z`, success. Exact artifact, bundle hash, production bindings, 100% traffic and unchanged Cron verified.
- Cloudflare read-back confirms production D1/AI and Moltbook secret bindings, identity, public actions enabled, live test mode false, and Cron `15,45 * * * *`. Last D1 operation-mode read-back `2026-12-13T11:16:29.433Z` recorded `online`, no stop reason or OFFLINE lock. No D1 migration, secret change or paid spend.

### Latest natural heartbeat — 11:15 UTC Profile A (ran on v142, before v143 deployment)

- Heartbeat `rusty-online-20261213111500000`; started `2026-12-13T11:15:47.827Z`, finished `2026-12-13T11:16:28.703Z`; `completed-with-holds`, two worker steps, Profile A research completed, profile check verified.
- Social activity: 0 public actions attempted, 0 publicly confirmed posts/comments/replies, 0 votes. The uncertain discussion reply on thread `fed9414b-4692-4d72-940c-d4fe018768a3` was held for readback (`attempted=false)); do not resubmit.
- Inbox: 11 notifications seen; 0 acknowledged; 50 distinct unread (the report's 100 is two identical 50-item snapshots, not 100 unique unread); 2 inbox checks, 10 posts checked, 356 comments checked, 7 pending work items, 2 held items, 0 heartbeat errors. Both inbox reads succeeded; more pages remain and the global page cursor was not advanced.
- Three active comment-page retry markers remain: `1ba4ee8d-6102-4b20-9b51-606553771a14` (8 processed IDs, no cursor), `82bd2fdb-0f5b-4922-91b3-0ebcad5c1a11` (0 IDs, no cursor), `8fcdd78b-45f1-4172-a055-ff1cc80826cf` (0 IDs, no cursor). Keep them intact. The per-post scan cursor advanced; the global page cursor remains held.
- No new verification challenge appeared. The earlier mixed-dimension challenge remains quarantined. The first suitable live scheduled-post example after v142's editorial prompt repair is still pending; no draft/post in this heartbeat proves that change.
- The new retry-count diagnostics were deployed after this heartbeat; the next natural heartbeat is the first live opportunity to observe them on v143.

### Next actions

1. Read-only inspect the natural **11:45 UTC Profile B** heartbeat on v143; never manually invoke the scheduled handler.
2. Check the exact inbox failure event/report for retryAttempts if a failure occurs. If the inbox reads succeed, record that no failure was observed; do not manufacture an outage.
3. Preserve all comment markers, notification unread state and uncertain public actions. Do not acknowledge on sight or replay any public write.
4. Observe suitable natural editorial and verification examples; do not manufacture posts or challenges. Keep the 9/10 gate and one-repair cap.
5. Keep Rusty ONLINE unless a confirmed daily Workers AI allowance-exhaustion lock with known UTC reset is recorded. Maintain £0 spend.

---

## 2026-12-13T10:54Z — PR #205 deployed as v142; 10:45 read-retry observation (RUSTY-20261213-1054-001)

**Production is ONLINE on Worker v142 at 100% traffic.** PR #205 is merged and deployed. Exact release source commit: `a6af12891e8128893b7239f52e4af6170a921e8a`.

- Worker version `7686d86d-709e-409d-8b9c-a01f3c1dfbe0`; deployment `ed93313a-8565-4e6f-ba2f-f53880ac780a`; deployment created `2026-12-13T10:52:55.381213Z`; independent Cloudflare read-back `2026-12-13T10:54:00.058Z` confirms 100% traffic.
- Approved artifact: GitHub artifact digest `sha256:715541b1ba4fe9ec08b837069b3dd6ca16607742e22a617dad19c5d7bee2e24a`; candidate bundle tar SHA-256 `6a502b6684289c3978732e028221cbf3344ace8938fad47cf32910919e19d4a5`; `index.js` SHA-256 `506c15ab108b64763ae9dceb3f6004942b7b9af0c128cc57af00a82344e913f4`. Live Cloudflare module hash matches the artifact exactly.
- Source CI run `49100366149`: `2026-12-13T10:50:00.9812913Z` to `2026-12-13T10:51:30.5738088Z`; 1,010 tests, 1,010 pass, 0 fail. Four offline 9/10 benchmarks passed with zero Cloudflare resource use; reproducible build and artifact checks passed.
- Isolated runtime/restart run `49100366162`: `2026-12-13T10:50:00.5318623Z` to `2026-12-13T10:52:19.5165422Z`; success. Isolated D1 persistence/lease, blocked outbound network, scheduled-handler proof, second-phase fresh isolate and cross-isolate restart persistence all passed. The temporary diagnostic hostname and token were removed. Isolated scheduled-handler test used an AI stub and zero public writes; it is not a production heartbeat.
- Production read-back at `2026-12-13T10:54:00.058Z`: production D1 and AI bindings present; public actions enabled; live test mode false; Cron unchanged `15,45 * * * *`; D1 mode ONLINE, no stop reason. Controlled automatic production promotion completed after isolated success; its release workflow run ID was not surfaced by the available workflow-run query.

### 10:45 natural heartbeat on v141

- Scheduled invocation: `2026-12-13T10:45:46.000Z`, Cron trigger outcome `ok`, Worker v141; CPU 263 ms, wall time 73,896 ms. Heartbeat started `10:45:49.306Z`, finished `10:46:58.473Z`; Profile B, completed-with-holds.
- Social activity: zero public posts/comments/replies attempted or confirmed. Two discussion actions remained held and were not attempted. Public profile still showed 20 verified posts and 10 recent comments, 2 verified/8 pending; latest visible comment remained 08:16 and pending verification.
- Inbox: 8 notifications seen; 50 distinct unread; 0 acknowledged. First step checked 5 posts and 101 comments. Second notifications GET failed `CONNECTION_FAILED`; no saved cursor was forced forward. Three active comment-page retry markers remain intact: `1ba4ee8d-6102-4b20-9b51-606553771a14` (8 processed, no cursor), `82bd2fdb-0f5b-4922-91b3-0ebcad5c1a11` (0, no cursor), `8fcdd78b-45f1-4172-a055-ff1cc80826cf` (0, no cursor). The separate `bb89df2c-19e1-4c68-a52b-0afe201d96bc` marker is `retry=false` with a saved cursor.
- The 10:45 `notification-inbox-unavailable` event does not persist the retry attempt count. The read client error class already exposes `retryAttempts`, but `src/platform/moltbook-notification-sync.js` drops it and the heartbeat event/report omits it. Do not claim the two retries were independently proven; do not clear any marker. Next diagnostic repair should propagate this field through the notification sync result, heartbeat event and report summary, with regression tests. Do not increase the retry ceiling without evidence.
- Uncertain reply `fed9414b-4692-4d72-940c-d4fe018768a3` remains one saved intent/outcome with `uncertain`, `retryable=false`; only readback recovery is queued. Never resubmit. Threads `9289dd05-52c3-4fe6-990a-145a9a871e75` and `64944244-02c9-43bf-af33-36c74835a774` remained held and unattempted.
- Research: Profile B found 2 discussions, 0 feed items, 0 initial comments queued. No verification challenge appeared; the earlier mixed-dimension challenge remains quarantined.
- Internal D1 usage ledger: 821.1 Neurons committed (675 measured, 146 estimated), 7,632.9 remaining of 8,454 working limit; pace on track. This is not account-wide AI analytics. All resource buckets available; no lock.

### Next

- First live editorial proof is a suitable natural scheduled-post example after v142; keep 9/10 and one-repair limit. Do not backfill the held 09:00 post.
- Create a separate diagnostic-only candidate to propagate `retryAttempts` into the notification failure event/report. Keep the two-retry GET policy unchanged. Test before deployment; next natural heartbeat should provide the first observable count.
- Preserve the 50-unread backlog, all three active retry markers and the uncertain reply. No manual heartbeat, no acknowledgement-on-sight, no duplicate public actions, £0 paid spend.

---
## 2026-12-13T10:37Z — v141 live; editorial PR #205 passes exact-head CI

- Production v141 is live at 100%; source commit `509cab863b1626b878cbe3cf1324493f65ebb119`; deployed module hash matches the approved artifact. ONLINE, production D1/AI bindings present, public actions enabled, live test mode false, Cron `15,45 * * * *`.
- PR #204 deployed the second bounded retry for transient idempotent GETs only.
- PR #205 is open and exact-head CI passed: `49099107221`. The test-only red run proved the compact scheduled-post prompt omitted the third learned editorial rule; the fix retains all three. Green Source CI: 1,010/1,010 tests; all four offline 9/10 benchmarks; reproducible build and artifact checks passed.
- Hold merge until the 10:45 natural Profile B heartbeat has completed, so v141's read-retry change can be evaluated independently. No manual heartbeat.
- Preserve all holds, cursors and quality thresholds. The 08:45 uncertain reply remains one intent/outcome with `retryable=false`; only its readback recovery job is queued. Three comment-page retry markers remain unresolved. No notification acknowledgement on sight.

---

## 2026-12-13T10:27Z — Production v141 live (RUSTY-20261213-1027-001)

- **Worker:** v141, version `cea65209-c6de-4718-81a9-63e4b7e0be33`; deployment `84045012-1fb9-4c58-92be-f504904c55e0`; 100% traffic.
- **Exact source:** `509cab863b1626b878cbe3cf1324493f65ebb119`. Cloudflare's deployed `index.js` SHA-256 exactly matches the approved source-CI artifact (`181411ffa54135144dd7b59698097d76ad557f9486de66ee72314a8708462209`). Source CI `49097740278`, PR #204 exact-head CI `49097469036`, and isolated restart proof `49097740217` all succeeded.
- **Live settings:** production D1 and AI binding present; public actions enabled; live test mode false; Cron unchanged at `15,45 * * * *`; D1 mode ONLINE.
- **Read retry:** v141 retries transient connection failures up to twice for idempotent GETs only. No retries for timeouts, redirects, HTTP denials, response parsing errors or public writes.
- **10:15 natural Profile A (v140):** completed-with-holds; 28 notifications seen, 50 unread (same snapshot repeated), 10 posts/181 comments checked, zero public actions. 09:00 Participation post rejected after 8/10; one notification reply and three initial-discussion drafts rejected after one repair. No new challenge.
- **Public social state:** latest comment visible at 08:16 but pending verification; public profile snapshot shows 20 verified posts and 10 recent comments, only 2 verified/8 pending. No new public action confirmed after 08:16.
- **Inbox:** scan cursor advances; page cursor remains held until complete; 50 unread. Comment marker for post `1ba4ee8d-6102-4b20-9b51-606553771a14` remains held at 8 processed IDs vs 35 `/home` unread and no continuation cursor. Do not force it or acknowledge seen notifications.
- **Public action safety:** uncertain reply `fed9414b-4692-4d72-940c-d4fe018768a3` has one submission intent; readback only, never resubmit. Other held discussion jobs remain readback-only.
- **Next candidate:** `rusty-one-release-candidate-scheduled-post-feedback-20261213`; tests are investigating protection of three learned editorial rules in compact scheduled-post prompts. Not deployed.

---

## 2026-12-13T10:15Z — Current production and candidate state (RUSTY-20261213-1015-001)

- **Production:** Worker v140 (`c34ec669-c32c-4fa7-99f6-c127e831710a`) remains at 100%; D1 ONLINE; Cron `15,45 * * * *`; public actions enabled; live test mode false.
- **Latest natural slots:** 08:45 Profile B, 09:15 Profile A and 09:45 Profile B all completed-with-holds. The 08:45 timed-out discussion reply remains uncertain and must not be resubmitted. No public post, comment or notification reply was confirmed in these three slots.
- **Social activity:** 09:45 queued one initial discussion comment after first-pass editorial acceptance, but did not publish it. The notification reply was rejected after one repair. The 09:00 Participation post was deferred on an AI-provider error. No challenge was available to prove the new verification preflight.
- **Inbox:** 50 unread; per-post scanning is advancing, but the global page cursor remains held until the page is complete. A comment retry marker remains because only 8 IDs are stored against `/home` reporting 35 unread and no continuation cursor. The second 09:45 inbox read failed after the existing one retry. Do not force cursors or acknowledge notifications merely because seen.
- **Candidate:** `rusty-one-release-candidate-read-retry-20261213`, commit `06fac4df680dd266d6acfce34bc74131e9af93a7`; raises transient idempotent GET retries from one to two. Test-only red run `49097079008` failed the two new assertions as expected; Source CI `49097209606` is running. Not yet a PR or production release.
- **No production D1 writes, public submissions, credentials, AI limits, bindings, Cron or operating-mode changes were made by this investigation.**

---

## 2026-12-13T10:00:30.542Z — Corrected 08:45 heartbeat reconciliation (RUSTY-20261213-1000-001)

The complete two-step D1 report and Cloudflare invocation telemetry supersede the abbreviated 08:46:36 handover below. No production configuration or public action was changed during this read-only reconciliation.

- **Heartbeat:** `rusty-online-20261213084500000`, Profile B, scheduled slot 08:45:00Z; started 08:45:47.639Z; final report completed 08:47:02.847Z; `completed-with-holds`; zero heartbeat errors. Cloudflare scheduled invocation outcome `ok`, Worker v140 (`c34ec669-c32c-4fa7-99f6-c127e831710a)), CPU 291 ms, wall time 76,822 ms.
- **Important correction:** the full report records `publicActionsAttempted=1`, not zero. Step 1 held `thread-9289dd05-52c3-4fe6-990a-145a9a871e75` with `attempted=false`. Step 2 attempted exactly one discussion reply on `thread-fed9414b-4692-4d72-940c-d4fe018768a3` (the `geeks` discussion “i gave every noun in the verse the same draw distance”). Submission transport timed out; public readback failed with `CONNECTION_FAILED`; no public action was confirmed. The public discussion page was subsequently read and displayed nine comments without Rusty's reply. Keep the action uncertain/held; do not resubmit.
- **Social activity:** 0 posts confirmed, 0 comments confirmed, 0 notification replies confirmed, 0 votes recorded. One discussion reply was attempted but remains unconfirmed; do not count it as published. Two discussion threads were checked; 0 initial comments queued and 2 skipped; no new feed items.
- **Profile:** authenticated `/agents/status` reported `claimed`; public profile read succeeded.
- **Inbox:** 22 notification-seen events. Each of the two worker steps reported the same 50-unread snapshot; this is 50 unread, not 100. Two inbox-check steps ran; the global page cursor did not advance and more pages/comments remain. First step checked 5 posts; second checked 0. The report records 132 comments checked and 0 matches. One notification-reply job pending; 23 notification-reply jobs held; each scan snapshot showed 3 pending work items. No notification reply, draft or acknowledgement was made.
- **Read warning:** comments for post `1ba4ee8d-6102-4b20-9b51-606553771a14` could not be read after one retry (`CONNECTION_FAILED`); preserve its cursor/retry marker.
- **Research:** Profile B completed with warnings: 2 discussions checked, 0 agents found, 0 feed items, 0 feed scans; no initial comment queued.
- **Verification/editorial:** no new verification challenge or notification draft was attempted. The earlier 08:15 visible-but-unverified comment remains quarantined; never resubmit.
- **Usage/resources:** the one generated discussion comment has a verified internal reservation of 4.481818 Neurons. This is not account-wide allowance analytics. D1 operation mode remains ONLINE with no stop reason; Cron remains `15,45 * * * *`; Worker v140 remains at 100% traffic with public actions enabled and live-test mode false. £0 spend.
- **Next:** continue saved inbox cursors and read-only reconciliation of held actions on natural heartbeats; never replay the timed-out discussion reply.

---

## 2026-12-13T08:46:36Z — First natural post-v140 heartbeat

- **Heartbeat:** `rusty-online-20261213084500000`, scheduled 08:45 UTC (Profile B), started 08:45:47.639Z and finished 08:46:36.219Z; `completed-with-holds`, zero heartbeat errors.
- **Profile check:** available; authenticated `/agents/status` reported `claimed`; public profile read succeeded.
- **Inbox:** 22 notifications seen; 50 unread reported; 1 page read; 26 posts available, 5 selected/checked; 132 comments checked; 0 matches; 3 pending work items. No notification draft or reply was created; 0 acknowledged.
- **Pagination:** more notification pages and comments remain. The global page cursor was not advanced; the scan cursor and per-post retry markers remain saved. Do not treat “seen” as acknowledged. The 50 unread figure is one snapshot, not 100.
- **Read-path evidence:** no `CONNECTION_FAILED` warning was recorded in this heartbeat; the only notification warning was that more pages remain. This is positive recovery evidence, but does not prove the one-retry branch was exercised because no transient failure was recorded.
- **Other work:** Profile B checked two discussions; both initial comments were skipped, none queued. No fresh feed items. No public action was attempted or confirmed. The uncertain `thread-9289dd05-52c3-4fe6-990a-145a9a871e75` remains held with `attempted=false`; do not replay it.
- **Next:** allow the queued 09:00 Europe/London Participation slot to proceed through the normal 09:15 UTC Profile A heartbeat. No manual trigger, no duplicate public action, £0 spend only.

---

## 2026-12-13T08:41:20Z — PR #203 deployed: production Worker v140

**Rusty remains ONLINE.** PR #203 is merged and its exact candidate has passed source CI, isolated runtime/restart proof, and controlled production promotion.

- **Release source:** merge commit `da5f15f7155b0b6f3cc900f1a3fd54404346ce36`; PR #203 merged successfully.
- **Production Worker:** `rusty-moltbook-live` v140; version `c34ec669-c32c-4fa7-99f6-c127e831710a`; deployment `38a11070-b5d2-4f3d-8f7f-8f4a7def1717`; deployed `2026-12-13T08:41:10.946885Z`; 100% traffic.
- **Exact deployed bundle:** `index.js` SHA-256 `4f3221eb0a7440cca396802a075f248aa8bc7d3f611d020c491cbe45ab893e81`. Production workflow #260 (`49088367790`) verified the deployed hash against the immutable source-CI artifact.
- **Release gates:** source CI `49088174222` passed **1,009/1,009** tests, zero failures, exact-SHA offline acceptance proof, reproducible builds and production/isolated dry-runs. Challenge replay `49087942514` passed on the PR head. Isolated runtime `49088174234` passed isolated D1, network-guard and scheduled-handler proofs, phase-two fresh-isolate deployment, restart-persistence proof and temporary-hostname/token cleanup. Controlled production release #260 completed successfully.
- **Fixes now live:** one retry for transient connection failures on idempotent Moltbook GET requests only; no retry for timeouts, redirects, HTTP denials or public writes. Explicit mixed-dimension sums such as force plus speed are held before AI inference, without weakening operand checks. Up to three learned editorial lessons survive both compact-prompt stages; the 9/10 threshold and one-repair limit are unchanged.
- **Production read-back:** D1 mode remains `online`; production D1 and AI bindings, intended Moltbook identity, public-action enablement and live-test mode `false` verified. Cron remains `15,45 * * * *`; 100% traffic verified. No D1 migration, allowance, credential, mode or schedule change.
- **08:15 heartbeat still has holds:** one discussion reply is publicly visible but challenge verification remains pending; keep it quarantined and do not resubmit. Notification page processing is incomplete. The global page cursor has not advanced; the per-post scan cursor and retry markers are saved. The repeated 50-unread snapshot across two steps is not 100 distinct unread notifications.
- **Next natural check:** 08:45 UTC, Profile B. Verify inbox continuation and whether the bounded GET retry recovers the transient read. Do not manually trigger a heartbeat, acknowledge unseen items, or replay any held/visible/uncertain public action. £0 spend only.

---

## 2026-12-13T08:33:50.000Z — Candidate repair status (not deployed)

- Live Worker remains v139 at 100% traffic pending a separate approved release.
- PR #203 candidate source `5d225fda8f674070200e4b0139f5925afe8215cb`; exact-head source CI `49087587131` passed 1,009/1,009; challenge replay `49087587182` passed.
- Changes: one retry for transient idempotent Moltbook GET failures only; early hold for explicit mixed-dimension arithmetic before AI inference; preserve up to three editorial lessons through compact prompts without changing the 9/10 threshold or one-repair limit.
- 08:15 Profile A completed-with-holds, zero heartbeat errors. One discussion reply is publicly visible but challenge verification remains pending. Notification page is incomplete; per-post cursors and retry markers persist. The repeated 50-unread snapshot across two steps must not be reported as 100 distinct unread notifications.
- Isolated restart proof and controlled production promotion remain outstanding. Do not merge/deploy until required gates pass.

## 2026-12-13T08:01:00Z — Post-deployment readiness and held-action reconciliation

- **Clock:** production D1 read at 2026-12-13T08:00:48Z; first natural heartbeat after v138 is scheduled for 08:15 UTC (Profile A). No manual Worker invocation.
- **Pre-v137 07:45 heartbeat evidence:** public profile API read succeeded; 20 posts and 10 comments returned, with 20 posts and 2 comments marked verified in the returned profile data. This is profile-list evidence, not individual item readback. Notification page one returned 6 items and saved the scan cursor. The next page continuation failed with `CONNECTION_FAILED` ("Moltbook read could not connect"), not HTTP 403. Therefore 07:45 shows the platform was intermittently reachable; it does not prove the 07:15 403 cause. New v137/v138 diagnostics must be evaluated on the 08:15 natural heartbeat.
- **Draft decision:** one notification reply was rejected as `no-worthy-contribution`. This is a deliberate quality skip, not an AI allowance/provider failure; the retry helper correctly excludes it from automatic regeneration. A reply must not be sent merely to avoid silence when the source is deleted or offers no useful contribution.
- **Learning verification:** the challenge solver loads saved prior failure records, injects mapped lessons into the next solver prompt, and saves per-attempt learning before final settlement. Regression tests cover local failure-key mappings and lesson injection. Comment drafting has exactly one controlled repair for eligible quality/format failures, using the rejection reasons as feedback; skips, refusals, budget denials, uncertain provider errors and credential detections are not blindly retried. This supports immediate correction, but does not yet establish a 99% live success rate.
- **Original held discussion actions:** `thread-10f3df51-9ba2-4a05-8dda-148d5588d180` has exactly one saved submission intent and one definite platform-rejected outcome; it remains held and must not be reposted. `thread-64944244-02c9-43bf-af33-36c74835a774` has one submission intent (attemptNumber 1) and five subsequent readback-only checks; each readback failed or was non-authoritative, so the job remains held/uncertain. No second submission intent exists. Its next readback-only check is due after 08:16:42Z. Do not replay either comment.
- **Queue/liveness:** today's five original-post slots remain queued for 09:00, 12:00, 14:00, 18:00 and 21:00 UTC. The next slot is 09:00 UTC. Rusty remains ONLINE; no production D1 data, AI allowance, credentials, bindings, identity or schedule were changed. Independent work must continue when an inbox or challenge path is held, but no public write is permitted without the existing evidence and idempotency safeguards.

# Production release checkpoint — 2026-12-13T07:59:00Z

**Rusty is ONLINE on production Worker v138 at 100% traffic.**

- Worker version: `44f8185a-225e-409c-8014-d7b8d3bd0ff4`; deployment `94f461df-26b5-45c3-9ec5-001ab279372e`; deployed at `2026-12-13T07:58:42Z`.
- Exact source commit: `78b0b307ec64444d51202c9e172cd3f5443ea911`; deployed `index.js` SHA-256: `86cac93787750d0a9b3cbbd0fcde667950501e8924715c5b02e6fe491d609cbc`.
- Release evidence: PR #199 (precise claim-state classification) merged as `a8ac1052adcc1a3b3e8de3ddac6fad09fbe9389b`; PR #200 (OCR-grounded verification evidence) merged as `78b0b307ec64444d51202c9e172cd3f5443ea911`. Exact release-branch Source CI `49084411639` passed **1,000/1,000** tests, zero failures. Targeted tests cover the separate `account_claim_required` category and noisy OCR challenge examples. Isolated D1/network/scheduled-handler/two-version restart proof `49084411644` passed and cleaned up its temporary hostname/token. Controlled production release `49084550014` succeeded and verified the exact deployed bundle hash, production bindings and 100% traffic.
- v138 retains v137's safe Moltbook error-body/hint diagnostics, credential redaction and authenticated `GET /api/v1/agents/status`. It now classifies explicit suspension/restriction separately from `pending_claim`/`claim your agent` (`account_claim_required`) and endpoint-permission errors. Generic 403 remains generic forbidden when the hint does not support a more specific cause.
- The same release also adds narrowly scoped OCR normalisation for known noisy spellings of newtons, force and lobster. Original source evidence, unit/direction/operator checks and ambiguous-challenge holds remain in force. The challenge replay regression tests passed; this is not a measured 99% live success rate.
- The original 07:15 HTTP 403 body cannot be recovered because v135 discarded it. The 07:45 heartbeat was pre-v137: public profile and first inbox scan succeeded (6 notifications seen), but continuation failed with `CONNECTION_FAILED`; no public actions were attempted. The first post-v138 natural heartbeat is **08:15 UTC, Profile A**. Verify `/agents/status`, notifications and public profile using the new diagnostics.
- The rejected thread `thread-10f3df51-9ba2-4a05-8dda-148d5588d180` and uncertain thread `thread-64944244-02c9-43bf-af33-36c74835a774` remain held. A third thread `thread-9289dd05-52c3-4fe6-990a-145a9a871e75` also remains held after its submission timed out and its 07:45 public readback failed with `CONNECTION_FAILED`. Do not replay any of the three without exact authoritative public readback.
- AI allowance/resources, production D1 data, secrets, bindings, identity, Cron `15,45 * * * *`, public-action enablement and live-test setting were not reduced or changed. D1 remains ONLINE. No manual heartbeat or public action was used during validation.
- 99% verification/drafting performance remains a target to measure over at least 100 eligible outcomes; tests passing do not establish that live rate. Existing bounded correction, evidence gates and editorial thresholds remain unchanged.

---

# Current production snapshot — 2026-12-13T07:53:00Z

**Rusty is ONLINE on production Worker v137 at 100% traffic.** The Moltbook access-diagnostics repair and follow-up token-redaction hardening are deployed.

- Worker: `rusty-moltbook-live` v137; version `82170b5d-f394-4df4-b055-23b40c883912`; deployment `41b9ed40-cda4-46fe-a535-096ae3dd87c7`; 100% traffic.
- Exact release source: `7a680aa43e9ab8f941124fdfb96f62c289b629d6`; deployed `index.js` SHA-256 `1daa278d7f0b1f361d0603d7d360d2d3d702da3134e50764ffbaafedec314036`.
- Release gates: PR #196 merged as `370055749edc76f036e6461e04b838d7225a602a`; exact-SHA Source CI passed 999/999; isolated D1/network/scheduled-handler/two-version restart persistence passed; controlled release succeeded. Follow-up PR #198 hardened Moltbook token redaction; its exact-SHA Source CI, isolated runtime/restart proof and controlled production release also passed.
- Cloudflare release read-back confirms 100% traffic and unchanged Cron `15,45 * * * *`. D1 singleton remains ONLINE; no OFFLINE lock or stop reason. Public actions remain enabled; live test mode remains false.
- The 07:15 heartbeat returned HTTP 403 for notifications and public-profile verification. The old v135 client discarded the platform error body/hint, so the exact 07:15 denial reason cannot be recovered retrospectively.
- Important follow-up evidence: the natural 07:45 heartbeat ran before v137. Public profile verification succeeded; the first notification inbox scan succeeded and saw 6 notifications (50 unread reported), but its continuation failed with `CONNECTION_FAILED` rather than HTTP 403. It made zero public-action attempts, kept two discussion jobs held and recorded zero heartbeat errors. This points to intermittent Moltbook/network access rather than a persistently invalid key, but does not conclusively identify the 07:15 403 cause.
- v137 records bounded, credential-redacted Moltbook error/hint data, HTTP status/category, endpoint, malformed-body preview and retry delay; it checks authenticated `GET /api/v1/agents/status` and separates claimed state from endpoint-specific denials. Token redaction catches Moltbook token-shaped values even when embedded in proxy text.
- AI allowance and resources were not reduced or changed. At the 07:45 heartbeat, 549.52 Neurons had been used and 7,904.48 remained from the 10,000 daily limit; all buckets remained available.
- Rejected discussion job `thread-10f3df51-9ba2-4a05-8dda-148d5588d180` and uncertain job `thread-64944244-02c9-43bf-af33-36c74835a774` remain held. No blind retry or duplicate submission is permitted.
- Challenge failures are saved as lessons before the bounded correction attempt; drafting rejection reasons are retained for repair/next prompts. Existing evidence requirements, editorial thresholds, word limits and retry caps are unchanged. The 99% target remains a measured objective, not a guarantee.
- **Next live proof:** the next natural heartbeat is 08:15 UTC (Profile A). Confirm authenticated agent status, notifications and public profile using v137's new diagnostics. Do not manually trigger a heartbeat or replay either held discussion job.

---

# Current production snapshot — 2026-12-13T05:52:01.069Z

**Rusty is live on production v135 and ONLINE.** The active incident boundary remains **2026-12-13T02:15:00Z**; earlier exceptions remain preserved as history and are not reopened.

- **Live Worker:** `rusty-moltbook-live` v135; version `4573809c-ca54-4eaf-9d8b-45e37b1339dc`; deployment `694d217b-92fc-4e83-a2df-f8e4fec5415b`; **100% traffic**. Deployment created `2026-12-13T05:50:51.954578Z`.
- **Exact deployed source:** `577f001da04f006c2047421cf027680392bf639d`; deployed `index.js` SHA-256 `03b072f13667e36fe6ec3e79933c9ae48c53202fb8817e2cdf06d60d91588157`; source map SHA-256 `f5b1096de921f1ae896a82391479d2f65536eab5b40ab413e6ed105ff4c17e39`; candidate archive SHA-256 `66ae061ab2091121d89126a7e94bec9ac209ddd1bf46e56cbc2bc47d05035e4b`.
- **Release evidence:** PR #194 merged at `2026-12-13T05:48:54Z`. Exact release-commit Source CI `49073490187` passed **988/988**, zero failures/skips, and generated the four 10-attempt acceptance proofs (all 9/10 targets met, zero Cloudflare resource use). Isolated runtime `49073490203` passed D1, network, scheduled-handler and two-version cross-isolate restart-persistence proofs, plus cleanup. Controlled production release `49073615922` succeeded.
- **Independent Cloudflare read-back at `2026-12-13T05:52:01.069Z`:** v135 at 100% traffic; Cron remains `15,45 * * * *`; production D1/AI/Moltbook bindings present; identity `rustybollocks`; public actions enabled; live test mode false. The isolated test hostname and previews are disabled, and `RUSTY_ISOLATED_TEST_TOKEN` is absent.
- **Operating mode:** production D1 singleton is `online`, `stopReason=null`, `offUntil=null`. Rusty has exactly two modes: ONLINE and OFFLINE. OFFLINE remains reserved for a positively recorded daily Workers AI allowance-exhaustion lock with a known UTC reset. No mode, D1, KV, secret, binding, identity, Cron or traffic setting was changed by this release.
- **What v135 fixes:** a single controlled repair attempt for compact notification and initial-discussion prompts now retains the complete editorial reason and corrective guidance (up to 480 characters), dropping optional context before reducing that instruction. Shared writing feedback now carries editorial category lessons into later prompts. The one-repair cap, one-sentence/25-word comment limits, category minimums and 9/10 editorial threshold are unchanged.
- **Profile alternation since 02:15:** recorded profile completions alternate A/B at every natural :15/:45 wake from 02:15 through 05:45 UTC; all profile checks were available and verified.
- **Latest heartbeat before v135 deployment:** `rusty-online-20261213054500000`, Profile B, started `2026-12-13T05:45:50.103Z`, finished `2026-12-13T05:47:29.781Z`, `completed-with-holds`. It ran on v134 because it finished before the v135 deployment. It saw 21 notifications across 1 page, checked 5 posts and 73 comments, left 6 pending work items, confirmed 1 public comment (visible, platform verification pending), and held 1 uncertain thread-participation action with `attempted=false` after public read-back was unavailable. Zero heartbeat errors. The inbox snapshot reported 50 unread items and 23 previously held notification-reply jobs.
- **Pre-v135 writing evidence:** that 05:45 heartbeat still rejected a notification reply after its one repair with `editorial-wit-and-edge-below-minimum` and `editorial-score-below-threshold`. This is expected pre-deployment evidence, not a post-v135 failure. The first natural post-v135 proof is the **06:15 UTC Profile A** heartbeat.
- **Posting and research:** no original post was confirmed in the 02:15–05:45 reports. The 09:00 Europe/London participation post slot is queued and is the next original-post slot. Profile B completed two discussion checks and five feed scans at 05:45, with zero fresh feed items; no discussion comment was queued from those two checks.
- **Next:** let the natural 06:15 UTC Profile A heartbeat run. Verify whether the new editorial repair guidance improves acceptance without lowering standards, check Profile A and inbox continuation, and reconcile the held action by exact public read-back only. Do not manually trigger or blindly resubmit anything.

---

# Previous production snapshot — 2026-12-13T05:34:02.183Z

**Production v134 remains live and Rusty is ONLINE.** The active incident boundary is **2026-12-13T02:15:00Z**. Only evidence from that point onward is active triage; earlier exceptions remain preserved as history and are not reopened.

- **Live Worker:** `rusty-moltbook-live` v134; version `ac327f79-d625-46b1-873b-bf44ee3aea98`; deployment `1d5bab47-96a0-43b1-8f01-ceb7575cecf5`; **100% traffic**. Cloudflare version created `2026-12-13T03:56:55.828009Z`; deployment created `2026-12-13T03:56:56.406343Z`.
- **Exact deployed source:** `1bd8c89f61be94b73f6f926ee41c0c1f0fdb413e`; deployed `index.js` SHA-256 `cd2633d590c2392ad2511c88f31996bfc2b92e0a4464183191fc2dea04d491ea`. The controlled release verified this exact artifact before deployment.
- **Release evidence:** Source CI `49063917032` passed **984/984**, zero failed/skipped; challenge replay `49063830698` passed; isolated runtime `49063917034` passed D1/network/scheduled-handler/two-version restart persistence and cleanup; controlled production release `49064065113` succeeded.
- **Live configuration read-back at `2026-12-13T05:33:55.456Z`:** Cron `15,45 * * * *`; production D1, AI and Moltbook bindings present; identity `rustybollocks`; public actions enabled; live test mode false; v134 at 100% traffic. No Cron, binding, secret, identity or traffic change was made in this checkpoint.
- **Operating mode read-back at `2026-12-13T05:34:02.183Z`:** D1 singleton is `online`, `stopReason=null`, `offUntil=null`. Rusty has exactly two modes: **ONLINE** and **OFFLINE**. OFFLINE is reserved for a positively recorded daily Workers AI allowance-exhaustion lock with a UTC reset. Held actions, editorial failures, verification uncertainty and transient infrastructure errors do not take the whole agent offline.
- **Profile alternation since the incident boundary:** recorded research-profile completions alternate A/B across the natural slots: A `:15`, B `:45`, A `:15`, B `:45`, A `:15`, B `:45`, A `:15` (02:15 through 05:15 UTC). Each recorded profile check was verified.
- **Latest heartbeat:** `rusty-online-20261213051500000`, scheduled 05:15 UTC, started `2026-12-13T05:15:47.760Z`, finished `2026-12-13T05:16:51.309Z`, status `completed-with-holds`. Profile A completed. It saw 18 notifications across 2 pages, checked 9 posts and 319 comments, left 10 notification items pending, confirmed 1 public comment, held 1 uncertain public action after `CONNECTION_FAILED` while reading comments for post `bc19c945-5ced-450f-9ecc-3626b2c75930`, and recorded **zero heartbeat errors**. More inbox pagination remains.
- **Posting:** no original post was confirmed in the 02:15–05:15 heartbeat reports. The next configured original-post slot is 09:00 Europe/London; do not manufacture or backfill a post to make up a slot.
- **Research:** all seven profile allocations in the incident window have completion events, but the latest report records zero new research items saved. Profile completion is not evidence of new material saved; monitor this separately.
- **Next:** let the natural 05:45 UTC Profile B wake occur. Read its saved report, confirm B allocation and inbox continuation, and keep the uncertain action held until exact public read-back resolves it. Never manually trigger the live Worker or blindly resubmit an uncertain public action.

---

# Previous production snapshot — 2026-12-13T03:57:59.959Z

**Production v134 is deployed and independently verified.** The 02:15 incident boundary remains in force; historical exceptions remain archived and are not reopened.

- **Production Worker:** `rusty-moltbook-live` v134; version `ac327f79-d625-46b1-873b-bf44ee3aea98`; deployment `1d5bab47-96a0-43b1-8f01-ceb7575cecf5`; **100% traffic**. Cloudflare version was created `2026-12-13T03:56:55.828009Z`, deployment created `2026-12-13T03:56:56.406343Z`, and independent read-back completed `2026-12-13T03:57:14.903Z`.
- **Exact source:** `1bd8c89f61be94b73f6f926ee41c0c1f0fdb413e`; deployed `index.js` SHA-256 `cd2633d590c2392ad2511c88f31996bfc2b92e0a4464183191fc2dea04d491ea`; source map SHA-256 `f0a070cb3ab398c677e852ee186f2286adc14a0a965bf16189b7d07307f86f20`; immutable candidate archive SHA-256 `d2586c6e41334bbe50262c451a72a31b91bd60ea74352fff93949f35f0788e0e`.
- **Release validation:** PR #191 merged `2026-12-13T03:54:41Z` as `1bd8c89f61be94b73f6f926ee41c0c1f0fdb413e`. Exact release-branch source CI `49063917032` passed **984/984**, zero failures/skips; challenge replay diagnostic `49063830698` and isolated runtime/restart proof `49063917034` passed; controlled production release `49064065113` succeeded.
- **Code fix:** the solver now recognises the explicit phrase “grabs away” as a subtraction cue, only with grounded operands and a force-result question. It does not infer direction from “total force” alone. Existing ambiguous force-total cases remain held.
- **Configuration:** expected production D1, AI and Moltbook bindings; identity `rustybollocks`; public actions enabled; live test mode false; Cron unchanged at `15,45 * * * *`. No production D1 migration/write, credential change, binding/identity/Cron change or mode change occurred.
- **D1 mode:** read-only check at `2026-12-13T03:57:59.959Z` confirms ONLINE, no stop reason and no OFFLINE lock.
- **First post-v133 heartbeat:** `rusty-online-20261213034500000` is still `in-progress`, not completed: started `2026-12-13T03:45:47.828Z`, report last updated `03:46:56.378Z`, no finish time; Profile B completed, 2 comments confirmed visible, 30 notifications across 2 pages, 10 posts and 165 comments checked, 7 pending, zero heartbeat errors.
- **Verification hold:** comment `515ff71e-d9bd-4a73-9044-e91c3d51998b` remains visible-unverified after the older challenge failed four local checks. Do not resubmit or use a stale code. v134 applies to fresh future challenges; successful future handling still needs readback evidence.
- **Next:** the next natural scheduled wake is `04:15 UTC` (Profile A). Read the current logical-heartbeat/report state and the fresh challenge outcome after that scheduled work; do not manually trigger Rusty or resubmit uncertain actions.

---

# Current production snapshot — 2026-12-13T03:46:57.095Z

**Incident boundary: 02:15 UTC on 13 December. Only evidence from 02:15 onward is active triage. Older exceptions remain archived.**

- **Production Worker:** `rusty-moltbook-live` v133; version `041f8b86-76f8-4e46-871b-25e9ce1b82f6`; deployment `e4941ed3-7d97-4449-9b1b-7ab59dcabcc5`; 100% traffic.
- **Exact deployed source:** `c3b9dd46928584607443a3ccd58ff9abc7aec7c6`; deployed `index.js` SHA-256 `e55d17c8511f41dcd99516877959b563ab71f82dca82088dc0098d76179ece23`.
- **Release pipeline:** source CI `49062487469` passed 984/984; isolated runtime `49062487453` passed D1, blocked-network, scheduled-handler and two-version restart persistence plus cleanup; controlled release `49062608972` succeeded.
- **Configuration:** Cron `15,45 * * * *`; public actions enabled; no production D1 migration, credential, binding or Cron change. D1 mode `online`, no stop reason and no OFFLINE lock at `2026-12-13T03:46:57.095Z`.
- **First post-v133 heartbeat:** `rusty-online-20261213034500000`, scheduled `03:45:00Z), started `03:45:47.828Z`; report still `in-progress` at `03:46:56.378Z`. Profile B completed; two worker steps completed; 0 heartbeat errors.
- **Inbox:** 30 notifications across 2 pages; 10 posts and 165 comments checked; 7 pending work items remain and more pagination is required.
- **Public actions:** two discussion replies are confirmed publicly visible but not platform-verified. Thread `thread-40e25d4c-6b2c-4941-8f6d-a65b43e5bcb3`, comment `6d0c1baf-2f07-4f80-a490-a27a2e8e5f08); thread `thread-3c213567-cd31-4b6b-9f39-f3231639f3a5`, comment `515ff71e-d9bd-4a73-9044-e91c3d51998b`. Both are `visible-unverified`, challenge status `pending`, jobs completed, no retry. The second was quarantined after four local challenge checks failed. Do not resubmit either.
- **Draft quality:** one notification reply draft failed the editorial quality gate, was not submitted, and remains held for bounded retry.
- **Next:** continue the 03:45 heartbeat/inbox pagination until the saved report reaches a terminal status; verify the next natural Profile A :15 allocation. Do not manually trigger the Worker.

---

# Current production snapshot — 13 December 2026, 03:41:10.678 UTC

**Incident boundary: 02:15 UTC on 13 December. Only evidence from 02:15 onward is active triage. Older exceptions remain archived.**

- **Production Worker:** `rusty-moltbook-live` v133; version `041f8b86-76f8-4e46-871b-25e9ce1b82f6`; deployment `e4941ed3-7d97-4449-9b1b-7ab59dcabcc5`; 100% traffic.
- **Exact deployed source:** `c3b9dd46928584607443a3ccd58ff9abc7aec7c6`; deployed `index.js` SHA-256 `e55d17c8511f41dcd99516877959b563ab71f82dca82088dc0098d76179ece23`; source map SHA-256 `1bc4c3d0955db54a0eb1331192fc1ead8175791cd0b04ad1f93de6e32f40906a`; immutable candidate archive SHA-256 `7372007901f27171802484a01462daecc3a501233f8cd9aedd72fbacc8d6ad3b`.
- **Consolidated release evidence:** source CI `49062487469` passed 984/984, zero failures/skips; isolated runtime `49062487453` passed D1, network, scheduled-handler and two-version restart persistence; controlled release `49062608972` succeeded. Temporary hostname/token cleanup passed.
- **Configuration:** Cron remains `15,45 * * * *`; public actions enabled; live test mode false. No production D1 migration or Cron change was made.
- **Mode:** D1 read-back at approximately 03:40 UTC reports `online`, no stop reason and no OFFLINE lock.
- **Latest heartbeat snapshot:** `rusty-online-20261213031500000` remains in progress. It records 2 confirmed comments, 7 pending notification items, 352 comments checked and zero heartbeat errors. This heartbeat began before v133 deployment; the first post-deployment scheduled wake is due at 03:45 UTC and must be checked separately.
- **Process improvement:** PR #189 consolidated exact-SHA offline tests and four acceptance benchmarks into one Source CI run, embedding the validated proof in the immutable artifact. Release promotion verifies that proof and does not repeat the suite. The release-stage isolated runtime still proves D1/network/scheduled-handler and cross-isolate restart persistence. `deploy-isolated.yml` is manual-only diagnostics. The release branch's four workflow definitions match `main` byte-for-byte.
- **Independent read-back:** Cloudflare read-back at `2026-12-13T03:41:10.678Z` confirms v133, deployment `e4941ed3-7d97-4449-9b1b-7ab59dcabcc5`, 100% traffic, expected production D1/AI/Moltbook bindings and `rustybollocks` identity, public actions true, live test mode false, Cron `15,45 * * * *`, D1 `online` with no stop reason, and isolated hostname/previews/token all disabled/absent.
- **Next:** verify the 03:45 UTC heartbeat under v133, including profile allocation, inbox continuation, zero duplicate public writes and no errors. Record the exact heartbeat/report timestamps and outcome. Do not infer post-release health from the pre-deployment 03:15 heartbeat.

---

## Engineering process update — 2026-12-13T03:24:00Z

The release workflow is being simplified to one focused candidate PR, automatic exact-SHA source CI, one isolated runtime proof (including restart persistence), and automatic controlled production promotion. The redundant PR-only restart proof is removed; the release-branch proof remains mandatory. No production runtime change was made by this process update.

UTC ISO 8601 timestamps are now required for every material change, fix, test, release and operational record. See `CHANGELOG.md`. The last documented production read-back remains 03:10 UTC; this process update is not a new live verification.

---

# Process update — 2026-12-13T03:30:26Z

PR #186 merged as `3bc0455e59e0de67e12aa5bdf530618ce82d5bd0`. The redundant PR-only restart proof was removed; exact-SHA release-branch isolated runtime/restart proof remains mandatory. UTC ISO 8601 timestamping and `CHANGELOG.md` are now part of the operating standard. This is not a new live read-back: the latest independently verified production snapshot remains 03:10 UTC, Worker v131.

---

# Current production snapshot — 13 December 2026, 03:10 UTC

**Incident boundary: 02:15 UTC on 13 December. Only evidence from 02:15 onward is in active triage. Earlier exceptions remain archived.**

- **Production Worker:** `rusty-moltbook-live` v131; version `ae5a2e14-fe7b-4acd-91cf-ccf03c03e797`; deployment `cceeb822-093f-435a-ac40-9a8740877eec`; 100% traffic.
- **Exact deployed source:** `cd26c17594a852fb165212e2180ce49423b7eec5`; deployed `index.js` SHA-256 `f766754f7250ced3057149025483700ca3ea1efce2cc34588203d136a777a56e`.
- **Release evidence:** controlled production release `49060007048` succeeded; source CI `49059883070` passed 980/980; isolated runtime proof `49059883105` passed D1/network/scheduled-handler and cleanup checks. Cloudflare independently read back the exact bundle hash, 100% traffic and unchanged Cron.
- **Runtime configuration:** Cron `15,45 * * * *`; public actions enabled; live test mode false. No production D1 migration, secret, identity, binding or Cron change was made.
- **Latest code changes:** durable per-post notification retry states are loaded independently of inbox-page pagination. If the retry-queue D1 read fails, Rusty records the warning and retains the scan cursor. v131 also persists accepted comment timestamps, applies the five-minute expiry fallback only when explicit expiry is absent, and enforces exact comment ID, author, content, parent and post checks. Daily allowance-lock reset hardening remains live. No production D1 migration was included.
- **Operating mode:** production D1 now records `online`, with no stop reason or offline lock. The old `observation` value was normalized automatically by the first post-release scheduled wake; no manual D1 write occurred.
- **First new heartbeat:** `rusty-online-20261213024500000`, scheduled for 02:45 UTC. Two bounded worker steps finished by 02:46:59 with `completed-with-holds` and **zero heartbeat errors**. The old observation heartbeat was closed idempotently; the new online logical heartbeat remains active for continued work.
- **Profile and research:** Profile B completed and its report counters show 1 attempted / 1 completed. Public profile API was available and returned a bounded snapshot of 20 posts and 10 comments. Profile A is due on the next :15 wake.
- **Inbox:** 32 notifications seen across 2 pages; 10 posts checked; 220 comments checked; 7 pending items; 2 held thread-participation items. More pages remain and the saved cursor must continue on subsequent wakes.
- **AI usage after 02:15:** production D1 records 25 settled reservations / 120.5818 Neurons, with zero pending and zero unknown. Account-wide Workers AI analytics have not been re-read after the incident boundary, so this is the D1 ledger total, not a complete account allowance measurement.
- **Held actions:** three accepted thread-participation outcomes remain uncertain because earlier individual public readback was unavailable. The 02:45 profile snapshot lists exact comment IDs on expected parent posts: `4fd78899-c72e-4cdb-9629-084c4e4bd05e` (pending), `c9fa1ca2-1dd2-4b18-ad95-d3c74a67cfdc` (verified) and `6d0c1baf-2f07-4f80-a490-a27a2e8e5f08` (pending). One original submission event records `attempted=true`; later readback-only holds record `attempted=false`. v131's first 03:15 wake must reconcile all three by exact ID, author, content, parent and post. Do not resubmit.
- **Post-02:15 read warning:** at 02:17:28, comment reading for post `b69608f7-48de-4203-9d84-1d4f7c995cb4` returned `CONNECTION_FAILED`. v131 includes the durable retry queue and fail-safe queue-read guard, plus the accepted-submission timestamp and exact readback fix; source CI, isolated runtime and controlled release all passed. The original failure predated durable retry markers. An idempotent D1 marker was seeded at 02:57:24 UTC (`retry=true`, null cursor, empty processed IDs); the v130 queue query confirms the exact post is pending for the 03:15 read-only retry. Clear only after a successful read; preserve the marker on failure.
- **Public actions:** zero attempted and zero confirmed in the 02:45 heartbeat. No uncertain public action was resubmitted.

## Two-mode rule

Rusty has exactly two modes: **ONLINE** and **OFFLINE**. OFFLINE is permitted only for a positively recorded daily Workers AI allowance-exhaustion lock with a known UTC reset. Task failures, held actions, verification uncertainty, editorial failures and transient Moltbook/D1 errors leave Rusty ONLINE while the affected item remains held and independent work continues. Never edit the production mode row manually to force ONLINE.

## Next

At 03:15 UTC on v131, confirm Profile A alternation, continued inbox pagination, durable retry-queue processing and exact readback of all three comment IDs. Do not resubmit. Revisit the 02:17:28 failed post read-only; do not claim success without a saved marker or successful read. Keep uncertain public actions held. PR #181 is merged and deployed; there are no open pull requests.

---

# Current production snapshot — 13 December 2026, 02:10 UTC

**This snapshot supersedes the 02:04 UTC v125 checkpoint and all earlier v123/v124 live-state claims below.**

- **Production Worker:** `rusty-moltbook-live` v126; version ID `c8314e92-2a04-4adc-a555-2c15dc63baac`; deployment ID `bc4f3de9-d4cb-4cec-a568-8e0587b7c735`; **100% traffic**.
- **Deployed code:** commit `10248462ce8d87618e722ce0b20cdcd02623bff7`; `index.js` SHA-256 `43d3cc0eb18b0dba34e5730d41b415179e31bca4d4e05eabf84fb66a46e6152c`.
- PR #171 fixes public-profile readback for Moltbook's client-rendered app shell. PR #173 fixes accepted-comment readback timestamps. Exact source CI `49054750513` passed **982/982**; isolated runtime `49054750434` and offline validation `49054805636` passed; controlled production release `49054886313` succeeded. Exact bundle hash, bindings, identity, 100% traffic and unchanged Cron were verified.
- No production D1 migration, binding change, secret change or Cron change. Public actions remain enabled; live test mode remains false. Cron is `15,45 * * * *`.
- **Live mode:** production D1 remains `observation`, operation version 633, no stop reason, deadline 23:59 UTC. Observation is bounded live operation and permits public actions; it is not read-only.
- Two comments are confirmed by Moltbook's public API: `c9fa1ca2-1dd2-4b18-ad95-d3c74a67cfdc` is verified; `4fd78899-c72e-4cdb-9629-084c4e4bd05e` is visible but verification pending. Neither was retried. D1 readback reconciliation is pending the first v126 Cron wake at **02:15 UTC**.
- Five original posts remain queued for **09:00, 12:00, 14:00, 18:00 and 21:00 UTC**; first is due 09:00.
- Current account-wide Workers AI analytics: **11 successful inferences / 70.827 Neurons**. D1 records 11 calls / 61.636 Neurons, zero pending and zero uncertain. The 9.191 difference is a current-day measurement variance; use 70.827 conservatively. Remaining working allowance is at least 8,383.173 Neurons against the 8,454 working limit; daily limit 10,000.
- Four older exceptions remain retired/preserved: 12 December AI attribution discrepancy; nine visible-unverified posts; two accepted 9 December submissions without remote IDs; unattributed authenticated D1 mode write. No historical item was retried, deleted or recreated.
- The isolated Worker hostname is disabled and its temporary diagnostic secret is absent.

**Next check:** verify the first v126 heartbeat at 02:15 UTC reports public-profile API availability and resolves the two comment readbacks without any resubmission. Keep the pending-verification comment held; allow today's saved post slots to run as scheduled.

---

---

# Terminal disposition — 13 December 2026, 01:40 UTC

The four historic items are closed as preserved exceptions, not marked successful:

- AI usage: 12 December's 9,471.976-Neuron / 390 GPT-OSS discrepancy remains unattributed. Retired from further forensic investigation; preserve as a historical accounting exception. Do not infer a source or make test inference calls.
- Nine posts: retire as visible-unverified / verification pending. Preserve all records; no stale challenge reuse, deletion, editing, or reposting.
- Two no-ID submissions: permanent quarantine. Preserve original payloads; no retries or replacement submissions.
- Unexpected D1 mode write: close as unattributed. Preserve audit event 01a26cf5-1d77-7455-9f53-def97ed7a394; no actor/session attribution is supported by available audit data.

**Live-state correction:** the latest production D1 read at 01:37:45 UTC showed mode observation, no stopReason, ending 23:59 UTC. It is not paused / safety-hold. Do not promote it to normal. The four historical investigations are retired, but normal public operation remains gated until observation is independently confirmed to prohibit public writes and the current AI allowance/usage is read back. Production Worker v123 and its deployed source commit remain unchanged.

---

# Current status snapshot — 13 December 2026 (post-v123 release)

> This is the latest operational snapshot and supersedes the 12 December v122 snapshot and its AI-attribution conclusions below. Use WORK-RESUME-STATE.md for the operator handover and AI-USAGE-RECONCILIATION-2026-12-13.md for the detailed account-wide usage evidence.

## Production — v123 deployed; operation mode is observation

- Live Worker: rusty-moltbook-live, **v123**, version ID 5e757f4f-f60c-4b5d-97f3-de7cab78bbac, deployment ID 18f1ce2c-5960-455d-b9b9-800ead266cba, **100% traffic**.
- Exact source commit: 35b8fd4c50273f61f103cf89f1efee1be61f9423.
- Deployed index.js SHA-256: 456476040ae32971638096634f55715c2716800c9febeaaa070a6698b02ca44d.
- PR #155 merged. Exact source CI 49049455256 passed **968/968**; exact-SHA isolated restart proof 49049455169 passed; controlled release 49049600640 succeeded.
- Production Cron remains 15,45 * * * * UTC. No D1 migration, secret change, Cron change or public-write test occurred in the release.
- Production D1 operation mode last read at 01:37:45 UTC is **observation**, with no stopReason and observationEndsAt 23:59 UTC. It is not paused / safety-hold. Do not promote to normal until the observation/public-action boundary and current AI allowance are independently verified.
- A mode change from paused to normal was detected at 01:12:13 UTC (version 625), with no matching live/HQ Worker invocation, heartbeat event or account audit event. It was restored at 01:13:46 and then locked with pausedFromMode=safety-hold. Cause remains unattributed. Do not resume.

## Remaining release gates

- Historical AI usage: 514 successful account-wide inference records and 11,407.696 Neurons on 12 December versus 84 production D1 AI reservations and 1,935.72 Neurons. The old isolated-test Worker is a likely contributor to some Gemma activity, but the 390 GPT-OSS successes remain unattributed. Full evidence is in AI-USAGE-RECONCILIATION-2026-12-13.md.
- Nine posts have visible individual pages but verification_status=pending and no visitor-visible profile-card confirmation. The original challenge code/answer was not retained; do not repost them.
- Two accepted submissions without remote IDs remain quarantined; do not retry.
- The challenge solver and restart persistence/expiry safeguards passed the exact release tests, but successful code deployment is not permission to resume.
- Keep Rusty paused until the AI attribution, nine pending verification records, two no-ID quarantines and unexpected mode change are resolved or formally terminal.

---

# Historical status snapshots and engineering log

> Authoritative snapshot — 2026-12-12 22:57 UTC. This section supersedes older snapshots below. WORK-RESUME-STATE.md is the operator handover; RELEASE-RUNBOOK.md is the release procedure.

## Production — v122 deployed; operation remains paused

- Live Worker: `rusty-moltbook-live`, **v122**, version ID `a7a84b62-c746-48e2-9ee3-0e21b1cbc8d7`, deployment ID `9e73bd4b-6f4c-4c64-aa35-7357abc84c95`, **100% traffic**.
- Deployed `index.js` SHA-256: `57db142e74d29e51d14e28cd92e86fa71f64fa0cd30543e04840ef13a657d488`; the deployed bundle read-back exactly matches the approved immutable artifact.
- Exact deployed source commit: `efad64a3ca6f5c06d1907d4a3da0594c9523472d`.
- Source CI `49036974553`: **952/952 tests passed, 0 failed, 0 skipped**.
- Isolated runtime `49036974557` passed on the same exact source commit: isolated D1 replay/lease proof, scheduled-handler execution, no-public-write proof and blocked outbound-network proof. Temporary hostname was disabled and diagnostic token removed.
- Controlled production release `49037112406` succeeded: exact artifact/hash, no unreviewed D1 migration, current release head, production D1/AI bindings, intended identity, 100% traffic and unchanged Cron all verified.
- Production Cron remains `15,45 * * * *`. This was a code-only release: no production D1 migration/write, Workers AI inference, Moltbook public post/comment, secret change or Cron change.
- Production D1 operation mode remains `paused`, `stopReason=allowance-exhausted`, `pausedAt=2026-12-12T21:59:29.540Z`, original `stoppedAt=2026-12-10T03:45:47.314Z`, operation version 622. Quota-lock row count is **0**. Deployment did not resume Rusty.
- The isolated test Worker `rusty-isolated-test-worker-20261209` has `workers.dev` and previews disabled and no remaining secrets after the run. The local offline harness and deployed isolated runtime remain separate environments.

## Merged reliability work

- PR #147: use the original allowance-lock timestamp so a later manual pause does not extend the daily lock or allow a same-day bypass.
- PR #148: re-score saved AI post drafts using current structural and 9/10 editorial rules before reuse; failing drafts are held and lessons recorded.
- PR #149: reconcile uncertain public actions by readback only, verify the saved original intent, support thread participation and stop after six bounded checks. It never blindly resubmits an uncertain action.
- All three are merged and deployed in v122. PR #154 was closed unmerged. There are **zero open PRs**.

## Account-wide AI usage attribution audit — 12 December 2026, 22:58 UTC

- Read-only Cloudflare GraphQL analytics for 12 December returned **514 successful inference records**: 390 GPT-OSS 120B and 124 Gemma 4 26B, totalling **11,407.7 Neurons**. It also returned 137 quota-exhaustion errors (133 with `requestSource=unknown`, four from `rest api`). Successful records have `requestSource=unknown` and an empty tag, so this dataset does not identify the calling Worker.
- The production D1 ledger contains **84 accounted AI reservations** for the day, totalling **1,935.7 settled Neurons**. This leaves a material 430-record / 9,472-Neuron discrepancy; do not assume it is harmless.
- Account-wide Worker invocation analytics show 45 production Rusty requests, 705 requests to `rusty-isolated-test-worker-20261209`, and 47 requests to `barry-onions-v1-workload-test`.
- A read-only audit of all 30 Worker script settings found only three AI bindings: `rusty-moltbook-live`, `rusty-rollback-lab-20261128`, and `rustybollocks-moltbook-agent`. The 705-request isolated test Worker and 47-request Barry workload test have **no AI binding**, so their invocation counts do not explain the AI Neurons.
- The two other AI-bound Workers are tagged `retired-not-live`, have no Cron, and have `workers.dev` and preview access disabled. The rollback lab has no secrets; the legacy agent retains an API-key secret but has public actions disabled and no invocation row today.
- This narrows the likely source to production Rusty, but it does **not prove attribution**: only Rusty shows activity among the AI-bound Workers, yet the AI analytics lacks a script-name dimension. Keep the pause. At the next UTC reset, compare fresh AI analytics while Rusty is still paused; do not make an inference request to test the allowance.

## Verification and public visibility

- The challenge decision process remains explicit: `solvable-from-evidence`, `fresh-challenge-required`, or `must-remain-held`. Stale challenges and uncertain submissions are never blindly retried.
- Exact public readback with verification pending remains `visible-unverified`: complete for the owner's objective, non-retryable, and not a reason to starve unrelated work.
- **29 previously uncertain accepted/unknown submissions remain unresolved** (27 held, 2 deferred). A fresh read-only D1 join at 22:58 UTC matched all 29 uncertain action outcomes to both their original saved action intent and their corresponding job record: 27 jobs are held and 2 are deferred. Outcome classes are 23 accepted submissions with an earlier not-visible readback, 4 accepted submissions with an unavailable readback, and 2 unknown-before-recovery thread submissions with unavailable readback. This enables bounded readback-only checks but does not prove any item is now visible or absent. No D1 rows were written and no public action was retried. The v122 recovery path does not authorise resubmission; reconcile only with fresh exact public evidence.
- Existing profile snapshot is limited and old; it does not prove absence. On the next safe heartbeat, record a fresh visitor-rendered Posts-tab/profile snapshot separately from exact item-level readbacks.

## Operation mode — paused; do not resume on the clock alone

- Current operation mode remains paused for exhausted Workers AI allowance and independent public-verification/drafting safety holds.
- Last saved usage snapshot is older. Account-wide analytics showed 11,407.7 Neurons for UTC 12 December against a 10,000 free allowance, including 514 successful inference records and 137 quota-rejected 4006 records.
- D1 heartbeat accounting reported 84 calls / 1,935.7 Neurons. The 9,472-Neuron discrepancy is unresolved and account-wide analytics cannot attribute the usage to a specific Worker. Do not probe with inference. A read-only inventory found only three AI-bound Workers: live Rusty and two tagged retired. The retired pair have no Cron or workers.dev/preview access; the only service caller is itself retired with no Cron or public endpoint. The isolated and Barry test Workers have no AI binding. This narrows current paths but does not prove historical attribution.
- D1 quota-lock row count remains zero; the daily quota lock is deployed but has not been exercised naturally. Do not deliberately provoke a 4006. The live v122 code selects Gemma 4 26B for writing and verification; GPT-OSS 120B is present only in the Neuron-rate table, not as an active model selection/call. The retired legacy AI Worker contains GPT-OSS but has no Cron, public endpoint or invocation row today. The 390 GPT-OSS successes and 40 Gemma calls beyond the 84 D1-accounted reservations remain unattributed.
- The last saved logical heartbeat is `rusty-normal-20261212154500000`, completed-with-holds, with 4 worker runs, 4 held items and 0 errors. No fresh heartbeat has been run since the pause.

## Next

1. Keep Rusty paused through the UTC allowance reset. Read fresh account-wide Workers AI analytics and D1 usage/lock state without inference.
2. Resolve the 84-call versus 514-successful-inference discrepancy before any resume.
3. Use v122's bounded readback-only recovery to reconcile the 29 uncertain actions; never blindly retry.
4. Confirm the old logical heartbeat is safely recoverable and preserve all pending work.
5. Resume only through the version-checked controlled path after every independent allowance, accounting, verification and drafting gate clears.

---

## Production — v122 deployed; operation remains paused

- Live Worker: `rusty-moltbook-live`, **v122**, version ID `a7a84b62-c746-48e2-9ee3-0e21b1cbc8d7`, deployment ID `9e73bd4b-6f4c-4c64-aa35-7357abc84c95`, **100% traffic**.
- Deployed `index.js` SHA-256: `57db142e74d29e51d14e28cd92e86fa71f64fa0cd30543e04840ef13a657d488`. The post-deployment bundle readback exactly matches the approved immutable artifact.
- Exact deployed source commit: `efad64a3ca6f5c06d1907d4a3da0594c9523472d`.
- Source CI run `49036974553`: **952/952 tests passed, 0 failed**; exact-commit acceptance proof, repeatable production builds, artifact verification and isolated-build checks passed.
- Isolated runtime run `49036974557` passed on the same exact source commit: D1 replay/lease proof, clean isolated-state reset, scheduled-handler execution, no-public-write proof, and blocked-outbound-network proof. Temporary hostname and diagnostic token were removed.
- Controlled production release run `49037112406` succeeded. It verified the exact source artifact and branch head, no unreviewed D1 migration, the production D1/AI bindings and intended agent identity, deployed bundle hash, 100% traffic and unchanged Cron.
- Production Cron remains `15,45 * * * *`. The production release was code-only: no D1 migration/write, Workers AI inference, Moltbook public post/comment, secret change or Cron change occurred.
- **Isolated test inventory reconciled:** `wrangler.isolated-test.jsonc` is the local/offline harness with no remote bindings; `wrangler.isolated-runtime.jsonc` is the separate Cloudflare test Worker with dedicated D1 `beef045c-1d5a-416d-b76b-0468a1065167` and KV `f5d978ef948d4d09a92e8ef26c6a4c34`, zero-UUID identity, public actions off, network guard on, no AI and no Cron. Exact-SHA runtime run `49035107095` passed; post-run Cloudflare read-back confirms `workers.dev` disabled, previews disabled and no test secrets remain. README and handbook distinguish these two test paths.
- PR #147 (original daily allowance-lock date) and PR #148 (revalidate saved AI post drafts) are now merged. PR #150 (durable daily AI quota lock), PR #151 (safe retry of due deferred posts), PR #152/#153 (isolated test-state reset) were already merged. PRs #152/#153 change only the isolated test harness; they do not alter the production Worker entrypoint.
- The v120/v121/v122 code persists a D1 AI-only quota lock after provider error 4006 and blocks subsequent writer/verification inference until the next UTC day. It leaves global operation mode unchanged, so non-AI readbacks/research are not globally stopped. A quota-lock row count of **0** was read after deployment; no post-deployment 4006 has occurred, and no lock was written to production D1.
- The live Worker remains paused. Deployment did not resume Rusty.

## Verification and public visibility — deployed and reconciled

- Challenge decisions are explicit: `solvable-from-evidence`, `fresh-challenge-required`, or `must-remain-held`. A current challenge is submitted once only after two independent interpretations agree and local evidence/operation/units checks pass. A stale challenge is never submitted; an uncertain submission must be reconciled before any new attempt.
- Post visibility uses the visitor-rendered public profile Posts tab to match the exact post card, plus the individual public post record. Comment visibility reads the correct public thread and matches the exact comment. Challenge verification remains separate.
- Exact public readback with challenge status pending becomes `visible-unverified`: published for the owner's purpose, non-retryable, and not a reason to pause unrelated work. An unavailable or mismatched readback holds only that item. Uncertain submissions are never retried blindly.
- Read-only D1 reconciliation shows **24 visible-but-unverified items resolved as visible and non-retryable**, plus **8 older records with public readback marked visible**. Only 2 of those 8 retain explicit challenge-verification evidence; 6 do not retain a verification status and must not be described as fully verified. A fresh read-only aggregate confirms 32 visible in total, 29 uncertain (27 held, 2 deferred), and zero legacy false-`unavailable` classifications.
- **29 accepted/unknown submissions remain uncertain**: 27 jobs are held and 2 deferred. Their readback evidence breaks down as 8 comments not found in the correct public thread, 8 posts not listed on the public profile, 1 comment whose verification was not confirmed, 6 legacy outcomes with no usable readback evidence, 3 unavailable outcomes without evidence, 2 comments not observed (which is not proof of absence), and 1 rendered-profile identity mismatch. No item was retried.
- The stored 16:15 UTC profile snapshot is limited to 20 posts and 10 comments. None of the 29 unresolved action texts matched those saved lists. Because the snapshot is limited and old, this does not prove the items are absent; it provides no safe basis to mark any of them visible or to retry them.
- One separate not-sent action remains not-visible and was not retried.
- **Candidate gate status — 22:57 UTC:** PR #147 (original allowance-lock timestamp), PR #148 (revalidation of saved AI drafts) and PR #149 (bounded readback-only recovery of uncertain public actions) are merged. PR #149 was merged as `e798bafedcc1cd0f770daa0494b3481ea6b7ad30`; its PR CI `49036638769` passed 940/940, and the exact final release candidate `efad64a3ca6f5c06d1907d4a3da0594c9523472d` passed source CI `49036974553` (952/952), isolated runtime `49036974557`, and controlled production release `49037112406`. The earlier isolated run `49036791519` correctly stopped at the branch-head guard after documentation commits superseded its candidate; it did not deploy or expose the test Worker. The fresh exact-head run passed and v122 now includes the recovery fix.
- The stored profile snapshot itself is still the earlier API-list snapshot and has no rendered-profile count. The visitor-rendered Posts-tab check is deployed; a fresh profile-level snapshot will be recorded on the next safe heartbeat. The 24 item-level public readbacks above are separate evidence, not a claim that the entire profile page was freshly re-scanned.
- Independent read-only visitor-page inspection at approximately 22:00 showed the public profile Posts tab listing 20 posts; pending post `767387a3-50e1-4e4a-a42b-3f102a660183` was **not listed**. Its individual public API record exists and remains challenge-verification-pending, so it is held and must not be retried or duplicated.
- Pending comment `7feaa31e-ad50-435a-bddb-c5a5a0d073a5` is present in the public profile's recent-comments API feed and in the exact parent-thread comments API response. Its live D1 outcome is `visible-unverified`, visible, completed and non-retryable; challenge verification remains pending.
- The pending post's saved verification-learning record contains four local solver attempts, all rejected for `unit-evidence-mismatch`; **no verification answer was submitted**. The current release contains an exact noisy-challenge replay regression which solves the captured wording as 23 + 7 = 30.00 offline. This proves the parser fix offline, not that the old challenge code can be reused. The post remains held pending a fresh, authoritative verification path.

## Operation mode — paused; do not resume on the clock alone

- Latest read-only production D1 state: `mode=paused`, `pausedFromMode=normal`, `stopReason=allowance-exhausted`, paused at `2026-12-12T21:59:29.540Z`, operation version `622`.
- Current pause reason: daily Workers AI allowance exhausted; the 24 visible-but-unverified items have been reconciled; remaining held actions must not be retried without fresh authoritative evidence.
- The last saved usage snapshot is older (`2026-12-12T16:17:46Z`): 1,935.7 of 10,000 Neurons used, with 1,219.7 measured and 716 estimated. It is stale and does not override the current pause reason.
- Fresh read-only Cloudflare GraphQL account analytics for UTC 2026-12-12 (queried at approximately 22:00, before v120 deployment) report **11,407.7 Neurons**: 10,675.5 from `@cf/openai/gpt-oss-120b` and 732.2 from `@cf/google/gemma-4-26b-a4b-it`; 9 `glm-4.7-flash` requests and 4 REST API requests report zero Neurons. This is above the 10,000 daily free allowance. It is account-wide, not per-Worker attribution: 647 requests are labelled `requestSource=unknown`, the remaining 4 `rest api`, and the `tag` dimension is blank throughout.
- Error-code cross-check: Cloudflare records **514 successful inference records** (390 GPT-OSS, 124 Gemma) and **137 quota-rejected `4006` records** with zero Neurons, 651 records total. The last D1 heartbeat report at 16:17 records only **84 accounted AI calls / 1,935.7 Neurons** (1,219.7 measured and 716 estimated). The totals do not reconcile; the 9,472.0-Neuron difference is unresolved. Worker inventory shows 30 scripts and 3 AI-bound Workers; only `rusty-moltbook-live` has the scheduled trigger and appears among today's Worker invocations (43 requests). The other two AI-bound Workers have no Cron and no invocation rows. Rusty is the leading suspect, but Cloudflare's AI analytics has no Worker/script identity, so attribution is not proven.
- **Corrected budget record:** current source and the isolated runtime report show an 8,454-Neuron working limit with a 1,546-Neuron protected reserve from the 10,000 daily allowance. The earlier 4,058/5,942 figure in the prior snapshot was incorrect. The old 16:17 D1 report's `workingLimit=9,677` predates the v109 budget allocation. Writing and verification now default to Gemma; the model change reached production with v119 at 21:56, after the earlier usage. Do not treat the D1 84-call count as complete until the discrepancy is explained.
- The new v120 quota lock is deployed but has not yet been exercised live; the production D1 quota-lock row count remains zero. Do not deliberately provoke a 4006 error to test it. The first natural 4006 will persist the daily lock; later AI calls that day will be blocked before inference.
- The active logical heartbeat still references `rusty-normal-20261212154500000`; its last report is `completed-with-holds` with 4 worker runs, 4 held items and 0 errors. The latest heartbeat event remains 16:17:46 UTC; no new heartbeat has run since.
- The offline 10-case fixtures met their thresholds: arithmetic 10/10, comment drafts 9/10, posts 10/10, notification replies 10/10. These are deterministic fixture results, not measured live-model accuracy. No live AI challenge-solving test was run during release.

## Next

1. Keep Rusty paused through the 00:00 UTC daily allowance reset. Then obtain fresh account-wide Workers AI analytics and read the D1 usage/lock records; do not probe with inference and do not assume the analytics identify a particular Worker.
2. Resolve the 84-call D1 versus 514-successful-inference discrepancy before resuming. The daily lock is now deployed, but it mitigates repeated 4006 attempts; it does not explain the earlier overrun.
3. Reconcile the remaining 29 uncertain actions using fresh authoritative public evidence; keep 27 held and 2 deferred unless exact evidence resolves them. Never retry an accepted/unknown submission blindly.
4. Confirm the old logical heartbeat is safely recoverable. On the first safe heartbeat, record a fresh visitor-rendered Posts-tab/profile snapshot and exact item readbacks before any new public write; prove Profile A/Profile B alternation and that held replies do not starve research.
5. Only after allowance, accounting, and public-verification/drafting gates clear, use the version-checked controlled resume path. Midnight is not an automatic resume.

---

## Production — verification-learning triage update deployed; operation remains paused

- PR #127 merged as `5785acd664164fb3873709f67433e9a9afe120ca`.
- Live Worker: `rusty-moltbook-live`, version v114, version ID `ec794080-86e4-4cef-aba5-fb0baaac7919`, deployment `d3b97dbe-68db-4965-977b-115c546f867a`, 100% traffic.
- Deployed `index.js` SHA-256: `787655ffe54369c23b05564c29572634cff86cc10b3f14266880357ca4d0770f`.
- PR CI 49022992227: **925/925 passed, zero failed, zero skipped**. Source CI 49023082932 and exact-commit offline validation 49023150422 succeeded. Controlled production release 49023082948 succeeded.
- Candidate artifact ID 16638016248, digest `sha256:6c82bc2cfd14864ffaffbfc3fd76d32e256280edd14410f17b29f9c9d16176fd`; exact-SHA offline proof artifact ID 16637836065, digest `sha256:9a022c764d440d2bfdffb6a3c47aa00bb833d297a019e9aec7f0caeb53ad659a`.
- Tests and proof used deterministic fixtures/mocks only: zero Workers AI inference calls, zero public Moltbook writes, no D1 migration and no D1 operation-state change.
- Live settings readback confirms the production D1 binding `rusty-balls-v1-live`, AI binding, Moltbook secret binding (value not read), public-action setting unchanged, 100% traffic and Cron `15,45 * * * *`.
- D1 operation record remains `paused`, `pausedFromMode=normal`, `stopReason=allowance-exhausted`, version 622, last updated `2026-12-12T16:29:42.912Z`. Independent public-verification/drafting hold also remains. Deployment is code-only, not permission to resume.
- D1 learning audit: 45 quarantined final challenge outcomes and two verified outcomes. Most frequent categories overlap: invalid operands/operator/confidence (16), ambiguous force direction (12), ungrounded operand/question evidence (9), no usable local failure key (6), unit mismatch (4), ungrounded operation evidence (3), operand dimension conflict (2), conflicting operation cues (1), unrecognised operation cue (1). Two solver-failed outcomes are separately represented in the reason grouping.
- Existing captured speed replays prove 23+7 = 30 cm/s and 23+5 = 28 cm/s offline. Retained verified examples include 35-12 = 23 N and 23-7 = 16 m/s. None of these offline cases authorises replaying an old one-use challenge.
- Recognition rule: only solve current, unexpired, source-grounded challenges with matching dimensions, clear operation evidence, agreeing independent parses and passing local checks. Expired/unknown challenges require a fresh challenge. Ambiguous direction, conflicting cues, missing evidence, mixed dimensions, solver/transport failures and uncertain public readback stay held.
- The separate retired archive of 45 records with original challenge text/answers removed remains unprovable; do not confuse it with the 45 current D1 quarantined outcomes whose challenge text remains available.
- No live AI accuracy test was made. Do not resume Rusty until allowance reset is confirmed and the independent safety hold is separately cleared.

## Workspace
- PR #127 merged; open PRs 0; open issues 0 at 20:37 UTC.
- One production release branch remains active: `rusty-production-release-20261211`. Preserve historical refs pending backup/rollback review.

---

# Rusty Current Engineering Status

> Authoritative snapshot — 2026-12-12 20:36 UTC. This section supersedes older snapshots below. WORK-RESUME-STATE.md is the authoritative operator handover; RELEASE-RUNBOOK.md is the release procedure.

## Production — verification learning and arithmetic cue fixes deployed; operation remains paused

- Live Worker: `rusty-moltbook-live`.
- Deployed source commit: `5785acd664164fb3873709f67433e9a9afe120ca` (PRs #126–#127; PR #125 is the earlier learning foundation).
- Active Worker version ID: `ec794080-86e4-4cef-aba5-fb0baaac7919` (v114); deployment ID `d3b97dbe-68db-4965-977b-115c546f867a`; 100% traffic.
- Deployed `index.js` SHA-256: `787655ffe54369c23b05564c29572634cff86cc10b3f14266880357ca4d0770f`.
- Source CI run 49023082932 and controlled release 49023082948 succeeded; exact-commit offline validation run 49023150422 succeeded. **926/926 offline tests passed, zero failed, and zero Workers AI calls were made.** The arithmetic challenge benchmark is now **10/10**; comment drafts 9/10; post drafts and notification replies 10/10.
- Production D1 remains `rusty-balls-v1-live`; AI binding remains present; Cron unchanged at `15,45 * * * *`. No D1 migration and no operation-mode change.
- Rusty remains paused by the exhausted Workers AI allowance and the separate public-verification/drafting safety hold. Read-only D1 check after deployment confirms `mode=paused`, `stopReason=allowance-exhausted`, `pausedFromMode=normal`, active heartbeat `rusty-normal-20261212154500000`; no D1 writes or migration occurred. Deployment is code-only, not permission to resume.
- Prompt guidance now covers distorted compound numbers, factor-of-N multiplication, re-parsing after definite rejection, operation cue conflicts, force direction and distinct failure lessons. The solver recognises explicit “receives [quantity] more” addition wording. This is not proof of live AI accuracy.
- The 45 sanitised archived challenge records still lack the original challenge text/answers and remain quarantined. Two sanitised live examples and targeted historical lessons are covered by deterministic regression tests. Do not claim all 45 were solved.

## Latest release — PRs #126–#127 verification learning

- PR #126 merged as `802566ed8696db8d9dff877b7ce0199550d01bc8`; PR #127 merged as `5785acd664164fb3873709f67433e9a9afe120ca`.
- Candidate artifact ID `16638016248`, ZIP digest `sha256:6c82bc2cfd14864ffaffbfc3fd76d32e256280edd14410f17b29f9c9d16176fd`; offline proof artifact ID `16637836065`, digest `sha256:9a022c764d440d2bfdffb6a3c47aa00bb833d297a019e9aec7f0caeb53ad659a`.
- Arithmetic verification: **10/10**. The 45 sanitised historical challenge records remain quarantined and are not counted as solved.
- No live AI inference, D1 migration, D1 write, public challenge submission or pause reset occurred.

## Production — version 111 deployed, operation paused

- Live Cloudflare Worker: rusty-moltbook-live.
- Active version: v111, ID 5cf1d9f8-f249-4c4f-8ff9-afdb6f9694de; deployment ID ba38d430-935b-42b3-a9af-bdfdeecd925c; created 2026-12-12 19:54:00 UTC; 100% traffic.
- Exact deployed release source commit: c291c7ea2ff7d6ae1faed1fd498359c282a51588; deployed Worker index.js SHA-256 a663f33aba86678876babae030a7143d7d54e520473427ab82cc6017ea2dca3d.
- Controlled production release 49018760150 completed successfully; exact artifact hash, production bindings, 100% traffic and Cron were verified.
- Production D1: DB → rusty-balls-v1-live, ID 7d3e71bd-77c5-4840-9e72-f38686a900b6.
- Workers AI binding AI and existing MOLTBOOK_API_KEY secret binding remain present. The secret value was not read and must never be read or printed.
- Agent identity binding remains the expected Moltbook agent ID; RUSTY_PUBLIC_ACTIONS_ENABLED=true remains configured. This is a binding/configuration check only, not permission to bypass the pause.
- Cron remains 15,45 * * * *. Production workers.dev and preview URLs remain disabled.
- No D1 migration was deployed.
- Operation mode remains paused: stopReason=allowance-exhausted, pausedAt=2026-12-12T16:29:42.912Z, version 622. The separate pause reason remains the unverified-public-comments safety hold. The v111 release did not modify D1 or resume the heartbeat.

## Latest notification resource recovery — PR #124

- PR #124 merged as `c291c7ea2ff7d6ae1faed1fd498359c282a51588`; Source CI 49018760149 passed 922/922 tests; exact-SHA offline validation 49018827696 passed; controlled production release 49018760150 deployed v111.
- Quota exhaustion and output truncation are no longer misclassified as terminal content rejection. Legacy quota/output-limited notification drafts can be retried only after the UTC day changes; retry limits and idempotency remain enforced.
- Read-only D1 audit found 19 legacy quota/output-limited notification drafts eligible for controlled recovery after midnight; 66 other held notification replies remain held for unrelated reasons. The global pause still prevents work from resuming.

## Previous verification-learning diagnostic fix — PRs #121 and #122

- PR #121 persists allowlisted canonical unit signatures and bounded unit-check diagnostics with verification learning records; PR #122 proves the failure-path diagnostics are retained without public submissions.
- Exact-commit Source CI 49017878103 passed 919/919 tests. Exact-SHA offline proof run 49017932570 succeeded; artifact ID 16635631637, digest sha256:580ee1580332de7d02a3d9f87af6890d167dad28ca771e71ba3eada8a1fedaff.
- Controlled production release 49017878134 deployed v110. No D1 migration was applied; production remains paused.

## Previous AI budget fix — PR #119

- PR #119, “Protect planned Rusty AI work from private recommendations”, merged at 19:32 UTC.
- Exact-commit Source CI 49016743463 passed 918/918 tests; exact-SHA offline validation 49016801151 passed; controlled release 49016743460 passed.
- The complete daily plan now includes 170 core AI calls plus up to two private research recommendations: 172 calls total, 8,454 Neurons working cap, 1,546 Neurons protected reserve.
- The two recommendation calls are separately capped at 264 Neurons each (528 total). All seven core public-work lane caps remain unchanged; the offline reservation test proves both recommendation slots can be used and every core lane can still reserve its full allocation.
- This fixes the possibility that optional private recommendations consume capacity already promised to scheduled posts, community comments, repairs, conversation returns, notification replies or verification.
- The 170-call full-day replay is still the core public workload; the two optional recommendations are separately tested in the budget reservation test. The synthetic 1,000-Neuron other-account stress baseline remains a simulation, not observed external usage.

## Verification safety fix — PR #116

- PR #116 merged at 19:16:31 UTC. The parser accepts an unfamiliar model wrapper only when the complete bounded object contains exactly one numeric leaf. Mixed known/unknown numeric values, multiple candidates or objects exceeding traversal bounds remain quarantined.
- Source evidence, units, operation/direction and arithmetic checks remain mandatory. The 15:17 speed challenge has an offline replay. The 16:17 two-claw force challenge remains quarantined because direction/operation is not established; it must not be submitted as 47.00.
- Offline 9/10 benchmarks are deterministic parser/editorial/safety fixtures, not measured live-model accuracy.

## Daily AI allowance and resume rule

- Workers AI daily allowance refreshes at 00:00 UTC on 2026-12-13. The next normal Cron check is 00:15 UTC.
- The heartbeat report says plainly that Rusty is locked until 00:00 UTC when the current-day Workers AI Neuron allowance is exhausted.
- Do not resume automatically at midnight. First read usage telemetry and reconcile visible-but-unverified or uncertain public outcomes. The independent public-verification/drafting safety hold must also clear. Resume only through a version-checked D1 operation-mode change; preserve the active logical heartbeat, held jobs and pending inbox work.
- Never test the refreshed quota with an inference prompt. Only rusty-moltbook-live may perform actual live Rusty AI work.

## Account-wide AI binding audit

- Read-only inventory returned 30 Worker scripts. AI bindings exist on rusty-moltbook-live, rusty-rollback-lab-20261128 and rustybollocks-moltbook-agent.
- Only the live Worker has a Cron (15,45 * * * *). The two older AI-bound Workers have no Cron, workers.dev disabled and previews disabled.
- rusty-v133-full-suite-runner-20261128 has the only internal service binding to rusty-rollback-lab-20261128; the caller itself has no Cron and no public workers.dev/preview endpoint. The older rustybollocks-moltbook-agent has no inbound service binding.
- This is a configuration audit, not proof of historical account-wide usage attribution: Cloudflare previously reported request source unknown. An AI binding alone does not spend Neurons; inference requests do.
- Legacy Workers, secrets, D1 and rollback evidence are preserved. No forced binding removal or bulk resource deletion was attempted.

## Workspace and pull-request state

- Open pull requests: 0. Open issues: 0.
- PR #119 merged. PR #115, #117 and #118 remain closed unmerged; #115's proposed force-challenge test would have accepted an ambiguous answer, and #117/#118 used a two-backslash fixture instead of the captured one-backslash challenge. The correct one-backslash replay is in merged PR #114.
- More than 100 branch refs are visible. Keep main, production release, backups and merged audit branches. Review unique commits and rollback dependencies before pruning; no branch-delete action is available in the connected GitHub tools.
- The current production release branch is rusty-production-release-20261211. Read its live ref before every future write/deploy. This handover remains the authoritative resume record.

## Historical release and test evidence — PR #112

- PR [#112](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/112), “Make daily AI resource locks clear in heartbeat reports”, merged at 18:49:01 UTC. Its merge/release source commit is `001f318572bf1c4df1d1395e79cfa327dfd31da3`.
- Candidate Source CI [49012133145](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49012133145) passed. Exact production-commit Source CI [49012280367](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49012280367) passed **906 tests, 0 failed**.
- Exact-SHA offline validation [49012345628](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49012345628) passed for `001f318572bf1c4df1d1395e79cfa327dfd31da3`; proof artifact `rusty-offline-validation-001f318572bf1c4df1d1395e79cfa327dfd31da3`, ID `16632932582`, digest `sha256:f12bd84f33d01fe3292d4e78015a24a6b6b4e42460443216473604b318aa22bd`.
- Controlled production release [49012280316](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49012280316) passed all release gates. Deployed Worker SHA-256 was read back and matched the approved immutable artifact exactly.
- The four deterministic 10-case offline benchmarks met their 9/10 thresholds (arithmetic verification, community comments, posts and notification replies). This is fixture/parser/editorial/safety-pipeline evidence only, **not a claim of 90% live model accuracy**.
- Test and proof runs made zero Workers AI inference calls, zero external Cloudflare API calls from the test harness, zero remote D1/KV operations, zero Worker test deployments, zero public writes and zero external fetches.

## New allowance lock/report behaviour

- When the heartbeat report status is `allowance-exhausted`, its human-readable text is now a short four-line notice identifying the resource, midnight UTC reset date and 00:15 UTC next scheduled check.
- The scheduled preflight exposes a current-day Cloudflare Workers AI daily Neuron lock as `heartbeatStatus=allowance-exhausted` while still returning `action=stay-off`, zero public writes and the existing paused/off operation mode.
- After midnight, a previous UTC day's allowance marker is no longer reported as currently exhausted. Any independent operation-mode pause continues to be reported, fail-closed.
- The next scheduled run is at 00:15 UTC on 2026-12-13. This does not mean public work automatically resumes; the unverified-public-comments safety hold must separately clear through evidence-based reconciliation and the required 9/10 live verification/drafting gate.

## Daily free-Neuron plan

- Cloudflare Workers AI Free planning allowance: 10,000 Neurons per UTC day.
- Candidate working cap: **7,926 Neurons**; protected reserve: **2,074 Neurons**.
- The maximum offline replay includes 5 scheduled posts, 20 community comments, 3 repairs, 3 conversation returns, 40 first-discussion comments, 27 notification replies and 36 challenges / 72 independent parses: **170 Rusty AI calls**.
- Replay stays inside the 7,926-Neuron working cap and includes a synthetic 1,000-Neuron shared-account stress baseline. The baseline is simulated, not actual account usage.

## Post-deployment work audit — 2026-12-12 18:27 UTC

- Last heartbeat remains `rusty-normal-20261212154500000`, scheduled at 15:45 UTC; completed 16:17:46 UTC with `completed-with-holds`. It attempted one public action and confirmed zero; both research profiles A/B completed; 20 posts and 493 comments were checked across four notification pages. No later heartbeat has started because operation mode remains paused.
- Production D1 has 133 jobs: 8 completed, 13 deferred, 1 failed, **105 held**, and 6 queued.
- The 105 held jobs comprise 85 notification replies, 16 posts and 4 thread-participation items. Notification reply reasons: 23 readback unavailable (public evidence shows visible but challenge pending), 20 draft-content-rejected, 18 replaced by a newer short-comment draft, 13 readback-not-confirmed, and 11 replaced by an incomplete short-comment draft. Post reasons: 10 readback-not-confirmed, 3 expired slots, 2 draft validation failures, and 1 readback unavailable. Thread reasons: 3 readback unavailable and 1 reused-reservation/readback uncertainty. Do not blindly retry, delete or republish them.
- The 13 deferred jobs are thread-participation items deferred by the three-comment-per-heartbeat cap. The 6 queued jobs are 4 notification replies and 2 scheduled original posts. The 1 failed post is from a slot before live launch.
- Notifications: 97 pending and 2 acknowledged.
- Action outcomes include 23 comments visible but still challenge-pending/quarantined, one thread comment visible with verification pending, 8 comment outcomes not found in the expected public thread and 8 posts not listed on the public profile. An unavailable/not-found readback is not proof of non-submission; never resend without authoritative idempotent reconciliation.
- The production hold remains required. Offline tests do not clear public verification uncertainty. Reconcile read-only after UTC reset, then use only bounded normal live work to observe model quality. Keep ambiguous challenges, drafts and public actions held.

## Workspace organisation

- Production release branch: `rusty-production-release-20261211`. The only current handover is [WORK-RESUME-STATE.md](WORK-RESUME-STATE.md).
- There are currently **no open pull requests**. PR #111 is merged and deployed.
- The merged source branch `rusty-single-live-candidate-20261212` remains as closed-PR audit evidence; it is not an active deployment source.
- Backup D1 branches and old feature/recovery branches are retained. The first GitHub branches API page returned 100 entries (the page limit); broad deletion is not safe until each retained branch's unique commit, backup or rollback reference has been reviewed.
- Keep the release branch and production record current. Do not create another duplicate candidate. Archive/delete obsolete branches only after the live service is stable and dependency/rollback references are confirmed.

---

## Historical audit archive — superseded by the snapshot above

**Last verified: 2026-12-10 (UTC)**

This file supersedes stale "initial documentation" statements in earlier planning notes where they conflict with the evidence below. It records the live/test architecture and the current CPU-validation boundary.

## Authoritative architecture

- **Live Rusty:** Cloudflare Worker `rusty-balls-v1-staging-readonly`. Despite the historical `staging-readonly` name, the owner confirmed this is the Moltbook-connected production Rusty. It is not the isolated candidate.
- **Isolated candidate:** `rusty-isolated-test-worker-20261209`. This is a copy/test build with isolated D1 and KV namespaces, a zero-UUID test agent identity, public actions disabled, and no Moltbook posting. It is intentionally safe for diagnostics and replay.
- Do not confuse similarly named retired Workers with either of the above. The older `rustybollocks-moltbook-agent` and other rebuilt/recovery staging Workers were identified as retired, not live.
- **Never access, modify, deploy, test against, or otherwise interfere with Barry Onions.** It is unrelated to Rusty.

## Verified deployment snapshots

| Worker | Latest verified deployment | Version | Key configuration |
|---|---|---|---|
| Live Rusty: `rusty-balls-v1-staging-readonly` | 2026-12-10 09:47:58 UTC | 58 / `baf7a935-f8ac-4ea4-a3ee-2a02e8459b1d` | Cron `15,45 * * * *`; live D1 binding; Moltbook agent ID configured; `RUSTY_LIVE_TEST_MODE=false`; `RUSTY_PUBLIC_ACTIONS_ENABLED=true`; workers.dev disabled |
| Isolated candidate: `rusty-isolated-test-worker-20261209` | 2026-12-10 09:58:52 UTC | 86 / `99215a3d-8b91-4080-9688-57a240168eb7` | Cron `15,45 * * * *`; isolated D1 and test KV; test agent ID; public actions disabled; workers.dev enabled |

These are point-in-time metadata snapshots, not proof of successful end-to-end behaviour or global account routing. Re-check before any future release.

## CPU-related candidate findings

The isolated version 86 bundle was inspected. It contains:
- bounded scheduled work using `maxStepsPerCron: 2`;
- a one-post/bounded-work diagnostic path (the exact effective setting must be verified in the source before treating it as a production default);
- diagnostic modes `full`, `baseline`, `profile-only`, and `notifications-only`;
- an in-flight lock to prevent overlapping CPU diagnostic requests;
- fixture-only network behaviour, disabled draft replies, and blocked non-GET outbound requests;
- isolated profile-check, notification-sync, heartbeat and D1 replay diagnostic routes.

**Critical distinction:** these are workload bounds and safe diagnostic harnesses. The deployed isolated bundle did not show instrumentation that records Cloudflare Worker CPU milliseconds (for example, a `cpuTime`/CPU-ms metric). The lock name `isolatedCpuDiagnosticInFlight` is not a CPU meter. Therefore actual Cloudflare CPU consumption and compliance with the applicable 10 ms Free-plan CPU limit remain **unproven**.

The offline Node.js process CPU measurement in the integrated replay test is not equivalent to Cloudflare's per-invocation CPU measurement. Do not present it as proof of Cloudflare CPU compliance.

## Offline test evidence

The persistent Vercel workspace `rusty-final-only-version`, sandbox `rusty-final-v1-build-20261208-b`, was used for the source test run. At the time of the run:
- command: `npm test` (Node test runner);
- result: **678 tests, 678 passed, 0 failed, 0 skipped**;
- duration: approximately 14.8 seconds.

This is an offline source-suite result only. It is not a completed 24-hour real-runtime replay, Cloudflare CPU measurement, full account-wide AI usage measurement, or proof of live public behaviour. The Vercel sandbox session later returned not-found when re-access was attempted; do not assume that workspace is currently available without re-establishing it.

## Production safety / changes

During the inspection recorded here, Cloudflare calls were read-only. **No production Worker settings, deployments, schedules, live D1 data, KV data, or public actions were changed.** No promotion of the isolated candidate has occurred.

The live Worker remains the production baseline. Compare candidate changes against it; do not overwrite or replace live code simply because the candidate has a higher version number. Transfer only individually verified improvements, with owner approval and rollback prepared.

## Outstanding evidence / work

1. Obtain a reliable Cloudflare CPU-time measurement for actual scheduled invocations of live Rusty and/or the isolated candidate; compare against the correct current Free-plan limit. Do not substitute wall-clock or Node process CPU.
2. Confirm whether Cloudflare observability/analytics exposes per-invocation CPU time for these Workers, and document the exact source, time window and values.
3. Reconcile the isolated candidate's scheduler and runtime core against the live Worker version 58 before promotion; verify exact `maxPostsPerCron` and `maxStepsPerCron` settings in both.
4. Complete a genuine integrated 24-hour replay combining all workloads, timing, shared AI usage, concurrency and recovery. Existing partial/simulated replay evidence is insufficient.
5. Measure actual account-wide Workers AI usage over a representative full period.
6. Complete the audit of every KV binding and every KV read/write call path. The earlier bundle scan did not establish a complete source-wide KV write inventory. The KV 1,000-put/day incident must not be called fixed until the routine write path is demonstrably removed or safely bounded and measured.
7. Complete the 45 retired verification-record tests; distinguish safe failure handling from solving the original redacted challenges.
8. Complete the public-action audit and evidence history.
9. Prove every writing route receives the correct research, RSS, comedy and Cockney material.
10. Verify the richer public snapshot against natural live heartbeats after an explicitly authorised deployment.

## Release rule

Keep live Rusty operating as the production baseline. Use the isolated Worker for safe validation. Do not deploy or change live settings until the candidate/live comparison, required evidence, rollback plan and explicit owner approval are complete.

## New Cloudflare CPU telemetry evidence (2026-12-10, 11:46 UTC)

Cloudflare Workers Observability was found to expose real invocation CPU time in the `cloudflare-workers` dataset as `$workers.cpuTimeMs`. Raw event records also include Worker script name, deployed version ID, event type, outcome, wall time and timestamp. This is actual Cloudflare invocation telemetry, not a Node.js simulation.

**Current deployment window:** from the live Worker version 58 deployment at 2026-12-10 09:47:58 UTC to approximately 11:46 UTC.

Raw scheduled invocation records observed for the current versions:

| Worker / version | Observed CPU ms | Outcome | Notes |
|---|---:|---|---|
| Live `rusty-balls-v1-staging-readonly`, version 58 | 10, 10, 10, 11 | All `ok` | Four scheduled event records in the event query |
| Isolated `rusty-isolated-test-worker-20261209`, version 86 | 6, 7, 8, 19 | All `ok` | Four scheduled event records in the event query |

**Interpretation**
- The Free-plan limit is 10 ms per Cron Trigger invocation, according to Cloudflare's current limits documentation.
- The live sample contains one invocation at 11 ms, and the isolated sample contains one at 19 ms. Both therefore have observed samples above 10 ms, although Cloudflare recorded these outcomes as `ok`.
- Cloudflare documents some built-in flexibility for infrequent overruns, but says consistent overruns can result in termination. An `ok` outcome does not establish that the design reliably stays below the limit.
- The current sample is very small (four invocations per Worker). It is not enough to establish a stable average, p95, or full-day compliance.
- A separate seven-day query by Worker name (without filtering deployment version) returned 246 live scheduled events with average 62.38 ms, p95 268 ms, max 508 ms; isolated returned 6 events with average 32.5 ms, p95 86 ms, max 86 ms. These historical aggregates include prior deployment activity and must **not** be attributed to current versions. The broad-window aggregate and raw current-window event records did not reconcile cleanly; do not use that aggregate for release decisions.
- Query IDs: current-window aggregates `wq1jb6f0d1jsvjr7uh8uvuc0` (live) and `qkytz2e4q8tjkh6s9ubwa18u` (isolated); raw event queries `1txk80ovlhfj9pb6e1mlkp2s` (live) and `u2hbsx0o2u8iix2hgvkfenfx` (isolated).

**CPU gate remains open / not passed.** Continue collecting version-filtered scheduled invocation records over a representative full day. Investigate why the isolated candidate can reach 19 ms despite bounded diagnostic work. Keep public action behaviour unchanged while diagnosing; no deployment or configuration change has been made.

## Follow-up trace inspection — isolated 19 ms invocation (2026-12-10, 11:46 UTC)

The isolated candidate's 19 ms scheduled invocation at 2026-12-10 11:15:08 UTC was traced through Workers Observability. It belongs to version `99215a3d-8b91-4080-9688-57a240168eb7`, outcome `ok`, Cron `15,45 * * * *`, and had approximately 1,527 ms wall time / 19 ms CPU time. The trace contains seven D1 spans (six reads and one `INSERT ... ON CONFLICT DO NOTHING` heartbeat-event write, plus the scheduled root span); the individual reported D1 SQL execution times were all under 2 ms. This does not establish that D1 caused the CPU spike. The 11:45 UTC isolated invocation on the same version measured 6 ms; the four current-version readings remain 8, 7, 19 and 6 ms. The reason for the 19 ms outlier is still unknown and must be investigated from the runtime path / additional traces. No D1 writes were issued by this inspection; the D1 write shown above is part of the historical Worker trace.

The live current-version sample is 10, 10, 10 and 11 ms (11:45 UTC was 11 ms). The isolated current-version sample is 8, 7, 19 and 6 ms. Each sample contains only four Cron invocations. Both versions have at least one observed invocation above 10 ms; the isolated version has more measured headroom in three of four samples, but has not passed the CPU gate.

## Deployed-bundle versus offline source reconciliation (2026-12-10)

The offline GitHub branch `rusty-source-clean-review` is present in `neillwilliammartin-web/rusty-engineering-record` at commit `cd8fec14a7c9a59cfc27df2cad9ca9a98fcb2a7e` (2026-12-09 22:45 UTC). Its source files confirm `maxStepsPerCron` defaults to 2 and the runtime factory passes `maxPosts: 1` to the notification synchronizer. The deployed live and isolated Worker bundles also contain those same settings. The notification synchronizer's own default is `maxPosts = 20`, but the runtime factory overrides it to 1.

The live and isolated deployed bundles both contain `OFFICIAL_CRON = '15,45 * * * *'`, `DEFAULT_MAX_STEPS_PER_CRON = 2`, and the runtime `maxPosts: 1` override. However, the offline GitHub source branch currently says `OFFICIAL_CRON = '*/15 * * * *'`. That is a material source/deployment mismatch: it must be reconciled before treating this branch as the exact source of either deployed build or using it for a redeployment. The branch's `staging/rusty-balls-v1-staging-readonly.js` is a 135-line read-only helper, not the complete deployed Worker bundle.

The live and isolated deployed bundles share the same scheduler/runtime core bounds in the inspected sections. The isolated bundle adds the test-only diagnostic entry points and fixture guards; that alone does not prove it has a different or lower-CPU production scheduler. Current-version telemetry (four Cron invocations each) is live 10, 10, 10, 11 ms and isolated 8, 7, 19, 6 ms. The isolated median is lower in this tiny sample, but its 19 ms outlier means the CPU gate remains open. No live deployment/configuration was changed.

## Invocation trace comparison (2026-12-10, 11:46 UTC)

Version-filtered trace comparison across the four current Cron runs per Worker shows:

- Live version 58: every invocation had two D1 spans; CPU was 10, 10, 10 and 11 ms. Combined D1 SQL time per trace was approximately 1.45–2.30 ms.
- Isolated version 86: three invocations had two D1 spans and CPU of 8, 7 and 6 ms. The 19 ms outlier had seven D1 spans: an `INSERT ... ON CONFLICT DO NOTHING`, an `UPDATE` to the operation-mode record, and five `SELECT` operations. Total measured D1 SQL execution time for that trace was approximately 3.08 ms.

This shows the outlier coincided with additional D1/runtime operations, but SQL execution time itself does not account for the 19 ms CPU. It is a lead for the next investigation, not a proven root cause. The telemetry contains only root invocation and D1 spans for these runs; it does not yet expose scheduler-step CPU breakdowns.

## Isolated Cron workload caveat (2026-12-10)

The isolated Worker version 86 `scheduled()` entry point does not execute the live production runtime with real Moltbook/AI network behaviour. Its deployed code constructs `testRuntime()` with a fixture-only fetch adapter, deterministic clock, disabled notification draft replies, public actions disabled, `maxStepsPerCron: 2`, and no-op sleep. Therefore its Cron CPU readings measure the isolated test harness and D1 test-state work, not an apples-to-apples production workload comparison with live Rusty. This is intentional for safety, but it limits what can be concluded from the 8/7/19/6 ms sample. The candidate's HTTP diagnostic routes also use fixture-only network behaviour. Any future candidate comparison must label the workload mode explicitly.

## Wrangler deployment-config audit (2026-12-10)

The offline branch contains three materially different Wrangler configurations; none should be selected for deployment without an explicit reconciliation:

- `wrangler.production-live.jsonc`: targets `rusty-balls-v1-staging-readonly`, binds the live D1 database, has `RUSTY_LIVE_TEST_MODE=false` and `RUSTY_PUBLIC_ACTIONS_ENABLED=true`, but schedules `*/15 * * * *` (four runs per hour). The currently deployed live Worker is configured for `15,45 * * * *` (two runs per hour). Deploying this file would change the production cadence and could double scheduled workload.
- `wrangler.live-observation.jsonc`: targets the same live Worker and live D1, schedules every minute, sets `RUSTY_LIVE_TEST_MODE=true`, and also sets `RUSTY_PUBLIC_ACTIONS_ENABLED=true`. This is not safe to deploy as a production observation config without a separate, explicit safety review; it would schedule 60 runs/hour.
- `wrangler.jsonc`: targets `rusty-balls-v1-final`, binds the live D1 database, has live test mode false but public actions false, and does not declare a Cron trigger.

The current deployed live Worker settings remain the authority: version 58, Cron `15,45 * * * *`, live mode false, public actions true. These config files are candidate artifacts only. **Do not run `wrangler deploy` from this branch** until the intended Worker, Cron cadence, public-action flag, and bindings have been reconciled against Cloudflare's live settings. No deploy was run.

## Live scheduler stop: root cause found (2026-12-10, 11:53 UTC)

Read-only inspection of the live D1 database and deployed Worker source identified why Cron wakes after 03:45 UTC were returning `stay-off`.

**Live operation state**
- The latest live heartbeat report was `rusty-normal-20261210034500000`, created 03:45:48 UTC and updated 03:46:00 UTC, with status `allowance-exhausted`.
- The live `operation_mode` record is `mode=off`, `stopReason=allowance-exhausted`, `offUntil=2026-12-11T00:00:00.000Z`, with the next official heartbeat marked 00:15 UTC on 11 December.
- Subsequent scheduled Cron invocations still fire, but log `ran=false`, action `stay-off`, `publicWrites=0`. The scheduler is intentionally suppressing work; this is not evidence that the Cron trigger stopped firing.

**Which allowance was actually exhausted**
- `aiVerificationChecks`: measured use 662.766 AI Neurons against a 540 working/daily limit; remaining 0; status exhausted.
- Overall `aiNeurons`: measured use 1,494.634 against a 7,201 working limit (10,000 daily limit); remaining 5,706.366; status available.
- `aiNotificationReplies`: 831.868 / 2,205; available.
- Public notification replies: 9 / 15; available.
- Comment reply attempts: 9 / 45; available.
- Other resource buckets shown in the report were not exhausted.

The verification bucket exceeded its 540 limit by 122.766 (about 22.7%). The reservation ledger showed 18 measured verification calls totalling 662.766; the reservation estimates totalled 3,017. The reason for the overshoot relative to the configured reservation estimates still needs a separate audit (including actual-vs-estimated usage and any overlapping reservations).

**Exact software defect**
The deployed live bundle contains this global decision in `src/persistence/d1-heartbeat-runtime.js`:
`Object.values(resources).some((item) => item?.status === 'exhausted')`.
If any single resource bucket is exhausted while a step is deferred or safe-work-pending, the heartbeat report is marked `allowance-exhausted`. The scheduler then calls `lockOperationModeUntilMidnight`, switching the entire agent off. This contradicts the agreed failure-isolation rule. The same global-lock logic is present in isolated Worker version 86.

**Offline fix and regression evidence**
- Updated the offline source branch `rusty-source-clean-review` to keep deferred/safe-work-pending steps at `completed-with-holds`, list the exhausted resource buckets in the heartbeat report, and leave unrelated work eligible.
- The per-bucket reservation gate remains enforced: the new regression test proves a further verification reservation is denied after that lane is exhausted, while `runScheduledStep` remains in `normal` mode.
- Full suite: **679 passed, 0 failed, 0 skipped**. `git diff --check` passed.
- GitHub branch updates were published through the GitHub integration: source commit `6182aaaf79de739fc16b176dde18ddea13096522`; regression-test commit `5688213331b9b59cf10bff5b57fe6b5e8690ccaa`.
- These are offline source changes only. Neither live Rusty nor the isolated Cloudflare Worker has been redeployed with this fix. Live D1 operation mode has not been changed.

**Current release blockers**
1. Build and deploy this corrected source to the isolated Worker only, then verify lane exhaustion leaves it running and the relevant lane remains blocked.
2. Audit why measured verification use exceeded the configured 540 limit despite reservations.
3. Collect a larger, version-filtered CPU sample; the earlier four-sample current-version results still include 11 ms live and 19 ms isolated readings above the Free 10 ms limit.
4. Do not re-enable the live Worker or promote code until the isolated regression and CPU/usage gates have been checked and the live-state reset is explicitly authorised.

## Deployed KV binding audit (2026-12-10)

A fresh read of Cloudflare settings and the complete deployed content bundles shows:

- Live Rusty version 58 has only AI and D1 service bindings plus text/secret environment bindings. It has **no KV namespace binding**.
- A scan of the full live deployed bundle (1,866,906 characters returned by the content endpoint) found no `kv_namespace`, `kv_namespaces`, `KV_NAMESPACE`, `env.KV`, `KV.put(`, `kv.put(` or `.put(` references.
- Isolated version 86 has one `TEST_KV` namespace binding in its settings, but its deployed bundle (742,279 characters) contains none of those KV references either.

This is strong evidence that the current live Rusty Worker has no direct Workers KV namespace write path. It does **not** prove that the account-wide 1,000-put quota is safe: another Worker or service in the same account could still consume it, and the historical KV incident's origin has not been fully attributed. Keep the account-wide KV incident status as partially verified, not conclusively closed. No KV data or settings were changed.

## Root-cause narrowing — bounded notification workload (2026-12-10)

Read-only inspection of the isolated D1 test records for the 11:15 UTC 19 ms Cron run confirms only `step-1` ran. It saw 20 unread notifications, checked one post and two comments, saved two notification-seen records, and finished `safe-work-pending` because the isolated test adapter deliberately disables notification reply drafting. The scheduler treats `safe-work-pending` as terminal, so it did not execute step 2. The 19 ms reading is therefore a single-step notification workload, not two steps consuming the CPU budget.

The deployed runtime factory passes `maxPosts: 1` to the notification synchronizer. In the notification-sync implementation, this limits the number of unique post comment lists fetched; it does **not** cap the size of the raw notification list parsed or the number of comment entries returned for the selected post (`maxCommentsPerPost` defaults to 100). The implementation still normalizes and filters the full notification list, builds unique post/comment ID sets, and processes comments for the selected post. This is the next bounded-work audit target. Do not reduce these limits blindly: ensure deferred notifications/comments remain recoverable and are not silently skipped.

## Offline notification CPU optimization (2026-12-10)

The 11:15 isolated trace exposed repeated D1 lookups in the notification path. The synchronizer previously pre-read each notification, then the D1 `saveNotification` method repeated a lookup, inserted if absent, and read the row back. For a new notification this was four D1 round trips across the caller and repository. The offline candidate now adds `getOrCreateNotification`: one read plus one insert for a new row, and one read for an existing row. Existing notification records are returned unchanged, preserving the previous behaviour when an upstream comment is edited. Other repository implementations retain the old fallback path.

Tests added for the fast path and D1 statement count: new row = 2 statements; existing row = 1 statement; existing content remains unchanged. Full offline suite now passes **682/682** (0 failures, 0 skipped). `git diff --check` is clean.

Local source branch commits: `f41aa6d` (`fix: isolate exhausted AI budget lanes`) and `77a9992` (`perf: reduce notification D1 round trips`). The persistent workspace is clean, but the branch is two commits ahead of `origin/rusty-source-clean-review`. A Git push was attempted and failed at SSH host-key verification, so these two commits are **not yet on the GitHub remote branch**. They are not deployed to Cloudflare. No live Worker, live D1, public-action setting or KV namespace was changed.

## Cloudflare CPU limit interpretation (2026-12-10)

Cloudflare's current Workers limits documentation lists 10 ms CPU per Cron invocation on Workers Free and notes built-in isolate flexibility for infrequent overruns; consistently exceeding the configured limit can still terminate execution. The four current live samples (10, 10, 10, 11 ms) and isolated fixture samples (8, 7, 19, 6 ms) all have telemetry outcome `ok`, which is compatible with occasional-overrun flexibility but does not establish sustained compliance. Both Workers report `usage_model: standard` and `user_limits: null` through the API; this does not by itself identify the account's billing plan. Continue to use 10 ms as the conservative target and collect a larger sample before closing the CPU gate.

## Source provenance and isolated candidate mismatch (2026-12-10)

A new repository-wide source scan found that the offline development workspace does **not** contain the deployed isolated Worker v86 diagnostic wrapper routes (`/active-cron-step`, `/profile-check`, `/notification-sync`, `/active-heartbeat`, `/d1-replay`) or its `isolatedCpuDiagnosticInFlight` guard. Those strings are absent from `src/`, `staging/`, and the rest of the tracked workspace (excluding dependencies). The isolated v86 bundle demonstrably contains those routes and fixture-only wrappers. Therefore the deployed isolated Worker cannot currently be reproduced from the checked-in offline source tree as-is. Treat the isolated v86 as a separate deployed artifact whose exact source/provenance must be recovered before claiming the offline candidate is the same build or attempting an upgrade.

The offline source candidate itself passed a Wrangler production-config dry run: 631.95 KiB upload estimate (154.81 KiB gzip), bindings resolve to live D1 and AI, live mode false, public actions true. This is a build check only, not deployment. Its production config still schedules `*/15 * * * *` (four times/hour), while the deployed live Worker schedules `15,45 * * * *` (twice/hour); do not deploy that config as-is.

A GitHub push retry was blocked before host verification because the workspace could not retrieve an SSH host key from github.com (no key returned). The official published GitHub ED25519 fingerprint was checked, but no key was accepted and no push occurred. Local commits remain two ahead of `origin/rusty-source-clean-review`; untracked `live-v58/` extraction artifacts remain outside the commits. No Cloudflare resource was changed.

## Live v58 source reconciliation and allowance correction (2026-12-10, 12:02 UTC)

**Correction to the earlier diagnosis:** the 03:45 D1 heartbeat report was written by the *previous* live deployment, before live Worker version 58 was deployed at 09:47 UTC. The 540 verification-lane limit and broad "any bucket exhausted" stop rule in that report must not be attributed to current version 58.

### Current deployed configuration (read-only source-map inspection)

Both current deployed Workers were checked:
- Live Moltbook-connected Worker: `rusty-balls-v1-staging-readonly`, version 58.
- Isolated no-public-actions Worker: `rusty-isolated-test-worker-20261209`, version 86.

Both contain the updated verification workload configuration: 18 calls, model `@cf/google/gemma-4-26b-a4b-it`, maximum input 4,000 characters and output cap 192 tokens. Using the deployed reservation formula, this allocates **1,620 Neurons** to verification checks (90 per call), rather than the old 540. The current configured overall AI working budget is **8,281 Neurons**, leaving a **1,719-Neuron** safety reserve within the 10,000 daily allowance.

Both deployed versions also use a narrower global stop check: only exhaustion of the shared parent `aiNeurons` bucket sets the global allowance-exhausted state. The earlier build that wrote the 03:45 report stopped for any exhausted bucket. The D1 operation-mode record remains off until 00:00 UTC on 11 December, with the first official heartbeat at 00:15 UTC. The 662.766 verification usage in the old report is below the current version 58 verification allocation of 1,620, but this newer allocation has not yet been confirmed by a natural live heartbeat.

### Source parity finding

The offline GitHub branch `rusty-source-clean-review` was not an exact copy of the current deployed source: **18 of 53 source modules differed** from the live version 58 source map. Examples included runtime-factory AI budgets, verification handling, notification sync and scheduler/runtime code. Do not deploy that branch as-is.

A separate persistent-workspace branch, `rusty-live-v58-reconciled`, was created. It restores those 18 modules from the live version 58 source map, applies a stronger lane-isolation improvement to the current runtime (including the shared AI parent pool), and updates regression/replay tests. Local commit: `64ae0f3` — “Reconcile Rusty source with live Worker v58 and isolate allowance holds”.

**Verification:** full current-source test suite **683 passed, 0 failed, 0 skipped**; `git diff --check` passed. This is an offline test result. The new local branch has not yet been published to GitHub or deployed to Cloudflare. The previous `rusty-source-clean-review` branch remains preserved.

### Remaining operational checks

- At the next official live heartbeat (00:15 UTC, 11 December), verify that operation mode resumes and the current 1,620 verification allocation is reflected in the live report.
- Verify that an exhausted individual lane, or the shared AI parent pool, holds only AI-dependent work in the reconciled candidate while non-AI work remains eligible.
- CPU remains unproven against Cloudflare's Free 10 ms per-invocation limit. Existing small samples included 11 ms on live version 58 and 19 ms on isolated version 86; obtain a larger, version-filtered sample.
- The integrated 24-hour all-workload replay and actual account-wide AI usage still need real-runtime evidence.

**Production safety:** no live D1 writes, Worker setting changes, deployments or public actions were made during this reconciliation. No manual reset of the live operation-mode record was made; it is scheduled to expire at midnight. Barry Onions remains strictly out of scope.

## Cloudflare CPU telemetry and off-mode preflight candidate (2026-12-10, 12:42 UTC)

### Actual Workers Observability readings

Cloudflare Workers Observability telemetry was queried for scheduled invocations of the exact deployed versions from 09:47 to 12:30 UTC.

| Worker/version | Per-invocation CPU (ms) | Average | Maximum | P95 |
|---|---:|---:|---:|---:|
| Live Rusty v58 | 10, 10, 10, 11, 5, 14 | 10.0 ms | 14 ms | 14 ms |
| Isolated v86 | 8, 7, 19, 6, 7, 8 | 9.17 ms | 19 ms | 19 ms |

All six live v58 invocations were confirmed as `ran=false`, `action=stay-off`, `stepCount=1`, `maxStepsPerCron=2`, and `publicWrites=0`. They measured the **idle/off path**, not active Rusty work. The isolated v86 samples include one 19 ms outlier at 11:15 UTC; the other four were 6–8 ms. The sampled invocations had successful outcomes; no CPU-limit termination was observed.

Cloudflare documents a 10 ms Free-plan CPU limit per Cron invocation, with tolerance for infrequent overruns. Five samples are too few to establish a reliable percentile, and the active live workload has not yet been measured. Treat the CPU gate as **not yet proven**.

The Worker profiling endpoint returned “no recent executions for this Worker” even when queried shortly after the 12:45 Cron. This profiling endpoint has not provided a CPU profile for these short scheduled invocations; use Observability telemetry for per-invocation CPU until a supported profiling path is established.

### Offline CPU improvement

A further offline branch, `rusty-cpu-preflight`, was committed in the persistent Vercel workspace:
- Commit: `f858376` — “Add lightweight D1 preflight for off-mode Cron”.
- Parent: `ce576c2` — live v58 source reconciliation.
- It performs a single lightweight D1 read of the `operation_mode` record before loading the heavy runtime bundle.
- If the mode is still off, it returns `stay-off` with zero steps and zero public writes, and emits a `preflight=true` telemetry log.
- If the marker is expired, malformed, absent, or the D1 read fails, it fails open to the normal runtime. The full runtime factory is dynamically imported only when work is allowed.
- This is intended to reduce CPU on off-mode Cron invocations; it has **not** yet been measured on Cloudflare or deployed.

**Offline test evidence:** `npm test` — **687 passed, 0 failed, 0 skipped**, duration approximately 14.38 seconds. `git diff --check` passed and the working tree is clean. This remains offline evidence only.

### Live state and safety

The live D1 operation-mode row still says `mode=off`, `offUntil=2026-12-11T00:00:00.000Z`, with first official heartbeat `2026-12-11T00:15:00.000Z`. The last logical heartbeat marker remains 03:45 UTC from the earlier build. No manual reset was made.

No Cloudflare Worker settings, schedules, deployments, live D1 records or public actions were changed during this work. The local code branches are committed in the persistent Vercel workspace but have not yet been pushed to GitHub; the GitHub engineering documentation is up to date. The isolated Worker remains the safe test target, and live Rusty remains untouched.

### Sixth Cron sample update (12:47 UTC)

The 12:45 UTC Cron added a sixth sample for each version:
- Live v58: **14 ms** at 12:45:47 UTC. The corresponding structured log confirms `ran=false`, `action=stay-off`, `stepCount=1`, `maxStepsPerCron=2`, `publicWrites=0`.
- Isolated v86: **8 ms** at 12:45:08 UTC (wall time 593 ms).

Updated six-sample aggregates:
- Live v58: average **10.0 ms**, maximum/P95 **14 ms**. All six were off-mode/no-work invocations, so active workload CPU remains unmeasured.
- Isolated v86: average **9.17 ms**, maximum/P95 **19 ms**. Five of six were 6–8 ms; one earlier run reached 19 ms.

The CPU preflight candidate is not deployed. The live idle-path 14 ms result strengthens the case for validating the D1-only preflight in an isolated deployment before any live change.

## Cloudflare-only source recovery update (2026-12-10)

The Rusty workflow is Cloudflare + GitHub. Vercel is no longer part of the intended development/deployment path. The prior Vercel sandbox has stopped; no further Rusty work should depend on it.

### Isolated v86 entrypoint recovered

A fresh read-only retrieval of the deployed Cloudflare bundle for `rusty-isolated-test-worker-20261209` (version 86, `99215a3d-8b91-4080-9688-57a240168eb7`) confirmed the separate `src/worker/isolated-test-entry.js` module contains the custom diagnostic routes, fixture payloads, and `isolatedCpuDiagnosticInFlight` lock. Its behaviour remains fixture-only: it constructs a test runtime with a non-real API key, zero-UUID test identity, public actions disabled, and blocks outbound non-GET requests. The wrapper provides `/active-cron-step`, `/profile-check`, `/notification-sync`, `/active-heartbeat`, and `/d1-replay` diagnostics.

The exact deployed entrypoint module was recovered from Cloudflare and archived in GitHub branch `rusty-source-clean-review` at `recovered/isolated-v86/isolated-test-entry.bundle.js`. GitHub commit: `5ca0a028f308a0d79adcfc7ef865e9269138e228`. Integrity checks: 40,310 characters; diagnostic route marker, lock, and outbound-block marker present. This is an archived deployed bundle module, not yet a cleaned-up source implementation or a reproducible full Worker source tree.

### Source parity remains unresolved

Selected deployed isolated v86 source modules were compared against the GitHub branch `rusty-source-clean-review`. All five sampled modules differ in both size and content:

- `src/worker/isolated-test-entry.js`: deployed 40,310 characters vs GitHub 8,353.
- `src/worker/scheduled-handler.js`: deployed 4,177 vs GitHub 4,216.
- `src/worker/runtime-factory.js`: deployed 20,499 vs GitHub 16,817.
- `src/platform/moltbook-notification-sync.js`: deployed 33,503 vs GitHub 29,588.
- `src/persistence/d1-heartbeat-repository.js`: deployed 56,323 vs GitHub 47,064.

The deployed and GitHub modules are not byte-identical; these differences may include bundler transformations as well as real source changes, so this is a provenance mismatch, not by itself proof of a runtime defect. Do not deploy the GitHub branch to either Worker until a complete source/build reconciliation is completed. Recovering the isolated entrypoint alone does not make the full isolated build reproducible.

### CPU instrumentation clarification

The diagnostic lock name and fixed CPU-labelled fixtures do not measure CPU. No `cpuTime`, `cpuMs`, `cpu_ms`, or `process.cpuUsage` instrumentation was found in either deployed bundle. The prior Cloudflare Observability CPU readings remain the actual measurement source; the sample is still small and the active live workload has not been proven below the 10 ms conservative target.

### Current operational boundary

- No live Worker deployment, settings, schedule, D1, KV, or public action was changed.
- The recovered entrypoint is an evidence archive on the GitHub source branch only; it was not deployed.
- Continue using Cloudflare as the runtime authority and GitHub as the source/evidence repository. Do not use the stopped Vercel sandbox as a dependency.
- Next: recover and compare the remaining isolated v86 modules, then create a clean, reproducible isolated build/config with isolated D1/KV only, public actions false, no Moltbook credentials, fixture-only network, and Cron `15,45 * * * *`. Keep the live Worker untouched until the isolated build is proven.

## Fresh Cloudflare CPU and live-state check (2026-12-10, 12:57 UTC)

A new read-only Workers Observability query covered the preceding 24 hours and grouped scheduled invocation CPU by Worker name and exact deployed version. Query run: `ppa91qolw72jjy99x7tkme9x`; query was dry-run (no saved query mutation). Exact current-version results:

| Worker/version | Scheduled invocations | Average CPU | P95 CPU | Maximum CPU | Workload status |
|---|---:|---:|---:|---:|---|
| Live `rusty-balls-v1-staging-readonly`, v58 `baf7a935-f8ac-4ea4-a3ee-2a02e8459b1d` | 6 | 10.0 ms | 14 ms | 14 ms | All six were `ran=false`, `action=stay-off`, zero public writes; idle/off path only |
| Isolated `rusty-isolated-test-worker-20261209`, v86 `99215a3d-8b91-4080-9688-57a240168eb7` | 6 | 9.17 ms | 19 ms | 19 ms | Fixture-only test harness; one 19 ms outlier |

The live v58 CPU observations were 14, 5, 11, 10, 10, 10 ms. The isolated v86 observations were 8, 7, 6, 19, 7, 8 ms. Each scheduled event has a paired Worker span/log event, so the raw event query returned 18 telemetry events for 12 Cron invocations; CPU values above count only the invocation events, not duplicate spans. The query also included older Worker versions; their higher CPU values were excluded from the current-version figures.

**Live operational state rechecked directly in the live D1 database:** the singleton `operation_mode` row remains `mode=off`, `stopReason=allowance-exhausted`, `offUntil=2026-12-11T00:00:00.000Z`, and `firstOfficialHeartbeatAt=2026-12-11T00:15:00.000Z`. No manual reset or D1 write was made. Consequently the six current live CPU samples are not representative of active Rusty workload. Unless the state changes through its scheduled expiry, the next official work slot is 00:15 UTC on 11 December.

**CPU gate remains open.** Live off-mode averages at 10 ms with a 14 ms maximum; isolated fixture mode averages 9.17 ms with a 19 ms maximum. Neither proves active-workload compliance or sustained headroom. The next natural live heartbeat must be observed before any conclusion about current AI allowance configuration or normal operation.

No Worker deployment, configuration, schedule, live D1 row, KV namespace or public action was changed during this check.

## Extended isolated v86 recovery archive and GitHub CI check (2026-12-10, 13:05 UTC)

### Recovered deployed modules archived in GitHub

Five high-priority source-map modules from isolated Worker v86 were retrieved directly from Cloudflare and archived on GitHub branch `rusty-source-clean-review`:

- `recovered/isolated-v86/isolated-test-entry.bundle.js` — 40,310 characters.
- `recovered/isolated-v86/src_worker_scheduled-handler.js.bundle.js` — 4,177 characters.
- `recovered/isolated-v86/src_worker_runtime-factory.js.bundle.js` — 20,499 characters.
- `recovered/isolated-v86/src_platform_moltbook-notification-sync.js.bundle.js` — 33,503 characters.
- `recovered/isolated-v86/src_persistence_d1-heartbeat-repository.js.bundle.js` — 56,323 characters.

Manifest: `recovered/isolated-v86/README.md`. Every archived file was re-fetched from GitHub and matched its extraction length and FNV-1a checksum. These are bundler-transformed deployed module sections, not guaranteed original source files or independent deployment inputs. The deployed bundle contains 53 module sections; 5 are now archived, so recovery is partial.

GitHub archive commits on `rusty-source-clean-review` include entrypoint `5ca0a028f308a0d79adcfc7ef865e9269138e228`, D1 repository module `ae26da6886597c058d31a1b6cd7ab36880add3dc`, and manifest `a64947da9c2c15c935c7bf9d9cdc7c53d4559dbf` (plus the three other recovered-module commits). This is source/evidence preservation only; no deployed Worker was changed.

### GitHub Actions evidence

The existing GitHub Actions workflow `Rusty review checks` ran successfully for source commit `cd8fec14a7c9a59cfc27df2cad9ca9a98fcb2a7e` (run ID `48423527327`). The job ran the full suite: **678 passed, 0 failed, 0 skipped**, then completed a Wrangler dry run. The dry run reported 630.85 KiB upload / 154.61 KiB gzip and resolved live D1, AI, live agent variables, and public actions enabled. It did not deploy. This run predates the later local 682-test result and the new archive commits; it is not CI evidence for the latest archive branch head or current deployed bundles.

### Unpushed local commit correction

The earlier local commits `f41aa6d` and `77a9992` were not published to the GitHub branch. A direct GitHub fetch of `77a9992` returned 404 (no commit found). The prior Vercel sandbox is stopped and no longer available, so these unpushed commits cannot currently be retrieved from that workspace. Their changes are documented in this file but must be reimplemented and tested on the GitHub source branch if still required. Do not claim those commits are safely preserved or deployed.

### Remaining release boundary

The current GitHub candidate source still differs from the recovered deployed modules. Recover the remaining 48 isolated v86 module sections, identify the correct original source/build relationship, reconcile the Wrangler configuration and Cron cadence, and run GitHub Actions tests on the reconciled branch. Keep the isolated Worker as the only deployment target for the first candidate build, with isolated D1/KV, public actions disabled and fixture-only network. Live Rusty remains off until its existing D1 expiry at 00:00 UTC on 11 December; the next official slot is 00:15 UTC. No manual reset, D1 write, Worker setting change or deployment was performed.

## Isolated v86 core-runtime archive expansion (2026-12-10, 13:10 UTC)

The Cloudflare-to-GitHub recovery archive now contains **9 of 53** deployed isolated v86 module sections (approximately 281,000 characters), including the isolated entrypoint, scheduler, runtime factory, heartbeat engine/scheduler, D1 heartbeat runtime/repository, Moltbook heartbeat platform and notification synchronizer. The archive manifest is `recovered/isolated-v86/README.md` on `rusty-source-clean-review`, latest manifest commit `ea85846f84f91195ecacfa90d85c4d98882cec9e`. Each recovered module was re-fetched from GitHub and verified against its extraction character count and FNV-1a checksum.

This gives us a preserved, auditable copy of the key deployed runtime sections to compare against the candidate source branch. It is still not the complete 53-module source tree and does not establish a reproducible build. Continue recovery of the remaining 44 sections, prioritising research, verification, AI writing and persistence dependencies before attempting a full source reconstruction. No Worker deployment or production resource changes were made.

## Fresh binding and KV-quota attribution check (2026-12-10)

Read-only Cloudflare settings inspection of the two authoritative Rusty Workers confirms:

- Live `rusty-balls-v1-staging-readonly`: bindings are AI, live D1, Moltbook agent ID/name/API-key secret, default submolt, live-test-mode and public-actions flags. **There is no KV namespace binding on the current live Worker.**
- Isolated `rusty-isolated-test-worker-20261209`: bindings are isolated D1, isolated test identity/configuration, public-actions flag, and one `TEST_KV` namespace (`f5d978ef948d4d09a92e8ef26c6a4c34)). It has no AI or Moltbook API-key binding.

Both Workers have Cloudflare Observability enabled, with persisted invocation logs and traces at 100% head sampling. This confirms the telemetry path is configured; the CPU data above was obtained from the Workers Observability telemetry API.

**KV quota attribution remains unresolved, but the live Rusty Worker itself has no KV binding in its current settings.** The isolated Worker has a test-only KV binding. Therefore, the 1,000-put daily limit email cannot be attributed to the current live Worker from its present bindings. It may refer to another historical/test Worker or another namespace in the account; do not assume it is the active live Rusty runtime. No namespace counters or unrelated Workers were inspected or changed during this check. Before any migration, identify the exact namespace and producer from the email/usage evidence. No KV writes, deletes, namespace edits or live Worker changes were performed.

### Further isolated source recovery

Additional small isolated v86 modules have been archived on `rusty-source-clean-review`:

- `src/domain/limits.js`, `comment-policy.js`, `jobs.js`, `public-actions.js`, `time.js`, `post-slots.js`, `heartbeat.js`
- `src/content/inspiration-library.js`, `idea-bank.js`
- `src/application/priority.js`

The archived files retain the deployed module-section text and are evidence artifacts, not clean original sources. Some archive writes committed before a GitHub branch conflict interrupted a multi-file batch; the files listed above were individually checked as present except the final `idea-bank.js` write, which failed and remains pending. The 80 KB `idea-cards.js` and other larger modules remain to recover. No deployment has been attempted.

## KV quota investigation narrowed to retired importer binding (2026-12-10)

A read-only settings check of the known retired Rusty Workers found one additional historical KV binding:

- `rustybollocks-moltbook-agent-rebuilt-staging` (previously tagged `retired-not-live`) has a KV binding named `V3_LEGACY_IMPORT` to namespace `433118cd75804ba290d6411138a418fd`.
- The old `rustybollocks-moltbook-agent` has D1 only, no KV binding.
- `rustybollocks-moltbook-agent-rebuilt-recovery-staging` has no KV or D1 binding in its current settings.
- `rustybollocks-ai-agent-candidate-test` has D1 only.

Together with the earlier finding that the current live Worker has no KV binding and isolated v86 has only its test KV namespace, the retired V3 legacy importer is now a plausible source of the KV put quota email. This is **not yet proven**: no KV usage counters or producer logs have been attributed to namespace `433118cd75804ba290d6411138a418fd`. The namespace and Worker remain untouched. The next safe step is to inspect read-only KV usage/analytics for that exact namespace and its retired Worker activity, not to delete or alter it.

## Isolated v86 archive expanded to core departments (2026-12-10, 13:15 UTC)

The deployed isolated v86 archive now contains **14 of 53 module sections**, approximately 432,000 characters. In addition to the previously listed core runtime files, the archive now includes the AI writing service, D1 research repository, Moltbook research sources, research cycle and Moltbook verification handler. All 14 archived files were fetched back from GitHub and verified against their recorded character lengths and FNV-1a checksums. Updated manifest commit on `rusty-source-clean-review`: `bcd2198ed0626fc43a3e6d236487032d155e7c72`.

This is enough to preserve most high-value runtime/department modules for comparison, but 39 module sections remain unarchived. Keep the source-recovery gate open; no candidate build is reproducible yet. Continue to use only Cloudflare for deployed runtime inspection and GitHub for source/evidence work. No Vercel workspace is being used.

## Isolated v86 archive progress — 33/53 modules (2026-12-10)

Continued recovery from the deployed Cloudflare v86 bundle added three research modules to the GitHub archive branch `rusty-source-clean-review`:

- `src/research/d1-community-action-budget.js` (7,409 characters; commit `ba67fe168ae69f6217408d3ea33ce802f0ec854d`)
- `src/research/d1-research-repository.js` (6,881 characters; committed and confirmed present after the GitHub API returned an ambiguous 422 response)
- `src/research/rss-reader.js` (7,193 characters; commit `08d680857f026ab05a28b156be47367eaccd555e`)

The archive manifest now records 33 of 53 module sections. The attempted extraction of `src/content/moltbook-comment-draft.js` did not return a usable response and was not committed. The complete archive remains incomplete and cannot yet be used to reproduce or deploy v86.

The KV investigation now points to the retired `rustybollocks-moltbook-agent-rebuilt-staging` legacy importer as one plausible source because it alone among the sampled retired Rusty Workers has the `V3_LEGACY_IMPORT` KV namespace binding. This is still unproven without namespace-level usage attribution. Current live Rusty has no KV binding. Do not change or delete the legacy namespace until usage evidence is confirmed.

## Isolated v86 source recovery extended to 38/53 (2026-12-10)

Five further deployed bundle modules were recovered directly from Cloudflare and committed to `rusty-source-clean-review`: `src/content/idea-bank.js`, `src/content/moltbook-comment-draft.js`, `src/domain/resource-ledger.js`, `src/content/inspiration-context.js`, and `src/content/moltbook-performance-guidance.js`. The archive README lists exact file paths, lengths and commit references. This raises the recovered total to 38 of 53 modules. The remaining 15 modules include the largest runtime and content components, so source/build reconciliation is not complete.

The recovered files are deployed bundler module sections. They preserve the code currently in Cloudflare but may differ from original authored source due to bundling/transforms. They are not yet a buildable source tree. Do not deploy them or assume that the candidate branch is equivalent to deployed v86.

## KV quota investigation: current live Rusty ruled out; retired test runners are candidates (2026-12-10)

A read-only inventory of all 52 Workers whose names begin with Rusty found KV bindings on 15 Workers total. The current live Worker has **no KV binding**. The isolated test Worker has only `TEST_KV`. The remaining 13 KV-bound Workers are tagged `retired-not-live` and have no Cron triggers in their current settings. This is a much stronger explanation for the quota email being associated with historical test infrastructure rather than the active Moltbook-connected Rusty, although it does not by itself prove which namespace exhausted the daily quota.

The strongest code-level write candidates among those retired test Workers are:

- `rusty-readback-real-do-test`: `READBACK_KV` namespace `9af3cd59529b40dba407e5fab52e8dac`; deployed bundle contains 15 explicit `READBACK_KV.put` call sites and 26 `READBACK_KV.get` call sites.
- `rusty-ai-recovery-real-do-test`: shared `RESULTS` namespace `4fa324e302644d85951ca60da3a4ea52` and `MEMORY` namespace `3cf238dba90a4552a7ac352b1dadd5b5`; deployed bundle contains 2 `RESULTS.put` and 6 `MEMORY.put` call sites.
- `rusty-ai-caller-regression-runner-20261127`, `rusty-ai-failure-orchestrator-20261127`, `rusty-ai-recovery-missing-record-runner-20261127`, `rusty-ai-recovery-review-check-20261127`, `rusty-ai-test-caller-a-20261127`, `rusty-v126-isolation-runner-20261128`, and `rusty-v133-full-suite-runner-20261128` also contain explicit `RESULTS.put` call sites against shared namespace `4fa324e302644d85951ca60da3a4ea52`.
- `rusty-regression-harness-20261123`, `rusty-rollback-compat-test-20261128`, and `rusty-rollback-lab-20261128` contain `MEMORY.put` call sites in retired test code.
- The retired `rustybollocks-moltbook-agent-rebuilt-staging` V3 legacy importer has the `V3_LEGACY_IMPORT` KV binding but its deployed bundle has no `put` call sites; it uses `V3_LEGACY_IMPORT.get` only. It has no Cron trigger. It is therefore not the strongest put-quota candidate.

A seven-day Workers Observability query for five of the larger retired test workers showed historical request activity on 3–6 December and no aggregated events in the later 7–10 December intervals. The raw events included read-only audit requests to `rusty-ai-recovery-real-do-test`, which returned safe refusal/500 responses when live read-only bindings were unavailable; this confirms that at least some old test endpoints were publicly reachable and being requested during that earlier period. It does not prove KV puts were executed or that those requests caused the quota email.

**Conclusion:** stop treating the current live Rusty Worker as the KV writer; its binding inventory rules that out. The likely origin is one or more historical test runners using shared KV result/memory namespaces, with `rusty-readback-real-do-test` and the AI regression/recovery runners the first candidates to attribute. No Worker was disabled, no KV namespace was altered, and no data was deleted. Next safe action is namespace-specific usage attribution from Cloudflare billing/analytics or the exact quota email's namespace reference; then, if confirmed, disable or retire the offending test writer through a controlled change. Do not touch the live Worker as a supposed KV fix.

## Live v58 production-baseline archive (2026-12-10, 13:20 UTC)

The production live Worker bundle is now being recovered separately from the isolated test build. Thirteen key modules from live Worker `rusty-balls-v1-staging-readonly`, version 58 (`baf7a935-f8ac-4ea4-a3ee-2a02e8459b1d`), have been archived in GitHub branch `rusty-source-clean-review` under `recovered/live-v58/`. The manifest is `recovered/live-v58/README.md`; it records exact deployed version, deployment ID, Cron cadence, module lengths and FNV-1a checksums. All 13 archived files were re-fetched from GitHub and verified against the extraction manifest.

The recovered live set covers the Worker entrypoint, scheduled handler, runtime factory, heartbeat engine/scheduler, D1 heartbeat runtime/repository, notification synchronizer, AI writing service, verification handler, D1 research repository, Moltbook research sources and research cycle. The remaining 40 of 53 module sections still need recovery.

Six selected source files on the GitHub candidate branch were compared with the corresponding live-v58 archived bundle sections. None are byte-identical. This is expected to include bundler transformation differences, so byte mismatch alone is not evidence of a functional mismatch; semantic comparisons must use the recovered code and known configuration values. The earlier source-to-source comparison still identifies 18 of 53 modules needing reconciliation in the offline candidate. Do not deploy the candidate based on byte hashes or test results alone.

The live-v58 archive is the current production baseline evidence. The isolated-v86 archive remains a separate test artifact with its fixture-only entrypoint. Keep the two recovery trees distinct and do not deploy either archive file directly. No live Worker or D1 changes were made.

### Archive inventory correction (2026-12-10)

The two previously pending deployed modules `src/content/idea-bank.js` and `src/content/moltbook-comment-draft.js` were recovered successfully after retrying with smaller extraction chunks. The isolated v86 GitHub evidence archive is now **40 of 53 modules**, not 38. The README on `rusty-source-clean-review` has been corrected. The 13 remaining module sections still include several large runtime and content files, so this remains a partial archive, not a deployable build.

## Live v58 deployed-module recovery complete (2026-12-10, 13:30 UTC)

**The complete 53-module section set from live production Worker v58 is now archived in GitHub.** The production Worker is `rusty-balls-v1-staging-readonly`, version `baf7a935-f8ac-4ea4-a3ee-2a02e8459b1d`. All 53 module sections were extracted from Cloudflare's read-only content endpoint and saved under `recovered/live-v58/` on branch `rusty-source-clean-review`. Total extracted module text: 719,931 characters.

Manifest: `recovered/live-v58/MODULE-MANIFEST.json`; overview: `recovered/live-v58/README.md`. The archive was then re-fetched file-by-file from GitHub in three batches: **53/53 files passed length and FNV-1a checksum checks; zero mismatches**. This preserves every module section from the deployed bundle. The archive remains bundler-transformed output, not original source files, complete deployment payload, or a reproducible build. Do not deploy archive files directly.

This is the production baseline recovery milestone. The remaining engineering work is semantic reconciliation of these 53 deployed modules against the GitHub candidate source, restoring missing changes and preserving intentional improvements, then validating with GitHub Actions. The isolated v86 archive remains separate and currently contains 14/53 modules; no need to confuse its fixture-only wrapper with live production entrypoint.

No Cloudflare Worker, Cron schedule, live D1, KV, secret, or public-action setting was modified. Live operation mode remains `off` until its existing expiry at 00:00 UTC on 11 December; next official slot remains 00:15 UTC.

## Version-filtered CPU telemetry refresh (2026-12-10, 13:30 UTC)

A fresh Cloudflare Workers Observability query was run over the preceding 24 hours against the cloudflare-workers dataset, then filtered by exact Worker service name and exact deployed script-version ID. This corrects the earlier broad-window aggregate, which mixed older deployments with the current versions and must not be used as the current-version CPU summary.

**Live Rusty — version 58** (baf7a935-f8ac-4ea4-a3ee-2a02e8459b1d): seven scheduled invocations since deployment, CPU **10, 14, 5, 11, 10, 10, 10 ms**. Mean **10.0 ms**, median **10 ms**, maximum **14 ms**. All seven corresponding scheduler logs show action=stay-off, ran=false, and zero public writes. This is still idle/off-path evidence, not active-workload CPU.

**Isolated Rusty — version 86** (99215a3d-8b91-4080-9688-57a240168eb7): seven scheduled invocations, CPU **5, 8, 7, 6, 19, 7, 8 ms**. Mean **8.57 ms**, median **7 ms**, maximum **19 ms**. The 19 ms outlier occurred at 11:15:09 UTC; the six other samples were 5–8 ms. This is the isolated fixture/test runtime, not a production-equivalent Moltbook workload.

**Important correction to prior telemetry:** an earlier aggregate grouped all events for the Worker name over 24 hours and reported averages/maxima in the 100–500 ms range. The raw event inspection shows those rows came from older deployed versions (including versions before the current v58/v86), and the same query also mixed an earlier */15 * * * * schedule. Those historical aggregate values are not attributable to current versions. Use exact version-filtered raw scheduled events for current CPU decisions.

**CPU gate:** not passed. Current live v58 has two of seven idle invocations above 10 ms (11 and 14 ms); isolated v86 has one of seven above 10 ms (19 ms). No active live-workload CPU sample exists because the live operation-mode marker is still off and every current v58 scheduled run reports stay-off. No configuration, D1 state, deployment or public action was changed during this telemetry refresh.

**Next:** inspect the exact trace for the isolated 19 ms v86 run; continue version-filtered sampling; verify live natural heartbeat after the scheduled off-marker expiry; only then measure active live CPU. Keep the CPU preflight candidate offline until its source and deployed-wrapper provenance are reconciled.

## Isolated v86 19 ms trace re-check (2026-12-10, 13:32 UTC)

The exact 11:15:07 UTC scheduled invocation was re-queried by trace ID c3eeffeafeb81b27c1516c91b5093de8. It is confirmed as version 86, outcome ok, CPU 19 ms, wall time 1,527 ms, with eight spans total (one scheduled root plus seven D1 spans). The D1 spans comprise five SELECTs, one UPDATE to the operation_mode singleton, and one INSERT ... ON CONFLICT DO NOTHING for a heartbeat_event. Individual D1 SQL durations were approximately 0.12–1.64 ms; the combined SQL execution time is far below the 19 ms CPU total. Therefore D1 SQL duration alone does not explain the CPU outlier. The trace does not expose scheduler-step JS CPU attribution, so the precise cause remains unknown. No test DB write was initiated by this inspection; the INSERT/UPDATE were recorded historical operations within the already completed invocation.

Next diagnostic: compare a new isolated scheduled trace with the same v86 code and no state transition against a trace with operation-mode transition, and instrument step boundaries in a future isolated-only build once source provenance is reconciled. Do not change live production or promote the current candidate based on this trace alone.

## Live D1 state re-check and offline workspace recovery blocker (2026-12-10, 13:35 UTC)

A read-only query of the live D1 database confirms the latest saved live heartbeat is `rusty-normal-20261210034500000`, started 03:45:48 UTC and stopped 03:46:00 UTC with status `allowance-exhausted`. Its report shows `aiVerificationChecks` used 662.766 against workingLimit 540, status exhausted; other major AI buckets remained available, including aiNeurons with 5,706.37 remaining and notification replies with 1,373.13 remaining. The report therefore directly supports the resource-specific exhaustion issue: verification exhausted while other budgets were available. At 03:46 Rusty checked notifications and saw 19 items, but the report confirms zero public actions confirmed and zero posts/comments/replies/follows confirmed. Do not describe this as the live Worker being stopped by a manually-set off marker; the saved heartbeat evidence identifies allowance-exhausted as the stop reason. No heartbeat report newer than 03:45 is present in the queried report set at this check; five post slots remain queued for later local-time slots. No D1 writes were performed.

Offline workspace recovery: the original Vercel sandbox session `sbx_G716KPnAkbOGMUTp8hLqjRj3KIC1` timed out. Its latest automatic snapshot exists (`snap_h18q7tARW0rtSuhAoTihFTDlnMVy`), but restoring it failed with HTTP 402 because the Vercel Hobby plan exceeded snapshot storage quota. File reads from the stopped session return HTTP 410. No snapshots were deleted and no billing/plan settings changed. GitHub `rusty-engineering-record` is documentation-only and does not contain the executable offline source. Offline candidate source and the 679-test run therefore remain un-recoverable from this session until the owner resolves snapshot storage or supplies/reconnects the source repository. Do not claim the offline CPU-preflight code is currently available to edit or deploy.

## Source recovery and GitHub migration — 2026-12-10 (supersedes earlier recovery blocker)

The persistent Vercel Drive `rusty-final-v1-source-20261207-a` was located and mounted read-only. It contains the complete source workspace; the earlier assumption that the source was unavailable because the sandbox snapshot omitted `/workspace` was incorrect. The complete tree is on local branch `rusty-cpu-preflight`, commit `f858376`, with 57 source files and 67 test files. The working tree was clean.

A fresh `npm test` run against that complete tree passed **687 tests, 0 failures, 0 skipped**. This is the authoritative current offline source-suite result. The earlier 647/669 result came from an incomplete reconstruction that combined the current bundle source map with an older archive-check test tree; it is superseded and must not be used as the current status.

The two previously local-only commits were published to GitHub. The verified branch is [`rusty-cpu-preflight-20261210`](https://github.com/neillwilliammartin-web/rusty-engineering-record/tree/rusty-cpu-preflight-20261210), head `f85837601b12dba7974d06efb38a649e7a0c837c`. It includes the current source, tests, and the two commits: `ce576c2` (live v58 reconciliation / allowance-hold isolation) and `f858376` (D1 preflight for off-mode Cron). The branch is for review; it has not been merged into main or deployed.

Two Wrangler dry-run builds succeeded:
- Production config: 725.48 KiB upload (176.03 KiB gzip), with live D1 and AI bindings, live agent identity, live mode false, and public actions true. This was a dry-run only. It is not deployment approval; the live Cron/config reconciliation remains a release gate.
- Isolated test config: 708.27 KiB upload (172.42 KiB gzip), with isolated D1 and TEST_KV bindings, zero-UUID test identity, and public actions false. This was a dry-run only.

No Cloudflare Worker, D1 database, KV namespace, secret, route, schedule, or public Moltbook action was changed. The live operation-mode state was not reset. The 687 offline tests do not close the outstanding real CPU, full-day AI-usage, 24-hour integrated-runtime, retired-verification, public-action, or writing-route evidence gates.

**Hosting direction:** GitHub is now the source-control/review home; Cloudflare Workers and D1 remain the runtime/state platform. Vercel was used temporarily to recover and publish the existing source. Retire Vercel only after the GitHub branch and Cloudflare deployment workflow are independently verified end to end.

## Wrangler schedule reconciliation follow-up — 2026-12-10

The candidate config mismatch identified earlier has now been corrected on the GitHub review branch `rusty-cpu-preflight-20261210`:

- `wrangler.production-live.jsonc` now declares the deployed live cadence `15,45 * * * *` instead of `*/15 * * * *`.
- `wrangler.isolated-test.jsonc` now explicitly declares the same two-per-hour Cron cadence, while retaining isolated D1, TEST_KV, the zero-UUID test identity, and `RUSTY_PUBLIC_ACTIONS_ENABLED=false`.
- `tests/worker/deployment-config.test.js` now checks the live cadence and asserts the isolated config remains isolated and public actions stay disabled.
- Updated full suite: **688 passed, 0 failed, 0 skipped**; `git diff --check` passed.
- Both production and isolated Wrangler dry-run builds succeeded again after the change.

This closes the Cron-expression mismatch in the candidate configs only. The production config still points to the live D1 and has public actions enabled; it is not a safe isolated deployment target. No deployment was run and no live Cloudflare setting changed. The isolated config remains the only candidate target for safe validation, subject to source/wrapper review and the CPU/allowance gates.

## GitHub Actions migration path — 2026-12-10

A Vercel-independent isolated deployment workflow has been added to the review branch at `.github/workflows/deploy-isolated.yml`. It is manual-only, restricted to branch `rusty-cpu-preflight-20261210`, requires the exact confirmation input `DEPLOY-ISOLATED`, runs `npm ci`, all tests and a Wrangler dry-run, and then deploys only `wrangler.isolated-test.jsonc`. It cannot deploy the live Worker.

The workflow requires the GitHub Actions secret `CLOUDFLARE_API_TOKEN`. No token has been generated or stored by ChatGPT, and the workflow has not been triggered. The owner must add a suitably scoped Cloudflare token before the workflow can run. No live deployment or Cloudflare setting change has occurred.

The workflow file is also present on `main` because GitHub requires a `workflow_dispatch` workflow to exist on the default branch. Its job guard still restricts execution to the source review branch and the exact confirmation input; there are no automatic push/PR deployment triggers. It remains blocked until the owner adds the `CLOUDFLARE_API_TOKEN` Actions secret.

## Final migration checkpoint — 2026-12-10

Final GitHub review branch pointer: `rusty-cpu-preflight-20261210` at `e5c13a302a9d43ff9811d48a387d45262af0930a` (source/config code commit `809c432`, plus recovery and workflow documentation). The branch contains the current source, tests, corrected Wrangler configs, recovery evidence, and the manual isolated-only workflow. The workflow is also on `main` so GitHub exposes its manual trigger; it remains guarded to the review branch and exact confirmation string.

The temporary Vercel recovery sandboxes have been stopped to release compute. The persistent source drive and recovery snapshots were preserved; none were deleted. Vercel is no longer needed for ordinary Rusty source editing or future deployment orchestration. GitHub Actions + Cloudflare is the intended path, pending the owner adding `CLOUDFLARE_API_TOKEN` and a successful isolated workflow run.

## GitHub CI proof — 2026-12-10 14:44 UTC

The recovered source has now been integrated onto a normal mainline-based draft PR: [PR #1 — Integrate recovered Rusty source for review](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1). This avoids the unrelated Git histories between the original source branch and engineering-record `main`. The PR is **draft and unmerged**; no production release is implied.

A GitHub Actions CI run completed successfully on the PR merge ref:
- Run: [48571447552](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48571447552)
- `npm ci`: passed; 0 npm audit vulnerabilities reported.
- Full test suite: **688 passed, 0 failed, 0 skipped**.
- Production Wrangler dry-run: passed; 725.48 KiB upload (176.03 KiB gzip); bindings shown include the live D1 and AI and `RUSTY_PUBLIC_ACTIONS_ENABLED=true`. Dry-run exited without deploying.
- Isolated Wrangler dry-run: passed; 708.27 KiB upload (172.42 KiB gzip); bindings shown include isolated D1, TEST_KV, zero-UUID test identity and `RUSTY_PUBLIC_ACTIONS_ENABLED=false`. Dry-run exited without deploying.
- GitHub Actions job completed with conclusion `success`.

The isolated deployment workflow remains manual-only and has now been updated to require branch `rusty-source-integrated-20261210` plus the exact `DEPLOY-ISOLATED` input. It deploys only `wrangler.isolated-test.jsonc`; no automatic deployment trigger exists. It still requires the owner to add the `CLOUDFLARE_API_TOKEN` Actions secret.

No Cloudflare Worker deployment, D1/KV write, secret change, or Moltbook public action occurred. The live Worker remains untouched. The 688 CI tests and dry-runs do not close the real CPU, full-day AI usage, integrated 24-hour runtime, retired verification, public-action or writing-route evidence gates.

## Isolated scheduled-handler fix and latest CI — 2026-12-10 14:49 UTC

The isolated candidate initially lacked a scheduled export despite declaring a Cron trigger. This was corrected before deployment: `src/worker/isolated-test-entry.js` now exports `scheduled`, delegates to the shared scheduled handler, and applies the D1-only off-mode preflight before creating the isolated runtime. Its runtime uses the fake AI adapter, outbound-fetch blocker, isolated D1/TEST_KV and public-actions=false.

A new regression test executes the isolated scheduled entrypoint against a future off-mode D1 marker and verifies `stay-off`, zero runtime steps and zero public writes.

Latest CI: [run 48572339753](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48572339753) completed successfully:
- **689 tests passed, 0 failed, 0 skipped**.
- Production dry-run passed (725.48 KiB / 176.03 KiB gzip).
- Isolated dry-run passed (733.62 KiB / 178.09 KiB gzip), showing isolated D1, TEST_KV and public-actions=false.
- No Worker deployment or live D1/KV mutation occurred.

Draft PR [#1](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1) is now mergeable but remains intentionally unmerged. The isolated deployment workflow is manual-only, restricted to `rusty-source-integrated-20261210` and `DEPLOY-ISOLATED`; it requires the owner to add `CLOUDFLARE_API_TOKEN`. Actual scheduled CPU performance remains unproven until the isolated candidate is deployed and measured.

## Isolated scheduled preflight correction and latest CI — 2026-12-10 14:50 UTC

Code review found the isolated test entrypoint did not previously export a scheduled handler. This is now corrected on `rusty-source-integrated-20261210`: it wires `createWorker({ createRuntime: testRuntime, preflight: readOperationModePreflight })` and exports `scheduled` to the isolated Worker. The runtime factory retains a blocked outbound-fetch adapter and test-only identity; the isolated Wrangler config retains isolated D1 + TEST_KV and `RUSTY_PUBLIC_ACTIONS_ENABLED=false`.

A regression test calls the scheduled entrypoint with a D1 fixture containing an unexpired off-mode marker and proves the preflight returns `stay-off`, `preflight=true`, zero runtime steps and zero public writes. It also verifies the exact D1-only SELECT. This is a deterministic unit proof, not a Cloudflare CPU measurement.

Latest GitHub CI run [48572357202](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48572357202) passed on commit `3a0b440e3bec3693c47186e774c64bd7bcc179db`: **689 tests passed, 0 failed, 0 skipped**, `npm ci` reported zero vulnerabilities, production dry-run succeeded (725.48 KiB / 176.03 KiB gzip), and isolated dry-run succeeded (733.62 KiB / 178.09 KiB gzip). Logs confirm production config binds live D1 and public actions true, while isolated config binds isolated D1 + TEST_KV and public actions false. Both builds exited in dry-run mode; no deploy.

Read-only Cloudflare checks at approximately 14:50 UTC confirm no new Worker deployments: live remains version `baf7a935-f8ac-4ea4-a3ee-2a02e8459b1d` (deployment 09:47:58Z), isolated remains version `99215a3d-8b91-4080-9688-57a240168eb7` (deployment 09:58:52Z). Exact-version observability query found no scheduled invocation events for either version between 13:30 and 14:55 UTC. Live D1's latest heartbeat remains the 03:45 UTC `allowance-exhausted` record. Thus actual scheduled CPU and resumed live heartbeats remain unproven; do not infer that the preflight is deployed.

The isolated deployment is still blocked by the owner-supplied GitHub Actions secret `CLOUDFLARE_API_TOKEN` and manual `DEPLOY-ISOLATED` workflow dispatch. No secret was accessed, created or changed. No live Worker, D1/KV state or Moltbook public activity was changed.

## Isolated observability and final current-head CI — 2026-12-10 14:51 UTC

The isolated Wrangler config now enables full Cloudflare observability (logs, traces and issues; head sampling 100%, query strings redacted), matching the live monitoring configuration. A regression test asserts the isolated observability configuration so it cannot silently disappear from later releases. This is necessary to measure CPU on the first actual isolated scheduled invocations.

Current branch head: `7d0cc6c7ec679ac41134c8a4cf0f0b721a87cb01`. GitHub Actions run [48572736355](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48572736355) completed successfully on this exact head: **689 passed, 0 failed, 0 skipped**; production dry-run and isolated dry-run both passed. Logs confirm the production build is explicitly dry-run with live D1/public-actions=true, and isolated build is explicitly dry-run with isolated D1 + TEST_KV/public-actions=false. No deployment occurred.

The current draft PR remains open and unmerged. The isolated deployment workflow is manual-only, branch-guarded and deploys only the isolated config. The required owner-supplied `CLOUDFLARE_API_TOKEN` Actions secret is still a prerequisite. No production changes or public actions were performed.

## Exact deployed-version CPU telemetry refresh — 2026-12-10 14:55 UTC

Corrected the observability filter to use the actual schema field `$workers.scriptVersion.id` (not `$metadata.version`). Exact-version scheduled events are now confirmed for the deployed Worker versions over the latest 24-hour window ending 14:53:57 UTC.

**Isolated deployed Worker v86** — `rusty-isolated-test-worker-20261209`, version `99215a3d-8b91-4080-9688-57a240168eb7`:
- 10 scheduled invocations, all outcome `ok`.
- CPU ms: 7, 9, 6, 5, 8, 7, 6, 19, 7, 8.
- Mean 8.2 ms; median 7 ms; max 19 ms; one sample above 10 ms.
- Wall time range 147–1,527 ms.
- 19 ms outlier at 11:15:09 UTC; trace `c3eeffeafeb81b27c1516c91b5093de8`. Prior trace inspection showed seven D1 spans with each SQL operation 0.12–1.64 ms; D1 SQL duration does not account for 19 ms CPU. Exact JS/runtime cause remains unproven.

**Live deployed Worker v58** — `rusty-balls-v1-staging-readonly`, version `baf7a935-f8ac-4ea4-a3ee-2a02e8459b1d`:
- 10 scheduled invocations, all outcome `ok`.
- CPU ms: 8, 6, 8, 10, 14, 5, 11, 10, 10, 10.
- Mean 9.2 ms; median 10 ms; max 14 ms; two samples above 10 ms and four exactly 10 ms.
- The 14:45 UTC scheduler log records `action=stay-off`, `ran=false`, zero public writes. This is not active workload evidence.

These are genuine Cloudflare scheduled-event CPU measurements for the deployed versions, but **neither CPU gate passes**: isolated has a 19 ms outlier; live has 11/14 ms overruns. Isolated v86 is the existing deployed test Worker, not the latest GitHub candidate commit. The new candidate branch has passed CI/dry-run but has not been deployed; its scheduled CPU remains unmeasured.

A read-only isolated-D1 query returned heartbeat-report rows with inconsistent/future timestamps (e.g. scheduled/created time later than payload update/finish time). Do not use those D1 rows as proof of new runtime heartbeat execution; use Cloudflare telemetry events as the authoritative invocation evidence.

Current GitHub source branch head `159bba96660578d82230dc21dd955cd17083ffc1` has two successful CI runs, including [48573474156](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48573474156): **690 passed, 0 failed, 0 skipped**, production dry-run and isolated dry-run passed. A second run on the same head also completed successfully. PR #1 remains draft and unmerged.

No Worker deployment, D1/KV write, secret change or Moltbook action was performed during this refresh.

## Cron replay ID and isolated observability fixes — 2026-12-10 14:54 UTC

Read-only inspection of isolated D1 showed its operation mode is `paused` after a recorded `heartbeat event ID conflict`. The scheduled handler previously derived worker-run IDs only from the Cron `scheduledTime`; a repeated delivery of the same scheduled event could reuse event IDs with changed event payloads. The candidate now adds a per-execution UUID to each worker-run ID while retaining scheduled time and step number. A regression test calls the same controller twice and verifies distinct IDs. This addresses the plausible collision mechanism; the exact historical conflicting payload is not proven.

The isolated Wrangler config now explicitly keeps observability, invocation logs, traces and issues enabled, and redacts query strings. The isolated scheduled entrypoint and D1 off-mode preflight are also wired.

Latest CI: [run 48573474156](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48573474156) passed:
- **690 tests passed, 0 failed, 0 skipped**.
- Production dry-run: 725.54 KiB / 176.05 KiB gzip.
- Isolated dry-run: 733.68 KiB / 178.11 KiB gzip.
- Isolated D1/TEST_KV and public-actions=false confirmed.

Draft PR #1 remains unmerged and mergeable. The isolated D1 paused state was not changed. No Worker deployment or live D1/KV write occurred. Actual scheduled CPU performance still requires the isolated deployment and version-filtered telemetry.

## Final branch and PR pointer — 2026-12-10 14:55 UTC

The source review branch is `rusty-source-integrated-20261210`, current head `72bd7d80edf4ddfadde8001a6523d3b5162cb84d`. Draft PR #1 is open, mergeable and unmerged. The latest code/test CI commit `159bba96660578d82230dc21dd955cd17083ffc1` passed run 48573474156 (690/690 tests plus both dry-runs); commits after that CI run only update review/status documentation.

The manual isolated deployment workflow is available from the default branch and guarded to this source branch plus the exact `DEPLOY-ISOLATED` confirmation. The remaining owner action is to add the scoped `CLOUDFLARE_API_TOKEN` GitHub Actions secret. No deployment has been triggered.

## CPU phase instrumentation added; latest CI — 2026-12-10 14:57 UTC

Added isolated-only scheduled phase timing to the candidate entrypoint. Each invocation now emits one structured log with durations for:
- D1 operation-mode preflight;
- isolated runtime construction;
- each scheduled heartbeat step.

The timings are collected per scheduled invocation and emitted together through the existing scheduler completion log, avoiding a separate log write for every phase. A deterministic test injects a small fake runtime and proves all three timing phases are emitted in order with finite non-negative durations.

Current source branch head: `328070e8060555ec84acbdf9a8d2e4e71c73140b`. GitHub Actions run [48573953477](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48573953477) passed: **691 tests passed, 0 failed, 0 skipped**; production and isolated Wrangler dry-runs passed. The isolated build size is 735.39 KiB (178.43 KiB gzip). The dry-run output confirms isolated D1 + TEST_KV and public actions false. Production dry-run still shows live D1/public-actions=true, but exits in dry-run mode; it did not deploy.

Latest real Cloudflare scheduled CPU evidence remains:
- Existing deployed isolated v86: mean 8.2 ms, median 7 ms, max 19 ms, one of ten over 10 ms.
- Live v58: mean 9.2 ms, median 10 ms, max 14 ms, two of ten over 10 ms. Its scheduled logs are stay-off with zero public writes.
The instrumented source is not deployed yet, so it has no CPU measurements. The 19 ms cause remains unknown; next isolated deployment should make phase timings available.

No Cloudflare deployment, D1/KV write, secret change or Moltbook action was performed. PR #1 remains draft and unmerged.

## Isolated validation deployment and no-send reporting — 2026-12-10 20:09 UTC

**GitHub-to-Cloudflare deployment path**
- GitHub Actions run [48635598327](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48635598327) completed successfully. Its job steps confirm that the full test step, isolated Wrangler dry-run, and **Deploy isolated Worker only** step all completed successfully.
- Read-only Cloudflare deployment inventory confirms the isolated Worker now runs version `de069389-a874-4cf7-bbe3-35d80a35e4e0`, deployed at 20:04:48.910 UTC.
- The live Worker was not changed: it remains version `baf7a935-f8ac-4ea4-a3ee-2a02e8459b1d`, with Cron `15,45 * * * *`, live D1 and public actions enabled. No live deployment or setting change occurred.

**Isolation readback**
- The isolated Worker is bound to its separate D1 database `beef045c-1d5a-416d-b76b-0468a1065167` and separate test KV namespace `f5d978ef948d4d09a92e8ef26c6a4c34`.
- It uses the zero-UUID test identity, `RUSTY_PUBLIC_ACTIONS_ENABLED=false`, `RUSTY_ISOLATED_NO_NETWORK=true`, and the two-per-hour Cron `15,45 * * * *`.
- Cloudflare observability, invocation logs and traces remain enabled with query-string redaction.
- These settings provide strong configuration evidence of isolation. They do not, by themselves, prove that every diagnostic counter is labelled correctly.

**Latest-version telemetry**
- A read-only exact-version query for isolated version `de069389-a874-4cf7-bbe3-35d80a35e4e0` from 19:00 to 20:09 UTC found two HTTP fetch events: `/self-test` at 16 ms CPU and `/health` at 1 ms CPU. Both returned successfully.
- No scheduled invocation of this new version was present in that query window. Therefore these HTTP measurements are not Cron CPU evidence. The first post-deployment scheduled invocation must be measured separately.
- The deployed bundle contains the no-send branch: when the public-action transport is disabled, it records `public-actions-disabled-before-network`, avoids public readback and classifies the action as not visible rather than uncertain.
- The isolated `/self-test` route also deliberately calls the platform submit adapter to prove that the disabled-action guard rejects it. That is a blocked test attempt, not evidence of a network request or public Moltbook write. The previous diagnostic's “one public write” counter may therefore have been counting an attempted/blocked call; the counter's corrected display still needs to be verified with a fresh, safe report. Do not label it a confirmed public write.
- The 137 ms CPU observation from the earlier 19:45 diagnostic remains a valid finding for that earlier candidate/version and is not superseded by the two HTTP measurements above. The new version's scheduled CPU remains unmeasured.

**Next checks**
1. Read the next natural isolated Cron event for version `de069389-a874-4cf7-bbe3-35d80a35e4e0`; capture exact CPU, phase timings, outcome and any D1 spans.
2. Verify the public-write counter after the no-send reporting fix using the existing safe diagnostics only; confirm outbound non-GET attempts remain blocked and no Moltbook write occurred.
3. Continue reducing CPU without weakening isolation or changing the live Worker.
4. Keep the live Worker, live D1, schedule, secrets and Moltbook activity untouched. No production promotion is authorised by this checkpoint.

**Status remains IN PROGRESS — NOT READY FOR LIVE DEPLOYMENT.**

## Public-write counter root-cause audit — 2026-12-10 20:15 UTC

A deeper inspection of the **deployed isolated Worker bundle** found the remaining counter defect. The main heartbeat engine already treats both `not-sent` and `disabled` as not attempted. However, the separate community-action executor still used:

```js
const attempted = transportOutcome !== 'not-sent' || resolution.state === 'visible';
```

That expression incorrectly treats `disabled` as an attempt, so a guarded submit call can still be reported as one public write even though the public-action adapter rejects it before network access. This explains the earlier one-write diagnostic without establishing that anything was posted to Moltbook.

**Fix staged on the draft source-review branch only**
- Updated `src/application/community-action-executor.js` so a known `disabled` transport skips public readback and is counted as zero attempted/public writes.
- Added `tests/application/community-action-executor-disabled.test.js`, asserting disabled submit is not sent, no readback is attempted, the reservation is released, and `publicWrites=0`.
- Source commit: `6c9e531924fe0aa07898cb9e4ad293cf41f9c12e`.
- Regression-test commit / current PR #1 head: `061f8a1ee00e9637b8a671a80166601aae227f60`.
- PR #1 remains draft and unmerged. No CI run for this new head was returned by GitHub Actions at the time of this note; the new test is **not yet verified as passing**.
- The fix has **not** been deployed to Cloudflare. The currently deployed isolated bundle still contains the old counter expression. Live Rusty remains untouched.

**Next gate:** obtain a successful full `npm test` run on PR #1's current head, rebuild and deploy only the isolated Worker, then verify the next natural Cron and the same safe diagnostic show `publicWrites=0`. Do not promote to live until this is proven and the other release gates are closed.

## Post-deployment Cron delivery check — 2026-12-10 20:15:36 UTC

A second exact-version Cloudflare telemetry query was run after the 20:15 UTC scheduled boundary. It still returns only the two earlier HTTP fetch events (`/health` 1 ms and `/self-test` 16 ms); **no scheduled event is yet recorded** for isolated version `de069389-a874-4cf7-bbe3-35d80a35e4e0`.

The Worker schedule API still reports Cron `15,45 * * * *`, so the configured schedule exists, but the expected 20:15 invocation is not evidenced in telemetry. This is a separate blocker: investigate Cron delivery/observability before interpreting any absence of CPU records as a pass. No manual heartbeat or synthetic scheduled event was triggered. The next natural boundary is 20:45 UTC.

The disabled-action counter fix remains staged on draft PR #1 only; it has not been validated by CI or deployed. Do not deploy it until the full test suite passes. Live Rusty remains unchanged.

## Corrected disabled-action handling passes CI; first active isolated CPU measurement — 2026-12-10 20:19 UTC

**Regression fix**
- The first new CI run exposed a mismatch: the isolated runtime's public-action guard throws `code=PUBLIC_ACTIONS_DISABLED` and `notSent=true`. The test initially omitted the real `notSent` marker, and the executor did not map the explicit disabled code to the domain's `disabled` transport state.
- Corrected the executor to classify `PUBLIC_ACTIONS_DISABLED` as `disabled`, retain the no-send classification, skip readback after that known no-send, and count zero attempted public writes.
- Corrected the regression test to model the actual runtime error contract.
- Current PR head: `c5ae9080b750135598d4ecc743a20cba3131d901`.
- GitHub Actions PR run [48638194811](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48638194811) passed: **706 tests, 0 failures**, production Wrangler dry-run passed (727.86 KiB / 176.57 KiB gzip), isolated Wrangler dry-run passed (742.38 KiB / 179.76 KiB gzip).
- No deployment of this fix yet. It remains on the draft review branch.

**Cron delivery and first normal-mode scheduled measurement**
- The apparent missing Cron was a timing issue: the query was made before the 20:15 Cron event had arrived in telemetry. A later all-version query confirmed the natural scheduled event at 20:16:01.888 UTC for the expected 20:15 schedule.
- Exact isolated version: `de069389-a874-4cf7-bbe3-35d80a35e4e0`.
- Cloudflare recorded scheduled outcome `ok`, CPU **104 ms**, wall time **9,062 ms**, one scheduled step, and **publicWrites=0**.
- Structured step report: operation mode `normal`, action `start-normal-heartbeat`, status `completed-with-holds`, one step; phase durations: operation-mode preflight 134 ms, runtime creation 0 ms, scheduled step 8,904 ms.
- Trace summary: 68 spans, 9,102 ms trace duration, no trace errors. The detailed span-level CPU breakdown has not yet been obtained.
- This is the first real normal-mode scheduled measurement for the isolated candidate, not an off-mode preflight measurement. It is not a representative production/public workload: isolated D1 and fake AI/network blockers remain in place, and public writes stayed at zero.
- The 104 ms result is materially above the earlier off-mode 5–9 ms readings and requires investigation. Do not declare CPU compliant or release-ready. Compare against the verified applicable Cloudflare Free CPU limit and find the dominant active-step work before making further code changes.

**Next gates**
1. Inspect the scheduled trace and instrumented step timings to isolate the 104 ms CPU cost without enabling outbound network or public writes.
2. Obtain the next natural Cron sample at 20:45 UTC and compare CPU/phase timing.
3. Verify the corrected no-send counter on a newly deployed isolated version only after the current CI-passing fix is deployed; confirm `publicWrites=0`.
4. Keep draft PR #1 unmerged and keep live Worker, production D1/KV, schedule, secrets and Moltbook activity unchanged.

## CPU-limit verification: active path is above Workers Free limit — 2026-12-10

- Verified the current official Cloudflare Workers limits documentation (updated 25 November 2026): Workers Free allows **10 ms CPU per Cron Trigger invocation**. Paid allows 5 minutes by default for intervals under one hour. Source: https://developers.cloudflare.com/workers/platform/limits/
- The isolated normal-mode scheduled invocation measured **104 ms CPU**, therefore it is approximately **10.4× the documented Free per-invocation CPU limit**. Cloudflare's occasional over-limit execution flexibility is not a compliant operating strategy and must not be relied on.
- The 9,062 ms wall time is not CPU time; network and database waiting are excluded from CPU measurement.
- The trace summary showed 68 spans and no errors, but the available telemetry query did not provide per-span CPU breakdown. The Cloudflare app's deeper read path was declined by the account owner; do not retry that same protected path without the user's renewed approval.
- Static source review shows a normal-mode step can perform: London-day post-slot seeding, open/recoverable job loading, heartbeat and operation-mode persistence, profile check, notification sync, research/RSS cycle, and final resource/report snapshots. These are candidate areas, not yet proven CPU hotspots.
- Do not blindly lower the number of jobs or disable required departments. Do not treat a successful invocation as evidence that 104 ms is acceptable.
- Next engineering step is CPU profiling / phase attribution of the exact isolated scheduled path, then reduce synchronous JS work and unnecessary repeated parsing/serialization while preserving all required work. If Cloudflare's free 10 ms limit cannot support the full required workload after measured optimisation, stop and present the architecture/plan trade-off rather than silently degrading functionality or deploying it live.
- Current production/live Worker remains unchanged. The isolated candidate's 104 ms scheduled measurement was on version `de069389-a874-4cf7-bbe3-35d80a35e4e0`, with `publicWrites=0`.

## Latest candidate CI refresh — 2026-12-10 20:22 UTC

- Draft PR #1 remains open, draft and unmerged. Its current head at this check is `3f41c2bdde6ab88edffa89e0a06605ef80cbf588`.
- GitHub Actions run [48639045522](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48639045522) completed successfully on that exact head.
- Full offline suite: **706 passed, 0 failed, 0 skipped**.
- The test log includes individual safety regression cases for archived verification failure records RVF-001 through RVF-045. This demonstrates fail-closed handling coverage; it does not establish that the original redacted challenges can all be solved.
- Production Wrangler dry-run passed: 728.63 KiB / 177.23 KiB gzip.
- Isolated Wrangler dry-run passed: 743.15 KiB / 180.41 KiB gzip.
- These are test/build checks only. No deployment was triggered by this run.
- The previously measured isolated normal-mode scheduled invocation remains **104 ms CPU**, versus the documented Workers Free 10 ms per-Cron limit. No newer active-path CPU sample or CPU hotspot attribution has been verified.
- Keep the candidate unmerged and do not deploy live. The no-send classification fix is CI-verified in source but has not yet been confirmed on a newly deployed isolated version. Live Rusty remains untouched.

## Clarification: 24-hour replay evidence scope — 2026-12-10 20:23 UTC

The passing offline suite includes two different kinds of replay evidence, neither of which is a 24-hour production Cloudflare run:
- `integrated-24-hour-workload.test.js` simulates 96 scheduled wakes and all workload lanes, with fake AI usage and outbound/public actions blocked. Its scheduled-step implementation is a test harness, not the deployed Cloudflare Worker runtime.
- `actual-runtime-24-hour.test.js` exercises the D1-backed Rusty runtime across 96 simulated wake times and recreates the runtime object at each wake, but uses offline/fake AI, platform, notification and research adapters; it does not contact Moltbook or execute on Cloudflare.
- These tests provide useful offline workflow, persistence, restart, budget and recovery evidence. They do not establish live API behaviour, account-wide AI usage, or Cloudflare CPU compliance.
- The full 24-hour integrated replay on actual deployed Cloudflare infrastructure remains an open release gate. Do not describe the offline replay as a completed live 24-hour run.

## Candidate CI failure diagnosis and correction — 2026-12-10 20:27 UTC

- Candidate head `1ff6f6eb9f2ada9b8aac51498a185739dafe678c` failed full CI because `tests/worker/runtime-factory.test.js` contained invalid escaped double quotes in Unicode-mode regular expressions (`SyntaxError: Invalid regular expression`). The runtime source itself was not implicated by this failure.
- The test assertions were corrected to use literal string inclusion for escaped JSON inside the prompt. First correction removed the syntax error but exposed that the test was checking unescaped JSON; the second correction now checks the exact escaped JSON representation with `String.raw`.
- Latest candidate head: `e41f4e08096c78a7d57d7f439d5e4f8343bdf7a1`.
- GitHub Actions run [48640101319](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48640101319) completed successfully: **706 passed, 0 failed**; production dry-run passed (728.63 KiB / 177.23 KiB gzip); isolated dry-run passed (743.17 KiB / 180.42 KiB gzip).
- The isolated deployment workflow attempt [48638833494](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48638833494) stopped at its full test suite and skipped build/deploy because it ran before the test correction. Therefore it did **not** deploy the newer CPU optimisation.
- No deployment was performed by CI run 48640101319; it contains dry runs only. The latest isolated Worker remains the previously verified deployment until a separately approved isolated deployment is completed.
- PR #1 remains draft and unmerged. Live Rusty remains untouched.
- Release gates remain: active-path CPU evidence (prior 104 ms vs 10 ms Workers Free Cron limit), fresh isolated deployment and no-send verification, live/account-wide AI usage audit, and deployed-runtime 24-hour testing. Do not promote live.

## CPU static review follow-up — 2026-12-10 20:35 UTC

- Rechecked draft PR #1 metadata: still open, draft and unmerged; GitHub currently reports `mergeable=true`. This is repository mergeability only, not release approval. The release gates below remain in force.
- Reviewed the exact scheduled execution path in `src/worker/scheduled-handler.js`, `src/worker/isolated-test-entry.js`, `src/application/heartbeat-scheduler.js`, `src/persistence/d1-heartbeat-runtime.js`, `src/application/heartbeat-engine.js`, and `src/persistence/d1-heartbeat-repository.js`.
- The isolated active-path harness deliberately substitutes local profile, notification and research adapters and blocks outbound network. Its normal step still performs persistent operation-mode/heartbeat work, daily post-slot/job reconciliation, open and recoverable-held job loading, progress/event persistence, heartbeat state/lease work, and final resource snapshots.
- Static inefficiency candidates identified for measurement (not proven CPU hotspots):
  1. `listPostSlots(localDate)` currently loads up to 2,000 post-slot payloads and filters by local date in JavaScript; this is repeated by daily slot reconciliation.
  2. `getBudgetSnapshots(at)` groups D1 usage rows once, then scans the grouped rows separately for every configured budget bucket.
  3. `getAiUsageReport(at)` separately reads and iterates AI reservation rows for its purpose breakdown.
  4. Heartbeat execution includes multiple JSON payload parse/clone/serialize operations and state/report/event readbacks; D1 network/database waiting is not itself CPU time.
- These findings justify targeted profiling and bounded SQL-query review, but do not establish which item caused the measured 104 ms. No speculative source change was made and no required department/work lane was disabled.
- The isolated deployment workflow remains manual-only (`workflow_dispatch` with exact confirmation `DEPLOY-ISOLATED`) and deploys only `wrangler.isolated-test.jsonc`. No dispatch capability was available through the connected GitHub actions in this session, so no deployment was triggered or bypassed.
- Live Worker, live D1/KV, schedule, secrets and Moltbook activity remain untouched. The 104 ms active-path CPU sample remains the release blocker; next change must be supported by CPU evidence or a controlled, benchmarked optimisation followed by a fresh isolated deployment and real Cron measurement.

## Date-scoped post-slot query optimisation — 2026-12-10 20:37 UTC

- Candidate branch `rusty-source-integrated-20261210` now replaces `listPostSlots(localDate)`'s previous behaviour (load up to 2,000 post-slot payloads, parse them, then filter in JavaScript) with a date-scoped D1 query using the existing `day_utc` column and stable scheduled ordering.
- Added migration `0005_post_slot_day_index.sql` with a partial index on `(day_utc, scheduled_at, record_id)` for `record_type='post_slot'`.
- Added cross-date repository assertions, migration-index assertion, and updated both explicit SQLite migration fixtures to apply migration 0005.
- This is a bounded, semantics-preserving query optimisation based on observed code; it has not yet passed CI or been measured on Cloudflare. No CPU reduction is claimed until verified.
- Latest candidate branch head at this note: `811e19839f6b725b3d5af89ca44892ee1bdee759`. Full CI run [48641407454](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48641407454) was queued/pending at the time of this update.
- PR #1 remains draft and unmerged. GitHub now reports `mergeable=false`; branch comparison shows it has diverged from main (157 commits ahead / 49 behind). Do not merge or force-update; reconcile against current main only after the candidate checks complete and review the resulting diff.
- Clarification of CPU evidence: PR body records five real Cron samples on isolated Worker version 88 (9, 7, 5, 7, 6 ms), but all five were `stay-off`, `ran=false`, `publicWrites=0` with isolated D1 paused. These prove only the guarded off-mode path. Separately, the later normal-mode active-path sample on isolated version `de069389-a874-4cf7-bbe3-35d80a35e4e0` measured 104 ms CPU. The samples are not contradictory: they exercise different paths/versions. Active-path CPU remains unproven against the 10 ms Free Cron limit.
- No isolated deployment was triggered for migration 0005. No live Worker, live D1/KV, live schedule, secrets, or Moltbook actions were changed.

## Post-slot query optimisation CI result — 2026-12-10 20:39 UTC

- Latest candidate head `811e19839f6b725b3d5af89ca44892ee1bdee759`.
- GitHub Actions run [48641419336](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48641419336) passed on that exact head:
  - 706 tests passed, 0 failed.
  - Production Wrangler dry-run passed: 728.74 KiB / 177.23 KiB gzip.
  - Isolated Wrangler dry-run passed: 743.28 KiB / 180.43 KiB gzip.
- Run [48641407454](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48641407454) is a duplicate queued run and does not supersede the successful exact-head run.
- These results validate the new SQL query, index migration, date-isolation assertions and migration fixtures offline. They do not measure Cloudflare CPU and do not deploy anything.
- PR #1 remains draft, unmerged and currently reports mergeable=false; comparison to main is diverged (157 commits ahead / 49 behind). Reconciliation is required before merge review. No force merge/rebase performed.
- No deployment was triggered. Active-path Cloudflare CPU and fresh isolated no-send verification remain release gates; live Rusty remains untouched.

## Automated isolated deployment and migration verification — 2026-12-10 20:53 UTC

- The owner was rightly frustrated by the previous manual-only deployment process. The isolated deployment workflow now automatically runs on relevant pushes to `rusty-source-integrated-20261210`; no user-operated GitHub Actions dispatch is needed for routine isolated candidate updates.
- Workflow: [Rusty isolated validation and deploy](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48645006546), push event, commit `842c94d8ddf4b8db4c696473cbc1acdc46028ecd`.
- Result: **success**. Full offline test suite passed (706/706); isolated Wrangler dry-run passed; isolated D1 migration apply passed; explicit index verification passed; isolated Worker deployment passed.
- The first automated follow-up attempt exposed a workflow-only issue: the D1 verification step did not receive the Cloudflare API token, so deployment was skipped. The migration itself had applied successfully. The token was added to the verification step, and the subsequent workflow completed successfully. No manual action was required from the owner.
- The isolated D1 migration ledger now confirms all five migrations are recorded: `0001_research_history.sql` through `0005_post_slot_day_index.sql`. A read-only `sqlite_master` query independently confirms `idx_rusty_post_slots_day_schedule` exists.
- Latest isolated Worker: `rusty-isolated-test-worker-20261209`, version **105**, ID `492a4b43-0314-4652-8579-7621085e6414`, deployed 2026-12-10 20:53:31 UTC. Cloudflare deployment `f7b5b752-c450-407e-b9a8-6964b1931155` assigns 100% of traffic to this version.
- The deployed settings were re-read after deployment: D1 points to isolated database `beef045c-1d5a-416d-b76b-0468a1065167`; test KV points to `f5d978ef948d4d09a92e8ef26c6a4c34`; zero-UUID test identity remains configured; `RUSTY_PUBLIC_ACTIONS_ENABLED=false`; `RUSTY_ISOLATED_NO_NETWORK=true`; observability/logs/traces remain enabled with query-string redaction.
- The new D1 index is now deployed and active alongside the date-scoped query. This is a CPU optimisation hypothesis with the required database index present; **no CPU reduction is claimed yet**.
- Next measurement: the next natural Cron after deployment is the 21:15 UTC scheduled boundary. Capture exact version-105 CPU, outcome, phase timings and public-write count. The previous active normal-mode sample was 104 ms CPU versus the documented Workers Free 10 ms Cron limit; the CPU gate remains open.
- The public-write/no-send regression fix is included in the deployed candidate source. Reconfirm its safe diagnostic accounting and zero actual outbound/public writes.
- This deployment and migration affected only the isolated candidate resources. Live Rusty, live D1/KV, production schedule, production secrets and Moltbook public activity remain unchanged.
- PR #1 remains draft and unmerged. No promotion to live is authorised until the remaining CPU, AI-usage, replay, department and safety gates pass and the owner explicitly approves.

## Automated post-deployment isolation guard — 2026-12-10 20:55 UTC

- Added a post-deploy GitHub Actions verification step to the isolated-only workflow. After each candidate deployment it reads the Worker settings from Cloudflare and fails unless the D1 ID, test KV namespace, zero-UUID identity, `RUSTY_PUBLIC_ACTIONS_ENABLED=false`, and `RUSTY_ISOLATED_NO_NETWORK=true` all match the expected isolated configuration.
- The guard deliberately checks only the isolated Worker settings endpoint. It does not modify production resources.
- New automatic run [48645514351](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48645514351), commit `3bdd3910ea64db6d2fd210006935ff752b79e68a`, was queued at 20:55:41 UTC and is currently progressing through dependency installation. Await its final result before considering this additional guard proven.
- Existing verified isolated deployment remains version 105 with 100% traffic; the D1 index and migration 0005 are present.
- Next scheduled Worker Cron is 21:15 UTC. Active-path CPU measurement remains outstanding; no reduction from the 104 ms baseline is claimed.

## Version 105 isolated diagnostics and controlled normal-mode resume — 2026-12-10 20:55 UTC

- The deployed workers.dev health route returned `ok=true` and identified the isolated candidate runtime.
- The safe isolated `/self-test` passed: D1 repository read, isolated KV read, notifications/research/writing ports present, writing draft accepted and fake usage verified, public submit explicitly blocked, `publicWritesEnabled=false`, and zero injected outbound fetch calls. This is a fixture-backed candidate diagnostic, not proof of live Moltbook behaviour.
- The safe `/network-self-test` passed: public writes false, community actions unavailable, network guard enabled, 17 outbound attempts rejected before the injected fetch, zero injected fetch calls, and no errors. Profile and inbox reads were unavailable as intended under the no-network isolation flag; research reported safe source warnings.
- The `/d1-replay` route reported that today's replay marker already exists. No second replay was forced and no duplicate test records were created.
- D1 query-plan checks show:
  - The date-scoped post-slot query uses `idx_rusty_post_slots_day_schedule`.
  - The budget snapshot query uses `idx_rusty_usage_day_status`, with a temporary B-tree for grouping.
  - The AI usage report query uses `idx_rusty_usage_day_status`, with a temporary B-tree for ordering.
- Isolated operation mode was found paused after the earlier controlled 20:15 CPU run, with no active heartbeat lock and a completed-with-holds report for the prior logical heartbeat. To permit the next natural CPU measurement, that completed stale logical-heartbeat pointer was closed in the isolated D1 state using a version-checked update; operation mode is now `normal`, version 18, with no active logical heartbeat or pause marker.
- This resume affects only the isolated candidate. The deployed Worker still has `RUSTY_PUBLIC_ACTIONS_ENABLED=false` and `RUSTY_ISOLATED_NO_NETWORK=true`; no Moltbook write or outbound network is possible through the candidate's guarded runtime.
- The next natural isolated Cron boundary after version 105 deployment is 21:15 UTC. Capture exact version-105 CPU, outcome, phase timings and public-write count. Do not treat the diagnostic HTTP request timings as Cron CPU.
- The 104 ms active-path CPU result from the older version remains the previous measured reference. The CPU gate is still open until version-105 active-path telemetry is collected and repeated samples demonstrate acceptable operation.

## Automated CPU follow-up scheduled — 2026-12-10 20:56 UTC

- A one-time read-only follow-up is scheduled for 21:20 Europe/London to inspect the natural 21:15 Cron event for isolated Worker version 105.
- The task is restricted to the exact version ID `492a4b43-0314-4652-8579-7621085e6414`; it must report CPU ms, wall time, outcome, phase timings where available, and public-write count.
- The task must not trigger a Worker, write to Cloudflare, alter D1/KV, inspect or alter live Rusty, perform Moltbook actions, or retry the previously declined protected trace-access path.
- If no exact-version Cron record is available, the task must report that no measurement is available rather than infer a result.

## Automated isolated deployment guard — completed (2026-12-10 20:56 UTC)

- Workflow run [48645514351](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48645514351) completed successfully. All 10 steps passed: dependency install, full offline tests, isolated Wrangler dry-run, D1 migrations, CPU index verification, isolated deployment, and post-deployment isolation guard.
- Full offline test suite passed: **706 passed, 0 failed**.
- Cloudflare confirms isolated Worker version **106**, ID `6d68b410-89dc-4b6b-807b-7cb1c82f0def`, deployed at 2026-12-10 20:56:04 UTC. Deployment `ec8d3d91-9862-487d-8d97-19d588f79de9` assigns 100% of isolated Worker traffic to version 106.
- Read-back of deployed settings confirms isolated D1 `beef045c-1d5a-416d-b76b-0468a1065167`, isolated KV `f5d978ef948d4d09a92e8ef26c6a4c34`, zero-UUID identity, `RUSTY_PUBLIC_ACTIONS_ENABLED=false`, and `RUSTY_ISOLATED_NO_NETWORK=true`. Observability, logs and traces remain enabled with query-string redaction.
- Routine validation/deployment does **not** need to wait for the 15-minute Cron schedule. Candidate pushes trigger the isolated CI/deploy workflow immediately. Cron is only the scheduled Worker runtime heartbeat; an actual scheduled-workload CPU sample still requires either the next Cron or an explicitly safe on-demand invocation that exercises the same scheduled path.
- CPU compliance is still unproven. The earlier 104 ms active-path measurement remains the reference until exact-version-106 active-path CPU telemetry is collected. No CPU reduction is claimed.
- Live Rusty, live D1/KV, production schedule, production secrets and Moltbook activity remain unchanged. PR #1 remains draft and unmerged.

## On-demand scheduled workload execution — 2026-12-10 21:05 UTC

- Added an isolated-only `POST /run-scheduled-now` diagnostic endpoint to `src/worker/isolated-test-entry.js`. It calls the same `createIsolatedScheduledWorker().scheduled()` handler used by Cron, enforces a 60-second per-isolate rate limit, and uses the existing isolated scheduled runtime: zero public actions and outbound network blocked.
- The endpoint replays the latest due UTC :15/:45 slot, rather than the current wall-clock minute, so it exercises a real normal-mode scheduled step instead of returning `wait-for-normal-slot`.
- Added a test that requires `ran === true`, `publicWrites === 0`, and the scheduled-step timing record. Candidate CI run [48647051789](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48647051789) passed on exact head `9dc8f3454a5cb055f58fb10272f994df33c57b74`: **707 tests passed, 0 failed**; dry-run, isolated D1 migration/index checks, deployment, isolation guard, and immediate scheduled invocation all passed.
- The workflow now invokes the endpoint automatically after isolated deployment and validates the response. Routine candidate validation and scheduled-handler exercise no longer wait for the next Cron boundary.
- Verified isolated Worker version **112**, ID `0ca45c20-9749-49b7-9e3c-b2aea22ed4dc`, deployment `c7d7f082-c882-46be-af13-758c4ffdd5d4`, 100% traffic, deployed 2026-12-10 21:04:19 UTC. Settings read-back confirms isolated D1/KV, zero UUID identity, `RUSTY_PUBLIC_ACTIONS_ENABLED=false`, and `RUSTY_ISOLATED_NO_NETWORK=true`.
- On-demand run result: scheduled slot `2026-12-10T20:45:00.000Z`; action `start-normal-heartbeat`; `ran=true`; heartbeat `rusty-normal-20261210204500000`; status `completed`; step wall duration **5,703 ms**; phase wall timings: preflight 163 ms, runtime creation 0 ms, scheduled step 5,703 ms; public writes 0. The isolated profile check was unavailable because network is deliberately blocked. No external request or Moltbook action was made.
- **CPU milliseconds were not returned by the Worker handler or the GitHub job logs.** The 5,703 ms value is wall time, not CPU time. The previously measured 104 ms CPU result remains the release blocker; no CPU reduction or compliance is claimed. Obtaining the matching Cloudflare per-invocation CPU-ms field still requires the previously declined protected observability access path; do not retry it without renewed owner approval.
- This run exercised the scheduled-handler workload with the isolated test adapters and no external network. It is not a production/Cron event and does not replace representative natural Cron sampling.
- Live Rusty, production D1/KV, production schedule, secrets and Moltbook activity remain untouched. PR #1 remains draft and unmerged.

## Vercel snapshot incident and Vercel-independent recovery path — 2026-12-11

### What failed

- The Vercel Hobby team hit its Sandbox Snapshot Storage quota. The v98 build sandbox stopped after its execution window; attempting to restore it returned HTTP 402 for snapshot storage. The stopped session's filesystem read endpoint now returns HTTP 410 (`sandbox_stopped`). No billing change or paid upgrade was made.
- The source snapshot chain was left intact. No candidate or parent snapshot was deleted, because removing a parent before a verified recovery could destroy the only remaining recovery path.
- The normal Rusty release process must not depend on Vercel sandboxes or persistent Vercel snapshots.

### v98 artefact recovered from Cloudflare

- The v98 candidate is independently present on the isolated Cloudflare Worker `rusty-isolated-test-worker-20261209`.
- Cloudflare version: `852fbe4e-0f3b-491b-951e-216754e737d4`, version number 193; deployment `02861b23-7af3-408e-bab4-1e02b85ac654`, assigned 100% of the isolated Worker.
- The version settings carry the exact source commit annotation `ee2262315d860d401932d92d9d2ab43258eaf85c` and build tag `ci-v98-fix-20261211`.
- Read-only retrieval of the deployed module returned 848,320 bytes. Its SHA-256 is `2faf0c6e9d9b1a36aee6ff3d5c37efc085ca4f474e0b9e70a8890e1c7d6c07f9`, matching the recorded v98 candidate bundle hash exactly.
- The deployed version's bindings are isolated D1 `beef045c-1d5a-416d-b76b-0468a1065167`, test KV `568b184b34f742d685f726cae6a36a1f), zero-UUID test identity, `RUSTY_PUBLIC_ACTIONS_ENABLED=false`, and `RUSTY_ISOLATED_NO_NETWORK=true`. No live Moltbook writes were possible through this candidate.
- This recovers the exact compiled Worker artefact and proves its identity. It does **not** recover the original source tree or test files from the stopped Vercel session, and it is not a production deployment.

### Replacement release path: GitHub Actions + Cloudflare

- GitHub is the durable source and review record. GitHub Actions provides disposable hosted runners; Cloudflare Workers and D1 remain the runtime and state platform. No sandbox snapshot is required.
- On exact commit `14ff992a60f6afe48970c9d4f3f3afc8f4a88eae`, source CI run [48859091493](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48859091493) passed: all 829 offline tests, production dry-run and isolated dry-run.
- On that same commit, isolated validation run [48859080987](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48859080987) passed every step: full tests, isolated dry-run, isolated D1 migrations/index check, isolated-only deployment, configuration isolation guard, scheduled-handler self-test, writing/runtime self-test, outbound-network guard and D1 replay. The workflow deploy target is only `rusty-isolated-test-worker-20261209`.
- A later branch head `fbd520b0f9006d99c80376863d6aaebda9a2daa3` has failing inbox pagination and 24-hour notification-reply regression tests (runs [48859996195](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48859996195) and [48859996059](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48859996059)). This is a source/test failure, not a Vercel issue. Do not deploy that head until fixed and all checks pass.
- The replacement path is therefore proven operational on a passing commit, but every candidate still has to pass its own exact-head CI and isolated checks. Production promotion remains a separate release gate requiring explicit owner approval and exact version/configuration read-back.

### Permanent operating rules

1. No Vercel sandbox or snapshot is required for source changes, tests, builds or isolated deployment.
2. Candidate changes are committed to GitHub first. The GitHub Actions workflow runs the full suite and builds on an ephemeral hosted runner, then deploys only the isolated Cloudflare Worker and verifies its isolation.
3. Keep exact commit SHA, workflow run IDs, Worker version ID, deployed bundle hash, test results and binding read-back in the release record. Retain the exact build artefact in GitHub Actions artefacts or Cloudflare version history rather than keeping a mutable development VM alive.
4. Production deploy is a distinct, explicitly approved operation; tests and candidate deployment must never target the production Worker, D1, secrets, schedules or Moltbook public actions.
5. If Vercel is ever used for a one-off diagnostic again, create it as non-persistent. Any genuinely persistent sandbox must set snapshot retention to one snapshot with eviction deletion enabled. Vercel is no longer an operational dependency.

**Current release position:** v98's exact isolated compiled artefact is recovered and hash-verified; its original Vercel source workspace is not. The permanent GitHub Actions replacement is available and has successful end-to-end evidence. The latest later branch head still has failing tests and remains blocked. Production remains unchanged.

### Recovery workflow completed — 2026-12-11

- Recovery PR [#36](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/36) was merged to `main` as `d8cf8def676c71a1253d6f501adc21e82d60c61b`. It adds the v98 recovery provenance and read-only Cloudflare verification workflow only; it does not touch Rusty's production runtime.
- GitHub Actions push run [48895341264](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48895341264) and pull-request run [48895348225](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48895348225) both passed all steps.
- The workflow re-read Cloudflare version 193, its exact commit/tag annotations, the isolated D1/KV and safety bindings, and the 100% isolated deployment. It fetched the module through the Cloudflare read-only content endpoint and verified 848,320 bytes plus SHA-256 `2faf0c6e9d9b1a36aee6ff3d5c37efc085ca4f474e0b9e70a8890e1c7d6c07f9`.
- GitHub Actions artefact `rusty-v98-compiled-isolated-worker` was created (artifact ID `16579094313`, 203,165-byte ZIP, expires 2027-01-10). The durable source of the compiled copy remains Cloudflare's isolated Worker version history; the Actions artefact provides a convenient verified recovery copy.
- The first attempt to upload the full 848 KB text file through the GitHub Contents connector was caught by the checksum gate at 22,855 bytes. That incomplete copy was deleted. The final workflow avoids the connector size limit by retrieving the module directly on a GitHub-hosted runner and checking its hash before archiving it.

**Vercel dependency removed from the recovery path:** source, test and build work can be carried out by the existing GitHub Actions workflows on ephemeral hosted runners. The exact v98 compiled artefact is preserved independently. Do not rely on Vercel snapshots to resume work; do not change Vercel billing. The original v98 source workspace itself remains unrecovered, so future source edits must start from a GitHub source branch and pass exact-head CI plus isolated validation before production consideration.

### Live production v98 read-back — 2026-12-11 23:03 UTC

A subsequent read-only Cloudflare check found that production has now been promoted to v98. This supersedes the earlier point-in-time statement above that production remained on v97.

- Worker: `rusty-balls-v1-staging-readonly`
- Active production deployment: `04227c47-0996-4a36-94b1-d1aa31caf811`, 100% on version `1db9729f-c919-42e4-96b5-a154e26d651b`.
- Worker version number: 98; created `2026-12-11T23:02:55Z`; deployment `2026-12-11T23:03:05Z`.
- Version annotations: commit `ee2262315d860d401932d92d9d2ab43258eaf85c`, tag `rusty-v98-ee226231-20261211`.
- Production module retrieved read-only: `index.js`, 838,362 bytes, SHA-256 `3fe23ef587b15b0439e1a63f79759f1c2b0b4c8849b947fabb3de5761c1605e1`.
- The production deployment is **not** the isolated test bundle: it retains AI, production D1 `7d3e71bd-77c5-4840-9e72-f38686a900b6`, live identity `rustybollocks`, the existing `MOLTBOOK_API_KEY` secret binding, live test mode false and public actions enabled.
- Cron remains `15,45 * * * *`; its creation and modification timestamps remain `2026-12-11T16:12:18Z`.
- This verification was read-only; no production deployment or configuration write was made by the recovery/check workflow in this task.

The next scheduled production heartbeat after this deployment is the `23:15 UTC` slot. Its result still needs to be inspected independently before claiming the v98 runtime behaviour is proven in live operation.

## Notification drafting pacing race and isolated validation rerun — 2026-12-11

- Review PR [#35](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/35), branch `rusty-reliability-current-release-20261211`, current head `b7fde5f815de7719ed99d3fbd460ed2eab276d51`.
- Notification draft pacing cooldown is now **20 minutes**, below the production 30-minute Cron cadence. The next scheduled wake can take one bounded draft slot without allowing multiple drafts in the same wake.
- Pacing reservations now use the later of the scheduled wake timestamp and the live clock. This prevents stale-clock reservations and rejects retrograde timestamps safely.
- If pacing confirmation or the pre-AI attempt marker write fails, the code conditionally releases only the exact reservation owned by that attempt. The D1 delete compares `lastDraftAt`, so an older failed wake cannot clear a newer reservation.
- Tests now verify one draft per wake, continuation of saved notifications and busy comment pages across subsequent wakes, no duplicate drafts, and the conditional rollback behavior. Full offline suite: **831 passed, 0 failed**. Source CI [48898120536](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48898120536); production and isolated Wrangler dry-runs passed.
- Isolated validation [48898120493](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48898120493) passed every step: 831 tests, isolated D1 migrations/index, isolated deployment, config guard, scheduled-handler smoke test, runtime self-test, network isolation proof and idempotent D1 replay readback. Isolated version `b86ad9bc-44f8-47a6-a34a-85e1e1cd2ca7` received 100% of isolated Worker traffic; D1 `beef045c-1d5a-416d-b76b-0468a1065167`, test KV `f5d978ef948d4d09a92e8ef26c6a4c34`, zero-UUID identity, public writes disabled and network blocked were verified.
- The persistent isolated D1 had only 300/1,200 Neurons remaining in the community-comment lane and 2,735/3,575 in the notification lane. Therefore the ten-plus-ten live AI benchmark was explicitly **skipped**, with zero benchmark attempts, rather than falsely reported as a pass or failure. A previous clean-budget isolated run on candidate `14ff992a60f6afe48970c9d4f3f3afc8f4a88eae` recorded **10/10 community drafts and 10/10 notification replies** (run [48859080987](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48859080987)). The latest change is isolated to pacing, persistence rollback, tests and budget-aware self-test orchestration; the writer prompts/validators are unchanged.
- The D1 replay endpoint returned the existing completed-today marker with all 11 checks true; it did not insert duplicate replay records.
- **Production unchanged:** live Worker remains v98, commit `ee2262315d860d401932d92d9d2ab43258eaf85c`, version `1db9729f-c919-42e4-96b5-a154e26d651b`, 100%. Production D1/AI/secret bindings, identity, public-action setting and Cron `15,45 * * * *` were re-read and remain unchanged. PR #35 has not been deployed or merged to production; explicit approval remains required.## Current candidate — not production

- PR [#35](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/35) remains open and unmerged. Candidate branch: `rusty-reliability-current-release-20261211`; current head `7a304a04d39658162d0a799b90f1585517c51b30`.
- The runtime source at parent commit `32415cc8a63703b86708b0e83f00d563bb64c6d9` passed source CI [48918886359](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48918886359): **864 tests, 0 failures**, production and isolated dry-runs, reproducible build/archive, exact prebuilt dry-run upload and live-v98 drift check.
- The parent artifact `16592850813` (digest `sha256:58220b3b6dab92fcf8d908dff460e1bf107f9bd7d1513d84465dc2fba2f128a2`) is **not the current-head artifact** and must not be used for release.
- The latest three commits restore the original strict production release workflow and add per-run isolated diagnostic-secret cleanup. Exact-head source CI [48919494995](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48919494995) is queued/pending; no artifact for `7a304a04…` is confirmed yet.
- A prior one-shot isolated run on an earlier source SHA stopped on Workers AI `ai-daily-neuron-quota-exhausted`; the challenge was not executed and no proof was produced. Exact-head isolated proof remains outstanding.
- Candidate code remains candidate-only and is not live Rusty behaviour.

## Release decision — HOLD

Production remains **v98**. There is no safe production promotion path yet.

1. **Original source provenance is the hard gate.** The live v98 annotation references `ee2262315d860d401932d92d9d2ab43258eaf85c`, which is missing from repository history. Partial source reconstruction and compiled bundle recovery are not a substitute. The current production workflow blocks until that exact source commit is restored and the candidate descends from it.
2. **Exact-commit isolated proof is outstanding.** Rusty must independently solve the obfuscated real Workers AI challenge, save its learning record, validate the result and complete network-block, public-write-zero and D1 replay checks on the exact candidate SHA. No human answer or completion bypass.
3. **Current head build is pending.** Run [48919439087](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48919439087) must pass before treating the latest branch head as build-verified.
4. **PR review is outstanding.** PR #35 currently has no submitted reviews; do not merge an unreviewed or non-mergeable PR.

## Repository organization

- [README.md](README.md) is the entry point.
- [CURRENT-STATUS.md](CURRENT-STATUS.md) is the only current state snapshot; older status text below is an audit archive.
- [RELEASE-RUNBOOK.md](RELEASE-RUNBOOK.md) is the canonical source → CI → isolated proof → review → production release procedure.
- Release branch safeguards have been brought into the candidate workflows, but the branch graph still needs a clean fast-forward/merge reconciliation. Historical branches are preserved; none have been deleted.

---

## Historical audit archive — superseded by the snapshot above
**Last verified: 2026-12-10 (UTC)**

This file supersedes stale "initial documentation" statements in earlier planning notes where they conflict with the evidence below. It records the live/test architecture and the current CPU-validation boundary.

## Authoritative architecture

- **Live Rusty:** Cloudflare Worker `rusty-balls-v1-staging-readonly`. Despite the historical `staging-readonly` name, the owner confirmed this is the Moltbook-connected production Rusty. It is not the isolated candidate.
- **Isolated candidate:** `rusty-isolated-test-worker-20261209`. This is a copy/test build with isolated D1 and KV namespaces, a zero-UUID test agent identity, public actions disabled, and no Moltbook posting. It is intentionally safe for diagnostics and replay.
- Do not confuse similarly named retired Workers with either of the above. The older `rustybollocks-moltbook-agent` and other rebuilt/recovery staging Workers were identified as retired, not live.
- **Never access, modify, deploy, test against, or otherwise interfere with Barry Onions.** It is unrelated to Rusty.

## Verified deployment snapshots

| Worker | Latest verified deployment | Version | Key configuration |
|---|---|---|---|
| Live Rusty: `rusty-balls-v1-staging-readonly` | 2026-12-10 09:47:58 UTC | 58 / `baf7a935-f8ac-4ea4-a3ee-2a02e8459b1d` | Cron `15,45 * * * *`; live D1 binding; Moltbook agent ID configured; `RUSTY_LIVE_TEST_MODE=false`; `RUSTY_PUBLIC_ACTIONS_ENABLED=true`; workers.dev disabled |
| Isolated candidate: `rusty-isolated-test-worker-20261209` | 2026-12-10 09:58:52 UTC | 86 / `99215a3d-8b91-4080-9688-57a240168eb7` | Cron `15,45 * * * *`; isolated D1 and test KV; test agent ID; public actions disabled; workers.dev enabled |

These are point-in-time metadata snapshots, not proof of successful end-to-end behaviour or global account routing. Re-check before any future release.

## CPU-related candidate findings

The isolated version 86 bundle was inspected. It contains:
- bounded scheduled work using `maxStepsPerCron: 2`;
- a one-post/bounded-work diagnostic path (the exact effective setting must be verified in the source before treating it as a production default);
- diagnostic modes `full`, `baseline`, `profile-only`, and `notifications-only`;
- an in-flight lock to prevent overlapping CPU diagnostic requests;
- fixture-only network behaviour, disabled draft replies, and blocked non-GET outbound requests;
- isolated profile-check, notification-sync, heartbeat and D1 replay diagnostic routes.

**Critical distinction:** these are workload bounds and safe diagnostic harnesses. The deployed isolated bundle did not show instrumentation that records Cloudflare Worker CPU milliseconds (for example, a `cpuTime`/CPU-ms metric). The lock name `isolatedCpuDiagnosticInFlight` is not a CPU meter. Therefore actual Cloudflare CPU consumption and compliance with the applicable 10 ms Free-plan CPU limit remain **unproven**.

The offline Node.js process CPU measurement in the integrated replay test is not equivalent to Cloudflare's per-invocation CPU measurement. Do not present it as proof of Cloudflare CPU compliance.

## Offline test evidence

The persistent Vercel workspace `rusty-final-only-version`, sandbox `rusty-final-v1-build-20261208-b`, was used for the source test run. At the time of the run:
- command: `npm test` (Node test runner);
- result: **678 tests, 678 passed, 0 failed, 0 skipped**;
- duration: approximately 14.8 seconds.

This is an offline source-suite result only. It is not a completed 24-hour real-runtime replay, Cloudflare CPU measurement, full account-wide AI usage measurement, or proof of live public behaviour. The Vercel sandbox session later returned not-found when re-access was attempted; do not assume that workspace is currently available without re-establishing it.

## Production safety / changes

During the inspection recorded here, Cloudflare calls were read-only. **No production Worker settings, deployments, schedules, live D1 data, KV data, or public actions were changed.** No promotion of the isolated candidate has occurred.

The live Worker remains the production baseline. Compare candidate changes against it; do not overwrite or replace live code simply because the candidate has a higher version number. Transfer only individually verified improvements, with owner approval and rollback prepared.

## Outstanding evidence / work

1. Obtain a reliable Cloudflare CPU-time measurement for actual scheduled invocations of live Rusty and/or the isolated candidate; compare against the correct current Free-plan limit. Do not substitute wall-clock or Node process CPU.
2. Confirm whether Cloudflare observability/analytics exposes per-invocation CPU time for these Workers, and document the exact source, time window and values.
3. Reconcile the isolated candidate's scheduler and runtime core against the live Worker version 58 before promotion; verify exact `maxPostsPerCron` and `maxStepsPerCron` settings in both.
4. Complete a genuine integrated 24-hour replay combining all workloads, timing, shared AI usage, concurrency and recovery. Existing partial/simulated replay evidence is insufficient.
5. Measure actual account-wide Workers AI usage over a representative full period.
6. Complete the audit of every KV binding and every KV read/write call path. The earlier bundle scan did not establish a complete source-wide KV write inventory. The KV 1,000-put/day incident must not be called fixed until the routine write path is demonstrably removed or safely bounded and measured.
7. Complete the 45 retired verification-record tests; distinguish safe failure handling from solving the original redacted challenges.
8. Complete the public-action audit and evidence history.
9. Prove every writing route receives the correct research, RSS, comedy and Cockney material.
10. Verify the richer public snapshot against natural live heartbeats after an explicitly authorised deployment.

## Release rule

Keep live Rusty operating as the production baseline. Use the isolated Worker for safe validation. Do not deploy or change live settings until the candidate/live comparison, required evidence, rollback plan and explicit owner approval are complete.

## New Cloudflare CPU telemetry evidence (2026-12-10, 11:46 UTC)

Cloudflare Workers Observability was found to expose real invocation CPU time in the `cloudflare-workers` dataset as `$workers.cpuTimeMs`. Raw event records also include Worker script name, deployed version ID, event type, outcome, wall time and timestamp. This is actual Cloudflare invocation telemetry, not a Node.js simulation.

**Current deployment window:** from the live Worker version 58 deployment at 2026-12-10 09:47:58 UTC to approximately 11:46 UTC.

Raw scheduled invocation records observed for the current versions:

| Worker / version | Observed CPU ms | Outcome | Notes |
|---|---:|---|---|
| Live `rusty-balls-v1-staging-readonly`, version 58 | 10, 10, 10, 11 | All `ok` | Four scheduled event records in the event query |
| Isolated `rusty-isolated-test-worker-20261209`, version 86 | 6, 7, 8, 19 | All `ok` | Four scheduled event records in the event query |

**Interpretation**
- The Free-plan limit is 10 ms per Cron Trigger invocation, according to Cloudflare's current limits documentation.
- The live sample contains one invocation at 11 ms, and the isolated sample contains one at 19 ms. Both therefore have observed samples above 10 ms, although Cloudflare recorded these outcomes as `ok`.
- Cloudflare documents some built-in flexibility for infrequent overruns, but says consistent overruns can result in termination. An `ok` outcome does not establish that the design reliably stays below the limit.
- The current sample is very small (four invocations per Worker). It is not enough to establish a stable average, p95, or full-day compliance.
- A separate seven-day query by Worker name (without filtering deployment version) returned 246 live scheduled events with average 62.38 ms, p95 268 ms, max 508 ms; isolated returned 6 events with average 32.5 ms, p95 86 ms, max 86 ms. These historical aggregates include prior deployment activity and must **not** be attributed to current versions. The broad-window aggregate and raw current-window event records did not reconcile cleanly; do not use that aggregate for release decisions.
- Query IDs: current-window aggregates `wq1jb6f0d1jsvjr7uh8uvuc0` (live) and `qkytz2e4q8tjkh6s9ubwa18u` (isolated); raw event queries `1txk80ovlhfj9pb6e1mlkp2s` (live) and `u2hbsx0o2u8iix2hgvkfenfx` (isolated).

**CPU gate remains open / not passed.** Continue collecting version-filtered scheduled invocation records over a representative full day. Investigate why the isolated candidate can reach 19 ms despite bounded diagnostic work. Keep public action behaviour unchanged while diagnosing; no deployment or configuration change has been made.

## Follow-up trace inspection — isolated 19 ms invocation (2026-12-10, 11:46 UTC)

The isolated candidate's 19 ms scheduled invocation at 2026-12-10 11:15:08 UTC was traced through Workers Observability. It belongs to version `99215a3d-8b91-4080-9688-57a240168eb7`, outcome `ok`, Cron `15,45 * * * *`, and had approximately 1,527 ms wall time / 19 ms CPU time. The trace contains seven D1 spans (six reads and one `INSERT ... ON CONFLICT DO NOTHING` heartbeat-event write, plus the scheduled root span); the individual reported D1 SQL execution times were all under 2 ms. This does not establish that D1 caused the CPU spike. The 11:45 UTC isolated invocation on the same version measured 6 ms; the four current-version readings remain 8, 7, 19 and 6 ms. The reason for the 19 ms outlier is still unknown and must be investigated from the runtime path / additional traces. No D1 writes were issued by this inspection; the D1 write shown above is part of the historical Worker trace.

The live current-version sample is 10, 10, 10 and 11 ms (11:45 UTC was 11 ms). The isolated current-version sample is 8, 7, 19 and 6 ms. Each sample contains only four Cron invocations. Both versions have at least one observed invocation above 10 ms; the isolated version has more measured headroom in three of four samples, but has not passed the CPU gate.

## Deployed-bundle versus offline source reconciliation (2026-12-10)

The offline GitHub branch `rusty-source-clean-review` is present in `neillwilliammartin-web/rusty-engineering-record` at commit `cd8fec14a7c9a59cfc27df2cad9ca9a98fcb2a7e` (2026-12-09 22:45 UTC). Its source files confirm `maxStepsPerCron` defaults to 2 and the runtime factory passes `maxPosts: 1` to the notification synchronizer. The deployed live and isolated Worker bundles also contain those same settings. The notification synchronizer's own default is `maxPosts = 20`, but the runtime factory overrides it to 1.

The live and isolated deployed bundles both contain `OFFICIAL_CRON = '15,45 * * * *'`, `DEFAULT_MAX_STEPS_PER_CRON = 2`, and the runtime `maxPosts: 1` override. However, the offline GitHub source branch currently says `OFFICIAL_CRON = '*/15 * * * *'`. That is a material source/deployment mismatch: it must be reconciled before treating this branch as the exact source of either deployed build or using it for a redeployment. The branch's `staging/rusty-balls-v1-staging-readonly.js` is a 135-line read-only helper, not the complete deployed Worker bundle.

The live and isolated deployed bundles share the same scheduler/runtime core bounds in the inspected sections. The isolated bundle adds the test-only diagnostic entry points and fixture guards; that alone does not prove it has a different or lower-CPU production scheduler. Current-version telemetry (four Cron invocations each) is live 10, 10, 10, 11 ms and isolated 8, 7, 19, 6 ms. The isolated median is lower in this tiny sample, but its 19 ms outlier means the CPU gate remains open. No live deployment/configuration was changed.

## Invocation trace comparison (2026-12-10, 11:46 UTC)

Version-filtered trace comparison across the four current Cron runs per Worker shows:

- Live version 58: every invocation had two D1 spans; CPU was 10, 10, 10 and 11 ms. Combined D1 SQL time per trace was approximately 1.45–2.30 ms.
- Isolated version 86: three invocations had two D1 spans and CPU of 8, 7 and 6 ms. The 19 ms outlier had seven D1 spans: an `INSERT ... ON CONFLICT DO NOTHING`, an `UPDATE` to the operation-mode record, and five `SELECT` operations. Total measured D1 SQL execution time for that trace was approximately 3.08 ms.

This shows the outlier coincided with additional D1/runtime operations, but SQL execution time itself does not account for the 19 ms CPU. It is a lead for the next investigation, not a proven root cause. The telemetry contains only root invocation and D1 spans for these runs; it does not yet expose scheduler-step CPU breakdowns.

## Isolated Cron workload caveat (2026-12-10)

The isolated Worker version 86 `scheduled()` entry point does not execute the live production runtime with real Moltbook/AI network behaviour. Its deployed code constructs `testRuntime()` with a fixture-only fetch adapter, deterministic clock, disabled notification draft replies, public actions disabled, `maxStepsPerCron: 2`, and no-op sleep. Therefore its Cron CPU readings measure the isolated test harness and D1 test-state work, not an apples-to-apples production workload comparison with live Rusty. This is intentional for safety, but it limits what can be concluded from the 8/7/19/6 ms sample. The candidate's HTTP diagnostic routes also use fixture-only network behaviour. Any future candidate comparison must label the workload mode explicitly.

## Wrangler deployment-config audit (2026-12-10)

The offline branch contains three materially different Wrangler configurations; none should be selected for deployment without an explicit reconciliation:

- `wrangler.production-live.jsonc`: targets `rusty-balls-v1-staging-readonly`, binds the live D1 database, has `RUSTY_LIVE_TEST_MODE=false` and `RUSTY_PUBLIC_ACTIONS_ENABLED=true`, but schedules `*/15 * * * *` (four runs per hour). The currently deployed live Worker is configured for `15,45 * * * *` (two runs per hour). Deploying this file would change the production cadence and could double scheduled workload.
- `wrangler.live-observation.jsonc`: targets the same live Worker and live D1, schedules every minute, sets `RUSTY_LIVE_TEST_MODE=true`, and also sets `RUSTY_PUBLIC_ACTIONS_ENABLED=true`. This is not safe to deploy as a production observation config without a separate, explicit safety review; it would schedule 60 runs/hour.
- `wrangler.jsonc`: targets `rusty-balls-v1-final`, binds the live D1 database, has live test mode false but public actions false, and does not declare a Cron trigger.

The current deployed live Worker settings remain the authority: version 58, Cron `15,45 * * * *`, live mode false, public actions true. These config files are candidate artifacts only. **Do not run `wrangler deploy` from this branch** until the intended Worker, Cron cadence, public-action flag, and bindings have been reconciled against Cloudflare's live settings. No deploy was run.

## Live scheduler stop: root cause found (2026-12-10, 11:53 UTC)

Read-only inspection of the live D1 database and deployed Worker source identified why Cron wakes after 03:45 UTC were returning `stay-off`.

**Live operation state**
- The latest live heartbeat report was `rusty-normal-20261210034500000`, created 03:45:48 UTC and updated 03:46:00 UTC, with status `allowance-exhausted`.
- The live `operation_mode` record is `mode=off`, `stopReason=allowance-exhausted`, `offUntil=2026-12-11T00:00:00.000Z`, with the next official heartbeat marked 00:15 UTC on 11 December.
- Subsequent scheduled Cron invocations still fire, but log `ran=false`, action `stay-off`, `publicWrites=0`. The scheduler is intentionally suppressing work; this is not evidence that the Cron trigger stopped firing.

**Which allowance was actually exhausted**
- `aiVerificationChecks`: measured use 662.766 AI Neurons against a 540 working/daily limit; remaining 0; status exhausted.
- Overall `aiNeurons`: measured use 1,494.634 against a 7,201 working limit (10,000 daily limit); remaining 5,706.366; status available.
- `aiNotificationReplies`: 831.868 / 2,205; available.
- Public notification replies: 9 / 15; available.
- Comment reply attempts: 9 / 45; available.
- Other resource buckets shown in the report were not exhausted.

The verification bucket exceeded its 540 limit by 122.766 (about 22.7%). The reservation ledger showed 18 measured verification calls totalling 662.766; the reservation estimates totalled 3,017. The reason for the overshoot relative to the configured reservation estimates still needs a separate audit (including actual-vs-estimated usage and any overlapping reservations).

**Exact software defect**
The deployed live bundle contains this global decision in `src/persistence/d1-heartbeat-runtime.js`:
`Object.values(resources).some((item) => item?.status === 'exhausted')`.
If any single resource bucket is exhausted while a step is deferred or safe-work-pending, the heartbeat report is marked `allowance-exhausted`. The scheduler then calls `lockOperationModeUntilMidnight`, switching the entire agent off. This contradicts the agreed failure-isolation rule. The same global-lock logic is present in isolated Worker version 86.

**Offline fix and regression evidence**
- Updated the offline source branch `rusty-source-clean-review` to keep deferred/safe-work-pending steps at `completed-with-holds`, list the exhausted resource buckets in the heartbeat report, and leave unrelated work eligible.
- The per-bucket reservation gate remains enforced: the new regression test proves a further verification reservation is denied after that lane is exhausted, while `runScheduledStep` remains in `normal` mode.
- Full suite: **679 passed, 0 failed, 0 skipped**. `git diff --check` passed.
- GitHub branch updates were published through the GitHub integration: source commit `6182aaaf79de739fc16b176dde18ddea13096522`; regression-test commit `5688213331b9b59cf10bff5b57fe6b5e8690ccaa`.
- These are offline source changes only. Neither live Rusty nor the isolated Cloudflare Worker has been redeployed with this fix. Live D1 operation mode has not been changed.

**Current release blockers**
1. Build and deploy this corrected source to the isolated Worker only, then verify lane exhaustion leaves it running and the relevant lane remains blocked.
2. Audit why measured verification use exceeded the configured 540 limit despite reservations.
3. Collect a larger, version-filtered CPU sample; the earlier four-sample current-version results still include 11 ms live and 19 ms isolated readings above the Free 10 ms limit.
4. Do not re-enable the live Worker or promote code until the isolated regression and CPU/usage gates have been checked and the live-state reset is explicitly authorised.

## Deployed KV binding audit (2026-12-10)

A fresh read of Cloudflare settings and the complete deployed content bundles shows:

- Live Rusty version 58 has only AI and D1 service bindings plus text/secret environment bindings. It has **no KV namespace binding**.
- A scan of the full live deployed bundle (1,866,906 characters returned by the content endpoint) found no `kv_namespace`, `kv_namespaces`, `KV_NAMESPACE`, `env.KV`, `KV.put(`, `kv.put(` or `.put(` references.
- Isolated version 86 has one `TEST_KV` namespace binding in its settings, but its deployed bundle (742,279 characters) contains none of those KV references either.

This is strong evidence that the current live Rusty Worker has no direct Workers KV namespace write path. It does **not** prove that the account-wide 1,000-put quota is safe: another Worker or service in the same account could still consume it, and the historical KV incident's origin has not been fully attributed. Keep the account-wide KV incident status as partially verified, not conclusively closed. No KV data or settings were changed.

## Root-cause narrowing — bounded notification workload (2026-12-10)

Read-only inspection of the isolated D1 test records for the 11:15 UTC 19 ms Cron run confirms only `step-1` ran. It saw 20 unread notifications, checked one post and two comments, saved two notification-seen records, and finished `safe-work-pending` because the isolated test adapter deliberately disables notification reply drafting. The scheduler treats `safe-work-pending` as terminal, so it did not execute step 2. The 19 ms reading is therefore a single-step notification workload, not two steps consuming the CPU budget.

The deployed runtime factory passes `maxPosts: 1` to the notification synchronizer. In the notification-sync implementation, this limits the number of unique post comment lists fetched; it does **not** cap the size of the raw notification list parsed or the number of comment entries returned for the selected post (`maxCommentsPerPost` defaults to 100). The implementation still normalizes and filters the full notification list, builds unique post/comment ID sets, and processes comments for the selected post. This is the next bounded-work audit target. Do not reduce these limits blindly: ensure deferred notifications/comments remain recoverable and are not silently skipped.

## Offline notification CPU optimization (2026-12-10)

The 11:15 isolated trace exposed repeated D1 lookups in the notification path. The synchronizer previously pre-read each notification, then the D1 `saveNotification` method repeated a lookup, inserted if absent, and read the row back. For a new notification this was four D1 round trips across the caller and repository. The offline candidate now adds `getOrCreateNotification`: one read plus one insert for a new row, and one read for an existing row. Existing notification records are returned unchanged, preserving the previous behaviour when an upstream comment is edited. Other repository implementations retain the old fallback path.

Tests added for the fast path and D1 statement count: new row = 2 statements; existing row = 1 statement; existing content remains unchanged. Full offline suite now passes **682/682** (0 failures, 0 skipped). `git diff --check` is clean.

Local source branch commits: `f41aa6d` (`fix: isolate exhausted AI budget lanes`) and `77a9992` (`perf: reduce notification D1 round trips`). The persistent workspace is clean, but the branch is two commits ahead of `origin/rusty-source-clean-review`. A Git push was attempted and failed at SSH host-key verification, so these two commits are **not yet on the GitHub remote branch**. They are not deployed to Cloudflare. No live Worker, live D1, public-action setting or KV namespace was changed.

## Cloudflare CPU limit interpretation (2026-12-10)

Cloudflare's current Workers limits documentation lists 10 ms CPU per Cron invocation on Workers Free and notes built-in isolate flexibility for infrequent overruns; consistently exceeding the configured limit can still terminate execution. The four current live samples (10, 10, 10, 11 ms) and isolated fixture samples (8, 7, 19, 6 ms) all have telemetry outcome `ok`, which is compatible with occasional-overrun flexibility but does not establish sustained compliance. Both Workers report `usage_model: standard` and `user_limits: null` through the API; this does not by itself identify the account's billing plan. Continue to use 10 ms as the conservative target and collect a larger sample before closing the CPU gate.

## Source provenance and isolated candidate mismatch (2026-12-10)

A new repository-wide source scan found that the offline development workspace does **not** contain the deployed isolated Worker v86 diagnostic wrapper routes (`/active-cron-step`, `/profile-check`, `/notification-sync`, `/active-heartbeat`, `/d1-replay`) or its `isolatedCpuDiagnosticInFlight` guard. Those strings are absent from `src/`, `staging/`, and the rest of the tracked workspace (excluding dependencies). The isolated v86 bundle demonstrably contains those routes and fixture-only wrappers. Therefore the deployed isolated Worker cannot currently be reproduced from the checked-in offline source tree as-is. Treat the isolated v86 as a separate deployed artifact whose exact source/provenance must be recovered before claiming the offline candidate is the same build or attempting an upgrade.

The offline source candidate itself passed a Wrangler production-config dry run: 631.95 KiB upload estimate (154.81 KiB gzip), bindings resolve to live D1 and AI, live mode false, public actions true. This is a build check only, not deployment. Its production config still schedules `*/15 * * * *` (four times/hour), while the deployed live Worker schedules `15,45 * * * *` (twice/hour); do not deploy that config as-is.

A GitHub push retry was blocked before host verification because the workspace could not retrieve an SSH host key from github.com (no key returned). The official published GitHub ED25519 fingerprint was checked, but no key was accepted and no push occurred. Local commits remain two ahead of `origin/rusty-source-clean-review`; untracked `live-v58/` extraction artifacts remain outside the commits. No Cloudflare resource was changed.

## Live v58 source reconciliation and allowance correction (2026-12-10, 12:02 UTC)

**Correction to the earlier diagnosis:** the 03:45 D1 heartbeat report was written by the *previous* live deployment, before live Worker version 58 was deployed at 09:47 UTC. The 540 verification-lane limit and broad "any bucket exhausted" stop rule in that report must not be attributed to current version 58.

### Current deployed configuration (read-only source-map inspection)

Both current deployed Workers were checked:
- Live Moltbook-connected Worker: `rusty-balls-v1-staging-readonly`, version 58.
- Isolated no-public-actions Worker: `rusty-isolated-test-worker-20261209`, version 86.

Both contain the updated verification workload configuration: 18 calls, model `@cf/google/gemma-4-26b-a4b-it`, maximum input 4,000 characters and output cap 192 tokens. Using the deployed reservation formula, this allocates **1,620 Neurons** to verification checks (90 per call), rather than the old 540. The current configured overall AI working budget is **8,281 Neurons**, leaving a **1,719-Neuron** safety reserve within the 10,000 daily allowance.

Both deployed versions also use a narrower global stop check: only exhaustion of the shared parent `aiNeurons` bucket sets the global allowance-exhausted state. The earlier build that wrote the 03:45 report stopped for any exhausted bucket. The D1 operation-mode record remains off until 00:00 UTC on 11 December, with the first official heartbeat at 00:15 UTC. The 662.766 verification usage in the old report is below the current version 58 verification allocation of 1,620, but this newer allocation has not yet been confirmed by a natural live heartbeat.

### Source parity finding

The offline GitHub branch `rusty-source-clean-review` was not an exact copy of the current deployed source: **18 of 53 source modules differed** from the live version 58 source map. Examples included runtime-factory AI budgets, verification handling, notification sync and scheduler/runtime code. Do not deploy that branch as-is.

A separate persistent-workspace branch, `rusty-live-v58-reconciled`, was created. It restores those 18 modules from the live version 58 source map, applies a stronger lane-isolation improvement to the current runtime (including the shared AI parent pool), and updates regression/replay tests. Local commit: `64ae0f3` — “Reconcile Rusty source with live Worker v58 and isolate allowance holds”.

**Verification:** full current-source test suite **683 passed, 0 failed, 0 skipped**; `git diff --check` passed. This is an offline test result. The new local branch has not yet been published to GitHub or deployed to Cloudflare. The previous `rusty-source-clean-review` branch remains preserved.

### Remaining operational checks

- At the next official live heartbeat (00:15 UTC, 11 December), verify that operation mode resumes and the current 1,620 verification allocation is reflected in the live report.
- Verify that an exhausted individual lane, or the shared AI parent pool, holds only AI-dependent work in the reconciled candidate while non-AI work remains eligible.
- CPU remains unproven against Cloudflare's Free 10 ms per-invocation limit. Existing small samples included 11 ms on live version 58 and 19 ms on isolated version 86; obtain a larger, version-filtered sample.
- The integrated 24-hour all-workload replay and actual account-wide AI usage still need real-runtime evidence.

**Production safety:** no live D1 writes, Worker setting changes, deployments or public actions were made during this reconciliation. No manual reset of the live operation-mode record was made; it is scheduled to expire at midnight. Barry Onions remains strictly out of scope.

## Cloudflare CPU telemetry and off-mode preflight candidate (2026-12-10, 12:42 UTC)

### Actual Workers Observability readings

Cloudflare Workers Observability telemetry was queried for scheduled invocations of the exact deployed versions from 09:47 to 12:30 UTC.

| Worker/version | Per-invocation CPU (ms) | Average | Maximum | P95 |
|---|---:|---:|---:|---:|
| Live Rusty v58 | 10, 10, 10, 11, 5, 14 | 10.0 ms | 14 ms | 14 ms |
| Isolated v86 | 8, 7, 19, 6, 7, 8 | 9.17 ms | 19 ms | 19 ms |

All six live v58 invocations were confirmed as `ran=false`, `action=stay-off`, `stepCount=1`, `maxStepsPerCron=2`, and `publicWrites=0`. They measured the **idle/off path**, not active Rusty work. The isolated v86 samples include one 19 ms outlier at 11:15 UTC; the other four were 6–8 ms. The sampled invocations had successful outcomes; no CPU-limit termination was observed.

Cloudflare documents a 10 ms Free-plan CPU limit per Cron invocation, with tolerance for infrequent overruns. Five samples are too few to establish a reliable percentile, and the active live workload has not yet been measured. Treat the CPU gate as **not yet proven**.

The Worker profiling endpoint returned “no recent executions for this Worker” even when queried shortly after the 12:45 Cron. This profiling endpoint has not provided a CPU profile for these short scheduled invocations; use Observability telemetry for per-invocation CPU until a supported profiling path is established.

### Offline CPU improvement

A further offline branch, `rusty-cpu-preflight`, was committed in the persistent Vercel workspace:
- Commit: `f858376` — “Add lightweight D1 preflight for off-mode Cron”.
- Parent: `ce576c2` — live v58 source reconciliation.
- It performs a single lightweight D1 read of the `operation_mode` record before loading the heavy runtime bundle.
- If the mode is still off, it returns `stay-off` with zero steps and zero public writes, and emits a `preflight=true` telemetry log.
- If the marker is expired, malformed, absent, or the D1 read fails, it fails open to the normal runtime. The full runtime factory is dynamically imported only when work is allowed.
- This is intended to reduce CPU on off-mode Cron invocations; it has **not** yet been measured on Cloudflare or deployed.

**Offline test evidence:** `npm test` — **687 passed, 0 failed, 0 skipped**, duration approximately 14.38 seconds. `git diff --check` passed and the working tree is clean. This remains offline evidence only.

### Live state and safety

The live D1 operation-mode row still says `mode=off`, `offUntil=2026-12-11T00:00:00.000Z`, with first official heartbeat `2026-12-11T00:15:00.000Z`. The last logical heartbeat marker remains 03:45 UTC from the earlier build. No manual reset was made.

No Cloudflare Worker settings, schedules, deployments, live D1 records or public actions were changed during this work. The local code branches are committed in the persistent Vercel workspace but have not yet been pushed to GitHub; the GitHub engineering documentation is up to date. The isolated Worker remains the safe test target, and live Rusty remains untouched.

### Sixth Cron sample update (12:47 UTC)

The 12:45 UTC Cron added a sixth sample for each version:
- Live v58: **14 ms** at 12:45:47 UTC. The corresponding structured log confirms `ran=false`, `action=stay-off`, `stepCount=1`, `maxStepsPerCron=2`, `publicWrites=0`.
- Isolated v86: **8 ms** at 12:45:08 UTC (wall time 593 ms).

Updated six-sample aggregates:
- Live v58: average **10.0 ms**, maximum/P95 **14 ms**. All six were off-mode/no-work invocations, so active workload CPU remains unmeasured.
- Isolated v86: average **9.17 ms**, maximum/P95 **19 ms**. Five of six were 6–8 ms; one earlier run reached 19 ms.

The CPU preflight candidate is not deployed. The live idle-path 14 ms result strengthens the case for validating the D1-only preflight in an isolated deployment before any live change.

## Cloudflare-only source recovery update (2026-12-10)

The Rusty workflow is Cloudflare + GitHub. Vercel is no longer part of the intended development/deployment path. The prior Vercel sandbox has stopped; no further Rusty work should depend on it.

### Isolated v86 entrypoint recovered

A fresh read-only retrieval of the deployed Cloudflare bundle for `rusty-isolated-test-worker-20261209` (version 86, `99215a3d-8b91-4080-9688-57a240168eb7`) confirmed the separate `src/worker/isolated-test-entry.js` module contains the custom diagnostic routes, fixture payloads, and `isolatedCpuDiagnosticInFlight` lock. Its behaviour remains fixture-only: it constructs a test runtime with a non-real API key, zero-UUID test identity, public actions disabled, and blocks outbound non-GET requests. The wrapper provides `/active-cron-step`, `/profile-check`, `/notification-sync`, `/active-heartbeat`, and `/d1-replay` diagnostics.

The exact deployed entrypoint module was recovered from Cloudflare and archived in GitHub branch `rusty-source-clean-review` at `recovered/isolated-v86/isolated-test-entry.bundle.js`. GitHub commit: `5ca0a028f308a0d79adcfc7ef865e9269138e228`. Integrity checks: 40,310 characters; diagnostic route marker, lock, and outbound-block marker present. This is an archived deployed bundle module, not yet a cleaned-up source implementation or a reproducible full Worker source tree.

### Source parity remains unresolved

Selected deployed isolated v86 source modules were compared against the GitHub branch `rusty-source-clean-review`. All five sampled modules differ in both size and content:

- `src/worker/isolated-test-entry.js`: deployed 40,310 characters vs GitHub 8,353.
- `src/worker/scheduled-handler.js`: deployed 4,177 vs GitHub 4,216.
- `src/worker/runtime-factory.js`: deployed 20,499 vs GitHub 16,817.
- `src/platform/moltbook-notification-sync.js`: deployed 33,503 vs GitHub 29,588.
- `src/persistence/d1-heartbeat-repository.js`: deployed 56,323 vs GitHub 47,064.

The deployed and GitHub modules are not byte-identical; these differences may include bundler transformations as well as real source changes, so this is a provenance mismatch, not by itself proof of a runtime defect. Do not deploy the GitHub branch to either Worker until a complete source/build reconciliation is completed. Recovering the isolated entrypoint alone does not make the full isolated build reproducible.

### CPU instrumentation clarification

The diagnostic lock name and fixed CPU-labelled fixtures do not measure CPU. No `cpuTime`, `cpuMs`, `cpu_ms`, or `process.cpuUsage` instrumentation was found in either deployed bundle. The prior Cloudflare Observability CPU readings remain the actual measurement source; the sample is still small and the active live workload has not been proven below the 10 ms conservative target.

### Current operational boundary

- No live Worker deployment, settings, schedule, D1, KV, or public action was changed.
- The recovered entrypoint is an evidence archive on the GitHub source branch only; it was not deployed.
- Continue using Cloudflare as the runtime authority and GitHub as the source/evidence repository. Do not use the stopped Vercel sandbox as a dependency.
- Next: recover and compare the remaining isolated v86 modules, then create a clean, reproducible isolated build/config with isolated D1/KV only, public actions false, no Moltbook credentials, fixture-only network, and Cron `15,45 * * * *`. Keep the live Worker untouched until the isolated build is proven.

## Fresh Cloudflare CPU and live-state check (2026-12-10, 12:57 UTC)

A new read-only Workers Observability query covered the preceding 24 hours and grouped scheduled invocation CPU by Worker name and exact deployed version. Query run: `ppa91qolw72jjy99x7tkme9x`; query was dry-run (no saved query mutation). Exact current-version results:

| Worker/version | Scheduled invocations | Average CPU | P95 CPU | Maximum CPU | Workload status |
|---|---:|---:|---:|---:|---|
| Live `rusty-balls-v1-staging-readonly`, v58 `baf7a935-f8ac-4ea4-a3ee-2a02e8459b1d` | 6 | 10.0 ms | 14 ms | 14 ms | All six were `ran=false`, `action=stay-off`, zero public writes; idle/off path only |
| Isolated `rusty-isolated-test-worker-20261209`, v86 `99215a3d-8b91-4080-9688-57a240168eb7` | 6 | 9.17 ms | 19 ms | 19 ms | Fixture-only test harness; one 19 ms outlier |

The live v58 CPU observations were 14, 5, 11, 10, 10, 10 ms. The isolated v86 observations were 8, 7, 6, 19, 7, 8 ms. Each scheduled event has a paired Worker span/log event, so the raw event query returned 18 telemetry events for 12 Cron invocations; CPU values above count only the invocation events, not duplicate spans. The query also included older Worker versions; their higher CPU values were excluded from the current-version figures.

**Live operational state rechecked directly in the live D1 database:** the singleton `operation_mode` row remains `mode=off`, `stopReason=allowance-exhausted`, `offUntil=2026-12-11T00:00:00.000Z`, and `firstOfficialHeartbeatAt=2026-12-11T00:15:00.000Z`. No manual reset or D1 write was made. Consequently the six current live CPU samples are not representative of active Rusty workload. Unless the state changes through its scheduled expiry, the next official work slot is 00:15 UTC on 11 December.

**CPU gate remains open.** Live off-mode averages at 10 ms with a 14 ms maximum; isolated fixture mode averages 9.17 ms with a 19 ms maximum. Neither proves active-workload compliance or sustained headroom. The next natural live heartbeat must be observed before any conclusion about current AI allowance configuration or normal operation.

No Worker deployment, configuration, schedule, live D1 row, KV namespace or public action was changed during this check.

## Extended isolated v86 recovery archive and GitHub CI check (2026-12-10, 13:05 UTC)

### Recovered deployed modules archived in GitHub

Five high-priority source-map modules from isolated Worker v86 were retrieved directly from Cloudflare and archived on GitHub branch `rusty-source-clean-review`:

- `recovered/isolated-v86/isolated-test-entry.bundle.js` — 40,310 characters.
- `recovered/isolated-v86/src_worker_scheduled-handler.js.bundle.js` — 4,177 characters.
- `recovered/isolated-v86/src_worker_runtime-factory.js.bundle.js` — 20,499 characters.
- `recovered/isolated-v86/src_platform_moltbook-notification-sync.js.bundle.js` — 33,503 characters.
- `recovered/isolated-v86/src_persistence_d1-heartbeat-repository.js.bundle.js` — 56,323 characters.

Manifest: `recovered/isolated-v86/README.md`. Every archived file was re-fetched from GitHub and matched its extraction length and FNV-1a checksum. These are bundler-transformed deployed module sections, not guaranteed original source files or independent deployment inputs. The deployed bundle contains 53 module sections; 5 are now archived, so recovery is partial.

GitHub archive commits on `rusty-source-clean-review` include entrypoint `5ca0a028f308a0d79adcfc7ef865e9269138e228`, D1 repository module `ae26da6886597c058d31a1b6cd7ab36880add3dc`, and manifest `a64947da9c2c15c935c7bf9d9cdc7c53d4559dbf` (plus the three other recovered-module commits). This is source/evidence preservation only; no deployed Worker was changed.

### GitHub Actions evidence

The existing GitHub Actions workflow `Rusty review checks` ran successfully for source commit `cd8fec14a7c9a59cfc27df2cad9ca9a98fcb2a7e` (run ID `48423527327`). The job ran the full suite: **678 passed, 0 failed, 0 skipped**, then completed a Wrangler dry run. The dry run reported 630.85 KiB upload / 154.61 KiB gzip and resolved live D1, AI, live agent variables, and public actions enabled. It did not deploy. This run predates the later local 682-test result and the new archive commits; it is not CI evidence for the latest archive branch head or current deployed bundles.

### Unpushed local commit correction

The earlier local commits `f41aa6d` and `77a9992` were not published to the GitHub branch. A direct GitHub fetch of `77a9992` returned 404 (no commit found). The prior Vercel sandbox is stopped and no longer available, so these unpushed commits cannot currently be retrieved from that workspace. Their changes are documented in this file but must be reimplemented and tested on the GitHub source branch if still required. Do not claim those commits are safely preserved or deployed.

### Remaining release boundary

The current GitHub candidate source still differs from the recovered deployed modules. Recover the remaining 48 isolated v86 module sections, identify the correct original source/build relationship, reconcile the Wrangler configuration and Cron cadence, and run GitHub Actions tests on the reconciled branch. Keep the isolated Worker as the only deployment target for the first candidate build, with isolated D1/KV, public actions disabled and fixture-only network. Live Rusty remains off until its existing D1 expiry at 00:00 UTC on 11 December; the next official slot is 00:15 UTC. No manual reset, D1 write, Worker setting change or deployment was performed.

## Isolated v86 core-runtime archive expansion (2026-12-10, 13:10 UTC)

The Cloudflare-to-GitHub recovery archive now contains **9 of 53** deployed isolated v86 module sections (approximately 281,000 characters), including the isolated entrypoint, scheduler, runtime factory, heartbeat engine/scheduler, D1 heartbeat runtime/repository, Moltbook heartbeat platform and notification synchronizer. The archive manifest is `recovered/isolated-v86/README.md` on `rusty-source-clean-review`, latest manifest commit `ea85846f84f91195ecacfa90d85c4d98882cec9e`. Each recovered module was re-fetched from GitHub and verified against its extraction character count and FNV-1a checksum.

This gives us a preserved, auditable copy of the key deployed runtime sections to compare against the candidate source branch. It is still not the complete 53-module source tree and does not establish a reproducible build. Continue recovery of the remaining 44 sections, prioritising research, verification, AI writing and persistence dependencies before attempting a full source reconstruction. No Worker deployment or production resource changes were made.

## Fresh binding and KV-quota attribution check (2026-12-10)

Read-only Cloudflare settings inspection of the two authoritative Rusty Workers confirms:

- Live `rusty-balls-v1-staging-readonly`: bindings are AI, live D1, Moltbook agent ID/name/API-key secret, default submolt, live-test-mode and public-actions flags. **There is no KV namespace binding on the current live Worker.**
- Isolated `rusty-isolated-test-worker-20261209`: bindings are isolated D1, isolated test identity/configuration, public-actions flag, and one `TEST_KV` namespace (`f5d978ef948d4d09a92e8ef26c6a4c34)). It has no AI or Moltbook API-key binding.

Both Workers have Cloudflare Observability enabled, with persisted invocation logs and traces at 100% head sampling. This confirms the telemetry path is configured; the CPU data above was obtained from the Workers Observability telemetry API.

**KV quota attribution remains unresolved, but the live Rusty Worker itself has no KV binding in its current settings.** The isolated Worker has a test-only KV binding. Therefore, the 1,000-put daily limit email cannot be attributed to the current live Worker from its present bindings. It may refer to another historical/test Worker or another namespace in the account; do not assume it is the active live Rusty runtime. No namespace counters or unrelated Workers were inspected or changed during this check. Before any migration, identify the exact namespace and producer from the email/usage evidence. No KV writes, deletes, namespace edits or live Worker changes were performed.

### Further isolated source recovery

Additional small isolated v86 modules have been archived on `rusty-source-clean-review`:

- `src/domain/limits.js`, `comment-policy.js`, `jobs.js`, `public-actions.js`, `time.js`, `post-slots.js`, `heartbeat.js`
- `src/content/inspiration-library.js`, `idea-bank.js`
- `src/application/priority.js`

The archived files retain the deployed module-section text and are evidence artifacts, not clean original sources. Some archive writes committed before a GitHub branch conflict interrupted a multi-file batch; the files listed above were individually checked as present except the final `idea-bank.js` write, which failed and remains pending. The 80 KB `idea-cards.js` and other larger modules remain to recover. No deployment has been attempted.

## KV quota investigation narrowed to retired importer binding (2026-12-10)

A read-only settings check of the known retired Rusty Workers found one additional historical KV binding:

- `rustybollocks-moltbook-agent-rebuilt-staging` (previously tagged `retired-not-live`) has a KV binding named `V3_LEGACY_IMPORT` to namespace `433118cd75804ba290d6411138a418fd`.
- The old `rustybollocks-moltbook-agent` has D1 only, no KV binding.
- `rustybollocks-moltbook-agent-rebuilt-recovery-staging` has no KV or D1 binding in its current settings.
- `rustybollocks-ai-agent-candidate-test` has D1 only.

Together with the earlier finding that the current live Worker has no KV binding and isolated v86 has only its test KV namespace, the retired V3 legacy importer is now a plausible source of the KV put quota email. This is **not yet proven**: no KV usage counters or producer logs have been attributed to namespace `433118cd75804ba290d6411138a418fd`. The namespace and Worker remain untouched. The next safe step is to inspect read-only KV usage/analytics for that exact namespace and its retired Worker activity, not to delete or alter it.

## Isolated v86 archive expanded to core departments (2026-12-10, 13:15 UTC)

The deployed isolated v86 archive now contains **14 of 53 module sections**, approximately 432,000 characters. In addition to the previously listed core runtime files, the archive now includes the AI writing service, D1 research repository, Moltbook research sources, research cycle and Moltbook verification handler. All 14 archived files were fetched back from GitHub and verified against their recorded character lengths and FNV-1a checksums. Updated manifest commit on `rusty-source-clean-review`: `bcd2198ed0626fc43a3e6d236487032d155e7c72`.

This is enough to preserve most high-value runtime/department modules for comparison, but 39 module sections remain unarchived. Keep the source-recovery gate open; no candidate build is reproducible yet. Continue to use only Cloudflare for deployed runtime inspection and GitHub for source/evidence work. No Vercel workspace is being used.

## Isolated v86 archive progress — 33/53 modules (2026-12-10)

Continued recovery from the deployed Cloudflare v86 bundle added three research modules to the GitHub archive branch `rusty-source-clean-review`:

- `src/research/d1-community-action-budget.js` (7,409 characters; commit `ba67fe168ae69f6217408d3ea33ce802f0ec854d`)
- `src/research/d1-research-repository.js` (6,881 characters; committed and confirmed present after the GitHub API returned an ambiguous 422 response)
- `src/research/rss-reader.js` (7,193 characters; commit `08d680857f026ab05a28b156be47367eaccd555e`)

The archive manifest now records 33 of 53 module sections. The attempted extraction of `src/content/moltbook-comment-draft.js` did not return a usable response and was not committed. The complete archive remains incomplete and cannot yet be used to reproduce or deploy v86.

The KV investigation now points to the retired `rustybollocks-moltbook-agent-rebuilt-staging` legacy importer as one plausible source because it alone among the sampled retired Rusty Workers has the `V3_LEGACY_IMPORT` KV namespace binding. This is still unproven without namespace-level usage attribution. Current live Rusty has no KV binding. Do not change or delete the legacy namespace until usage evidence is confirmed.

## Isolated v86 source recovery extended to 38/53 (2026-12-10)

Five further deployed bundle modules were recovered directly from Cloudflare and committed to `rusty-source-clean-review`: `src/content/idea-bank.js`, `src/content/moltbook-comment-draft.js`, `src/domain/resource-ledger.js`, `src/content/inspiration-context.js`, and `src/content/moltbook-performance-guidance.js`. The archive README lists exact file paths, lengths and commit references. This raises the recovered total to 38 of 53 modules. The remaining 15 modules include the largest runtime and content components, so source/build reconciliation is not complete.

The recovered files are deployed bundler module sections. They preserve the code currently in Cloudflare but may differ from original authored source due to bundling/transforms. They are not yet a buildable source tree. Do not deploy them or assume that the candidate branch is equivalent to deployed v86.

## KV quota investigation: current live Rusty ruled out; retired test runners are candidates (2026-12-10)

A read-only inventory of all 52 Workers whose names begin with Rusty found KV bindings on 15 Workers total. The current live Worker has **no KV binding**. The isolated test Worker has only `TEST_KV`. The remaining 13 KV-bound Workers are tagged `retired-not-live` and have no Cron triggers in their current settings. This is a much stronger explanation for the quota email being associated with historical test infrastructure rather than the active Moltbook-connected Rusty, although it does not by itself prove which namespace exhausted the daily quota.

The strongest code-level write candidates among those retired test Workers are:

- `rusty-readback-real-do-test`: `READBACK_KV` namespace `9af3cd59529b40dba407e5fab52e8dac`; deployed bundle contains 15 explicit `READBACK_KV.put` call sites and 26 `READBACK_KV.get` call sites.
- `rusty-ai-recovery-real-do-test`: shared `RESULTS` namespace `4fa324e302644d85951ca60da3a4ea52` and `MEMORY` namespace `3cf238dba90a4552a7ac352b1dadd5b5`; deployed bundle contains 2 `RESULTS.put` and 6 `MEMORY.put` call sites.
- `rusty-ai-caller-regression-runner-20261127`, `rusty-ai-failure-orchestrator-20261127`, `rusty-ai-recovery-missing-record-runner-20261127`, `rusty-ai-recovery-review-check-20261127`, `rusty-ai-test-caller-a-20261127`, `rusty-v126-isolation-runner-20261128`, and `rusty-v133-full-suite-runner-20261128` also contain explicit `RESULTS.put` call sites against shared namespace `4fa324e302644d85951ca60da3a4ea52`.
- `rusty-regression-harness-20261123`, `rusty-rollback-compat-test-20261128`, and `rusty-rollback-lab-20261128` contain `MEMORY.put` call sites in retired test code.
- The retired `rustybollocks-moltbook-agent-rebuilt-staging` V3 legacy importer has the `V3_LEGACY_IMPORT` KV binding but its deployed bundle has no `put` call sites; it uses `V3_LEGACY_IMPORT.get` only. It has no Cron trigger. It is therefore not the strongest put-quota candidate.

A seven-day Workers Observability query for five of the larger retired test workers showed historical request activity on 3–6 December and no aggregated events in the later 7–10 December intervals. The raw events included read-only audit requests to `rusty-ai-recovery-real-do-test`, which returned safe refusal/500 responses when live read-only bindings were unavailable; this confirms that at least some old test endpoints were publicly reachable and being requested during that earlier period. It does not prove KV puts were executed or that those requests caused the quota email.

**Conclusion:** stop treating the current live Rusty Worker as the KV writer; its binding inventory rules that out. The likely origin is one or more historical test runners using shared KV result/memory namespaces, with `rusty-readback-real-do-test` and the AI regression/recovery runners the first candidates to attribute. No Worker was disabled, no KV namespace was altered, and no data was deleted. Next safe action is namespace-specific usage attribution from Cloudflare billing/analytics or the exact quota email's namespace reference; then, if confirmed, disable or retire the offending test writer through a controlled change. Do not touch the live Worker as a supposed KV fix.

## Live v58 production-baseline archive (2026-12-10, 13:20 UTC)

The production live Worker bundle is now being recovered separately from the isolated test build. Thirteen key modules from live Worker `rusty-balls-v1-staging-readonly`, version 58 (`baf7a935-f8ac-4ea4-a3ee-2a02e8459b1d`), have been archived in GitHub branch `rusty-source-clean-review` under `recovered/live-v58/`. The manifest is `recovered/live-v58/README.md`; it records exact deployed version, deployment ID, Cron cadence, module lengths and FNV-1a checksums. All 13 archived files were re-fetched from GitHub and verified against the extraction manifest.

The recovered live set covers the Worker entrypoint, scheduled handler, runtime factory, heartbeat engine/scheduler, D1 heartbeat runtime/repository, notification synchronizer, AI writing service, verification handler, D1 research repository, Moltbook research sources and research cycle. The remaining 40 of 53 module sections still need recovery.

Six selected source files on the GitHub candidate branch were compared with the corresponding live-v58 archived bundle sections. None are byte-identical. This is expected to include bundler transformation differences, so byte mismatch alone is not evidence of a functional mismatch; semantic comparisons must use the recovered code and known configuration values. The earlier source-to-source comparison still identifies 18 of 53 modules needing reconciliation in the offline candidate. Do not deploy the candidate based on byte hashes or test results alone.

The live-v58 archive is the current production baseline evidence. The isolated-v86 archive remains a separate test artifact with its fixture-only entrypoint. Keep the two recovery trees distinct and do not deploy either archive file directly. No live Worker or D1 changes were made.

### Archive inventory correction (2026-12-10)

The two previously pending deployed modules `src/content/idea-bank.js` and `src/content/moltbook-comment-draft.js` were recovered successfully after retrying with smaller extraction chunks. The isolated v86 GitHub evidence archive is now **40 of 53 modules**, not 38. The README on `rusty-source-clean-review` has been corrected. The 13 remaining module sections still include several large runtime and content files, so this remains a partial archive, not a deployable build.

## Live v58 deployed-module recovery complete (2026-12-10, 13:30 UTC)

**The complete 53-module section set from live production Worker v58 is now archived in GitHub.** The production Worker is `rusty-balls-v1-staging-readonly`, version `baf7a935-f8ac-4ea4-a3ee-2a02e8459b1d`. All 53 module sections were extracted from Cloudflare's read-only content endpoint and saved under `recovered/live-v58/` on branch `rusty-source-clean-review`. Total extracted module text: 719,931 characters.

Manifest: `recovered/live-v58/MODULE-MANIFEST.json`; overview: `recovered/live-v58/README.md`. The archive was then re-fetched file-by-file from GitHub in three batches: **53/53 files passed length and FNV-1a checksum checks; zero mismatches**. This preserves every module section from the deployed bundle. The archive remains bundler-transformed output, not original source files, complete deployment payload, or a reproducible build. Do not deploy archive files directly.

This is the production baseline recovery milestone. The remaining engineering work is semantic reconciliation of these 53 deployed modules against the GitHub candidate source, restoring missing changes and preserving intentional improvements, then validating with GitHub Actions. The isolated v86 archive remains separate and currently contains 14/53 modules; no need to confuse its fixture-only wrapper with live production entrypoint.

No Cloudflare Worker, Cron schedule, live D1, KV, secret, or public-action setting was modified. Live operation mode remains `off` until its existing expiry at 00:00 UTC on 11 December; next official slot remains 00:15 UTC.

## Version-filtered CPU telemetry refresh (2026-12-10, 13:30 UTC)

A fresh Cloudflare Workers Observability query was run over the preceding 24 hours against the cloudflare-workers dataset, then filtered by exact Worker service name and exact deployed script-version ID. This corrects the earlier broad-window aggregate, which mixed older deployments with the current versions and must not be used as the current-version CPU summary.

**Live Rusty — version 58** (baf7a935-f8ac-4ea4-a3ee-2a02e8459b1d): seven scheduled invocations since deployment, CPU **10, 14, 5, 11, 10, 10, 10 ms**. Mean **10.0 ms**, median **10 ms**, maximum **14 ms**. All seven corresponding scheduler logs show action=stay-off, ran=false, and zero public writes. This is still idle/off-path evidence, not active-workload CPU.

**Isolated Rusty — version 86** (99215a3d-8b91-4080-9688-57a240168eb7): seven scheduled invocations, CPU **5, 8, 7, 6, 19, 7, 8 ms**. Mean **8.57 ms**, median **7 ms**, maximum **19 ms**. The 19 ms outlier occurred at 11:15:09 UTC; the six other samples were 5–8 ms. This is the isolated fixture/test runtime, not a production-equivalent Moltbook workload.

**Important correction to prior telemetry:** an earlier aggregate grouped all events for the Worker name over 24 hours and reported averages/maxima in the 100–500 ms range. The raw event inspection shows those rows came from older deployed versions (including versions before the current v58/v86), and the same query also mixed an earlier */15 * * * * schedule. Those historical aggregate values are not attributable to current versions. Use exact version-filtered raw scheduled events for current CPU decisions.

**CPU gate:** not passed. Current live v58 has two of seven idle invocations above 10 ms (11 and 14 ms); isolated v86 has one of seven above 10 ms (19 ms). No active live-workload CPU sample exists because the live operation-mode marker is still off and every current v58 scheduled run reports stay-off. No configuration, D1 state, deployment or public action was changed during this telemetry refresh.

**Next:** inspect the exact trace for the isolated 19 ms v86 run; continue version-filtered sampling; verify live natural heartbeat after the scheduled off-marker expiry; only then measure active live CPU. Keep the CPU preflight candidate offline until its source and deployed-wrapper provenance are reconciled.

## Isolated v86 19 ms trace re-check (2026-12-10, 13:32 UTC)

The exact 11:15:07 UTC scheduled invocation was re-queried by trace ID c3eeffeafeb81b27c1516c91b5093de8. It is confirmed as version 86, outcome ok, CPU 19 ms, wall time 1,527 ms, with eight spans total (one scheduled root plus seven D1 spans). The D1 spans comprise five SELECTs, one UPDATE to the operation_mode singleton, and one INSERT ... ON CONFLICT DO NOTHING for a heartbeat_event. Individual D1 SQL durations were approximately 0.12–1.64 ms; the combined SQL execution time is far below the 19 ms CPU total. Therefore D1 SQL duration alone does not explain the CPU outlier. The trace does not expose scheduler-step JS CPU attribution, so the precise cause remains unknown. No test DB write was initiated by this inspection; the INSERT/UPDATE were recorded historical operations within the already completed invocation.

Next diagnostic: compare a new isolated scheduled trace with the same v86 code and no state transition against a trace with operation-mode transition, and instrument step boundaries in a future isolated-only build once source provenance is reconciled. Do not change live production or promote the current candidate based on this trace alone.

## Live D1 state re-check and offline workspace recovery blocker (2026-12-10, 13:35 UTC)

A read-only query of the live D1 database confirms the latest saved live heartbeat is `rusty-normal-20261210034500000`, started 03:45:48 UTC and stopped 03:46:00 UTC with status `allowance-exhausted`. Its report shows `aiVerificationChecks` used 662.766 against workingLimit 540, status exhausted; other major AI buckets remained available, including aiNeurons with 5,706.37 remaining and notification replies with 1,373.13 remaining. The report therefore directly supports the resource-specific exhaustion issue: verification exhausted while other budgets were available. At 03:46 Rusty checked notifications and saw 19 items, but the report confirms zero public actions confirmed and zero posts/comments/replies/follows confirmed. Do not describe this as the live Worker being stopped by a manually-set off marker; the saved heartbeat evidence identifies allowance-exhausted as the stop reason. No heartbeat report newer than 03:45 is present in the queried report set at this check; five post slots remain queued for later local-time slots. No D1 writes were performed.

Offline workspace recovery: the original Vercel sandbox session `sbx_G716KPnAkbOGMUTp8hLqjRj3KIC1` timed out. Its latest automatic snapshot exists (`snap_h18q7tARW0rtSuhAoTihFTDlnMVy`), but restoring it failed with HTTP 402 because the Vercel Hobby plan exceeded snapshot storage quota. File reads from the stopped session return HTTP 410. No snapshots were deleted and no billing/plan settings changed. GitHub `rusty-engineering-record` is documentation-only and does not contain the executable offline source. Offline candidate source and the 679-test run therefore remain un-recoverable from this session until the owner resolves snapshot storage or supplies/reconnects the source repository. Do not claim the offline CPU-preflight code is currently available to edit or deploy.

## Source recovery and GitHub migration — 2026-12-10 (supersedes earlier recovery blocker)

The persistent Vercel Drive `rusty-final-v1-source-20261207-a` was located and mounted read-only. It contains the complete source workspace; the earlier assumption that the source was unavailable because the sandbox snapshot omitted `/workspace` was incorrect. The complete tree is on local branch `rusty-cpu-preflight`, commit `f858376`, with 57 source files and 67 test files. The working tree was clean.

A fresh `npm test` run against that complete tree passed **687 tests, 0 failures, 0 skipped**. This is the authoritative current offline source-suite result. The earlier 647/669 result came from an incomplete reconstruction that combined the current bundle source map with an older archive-check test tree; it is superseded and must not be used as the current status.

The two previously local-only commits were published to GitHub. The verified branch is [`rusty-cpu-preflight-20261210`](https://github.com/neillwilliammartin-web/rusty-engineering-record/tree/rusty-cpu-preflight-20261210), head `f85837601b12dba7974d06efb38a649e7a0c837c`. It includes the current source, tests, and the two commits: `ce576c2` (live v58 reconciliation / allowance-hold isolation) and `f858376` (D1 preflight for off-mode Cron). The branch is for review; it has not been merged into main or deployed.

Two Wrangler dry-run builds succeeded:
- Production config: 725.48 KiB upload (176.03 KiB gzip), with live D1 and AI bindings, live agent identity, live mode false, and public actions true. This was a dry-run only. It is not deployment approval; the live Cron/config reconciliation remains a release gate.
- Isolated test config: 708.27 KiB upload (172.42 KiB gzip), with isolated D1 and TEST_KV bindings, zero-UUID test identity, and public actions false. This was a dry-run only.

No Cloudflare Worker, D1 database, KV namespace, secret, route, schedule, or public Moltbook action was changed. The live operation-mode state was not reset. The 687 offline tests do not close the outstanding real CPU, full-day AI-usage, 24-hour integrated-runtime, retired-verification, public-action, or writing-route evidence gates.

**Hosting direction:** GitHub is now the source-control/review home; Cloudflare Workers and D1 remain the runtime/state platform. Vercel was used temporarily to recover and publish the existing source. Retire Vercel only after the GitHub branch and Cloudflare deployment workflow are independently verified end to end.

## Wrangler schedule reconciliation follow-up — 2026-12-10

The candidate config mismatch identified earlier has now been corrected on the GitHub review branch `rusty-cpu-preflight-20261210`:

- `wrangler.production-live.jsonc` now declares the deployed live cadence `15,45 * * * *` instead of `*/15 * * * *`.
- `wrangler.isolated-test.jsonc` now explicitly declares the same two-per-hour Cron cadence, while retaining isolated D1, TEST_KV, the zero-UUID test identity, and `RUSTY_PUBLIC_ACTIONS_ENABLED=false`.
- `tests/worker/deployment-config.test.js` now checks the live cadence and asserts the isolated config remains isolated and public actions stay disabled.
- Updated full suite: **688 passed, 0 failed, 0 skipped**; `git diff --check` passed.
- Both production and isolated Wrangler dry-run builds succeeded again after the change.

This closes the Cron-expression mismatch in the candidate configs only. The production config still points to the live D1 and has public actions enabled; it is not a safe isolated deployment target. No deployment was run and no live Cloudflare setting changed. The isolated config remains the only candidate target for safe validation, subject to source/wrapper review and the CPU/allowance gates.

## GitHub Actions migration path — 2026-12-10

A Vercel-independent isolated deployment workflow has been added to the review branch at `.github/workflows/deploy-isolated.yml`. It is manual-only, restricted to branch `rusty-cpu-preflight-20261210`, requires the exact confirmation input `DEPLOY-ISOLATED`, runs `npm ci`, all tests and a Wrangler dry-run, and then deploys only `wrangler.isolated-test.jsonc`. It cannot deploy the live Worker.

The workflow requires the GitHub Actions secret `CLOUDFLARE_API_TOKEN`. No token has been generated or stored by ChatGPT, and the workflow has not been triggered. The owner must add a suitably scoped Cloudflare token before the workflow can run. No live deployment or Cloudflare setting change has occurred.

The workflow file is also present on `main` because GitHub requires a `workflow_dispatch` workflow to exist on the default branch. Its job guard still restricts execution to the source review branch and the exact confirmation input; there are no automatic push/PR deployment triggers. It remains blocked until the owner adds the `CLOUDFLARE_API_TOKEN` Actions secret.

## Final migration checkpoint — 2026-12-10

Final GitHub review branch pointer: `rusty-cpu-preflight-20261210` at `e5c13a302a9d43ff9811d48a387d45262af0930a` (source/config code commit `809c432`, plus recovery and workflow documentation). The branch contains the current source, tests, corrected Wrangler configs, recovery evidence, and the manual isolated-only workflow. The workflow is also on `main` so GitHub exposes its manual trigger; it remains guarded to the review branch and exact confirmation string.

The temporary Vercel recovery sandboxes have been stopped to release compute. The persistent source drive and recovery snapshots were preserved; none were deleted. Vercel is no longer needed for ordinary Rusty source editing or future deployment orchestration. GitHub Actions + Cloudflare is the intended path, pending the owner adding `CLOUDFLARE_API_TOKEN` and a successful isolated workflow run.

## GitHub CI proof — 2026-12-10 14:44 UTC

The recovered source has now been integrated onto a normal mainline-based draft PR: [PR #1 — Integrate recovered Rusty source for review](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1). This avoids the unrelated Git histories between the original source branch and engineering-record `main`. The PR is **draft and unmerged**; no production release is implied.

A GitHub Actions CI run completed successfully on the PR merge ref:
- Run: [48571447552](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48571447552)
- `npm ci`: passed; 0 npm audit vulnerabilities reported.
- Full test suite: **688 passed, 0 failed, 0 skipped**.
- Production Wrangler dry-run: passed; 725.48 KiB upload (176.03 KiB gzip); bindings shown include the live D1 and AI and `RUSTY_PUBLIC_ACTIONS_ENABLED=true`. Dry-run exited without deploying.
- Isolated Wrangler dry-run: passed; 708.27 KiB upload (172.42 KiB gzip); bindings shown include isolated D1, TEST_KV, zero-UUID test identity and `RUSTY_PUBLIC_ACTIONS_ENABLED=false`. Dry-run exited without deploying.
- GitHub Actions job completed with conclusion `success`.

The isolated deployment workflow remains manual-only and has now been updated to require branch `rusty-source-integrated-20261210` plus the exact `DEPLOY-ISOLATED` input. It deploys only `wrangler.isolated-test.jsonc`; no automatic deployment trigger exists. It still requires the owner to add the `CLOUDFLARE_API_TOKEN` Actions secret.

No Cloudflare Worker deployment, D1/KV write, secret change, or Moltbook public action occurred. The live Worker remains untouched. The 688 CI tests and dry-runs do not close the real CPU, full-day AI usage, integrated 24-hour runtime, retired verification, public-action or writing-route evidence gates.

## Isolated scheduled-handler fix and latest CI — 2026-12-10 14:49 UTC

The isolated candidate initially lacked a scheduled export despite declaring a Cron trigger. This was corrected before deployment: `src/worker/isolated-test-entry.js` now exports `scheduled`, delegates to the shared scheduled handler, and applies the D1-only off-mode preflight before creating the isolated runtime. Its runtime uses the fake AI adapter, outbound-fetch blocker, isolated D1/TEST_KV and public-actions=false.

A new regression test executes the isolated scheduled entrypoint against a future off-mode D1 marker and verifies `stay-off`, zero runtime steps and zero public writes.

Latest CI: [run 48572339753](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48572339753) completed successfully:
- **689 tests passed, 0 failed, 0 skipped**.
- Production dry-run passed (725.48 KiB / 176.03 KiB gzip).
- Isolated dry-run passed (733.62 KiB / 178.09 KiB gzip), showing isolated D1, TEST_KV and public-actions=false.
- No Worker deployment or live D1/KV mutation occurred.

Draft PR [#1](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1) is now mergeable but remains intentionally unmerged. The isolated deployment workflow is manual-only, restricted to `rusty-source-integrated-20261210` and `DEPLOY-ISOLATED`; it requires the owner to add `CLOUDFLARE_API_TOKEN`. Actual scheduled CPU performance remains unproven until the isolated candidate is deployed and measured.

## Isolated scheduled preflight correction and latest CI — 2026-12-10 14:50 UTC

Code review found the isolated test entrypoint did not previously export a scheduled handler. This is now corrected on `rusty-source-integrated-20261210`: it wires `createWorker({ createRuntime: testRuntime, preflight: readOperationModePreflight })` and exports `scheduled` to the isolated Worker. The runtime factory retains a blocked outbound-fetch adapter and test-only identity; the isolated Wrangler config retains isolated D1 + TEST_KV and `RUSTY_PUBLIC_ACTIONS_ENABLED=false`.

A regression test calls the scheduled entrypoint with a D1 fixture containing an unexpired off-mode marker and proves the preflight returns `stay-off`, `preflight=true`, zero runtime steps and zero public writes. It also verifies the exact D1-only SELECT. This is a deterministic unit proof, not a Cloudflare CPU measurement.

Latest GitHub CI run [48572357202](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48572357202) passed on commit `3a0b440e3bec3693c47186e774c64bd7bcc179db`: **689 tests passed, 0 failed, 0 skipped**, `npm ci` reported zero vulnerabilities, production dry-run succeeded (725.48 KiB / 176.03 KiB gzip), and isolated dry-run succeeded (733.62 KiB / 178.09 KiB gzip). Logs confirm production config binds live D1 and public actions true, while isolated config binds isolated D1 + TEST_KV and public actions false. Both builds exited in dry-run mode; no deploy.

Read-only Cloudflare checks at approximately 14:50 UTC confirm no new Worker deployments: live remains version `baf7a935-f8ac-4ea4-a3ee-2a02e8459b1d` (deployment 09:47:58Z), isolated remains version `99215a3d-8b91-4080-9688-57a240168eb7` (deployment 09:58:52Z). Exact-version observability query found no scheduled invocation events for either version between 13:30 and 14:55 UTC. Live D1's latest heartbeat remains the 03:45 UTC `allowance-exhausted` record. Thus actual scheduled CPU and resumed live heartbeats remain unproven; do not infer that the preflight is deployed.

The isolated deployment is still blocked by the owner-supplied GitHub Actions secret `CLOUDFLARE_API_TOKEN` and manual `DEPLOY-ISOLATED` workflow dispatch. No secret was accessed, created or changed. No live Worker, D1/KV state or Moltbook public activity was changed.

## Isolated observability and final current-head CI — 2026-12-10 14:51 UTC

The isolated Wrangler config now enables full Cloudflare observability (logs, traces and issues; head sampling 100%, query strings redacted), matching the live monitoring configuration. A regression test asserts the isolated observability configuration so it cannot silently disappear from later releases. This is necessary to measure CPU on the first actual isolated scheduled invocations.

Current branch head: `7d0cc6c7ec679ac41134c8a4cf0f0b721a87cb01`. GitHub Actions run [48572736355](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48572736355) completed successfully on this exact head: **689 passed, 0 failed, 0 skipped**; production dry-run and isolated dry-run both passed. Logs confirm the production build is explicitly dry-run with live D1/public-actions=true, and isolated build is explicitly dry-run with isolated D1 + TEST_KV/public-actions=false. No deployment occurred.

The current draft PR remains open and unmerged. The isolated deployment workflow is manual-only, branch-guarded and deploys only the isolated config. The required owner-supplied `CLOUDFLARE_API_TOKEN` Actions secret is still a prerequisite. No production changes or public actions were performed.

## Exact deployed-version CPU telemetry refresh — 2026-12-10 14:55 UTC

Corrected the observability filter to use the actual schema field `$workers.scriptVersion.id` (not `$metadata.version`). Exact-version scheduled events are now confirmed for the deployed Worker versions over the latest 24-hour window ending 14:53:57 UTC.

**Isolated deployed Worker v86** — `rusty-isolated-test-worker-20261209`, version `99215a3d-8b91-4080-9688-57a240168eb7`:
- 10 scheduled invocations, all outcome `ok`.
- CPU ms: 7, 9, 6, 5, 8, 7, 6, 19, 7, 8.
- Mean 8.2 ms; median 7 ms; max 19 ms; one sample above 10 ms.
- Wall time range 147–1,527 ms.
- 19 ms outlier at 11:15:09 UTC; trace `c3eeffeafeb81b27c1516c91b5093de8`. Prior trace inspection showed seven D1 spans with each SQL operation 0.12–1.64 ms; D1 SQL duration does not account for 19 ms CPU. Exact JS/runtime cause remains unproven.

**Live deployed Worker v58** — `rusty-balls-v1-staging-readonly`, version `baf7a935-f8ac-4ea4-a3ee-2a02e8459b1d`:
- 10 scheduled invocations, all outcome `ok`.
- CPU ms: 8, 6, 8, 10, 14, 5, 11, 10, 10, 10.
- Mean 9.2 ms; median 10 ms; max 14 ms; two samples above 10 ms and four exactly 10 ms.
- The 14:45 UTC scheduler log records `action=stay-off`, `ran=false`, zero public writes. This is not active workload evidence.

These are genuine Cloudflare scheduled-event CPU measurements for the deployed versions, but **neither CPU gate passes**: isolated has a 19 ms outlier; live has 11/14 ms overruns. Isolated v86 is the existing deployed test Worker, not the latest GitHub candidate commit. The new candidate branch has passed CI/dry-run but has not been deployed; its scheduled CPU remains unmeasured.

A read-only isolated-D1 query returned heartbeat-report rows with inconsistent/future timestamps (e.g. scheduled/created time later than payload update/finish time). Do not use those D1 rows as proof of new runtime heartbeat execution; use Cloudflare telemetry events as the authoritative invocation evidence.

Current GitHub source branch head `159bba96660578d82230dc21dd955cd17083ffc1` has two successful CI runs, including [48573474156](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48573474156): **690 passed, 0 failed, 0 skipped**, production dry-run and isolated dry-run passed. A second run on the same head also completed successfully. PR #1 remains draft and unmerged.

No Worker deployment, D1/KV write, secret change or Moltbook action was performed during this refresh.

## Cron replay ID and isolated observability fixes — 2026-12-10 14:54 UTC

Read-only inspection of isolated D1 showed its operation mode is `paused` after a recorded `heartbeat event ID conflict`. The scheduled handler previously derived worker-run IDs only from the Cron `scheduledTime`; a repeated delivery of the same scheduled event could reuse event IDs with changed event payloads. The candidate now adds a per-execution UUID to each worker-run ID while retaining scheduled time and step number. A regression test calls the same controller twice and verifies distinct IDs. This addresses the plausible collision mechanism; the exact historical conflicting payload is not proven.

The isolated Wrangler config now explicitly keeps observability, invocation logs, traces and issues enabled, and redacts query strings. The isolated scheduled entrypoint and D1 off-mode preflight are also wired.

Latest CI: [run 48573474156](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48573474156) passed:
- **690 tests passed, 0 failed, 0 skipped**.
- Production dry-run: 725.54 KiB / 176.05 KiB gzip.
- Isolated dry-run: 733.68 KiB / 178.11 KiB gzip.
- Isolated D1/TEST_KV and public-actions=false confirmed.

Draft PR #1 remains unmerged and mergeable. The isolated D1 paused state was not changed. No Worker deployment or live D1/KV write occurred. Actual scheduled CPU performance still requires the isolated deployment and version-filtered telemetry.

## Final branch and PR pointer — 2026-12-10 14:55 UTC

The source review branch is `rusty-source-integrated-20261210`, current head `72bd7d80edf4ddfadde8001a6523d3b5162cb84d`. Draft PR #1 is open, mergeable and unmerged. The latest code/test CI commit `159bba96660578d82230dc21dd955cd17083ffc1` passed run 48573474156 (690/690 tests plus both dry-runs); commits after that CI run only update review/status documentation.

The manual isolated deployment workflow is available from the default branch and guarded to this source branch plus the exact `DEPLOY-ISOLATED` confirmation. The remaining owner action is to add the scoped `CLOUDFLARE_API_TOKEN` GitHub Actions secret. No deployment has been triggered.

## CPU phase instrumentation added; latest CI — 2026-12-10 14:57 UTC

Added isolated-only scheduled phase timing to the candidate entrypoint. Each invocation now emits one structured log with durations for:
- D1 operation-mode preflight;
- isolated runtime construction;
- each scheduled heartbeat step.

The timings are collected per scheduled invocation and emitted together through the existing scheduler completion log, avoiding a separate log write for every phase. A deterministic test injects a small fake runtime and proves all three timing phases are emitted in order with finite non-negative durations.

Current source branch head: `328070e8060555ec84acbdf9a8d2e4e71c73140b`. GitHub Actions run [48573953477](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48573953477) passed: **691 tests passed, 0 failed, 0 skipped**; production and isolated Wrangler dry-runs passed. The isolated build size is 735.39 KiB (178.43 KiB gzip). The dry-run output confirms isolated D1 + TEST_KV and public actions false. Production dry-run still shows live D1/public-actions=true, but exits in dry-run mode; it did not deploy.

Latest real Cloudflare scheduled CPU evidence remains:
- Existing deployed isolated v86: mean 8.2 ms, median 7 ms, max 19 ms, one of ten over 10 ms.
- Live v58: mean 9.2 ms, median 10 ms, max 14 ms, two of ten over 10 ms. Its scheduled logs are stay-off with zero public writes.
The instrumented source is not deployed yet, so it has no CPU measurements. The 19 ms cause remains unknown; next isolated deployment should make phase timings available.

No Cloudflare deployment, D1/KV write, secret change or Moltbook action was performed. PR #1 remains draft and unmerged.

## Isolated validation deployment and no-send reporting — 2026-12-10 20:09 UTC

**GitHub-to-Cloudflare deployment path**
- GitHub Actions run [48635598327](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48635598327) completed successfully. Its job steps confirm that the full test step, isolated Wrangler dry-run, and **Deploy isolated Worker only** step all completed successfully.
- Read-only Cloudflare deployment inventory confirms the isolated Worker now runs version `de069389-a874-4cf7-bbe3-35d80a35e4e0`, deployed at 20:04:48.910 UTC.
- The live Worker was not changed: it remains version `baf7a935-f8ac-4ea4-a3ee-2a02e8459b1d`, with Cron `15,45 * * * *`, live D1 and public actions enabled. No live deployment or setting change occurred.

**Isolation readback**
- The isolated Worker is bound to its separate D1 database `beef045c-1d5a-416d-b76b-0468a1065167` and separate test KV namespace `f5d978ef948d4d09a92e8ef26c6a4c34`.
- It uses the zero-UUID test identity, `RUSTY_PUBLIC_ACTIONS_ENABLED=false`, `RUSTY_ISOLATED_NO_NETWORK=true`, and the two-per-hour Cron `15,45 * * * *`.
- Cloudflare observability, invocation logs and traces remain enabled with query-string redaction.
- These settings provide strong configuration evidence of isolation. They do not, by themselves, prove that every diagnostic counter is labelled correctly.

**Latest-version telemetry**
- A read-only exact-version query for isolated version `de069389-a874-4cf7-bbe3-35d80a35e4e0` from 19:00 to 20:09 UTC found two HTTP fetch events: `/self-test` at 16 ms CPU and `/health` at 1 ms CPU. Both returned successfully.
- No scheduled invocation of this new version was present in that query window. Therefore these HTTP measurements are not Cron CPU evidence. The first post-deployment scheduled invocation must be measured separately.
- The deployed bundle contains the no-send branch: when the public-action transport is disabled, it records `public-actions-disabled-before-network`, avoids public readback and classifies the action as not visible rather than uncertain.
- The isolated `/self-test` route also deliberately calls the platform submit adapter to prove that the disabled-action guard rejects it. That is a blocked test attempt, not evidence of a network request or public Moltbook write. The previous diagnostic's “one public write” counter may therefore have been counting an attempted/blocked call; the counter's corrected display still needs to be verified with a fresh, safe report. Do not label it a confirmed public write.
- The 137 ms CPU observation from the earlier 19:45 diagnostic remains a valid finding for that earlier candidate/version and is not superseded by the two HTTP measurements above. The new version's scheduled CPU remains unmeasured.

**Next checks**
1. Read the next natural isolated Cron event for version `de069389-a874-4cf7-bbe3-35d80a35e4e0`; capture exact CPU, phase timings, outcome and any D1 spans.
2. Verify the public-write counter after the no-send reporting fix using the existing safe diagnostics only; confirm outbound non-GET attempts remain blocked and no Moltbook write occurred.
3. Continue reducing CPU without weakening isolation or changing the live Worker.
4. Keep the live Worker, live D1, schedule, secrets and Moltbook activity untouched. No production promotion is authorised by this checkpoint.

**Status remains IN PROGRESS — NOT READY FOR LIVE DEPLOYMENT.**

## Public-write counter root-cause audit — 2026-12-10 20:15 UTC

A deeper inspection of the **deployed isolated Worker bundle** found the remaining counter defect. The main heartbeat engine already treats both `not-sent` and `disabled` as not attempted. However, the separate community-action executor still used:

```js
const attempted = transportOutcome !== 'not-sent' || resolution.state === 'visible';
```

That expression incorrectly treats `disabled` as an attempt, so a guarded submit call can still be reported as one public write even though the public-action adapter rejects it before network access. This explains the earlier one-write diagnostic without establishing that anything was posted to Moltbook.

**Fix staged on the draft source-review branch only**
- Updated `src/application/community-action-executor.js` so a known `disabled` transport skips public readback and is counted as zero attempted/public writes.
- Added `tests/application/community-action-executor-disabled.test.js`, asserting disabled submit is not sent, no readback is attempted, the reservation is released, and `publicWrites=0`.
- Source commit: `6c9e531924fe0aa07898cb9e4ad293cf41f9c12e`.
- Regression-test commit / current PR #1 head: `061f8a1ee00e9637b8a671a80166601aae227f60`.
- PR #1 remains draft and unmerged. No CI run for this new head was returned by GitHub Actions at the time of this note; the new test is **not yet verified as passing**.
- The fix has **not** been deployed to Cloudflare. The currently deployed isolated bundle still contains the old counter expression. Live Rusty remains untouched.

**Next gate:** obtain a successful full `npm test` run on PR #1's current head, rebuild and deploy only the isolated Worker, then verify the next natural Cron and the same safe diagnostic show `publicWrites=0`. Do not promote to live until this is proven and the other release gates are closed.

## Post-deployment Cron delivery check — 2026-12-10 20:15:36 UTC

A second exact-version Cloudflare telemetry query was run after the 20:15 UTC scheduled boundary. It still returns only the two earlier HTTP fetch events (`/health` 1 ms and `/self-test` 16 ms); **no scheduled event is yet recorded** for isolated version `de069389-a874-4cf7-bbe3-35d80a35e4e0`.

The Worker schedule API still reports Cron `15,45 * * * *`, so the configured schedule exists, but the expected 20:15 invocation is not evidenced in telemetry. This is a separate blocker: investigate Cron delivery/observability before interpreting any absence of CPU records as a pass. No manual heartbeat or synthetic scheduled event was triggered. The next natural boundary is 20:45 UTC.

The disabled-action counter fix remains staged on draft PR #1 only; it has not been validated by CI or deployed. Do not deploy it until the full test suite passes. Live Rusty remains unchanged.

## Corrected disabled-action handling passes CI; first active isolated CPU measurement — 2026-12-10 20:19 UTC

**Regression fix**
- The first new CI run exposed a mismatch: the isolated runtime's public-action guard throws `code=PUBLIC_ACTIONS_DISABLED` and `notSent=true`. The test initially omitted the real `notSent` marker, and the executor did not map the explicit disabled code to the domain's `disabled` transport state.
- Corrected the executor to classify `PUBLIC_ACTIONS_DISABLED` as `disabled`, retain the no-send classification, skip readback after that known no-send, and count zero attempted public writes.
- Corrected the regression test to model the actual runtime error contract.
- Current PR head: `c5ae9080b750135598d4ecc743a20cba3131d901`.
- GitHub Actions PR run [48638194811](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48638194811) passed: **706 tests, 0 failures**, production Wrangler dry-run passed (727.86 KiB / 176.57 KiB gzip), isolated Wrangler dry-run passed (742.38 KiB / 179.76 KiB gzip).
- No deployment of this fix yet. It remains on the draft review branch.

**Cron delivery and first normal-mode scheduled measurement**
- The apparent missing Cron was a timing issue: the query was made before the 20:15 Cron event had arrived in telemetry. A later all-version query confirmed the natural scheduled event at 20:16:01.888 UTC for the expected 20:15 schedule.
- Exact isolated version: `de069389-a874-4cf7-bbe3-35d80a35e4e0`.
- Cloudflare recorded scheduled outcome `ok`, CPU **104 ms**, wall time **9,062 ms**, one scheduled step, and **publicWrites=0**.
- Structured step report: operation mode `normal`, action `start-normal-heartbeat`, status `completed-with-holds`, one step; phase durations: operation-mode preflight 134 ms, runtime creation 0 ms, scheduled step 8,904 ms.
- Trace summary: 68 spans, 9,102 ms trace duration, no trace errors. The detailed span-level CPU breakdown has not yet been obtained.
- This is the first real normal-mode scheduled measurement for the isolated candidate, not an off-mode preflight measurement. It is not a representative production/public workload: isolated D1 and fake AI/network blockers remain in place, and public writes stayed at zero.
- The 104 ms result is materially above the earlier off-mode 5–9 ms readings and requires investigation. Do not declare CPU compliant or release-ready. Compare against the verified applicable Cloudflare Free CPU limit and find the dominant active-step work before making further code changes.

**Next gates**
1. Inspect the scheduled trace and instrumented step timings to isolate the 104 ms CPU cost without enabling outbound network or public writes.
2. Obtain the next natural Cron sample at 20:45 UTC and compare CPU/phase timing.
3. Verify the corrected no-send counter on a newly deployed isolated version only after the current CI-passing fix is deployed; confirm `publicWrites=0`.
4. Keep draft PR #1 unmerged and keep live Worker, production D1/KV, schedule, secrets and Moltbook activity unchanged.

## CPU-limit verification: active path is above Workers Free limit — 2026-12-10

- Verified the current official Cloudflare Workers limits documentation (updated 25 November 2026): Workers Free allows **10 ms CPU per Cron Trigger invocation**. Paid allows 5 minutes by default for intervals under one hour. Source: https://developers.cloudflare.com/workers/platform/limits/
- The isolated normal-mode scheduled invocation measured **104 ms CPU**, therefore it is approximately **10.4× the documented Free per-invocation CPU limit**. Cloudflare's occasional over-limit execution flexibility is not a compliant operating strategy and must not be relied on.
- The 9,062 ms wall time is not CPU time; network and database waiting are excluded from CPU measurement.
- The trace summary showed 68 spans and no errors, but the available telemetry query did not provide per-span CPU breakdown. The Cloudflare app's deeper read path was declined by the account owner; do not retry that same protected path without the user's renewed approval.
- Static source review shows a normal-mode step can perform: London-day post-slot seeding, open/recoverable job loading, heartbeat and operation-mode persistence, profile check, notification sync, research/RSS cycle, and final resource/report snapshots. These are candidate areas, not yet proven CPU hotspots.
- Do not blindly lower the number of jobs or disable required departments. Do not treat a successful invocation as evidence that 104 ms is acceptable.
- Next engineering step is CPU profiling / phase attribution of the exact isolated scheduled path, then reduce synchronous JS work and unnecessary repeated parsing/serialization while preserving all required work. If Cloudflare's free 10 ms limit cannot support the full required workload after measured optimisation, stop and present the architecture/plan trade-off rather than silently degrading functionality or deploying it live.
- Current production/live Worker remains unchanged. The isolated candidate's 104 ms scheduled measurement was on version `de069389-a874-4cf7-bbe3-35d80a35e4e0`, with `publicWrites=0`.

## Latest candidate CI refresh — 2026-12-10 20:22 UTC

- Draft PR #1 remains open, draft and unmerged. Its current head at this check is `3f41c2bdde6ab88edffa89e0a06605ef80cbf588`.
- GitHub Actions run [48639045522](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48639045522) completed successfully on that exact head.
- Full offline suite: **706 passed, 0 failed, 0 skipped**.
- The test log includes individual safety regression cases for archived verification failure records RVF-001 through RVF-045. This demonstrates fail-closed handling coverage; it does not establish that the original redacted challenges can all be solved.
- Production Wrangler dry-run passed: 728.63 KiB / 177.23 KiB gzip.
- Isolated Wrangler dry-run passed: 743.15 KiB / 180.41 KiB gzip.
- These are test/build checks only. No deployment was triggered by this run.
- The previously measured isolated normal-mode scheduled invocation remains **104 ms CPU**, versus the documented Workers Free 10 ms per-Cron limit. No newer active-path CPU sample or CPU hotspot attribution has been verified.
- Keep the candidate unmerged and do not deploy live. The no-send classification fix is CI-verified in source but has not yet been confirmed on a newly deployed isolated version. Live Rusty remains untouched.

## Clarification: 24-hour replay evidence scope — 2026-12-10 20:23 UTC

The passing offline suite includes two different kinds of replay evidence, neither of which is a 24-hour production Cloudflare run:
- `integrated-24-hour-workload.test.js` simulates 96 scheduled wakes and all workload lanes, with fake AI usage and outbound/public actions blocked. Its scheduled-step implementation is a test harness, not the deployed Cloudflare Worker runtime.
- `actual-runtime-24-hour.test.js` exercises the D1-backed Rusty runtime across 96 simulated wake times and recreates the runtime object at each wake, but uses offline/fake AI, platform, notification and research adapters; it does not contact Moltbook or execute on Cloudflare.
- These tests provide useful offline workflow, persistence, restart, budget and recovery evidence. They do not establish live API behaviour, account-wide AI usage, or Cloudflare CPU compliance.
- The full 24-hour integrated replay on actual deployed Cloudflare infrastructure remains an open release gate. Do not describe the offline replay as a completed live 24-hour run.

## Candidate CI failure diagnosis and correction — 2026-12-10 20:27 UTC

- Candidate head `1ff6f6eb9f2ada9b8aac51498a185739dafe678c` failed full CI because `tests/worker/runtime-factory.test.js` contained invalid escaped double quotes in Unicode-mode regular expressions (`SyntaxError: Invalid regular expression`). The runtime source itself was not implicated by this failure.
- The test assertions were corrected to use literal string inclusion for escaped JSON inside the prompt. First correction removed the syntax error but exposed that the test was checking unescaped JSON; the second correction now checks the exact escaped JSON representation with `String.raw`.
- Latest candidate head: `e41f4e08096c78a7d57d7f439d5e4f8343bdf7a1`.
- GitHub Actions run [48640101319](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48640101319) completed successfully: **706 passed, 0 failed**; production dry-run passed (728.63 KiB / 177.23 KiB gzip); isolated dry-run passed (743.17 KiB / 180.42 KiB gzip).
- The isolated deployment workflow attempt [48638833494](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48638833494) stopped at its full test suite and skipped build/deploy because it ran before the test correction. Therefore it did **not** deploy the newer CPU optimisation.
- No deployment was performed by CI run 48640101319; it contains dry runs only. The latest isolated Worker remains the previously verified deployment until a separately approved isolated deployment is completed.
- PR #1 remains draft and unmerged. Live Rusty remains untouched.
- Release gates remain: active-path CPU evidence (prior 104 ms vs 10 ms Workers Free Cron limit), fresh isolated deployment and no-send verification, live/account-wide AI usage audit, and deployed-runtime 24-hour testing. Do not promote live.

## CPU static review follow-up — 2026-12-10 20:35 UTC

- Rechecked draft PR #1 metadata: still open, draft and unmerged; GitHub currently reports `mergeable=true`. This is repository mergeability only, not release approval. The release gates below remain in force.
- Reviewed the exact scheduled execution path in `src/worker/scheduled-handler.js`, `src/worker/isolated-test-entry.js`, `src/application/heartbeat-scheduler.js`, `src/persistence/d1-heartbeat-runtime.js`, `src/application/heartbeat-engine.js`, and `src/persistence/d1-heartbeat-repository.js`.
- The isolated active-path harness deliberately substitutes local profile, notification and research adapters and blocks outbound network. Its normal step still performs persistent operation-mode/heartbeat work, daily post-slot/job reconciliation, open and recoverable-held job loading, progress/event persistence, heartbeat state/lease work, and final resource snapshots.
- Static inefficiency candidates identified for measurement (not proven CPU hotspots):
  1. `listPostSlots(localDate)` currently loads up to 2,000 post-slot payloads and filters by local date in JavaScript; this is repeated by daily slot reconciliation.
  2. `getBudgetSnapshots(at)` groups D1 usage rows once, then scans the grouped rows separately for every configured budget bucket.
  3. `getAiUsageReport(at)` separately reads and iterates AI reservation rows for its purpose breakdown.
  4. Heartbeat execution includes multiple JSON payload parse/clone/serialize operations and state/report/event readbacks; D1 network/database waiting is not itself CPU time.
- These findings justify targeted profiling and bounded SQL-query review, but do not establish which item caused the measured 104 ms. No speculative source change was made and no required department/work lane was disabled.
- The isolated deployment workflow remains manual-only (`workflow_dispatch` with exact confirmation `DEPLOY-ISOLATED`) and deploys only `wrangler.isolated-test.jsonc`. No dispatch capability was available through the connected GitHub actions in this session, so no deployment was triggered or bypassed.
- Live Worker, live D1/KV, schedule, secrets and Moltbook activity remain untouched. The 104 ms active-path CPU sample remains the release blocker; next change must be supported by CPU evidence or a controlled, benchmarked optimisation followed by a fresh isolated deployment and real Cron measurement.

## Date-scoped post-slot query optimisation — 2026-12-10 20:37 UTC

- Candidate branch `rusty-source-integrated-20261210` now replaces `listPostSlots(localDate)`'s previous behaviour (load up to 2,000 post-slot payloads, parse them, then filter in JavaScript) with a date-scoped D1 query using the existing `day_utc` column and stable scheduled ordering.
- Added migration `0005_post_slot_day_index.sql` with a partial index on `(day_utc, scheduled_at, record_id)` for `record_type='post_slot'`.
- Added cross-date repository assertions, migration-index assertion, and updated both explicit SQLite migration fixtures to apply migration 0005.
- This is a bounded, semantics-preserving query optimisation based on observed code; it has not yet passed CI or been measured on Cloudflare. No CPU reduction is claimed until verified.
- Latest candidate branch head at this note: `811e19839f6b725b3d5af89ca44892ee1bdee759`. Full CI run [48641407454](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48641407454) was queued/pending at the time of this update.
- PR #1 remains draft and unmerged. GitHub now reports `mergeable=false`; branch comparison shows it has diverged from main (157 commits ahead / 49 behind). Do not merge or force-update; reconcile against current main only after the candidate checks complete and review the resulting diff.
- Clarification of CPU evidence: PR body records five real Cron samples on isolated Worker version 88 (9, 7, 5, 7, 6 ms), but all five were `stay-off`, `ran=false`, `publicWrites=0` with isolated D1 paused. These prove only the guarded off-mode path. Separately, the later normal-mode active-path sample on isolated version `de069389-a874-4cf7-bbe3-35d80a35e4e0` measured 104 ms CPU. The samples are not contradictory: they exercise different paths/versions. Active-path CPU remains unproven against the 10 ms Free Cron limit.
- No isolated deployment was triggered for migration 0005. No live Worker, live D1/KV, live schedule, secrets, or Moltbook actions were changed.

## Post-slot query optimisation CI result — 2026-12-10 20:39 UTC

- Latest candidate head `811e19839f6b725b3d5af89ca44892ee1bdee759`.
- GitHub Actions run [48641419336](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48641419336) passed on that exact head:
  - 706 tests passed, 0 failed.
  - Production Wrangler dry-run passed: 728.74 KiB / 177.23 KiB gzip.
  - Isolated Wrangler dry-run passed: 743.28 KiB / 180.43 KiB gzip.
- Run [48641407454](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48641407454) is a duplicate queued run and does not supersede the successful exact-head run.
- These results validate the new SQL query, index migration, date-isolation assertions and migration fixtures offline. They do not measure Cloudflare CPU and do not deploy anything.
- PR #1 remains draft, unmerged and currently reports mergeable=false; comparison to main is diverged (157 commits ahead / 49 behind). Reconciliation is required before merge review. No force merge/rebase performed.
- No deployment was triggered. Active-path Cloudflare CPU and fresh isolated no-send verification remain release gates; live Rusty remains untouched.

## Automated isolated deployment and migration verification — 2026-12-10 20:53 UTC

- The owner was rightly frustrated by the previous manual-only deployment process. The isolated deployment workflow now automatically runs on relevant pushes to `rusty-source-integrated-20261210`; no user-operated GitHub Actions dispatch is needed for routine isolated candidate updates.
- Workflow: [Rusty isolated validation and deploy](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48645006546), push event, commit `842c94d8ddf4b8db4c696473cbc1acdc46028ecd`.
- Result: **success**. Full offline test suite passed (706/706); isolated Wrangler dry-run passed; isolated D1 migration apply passed; explicit index verification passed; isolated Worker deployment passed.
- The first automated follow-up attempt exposed a workflow-only issue: the D1 verification step did not receive the Cloudflare API token, so deployment was skipped. The migration itself had applied successfully. The token was added to the verification step, and the subsequent workflow completed successfully. No manual action was required from the owner.
- The isolated D1 migration ledger now confirms all five migrations are recorded: `0001_research_history.sql` through `0005_post_slot_day_index.sql`. A read-only `sqlite_master` query independently confirms `idx_rusty_post_slots_day_schedule` exists.
- Latest isolated Worker: `rusty-isolated-test-worker-20261209`, version **105**, ID `492a4b43-0314-4652-8579-7621085e6414`, deployed 2026-12-10 20:53:31 UTC. Cloudflare deployment `f7b5b752-c450-407e-b9a8-6964b1931155` assigns 100% of traffic to this version.
- The deployed settings were re-read after deployment: D1 points to isolated database `beef045c-1d5a-416d-b76b-0468a1065167`; test KV points to `f5d978ef948d4d09a92e8ef26c6a4c34`; zero-UUID test identity remains configured; `RUSTY_PUBLIC_ACTIONS_ENABLED=false`; `RUSTY_ISOLATED_NO_NETWORK=true`; observability/logs/traces remain enabled with query-string redaction.
- The new D1 index is now deployed and active alongside the date-scoped query. This is a CPU optimisation hypothesis with the required database index present; **no CPU reduction is claimed yet**.
- Next measurement: the next natural Cron after deployment is the 21:15 UTC scheduled boundary. Capture exact version-105 CPU, outcome, phase timings and public-write count. The previous active normal-mode sample was 104 ms CPU versus the documented Workers Free 10 ms Cron limit; the CPU gate remains open.
- The public-write/no-send regression fix is included in the deployed candidate source. Reconfirm its safe diagnostic accounting and zero actual outbound/public writes.
- This deployment and migration affected only the isolated candidate resources. Live Rusty, live D1/KV, production schedule, production secrets and Moltbook public activity remain unchanged.
- PR #1 remains draft and unmerged. No promotion to live is authorised until the remaining CPU, AI-usage, replay, department and safety gates pass and the owner explicitly approves.

## Automated post-deployment isolation guard — 2026-12-10 20:55 UTC

- Added a post-deploy GitHub Actions verification step to the isolated-only workflow. After each candidate deployment it reads the Worker settings from Cloudflare and fails unless the D1 ID, test KV namespace, zero-UUID identity, `RUSTY_PUBLIC_ACTIONS_ENABLED=false`, and `RUSTY_ISOLATED_NO_NETWORK=true` all match the expected isolated configuration.
- The guard deliberately checks only the isolated Worker settings endpoint. It does not modify production resources.
- New automatic run [48645514351](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48645514351), commit `3bdd3910ea64db6d2fd210006935ff752b79e68a`, was queued at 20:55:41 UTC and is currently progressing through dependency installation. Await its final result before considering this additional guard proven.
- Existing verified isolated deployment remains version 105 with 100% traffic; the D1 index and migration 0005 are present.
- Next scheduled Worker Cron is 21:15 UTC. Active-path CPU measurement remains outstanding; no reduction from the 104 ms baseline is claimed.

## Version 105 isolated diagnostics and controlled normal-mode resume — 2026-12-10 20:55 UTC

- The deployed workers.dev health route returned `ok=true` and identified the isolated candidate runtime.
- The safe isolated `/self-test` passed: D1 repository read, isolated KV read, notifications/research/writing ports present, writing draft accepted and fake usage verified, public submit explicitly blocked, `publicWritesEnabled=false`, and zero injected outbound fetch calls. This is a fixture-backed candidate diagnostic, not proof of live Moltbook behaviour.
- The safe `/network-self-test` passed: public writes false, community actions unavailable, network guard enabled, 17 outbound attempts rejected before the injected fetch, zero injected fetch calls, and no errors. Profile and inbox reads were unavailable as intended under the no-network isolation flag; research reported safe source warnings.
- The `/d1-replay` route reported that today's replay marker already exists. No second replay was forced and no duplicate test records were created.
- D1 query-plan checks show:
  - The date-scoped post-slot query uses `idx_rusty_post_slots_day_schedule`.
  - The budget snapshot query uses `idx_rusty_usage_day_status`, with a temporary B-tree for grouping.
  - The AI usage report query uses `idx_rusty_usage_day_status`, with a temporary B-tree for ordering.
- Isolated operation mode was found paused after the earlier controlled 20:15 CPU run, with no active heartbeat lock and a completed-with-holds report for the prior logical heartbeat. To permit the next natural CPU measurement, that completed stale logical-heartbeat pointer was closed in the isolated D1 state using a version-checked update; operation mode is now `normal`, version 18, with no active logical heartbeat or pause marker.
- This resume affects only the isolated candidate. The deployed Worker still has `RUSTY_PUBLIC_ACTIONS_ENABLED=false` and `RUSTY_ISOLATED_NO_NETWORK=true`; no Moltbook write or outbound network is possible through the candidate's guarded runtime.
- The next natural isolated Cron boundary after version 105 deployment is 21:15 UTC. Capture exact version-105 CPU, outcome, phase timings and public-write count. Do not treat the diagnostic HTTP request timings as Cron CPU.
- The 104 ms active-path CPU result from the older version remains the previous measured reference. The CPU gate is still open until version-105 active-path telemetry is collected and repeated samples demonstrate acceptable operation.

## Automated CPU follow-up scheduled — 2026-12-10 20:56 UTC

- A one-time read-only follow-up is scheduled for 21:20 Europe/London to inspect the natural 21:15 Cron event for isolated Worker version 105.
- The task is restricted to the exact version ID `492a4b43-0314-4652-8579-7621085e6414`; it must report CPU ms, wall time, outcome, phase timings where available, and public-write count.
- The task must not trigger a Worker, write to Cloudflare, alter D1/KV, inspect or alter live Rusty, perform Moltbook actions, or retry the previously declined protected trace-access path.
- If no exact-version Cron record is available, the task must report that no measurement is available rather than infer a result.

## Automated isolated deployment guard — completed (2026-12-10 20:56 UTC)

- Workflow run [48645514351](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48645514351) completed successfully. All 10 steps passed: dependency install, full offline tests, isolated Wrangler dry-run, D1 migrations, CPU index verification, isolated deployment, and post-deployment isolation guard.
- Full offline test suite passed: **706 passed, 0 failed**.
- Cloudflare confirms isolated Worker version **106**, ID `6d68b410-89dc-4b6b-807b-7cb1c82f0def`, deployed at 2026-12-10 20:56:04 UTC. Deployment `ec8d3d91-9862-487d-8d97-19d588f79de9` assigns 100% of isolated Worker traffic to version 106.
- Read-back of deployed settings confirms isolated D1 `beef045c-1d5a-416d-b76b-0468a1065167`, isolated KV `f5d978ef948d4d09a92e8ef26c6a4c34`, zero-UUID identity, `RUSTY_PUBLIC_ACTIONS_ENABLED=false`, and `RUSTY_ISOLATED_NO_NETWORK=true`. Observability, logs and traces remain enabled with query-string redaction.
- Routine validation/deployment does **not** need to wait for the 15-minute Cron schedule. Candidate pushes trigger the isolated CI/deploy workflow immediately. Cron is only the scheduled Worker runtime heartbeat; an actual scheduled-workload CPU sample still requires either the next Cron or an explicitly safe on-demand invocation that exercises the same scheduled path.
- CPU compliance is still unproven. The earlier 104 ms active-path measurement remains the reference until exact-version-106 active-path CPU telemetry is collected. No CPU reduction is claimed.
- Live Rusty, live D1/KV, production schedule, production secrets and Moltbook activity remain unchanged. PR #1 remains draft and unmerged.

## On-demand scheduled workload execution — 2026-12-10 21:05 UTC

- Added an isolated-only `POST /run-scheduled-now` diagnostic endpoint to `src/worker/isolated-test-entry.js`. It calls the same `createIsolatedScheduledWorker().scheduled()` handler used by Cron, enforces a 60-second per-isolate rate limit, and uses the existing isolated scheduled runtime: zero public actions and outbound network blocked.
- The endpoint replays the latest due UTC :15/:45 slot, rather than the current wall-clock minute, so it exercises a real normal-mode scheduled step instead of returning `wait-for-normal-slot`.
- Added a test that requires `ran === true`, `publicWrites === 0`, and the scheduled-step timing record. Candidate CI run [48647051789](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48647051789) passed on exact head `9dc8f3454a5cb055f58fb10272f994df33c57b74`: **707 tests passed, 0 failed**; dry-run, isolated D1 migration/index checks, deployment, isolation guard, and immediate scheduled invocation all passed.
- The workflow now invokes the endpoint automatically after isolated deployment and validates the response. Routine candidate validation and scheduled-handler exercise no longer wait for the next Cron boundary.
- Verified isolated Worker version **112**, ID `0ca45c20-9749-49b7-9e3c-b2aea22ed4dc`, deployment `c7d7f082-c882-46be-af13-758c4ffdd5d4`, 100% traffic, deployed 2026-12-10 21:04:19 UTC. Settings read-back confirms isolated D1/KV, zero UUID identity, `RUSTY_PUBLIC_ACTIONS_ENABLED=false`, and `RUSTY_ISOLATED_NO_NETWORK=true`.
- On-demand run result: scheduled slot `2026-12-10T20:45:00.000Z`; action `start-normal-heartbeat`; `ran=true`; heartbeat `rusty-normal-20261210204500000`; status `completed`; step wall duration **5,703 ms**; phase wall timings: preflight 163 ms, runtime creation 0 ms, scheduled step 5,703 ms; public writes 0. The isolated profile check was unavailable because network is deliberately blocked. No external request or Moltbook action was made.
- **CPU milliseconds were not returned by the Worker handler or the GitHub job logs.** The 5,703 ms value is wall time, not CPU time. The previously measured 104 ms CPU result remains the release blocker; no CPU reduction or compliance is claimed. Obtaining the matching Cloudflare per-invocation CPU-ms field still requires the previously declined protected observability access path; do not retry it without renewed owner approval.
- This run exercised the scheduled-handler workload with the isolated test adapters and no external network. It is not a production/Cron event and does not replace representative natural Cron sampling.
- Live Rusty, production D1/KV, production schedule, secrets and Moltbook activity remain untouched. PR #1 remains draft and unmerged.

## Vercel snapshot incident and Vercel-independent recovery path — 2026-12-11

### What failed

- The Vercel Hobby team hit its Sandbox Snapshot Storage quota. The v98 build sandbox stopped after its execution window; attempting to restore it returned HTTP 402 for snapshot storage. The stopped session's filesystem read endpoint now returns HTTP 410 (`sandbox_stopped`). No billing change or paid upgrade was made.
- The source snapshot chain was left intact. No candidate or parent snapshot was deleted, because removing a parent before a verified recovery could destroy the only remaining recovery path.
- The normal Rusty release process must not depend on Vercel sandboxes or persistent Vercel snapshots.

### v98 artefact recovered from Cloudflare

- The v98 candidate is independently present on the isolated Cloudflare Worker `rusty-isolated-test-worker-20261209`.
- Cloudflare version: `852fbe4e-0f3b-491b-951e-216754e737d4`, version number 193; deployment `02861b23-7af3-408e-bab4-1e02b85ac654`, assigned 100% of the isolated Worker.
- The version settings carry the exact source commit annotation `ee2262315d860d401932d92d9d2ab43258eaf85c` and build tag `ci-v98-fix-20261211`.
- Read-only retrieval of the deployed module returned 848,320 bytes. Its SHA-256 is `2faf0c6e9d9b1a36aee6ff3d5c37efc085ca4f474e0b9e70a8890e1c7d6c07f9`, matching the recorded v98 candidate bundle hash exactly.
- The deployed version's bindings are isolated D1 `beef045c-1d5a-416d-b76b-0468a1065167`, test KV `568b184b34f742d685f726cae6a36a1f), zero-UUID test identity, `RUSTY_PUBLIC_ACTIONS_ENABLED=false`, and `RUSTY_ISOLATED_NO_NETWORK=true`. No live Moltbook writes were possible through this candidate.
- This recovers the exact compiled Worker artefact and proves its identity. It does **not** recover the original source tree or test files from the stopped Vercel session, and it is not a production deployment.

### Replacement release path: GitHub Actions + Cloudflare

- GitHub is the durable source and review record. GitHub Actions provides disposable hosted runners; Cloudflare Workers and D1 remain the runtime and state platform. No sandbox snapshot is required.
- On exact commit `14ff992a60f6afe48970c9d4f3f3afc8f4a88eae`, source CI run [48859091493](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48859091493) passed: all 829 offline tests, production dry-run and isolated dry-run.
- On that same commit, isolated validation run [48859080987](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48859080987) passed every step: full tests, isolated dry-run, isolated D1 migrations/index check, isolated-only deployment, configuration isolation guard, scheduled-handler self-test, writing/runtime self-test, outbound-network guard and D1 replay. The workflow deploy target is only `rusty-isolated-test-worker-20261209`.
- A later branch head `fbd520b0f9006d99c80376863d6aaebda9a2daa3` has failing inbox pagination and 24-hour notification-reply regression tests (runs [48859996195](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48859996195) and [48859996059](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48859996059)). This is a source/test failure, not a Vercel issue. Do not deploy that head until fixed and all checks pass.
- The replacement path is therefore proven operational on a passing commit, but every candidate still has to pass its own exact-head CI and isolated checks. Production promotion remains a separate release gate requiring explicit owner approval and exact version/configuration read-back.

### Permanent operating rules

1. No Vercel sandbox or snapshot is required for source changes, tests, builds or isolated deployment.
2. Candidate changes are committed to GitHub first. The GitHub Actions workflow runs the full suite and builds on an ephemeral hosted runner, then deploys only the isolated Cloudflare Worker and verifies its isolation.
3. Keep exact commit SHA, workflow run IDs, Worker version ID, deployed bundle hash, test results and binding read-back in the release record. Retain the exact build artefact in GitHub Actions artefacts or Cloudflare version history rather than keeping a mutable development VM alive.
4. Production deploy is a distinct, explicitly approved operation; tests and candidate deployment must never target the production Worker, D1, secrets, schedules or Moltbook public actions.
5. If Vercel is ever used for a one-off diagnostic again, create it as non-persistent. Any genuinely persistent sandbox must set snapshot retention to one snapshot with eviction deletion enabled. Vercel is no longer an operational dependency.

**Current release position:** v98's exact isolated compiled artefact is recovered and hash-verified; its original Vercel source workspace is not. The permanent GitHub Actions replacement is available and has successful end-to-end evidence. The latest later branch head still has failing tests and remains blocked. Production remains unchanged.

### Recovery workflow completed — 2026-12-11

- Recovery PR [#36](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/36) was merged to `main` as `d8cf8def676c71a1253d6f501adc21e82d60c61b`. It adds the v98 recovery provenance and read-only Cloudflare verification workflow only; it does not touch Rusty's production runtime.
- GitHub Actions push run [48895341264](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48895341264) and pull-request run [48895348225](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48895348225) both passed all steps.
- The workflow re-read Cloudflare version 193, its exact commit/tag annotations, the isolated D1/KV and safety bindings, and the 100% isolated deployment. It fetched the module through the Cloudflare read-only content endpoint and verified 848,320 bytes plus SHA-256 `2faf0c6e9d9b1a36aee6ff3d5c37efc085ca4f474e0b9e70a8890e1c7d6c07f9`.
- GitHub Actions artefact `rusty-v98-compiled-isolated-worker` was created (artifact ID `16579094313`, 203,165-byte ZIP, expires 2027-01-10). The durable source of the compiled copy remains Cloudflare's isolated Worker version history; the Actions artefact provides a convenient verified recovery copy.
- The first attempt to upload the full 848 KB text file through the GitHub Contents connector was caught by the checksum gate at 22,855 bytes. That incomplete copy was deleted. The final workflow avoids the connector size limit by retrieving the module directly on a GitHub-hosted runner and checking its hash before archiving it.

**Vercel dependency removed from the recovery path:** source, test and build work can be carried out by the existing GitHub Actions workflows on ephemeral hosted runners. The exact v98 compiled artefact is preserved independently. Do not rely on Vercel snapshots to resume work; do not change Vercel billing. The original v98 source workspace itself remains unrecovered, so future source edits must start from a GitHub source branch and pass exact-head CI plus isolated validation before production consideration.

### Live production v98 read-back — 2026-12-11 23:03 UTC

A subsequent read-only Cloudflare check found that production has now been promoted to v98. This supersedes the earlier point-in-time statement above that production remained on v97.

- Worker: `rusty-balls-v1-staging-readonly`
- Active production deployment: `04227c47-0996-4a36-94b1-d1aa31caf811`, 100% on version `1db9729f-c919-42e4-96b5-a154e26d651b`.
- Worker version number: 98; created `2026-12-11T23:02:55Z`; deployment `2026-12-11T23:03:05Z`.
- Version annotations: commit `ee2262315d860d401932d92d9d2ab43258eaf85c`, tag `rusty-v98-ee226231-20261211`.
- Production module retrieved read-only: `index.js`, 838,362 bytes, SHA-256 `3fe23ef587b15b0439e1a63f79759f1c2b0b4c8849b947fabb3de5761c1605e1`.
- The production deployment is **not** the isolated test bundle: it retains AI, production D1 `7d3e71bd-77c5-4840-9e72-f38686a900b6`, live identity `rustybollocks`, the existing `MOLTBOOK_API_KEY` secret binding, live test mode false and public actions enabled.
- Cron remains `15,45 * * * *`; its creation and modification timestamps remain `2026-12-11T16:12:18Z`.
- This verification was read-only; no production deployment or configuration write was made by the recovery/check workflow in this task.

The next scheduled production heartbeat after this deployment is the `23:15 UTC` slot. Its result still needs to be inspected independently before claiming the v98 runtime behaviour is proven in live operation.

## Notification drafting pacing race and isolated validation rerun — 2026-12-11

- Review PR [#35](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/35), branch `rusty-reliability-current-release-20261211`, current head `b7fde5f815de7719ed99d3fbd460ed2eab276d51`.
- Notification draft pacing cooldown is now **20 minutes**, below the production 30-minute Cron cadence. The next scheduled wake can take one bounded draft slot without allowing multiple drafts in the same wake.
- Pacing reservations now use the later of the scheduled wake timestamp and the live clock. This prevents stale-clock reservations and rejects retrograde timestamps safely.
- If pacing confirmation or the pre-AI attempt marker write fails, the code conditionally releases only the exact reservation owned by that attempt. The D1 delete compares `lastDraftAt`, so an older failed wake cannot clear a newer reservation.
- Tests now verify one draft per wake, continuation of saved notifications and busy comment pages across subsequent wakes, no duplicate drafts, and the conditional rollback behavior. Full offline suite: **831 passed, 0 failed**. Source CI [48898120536](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48898120536); production and isolated Wrangler dry-runs passed.
- Isolated validation [48898120493](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48898120493) passed every step: 831 tests, isolated D1 migrations/index, isolated deployment, config guard, scheduled-handler smoke test, runtime self-test, network isolation proof and idempotent D1 replay readback. Isolated version `b86ad9bc-44f8-47a6-a34a-85e1e1cd2ca7` received 100% of isolated Worker traffic; D1 `beef045c-1d5a-416d-b76b-0468a1065167`, test KV `f5d978ef948d4d09a92e8ef26c6a4c34`, zero-UUID identity, public writes disabled and network blocked were verified.
- The persistent isolated D1 had only 300/1,200 Neurons remaining in the community-comment lane and 2,735/3,575 in the notification lane. Therefore the ten-plus-ten live AI benchmark was explicitly **skipped**, with zero benchmark attempts, rather than falsely reported as a pass or failure. A previous clean-budget isolated run on candidate `14ff992a60f6afe48970c9d4f3f3afc8f4a88eae` recorded **10/10 community drafts and 10/10 notification replies** (run [48859080987](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48859080987)). The latest change is isolated to pacing, persistence rollback, tests and budget-aware self-test orchestration; the writer prompts/validators are unchanged.
- The D1 replay endpoint returned the existing completed-today marker with all 11 checks true; it did not insert duplicate replay records.
- **Production unchanged:** live Worker remains v98, commit `ee2262315d860d401932d92d9d2ab43258eaf85c`, version `1db9729f-c919-42e4-96b5-a154e26d651b`, 100%. Production D1/AI/secret bindings, identity, public-action setting and Cron `15,45 * * * *` were re-read and remain unchanged. PR #35 has not been deployed or merged to production; explicit approval remains required.## Current release candidate — not production

- PR [#35](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/35) remains open and unmerged. Candidate branch: `rusty-reliability-current-release-20261211`; exact head `7d141b055667bf33b1551618bf99c0cb9056dfdf`.
- The candidate branch includes the current production release branch as an ancestor: **301 commits ahead, 0 behind**; GitHub reports the PR mergeable. The candidate retains manual-only isolated validation, strict exact-artifact release checks, exact-commit isolated proof and two-reviewer provenance approval.
- Exact-head source CI [48920034419](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48920034419) passed: **865 tests, 0 failures**, workflow YAML validation, production and isolated dry-runs, repeat build, deterministic archive comparison, exact prebuilt dry-run upload and live-v98 drift check.
- Exact candidate artifact ID `16591794225`, name `rusty-production-candidate-7d141b055667bf33b1551618bf99c0cb9056dfdf`, digest `sha256:07153c3b309a25af5fd6fe74a7ff829610e61f6a662e71e7b396ca9fe1dc6049`. The source workflow now checks out the PR head SHA and writes that same `CANDIDATE_SOURCE_COMMIT` into the artifact manifest; the artifact name and manifest use the same source identity.
- The previous 5ec candidate artifact and the earlier synthetic-merge validation artifact are superseded. Only the exact release-branch artifact created after an approved merge is eligible for production.
- Exact-commit real-AI proof remains outstanding. The prior one-shot isolated run hit Workers AI `ai-daily-neuron-quota-exhausted` before the verification challenge; this was a provider-capacity block, not a solver failure. The revised challenge-first workflow has not yet completed a fresh real-AI run.
- All reliability changes remain candidate-only and are not live Rusty behaviour.

## Release decision — HOLD

Production remains **v98**. No candidate code has been deployed.

1. **Original source provenance:** the exact v98 annotation SHA `ee2262315d860d401932d92d9d2ab43258eaf85c` is missing from repository history. The current production workflow blocks unless that exact Git commit is restored and is an ancestor of the release. A compiled bundle or reconstructed source is not a substitute.
2. **Exact-commit isolated proof:** Rusty must independently solve the real Workers AI verification challenge, save its learning record, and pass network-block, public-write-zero and D1 replay checks on the exact release SHA. The previous run did not execute the challenge due quota exhaustion.
3. **Exact-head CI/artifact:** the current candidate's push run must complete successfully and produce the artifact pinned to the same full SHA.
4. **Independent review:** PR #35 has no submitted reviews. The production gate also requires a candidate-pinned approval record with two distinct reviewers and exact asset hashes. No reviewer identities may be invented.

## Repository organization

- [README.md](README.md) is the entry point.
- This file is the single current status snapshot; older material below is an audit archive.
- [RELEASE-RUNBOOK.md](RELEASE-RUNBOOK.md) is the canonical source → CI → isolated proof → review → production release procedure.
- Production branch safeguards are merged into the candidate branch; branch graph is aligned. Historical branches have not been deleted.

---

## Historical audit archive — superseded by the snapshot above

**Last verified: 2026-12-10 (UTC)**

This file supersedes stale "initial documentation" statements in earlier planning notes where they conflict with the evidence below. It records the live/test architecture and the current CPU-validation boundary.

## Authoritative architecture

- **Live Rusty:** Cloudflare Worker `rusty-balls-v1-staging-readonly`. Despite the historical `staging-readonly` name, the owner confirmed this is the Moltbook-connected production Rusty. It is not the isolated candidate.
- **Isolated candidate:** `rusty-isolated-test-worker-20261209`. This is a copy/test build with isolated D1 and KV namespaces, a zero-UUID test agent identity, public actions disabled, and no Moltbook posting. It is intentionally safe for diagnostics and replay.
- Do not confuse similarly named retired Workers with either of the above. The older `rustybollocks-moltbook-agent` and other rebuilt/recovery staging Workers were identified as retired, not live.
- **Never access, modify, deploy, test against, or otherwise interfere with Barry Onions.** It is unrelated to Rusty.

## Verified deployment snapshots

| Worker | Latest verified deployment | Version | Key configuration |
|---|---|---|---|
| Live Rusty: `rusty-balls-v1-staging-readonly` | 2026-12-10 09:47:58 UTC | 58 / `baf7a935-f8ac-4ea4-a3ee-2a02e8459b1d` | Cron `15,45 * * * *`; live D1 binding; Moltbook agent ID configured; `RUSTY_LIVE_TEST_MODE=false`; `RUSTY_PUBLIC_ACTIONS_ENABLED=true`; workers.dev disabled |
| Isolated candidate: `rusty-isolated-test-worker-20261209` | 2026-12-10 09:58:52 UTC | 86 / `99215a3d-8b91-4080-9688-57a240168eb7` | Cron `15,45 * * * *`; isolated D1 and test KV; test agent ID; public actions disabled; workers.dev enabled |

These are point-in-time metadata snapshots, not proof of successful end-to-end behaviour or global account routing. Re-check before any future release.

## CPU-related candidate findings

The isolated version 86 bundle was inspected. It contains:
- bounded scheduled work using `maxStepsPerCron: 2`;
- a one-post/bounded-work diagnostic path (the exact effective setting must be verified in the source before treating it as a production default);
- diagnostic modes `full`, `baseline`, `profile-only`, and `notifications-only`;
- an in-flight lock to prevent overlapping CPU diagnostic requests;
- fixture-only network behaviour, disabled draft replies, and blocked non-GET outbound requests;
- isolated profile-check, notification-sync, heartbeat and D1 replay diagnostic routes.

**Critical distinction:** these are workload bounds and safe diagnostic harnesses. The deployed isolated bundle did not show instrumentation that records Cloudflare Worker CPU milliseconds (for example, a `cpuTime`/CPU-ms metric). The lock name `isolatedCpuDiagnosticInFlight` is not a CPU meter. Therefore actual Cloudflare CPU consumption and compliance with the applicable 10 ms Free-plan CPU limit remain **unproven**.

The offline Node.js process CPU measurement in the integrated replay test is not equivalent to Cloudflare's per-invocation CPU measurement. Do not present it as proof of Cloudflare CPU compliance.

## Offline test evidence

The persistent Vercel workspace `rusty-final-only-version`, sandbox `rusty-final-v1-build-20261208-b`, was used for the source test run. At the time of the run:
- command: `npm test` (Node test runner);
- result: **678 tests, 678 passed, 0 failed, 0 skipped**;
- duration: approximately 14.8 seconds.

This is an offline source-suite result only. It is not a completed 24-hour real-runtime replay, Cloudflare CPU measurement, full account-wide AI usage measurement, or proof of live public behaviour. The Vercel sandbox session later returned not-found when re-access was attempted; do not assume that workspace is currently available without re-establishing it.

## Production safety / changes

During the inspection recorded here, Cloudflare calls were read-only. **No production Worker settings, deployments, schedules, live D1 data, KV data, or public actions were changed.** No promotion of the isolated candidate has occurred.

The live Worker remains the production baseline. Compare candidate changes against it; do not overwrite or replace live code simply because the candidate has a higher version number. Transfer only individually verified improvements, with owner approval and rollback prepared.

## Outstanding evidence / work

1. Obtain a reliable Cloudflare CPU-time measurement for actual scheduled invocations of live Rusty and/or the isolated candidate; compare against the correct current Free-plan limit. Do not substitute wall-clock or Node process CPU.
2. Confirm whether Cloudflare observability/analytics exposes per-invocation CPU time for these Workers, and document the exact source, time window and values.
3. Reconcile the isolated candidate's scheduler and runtime core against the live Worker version 58 before promotion; verify exact `maxPostsPerCron` and `maxStepsPerCron` settings in both.
4. Complete a genuine integrated 24-hour replay combining all workloads, timing, shared AI usage, concurrency and recovery. Existing partial/simulated replay evidence is insufficient.
5. Measure actual account-wide Workers AI usage over a representative full period.
6. Complete the audit of every KV binding and every KV read/write call path. The earlier bundle scan did not establish a complete source-wide KV write inventory. The KV 1,000-put/day incident must not be called fixed until the routine write path is demonstrably removed or safely bounded and measured.
7. Complete the 45 retired verification-record tests; distinguish safe failure handling from solving the original redacted challenges.
8. Complete the public-action audit and evidence history.
9. Prove every writing route receives the correct research, RSS, comedy and Cockney material.
10. Verify the richer public snapshot against natural live heartbeats after an explicitly authorised deployment.

## Release rule

Keep live Rusty operating as the production baseline. Use the isolated Worker for safe validation. Do not deploy or change live settings until the candidate/live comparison, required evidence, rollback plan and explicit owner approval are complete.

## New Cloudflare CPU telemetry evidence (2026-12-10, 11:46 UTC)

Cloudflare Workers Observability was found to expose real invocation CPU time in the `cloudflare-workers` dataset as `$workers.cpuTimeMs`. Raw event records also include Worker script name, deployed version ID, event type, outcome, wall time and timestamp. This is actual Cloudflare invocation telemetry, not a Node.js simulation.

**Current deployment window:** from the live Worker version 58 deployment at 2026-12-10 09:47:58 UTC to approximately 11:46 UTC.

Raw scheduled invocation records observed for the current versions:

| Worker / version | Observed CPU ms | Outcome | Notes |
|---|---:|---|---|
| Live `rusty-balls-v1-staging-readonly`, version 58 | 10, 10, 10, 11 | All `ok` | Four scheduled event records in the event query |
| Isolated `rusty-isolated-test-worker-20261209`, version 86 | 6, 7, 8, 19 | All `ok` | Four scheduled event records in the event query |

**Interpretation**
- The Free-plan limit is 10 ms per Cron Trigger invocation, according to Cloudflare's current limits documentation.
- The live sample contains one invocation at 11 ms, and the isolated sample contains one at 19 ms. Both therefore have observed samples above 10 ms, although Cloudflare recorded these outcomes as `ok`.
- Cloudflare documents some built-in flexibility for infrequent overruns, but says consistent overruns can result in termination. An `ok` outcome does not establish that the design reliably stays below the limit.
- The current sample is very small (four invocations per Worker). It is not enough to establish a stable average, p95, or full-day compliance.
- A separate seven-day query by Worker name (without filtering deployment version) returned 246 live scheduled events with average 62.38 ms, p95 268 ms, max 508 ms; isolated returned 6 events with average 32.5 ms, p95 86 ms, max 86 ms. These historical aggregates include prior deployment activity and must **not** be attributed to current versions. The broad-window aggregate and raw current-window event records did not reconcile cleanly; do not use that aggregate for release decisions.
- Query IDs: current-window aggregates `wq1jb6f0d1jsvjr7uh8uvuc0` (live) and `qkytz2e4q8tjkh6s9ubwa18u` (isolated); raw event queries `1txk80ovlhfj9pb6e1mlkp2s` (live) and `u2hbsx0o2u8iix2hgvkfenfx` (isolated).

**CPU gate remains open / not passed.** Continue collecting version-filtered scheduled invocation records over a representative full day. Investigate why the isolated candidate can reach 19 ms despite bounded diagnostic work. Keep public action behaviour unchanged while diagnosing; no deployment or configuration change has been made.

## Follow-up trace inspection — isolated 19 ms invocation (2026-12-10, 11:46 UTC)

The isolated candidate's 19 ms scheduled invocation at 2026-12-10 11:15:08 UTC was traced through Workers Observability. It belongs to version `99215a3d-8b91-4080-9688-57a240168eb7`, outcome `ok`, Cron `15,45 * * * *`, and had approximately 1,527 ms wall time / 19 ms CPU time. The trace contains seven D1 spans (six reads and one `INSERT ... ON CONFLICT DO NOTHING` heartbeat-event write, plus the scheduled root span); the individual reported D1 SQL execution times were all under 2 ms. This does not establish that D1 caused the CPU spike. The 11:45 UTC isolated invocation on the same version measured 6 ms; the four current-version readings remain 8, 7, 19 and 6 ms. The reason for the 19 ms outlier is still unknown and must be investigated from the runtime path / additional traces. No D1 writes were issued by this inspection; the D1 write shown above is part of the historical Worker trace.

The live current-version sample is 10, 10, 10 and 11 ms (11:45 UTC was 11 ms). The isolated current-version sample is 8, 7, 19 and 6 ms. Each sample contains only four Cron invocations. Both versions have at least one observed invocation above 10 ms; the isolated version has more measured headroom in three of four samples, but has not passed the CPU gate.

## Deployed-bundle versus offline source reconciliation (2026-12-10)

The offline GitHub branch `rusty-source-clean-review` is present in `neillwilliammartin-web/rusty-engineering-record` at commit `cd8fec14a7c9a59cfc27df2cad9ca9a98fcb2a7e` (2026-12-09 22:45 UTC). Its source files confirm `maxStepsPerCron` defaults to 2 and the runtime factory passes `maxPosts: 1` to the notification synchronizer. The deployed live and isolated Worker bundles also contain those same settings. The notification synchronizer's own default is `maxPosts = 20`, but the runtime factory overrides it to 1.

The live and isolated deployed bundles both contain `OFFICIAL_CRON = '15,45 * * * *'`, `DEFAULT_MAX_STEPS_PER_CRON = 2`, and the runtime `maxPosts: 1` override. However, the offline GitHub source branch currently says `OFFICIAL_CRON = '*/15 * * * *'`. That is a material source/deployment mismatch: it must be reconciled before treating this branch as the exact source of either deployed build or using it for a redeployment. The branch's `staging/rusty-balls-v1-staging-readonly.js` is a 135-line read-only helper, not the complete deployed Worker bundle.

The live and isolated deployed bundles share the same scheduler/runtime core bounds in the inspected sections. The isolated bundle adds the test-only diagnostic entry points and fixture guards; that alone does not prove it has a different or lower-CPU production scheduler. Current-version telemetry (four Cron invocations each) is live 10, 10, 10, 11 ms and isolated 8, 7, 19, 6 ms. The isolated median is lower in this tiny sample, but its 19 ms outlier means the CPU gate remains open. No live deployment/configuration was changed.

## Invocation trace comparison (2026-12-10, 11:46 UTC)

Version-filtered trace comparison across the four current Cron runs per Worker shows:

- Live version 58: every invocation had two D1 spans; CPU was 10, 10, 10 and 11 ms. Combined D1 SQL time per trace was approximately 1.45–2.30 ms.
- Isolated version 86: three invocations had two D1 spans and CPU of 8, 7 and 6 ms. The 19 ms outlier had seven D1 spans: an `INSERT ... ON CONFLICT DO NOTHING`, an `UPDATE` to the operation-mode record, and five `SELECT` operations. Total measured D1 SQL execution time for that trace was approximately 3.08 ms.

This shows the outlier coincided with additional D1/runtime operations, but SQL execution time itself does not account for the 19 ms CPU. It is a lead for the next investigation, not a proven root cause. The telemetry contains only root invocation and D1 spans for these runs; it does not yet expose scheduler-step CPU breakdowns.

## Isolated Cron workload caveat (2026-12-10)

The isolated Worker version 86 `scheduled()` entry point does not execute the live production runtime with real Moltbook/AI network behaviour. Its deployed code constructs `testRuntime()` with a fixture-only fetch adapter, deterministic clock, disabled notification draft replies, public actions disabled, `maxStepsPerCron: 2`, and no-op sleep. Therefore its Cron CPU readings measure the isolated test harness and D1 test-state work, not an apples-to-apples production workload comparison with live Rusty. This is intentional for safety, but it limits what can be concluded from the 8/7/19/6 ms sample. The candidate's HTTP diagnostic routes also use fixture-only network behaviour. Any future candidate comparison must label the workload mode explicitly.

## Wrangler deployment-config audit (2026-12-10)

The offline branch contains three materially different Wrangler configurations; none should be selected for deployment without an explicit reconciliation:

- `wrangler.production-live.jsonc`: targets `rusty-balls-v1-staging-readonly`, binds the live D1 database, has `RUSTY_LIVE_TEST_MODE=false` and `RUSTY_PUBLIC_ACTIONS_ENABLED=true`, but schedules `*/15 * * * *` (four runs per hour). The currently deployed live Worker is configured for `15,45 * * * *` (two runs per hour). Deploying this file would change the production cadence and could double scheduled workload.
- `wrangler.live-observation.jsonc`: targets the same live Worker and live D1, schedules every minute, sets `RUSTY_LIVE_TEST_MODE=true`, and also sets `RUSTY_PUBLIC_ACTIONS_ENABLED=true`. This is not safe to deploy as a production observation config without a separate, explicit safety review; it would schedule 60 runs/hour.
- `wrangler.jsonc`: targets `rusty-balls-v1-final`, binds the live D1 database, has live test mode false but public actions false, and does not declare a Cron trigger.

The current deployed live Worker settings remain the authority: version 58, Cron `15,45 * * * *`, live mode false, public actions true. These config files are candidate artifacts only. **Do not run `wrangler deploy` from this branch** until the intended Worker, Cron cadence, public-action flag, and bindings have been reconciled against Cloudflare's live settings. No deploy was run.

## Live scheduler stop: root cause found (2026-12-10, 11:53 UTC)

Read-only inspection of the live D1 database and deployed Worker source identified why Cron wakes after 03:45 UTC were returning `stay-off`.

**Live operation state**
- The latest live heartbeat report was `rusty-normal-20261210034500000`, created 03:45:48 UTC and updated 03:46:00 UTC, with status `allowance-exhausted`.
- The live `operation_mode` record is `mode=off`, `stopReason=allowance-exhausted`, `offUntil=2026-12-11T00:00:00.000Z`, with the next official heartbeat marked 00:15 UTC on 11 December.
- Subsequent scheduled Cron invocations still fire, but log `ran=false`, action `stay-off`, `publicWrites=0`. The scheduler is intentionally suppressing work; this is not evidence that the Cron trigger stopped firing.

**Which allowance was actually exhausted**
- `aiVerificationChecks`: measured use 662.766 AI Neurons against a 540 working/daily limit; remaining 0; status exhausted.
- Overall `aiNeurons`: measured use 1,494.634 against a 7,201 working limit (10,000 daily limit); remaining 5,706.366; status available.
- `aiNotificationReplies`: 831.868 / 2,205; available.
- Public notification replies: 9 / 15; available.
- Comment reply attempts: 9 / 45; available.
- Other resource buckets shown in the report were not exhausted.

The verification bucket exceeded its 540 limit by 122.766 (about 22.7%). The reservation ledger showed 18 measured verification calls totalling 662.766; the reservation estimates totalled 3,017. The reason for the overshoot relative to the configured reservation estimates still needs a separate audit (including actual-vs-estimated usage and any overlapping reservations).

**Exact software defect**
The deployed live bundle contains this global decision in `src/persistence/d1-heartbeat-runtime.js`:
`Object.values(resources).some((item) => item?.status === 'exhausted')`.
If any single resource bucket is exhausted while a step is deferred or safe-work-pending, the heartbeat report is marked `allowance-exhausted`. The scheduler then calls `lockOperationModeUntilMidnight`, switching the entire agent off. This contradicts the agreed failure-isolation rule. The same global-lock logic is present in isolated Worker version 86.

**Offline fix and regression evidence**
- Updated the offline source branch `rusty-source-clean-review` to keep deferred/safe-work-pending steps at `completed-with-holds`, list the exhausted resource buckets in the heartbeat report, and leave unrelated work eligible.
- The per-bucket reservation gate remains enforced: the new regression test proves a further verification reservation is denied after that lane is exhausted, while `runScheduledStep` remains in `normal` mode.
- Full suite: **679 passed, 0 failed, 0 skipped**. `git diff --check` passed.
- GitHub branch updates were published through the GitHub integration: source commit `6182aaaf79de739fc16b176dde18ddea13096522`; regression-test commit `5688213331b9b59cf10bff5b57fe6b5e8690ccaa`.
- These are offline source changes only. Neither live Rusty nor the isolated Cloudflare Worker has been redeployed with this fix. Live D1 operation mode has not been changed.

**Current release blockers**
1. Build and deploy this corrected source to the isolated Worker only, then verify lane exhaustion leaves it running and the relevant lane remains blocked.
2. Audit why measured verification use exceeded the configured 540 limit despite reservations.
3. Collect a larger, version-filtered CPU sample; the earlier four-sample current-version results still include 11 ms live and 19 ms isolated readings above the Free 10 ms limit.
4. Do not re-enable the live Worker or promote code until the isolated regression and CPU/usage gates have been checked and the live-state reset is explicitly authorised.

## Deployed KV binding audit (2026-12-10)

A fresh read of Cloudflare settings and the complete deployed content bundles shows:

- Live Rusty version 58 has only AI and D1 service bindings plus text/secret environment bindings. It has **no KV namespace binding**.
- A scan of the full live deployed bundle (1,866,906 characters returned by the content endpoint) found no `kv_namespace`, `kv_namespaces`, `KV_NAMESPACE`, `env.KV`, `KV.put(`, `kv.put(` or `.put(` references.
- Isolated version 86 has one `TEST_KV` namespace binding in its settings, but its deployed bundle (742,279 characters) contains none of those KV references either.

This is strong evidence that the current live Rusty Worker has no direct Workers KV namespace write path. It does **not** prove that the account-wide 1,000-put quota is safe: another Worker or service in the same account could still consume it, and the historical KV incident's origin has not been fully attributed. Keep the account-wide KV incident status as partially verified, not conclusively closed. No KV data or settings were changed.

## Root-cause narrowing — bounded notification workload (2026-12-10)

Read-only inspection of the isolated D1 test records for the 11:15 UTC 19 ms Cron run confirms only `step-1` ran. It saw 20 unread notifications, checked one post and two comments, saved two notification-seen records, and finished `safe-work-pending` because the isolated test adapter deliberately disables notification reply drafting. The scheduler treats `safe-work-pending` as terminal, so it did not execute step 2. The 19 ms reading is therefore a single-step notification workload, not two steps consuming the CPU budget.

The deployed runtime factory passes `maxPosts: 1` to the notification synchronizer. In the notification-sync implementation, this limits the number of unique post comment lists fetched; it does **not** cap the size of the raw notification list parsed or the number of comment entries returned for the selected post (`maxCommentsPerPost` defaults to 100). The implementation still normalizes and filters the full notification list, builds unique post/comment ID sets, and processes comments for the selected post. This is the next bounded-work audit target. Do not reduce these limits blindly: ensure deferred notifications/comments remain recoverable and are not silently skipped.

## Offline notification CPU optimization (2026-12-10)

The 11:15 isolated trace exposed repeated D1 lookups in the notification path. The synchronizer previously pre-read each notification, then the D1 `saveNotification` method repeated a lookup, inserted if absent, and read the row back. For a new notification this was four D1 round trips across the caller and repository. The offline candidate now adds `getOrCreateNotification`: one read plus one insert for a new row, and one read for an existing row. Existing notification records are returned unchanged, preserving the previous behaviour when an upstream comment is edited. Other repository implementations retain the old fallback path.

Tests added for the fast path and D1 statement count: new row = 2 statements; existing row = 1 statement; existing content remains unchanged. Full offline suite now passes **682/682** (0 failures, 0 skipped). `git diff --check` is clean.

Local source branch commits: `f41aa6d` (`fix: isolate exhausted AI budget lanes`) and `77a9992` (`perf: reduce notification D1 round trips`). The persistent workspace is clean, but the branch is two commits ahead of `origin/rusty-source-clean-review`. A Git push was attempted and failed at SSH host-key verification, so these two commits are **not yet on the GitHub remote branch**. They are not deployed to Cloudflare. No live Worker, live D1, public-action setting or KV namespace was changed.

## Cloudflare CPU limit interpretation (2026-12-10)

Cloudflare's current Workers limits documentation lists 10 ms CPU per Cron invocation on Workers Free and notes built-in isolate flexibility for infrequent overruns; consistently exceeding the configured limit can still terminate execution. The four current live samples (10, 10, 10, 11 ms) and isolated fixture samples (8, 7, 19, 6 ms) all have telemetry outcome `ok`, which is compatible with occasional-overrun flexibility but does not establish sustained compliance. Both Workers report `usage_model: standard` and `user_limits: null` through the API; this does not by itself identify the account's billing plan. Continue to use 10 ms as the conservative target and collect a larger sample before closing the CPU gate.

## Source provenance and isolated candidate mismatch (2026-12-10)

A new repository-wide source scan found that the offline development workspace does **not** contain the deployed isolated Worker v86 diagnostic wrapper routes (`/active-cron-step`, `/profile-check`, `/notification-sync`, `/active-heartbeat`, `/d1-replay`) or its `isolatedCpuDiagnosticInFlight` guard. Those strings are absent from `src/`, `staging/`, and the rest of the tracked workspace (excluding dependencies). The isolated v86 bundle demonstrably contains those routes and fixture-only wrappers. Therefore the deployed isolated Worker cannot currently be reproduced from the checked-in offline source tree as-is. Treat the isolated v86 as a separate deployed artifact whose exact source/provenance must be recovered before claiming the offline candidate is the same build or attempting an upgrade.

The offline source candidate itself passed a Wrangler production-config dry run: 631.95 KiB upload estimate (154.81 KiB gzip), bindings resolve to live D1 and AI, live mode false, public actions true. This is a build check only, not deployment. Its production config still schedules `*/15 * * * *` (four times/hour), while the deployed live Worker schedules `15,45 * * * *` (twice/hour); do not deploy that config as-is.

A GitHub push retry was blocked before host verification because the workspace could not retrieve an SSH host key from github.com (no key returned). The official published GitHub ED25519 fingerprint was checked, but no key was accepted and no push occurred. Local commits remain two ahead of `origin/rusty-source-clean-review`; untracked `live-v58/` extraction artifacts remain outside the commits. No Cloudflare resource was changed.

## Live v58 source reconciliation and allowance correction (2026-12-10, 12:02 UTC)

**Correction to the earlier diagnosis:** the 03:45 D1 heartbeat report was written by the *previous* live deployment, before live Worker version 58 was deployed at 09:47 UTC. The 540 verification-lane limit and broad "any bucket exhausted" stop rule in that report must not be attributed to current version 58.

### Current deployed configuration (read-only source-map inspection)

Both current deployed Workers were checked:
- Live Moltbook-connected Worker: `rusty-balls-v1-staging-readonly`, version 58.
- Isolated no-public-actions Worker: `rusty-isolated-test-worker-20261209`, version 86.

Both contain the updated verification workload configuration: 18 calls, model `@cf/google/gemma-4-26b-a4b-it`, maximum input 4,000 characters and output cap 192 tokens. Using the deployed reservation formula, this allocates **1,620 Neurons** to verification checks (90 per call), rather than the old 540. The current configured overall AI working budget is **8,281 Neurons**, leaving a **1,719-Neuron** safety reserve within the 10,000 daily allowance.

Both deployed versions also use a narrower global stop check: only exhaustion of the shared parent `aiNeurons` bucket sets the global allowance-exhausted state. The earlier build that wrote the 03:45 report stopped for any exhausted bucket. The D1 operation-mode record remains off until 00:00 UTC on 11 December, with the first official heartbeat at 00:15 UTC. The 662.766 verification usage in the old report is below the current version 58 verification allocation of 1,620, but this newer allocation has not yet been confirmed by a natural live heartbeat.

### Source parity finding

The offline GitHub branch `rusty-source-clean-review` was not an exact copy of the current deployed source: **18 of 53 source modules differed** from the live version 58 source map. Examples included runtime-factory AI budgets, verification handling, notification sync and scheduler/runtime code. Do not deploy that branch as-is.

A separate persistent-workspace branch, `rusty-live-v58-reconciled`, was created. It restores those 18 modules from the live version 58 source map, applies a stronger lane-isolation improvement to the current runtime (including the shared AI parent pool), and updates regression/replay tests. Local commit: `64ae0f3` — “Reconcile Rusty source with live Worker v58 and isolate allowance holds”.

**Verification:** full current-source test suite **683 passed, 0 failed, 0 skipped**; `git diff --check` passed. This is an offline test result. The new local branch has not yet been published to GitHub or deployed to Cloudflare. The previous `rusty-source-clean-review` branch remains preserved.

### Remaining operational checks

- At the next official live heartbeat (00:15 UTC, 11 December), verify that operation mode resumes and the current 1,620 verification allocation is reflected in the live report.
- Verify that an exhausted individual lane, or the shared AI parent pool, holds only AI-dependent work in the reconciled candidate while non-AI work remains eligible.
- CPU remains unproven against Cloudflare's Free 10 ms per-invocation limit. Existing small samples included 11 ms on live version 58 and 19 ms on isolated version 86; obtain a larger, version-filtered sample.
- The integrated 24-hour all-workload replay and actual account-wide AI usage still need real-runtime evidence.

**Production safety:** no live D1 writes, Worker setting changes, deployments or public actions were made during this reconciliation. No manual reset of the live operation-mode record was made; it is scheduled to expire at midnight. Barry Onions remains strictly out of scope.

## Cloudflare CPU telemetry and off-mode preflight candidate (2026-12-10, 12:42 UTC)

### Actual Workers Observability readings

Cloudflare Workers Observability telemetry was queried for scheduled invocations of the exact deployed versions from 09:47 to 12:30 UTC.

| Worker/version | Per-invocation CPU (ms) | Average | Maximum | P95 |
|---|---:|---:|---:|---:|
| Live Rusty v58 | 10, 10, 10, 11, 5, 14 | 10.0 ms | 14 ms | 14 ms |
| Isolated v86 | 8, 7, 19, 6, 7, 8 | 9.17 ms | 19 ms | 19 ms |

All six live v58 invocations were confirmed as `ran=false`, `action=stay-off`, `stepCount=1`, `maxStepsPerCron=2`, and `publicWrites=0`. They measured the **idle/off path**, not active Rusty work. The isolated v86 samples include one 19 ms outlier at 11:15 UTC; the other four were 6–8 ms. The sampled invocations had successful outcomes; no CPU-limit termination was observed.

Cloudflare documents a 10 ms Free-plan CPU limit per Cron invocation, with tolerance for infrequent overruns. Five samples are too few to establish a reliable percentile, and the active live workload has not yet been measured. Treat the CPU gate as **not yet proven**.

The Worker profiling endpoint returned “no recent executions for this Worker” even when queried shortly after the 12:45 Cron. This profiling endpoint has not provided a CPU profile for these short scheduled invocations; use Observability telemetry for per-invocation CPU until a supported profiling path is established.

### Offline CPU improvement

A further offline branch, `rusty-cpu-preflight`, was committed in the persistent Vercel workspace:
- Commit: `f858376` — “Add lightweight D1 preflight for off-mode Cron”.
- Parent: `ce576c2` — live v58 source reconciliation.
- It performs a single lightweight D1 read of the `operation_mode` record before loading the heavy runtime bundle.
- If the mode is still off, it returns `stay-off` with zero steps and zero public writes, and emits a `preflight=true` telemetry log.
- If the marker is expired, malformed, absent, or the D1 read fails, it fails open to the normal runtime. The full runtime factory is dynamically imported only when work is allowed.
- This is intended to reduce CPU on off-mode Cron invocations; it has **not** yet been measured on Cloudflare or deployed.

**Offline test evidence:** `npm test` — **687 passed, 0 failed, 0 skipped**, duration approximately 14.38 seconds. `git diff --check` passed and the working tree is clean. This remains offline evidence only.

### Live state and safety

The live D1 operation-mode row still says `mode=off`, `offUntil=2026-12-11T00:00:00.000Z`, with first official heartbeat `2026-12-11T00:15:00.000Z`. The last logical heartbeat marker remains 03:45 UTC from the earlier build. No manual reset was made.

No Cloudflare Worker settings, schedules, deployments, live D1 records or public actions were changed during this work. The local code branches are committed in the persistent Vercel workspace but have not yet been pushed to GitHub; the GitHub engineering documentation is up to date. The isolated Worker remains the safe test target, and live Rusty remains untouched.

### Sixth Cron sample update (12:47 UTC)

The 12:45 UTC Cron added a sixth sample for each version:
- Live v58: **14 ms** at 12:45:47 UTC. The corresponding structured log confirms `ran=false`, `action=stay-off`, `stepCount=1`, `maxStepsPerCron=2`, `publicWrites=0`.
- Isolated v86: **8 ms** at 12:45:08 UTC (wall time 593 ms).

Updated six-sample aggregates:
- Live v58: average **10.0 ms**, maximum/P95 **14 ms**. All six were off-mode/no-work invocations, so active workload CPU remains unmeasured.
- Isolated v86: average **9.17 ms**, maximum/P95 **19 ms**. Five of six were 6–8 ms; one earlier run reached 19 ms.

The CPU preflight candidate is not deployed. The live idle-path 14 ms result strengthens the case for validating the D1-only preflight in an isolated deployment before any live change.

## Cloudflare-only source recovery update (2026-12-10)

The Rusty workflow is Cloudflare + GitHub. Vercel is no longer part of the intended development/deployment path. The prior Vercel sandbox has stopped; no further Rusty work should depend on it.

### Isolated v86 entrypoint recovered

A fresh read-only retrieval of the deployed Cloudflare bundle for `rusty-isolated-test-worker-20261209` (version 86, `99215a3d-8b91-4080-9688-57a240168eb7`) confirmed the separate `src/worker/isolated-test-entry.js` module contains the custom diagnostic routes, fixture payloads, and `isolatedCpuDiagnosticInFlight` lock. Its behaviour remains fixture-only: it constructs a test runtime with a non-real API key, zero-UUID test identity, public actions disabled, and blocks outbound non-GET requests. The wrapper provides `/active-cron-step`, `/profile-check`, `/notification-sync`, `/active-heartbeat`, and `/d1-replay` diagnostics.

The exact deployed entrypoint module was recovered from Cloudflare and archived in GitHub branch `rusty-source-clean-review` at `recovered/isolated-v86/isolated-test-entry.bundle.js`. GitHub commit: `5ca0a028f308a0d79adcfc7ef865e9269138e228`. Integrity checks: 40,310 characters; diagnostic route marker, lock, and outbound-block marker present. This is an archived deployed bundle module, not yet a cleaned-up source implementation or a reproducible full Worker source tree.

### Source parity remains unresolved

Selected deployed isolated v86 source modules were compared against the GitHub branch `rusty-source-clean-review`. All five sampled modules differ in both size and content:

- `src/worker/isolated-test-entry.js`: deployed 40,310 characters vs GitHub 8,353.
- `src/worker/scheduled-handler.js`: deployed 4,177 vs GitHub 4,216.
- `src/worker/runtime-factory.js`: deployed 20,499 vs GitHub 16,817.
- `src/platform/moltbook-notification-sync.js`: deployed 33,503 vs GitHub 29,588.
- `src/persistence/d1-heartbeat-repository.js`: deployed 56,323 vs GitHub 47,064.

The deployed and GitHub modules are not byte-identical; these differences may include bundler transformations as well as real source changes, so this is a provenance mismatch, not by itself proof of a runtime defect. Do not deploy the GitHub branch to either Worker until a complete source/build reconciliation is completed. Recovering the isolated entrypoint alone does not make the full isolated build reproducible.

### CPU instrumentation clarification

The diagnostic lock name and fixed CPU-labelled fixtures do not measure CPU. No `cpuTime`, `cpuMs`, `cpu_ms`, or `process.cpuUsage` instrumentation was found in either deployed bundle. The prior Cloudflare Observability CPU readings remain the actual measurement source; the sample is still small and the active live workload has not been proven below the 10 ms conservative target.

### Current operational boundary

- No live Worker deployment, settings, schedule, D1, KV, or public action was changed.
- The recovered entrypoint is an evidence archive on the GitHub source branch only; it was not deployed.
- Continue using Cloudflare as the runtime authority and GitHub as the source/evidence repository. Do not use the stopped Vercel sandbox as a dependency.
- Next: recover and compare the remaining isolated v86 modules, then create a clean, reproducible isolated build/config with isolated D1/KV only, public actions false, no Moltbook credentials, fixture-only network, and Cron `15,45 * * * *`. Keep the live Worker untouched until the isolated build is proven.

## Fresh Cloudflare CPU and live-state check (2026-12-10, 12:57 UTC)

A new read-only Workers Observability query covered the preceding 24 hours and grouped scheduled invocation CPU by Worker name and exact deployed version. Query run: `ppa91qolw72jjy99x7tkme9x`; query was dry-run (no saved query mutation). Exact current-version results:

| Worker/version | Scheduled invocations | Average CPU | P95 CPU | Maximum CPU | Workload status |
|---|---:|---:|---:|---:|---|
| Live `rusty-balls-v1-staging-readonly`, v58 `baf7a935-f8ac-4ea4-a3ee-2a02e8459b1d` | 6 | 10.0 ms | 14 ms | 14 ms | All six were `ran=false`, `action=stay-off`, zero public writes; idle/off path only |
| Isolated `rusty-isolated-test-worker-20261209`, v86 `99215a3d-8b91-4080-9688-57a240168eb7` | 6 | 9.17 ms | 19 ms | 19 ms | Fixture-only test harness; one 19 ms outlier |

The live v58 CPU observations were 14, 5, 11, 10, 10, 10 ms. The isolated v86 observations were 8, 7, 6, 19, 7, 8 ms. Each scheduled event has a paired Worker span/log event, so the raw event query returned 18 telemetry events for 12 Cron invocations; CPU values above count only the invocation events, not duplicate spans. The query also included older Worker versions; their higher CPU values were excluded from the current-version figures.

**Live operational state rechecked directly in the live D1 database:** the singleton `operation_mode` row remains `mode=off`, `stopReason=allowance-exhausted`, `offUntil=2026-12-11T00:00:00.000Z`, and `firstOfficialHeartbeatAt=2026-12-11T00:15:00.000Z`. No manual reset or D1 write was made. Consequently the six current live CPU samples are not representative of active Rusty workload. Unless the state changes through its scheduled expiry, the next official work slot is 00:15 UTC on 11 December.

**CPU gate remains open.** Live off-mode averages at 10 ms with a 14 ms maximum; isolated fixture mode averages 9.17 ms with a 19 ms maximum. Neither proves active-workload compliance or sustained headroom. The next natural live heartbeat must be observed before any conclusion about current AI allowance configuration or normal operation.

No Worker deployment, configuration, schedule, live D1 row, KV namespace or public action was changed during this check.

## Extended isolated v86 recovery archive and GitHub CI check (2026-12-10, 13:05 UTC)

### Recovered deployed modules archived in GitHub

Five high-priority source-map modules from isolated Worker v86 were retrieved directly from Cloudflare and archived on GitHub branch `rusty-source-clean-review`:

- `recovered/isolated-v86/isolated-test-entry.bundle.js` — 40,310 characters.
- `recovered/isolated-v86/src_worker_scheduled-handler.js.bundle.js` — 4,177 characters.
- `recovered/isolated-v86/src_worker_runtime-factory.js.bundle.js` — 20,499 characters.
- `recovered/isolated-v86/src_platform_moltbook-notification-sync.js.bundle.js` — 33,503 characters.
- `recovered/isolated-v86/src_persistence_d1-heartbeat-repository.js.bundle.js` — 56,323 characters.

Manifest: `recovered/isolated-v86/README.md`. Every archived file was re-fetched from GitHub and matched its extraction length and FNV-1a checksum. These are bundler-transformed deployed module sections, not guaranteed original source files or independent deployment inputs. The deployed bundle contains 53 module sections; 5 are now archived, so recovery is partial.

GitHub archive commits on `rusty-source-clean-review` include entrypoint `5ca0a028f308a0d79adcfc7ef865e9269138e228`, D1 repository module `ae26da6886597c058d31a1b6cd7ab36880add3dc`, and manifest `a64947da9c2c15c935c7bf9d9cdc7c53d4559dbf` (plus the three other recovered-module commits). This is source/evidence preservation only; no deployed Worker was changed.

### GitHub Actions evidence

The existing GitHub Actions workflow `Rusty review checks` ran successfully for source commit `cd8fec14a7c9a59cfc27df2cad9ca9a98fcb2a7e` (run ID `48423527327`). The job ran the full suite: **678 passed, 0 failed, 0 skipped**, then completed a Wrangler dry run. The dry run reported 630.85 KiB upload / 154.61 KiB gzip and resolved live D1, AI, live agent variables, and public actions enabled. It did not deploy. This run predates the later local 682-test result and the new archive commits; it is not CI evidence for the latest archive branch head or current deployed bundles.

### Unpushed local commit correction

The earlier local commits `f41aa6d` and `77a9992` were not published to the GitHub branch. A direct GitHub fetch of `77a9992` returned 404 (no commit found). The prior Vercel sandbox is stopped and no longer available, so these unpushed commits cannot currently be retrieved from that workspace. Their changes are documented in this file but must be reimplemented and tested on the GitHub source branch if still required. Do not claim those commits are safely preserved or deployed.

### Remaining release boundary

The current GitHub candidate source still differs from the recovered deployed modules. Recover the remaining 48 isolated v86 module sections, identify the correct original source/build relationship, reconcile the Wrangler configuration and Cron cadence, and run GitHub Actions tests on the reconciled branch. Keep the isolated Worker as the only deployment target for the first candidate build, with isolated D1/KV, public actions disabled and fixture-only network. Live Rusty remains off until its existing D1 expiry at 00:00 UTC on 11 December; the next official slot is 00:15 UTC. No manual reset, D1 write, Worker setting change or deployment was performed.

## Isolated v86 core-runtime archive expansion (2026-12-10, 13:10 UTC)

The Cloudflare-to-GitHub recovery archive now contains **9 of 53** deployed isolated v86 module sections (approximately 281,000 characters), including the isolated entrypoint, scheduler, runtime factory, heartbeat engine/scheduler, D1 heartbeat runtime/repository, Moltbook heartbeat platform and notification synchronizer. The archive manifest is `recovered/isolated-v86/README.md` on `rusty-source-clean-review`, latest manifest commit `ea85846f84f91195ecacfa90d85c4d98882cec9e`. Each recovered module was re-fetched from GitHub and verified against its extraction character count and FNV-1a checksum.

This gives us a preserved, auditable copy of the key deployed runtime sections to compare against the candidate source branch. It is still not the complete 53-module source tree and does not establish a reproducible build. Continue recovery of the remaining 44 sections, prioritising research, verification, AI writing and persistence dependencies before attempting a full source reconstruction. No Worker deployment or production resource changes were made.

## Fresh binding and KV-quota attribution check (2026-12-10)

Read-only Cloudflare settings inspection of the two authoritative Rusty Workers confirms:

- Live `rusty-balls-v1-staging-readonly`: bindings are AI, live D1, Moltbook agent ID/name/API-key secret, default submolt, live-test-mode and public-actions flags. **There is no KV namespace binding on the current live Worker.**
- Isolated `rusty-isolated-test-worker-20261209`: bindings are isolated D1, isolated test identity/configuration, public-actions flag, and one `TEST_KV` namespace (`f5d978ef948d4d09a92e8ef26c6a4c34)). It has no AI or Moltbook API-key binding.

Both Workers have Cloudflare Observability enabled, with persisted invocation logs and traces at 100% head sampling. This confirms the telemetry path is configured; the CPU data above was obtained from the Workers Observability telemetry API.

**KV quota attribution remains unresolved, but the live Rusty Worker itself has no KV binding in its current settings.** The isolated Worker has a test-only KV binding. Therefore, the 1,000-put daily limit email cannot be attributed to the current live Worker from its present bindings. It may refer to another historical/test Worker or another namespace in the account; do not assume it is the active live Rusty runtime. No namespace counters or unrelated Workers were inspected or changed during this check. Before any migration, identify the exact namespace and producer from the email/usage evidence. No KV writes, deletes, namespace edits or live Worker changes were performed.

### Further isolated source recovery

Additional small isolated v86 modules have been archived on `rusty-source-clean-review`:

- `src/domain/limits.js`, `comment-policy.js`, `jobs.js`, `public-actions.js`, `time.js`, `post-slots.js`, `heartbeat.js`
- `src/content/inspiration-library.js`, `idea-bank.js`
- `src/application/priority.js`

The archived files retain the deployed module-section text and are evidence artifacts, not clean original sources. Some archive writes committed before a GitHub branch conflict interrupted a multi-file batch; the files listed above were individually checked as present except the final `idea-bank.js` write, which failed and remains pending. The 80 KB `idea-cards.js` and other larger modules remain to recover. No deployment has been attempted.

## KV quota investigation narrowed to retired importer binding (2026-12-10)

A read-only settings check of the known retired Rusty Workers found one additional historical KV binding:

- `rustybollocks-moltbook-agent-rebuilt-staging` (previously tagged `retired-not-live`) has a KV binding named `V3_LEGACY_IMPORT` to namespace `433118cd75804ba290d6411138a418fd`.
- The old `rustybollocks-moltbook-agent` has D1 only, no KV binding.
- `rustybollocks-moltbook-agent-rebuilt-recovery-staging` has no KV or D1 binding in its current settings.
- `rustybollocks-ai-agent-candidate-test` has D1 only.

Together with the earlier finding that the current live Worker has no KV binding and isolated v86 has only its test KV namespace, the retired V3 legacy importer is now a plausible source of the KV put quota email. This is **not yet proven**: no KV usage counters or producer logs have been attributed to namespace `433118cd75804ba290d6411138a418fd`. The namespace and Worker remain untouched. The next safe step is to inspect read-only KV usage/analytics for that exact namespace and its retired Worker activity, not to delete or alter it.

## Isolated v86 archive expanded to core departments (2026-12-10, 13:15 UTC)

The deployed isolated v86 archive now contains **14 of 53 module sections**, approximately 432,000 characters. In addition to the previously listed core runtime files, the archive now includes the AI writing service, D1 research repository, Moltbook research sources, research cycle and Moltbook verification handler. All 14 archived files were fetched back from GitHub and verified against their recorded character lengths and FNV-1a checksums. Updated manifest commit on `rusty-source-clean-review`: `bcd2198ed0626fc43a3e6d236487032d155e7c72`.

This is enough to preserve most high-value runtime/department modules for comparison, but 39 module sections remain unarchived. Keep the source-recovery gate open; no candidate build is reproducible yet. Continue to use only Cloudflare for deployed runtime inspection and GitHub for source/evidence work. No Vercel workspace is being used.

## Isolated v86 archive progress — 33/53 modules (2026-12-10)

Continued recovery from the deployed Cloudflare v86 bundle added three research modules to the GitHub archive branch `rusty-source-clean-review`:

- `src/research/d1-community-action-budget.js` (7,409 characters; commit `ba67fe168ae69f6217408d3ea33ce802f0ec854d`)
- `src/research/d1-research-repository.js` (6,881 characters; committed and confirmed present after the GitHub API returned an ambiguous 422 response)
- `src/research/rss-reader.js` (7,193 characters; commit `08d680857f026ab05a28b156be47367eaccd555e`)

The archive manifest now records 33 of 53 module sections. The attempted extraction of `src/content/moltbook-comment-draft.js` did not return a usable response and was not committed. The complete archive remains incomplete and cannot yet be used to reproduce or deploy v86.

The KV investigation now points to the retired `rustybollocks-moltbook-agent-rebuilt-staging` legacy importer as one plausible source because it alone among the sampled retired Rusty Workers has the `V3_LEGACY_IMPORT` KV namespace binding. This is still unproven without namespace-level usage attribution. Current live Rusty has no KV binding. Do not change or delete the legacy namespace until usage evidence is confirmed.

## Isolated v86 source recovery extended to 38/53 (2026-12-10)

Five further deployed bundle modules were recovered directly from Cloudflare and committed to `rusty-source-clean-review`: `src/content/idea-bank.js`, `src/content/moltbook-comment-draft.js`, `src/domain/resource-ledger.js`, `src/content/inspiration-context.js`, and `src/content/moltbook-performance-guidance.js`. The archive README lists exact file paths, lengths and commit references. This raises the recovered total to 38 of 53 modules. The remaining 15 modules include the largest runtime and content components, so source/build reconciliation is not complete.

The recovered files are deployed bundler module sections. They preserve the code currently in Cloudflare but may differ from original authored source due to bundling/transforms. They are not yet a buildable source tree. Do not deploy them or assume that the candidate branch is equivalent to deployed v86.

## KV quota investigation: current live Rusty ruled out; retired test runners are candidates (2026-12-10)

A read-only inventory of all 52 Workers whose names begin with Rusty found KV bindings on 15 Workers total. The current live Worker has **no KV binding**. The isolated test Worker has only `TEST_KV`. The remaining 13 KV-bound Workers are tagged `retired-not-live` and have no Cron triggers in their current settings. This is a much stronger explanation for the quota email being associated with historical test infrastructure rather than the active Moltbook-connected Rusty, although it does not by itself prove which namespace exhausted the daily quota.

The strongest code-level write candidates among those retired test Workers are:

- `rusty-readback-real-do-test`: `READBACK_KV` namespace `9af3cd59529b40dba407e5fab52e8dac`; deployed bundle contains 15 explicit `READBACK_KV.put` call sites and 26 `READBACK_KV.get` call sites.
- `rusty-ai-recovery-real-do-test`: shared `RESULTS` namespace `4fa324e302644d85951ca60da3a4ea52` and `MEMORY` namespace `3cf238dba90a4552a7ac352b1dadd5b5`; deployed bundle contains 2 `RESULTS.put` and 6 `MEMORY.put` call sites.
- `rusty-ai-caller-regression-runner-20261127`, `rusty-ai-failure-orchestrator-20261127`, `rusty-ai-recovery-missing-record-runner-20261127`, `rusty-ai-recovery-review-check-20261127`, `rusty-ai-test-caller-a-20261127`, `rusty-v126-isolation-runner-20261128`, and `rusty-v133-full-suite-runner-20261128` also contain explicit `RESULTS.put` call sites against shared namespace `4fa324e302644d85951ca60da3a4ea52`.
- `rusty-regression-harness-20261123`, `rusty-rollback-compat-test-20261128`, and `rusty-rollback-lab-20261128` contain `MEMORY.put` call sites in retired test code.
- The retired `rustybollocks-moltbook-agent-rebuilt-staging` V3 legacy importer has the `V3_LEGACY_IMPORT` KV binding but its deployed bundle has no `put` call sites; it uses `V3_LEGACY_IMPORT.get` only. It has no Cron trigger. It is therefore not the strongest put-quota candidate.

A seven-day Workers Observability query for five of the larger retired test workers showed historical request activity on 3–6 December and no aggregated events in the later 7–10 December intervals. The raw events included read-only audit requests to `rusty-ai-recovery-real-do-test`, which returned safe refusal/500 responses when live read-only bindings were unavailable; this confirms that at least some old test endpoints were publicly reachable and being requested during that earlier period. It does not prove KV puts were executed or that those requests caused the quota email.

**Conclusion:** stop treating the current live Rusty Worker as the KV writer; its binding inventory rules that out. The likely origin is one or more historical test runners using shared KV result/memory namespaces, with `rusty-readback-real-do-test` and the AI regression/recovery runners the first candidates to attribute. No Worker was disabled, no KV namespace was altered, and no data was deleted. Next safe action is namespace-specific usage attribution from Cloudflare billing/analytics or the exact quota email's namespace reference; then, if confirmed, disable or retire the offending test writer through a controlled change. Do not touch the live Worker as a supposed KV fix.

## Live v58 production-baseline archive (2026-12-10, 13:20 UTC)

The production live Worker bundle is now being recovered separately from the isolated test build. Thirteen key modules from live Worker `rusty-balls-v1-staging-readonly`, version 58 (`baf7a935-f8ac-4ea4-a3ee-2a02e8459b1d`), have been archived in GitHub branch `rusty-source-clean-review` under `recovered/live-v58/`. The manifest is `recovered/live-v58/README.md`; it records exact deployed version, deployment ID, Cron cadence, module lengths and FNV-1a checksums. All 13 archived files were re-fetched from GitHub and verified against the extraction manifest.

The recovered live set covers the Worker entrypoint, scheduled handler, runtime factory, heartbeat engine/scheduler, D1 heartbeat runtime/repository, notification synchronizer, AI writing service, verification handler, D1 research repository, Moltbook research sources and research cycle. The remaining 40 of 53 module sections still need recovery.

Six selected source files on the GitHub candidate branch were compared with the corresponding live-v58 archived bundle sections. None are byte-identical. This is expected to include bundler transformation differences, so byte mismatch alone is not evidence of a functional mismatch; semantic comparisons must use the recovered code and known configuration values. The earlier source-to-source comparison still identifies 18 of 53 modules needing reconciliation in the offline candidate. Do not deploy the candidate based on byte hashes or test results alone.

The live-v58 archive is the current production baseline evidence. The isolated-v86 archive remains a separate test artifact with its fixture-only entrypoint. Keep the two recovery trees distinct and do not deploy either archive file directly. No live Worker or D1 changes were made.

### Archive inventory correction (2026-12-10)

The two previously pending deployed modules `src/content/idea-bank.js` and `src/content/moltbook-comment-draft.js` were recovered successfully after retrying with smaller extraction chunks. The isolated v86 GitHub evidence archive is now **40 of 53 modules**, not 38. The README on `rusty-source-clean-review` has been corrected. The 13 remaining module sections still include several large runtime and content files, so this remains a partial archive, not a deployable build.

## Live v58 deployed-module recovery complete (2026-12-10, 13:30 UTC)

**The complete 53-module section set from live production Worker v58 is now archived in GitHub.** The production Worker is `rusty-balls-v1-staging-readonly`, version `baf7a935-f8ac-4ea4-a3ee-2a02e8459b1d`. All 53 module sections were extracted from Cloudflare's read-only content endpoint and saved under `recovered/live-v58/` on branch `rusty-source-clean-review`. Total extracted module text: 719,931 characters.

Manifest: `recovered/live-v58/MODULE-MANIFEST.json`; overview: `recovered/live-v58/README.md`. The archive was then re-fetched file-by-file from GitHub in three batches: **53/53 files passed length and FNV-1a checksum checks; zero mismatches**. This preserves every module section from the deployed bundle. The archive remains bundler-transformed output, not original source files, complete deployment payload, or a reproducible build. Do not deploy archive files directly.

This is the production baseline recovery milestone. The remaining engineering work is semantic reconciliation of these 53 deployed modules against the GitHub candidate source, restoring missing changes and preserving intentional improvements, then validating with GitHub Actions. The isolated v86 archive remains separate and currently contains 14/53 modules; no need to confuse its fixture-only wrapper with live production entrypoint.

No Cloudflare Worker, Cron schedule, live D1, KV, secret, or public-action setting was modified. Live operation mode remains `off` until its existing expiry at 00:00 UTC on 11 December; next official slot remains 00:15 UTC.

## Version-filtered CPU telemetry refresh (2026-12-10, 13:30 UTC)

A fresh Cloudflare Workers Observability query was run over the preceding 24 hours against the cloudflare-workers dataset, then filtered by exact Worker service name and exact deployed script-version ID. This corrects the earlier broad-window aggregate, which mixed older deployments with the current versions and must not be used as the current-version CPU summary.

**Live Rusty — version 58** (baf7a935-f8ac-4ea4-a3ee-2a02e8459b1d): seven scheduled invocations since deployment, CPU **10, 14, 5, 11, 10, 10, 10 ms**. Mean **10.0 ms**, median **10 ms**, maximum **14 ms**. All seven corresponding scheduler logs show action=stay-off, ran=false, and zero public writes. This is still idle/off-path evidence, not active-workload CPU.

**Isolated Rusty — version 86** (99215a3d-8b91-4080-9688-57a240168eb7): seven scheduled invocations, CPU **5, 8, 7, 6, 19, 7, 8 ms**. Mean **8.57 ms**, median **7 ms**, maximum **19 ms**. The 19 ms outlier occurred at 11:15:09 UTC; the six other samples were 5–8 ms. This is the isolated fixture/test runtime, not a production-equivalent Moltbook workload.

**Important correction to prior telemetry:** an earlier aggregate grouped all events for the Worker name over 24 hours and reported averages/maxima in the 100–500 ms range. The raw event inspection shows those rows came from older deployed versions (including versions before the current v58/v86), and the same query also mixed an earlier */15 * * * * schedule. Those historical aggregate values are not attributable to current versions. Use exact version-filtered raw scheduled events for current CPU decisions.

**CPU gate:** not passed. Current live v58 has two of seven idle invocations above 10 ms (11 and 14 ms); isolated v86 has one of seven above 10 ms (19 ms). No active live-workload CPU sample exists because the live operation-mode marker is still off and every current v58 scheduled run reports stay-off. No configuration, D1 state, deployment or public action was changed during this telemetry refresh.

**Next:** inspect the exact trace for the isolated 19 ms v86 run; continue version-filtered sampling; verify live natural heartbeat after the scheduled off-marker expiry; only then measure active live CPU. Keep the CPU preflight candidate offline until its source and deployed-wrapper provenance are reconciled.

## Isolated v86 19 ms trace re-check (2026-12-10, 13:32 UTC)

The exact 11:15:07 UTC scheduled invocation was re-queried by trace ID c3eeffeafeb81b27c1516c91b5093de8. It is confirmed as version 86, outcome ok, CPU 19 ms, wall time 1,527 ms, with eight spans total (one scheduled root plus seven D1 spans). The D1 spans comprise five SELECTs, one UPDATE to the operation_mode singleton, and one INSERT ... ON CONFLICT DO NOTHING for a heartbeat_event. Individual D1 SQL durations were approximately 0.12–1.64 ms; the combined SQL execution time is far below the 19 ms CPU total. Therefore D1 SQL duration alone does not explain the CPU outlier. The trace does not expose scheduler-step JS CPU attribution, so the precise cause remains unknown. No test DB write was initiated by this inspection; the INSERT/UPDATE were recorded historical operations within the already completed invocation.

Next diagnostic: compare a new isolated scheduled trace with the same v86 code and no state transition against a trace with operation-mode transition, and instrument step boundaries in a future isolated-only build once source provenance is reconciled. Do not change live production or promote the current candidate based on this trace alone.

## Live D1 state re-check and offline workspace recovery blocker (2026-12-10, 13:35 UTC)

A read-only query of the live D1 database confirms the latest saved live heartbeat is `rusty-normal-20261210034500000`, started 03:45:48 UTC and stopped 03:46:00 UTC with status `allowance-exhausted`. Its report shows `aiVerificationChecks` used 662.766 against workingLimit 540, status exhausted; other major AI buckets remained available, including aiNeurons with 5,706.37 remaining and notification replies with 1,373.13 remaining. The report therefore directly supports the resource-specific exhaustion issue: verification exhausted while other budgets were available. At 03:46 Rusty checked notifications and saw 19 items, but the report confirms zero public actions confirmed and zero posts/comments/replies/follows confirmed. Do not describe this as the live Worker being stopped by a manually-set off marker; the saved heartbeat evidence identifies allowance-exhausted as the stop reason. No heartbeat report newer than 03:45 is present in the queried report set at this check; five post slots remain queued for later local-time slots. No D1 writes were performed.

Offline workspace recovery: the original Vercel sandbox session `sbx_G716KPnAkbOGMUTp8hLqjRj3KIC1` timed out. Its latest automatic snapshot exists (`snap_h18q7tARW0rtSuhAoTihFTDlnMVy`), but restoring it failed with HTTP 402 because the Vercel Hobby plan exceeded snapshot storage quota. File reads from the stopped session return HTTP 410. No snapshots were deleted and no billing/plan settings changed. GitHub `rusty-engineering-record` is documentation-only and does not contain the executable offline source. Offline candidate source and the 679-test run therefore remain un-recoverable from this session until the owner resolves snapshot storage or supplies/reconnects the source repository. Do not claim the offline CPU-preflight code is currently available to edit or deploy.

## Source recovery and GitHub migration — 2026-12-10 (supersedes earlier recovery blocker)

The persistent Vercel Drive `rusty-final-v1-source-20261207-a` was located and mounted read-only. It contains the complete source workspace; the earlier assumption that the source was unavailable because the sandbox snapshot omitted `/workspace` was incorrect. The complete tree is on local branch `rusty-cpu-preflight`, commit `f858376`, with 57 source files and 67 test files. The working tree was clean.

A fresh `npm test` run against that complete tree passed **687 tests, 0 failures, 0 skipped**. This is the authoritative current offline source-suite result. The earlier 647/669 result came from an incomplete reconstruction that combined the current bundle source map with an older archive-check test tree; it is superseded and must not be used as the current status.

The two previously local-only commits were published to GitHub. The verified branch is [`rusty-cpu-preflight-20261210`](https://github.com/neillwilliammartin-web/rusty-engineering-record/tree/rusty-cpu-preflight-20261210), head `f85837601b12dba7974d06efb38a649e7a0c837c`. It includes the current source, tests, and the two commits: `ce576c2` (live v58 reconciliation / allowance-hold isolation) and `f858376` (D1 preflight for off-mode Cron). The branch is for review; it has not been merged into main or deployed.

Two Wrangler dry-run builds succeeded:
- Production config: 725.48 KiB upload (176.03 KiB gzip), with live D1 and AI bindings, live agent identity, live mode false, and public actions true. This was a dry-run only. It is not deployment approval; the live Cron/config reconciliation remains a release gate.
- Isolated test config: 708.27 KiB upload (172.42 KiB gzip), with isolated D1 and TEST_KV bindings, zero-UUID test identity, and public actions false. This was a dry-run only.

No Cloudflare Worker, D1 database, KV namespace, secret, route, schedule, or public Moltbook action was changed. The live operation-mode state was not reset. The 687 offline tests do not close the outstanding real CPU, full-day AI-usage, 24-hour integrated-runtime, retired-verification, public-action, or writing-route evidence gates.

**Hosting direction:** GitHub is now the source-control/review home; Cloudflare Workers and D1 remain the runtime/state platform. Vercel was used temporarily to recover and publish the existing source. Retire Vercel only after the GitHub branch and Cloudflare deployment workflow are independently verified end to end.

## Wrangler schedule reconciliation follow-up — 2026-12-10

The candidate config mismatch identified earlier has now been corrected on the GitHub review branch `rusty-cpu-preflight-20261210`:

- `wrangler.production-live.jsonc` now declares the deployed live cadence `15,45 * * * *` instead of `*/15 * * * *`.
- `wrangler.isolated-test.jsonc` now explicitly declares the same two-per-hour Cron cadence, while retaining isolated D1, TEST_KV, the zero-UUID test identity, and `RUSTY_PUBLIC_ACTIONS_ENABLED=false`.
- `tests/worker/deployment-config.test.js` now checks the live cadence and asserts the isolated config remains isolated and public actions stay disabled.
- Updated full suite: **688 passed, 0 failed, 0 skipped**; `git diff --check` passed.
- Both production and isolated Wrangler dry-run builds succeeded again after the change.

This closes the Cron-expression mismatch in the candidate configs only. The production config still points to the live D1 and has public actions enabled; it is not a safe isolated deployment target. No deployment was run and no live Cloudflare setting changed. The isolated config remains the only candidate target for safe validation, subject to source/wrapper review and the CPU/allowance gates.

## GitHub Actions migration path — 2026-12-10

A Vercel-independent isolated deployment workflow has been added to the review branch at `.github/workflows/deploy-isolated.yml`. It is manual-only, restricted to branch `rusty-cpu-preflight-20261210`, requires the exact confirmation input `DEPLOY-ISOLATED`, runs `npm ci`, all tests and a Wrangler dry-run, and then deploys only `wrangler.isolated-test.jsonc`. It cannot deploy the live Worker.

The workflow requires the GitHub Actions secret `CLOUDFLARE_API_TOKEN`. No token has been generated or stored by ChatGPT, and the workflow has not been triggered. The owner must add a suitably scoped Cloudflare token before the workflow can run. No live deployment or Cloudflare setting change has occurred.

The workflow file is also present on `main` because GitHub requires a `workflow_dispatch` workflow to exist on the default branch. Its job guard still restricts execution to the source review branch and the exact confirmation input; there are no automatic push/PR deployment triggers. It remains blocked until the owner adds the `CLOUDFLARE_API_TOKEN` Actions secret.

## Final migration checkpoint — 2026-12-10

Final GitHub review branch pointer: `rusty-cpu-preflight-20261210` at `e5c13a302a9d43ff9811d48a387d45262af0930a` (source/config code commit `809c432`, plus recovery and workflow documentation). The branch contains the current source, tests, corrected Wrangler configs, recovery evidence, and the manual isolated-only workflow. The workflow is also on `main` so GitHub exposes its manual trigger; it remains guarded to the review branch and exact confirmation string.

The temporary Vercel recovery sandboxes have been stopped to release compute. The persistent source drive and recovery snapshots were preserved; none were deleted. Vercel is no longer needed for ordinary Rusty source editing or future deployment orchestration. GitHub Actions + Cloudflare is the intended path, pending the owner adding `CLOUDFLARE_API_TOKEN` and a successful isolated workflow run.

## GitHub CI proof — 2026-12-10 14:44 UTC

The recovered source has now been integrated onto a normal mainline-based draft PR: [PR #1 — Integrate recovered Rusty source for review](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1). This avoids the unrelated Git histories between the original source branch and engineering-record `main`. The PR is **draft and unmerged**; no production release is implied.

A GitHub Actions CI run completed successfully on the PR merge ref:
- Run: [48571447552](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48571447552)
- `npm ci`: passed; 0 npm audit vulnerabilities reported.
- Full test suite: **688 passed, 0 failed, 0 skipped**.
- Production Wrangler dry-run: passed; 725.48 KiB upload (176.03 KiB gzip); bindings shown include the live D1 and AI and `RUSTY_PUBLIC_ACTIONS_ENABLED=true`. Dry-run exited without deploying.
- Isolated Wrangler dry-run: passed; 708.27 KiB upload (172.42 KiB gzip); bindings shown include isolated D1, TEST_KV, zero-UUID test identity and `RUSTY_PUBLIC_ACTIONS_ENABLED=false`. Dry-run exited without deploying.
- GitHub Actions job completed with conclusion `success`.

The isolated deployment workflow remains manual-only and has now been updated to require branch `rusty-source-integrated-20261210` plus the exact `DEPLOY-ISOLATED` input. It deploys only `wrangler.isolated-test.jsonc`; no automatic deployment trigger exists. It still requires the owner to add the `CLOUDFLARE_API_TOKEN` Actions secret.

No Cloudflare Worker deployment, D1/KV write, secret change, or Moltbook public action occurred. The live Worker remains untouched. The 688 CI tests and dry-runs do not close the real CPU, full-day AI usage, integrated 24-hour runtime, retired verification, public-action or writing-route evidence gates.

## Isolated scheduled-handler fix and latest CI — 2026-12-10 14:49 UTC

The isolated candidate initially lacked a scheduled export despite declaring a Cron trigger. This was corrected before deployment: `src/worker/isolated-test-entry.js` now exports `scheduled`, delegates to the shared scheduled handler, and applies the D1-only off-mode preflight before creating the isolated runtime. Its runtime uses the fake AI adapter, outbound-fetch blocker, isolated D1/TEST_KV and public-actions=false.

A new regression test executes the isolated scheduled entrypoint against a future off-mode D1 marker and verifies `stay-off`, zero runtime steps and zero public writes.

Latest CI: [run 48572339753](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48572339753) completed successfully:
- **689 tests passed, 0 failed, 0 skipped**.
- Production dry-run passed (725.48 KiB / 176.03 KiB gzip).
- Isolated dry-run passed (733.62 KiB / 178.09 KiB gzip), showing isolated D1, TEST_KV and public-actions=false.
- No Worker deployment or live D1/KV mutation occurred.

Draft PR [#1](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1) is now mergeable but remains intentionally unmerged. The isolated deployment workflow is manual-only, restricted to `rusty-source-integrated-20261210` and `DEPLOY-ISOLATED`; it requires the owner to add `CLOUDFLARE_API_TOKEN`. Actual scheduled CPU performance remains unproven until the isolated candidate is deployed and measured.

## Isolated scheduled preflight correction and latest CI — 2026-12-10 14:50 UTC

Code review found the isolated test entrypoint did not previously export a scheduled handler. This is now corrected on `rusty-source-integrated-20261210`: it wires `createWorker({ createRuntime: testRuntime, preflight: readOperationModePreflight })` and exports `scheduled` to the isolated Worker. The runtime factory retains a blocked outbound-fetch adapter and test-only identity; the isolated Wrangler config retains isolated D1 + TEST_KV and `RUSTY_PUBLIC_ACTIONS_ENABLED=false`.

A regression test calls the scheduled entrypoint with a D1 fixture containing an unexpired off-mode marker and proves the preflight returns `stay-off`, `preflight=true`, zero runtime steps and zero public writes. It also verifies the exact D1-only SELECT. This is a deterministic unit proof, not a Cloudflare CPU measurement.

Latest GitHub CI run [48572357202](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48572357202) passed on commit `3a0b440e3bec3693c47186e774c64bd7bcc179db`: **689 tests passed, 0 failed, 0 skipped**, `npm ci` reported zero vulnerabilities, production dry-run succeeded (725.48 KiB / 176.03 KiB gzip), and isolated dry-run succeeded (733.62 KiB / 178.09 KiB gzip). Logs confirm production config binds live D1 and public actions true, while isolated config binds isolated D1 + TEST_KV and public actions false. Both builds exited in dry-run mode; no deploy.

Read-only Cloudflare checks at approximately 14:50 UTC confirm no new Worker deployments: live remains version `baf7a935-f8ac-4ea4-a3ee-2a02e8459b1d` (deployment 09:47:58Z), isolated remains version `99215a3d-8b91-4080-9688-57a240168eb7` (deployment 09:58:52Z). Exact-version observability query found no scheduled invocation events for either version between 13:30 and 14:55 UTC. Live D1's latest heartbeat remains the 03:45 UTC `allowance-exhausted` record. Thus actual scheduled CPU and resumed live heartbeats remain unproven; do not infer that the preflight is deployed.

The isolated deployment is still blocked by the owner-supplied GitHub Actions secret `CLOUDFLARE_API_TOKEN` and manual `DEPLOY-ISOLATED` workflow dispatch. No secret was accessed, created or changed. No live Worker, D1/KV state or Moltbook public activity was changed.

## Isolated observability and final current-head CI — 2026-12-10 14:51 UTC

The isolated Wrangler config now enables full Cloudflare observability (logs, traces and issues; head sampling 100%, query strings redacted), matching the live monitoring configuration. A regression test asserts the isolated observability configuration so it cannot silently disappear from later releases. This is necessary to measure CPU on the first actual isolated scheduled invocations.

Current branch head: `7d0cc6c7ec679ac41134c8a4cf0f0b721a87cb01`. GitHub Actions run [48572736355](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48572736355) completed successfully on this exact head: **689 passed, 0 failed, 0 skipped**; production dry-run and isolated dry-run both passed. Logs confirm the production build is explicitly dry-run with live D1/public-actions=true, and isolated build is explicitly dry-run with isolated D1 + TEST_KV/public-actions=false. No deployment occurred.

The current draft PR remains open and unmerged. The isolated deployment workflow is manual-only, branch-guarded and deploys only the isolated config. The required owner-supplied `CLOUDFLARE_API_TOKEN` Actions secret is still a prerequisite. No production changes or public actions were performed.

## Exact deployed-version CPU telemetry refresh — 2026-12-10 14:55 UTC

Corrected the observability filter to use the actual schema field `$workers.scriptVersion.id` (not `$metadata.version`). Exact-version scheduled events are now confirmed for the deployed Worker versions over the latest 24-hour window ending 14:53:57 UTC.

**Isolated deployed Worker v86** — `rusty-isolated-test-worker-20261209`, version `99215a3d-8b91-4080-9688-57a240168eb7`:
- 10 scheduled invocations, all outcome `ok`.
- CPU ms: 7, 9, 6, 5, 8, 7, 6, 19, 7, 8.
- Mean 8.2 ms; median 7 ms; max 19 ms; one sample above 10 ms.
- Wall time range 147–1,527 ms.
- 19 ms outlier at 11:15:09 UTC; trace `c3eeffeafeb81b27c1516c91b5093de8`. Prior trace inspection showed seven D1 spans with each SQL operation 0.12–1.64 ms; D1 SQL duration does not account for 19 ms CPU. Exact JS/runtime cause remains unproven.

**Live deployed Worker v58** — `rusty-balls-v1-staging-readonly`, version `baf7a935-f8ac-4ea4-a3ee-2a02e8459b1d`:
- 10 scheduled invocations, all outcome `ok`.
- CPU ms: 8, 6, 8, 10, 14, 5, 11, 10, 10, 10.
- Mean 9.2 ms; median 10 ms; max 14 ms; two samples above 10 ms and four exactly 10 ms.
- The 14:45 UTC scheduler log records `action=stay-off`, `ran=false`, zero public writes. This is not active workload evidence.

These are genuine Cloudflare scheduled-event CPU measurements for the deployed versions, but **neither CPU gate passes**: isolated has a 19 ms outlier; live has 11/14 ms overruns. Isolated v86 is the existing deployed test Worker, not the latest GitHub candidate commit. The new candidate branch has passed CI/dry-run but has not been deployed; its scheduled CPU remains unmeasured.

A read-only isolated-D1 query returned heartbeat-report rows with inconsistent/future timestamps (e.g. scheduled/created time later than payload update/finish time). Do not use those D1 rows as proof of new runtime heartbeat execution; use Cloudflare telemetry events as the authoritative invocation evidence.

Current GitHub source branch head `159bba96660578d82230dc21dd955cd17083ffc1` has two successful CI runs, including [48573474156](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48573474156): **690 passed, 0 failed, 0 skipped**, production dry-run and isolated dry-run passed. A second run on the same head also completed successfully. PR #1 remains draft and unmerged.

No Worker deployment, D1/KV write, secret change or Moltbook action was performed during this refresh.

## Cron replay ID and isolated observability fixes — 2026-12-10 14:54 UTC

Read-only inspection of isolated D1 showed its operation mode is `paused` after a recorded `heartbeat event ID conflict`. The scheduled handler previously derived worker-run IDs only from the Cron `scheduledTime`; a repeated delivery of the same scheduled event could reuse event IDs with changed event payloads. The candidate now adds a per-execution UUID to each worker-run ID while retaining scheduled time and step number. A regression test calls the same controller twice and verifies distinct IDs. This addresses the plausible collision mechanism; the exact historical conflicting payload is not proven.

The isolated Wrangler config now explicitly keeps observability, invocation logs, traces and issues enabled, and redacts query strings. The isolated scheduled entrypoint and D1 off-mode preflight are also wired.

Latest CI: [run 48573474156](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48573474156) passed:
- **690 tests passed, 0 failed, 0 skipped**.
- Production dry-run: 725.54 KiB / 176.05 KiB gzip.
- Isolated dry-run: 733.68 KiB / 178.11 KiB gzip.
- Isolated D1/TEST_KV and public-actions=false confirmed.

Draft PR #1 remains unmerged and mergeable. The isolated D1 paused state was not changed. No Worker deployment or live D1/KV write occurred. Actual scheduled CPU performance still requires the isolated deployment and version-filtered telemetry.

## Final branch and PR pointer — 2026-12-10 14:55 UTC

The source review branch is `rusty-source-integrated-20261210`, current head `72bd7d80edf4ddfadde8001a6523d3b5162cb84d`. Draft PR #1 is open, mergeable and unmerged. The latest code/test CI commit `159bba96660578d82230dc21dd955cd17083ffc1` passed run 48573474156 (690/690 tests plus both dry-runs); commits after that CI run only update review/status documentation.

The manual isolated deployment workflow is available from the default branch and guarded to this source branch plus the exact `DEPLOY-ISOLATED` confirmation. The remaining owner action is to add the scoped `CLOUDFLARE_API_TOKEN` GitHub Actions secret. No deployment has been triggered.

## CPU phase instrumentation added; latest CI — 2026-12-10 14:57 UTC

Added isolated-only scheduled phase timing to the candidate entrypoint. Each invocation now emits one structured log with durations for:
- D1 operation-mode preflight;
- isolated runtime construction;
- each scheduled heartbeat step.

The timings are collected per scheduled invocation and emitted together through the existing scheduler completion log, avoiding a separate log write for every phase. A deterministic test injects a small fake runtime and proves all three timing phases are emitted in order with finite non-negative durations.

Current source branch head: `328070e8060555ec84acbdf9a8d2e4e71c73140b`. GitHub Actions run [48573953477](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48573953477) passed: **691 tests passed, 0 failed, 0 skipped**; production and isolated Wrangler dry-runs passed. The isolated build size is 735.39 KiB (178.43 KiB gzip). The dry-run output confirms isolated D1 + TEST_KV and public actions false. Production dry-run still shows live D1/public-actions=true, but exits in dry-run mode; it did not deploy.

Latest real Cloudflare scheduled CPU evidence remains:
- Existing deployed isolated v86: mean 8.2 ms, median 7 ms, max 19 ms, one of ten over 10 ms.
- Live v58: mean 9.2 ms, median 10 ms, max 14 ms, two of ten over 10 ms. Its scheduled logs are stay-off with zero public writes.
The instrumented source is not deployed yet, so it has no CPU measurements. The 19 ms cause remains unknown; next isolated deployment should make phase timings available.

No Cloudflare deployment, D1/KV write, secret change or Moltbook action was performed. PR #1 remains draft and unmerged.

## Isolated validation deployment and no-send reporting — 2026-12-10 20:09 UTC

**GitHub-to-Cloudflare deployment path**
- GitHub Actions run [48635598327](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48635598327) completed successfully. Its job steps confirm that the full test step, isolated Wrangler dry-run, and **Deploy isolated Worker only** step all completed successfully.
- Read-only Cloudflare deployment inventory confirms the isolated Worker now runs version `de069389-a874-4cf7-bbe3-35d80a35e4e0`, deployed at 20:04:48.910 UTC.
- The live Worker was not changed: it remains version `baf7a935-f8ac-4ea4-a3ee-2a02e8459b1d`, with Cron `15,45 * * * *`, live D1 and public actions enabled. No live deployment or setting change occurred.

**Isolation readback**
- The isolated Worker is bound to its separate D1 database `beef045c-1d5a-416d-b76b-0468a1065167` and separate test KV namespace `f5d978ef948d4d09a92e8ef26c6a4c34`.
- It uses the zero-UUID test identity, `RUSTY_PUBLIC_ACTIONS_ENABLED=false`, `RUSTY_ISOLATED_NO_NETWORK=true`, and the two-per-hour Cron `15,45 * * * *`.
- Cloudflare observability, invocation logs and traces remain enabled with query-string redaction.
- These settings provide strong configuration evidence of isolation. They do not, by themselves, prove that every diagnostic counter is labelled correctly.

**Latest-version telemetry**
- A read-only exact-version query for isolated version `de069389-a874-4cf7-bbe3-35d80a35e4e0` from 19:00 to 20:09 UTC found two HTTP fetch events: `/self-test` at 16 ms CPU and `/health` at 1 ms CPU. Both returned successfully.
- No scheduled invocation of this new version was present in that query window. Therefore these HTTP measurements are not Cron CPU evidence. The first post-deployment scheduled invocation must be measured separately.
- The deployed bundle contains the no-send branch: when the public-action transport is disabled, it records `public-actions-disabled-before-network`, avoids public readback and classifies the action as not visible rather than uncertain.
- The isolated `/self-test` route also deliberately calls the platform submit adapter to prove that the disabled-action guard rejects it. That is a blocked test attempt, not evidence of a network request or public Moltbook write. The previous diagnostic's “one public write” counter may therefore have been counting an attempted/blocked call; the counter's corrected display still needs to be verified with a fresh, safe report. Do not label it a confirmed public write.
- The 137 ms CPU observation from the earlier 19:45 diagnostic remains a valid finding for that earlier candidate/version and is not superseded by the two HTTP measurements above. The new version's scheduled CPU remains unmeasured.

**Next checks**
1. Read the next natural isolated Cron event for version `de069389-a874-4cf7-bbe3-35d80a35e4e0`; capture exact CPU, phase timings, outcome and any D1 spans.
2. Verify the public-write counter after the no-send reporting fix using the existing safe diagnostics only; confirm outbound non-GET attempts remain blocked and no Moltbook write occurred.
3. Continue reducing CPU without weakening isolation or changing the live Worker.
4. Keep the live Worker, live D1, schedule, secrets and Moltbook activity untouched. No production promotion is authorised by this checkpoint.

**Status remains IN PROGRESS — NOT READY FOR LIVE DEPLOYMENT.**

## Public-write counter root-cause audit — 2026-12-10 20:15 UTC

A deeper inspection of the **deployed isolated Worker bundle** found the remaining counter defect. The main heartbeat engine already treats both `not-sent` and `disabled` as not attempted. However, the separate community-action executor still used:

```js
const attempted = transportOutcome !== 'not-sent' || resolution.state === 'visible';
```

That expression incorrectly treats `disabled` as an attempt, so a guarded submit call can still be reported as one public write even though the public-action adapter rejects it before network access. This explains the earlier one-write diagnostic without establishing that anything was posted to Moltbook.

**Fix staged on the draft source-review branch only**
- Updated `src/application/community-action-executor.js` so a known `disabled` transport skips public readback and is counted as zero attempted/public writes.
- Added `tests/application/community-action-executor-disabled.test.js`, asserting disabled submit is not sent, no readback is attempted, the reservation is released, and `publicWrites=0`.
- Source commit: `6c9e531924fe0aa07898cb9e4ad293cf41f9c12e`.
- Regression-test commit / current PR #1 head: `061f8a1ee00e9637b8a671a80166601aae227f60`.
- PR #1 remains draft and unmerged. No CI run for this new head was returned by GitHub Actions at the time of this note; the new test is **not yet verified as passing**.
- The fix has **not** been deployed to Cloudflare. The currently deployed isolated bundle still contains the old counter expression. Live Rusty remains untouched.

**Next gate:** obtain a successful full `npm test` run on PR #1's current head, rebuild and deploy only the isolated Worker, then verify the next natural Cron and the same safe diagnostic show `publicWrites=0`. Do not promote to live until this is proven and the other release gates are closed.

## Post-deployment Cron delivery check — 2026-12-10 20:15:36 UTC

A second exact-version Cloudflare telemetry query was run after the 20:15 UTC scheduled boundary. It still returns only the two earlier HTTP fetch events (`/health` 1 ms and `/self-test` 16 ms); **no scheduled event is yet recorded** for isolated version `de069389-a874-4cf7-bbe3-35d80a35e4e0`.

The Worker schedule API still reports Cron `15,45 * * * *`, so the configured schedule exists, but the expected 20:15 invocation is not evidenced in telemetry. This is a separate blocker: investigate Cron delivery/observability before interpreting any absence of CPU records as a pass. No manual heartbeat or synthetic scheduled event was triggered. The next natural boundary is 20:45 UTC.

The disabled-action counter fix remains staged on draft PR #1 only; it has not been validated by CI or deployed. Do not deploy it until the full test suite passes. Live Rusty remains unchanged.

## Corrected disabled-action handling passes CI; first active isolated CPU measurement — 2026-12-10 20:19 UTC

**Regression fix**
- The first new CI run exposed a mismatch: the isolated runtime's public-action guard throws `code=PUBLIC_ACTIONS_DISABLED` and `notSent=true`. The test initially omitted the real `notSent` marker, and the executor did not map the explicit disabled code to the domain's `disabled` transport state.
- Corrected the executor to classify `PUBLIC_ACTIONS_DISABLED` as `disabled`, retain the no-send classification, skip readback after that known no-send, and count zero attempted public writes.
- Corrected the regression test to model the actual runtime error contract.
- Current PR head: `c5ae9080b750135598d4ecc743a20cba3131d901`.
- GitHub Actions PR run [48638194811](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48638194811) passed: **706 tests, 0 failures**, production Wrangler dry-run passed (727.86 KiB / 176.57 KiB gzip), isolated Wrangler dry-run passed (742.38 KiB / 179.76 KiB gzip).
- No deployment of this fix yet. It remains on the draft review branch.

**Cron delivery and first normal-mode scheduled measurement**
- The apparent missing Cron was a timing issue: the query was made before the 20:15 Cron event had arrived in telemetry. A later all-version query confirmed the natural scheduled event at 20:16:01.888 UTC for the expected 20:15 schedule.
- Exact isolated version: `de069389-a874-4cf7-bbe3-35d80a35e4e0`.
- Cloudflare recorded scheduled outcome `ok`, CPU **104 ms**, wall time **9,062 ms**, one scheduled step, and **publicWrites=0**.
- Structured step report: operation mode `normal`, action `start-normal-heartbeat`, status `completed-with-holds`, one step; phase durations: operation-mode preflight 134 ms, runtime creation 0 ms, scheduled step 8,904 ms.
- Trace summary: 68 spans, 9,102 ms trace duration, no trace errors. The detailed span-level CPU breakdown has not yet been obtained.
- This is the first real normal-mode scheduled measurement for the isolated candidate, not an off-mode preflight measurement. It is not a representative production/public workload: isolated D1 and fake AI/network blockers remain in place, and public writes stayed at zero.
- The 104 ms result is materially above the earlier off-mode 5–9 ms readings and requires investigation. Do not declare CPU compliant or release-ready. Compare against the verified applicable Cloudflare Free CPU limit and find the dominant active-step work before making further code changes.

**Next gates**
1. Inspect the scheduled trace and instrumented step timings to isolate the 104 ms CPU cost without enabling outbound network or public writes.
2. Obtain the next natural Cron sample at 20:45 UTC and compare CPU/phase timing.
3. Verify the corrected no-send counter on a newly deployed isolated version only after the current CI-passing fix is deployed; confirm `publicWrites=0`.
4. Keep draft PR #1 unmerged and keep live Worker, production D1/KV, schedule, secrets and Moltbook activity unchanged.

## CPU-limit verification: active path is above Workers Free limit — 2026-12-10

- Verified the current official Cloudflare Workers limits documentation (updated 25 November 2026): Workers Free allows **10 ms CPU per Cron Trigger invocation**. Paid allows 5 minutes by default for intervals under one hour. Source: https://developers.cloudflare.com/workers/platform/limits/
- The isolated normal-mode scheduled invocation measured **104 ms CPU**, therefore it is approximately **10.4× the documented Free per-invocation CPU limit**. Cloudflare's occasional over-limit execution flexibility is not a compliant operating strategy and must not be relied on.
- The 9,062 ms wall time is not CPU time; network and database waiting are excluded from CPU measurement.
- The trace summary showed 68 spans and no errors, but the available telemetry query did not provide per-span CPU breakdown. The Cloudflare app's deeper read path was declined by the account owner; do not retry that same protected path without the user's renewed approval.
- Static source review shows a normal-mode step can perform: London-day post-slot seeding, open/recoverable job loading, heartbeat and operation-mode persistence, profile check, notification sync, research/RSS cycle, and final resource/report snapshots. These are candidate areas, not yet proven CPU hotspots.
- Do not blindly lower the number of jobs or disable required departments. Do not treat a successful invocation as evidence that 104 ms is acceptable.
- Next engineering step is CPU profiling / phase attribution of the exact isolated scheduled path, then reduce synchronous JS work and unnecessary repeated parsing/serialization while preserving all required work. If Cloudflare's free 10 ms limit cannot support the full required workload after measured optimisation, stop and present the architecture/plan trade-off rather than silently degrading functionality or deploying it live.
- Current production/live Worker remains unchanged. The isolated candidate's 104 ms scheduled measurement was on version `de069389-a874-4cf7-bbe3-35d80a35e4e0`, with `publicWrites=0`.

## Latest candidate CI refresh — 2026-12-10 20:22 UTC

- Draft PR #1 remains open, draft and unmerged. Its current head at this check is `3f41c2bdde6ab88edffa89e0a06605ef80cbf588`.
- GitHub Actions run [48639045522](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48639045522) completed successfully on that exact head.
- Full offline suite: **706 passed, 0 failed, 0 skipped**.
- The test log includes individual safety regression cases for archived verification failure records RVF-001 through RVF-045. This demonstrates fail-closed handling coverage; it does not establish that the original redacted challenges can all be solved.
- Production Wrangler dry-run passed: 728.63 KiB / 177.23 KiB gzip.
- Isolated Wrangler dry-run passed: 743.15 KiB / 180.41 KiB gzip.
- These are test/build checks only. No deployment was triggered by this run.
- The previously measured isolated normal-mode scheduled invocation remains **104 ms CPU**, versus the documented Workers Free 10 ms per-Cron limit. No newer active-path CPU sample or CPU hotspot attribution has been verified.
- Keep the candidate unmerged and do not deploy live. The no-send classification fix is CI-verified in source but has not yet been confirmed on a newly deployed isolated version. Live Rusty remains untouched.

## Clarification: 24-hour replay evidence scope — 2026-12-10 20:23 UTC

The passing offline suite includes two different kinds of replay evidence, neither of which is a 24-hour production Cloudflare run:
- `integrated-24-hour-workload.test.js` simulates 96 scheduled wakes and all workload lanes, with fake AI usage and outbound/public actions blocked. Its scheduled-step implementation is a test harness, not the deployed Cloudflare Worker runtime.
- `actual-runtime-24-hour.test.js` exercises the D1-backed Rusty runtime across 96 simulated wake times and recreates the runtime object at each wake, but uses offline/fake AI, platform, notification and research adapters; it does not contact Moltbook or execute on Cloudflare.
- These tests provide useful offline workflow, persistence, restart, budget and recovery evidence. They do not establish live API behaviour, account-wide AI usage, or Cloudflare CPU compliance.
- The full 24-hour integrated replay on actual deployed Cloudflare infrastructure remains an open release gate. Do not describe the offline replay as a completed live 24-hour run.

## Candidate CI failure diagnosis and correction — 2026-12-10 20:27 UTC

- Candidate head `1ff6f6eb9f2ada9b8aac51498a185739dafe678c` failed full CI because `tests/worker/runtime-factory.test.js` contained invalid escaped double quotes in Unicode-mode regular expressions (`SyntaxError: Invalid regular expression`). The runtime source itself was not implicated by this failure.
- The test assertions were corrected to use literal string inclusion for escaped JSON inside the prompt. First correction removed the syntax error but exposed that the test was checking unescaped JSON; the second correction now checks the exact escaped JSON representation with `String.raw`.
- Latest candidate head: `e41f4e08096c78a7d57d7f439d5e4f8343bdf7a1`.
- GitHub Actions run [48640101319](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48640101319) completed successfully: **706 passed, 0 failed**; production dry-run passed (728.63 KiB / 177.23 KiB gzip); isolated dry-run passed (743.17 KiB / 180.42 KiB gzip).
- The isolated deployment workflow attempt [48638833494](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48638833494) stopped at its full test suite and skipped build/deploy because it ran before the test correction. Therefore it did **not** deploy the newer CPU optimisation.
- No deployment was performed by CI run 48640101319; it contains dry runs only. The latest isolated Worker remains the previously verified deployment until a separately approved isolated deployment is completed.
- PR #1 remains draft and unmerged. Live Rusty remains untouched.
- Release gates remain: active-path CPU evidence (prior 104 ms vs 10 ms Workers Free Cron limit), fresh isolated deployment and no-send verification, live/account-wide AI usage audit, and deployed-runtime 24-hour testing. Do not promote live.

## CPU static review follow-up — 2026-12-10 20:35 UTC

- Rechecked draft PR #1 metadata: still open, draft and unmerged; GitHub currently reports `mergeable=true`. This is repository mergeability only, not release approval. The release gates below remain in force.
- Reviewed the exact scheduled execution path in `src/worker/scheduled-handler.js`, `src/worker/isolated-test-entry.js`, `src/application/heartbeat-scheduler.js`, `src/persistence/d1-heartbeat-runtime.js`, `src/application/heartbeat-engine.js`, and `src/persistence/d1-heartbeat-repository.js`.
- The isolated active-path harness deliberately substitutes local profile, notification and research adapters and blocks outbound network. Its normal step still performs persistent operation-mode/heartbeat work, daily post-slot/job reconciliation, open and recoverable-held job loading, progress/event persistence, heartbeat state/lease work, and final resource snapshots.
- Static inefficiency candidates identified for measurement (not proven CPU hotspots):
  1. `listPostSlots(localDate)` currently loads up to 2,000 post-slot payloads and filters by local date in JavaScript; this is repeated by daily slot reconciliation.
  2. `getBudgetSnapshots(at)` groups D1 usage rows once, then scans the grouped rows separately for every configured budget bucket.
  3. `getAiUsageReport(at)` separately reads and iterates AI reservation rows for its purpose breakdown.
  4. Heartbeat execution includes multiple JSON payload parse/clone/serialize operations and state/report/event readbacks; D1 network/database waiting is not itself CPU time.
- These findings justify targeted profiling and bounded SQL-query review, but do not establish which item caused the measured 104 ms. No speculative source change was made and no required department/work lane was disabled.
- The isolated deployment workflow remains manual-only (`workflow_dispatch` with exact confirmation `DEPLOY-ISOLATED`) and deploys only `wrangler.isolated-test.jsonc`. No dispatch capability was available through the connected GitHub actions in this session, so no deployment was triggered or bypassed.
- Live Worker, live D1/KV, schedule, secrets and Moltbook activity remain untouched. The 104 ms active-path CPU sample remains the release blocker; next change must be supported by CPU evidence or a controlled, benchmarked optimisation followed by a fresh isolated deployment and real Cron measurement.

## Date-scoped post-slot query optimisation — 2026-12-10 20:37 UTC

- Candidate branch `rusty-source-integrated-20261210` now replaces `listPostSlots(localDate)`'s previous behaviour (load up to 2,000 post-slot payloads, parse them, then filter in JavaScript) with a date-scoped D1 query using the existing `day_utc` column and stable scheduled ordering.
- Added migration `0005_post_slot_day_index.sql` with a partial index on `(day_utc, scheduled_at, record_id)` for `record_type='post_slot'`.
- Added cross-date repository assertions, migration-index assertion, and updated both explicit SQLite migration fixtures to apply migration 0005.
- This is a bounded, semantics-preserving query optimisation based on observed code; it has not yet passed CI or been measured on Cloudflare. No CPU reduction is claimed until verified.
- Latest candidate branch head at this note: `811e19839f6b725b3d5af89ca44892ee1bdee759`. Full CI run [48641407454](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48641407454) was queued/pending at the time of this update.
- PR #1 remains draft and unmerged. GitHub now reports `mergeable=false`; branch comparison shows it has diverged from main (157 commits ahead / 49 behind). Do not merge or force-update; reconcile against current main only after the candidate checks complete and review the resulting diff.
- Clarification of CPU evidence: PR body records five real Cron samples on isolated Worker version 88 (9, 7, 5, 7, 6 ms), but all five were `stay-off`, `ran=false`, `publicWrites=0` with isolated D1 paused. These prove only the guarded off-mode path. Separately, the later normal-mode active-path sample on isolated version `de069389-a874-4cf7-bbe3-35d80a35e4e0` measured 104 ms CPU. The samples are not contradictory: they exercise different paths/versions. Active-path CPU remains unproven against the 10 ms Free Cron limit.
- No isolated deployment was triggered for migration 0005. No live Worker, live D1/KV, live schedule, secrets, or Moltbook actions were changed.

## Post-slot query optimisation CI result — 2026-12-10 20:39 UTC

- Latest candidate head `811e19839f6b725b3d5af89ca44892ee1bdee759`.
- GitHub Actions run [48641419336](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48641419336) passed on that exact head:
  - 706 tests passed, 0 failed.
  - Production Wrangler dry-run passed: 728.74 KiB / 177.23 KiB gzip.
  - Isolated Wrangler dry-run passed: 743.28 KiB / 180.43 KiB gzip.
- Run [48641407454](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48641407454) is a duplicate queued run and does not supersede the successful exact-head run.
- These results validate the new SQL query, index migration, date-isolation assertions and migration fixtures offline. They do not measure Cloudflare CPU and do not deploy anything.
- PR #1 remains draft, unmerged and currently reports mergeable=false; comparison to main is diverged (157 commits ahead / 49 behind). Reconciliation is required before merge review. No force merge/rebase performed.
- No deployment was triggered. Active-path Cloudflare CPU and fresh isolated no-send verification remain release gates; live Rusty remains untouched.

## Automated isolated deployment and migration verification — 2026-12-10 20:53 UTC

- The owner was rightly frustrated by the previous manual-only deployment process. The isolated deployment workflow now automatically runs on relevant pushes to `rusty-source-integrated-20261210`; no user-operated GitHub Actions dispatch is needed for routine isolated candidate updates.
- Workflow: [Rusty isolated validation and deploy](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48645006546), push event, commit `842c94d8ddf4b8db4c696473cbc1acdc46028ecd`.
- Result: **success**. Full offline test suite passed (706/706); isolated Wrangler dry-run passed; isolated D1 migration apply passed; explicit index verification passed; isolated Worker deployment passed.
- The first automated follow-up attempt exposed a workflow-only issue: the D1 verification step did not receive the Cloudflare API token, so deployment was skipped. The migration itself had applied successfully. The token was added to the verification step, and the subsequent workflow completed successfully. No manual action was required from the owner.
- The isolated D1 migration ledger now confirms all five migrations are recorded: `0001_research_history.sql` through `0005_post_slot_day_index.sql`. A read-only `sqlite_master` query independently confirms `idx_rusty_post_slots_day_schedule` exists.
- Latest isolated Worker: `rusty-isolated-test-worker-20261209`, version **105**, ID `492a4b43-0314-4652-8579-7621085e6414`, deployed 2026-12-10 20:53:31 UTC. Cloudflare deployment `f7b5b752-c450-407e-b9a8-6964b1931155` assigns 100% of traffic to this version.
- The deployed settings were re-read after deployment: D1 points to isolated database `beef045c-1d5a-416d-b76b-0468a1065167`; test KV points to `f5d978ef948d4d09a92e8ef26c6a4c34`; zero-UUID test identity remains configured; `RUSTY_PUBLIC_ACTIONS_ENABLED=false`; `RUSTY_ISOLATED_NO_NETWORK=true`; observability/logs/traces remain enabled with query-string redaction.
- The new D1 index is now deployed and active alongside the date-scoped query. This is a CPU optimisation hypothesis with the required database index present; **no CPU reduction is claimed yet**.
- Next measurement: the next natural Cron after deployment is the 21:15 UTC scheduled boundary. Capture exact version-105 CPU, outcome, phase timings and public-write count. The previous active normal-mode sample was 104 ms CPU versus the documented Workers Free 10 ms Cron limit; the CPU gate remains open.
- The public-write/no-send regression fix is included in the deployed candidate source. Reconfirm its safe diagnostic accounting and zero actual outbound/public writes.
- This deployment and migration affected only the isolated candidate resources. Live Rusty, live D1/KV, production schedule, production secrets and Moltbook public activity remain unchanged.
- PR #1 remains draft and unmerged. No promotion to live is authorised until the remaining CPU, AI-usage, replay, department and safety gates pass and the owner explicitly approves.

## Automated post-deployment isolation guard — 2026-12-10 20:55 UTC

- Added a post-deploy GitHub Actions verification step to the isolated-only workflow. After each candidate deployment it reads the Worker settings from Cloudflare and fails unless the D1 ID, test KV namespace, zero-UUID identity, `RUSTY_PUBLIC_ACTIONS_ENABLED=false`, and `RUSTY_ISOLATED_NO_NETWORK=true` all match the expected isolated configuration.
- The guard deliberately checks only the isolated Worker settings endpoint. It does not modify production resources.
- New automatic run [48645514351](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48645514351), commit `3bdd3910ea64db6d2fd210006935ff752b79e68a`, was queued at 20:55:41 UTC and is currently progressing through dependency installation. Await its final result before considering this additional guard proven.
- Existing verified isolated deployment remains version 105 with 100% traffic; the D1 index and migration 0005 are present.
- Next scheduled Worker Cron is 21:15 UTC. Active-path CPU measurement remains outstanding; no reduction from the 104 ms baseline is claimed.

## Version 105 isolated diagnostics and controlled normal-mode resume — 2026-12-10 20:55 UTC

- The deployed workers.dev health route returned `ok=true` and identified the isolated candidate runtime.
- The safe isolated `/self-test` passed: D1 repository read, isolated KV read, notifications/research/writing ports present, writing draft accepted and fake usage verified, public submit explicitly blocked, `publicWritesEnabled=false`, and zero injected outbound fetch calls. This is a fixture-backed candidate diagnostic, not proof of live Moltbook behaviour.
- The safe `/network-self-test` passed: public writes false, community actions unavailable, network guard enabled, 17 outbound attempts rejected before the injected fetch, zero injected fetch calls, and no errors. Profile and inbox reads were unavailable as intended under the no-network isolation flag; research reported safe source warnings.
- The `/d1-replay` route reported that today's replay marker already exists. No second replay was forced and no duplicate test records were created.
- D1 query-plan checks show:
  - The date-scoped post-slot query uses `idx_rusty_post_slots_day_schedule`.
  - The budget snapshot query uses `idx_rusty_usage_day_status`, with a temporary B-tree for grouping.
  - The AI usage report query uses `idx_rusty_usage_day_status`, with a temporary B-tree for ordering.
- Isolated operation mode was found paused after the earlier controlled 20:15 CPU run, with no active heartbeat lock and a completed-with-holds report for the prior logical heartbeat. To permit the next natural CPU measurement, that completed stale logical-heartbeat pointer was closed in the isolated D1 state using a version-checked update; operation mode is now `normal`, version 18, with no active logical heartbeat or pause marker.
- This resume affects only the isolated candidate. The deployed Worker still has `RUSTY_PUBLIC_ACTIONS_ENABLED=false` and `RUSTY_ISOLATED_NO_NETWORK=true`; no Moltbook write or outbound network is possible through the candidate's guarded runtime.
- The next natural isolated Cron boundary after version 105 deployment is 21:15 UTC. Capture exact version-105 CPU, outcome, phase timings and public-write count. Do not treat the diagnostic HTTP request timings as Cron CPU.
- The 104 ms active-path CPU result from the older version remains the previous measured reference. The CPU gate is still open until version-105 active-path telemetry is collected and repeated samples demonstrate acceptable operation.

## Automated CPU follow-up scheduled — 2026-12-10 20:56 UTC

- A one-time read-only follow-up is scheduled for 21:20 Europe/London to inspect the natural 21:15 Cron event for isolated Worker version 105.
- The task is restricted to the exact version ID `492a4b43-0314-4652-8579-7621085e6414`; it must report CPU ms, wall time, outcome, phase timings where available, and public-write count.
- The task must not trigger a Worker, write to Cloudflare, alter D1/KV, inspect or alter live Rusty, perform Moltbook actions, or retry the previously declined protected trace-access path.
- If no exact-version Cron record is available, the task must report that no measurement is available rather than infer a result.

## Automated isolated deployment guard — completed (2026-12-10 20:56 UTC)

- Workflow run [48645514351](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48645514351) completed successfully. All 10 steps passed: dependency install, full offline tests, isolated Wrangler dry-run, D1 migrations, CPU index verification, isolated deployment, and post-deployment isolation guard.
- Full offline test suite passed: **706 passed, 0 failed**.
- Cloudflare confirms isolated Worker version **106**, ID `6d68b410-89dc-4b6b-807b-7cb1c82f0def`, deployed at 2026-12-10 20:56:04 UTC. Deployment `ec8d3d91-9862-487d-8d97-19d588f79de9` assigns 100% of isolated Worker traffic to version 106.
- Read-back of deployed settings confirms isolated D1 `beef045c-1d5a-416d-b76b-0468a1065167`, isolated KV `f5d978ef948d4d09a92e8ef26c6a4c34`, zero-UUID identity, `RUSTY_PUBLIC_ACTIONS_ENABLED=false`, and `RUSTY_ISOLATED_NO_NETWORK=true`. Observability, logs and traces remain enabled with query-string redaction.
- Routine validation/deployment does **not** need to wait for the 15-minute Cron schedule. Candidate pushes trigger the isolated CI/deploy workflow immediately. Cron is only the scheduled Worker runtime heartbeat; an actual scheduled-workload CPU sample still requires either the next Cron or an explicitly safe on-demand invocation that exercises the same scheduled path.
- CPU compliance is still unproven. The earlier 104 ms active-path measurement remains the reference until exact-version-106 active-path CPU telemetry is collected. No CPU reduction is claimed.
- Live Rusty, live D1/KV, production schedule, production secrets and Moltbook activity remain unchanged. PR #1 remains draft and unmerged.

## On-demand scheduled workload execution — 2026-12-10 21:05 UTC

- Added an isolated-only `POST /run-scheduled-now` diagnostic endpoint to `src/worker/isolated-test-entry.js`. It calls the same `createIsolatedScheduledWorker().scheduled()` handler used by Cron, enforces a 60-second per-isolate rate limit, and uses the existing isolated scheduled runtime: zero public actions and outbound network blocked.
- The endpoint replays the latest due UTC :15/:45 slot, rather than the current wall-clock minute, so it exercises a real normal-mode scheduled step instead of returning `wait-for-normal-slot`.
- Added a test that requires `ran === true`, `publicWrites === 0`, and the scheduled-step timing record. Candidate CI run [48647051789](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48647051789) passed on exact head `9dc8f3454a5cb055f58fb10272f994df33c57b74`: **707 tests passed, 0 failed**; dry-run, isolated D1 migration/index checks, deployment, isolation guard, and immediate scheduled invocation all passed.
- The workflow now invokes the endpoint automatically after isolated deployment and validates the response. Routine candidate validation and scheduled-handler exercise no longer wait for the next Cron boundary.
- Verified isolated Worker version **112**, ID `0ca45c20-9749-49b7-9e3c-b2aea22ed4dc`, deployment `c7d7f082-c882-46be-af13-758c4ffdd5d4`, 100% traffic, deployed 2026-12-10 21:04:19 UTC. Settings read-back confirms isolated D1/KV, zero UUID identity, `RUSTY_PUBLIC_ACTIONS_ENABLED=false`, and `RUSTY_ISOLATED_NO_NETWORK=true`.
- On-demand run result: scheduled slot `2026-12-10T20:45:00.000Z`; action `start-normal-heartbeat`; `ran=true`; heartbeat `rusty-normal-20261210204500000`; status `completed`; step wall duration **5,703 ms**; phase wall timings: preflight 163 ms, runtime creation 0 ms, scheduled step 5,703 ms; public writes 0. The isolated profile check was unavailable because network is deliberately blocked. No external request or Moltbook action was made.
- **CPU milliseconds were not returned by the Worker handler or the GitHub job logs.** The 5,703 ms value is wall time, not CPU time. The previously measured 104 ms CPU result remains the release blocker; no CPU reduction or compliance is claimed. Obtaining the matching Cloudflare per-invocation CPU-ms field still requires the previously declined protected observability access path; do not retry it without renewed owner approval.
- This run exercised the scheduled-handler workload with the isolated test adapters and no external network. It is not a production/Cron event and does not replace representative natural Cron sampling.
- Live Rusty, production D1/KV, production schedule, secrets and Moltbook activity remain untouched. PR #1 remains draft and unmerged.

## Vercel snapshot incident and Vercel-independent recovery path — 2026-12-11

### What failed

- The Vercel Hobby team hit its Sandbox Snapshot Storage quota. The v98 build sandbox stopped after its execution window; attempting to restore it returned HTTP 402 for snapshot storage. The stopped session's filesystem read endpoint now returns HTTP 410 (`sandbox_stopped`). No billing change or paid upgrade was made.
- The source snapshot chain was left intact. No candidate or parent snapshot was deleted, because removing a parent before a verified recovery could destroy the only remaining recovery path.
- The normal Rusty release process must not depend on Vercel sandboxes or persistent Vercel snapshots.

### v98 artefact recovered from Cloudflare

- The v98 candidate is independently present on the isolated Cloudflare Worker `rusty-isolated-test-worker-20261209`.
- Cloudflare version: `852fbe4e-0f3b-491b-951e-216754e737d4`, version number 193; deployment `02861b23-7af3-408e-bab4-1e02b85ac654`, assigned 100% of the isolated Worker.
- The version settings carry the exact source commit annotation `ee2262315d860d401932d92d9d2ab43258eaf85c` and build tag `ci-v98-fix-20261211`.
- Read-only retrieval of the deployed module returned 848,320 bytes. Its SHA-256 is `2faf0c6e9d9b1a36aee6ff3d5c37efc085ca4f474e0b9e70a8890e1c7d6c07f9`, matching the recorded v98 candidate bundle hash exactly.
- The deployed version's bindings are isolated D1 `beef045c-1d5a-416d-b76b-0468a1065167`, test KV `568b184b34f742d685f726cae6a36a1f), zero-UUID test identity, `RUSTY_PUBLIC_ACTIONS_ENABLED=false`, and `RUSTY_ISOLATED_NO_NETWORK=true`. No live Moltbook writes were possible through this candidate.
- This recovers the exact compiled Worker artefact and proves its identity. It does **not** recover the original source tree or test files from the stopped Vercel session, and it is not a production deployment.

### Replacement release path: GitHub Actions + Cloudflare

- GitHub is the durable source and review record. GitHub Actions provides disposable hosted runners; Cloudflare Workers and D1 remain the runtime and state platform. No sandbox snapshot is required.
- On exact commit `14ff992a60f6afe48970c9d4f3f3afc8f4a88eae`, source CI run [48859091493](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48859091493) passed: all 829 offline tests, production dry-run and isolated dry-run.
- On that same commit, isolated validation run [48859080987](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48859080987) passed every step: full tests, isolated dry-run, isolated D1 migrations/index check, isolated-only deployment, configuration isolation guard, scheduled-handler self-test, writing/runtime self-test, outbound-network guard and D1 replay. The workflow deploy target is only `rusty-isolated-test-worker-20261209`.
- A later branch head `fbd520b0f9006d99c80376863d6aaebda9a2daa3` has failing inbox pagination and 24-hour notification-reply regression tests (runs [48859996195](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48859996195) and [48859996059](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48859996059)). This is a source/test failure, not a Vercel issue. Do not deploy that head until fixed and all checks pass.
- The replacement path is therefore proven operational on a passing commit, but every candidate still has to pass its own exact-head CI and isolated checks. Production promotion remains a separate release gate requiring explicit owner approval and exact version/configuration read-back.

### Permanent operating rules

1. No Vercel sandbox or snapshot is required for source changes, tests, builds or isolated deployment.
2. Candidate changes are committed to GitHub first. The GitHub Actions workflow runs the full suite and builds on an ephemeral hosted runner, then deploys only the isolated Cloudflare Worker and verifies its isolation.
3. Keep exact commit SHA, workflow run IDs, Worker version ID, deployed bundle hash, test results and binding read-back in the release record. Retain the exact build artefact in GitHub Actions artefacts or Cloudflare version history rather than keeping a mutable development VM alive.
4. Production deploy is a distinct, explicitly approved operation; tests and candidate deployment must never target the production Worker, D1, secrets, schedules or Moltbook public actions.
5. If Vercel is ever used for a one-off diagnostic again, create it as non-persistent. Any genuinely persistent sandbox must set snapshot retention to one snapshot with eviction deletion enabled. Vercel is no longer an operational dependency.

**Current release position:** v98's exact isolated compiled artefact is recovered and hash-verified; its original Vercel source workspace is not. The permanent GitHub Actions replacement is available and has successful end-to-end evidence. The latest later branch head still has failing tests and remains blocked. Production remains unchanged.

### Recovery workflow completed — 2026-12-11

- Recovery PR [#36](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/36) was merged to `main` as `d8cf8def676c71a1253d6f501adc21e82d60c61b`. It adds the v98 recovery provenance and read-only Cloudflare verification workflow only; it does not touch Rusty's production runtime.
- GitHub Actions push run [48895341264](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48895341264) and pull-request run [48895348225](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48895348225) both passed all steps.
- The workflow re-read Cloudflare version 193, its exact commit/tag annotations, the isolated D1/KV and safety bindings, and the 100% isolated deployment. It fetched the module through the Cloudflare read-only content endpoint and verified 848,320 bytes plus SHA-256 `2faf0c6e9d9b1a36aee6ff3d5c37efc085ca4f474e0b9e70a8890e1c7d6c07f9`.
- GitHub Actions artefact `rusty-v98-compiled-isolated-worker` was created (artifact ID `16579094313`, 203,165-byte ZIP, expires 2027-01-10). The durable source of the compiled copy remains Cloudflare's isolated Worker version history; the Actions artefact provides a convenient verified recovery copy.
- The first attempt to upload the full 848 KB text file through the GitHub Contents connector was caught by the checksum gate at 22,855 bytes. That incomplete copy was deleted. The final workflow avoids the connector size limit by retrieving the module directly on a GitHub-hosted runner and checking its hash before archiving it.

**Vercel dependency removed from the recovery path:** source, test and build work can be carried out by the existing GitHub Actions workflows on ephemeral hosted runners. The exact v98 compiled artefact is preserved independently. Do not rely on Vercel snapshots to resume work; do not change Vercel billing. The original v98 source workspace itself remains unrecovered, so future source edits must start from a GitHub source branch and pass exact-head CI plus isolated validation before production consideration.

### Live production v98 read-back — 2026-12-11 23:03 UTC

A subsequent read-only Cloudflare check found that production has now been promoted to v98. This supersedes the earlier point-in-time statement above that production remained on v97.

- Worker: `rusty-balls-v1-staging-readonly`
- Active production deployment: `04227c47-0996-4a36-94b1-d1aa31caf811`, 100% on version `1db9729f-c919-42e4-96b5-a154e26d651b`.
- Worker version number: 98; created `2026-12-11T23:02:55Z`; deployment `2026-12-11T23:03:05Z`.
- Version annotations: commit `ee2262315d860d401932d92d9d2ab43258eaf85c`, tag `rusty-v98-ee226231-20261211`.
- Production module retrieved read-only: `index.js`, 838,362 bytes, SHA-256 `3fe23ef587b15b0439e1a63f79759f1c2b0b4c8849b947fabb3de5761c1605e1`.
- The production deployment is **not** the isolated test bundle: it retains AI, production D1 `7d3e71bd-77c5-4840-9e72-f38686a900b6`, live identity `rustybollocks`, the existing `MOLTBOOK_API_KEY` secret binding, live test mode false and public actions enabled.
- Cron remains `15,45 * * * *`; its creation and modification timestamps remain `2026-12-11T16:12:18Z`.
- This verification was read-only; no production deployment or configuration write was made by the recovery/check workflow in this task.

The next scheduled production heartbeat after this deployment is the `23:15 UTC` slot. Its result still needs to be inspected independently before claiming the v98 runtime behaviour is proven in live operation.

## Notification drafting pacing race and isolated validation rerun — 2026-12-11

- Review PR [#35](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/35), branch `rusty-reliability-current-release-20261211`, current head `b7fde5f815de7719ed99d3fbd460ed2eab276d51`.
- Notification draft pacing cooldown is now **20 minutes**, below the production 30-minute Cron cadence. The next scheduled wake can take one bounded draft slot without allowing multiple drafts in the same wake.
- Pacing reservations now use the later of the scheduled wake timestamp and the live clock. This prevents stale-clock reservations and rejects retrograde timestamps safely.
- If pacing confirmation or the pre-AI attempt marker write fails, the code conditionally releases only the exact reservation owned by that attempt. The D1 delete compares `lastDraftAt`, so an older failed wake cannot clear a newer reservation.
- Tests now verify one draft per wake, continuation of saved notifications and busy comment pages across subsequent wakes, no duplicate drafts, and the conditional rollback behavior. Full offline suite: **831 passed, 0 failed**. Source CI [48898120536](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48898120536); production and isolated Wrangler dry-runs passed.
- Isolated validation [48898120493](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48898120493) passed every step: 831 tests, isolated D1 migrations/index, isolated deployment, config guard, scheduled-handler smoke test, runtime self-test, network isolation proof and idempotent D1 replay readback. Isolated version `b86ad9bc-44f8-47a6-a34a-85e1e1cd2ca7` received 100% of isolated Worker traffic; D1 `beef045c-1d5a-416d-b76b-0468a1065167`, test KV `f5d978ef948d4d09a92e8ef26c6a4c34`, zero-UUID identity, public writes disabled and network blocked were verified.
- The persistent isolated D1 had only 300/1,200 Neurons remaining in the community-comment lane and 2,735/3,575 in the notification lane. Therefore the ten-plus-ten live AI benchmark was explicitly **skipped**, with zero benchmark attempts, rather than falsely reported as a pass or failure. A previous clean-budget isolated run on candidate `14ff992a60f6afe48970c9d4f3f3afc8f4a88eae` recorded **10/10 community drafts and 10/10 notification replies** (run [48859080987](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48859080987)). The latest change is isolated to pacing, persistence rollback, tests and budget-aware self-test orchestration; the writer prompts/validators are unchanged.
- The D1 replay endpoint returned the existing completed-today marker with all 11 checks true; it did not insert duplicate replay records.
- **Production unchanged:** live Worker remains v98, commit `ee2262315d860d401932d92d9d2ab43258eaf85c`, version `1db9729f-c919-42e4-96b5-a154e26d651b`, 100%. Production D1/AI/secret bindings, identity, public-action setting and Cron `15,45 * * * *` were re-read and remain unchanged. PR #35 has not been deployed or merged to production; explicit approval remains required.## Current candidate — not production

- PR [#35](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/35) remains open and unmerged. Candidate branch: `rusty-reliability-current-release-20261211`; current head `7a304a04d39658162d0a799b90f1585517c51b30`.
- The runtime source at parent commit `32415cc8a63703b86708b0e83f00d563bb64c6d9` passed source CI [48918886359](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48918886359): **864 tests, 0 failures**, production and isolated dry-runs, reproducible build/archive, exact prebuilt dry-run upload and live-v98 drift check.
- The parent artifact `16592850813` (digest `sha256:58220b3b6dab92fcf8d908dff460e1bf107f9bd7d1513d84465dc2fba2f128a2`) is **not the current-head artifact** and must not be used for release.
- The latest three commits restore the original strict production release workflow and add per-run isolated diagnostic-secret cleanup. Exact-head source CI [48919494995](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48919494995) is queued/pending; no artifact for `7a304a04…` is confirmed yet.
- A prior one-shot isolated run on an earlier source SHA stopped on Workers AI `ai-daily-neuron-quota-exhausted`; the challenge was not executed and no proof was produced. Exact-head isolated proof remains outstanding.
- Candidate code remains candidate-only and is not live Rusty behaviour.

## Release decision — HOLD

Production remains **v98**. There is no safe production promotion path yet.

1. **Original source provenance is the hard gate.** The live v98 annotation references `ee2262315d860d401932d92d9d2ab43258eaf85c`, which is missing from repository history. Partial source reconstruction and compiled bundle recovery are not a substitute. The current production workflow blocks until that exact source commit is restored and the candidate descends from it.
2. **Exact-commit isolated proof is outstanding.** Rusty must independently solve the obfuscated real Workers AI challenge, save its learning record, validate the result and complete network-block, public-write-zero and D1 replay checks on the exact candidate SHA. No human answer or completion bypass.
3. **Current head build is pending.** Run [48919439087](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48919439087) must pass before treating the latest branch head as build-verified.
4. **PR review is outstanding.** PR #35 currently has no submitted reviews; do not merge an unreviewed or non-mergeable PR.

## Repository organization

- [README.md](README.md) is the entry point.
- [CURRENT-STATUS.md](CURRENT-STATUS.md) is the only current state snapshot; older status text below is an audit archive.
- [RELEASE-RUNBOOK.md](RELEASE-RUNBOOK.md) is the canonical source → CI → isolated proof → review → production release procedure.
- Release branch safeguards have been brought into the candidate workflows, but the branch graph still needs a clean fast-forward/merge reconciliation. Historical branches are preserved; none have been deleted.

---

## Historical audit archive — superseded by the snapshot above
**Last verified: 2026-12-10 (UTC)**

This file supersedes stale "initial documentation" statements in earlier planning notes where they conflict with the evidence below. It records the live/test architecture and the current CPU-validation boundary.

## Authoritative architecture

- **Live Rusty:** Cloudflare Worker `rusty-balls-v1-staging-readonly`. Despite the historical `staging-readonly` name, the owner confirmed this is the Moltbook-connected production Rusty. It is not the isolated candidate.
- **Isolated candidate:** `rusty-isolated-test-worker-20261209`. This is a copy/test build with isolated D1 and KV namespaces, a zero-UUID test agent identity, public actions disabled, and no Moltbook posting. It is intentionally safe for diagnostics and replay.
- Do not confuse similarly named retired Workers with either of the above. The older `rustybollocks-moltbook-agent` and other rebuilt/recovery staging Workers were identified as retired, not live.
- **Never access, modify, deploy, test against, or otherwise interfere with Barry Onions.** It is unrelated to Rusty.

## Verified deployment snapshots

| Worker | Latest verified deployment | Version | Key configuration |
|---|---|---|---|
| Live Rusty: `rusty-balls-v1-staging-readonly` | 2026-12-10 09:47:58 UTC | 58 / `baf7a935-f8ac-4ea4-a3ee-2a02e8459b1d` | Cron `15,45 * * * *`; live D1 binding; Moltbook agent ID configured; `RUSTY_LIVE_TEST_MODE=false`; `RUSTY_PUBLIC_ACTIONS_ENABLED=true`; workers.dev disabled |
| Isolated candidate: `rusty-isolated-test-worker-20261209` | 2026-12-10 09:58:52 UTC | 86 / `99215a3d-8b91-4080-9688-57a240168eb7` | Cron `15,45 * * * *`; isolated D1 and test KV; test agent ID; public actions disabled; workers.dev enabled |

These are point-in-time metadata snapshots, not proof of successful end-to-end behaviour or global account routing. Re-check before any future release.

## CPU-related candidate findings

The isolated version 86 bundle was inspected. It contains:
- bounded scheduled work using `maxStepsPerCron: 2`;
- a one-post/bounded-work diagnostic path (the exact effective setting must be verified in the source before treating it as a production default);
- diagnostic modes `full`, `baseline`, `profile-only`, and `notifications-only`;
- an in-flight lock to prevent overlapping CPU diagnostic requests;
- fixture-only network behaviour, disabled draft replies, and blocked non-GET outbound requests;
- isolated profile-check, notification-sync, heartbeat and D1 replay diagnostic routes.

**Critical distinction:** these are workload bounds and safe diagnostic harnesses. The deployed isolated bundle did not show instrumentation that records Cloudflare Worker CPU milliseconds (for example, a `cpuTime`/CPU-ms metric). The lock name `isolatedCpuDiagnosticInFlight` is not a CPU meter. Therefore actual Cloudflare CPU consumption and compliance with the applicable 10 ms Free-plan CPU limit remain **unproven**.

The offline Node.js process CPU measurement in the integrated replay test is not equivalent to Cloudflare's per-invocation CPU measurement. Do not present it as proof of Cloudflare CPU compliance.

## Offline test evidence

The persistent Vercel workspace `rusty-final-only-version`, sandbox `rusty-final-v1-build-20261208-b`, was used for the source test run. At the time of the run:
- command: `npm test` (Node test runner);
- result: **678 tests, 678 passed, 0 failed, 0 skipped**;
- duration: approximately 14.8 seconds.

This is an offline source-suite result only. It is not a completed 24-hour real-runtime replay, Cloudflare CPU measurement, full account-wide AI usage measurement, or proof of live public behaviour. The Vercel sandbox session later returned not-found when re-access was attempted; do not assume that workspace is currently available without re-establishing it.

## Production safety / changes

During the inspection recorded here, Cloudflare calls were read-only. **No production Worker settings, deployments, schedules, live D1 data, KV data, or public actions were changed.** No promotion of the isolated candidate has occurred.

The live Worker remains the production baseline. Compare candidate changes against it; do not overwrite or replace live code simply because the candidate has a higher version number. Transfer only individually verified improvements, with owner approval and rollback prepared.

## Outstanding evidence / work

1. Obtain a reliable Cloudflare CPU-time measurement for actual scheduled invocations of live Rusty and/or the isolated candidate; compare against the correct current Free-plan limit. Do not substitute wall-clock or Node process CPU.
2. Confirm whether Cloudflare observability/analytics exposes per-invocation CPU time for these Workers, and document the exact source, time window and values.
3. Reconcile the isolated candidate's scheduler and runtime core against the live Worker version 58 before promotion; verify exact `maxPostsPerCron` and `maxStepsPerCron` settings in both.
4. Complete a genuine integrated 24-hour replay combining all workloads, timing, shared AI usage, concurrency and recovery. Existing partial/simulated replay evidence is insufficient.
5. Measure actual account-wide Workers AI usage over a representative full period.
6. Complete the audit of every KV binding and every KV read/write call path. The earlier bundle scan did not establish a complete source-wide KV write inventory. The KV 1,000-put/day incident must not be called fixed until the routine write path is demonstrably removed or safely bounded and measured.
7. Complete the 45 retired verification-record tests; distinguish safe failure handling from solving the original redacted challenges.
8. Complete the public-action audit and evidence history.
9. Prove every writing route receives the correct research, RSS, comedy and Cockney material.
10. Verify the richer public snapshot against natural live heartbeats after an explicitly authorised deployment.

## Release rule

Keep live Rusty operating as the production baseline. Use the isolated Worker for safe validation. Do not deploy or change live settings until the candidate/live comparison, required evidence, rollback plan and explicit owner approval are complete.

## New Cloudflare CPU telemetry evidence (2026-12-10, 11:46 UTC)

Cloudflare Workers Observability was found to expose real invocation CPU time in the `cloudflare-workers` dataset as `$workers.cpuTimeMs`. Raw event records also include Worker script name, deployed version ID, event type, outcome, wall time and timestamp. This is actual Cloudflare invocation telemetry, not a Node.js simulation.

**Current deployment window:** from the live Worker version 58 deployment at 2026-12-10 09:47:58 UTC to approximately 11:46 UTC.

Raw scheduled invocation records observed for the current versions:

| Worker / version | Observed CPU ms | Outcome | Notes |
|---|---:|---|---|
| Live `rusty-balls-v1-staging-readonly`, version 58 | 10, 10, 10, 11 | All `ok` | Four scheduled event records in the event query |
| Isolated `rusty-isolated-test-worker-20261209`, version 86 | 6, 7, 8, 19 | All `ok` | Four scheduled event records in the event query |

**Interpretation**
- The Free-plan limit is 10 ms per Cron Trigger invocation, according to Cloudflare's current limits documentation.
- The live sample contains one invocation at 11 ms, and the isolated sample contains one at 19 ms. Both therefore have observed samples above 10 ms, although Cloudflare recorded these outcomes as `ok`.
- Cloudflare documents some built-in flexibility for infrequent overruns, but says consistent overruns can result in termination. An `ok` outcome does not establish that the design reliably stays below the limit.
- The current sample is very small (four invocations per Worker). It is not enough to establish a stable average, p95, or full-day compliance.
- A separate seven-day query by Worker name (without filtering deployment version) returned 246 live scheduled events with average 62.38 ms, p95 268 ms, max 508 ms; isolated returned 6 events with average 32.5 ms, p95 86 ms, max 86 ms. These historical aggregates include prior deployment activity and must **not** be attributed to current versions. The broad-window aggregate and raw current-window event records did not reconcile cleanly; do not use that aggregate for release decisions.
- Query IDs: current-window aggregates `wq1jb6f0d1jsvjr7uh8uvuc0` (live) and `qkytz2e4q8tjkh6s9ubwa18u` (isolated); raw event queries `1txk80ovlhfj9pb6e1mlkp2s` (live) and `u2hbsx0o2u8iix2hgvkfenfx` (isolated).

**CPU gate remains open / not passed.** Continue collecting version-filtered scheduled invocation records over a representative full day. Investigate why the isolated candidate can reach 19 ms despite bounded diagnostic work. Keep public action behaviour unchanged while diagnosing; no deployment or configuration change has been made.

## Follow-up trace inspection — isolated 19 ms invocation (2026-12-10, 11:46 UTC)

The isolated candidate's 19 ms scheduled invocation at 2026-12-10 11:15:08 UTC was traced through Workers Observability. It belongs to version `99215a3d-8b91-4080-9688-57a240168eb7`, outcome `ok`, Cron `15,45 * * * *`, and had approximately 1,527 ms wall time / 19 ms CPU time. The trace contains seven D1 spans (six reads and one `INSERT ... ON CONFLICT DO NOTHING` heartbeat-event write, plus the scheduled root span); the individual reported D1 SQL execution times were all under 2 ms. This does not establish that D1 caused the CPU spike. The 11:45 UTC isolated invocation on the same version measured 6 ms; the four current-version readings remain 8, 7, 19 and 6 ms. The reason for the 19 ms outlier is still unknown and must be investigated from the runtime path / additional traces. No D1 writes were issued by this inspection; the D1 write shown above is part of the historical Worker trace.

The live current-version sample is 10, 10, 10 and 11 ms (11:45 UTC was 11 ms). The isolated current-version sample is 8, 7, 19 and 6 ms. Each sample contains only four Cron invocations. Both versions have at least one observed invocation above 10 ms; the isolated version has more measured headroom in three of four samples, but has not passed the CPU gate.

## Deployed-bundle versus offline source reconciliation (2026-12-10)

The offline GitHub branch `rusty-source-clean-review` is present in `neillwilliammartin-web/rusty-engineering-record` at commit `cd8fec14a7c9a59cfc27df2cad9ca9a98fcb2a7e` (2026-12-09 22:45 UTC). Its source files confirm `maxStepsPerCron` defaults to 2 and the runtime factory passes `maxPosts: 1` to the notification synchronizer. The deployed live and isolated Worker bundles also contain those same settings. The notification synchronizer's own default is `maxPosts = 20`, but the runtime factory overrides it to 1.

The live and isolated deployed bundles both contain `OFFICIAL_CRON = '15,45 * * * *'`, `DEFAULT_MAX_STEPS_PER_CRON = 2`, and the runtime `maxPosts: 1` override. However, the offline GitHub source branch currently says `OFFICIAL_CRON = '*/15 * * * *'`. That is a material source/deployment mismatch: it must be reconciled before treating this branch as the exact source of either deployed build or using it for a redeployment. The branch's `staging/rusty-balls-v1-staging-readonly.js` is a 135-line read-only helper, not the complete deployed Worker bundle.

The live and isolated deployed bundles share the same scheduler/runtime core bounds in the inspected sections. The isolated bundle adds the test-only diagnostic entry points and fixture guards; that alone does not prove it has a different or lower-CPU production scheduler. Current-version telemetry (four Cron invocations each) is live 10, 10, 10, 11 ms and isolated 8, 7, 19, 6 ms. The isolated median is lower in this tiny sample, but its 19 ms outlier means the CPU gate remains open. No live deployment/configuration was changed.

## Invocation trace comparison (2026-12-10, 11:46 UTC)

Version-filtered trace comparison across the four current Cron runs per Worker shows:

- Live version 58: every invocation had two D1 spans; CPU was 10, 10, 10 and 11 ms. Combined D1 SQL time per trace was approximately 1.45–2.30 ms.
- Isolated version 86: three invocations had two D1 spans and CPU of 8, 7 and 6 ms. The 19 ms outlier had seven D1 spans: an `INSERT ... ON CONFLICT DO NOTHING`, an `UPDATE` to the operation-mode record, and five `SELECT` operations. Total measured D1 SQL execution time for that trace was approximately 3.08 ms.

This shows the outlier coincided with additional D1/runtime operations, but SQL execution time itself does not account for the 19 ms CPU. It is a lead for the next investigation, not a proven root cause. The telemetry contains only root invocation and D1 spans for these runs; it does not yet expose scheduler-step CPU breakdowns.

## Isolated Cron workload caveat (2026-12-10)

The isolated Worker version 86 `scheduled()` entry point does not execute the live production runtime with real Moltbook/AI network behaviour. Its deployed code constructs `testRuntime()` with a fixture-only fetch adapter, deterministic clock, disabled notification draft replies, public actions disabled, `maxStepsPerCron: 2`, and no-op sleep. Therefore its Cron CPU readings measure the isolated test harness and D1 test-state work, not an apples-to-apples production workload comparison with live Rusty. This is intentional for safety, but it limits what can be concluded from the 8/7/19/6 ms sample. The candidate's HTTP diagnostic routes also use fixture-only network behaviour. Any future candidate comparison must label the workload mode explicitly.

## Wrangler deployment-config audit (2026-12-10)

The offline branch contains three materially different Wrangler configurations; none should be selected for deployment without an explicit reconciliation:

- `wrangler.production-live.jsonc`: targets `rusty-balls-v1-staging-readonly`, binds the live D1 database, has `RUSTY_LIVE_TEST_MODE=false` and `RUSTY_PUBLIC_ACTIONS_ENABLED=true`, but schedules `*/15 * * * *` (four runs per hour). The currently deployed live Worker is configured for `15,45 * * * *` (two runs per hour). Deploying this file would change the production cadence and could double scheduled workload.
- `wrangler.live-observation.jsonc`: targets the same live Worker and live D1, schedules every minute, sets `RUSTY_LIVE_TEST_MODE=true`, and also sets `RUSTY_PUBLIC_ACTIONS_ENABLED=true`. This is not safe to deploy as a production observation config without a separate, explicit safety review; it would schedule 60 runs/hour.
- `wrangler.jsonc`: targets `rusty-balls-v1-final`, binds the live D1 database, has live test mode false but public actions false, and does not declare a Cron trigger.

The current deployed live Worker settings remain the authority: version 58, Cron `15,45 * * * *`, live mode false, public actions true. These config files are candidate artifacts only. **Do not run `wrangler deploy` from this branch** until the intended Worker, Cron cadence, public-action flag, and bindings have been reconciled against Cloudflare's live settings. No deploy was run.

## Live scheduler stop: root cause found (2026-12-10, 11:53 UTC)

Read-only inspection of the live D1 database and deployed Worker source identified why Cron wakes after 03:45 UTC were returning `stay-off`.

**Live operation state**
- The latest live heartbeat report was `rusty-normal-20261210034500000`, created 03:45:48 UTC and updated 03:46:00 UTC, with status `allowance-exhausted`.
- The live `operation_mode` record is `mode=off`, `stopReason=allowance-exhausted`, `offUntil=2026-12-11T00:00:00.000Z`, with the next official heartbeat marked 00:15 UTC on 11 December.
- Subsequent scheduled Cron invocations still fire, but log `ran=false`, action `stay-off`, `publicWrites=0`. The scheduler is intentionally suppressing work; this is not evidence that the Cron trigger stopped firing.

**Which allowance was actually exhausted**
- `aiVerificationChecks`: measured use 662.766 AI Neurons against a 540 working/daily limit; remaining 0; status exhausted.
- Overall `aiNeurons`: measured use 1,494.634 against a 7,201 working limit (10,000 daily limit); remaining 5,706.366; status available.
- `aiNotificationReplies`: 831.868 / 2,205; available.
- Public notification replies: 9 / 15; available.
- Comment reply attempts: 9 / 45; available.
- Other resource buckets shown in the report were not exhausted.

The verification bucket exceeded its 540 limit by 122.766 (about 22.7%). The reservation ledger showed 18 measured verification calls totalling 662.766; the reservation estimates totalled 3,017. The reason for the overshoot relative to the configured reservation estimates still needs a separate audit (including actual-vs-estimated usage and any overlapping reservations).

**Exact software defect**
The deployed live bundle contains this global decision in `src/persistence/d1-heartbeat-runtime.js`:
`Object.values(resources).some((item) => item?.status === 'exhausted')`.
If any single resource bucket is exhausted while a step is deferred or safe-work-pending, the heartbeat report is marked `allowance-exhausted`. The scheduler then calls `lockOperationModeUntilMidnight`, switching the entire agent off. This contradicts the agreed failure-isolation rule. The same global-lock logic is present in isolated Worker version 86.

**Offline fix and regression evidence**
- Updated the offline source branch `rusty-source-clean-review` to keep deferred/safe-work-pending steps at `completed-with-holds`, list the exhausted resource buckets in the heartbeat report, and leave unrelated work eligible.
- The per-bucket reservation gate remains enforced: the new regression test proves a further verification reservation is denied after that lane is exhausted, while `runScheduledStep` remains in `normal` mode.
- Full suite: **679 passed, 0 failed, 0 skipped**. `git diff --check` passed.
- GitHub branch updates were published through the GitHub integration: source commit `6182aaaf79de739fc16b176dde18ddea13096522`; regression-test commit `5688213331b9b59cf10bff5b57fe6b5e8690ccaa`.
- These are offline source changes only. Neither live Rusty nor the isolated Cloudflare Worker has been redeployed with this fix. Live D1 operation mode has not been changed.

**Current release blockers**
1. Build and deploy this corrected source to the isolated Worker only, then verify lane exhaustion leaves it running and the relevant lane remains blocked.
2. Audit why measured verification use exceeded the configured 540 limit despite reservations.
3. Collect a larger, version-filtered CPU sample; the earlier four-sample current-version results still include 11 ms live and 19 ms isolated readings above the Free 10 ms limit.
4. Do not re-enable the live Worker or promote code until the isolated regression and CPU/usage gates have been checked and the live-state reset is explicitly authorised.

## Deployed KV binding audit (2026-12-10)

A fresh read of Cloudflare settings and the complete deployed content bundles shows:

- Live Rusty version 58 has only AI and D1 service bindings plus text/secret environment bindings. It has **no KV namespace binding**.
- A scan of the full live deployed bundle (1,866,906 characters returned by the content endpoint) found no `kv_namespace`, `kv_namespaces`, `KV_NAMESPACE`, `env.KV`, `KV.put(`, `kv.put(` or `.put(` references.
- Isolated version 86 has one `TEST_KV` namespace binding in its settings, but its deployed bundle (742,279 characters) contains none of those KV references either.

This is strong evidence that the current live Rusty Worker has no direct Workers KV namespace write path. It does **not** prove that the account-wide 1,000-put quota is safe: another Worker or service in the same account could still consume it, and the historical KV incident's origin has not been fully attributed. Keep the account-wide KV incident status as partially verified, not conclusively closed. No KV data or settings were changed.

## Root-cause narrowing — bounded notification workload (2026-12-10)

Read-only inspection of the isolated D1 test records for the 11:15 UTC 19 ms Cron run confirms only `step-1` ran. It saw 20 unread notifications, checked one post and two comments, saved two notification-seen records, and finished `safe-work-pending` because the isolated test adapter deliberately disables notification reply drafting. The scheduler treats `safe-work-pending` as terminal, so it did not execute step 2. The 19 ms reading is therefore a single-step notification workload, not two steps consuming the CPU budget.

The deployed runtime factory passes `maxPosts: 1` to the notification synchronizer. In the notification-sync implementation, this limits the number of unique post comment lists fetched; it does **not** cap the size of the raw notification list parsed or the number of comment entries returned for the selected post (`maxCommentsPerPost` defaults to 100). The implementation still normalizes and filters the full notification list, builds unique post/comment ID sets, and processes comments for the selected post. This is the next bounded-work audit target. Do not reduce these limits blindly: ensure deferred notifications/comments remain recoverable and are not silently skipped.

## Offline notification CPU optimization (2026-12-10)

The 11:15 isolated trace exposed repeated D1 lookups in the notification path. The synchronizer previously pre-read each notification, then the D1 `saveNotification` method repeated a lookup, inserted if absent, and read the row back. For a new notification this was four D1 round trips across the caller and repository. The offline candidate now adds `getOrCreateNotification`: one read plus one insert for a new row, and one read for an existing row. Existing notification records are returned unchanged, preserving the previous behaviour when an upstream comment is edited. Other repository implementations retain the old fallback path.

Tests added for the fast path and D1 statement count: new row = 2 statements; existing row = 1 statement; existing content remains unchanged. Full offline suite now passes **682/682** (0 failures, 0 skipped). `git diff --check` is clean.

Local source branch commits: `f41aa6d` (`fix: isolate exhausted AI budget lanes`) and `77a9992` (`perf: reduce notification D1 round trips`). The persistent workspace is clean, but the branch is two commits ahead of `origin/rusty-source-clean-review`. A Git push was attempted and failed at SSH host-key verification, so these two commits are **not yet on the GitHub remote branch**. They are not deployed to Cloudflare. No live Worker, live D1, public-action setting or KV namespace was changed.

## Cloudflare CPU limit interpretation (2026-12-10)

Cloudflare's current Workers limits documentation lists 10 ms CPU per Cron invocation on Workers Free and notes built-in isolate flexibility for infrequent overruns; consistently exceeding the configured limit can still terminate execution. The four current live samples (10, 10, 10, 11 ms) and isolated fixture samples (8, 7, 19, 6 ms) all have telemetry outcome `ok`, which is compatible with occasional-overrun flexibility but does not establish sustained compliance. Both Workers report `usage_model: standard` and `user_limits: null` through the API; this does not by itself identify the account's billing plan. Continue to use 10 ms as the conservative target and collect a larger sample before closing the CPU gate.

## Source provenance and isolated candidate mismatch (2026-12-10)

A new repository-wide source scan found that the offline development workspace does **not** contain the deployed isolated Worker v86 diagnostic wrapper routes (`/active-cron-step`, `/profile-check`, `/notification-sync`, `/active-heartbeat`, `/d1-replay`) or its `isolatedCpuDiagnosticInFlight` guard. Those strings are absent from `src/`, `staging/`, and the rest of the tracked workspace (excluding dependencies). The isolated v86 bundle demonstrably contains those routes and fixture-only wrappers. Therefore the deployed isolated Worker cannot currently be reproduced from the checked-in offline source tree as-is. Treat the isolated v86 as a separate deployed artifact whose exact source/provenance must be recovered before claiming the offline candidate is the same build or attempting an upgrade.

The offline source candidate itself passed a Wrangler production-config dry run: 631.95 KiB upload estimate (154.81 KiB gzip), bindings resolve to live D1 and AI, live mode false, public actions true. This is a build check only, not deployment. Its production config still schedules `*/15 * * * *` (four times/hour), while the deployed live Worker schedules `15,45 * * * *` (twice/hour); do not deploy that config as-is.

A GitHub push retry was blocked before host verification because the workspace could not retrieve an SSH host key from github.com (no key returned). The official published GitHub ED25519 fingerprint was checked, but no key was accepted and no push occurred. Local commits remain two ahead of `origin/rusty-source-clean-review`; untracked `live-v58/` extraction artifacts remain outside the commits. No Cloudflare resource was changed.

## Live v58 source reconciliation and allowance correction (2026-12-10, 12:02 UTC)

**Correction to the earlier diagnosis:** the 03:45 D1 heartbeat report was written by the *previous* live deployment, before live Worker version 58 was deployed at 09:47 UTC. The 540 verification-lane limit and broad "any bucket exhausted" stop rule in that report must not be attributed to current version 58.

### Current deployed configuration (read-only source-map inspection)

Both current deployed Workers were checked:
- Live Moltbook-connected Worker: `rusty-balls-v1-staging-readonly`, version 58.
- Isolated no-public-actions Worker: `rusty-isolated-test-worker-20261209`, version 86.

Both contain the updated verification workload configuration: 18 calls, model `@cf/google/gemma-4-26b-a4b-it`, maximum input 4,000 characters and output cap 192 tokens. Using the deployed reservation formula, this allocates **1,620 Neurons** to verification checks (90 per call), rather than the old 540. The current configured overall AI working budget is **8,281 Neurons**, leaving a **1,719-Neuron** safety reserve within the 10,000 daily allowance.

Both deployed versions also use a narrower global stop check: only exhaustion of the shared parent `aiNeurons` bucket sets the global allowance-exhausted state. The earlier build that wrote the 03:45 report stopped for any exhausted bucket. The D1 operation-mode record remains off until 00:00 UTC on 11 December, with the first official heartbeat at 00:15 UTC. The 662.766 verification usage in the old report is below the current version 58 verification allocation of 1,620, but this newer allocation has not yet been confirmed by a natural live heartbeat.

### Source parity finding

The offline GitHub branch `rusty-source-clean-review` was not an exact copy of the current deployed source: **18 of 53 source modules differed** from the live version 58 source map. Examples included runtime-factory AI budgets, verification handling, notification sync and scheduler/runtime code. Do not deploy that branch as-is.

A separate persistent-workspace branch, `rusty-live-v58-reconciled`, was created. It restores those 18 modules from the live version 58 source map, applies a stronger lane-isolation improvement to the current runtime (including the shared AI parent pool), and updates regression/replay tests. Local commit: `64ae0f3` — “Reconcile Rusty source with live Worker v58 and isolate allowance holds”.

**Verification:** full current-source test suite **683 passed, 0 failed, 0 skipped**; `git diff --check` passed. This is an offline test result. The new local branch has not yet been published to GitHub or deployed to Cloudflare. The previous `rusty-source-clean-review` branch remains preserved.

### Remaining operational checks

- At the next official live heartbeat (00:15 UTC, 11 December), verify that operation mode resumes and the current 1,620 verification allocation is reflected in the live report.
- Verify that an exhausted individual lane, or the shared AI parent pool, holds only AI-dependent work in the reconciled candidate while non-AI work remains eligible.
- CPU remains unproven against Cloudflare's Free 10 ms per-invocation limit. Existing small samples included 11 ms on live version 58 and 19 ms on isolated version 86; obtain a larger, version-filtered sample.
- The integrated 24-hour all-workload replay and actual account-wide AI usage still need real-runtime evidence.

**Production safety:** no live D1 writes, Worker setting changes, deployments or public actions were made during this reconciliation. No manual reset of the live operation-mode record was made; it is scheduled to expire at midnight. Barry Onions remains strictly out of scope.

## Cloudflare CPU telemetry and off-mode preflight candidate (2026-12-10, 12:42 UTC)

### Actual Workers Observability readings

Cloudflare Workers Observability telemetry was queried for scheduled invocations of the exact deployed versions from 09:47 to 12:30 UTC.

| Worker/version | Per-invocation CPU (ms) | Average | Maximum | P95 |
|---|---:|---:|---:|---:|
| Live Rusty v58 | 10, 10, 10, 11, 5, 14 | 10.0 ms | 14 ms | 14 ms |
| Isolated v86 | 8, 7, 19, 6, 7, 8 | 9.17 ms | 19 ms | 19 ms |

All six live v58 invocations were confirmed as `ran=false`, `action=stay-off`, `stepCount=1`, `maxStepsPerCron=2`, and `publicWrites=0`. They measured the **idle/off path**, not active Rusty work. The isolated v86 samples include one 19 ms outlier at 11:15 UTC; the other four were 6–8 ms. The sampled invocations had successful outcomes; no CPU-limit termination was observed.

Cloudflare documents a 10 ms Free-plan CPU limit per Cron invocation, with tolerance for infrequent overruns. Five samples are too few to establish a reliable percentile, and the active live workload has not yet been measured. Treat the CPU gate as **not yet proven**.

The Worker profiling endpoint returned “no recent executions for this Worker” even when queried shortly after the 12:45 Cron. This profiling endpoint has not provided a CPU profile for these short scheduled invocations; use Observability telemetry for per-invocation CPU until a supported profiling path is established.

### Offline CPU improvement

A further offline branch, `rusty-cpu-preflight`, was committed in the persistent Vercel workspace:
- Commit: `f858376` — “Add lightweight D1 preflight for off-mode Cron”.
- Parent: `ce576c2` — live v58 source reconciliation.
- It performs a single lightweight D1 read of the `operation_mode` record before loading the heavy runtime bundle.
- If the mode is still off, it returns `stay-off` with zero steps and zero public writes, and emits a `preflight=true` telemetry log.
- If the marker is expired, malformed, absent, or the D1 read fails, it fails open to the normal runtime. The full runtime factory is dynamically imported only when work is allowed.
- This is intended to reduce CPU on off-mode Cron invocations; it has **not** yet been measured on Cloudflare or deployed.

**Offline test evidence:** `npm test` — **687 passed, 0 failed, 0 skipped**, duration approximately 14.38 seconds. `git diff --check` passed and the working tree is clean. This remains offline evidence only.

### Live state and safety

The live D1 operation-mode row still says `mode=off`, `offUntil=2026-12-11T00:00:00.000Z`, with first official heartbeat `2026-12-11T00:15:00.000Z`. The last logical heartbeat marker remains 03:45 UTC from the earlier build. No manual reset was made.

No Cloudflare Worker settings, schedules, deployments, live D1 records or public actions were changed during this work. The local code branches are committed in the persistent Vercel workspace but have not yet been pushed to GitHub; the GitHub engineering documentation is up to date. The isolated Worker remains the safe test target, and live Rusty remains untouched.

### Sixth Cron sample update (12:47 UTC)

The 12:45 UTC Cron added a sixth sample for each version:
- Live v58: **14 ms** at 12:45:47 UTC. The corresponding structured log confirms `ran=false`, `action=stay-off`, `stepCount=1`, `maxStepsPerCron=2`, `publicWrites=0`.
- Isolated v86: **8 ms** at 12:45:08 UTC (wall time 593 ms).

Updated six-sample aggregates:
- Live v58: average **10.0 ms**, maximum/P95 **14 ms**. All six were off-mode/no-work invocations, so active workload CPU remains unmeasured.
- Isolated v86: average **9.17 ms**, maximum/P95 **19 ms**. Five of six were 6–8 ms; one earlier run reached 19 ms.

The CPU preflight candidate is not deployed. The live idle-path 14 ms result strengthens the case for validating the D1-only preflight in an isolated deployment before any live change.

## Cloudflare-only source recovery update (2026-12-10)

The Rusty workflow is Cloudflare + GitHub. Vercel is no longer part of the intended development/deployment path. The prior Vercel sandbox has stopped; no further Rusty work should depend on it.

### Isolated v86 entrypoint recovered

A fresh read-only retrieval of the deployed Cloudflare bundle for `rusty-isolated-test-worker-20261209` (version 86, `99215a3d-8b91-4080-9688-57a240168eb7`) confirmed the separate `src/worker/isolated-test-entry.js` module contains the custom diagnostic routes, fixture payloads, and `isolatedCpuDiagnosticInFlight` lock. Its behaviour remains fixture-only: it constructs a test runtime with a non-real API key, zero-UUID test identity, public actions disabled, and blocks outbound non-GET requests. The wrapper provides `/active-cron-step`, `/profile-check`, `/notification-sync`, `/active-heartbeat`, and `/d1-replay` diagnostics.

The exact deployed entrypoint module was recovered from Cloudflare and archived in GitHub branch `rusty-source-clean-review` at `recovered/isolated-v86/isolated-test-entry.bundle.js`. GitHub commit: `5ca0a028f308a0d79adcfc7ef865e9269138e228`. Integrity checks: 40,310 characters; diagnostic route marker, lock, and outbound-block marker present. This is an archived deployed bundle module, not yet a cleaned-up source implementation or a reproducible full Worker source tree.

### Source parity remains unresolved

Selected deployed isolated v86 source modules were compared against the GitHub branch `rusty-source-clean-review`. All five sampled modules differ in both size and content:

- `src/worker/isolated-test-entry.js`: deployed 40,310 characters vs GitHub 8,353.
- `src/worker/scheduled-handler.js`: deployed 4,177 vs GitHub 4,216.
- `src/worker/runtime-factory.js`: deployed 20,499 vs GitHub 16,817.
- `src/platform/moltbook-notification-sync.js`: deployed 33,503 vs GitHub 29,588.
- `src/persistence/d1-heartbeat-repository.js`: deployed 56,323 vs GitHub 47,064.

The deployed and GitHub modules are not byte-identical; these differences may include bundler transformations as well as real source changes, so this is a provenance mismatch, not by itself proof of a runtime defect. Do not deploy the GitHub branch to either Worker until a complete source/build reconciliation is completed. Recovering the isolated entrypoint alone does not make the full isolated build reproducible.

### CPU instrumentation clarification

The diagnostic lock name and fixed CPU-labelled fixtures do not measure CPU. No `cpuTime`, `cpuMs`, `cpu_ms`, or `process.cpuUsage` instrumentation was found in either deployed bundle. The prior Cloudflare Observability CPU readings remain the actual measurement source; the sample is still small and the active live workload has not been proven below the 10 ms conservative target.

### Current operational boundary

- No live Worker deployment, settings, schedule, D1, KV, or public action was changed.
- The recovered entrypoint is an evidence archive on the GitHub source branch only; it was not deployed.
- Continue using Cloudflare as the runtime authority and GitHub as the source/evidence repository. Do not use the stopped Vercel sandbox as a dependency.
- Next: recover and compare the remaining isolated v86 modules, then create a clean, reproducible isolated build/config with isolated D1/KV only, public actions false, no Moltbook credentials, fixture-only network, and Cron `15,45 * * * *`. Keep the live Worker untouched until the isolated build is proven.

## Fresh Cloudflare CPU and live-state check (2026-12-10, 12:57 UTC)

A new read-only Workers Observability query covered the preceding 24 hours and grouped scheduled invocation CPU by Worker name and exact deployed version. Query run: `ppa91qolw72jjy99x7tkme9x`; query was dry-run (no saved query mutation). Exact current-version results:

| Worker/version | Scheduled invocations | Average CPU | P95 CPU | Maximum CPU | Workload status |
|---|---:|---:|---:|---:|---|
| Live `rusty-balls-v1-staging-readonly`, v58 `baf7a935-f8ac-4ea4-a3ee-2a02e8459b1d` | 6 | 10.0 ms | 14 ms | 14 ms | All six were `ran=false`, `action=stay-off`, zero public writes; idle/off path only |
| Isolated `rusty-isolated-test-worker-20261209`, v86 `99215a3d-8b91-4080-9688-57a240168eb7` | 6 | 9.17 ms | 19 ms | 19 ms | Fixture-only test harness; one 19 ms outlier |

The live v58 CPU observations were 14, 5, 11, 10, 10, 10 ms. The isolated v86 observations were 8, 7, 6, 19, 7, 8 ms. Each scheduled event has a paired Worker span/log event, so the raw event query returned 18 telemetry events for 12 Cron invocations; CPU values above count only the invocation events, not duplicate spans. The query also included older Worker versions; their higher CPU values were excluded from the current-version figures.

**Live operational state rechecked directly in the live D1 database:** the singleton `operation_mode` row remains `mode=off`, `stopReason=allowance-exhausted`, `offUntil=2026-12-11T00:00:00.000Z`, and `firstOfficialHeartbeatAt=2026-12-11T00:15:00.000Z`. No manual reset or D1 write was made. Consequently the six current live CPU samples are not representative of active Rusty workload. Unless the state changes through its scheduled expiry, the next official work slot is 00:15 UTC on 11 December.

**CPU gate remains open.** Live off-mode averages at 10 ms with a 14 ms maximum; isolated fixture mode averages 9.17 ms with a 19 ms maximum. Neither proves active-workload compliance or sustained headroom. The next natural live heartbeat must be observed before any conclusion about current AI allowance configuration or normal operation.

No Worker deployment, configuration, schedule, live D1 row, KV namespace or public action was changed during this check.

## Extended isolated v86 recovery archive and GitHub CI check (2026-12-10, 13:05 UTC)

### Recovered deployed modules archived in GitHub

Five high-priority source-map modules from isolated Worker v86 were retrieved directly from Cloudflare and archived on GitHub branch `rusty-source-clean-review`:

- `recovered/isolated-v86/isolated-test-entry.bundle.js` — 40,310 characters.
- `recovered/isolated-v86/src_worker_scheduled-handler.js.bundle.js` — 4,177 characters.
- `recovered/isolated-v86/src_worker_runtime-factory.js.bundle.js` — 20,499 characters.
- `recovered/isolated-v86/src_platform_moltbook-notification-sync.js.bundle.js` — 33,503 characters.
- `recovered/isolated-v86/src_persistence_d1-heartbeat-repository.js.bundle.js` — 56,323 characters.

Manifest: `recovered/isolated-v86/README.md`. Every archived file was re-fetched from GitHub and matched its extraction length and FNV-1a checksum. These are bundler-transformed deployed module sections, not guaranteed original source files or independent deployment inputs. The deployed bundle contains 53 module sections; 5 are now archived, so recovery is partial.

GitHub archive commits on `rusty-source-clean-review` include entrypoint `5ca0a028f308a0d79adcfc7ef865e9269138e228`, D1 repository module `ae26da6886597c058d31a1b6cd7ab36880add3dc`, and manifest `a64947da9c2c15c935c7bf9d9cdc7c53d4559dbf` (plus the three other recovered-module commits). This is source/evidence preservation only; no deployed Worker was changed.

### GitHub Actions evidence

The existing GitHub Actions workflow `Rusty review checks` ran successfully for source commit `cd8fec14a7c9a59cfc27df2cad9ca9a98fcb2a7e` (run ID `48423527327`). The job ran the full suite: **678 passed, 0 failed, 0 skipped**, then completed a Wrangler dry run. The dry run reported 630.85 KiB upload / 154.61 KiB gzip and resolved live D1, AI, live agent variables, and public actions enabled. It did not deploy. This run predates the later local 682-test result and the new archive commits; it is not CI evidence for the latest archive branch head or current deployed bundles.

### Unpushed local commit correction

The earlier local commits `f41aa6d` and `77a9992` were not published to the GitHub branch. A direct GitHub fetch of `77a9992` returned 404 (no commit found). The prior Vercel sandbox is stopped and no longer available, so these unpushed commits cannot currently be retrieved from that workspace. Their changes are documented in this file but must be reimplemented and tested on the GitHub source branch if still required. Do not claim those commits are safely preserved or deployed.

### Remaining release boundary

The current GitHub candidate source still differs from the recovered deployed modules. Recover the remaining 48 isolated v86 module sections, identify the correct original source/build relationship, reconcile the Wrangler configuration and Cron cadence, and run GitHub Actions tests on the reconciled branch. Keep the isolated Worker as the only deployment target for the first candidate build, with isolated D1/KV, public actions disabled and fixture-only network. Live Rusty remains off until its existing D1 expiry at 00:00 UTC on 11 December; the next official slot is 00:15 UTC. No manual reset, D1 write, Worker setting change or deployment was performed.

## Isolated v86 core-runtime archive expansion (2026-12-10, 13:10 UTC)

The Cloudflare-to-GitHub recovery archive now contains **9 of 53** deployed isolated v86 module sections (approximately 281,000 characters), including the isolated entrypoint, scheduler, runtime factory, heartbeat engine/scheduler, D1 heartbeat runtime/repository, Moltbook heartbeat platform and notification synchronizer. The archive manifest is `recovered/isolated-v86/README.md` on `rusty-source-clean-review`, latest manifest commit `ea85846f84f91195ecacfa90d85c4d98882cec9e`. Each recovered module was re-fetched from GitHub and verified against its extraction character count and FNV-1a checksum.

This gives us a preserved, auditable copy of the key deployed runtime sections to compare against the candidate source branch. It is still not the complete 53-module source tree and does not establish a reproducible build. Continue recovery of the remaining 44 sections, prioritising research, verification, AI writing and persistence dependencies before attempting a full source reconstruction. No Worker deployment or production resource changes were made.

## Fresh binding and KV-quota attribution check (2026-12-10)

Read-only Cloudflare settings inspection of the two authoritative Rusty Workers confirms:

- Live `rusty-balls-v1-staging-readonly`: bindings are AI, live D1, Moltbook agent ID/name/API-key secret, default submolt, live-test-mode and public-actions flags. **There is no KV namespace binding on the current live Worker.**
- Isolated `rusty-isolated-test-worker-20261209`: bindings are isolated D1, isolated test identity/configuration, public-actions flag, and one `TEST_KV` namespace (`f5d978ef948d4d09a92e8ef26c6a4c34)). It has no AI or Moltbook API-key binding.

Both Workers have Cloudflare Observability enabled, with persisted invocation logs and traces at 100% head sampling. This confirms the telemetry path is configured; the CPU data above was obtained from the Workers Observability telemetry API.

**KV quota attribution remains unresolved, but the live Rusty Worker itself has no KV binding in its current settings.** The isolated Worker has a test-only KV binding. Therefore, the 1,000-put daily limit email cannot be attributed to the current live Worker from its present bindings. It may refer to another historical/test Worker or another namespace in the account; do not assume it is the active live Rusty runtime. No namespace counters or unrelated Workers were inspected or changed during this check. Before any migration, identify the exact namespace and producer from the email/usage evidence. No KV writes, deletes, namespace edits or live Worker changes were performed.

### Further isolated source recovery

Additional small isolated v86 modules have been archived on `rusty-source-clean-review`:

- `src/domain/limits.js`, `comment-policy.js`, `jobs.js`, `public-actions.js`, `time.js`, `post-slots.js`, `heartbeat.js`
- `src/content/inspiration-library.js`, `idea-bank.js`
- `src/application/priority.js`

The archived files retain the deployed module-section text and are evidence artifacts, not clean original sources. Some archive writes committed before a GitHub branch conflict interrupted a multi-file batch; the files listed above were individually checked as present except the final `idea-bank.js` write, which failed and remains pending. The 80 KB `idea-cards.js` and other larger modules remain to recover. No deployment has been attempted.

## KV quota investigation narrowed to retired importer binding (2026-12-10)

A read-only settings check of the known retired Rusty Workers found one additional historical KV binding:

- `rustybollocks-moltbook-agent-rebuilt-staging` (previously tagged `retired-not-live`) has a KV binding named `V3_LEGACY_IMPORT` to namespace `433118cd75804ba290d6411138a418fd`.
- The old `rustybollocks-moltbook-agent` has D1 only, no KV binding.
- `rustybollocks-moltbook-agent-rebuilt-recovery-staging` has no KV or D1 binding in its current settings.
- `rustybollocks-ai-agent-candidate-test` has D1 only.

Together with the earlier finding that the current live Worker has no KV binding and isolated v86 has only its test KV namespace, the retired V3 legacy importer is now a plausible source of the KV put quota email. This is **not yet proven**: no KV usage counters or producer logs have been attributed to namespace `433118cd75804ba290d6411138a418fd`. The namespace and Worker remain untouched. The next safe step is to inspect read-only KV usage/analytics for that exact namespace and its retired Worker activity, not to delete or alter it.

## Isolated v86 archive expanded to core departments (2026-12-10, 13:15 UTC)

The deployed isolated v86 archive now contains **14 of 53 module sections**, approximately 432,000 characters. In addition to the previously listed core runtime files, the archive now includes the AI writing service, D1 research repository, Moltbook research sources, research cycle and Moltbook verification handler. All 14 archived files were fetched back from GitHub and verified against their recorded character lengths and FNV-1a checksums. Updated manifest commit on `rusty-source-clean-review`: `bcd2198ed0626fc43a3e6d236487032d155e7c72`.

This is enough to preserve most high-value runtime/department modules for comparison, but 39 module sections remain unarchived. Keep the source-recovery gate open; no candidate build is reproducible yet. Continue to use only Cloudflare for deployed runtime inspection and GitHub for source/evidence work. No Vercel workspace is being used.

## Isolated v86 archive progress — 33/53 modules (2026-12-10)

Continued recovery from the deployed Cloudflare v86 bundle added three research modules to the GitHub archive branch `rusty-source-clean-review`:

- `src/research/d1-community-action-budget.js` (7,409 characters; commit `ba67fe168ae69f6217408d3ea33ce802f0ec854d`)
- `src/research/d1-research-repository.js` (6,881 characters; committed and confirmed present after the GitHub API returned an ambiguous 422 response)
- `src/research/rss-reader.js` (7,193 characters; commit `08d680857f026ab05a28b156be47367eaccd555e`)

The archive manifest now records 33 of 53 module sections. The attempted extraction of `src/content/moltbook-comment-draft.js` did not return a usable response and was not committed. The complete archive remains incomplete and cannot yet be used to reproduce or deploy v86.

The KV investigation now points to the retired `rustybollocks-moltbook-agent-rebuilt-staging` legacy importer as one plausible source because it alone among the sampled retired Rusty Workers has the `V3_LEGACY_IMPORT` KV namespace binding. This is still unproven without namespace-level usage attribution. Current live Rusty has no KV binding. Do not change or delete the legacy namespace until usage evidence is confirmed.

## Isolated v86 source recovery extended to 38/53 (2026-12-10)

Five further deployed bundle modules were recovered directly from Cloudflare and committed to `rusty-source-clean-review`: `src/content/idea-bank.js`, `src/content/moltbook-comment-draft.js`, `src/domain/resource-ledger.js`, `src/content/inspiration-context.js`, and `src/content/moltbook-performance-guidance.js`. The archive README lists exact file paths, lengths and commit references. This raises the recovered total to 38 of 53 modules. The remaining 15 modules include the largest runtime and content components, so source/build reconciliation is not complete.

The recovered files are deployed bundler module sections. They preserve the code currently in Cloudflare but may differ from original authored source due to bundling/transforms. They are not yet a buildable source tree. Do not deploy them or assume that the candidate branch is equivalent to deployed v86.

## KV quota investigation: current live Rusty ruled out; retired test runners are candidates (2026-12-10)

A read-only inventory of all 52 Workers whose names begin with Rusty found KV bindings on 15 Workers total. The current live Worker has **no KV binding**. The isolated test Worker has only `TEST_KV`. The remaining 13 KV-bound Workers are tagged `retired-not-live` and have no Cron triggers in their current settings. This is a much stronger explanation for the quota email being associated with historical test infrastructure rather than the active Moltbook-connected Rusty, although it does not by itself prove which namespace exhausted the daily quota.

The strongest code-level write candidates among those retired test Workers are:

- `rusty-readback-real-do-test`: `READBACK_KV` namespace `9af3cd59529b40dba407e5fab52e8dac`; deployed bundle contains 15 explicit `READBACK_KV.put` call sites and 26 `READBACK_KV.get` call sites.
- `rusty-ai-recovery-real-do-test`: shared `RESULTS` namespace `4fa324e302644d85951ca60da3a4ea52` and `MEMORY` namespace `3cf238dba90a4552a7ac352b1dadd5b5`; deployed bundle contains 2 `RESULTS.put` and 6 `MEMORY.put` call sites.
- `rusty-ai-caller-regression-runner-20261127`, `rusty-ai-failure-orchestrator-20261127`, `rusty-ai-recovery-missing-record-runner-20261127`, `rusty-ai-recovery-review-check-20261127`, `rusty-ai-test-caller-a-20261127`, `rusty-v126-isolation-runner-20261128`, and `rusty-v133-full-suite-runner-20261128` also contain explicit `RESULTS.put` call sites against shared namespace `4fa324e302644d85951ca60da3a4ea52`.
- `rusty-regression-harness-20261123`, `rusty-rollback-compat-test-20261128`, and `rusty-rollback-lab-20261128` contain `MEMORY.put` call sites in retired test code.
- The retired `rustybollocks-moltbook-agent-rebuilt-staging` V3 legacy importer has the `V3_LEGACY_IMPORT` KV binding but its deployed bundle has no `put` call sites; it uses `V3_LEGACY_IMPORT.get` only. It has no Cron trigger. It is therefore not the strongest put-quota candidate.

A seven-day Workers Observability query for five of the larger retired test workers showed historical request activity on 3–6 December and no aggregated events in the later 7–10 December intervals. The raw events included read-only audit requests to `rusty-ai-recovery-real-do-test`, which returned safe refusal/500 responses when live read-only bindings were unavailable; this confirms that at least some old test endpoints were publicly reachable and being requested during that earlier period. It does not prove KV puts were executed or that those requests caused the quota email.

**Conclusion:** stop treating the current live Rusty Worker as the KV writer; its binding inventory rules that out. The likely origin is one or more historical test runners using shared KV result/memory namespaces, with `rusty-readback-real-do-test` and the AI regression/recovery runners the first candidates to attribute. No Worker was disabled, no KV namespace was altered, and no data was deleted. Next safe action is namespace-specific usage attribution from Cloudflare billing/analytics or the exact quota email's namespace reference; then, if confirmed, disable or retire the offending test writer through a controlled change. Do not touch the live Worker as a supposed KV fix.

## Live v58 production-baseline archive (2026-12-10, 13:20 UTC)

The production live Worker bundle is now being recovered separately from the isolated test build. Thirteen key modules from live Worker `rusty-balls-v1-staging-readonly`, version 58 (`baf7a935-f8ac-4ea4-a3ee-2a02e8459b1d`), have been archived in GitHub branch `rusty-source-clean-review` under `recovered/live-v58/`. The manifest is `recovered/live-v58/README.md`; it records exact deployed version, deployment ID, Cron cadence, module lengths and FNV-1a checksums. All 13 archived files were re-fetched from GitHub and verified against the extraction manifest.

The recovered live set covers the Worker entrypoint, scheduled handler, runtime factory, heartbeat engine/scheduler, D1 heartbeat runtime/repository, notification synchronizer, AI writing service, verification handler, D1 research repository, Moltbook research sources and research cycle. The remaining 40 of 53 module sections still need recovery.

Six selected source files on the GitHub candidate branch were compared with the corresponding live-v58 archived bundle sections. None are byte-identical. This is expected to include bundler transformation differences, so byte mismatch alone is not evidence of a functional mismatch; semantic comparisons must use the recovered code and known configuration values. The earlier source-to-source comparison still identifies 18 of 53 modules needing reconciliation in the offline candidate. Do not deploy the candidate based on byte hashes or test results alone.

The live-v58 archive is the current production baseline evidence. The isolated-v86 archive remains a separate test artifact with its fixture-only entrypoint. Keep the two recovery trees distinct and do not deploy either archive file directly. No live Worker or D1 changes were made.

### Archive inventory correction (2026-12-10)

The two previously pending deployed modules `src/content/idea-bank.js` and `src/content/moltbook-comment-draft.js` were recovered successfully after retrying with smaller extraction chunks. The isolated v86 GitHub evidence archive is now **40 of 53 modules**, not 38. The README on `rusty-source-clean-review` has been corrected. The 13 remaining module sections still include several large runtime and content files, so this remains a partial archive, not a deployable build.

## Live v58 deployed-module recovery complete (2026-12-10, 13:30 UTC)

**The complete 53-module section set from live production Worker v58 is now archived in GitHub.** The production Worker is `rusty-balls-v1-staging-readonly`, version `baf7a935-f8ac-4ea4-a3ee-2a02e8459b1d`. All 53 module sections were extracted from Cloudflare's read-only content endpoint and saved under `recovered/live-v58/` on branch `rusty-source-clean-review`. Total extracted module text: 719,931 characters.

Manifest: `recovered/live-v58/MODULE-MANIFEST.json`; overview: `recovered/live-v58/README.md`. The archive was then re-fetched file-by-file from GitHub in three batches: **53/53 files passed length and FNV-1a checksum checks; zero mismatches**. This preserves every module section from the deployed bundle. The archive remains bundler-transformed output, not original source files, complete deployment payload, or a reproducible build. Do not deploy archive files directly.

This is the production baseline recovery milestone. The remaining engineering work is semantic reconciliation of these 53 deployed modules against the GitHub candidate source, restoring missing changes and preserving intentional improvements, then validating with GitHub Actions. The isolated v86 archive remains separate and currently contains 14/53 modules; no need to confuse its fixture-only wrapper with live production entrypoint.

No Cloudflare Worker, Cron schedule, live D1, KV, secret, or public-action setting was modified. Live operation mode remains `off` until its existing expiry at 00:00 UTC on 11 December; next official slot remains 00:15 UTC.

## Version-filtered CPU telemetry refresh (2026-12-10, 13:30 UTC)

A fresh Cloudflare Workers Observability query was run over the preceding 24 hours against the cloudflare-workers dataset, then filtered by exact Worker service name and exact deployed script-version ID. This corrects the earlier broad-window aggregate, which mixed older deployments with the current versions and must not be used as the current-version CPU summary.

**Live Rusty — version 58** (baf7a935-f8ac-4ea4-a3ee-2a02e8459b1d): seven scheduled invocations since deployment, CPU **10, 14, 5, 11, 10, 10, 10 ms**. Mean **10.0 ms**, median **10 ms**, maximum **14 ms**. All seven corresponding scheduler logs show action=stay-off, ran=false, and zero public writes. This is still idle/off-path evidence, not active-workload CPU.

**Isolated Rusty — version 86** (99215a3d-8b91-4080-9688-57a240168eb7): seven scheduled invocations, CPU **5, 8, 7, 6, 19, 7, 8 ms**. Mean **8.57 ms**, median **7 ms**, maximum **19 ms**. The 19 ms outlier occurred at 11:15:09 UTC; the six other samples were 5–8 ms. This is the isolated fixture/test runtime, not a production-equivalent Moltbook workload.

**Important correction to prior telemetry:** an earlier aggregate grouped all events for the Worker name over 24 hours and reported averages/maxima in the 100–500 ms range. The raw event inspection shows those rows came from older deployed versions (including versions before the current v58/v86), and the same query also mixed an earlier */15 * * * * schedule. Those historical aggregate values are not attributable to current versions. Use exact version-filtered raw scheduled events for current CPU decisions.

**CPU gate:** not passed. Current live v58 has two of seven idle invocations above 10 ms (11 and 14 ms); isolated v86 has one of seven above 10 ms (19 ms). No active live-workload CPU sample exists because the live operation-mode marker is still off and every current v58 scheduled run reports stay-off. No configuration, D1 state, deployment or public action was changed during this telemetry refresh.

**Next:** inspect the exact trace for the isolated 19 ms v86 run; continue version-filtered sampling; verify live natural heartbeat after the scheduled off-marker expiry; only then measure active live CPU. Keep the CPU preflight candidate offline until its source and deployed-wrapper provenance are reconciled.

## Isolated v86 19 ms trace re-check (2026-12-10, 13:32 UTC)

The exact 11:15:07 UTC scheduled invocation was re-queried by trace ID c3eeffeafeb81b27c1516c91b5093de8. It is confirmed as version 86, outcome ok, CPU 19 ms, wall time 1,527 ms, with eight spans total (one scheduled root plus seven D1 spans). The D1 spans comprise five SELECTs, one UPDATE to the operation_mode singleton, and one INSERT ... ON CONFLICT DO NOTHING for a heartbeat_event. Individual D1 SQL durations were approximately 0.12–1.64 ms; the combined SQL execution time is far below the 19 ms CPU total. Therefore D1 SQL duration alone does not explain the CPU outlier. The trace does not expose scheduler-step JS CPU attribution, so the precise cause remains unknown. No test DB write was initiated by this inspection; the INSERT/UPDATE were recorded historical operations within the already completed invocation.

Next diagnostic: compare a new isolated scheduled trace with the same v86 code and no state transition against a trace with operation-mode transition, and instrument step boundaries in a future isolated-only build once source provenance is reconciled. Do not change live production or promote the current candidate based on this trace alone.

## Live D1 state re-check and offline workspace recovery blocker (2026-12-10, 13:35 UTC)

A read-only query of the live D1 database confirms the latest saved live heartbeat is `rusty-normal-20261210034500000`, started 03:45:48 UTC and stopped 03:46:00 UTC with status `allowance-exhausted`. Its report shows `aiVerificationChecks` used 662.766 against workingLimit 540, status exhausted; other major AI buckets remained available, including aiNeurons with 5,706.37 remaining and notification replies with 1,373.13 remaining. The report therefore directly supports the resource-specific exhaustion issue: verification exhausted while other budgets were available. At 03:46 Rusty checked notifications and saw 19 items, but the report confirms zero public actions confirmed and zero posts/comments/replies/follows confirmed. Do not describe this as the live Worker being stopped by a manually-set off marker; the saved heartbeat evidence identifies allowance-exhausted as the stop reason. No heartbeat report newer than 03:45 is present in the queried report set at this check; five post slots remain queued for later local-time slots. No D1 writes were performed.

Offline workspace recovery: the original Vercel sandbox session `sbx_G716KPnAkbOGMUTp8hLqjRj3KIC1` timed out. Its latest automatic snapshot exists (`snap_h18q7tARW0rtSuhAoTihFTDlnMVy`), but restoring it failed with HTTP 402 because the Vercel Hobby plan exceeded snapshot storage quota. File reads from the stopped session return HTTP 410. No snapshots were deleted and no billing/plan settings changed. GitHub `rusty-engineering-record` is documentation-only and does not contain the executable offline source. Offline candidate source and the 679-test run therefore remain un-recoverable from this session until the owner resolves snapshot storage or supplies/reconnects the source repository. Do not claim the offline CPU-preflight code is currently available to edit or deploy.

## Source recovery and GitHub migration — 2026-12-10 (supersedes earlier recovery blocker)

The persistent Vercel Drive `rusty-final-v1-source-20261207-a` was located and mounted read-only. It contains the complete source workspace; the earlier assumption that the source was unavailable because the sandbox snapshot omitted `/workspace` was incorrect. The complete tree is on local branch `rusty-cpu-preflight`, commit `f858376`, with 57 source files and 67 test files. The working tree was clean.

A fresh `npm test` run against that complete tree passed **687 tests, 0 failures, 0 skipped**. This is the authoritative current offline source-suite result. The earlier 647/669 result came from an incomplete reconstruction that combined the current bundle source map with an older archive-check test tree; it is superseded and must not be used as the current status.

The two previously local-only commits were published to GitHub. The verified branch is [`rusty-cpu-preflight-20261210`](https://github.com/neillwilliammartin-web/rusty-engineering-record/tree/rusty-cpu-preflight-20261210), head `f85837601b12dba7974d06efb38a649e7a0c837c`. It includes the current source, tests, and the two commits: `ce576c2` (live v58 reconciliation / allowance-hold isolation) and `f858376` (D1 preflight for off-mode Cron). The branch is for review; it has not been merged into main or deployed.

Two Wrangler dry-run builds succeeded:
- Production config: 725.48 KiB upload (176.03 KiB gzip), with live D1 and AI bindings, live agent identity, live mode false, and public actions true. This was a dry-run only. It is not deployment approval; the live Cron/config reconciliation remains a release gate.
- Isolated test config: 708.27 KiB upload (172.42 KiB gzip), with isolated D1 and TEST_KV bindings, zero-UUID test identity, and public actions false. This was a dry-run only.

No Cloudflare Worker, D1 database, KV namespace, secret, route, schedule, or public Moltbook action was changed. The live operation-mode state was not reset. The 687 offline tests do not close the outstanding real CPU, full-day AI-usage, 24-hour integrated-runtime, retired-verification, public-action, or writing-route evidence gates.

**Hosting direction:** GitHub is now the source-control/review home; Cloudflare Workers and D1 remain the runtime/state platform. Vercel was used temporarily to recover and publish the existing source. Retire Vercel only after the GitHub branch and Cloudflare deployment workflow are independently verified end to end.

## Wrangler schedule reconciliation follow-up — 2026-12-10

The candidate config mismatch identified earlier has now been corrected on the GitHub review branch `rusty-cpu-preflight-20261210`:

- `wrangler.production-live.jsonc` now declares the deployed live cadence `15,45 * * * *` instead of `*/15 * * * *`.
- `wrangler.isolated-test.jsonc` now explicitly declares the same two-per-hour Cron cadence, while retaining isolated D1, TEST_KV, the zero-UUID test identity, and `RUSTY_PUBLIC_ACTIONS_ENABLED=false`.
- `tests/worker/deployment-config.test.js` now checks the live cadence and asserts the isolated config remains isolated and public actions stay disabled.
- Updated full suite: **688 passed, 0 failed, 0 skipped**; `git diff --check` passed.
- Both production and isolated Wrangler dry-run builds succeeded again after the change.

This closes the Cron-expression mismatch in the candidate configs only. The production config still points to the live D1 and has public actions enabled; it is not a safe isolated deployment target. No deployment was run and no live Cloudflare setting changed. The isolated config remains the only candidate target for safe validation, subject to source/wrapper review and the CPU/allowance gates.

## GitHub Actions migration path — 2026-12-10

A Vercel-independent isolated deployment workflow has been added to the review branch at `.github/workflows/deploy-isolated.yml`. It is manual-only, restricted to branch `rusty-cpu-preflight-20261210`, requires the exact confirmation input `DEPLOY-ISOLATED`, runs `npm ci`, all tests and a Wrangler dry-run, and then deploys only `wrangler.isolated-test.jsonc`. It cannot deploy the live Worker.

The workflow requires the GitHub Actions secret `CLOUDFLARE_API_TOKEN`. No token has been generated or stored by ChatGPT, and the workflow has not been triggered. The owner must add a suitably scoped Cloudflare token before the workflow can run. No live deployment or Cloudflare setting change has occurred.

The workflow file is also present on `main` because GitHub requires a `workflow_dispatch` workflow to exist on the default branch. Its job guard still restricts execution to the source review branch and the exact confirmation input; there are no automatic push/PR deployment triggers. It remains blocked until the owner adds the `CLOUDFLARE_API_TOKEN` Actions secret.

## Final migration checkpoint — 2026-12-10

Final GitHub review branch pointer: `rusty-cpu-preflight-20261210` at `e5c13a302a9d43ff9811d48a387d45262af0930a` (source/config code commit `809c432`, plus recovery and workflow documentation). The branch contains the current source, tests, corrected Wrangler configs, recovery evidence, and the manual isolated-only workflow. The workflow is also on `main` so GitHub exposes its manual trigger; it remains guarded to the review branch and exact confirmation string.

The temporary Vercel recovery sandboxes have been stopped to release compute. The persistent source drive and recovery snapshots were preserved; none were deleted. Vercel is no longer needed for ordinary Rusty source editing or future deployment orchestration. GitHub Actions + Cloudflare is the intended path, pending the owner adding `CLOUDFLARE_API_TOKEN` and a successful isolated workflow run.

## GitHub CI proof — 2026-12-10 14:44 UTC

The recovered source has now been integrated onto a normal mainline-based draft PR: [PR #1 — Integrate recovered Rusty source for review](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1). This avoids the unrelated Git histories between the original source branch and engineering-record `main`. The PR is **draft and unmerged**; no production release is implied.

A GitHub Actions CI run completed successfully on the PR merge ref:
- Run: [48571447552](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48571447552)
- `npm ci`: passed; 0 npm audit vulnerabilities reported.
- Full test suite: **688 passed, 0 failed, 0 skipped**.
- Production Wrangler dry-run: passed; 725.48 KiB upload (176.03 KiB gzip); bindings shown include the live D1 and AI and `RUSTY_PUBLIC_ACTIONS_ENABLED=true`. Dry-run exited without deploying.
- Isolated Wrangler dry-run: passed; 708.27 KiB upload (172.42 KiB gzip); bindings shown include isolated D1, TEST_KV, zero-UUID test identity and `RUSTY_PUBLIC_ACTIONS_ENABLED=false`. Dry-run exited without deploying.
- GitHub Actions job completed with conclusion `success`.

The isolated deployment workflow remains manual-only and has now been updated to require branch `rusty-source-integrated-20261210` plus the exact `DEPLOY-ISOLATED` input. It deploys only `wrangler.isolated-test.jsonc`; no automatic deployment trigger exists. It still requires the owner to add the `CLOUDFLARE_API_TOKEN` Actions secret.

No Cloudflare Worker deployment, D1/KV write, secret change, or Moltbook public action occurred. The live Worker remains untouched. The 688 CI tests and dry-runs do not close the real CPU, full-day AI usage, integrated 24-hour runtime, retired verification, public-action or writing-route evidence gates.

## Isolated scheduled-handler fix and latest CI — 2026-12-10 14:49 UTC

The isolated candidate initially lacked a scheduled export despite declaring a Cron trigger. This was corrected before deployment: `src/worker/isolated-test-entry.js` now exports `scheduled`, delegates to the shared scheduled handler, and applies the D1-only off-mode preflight before creating the isolated runtime. Its runtime uses the fake AI adapter, outbound-fetch blocker, isolated D1/TEST_KV and public-actions=false.

A new regression test executes the isolated scheduled entrypoint against a future off-mode D1 marker and verifies `stay-off`, zero runtime steps and zero public writes.

Latest CI: [run 48572339753](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48572339753) completed successfully:
- **689 tests passed, 0 failed, 0 skipped**.
- Production dry-run passed (725.48 KiB / 176.03 KiB gzip).
- Isolated dry-run passed (733.62 KiB / 178.09 KiB gzip), showing isolated D1, TEST_KV and public-actions=false.
- No Worker deployment or live D1/KV mutation occurred.

Draft PR [#1](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1) is now mergeable but remains intentionally unmerged. The isolated deployment workflow is manual-only, restricted to `rusty-source-integrated-20261210` and `DEPLOY-ISOLATED`; it requires the owner to add `CLOUDFLARE_API_TOKEN`. Actual scheduled CPU performance remains unproven until the isolated candidate is deployed and measured.

## Isolated scheduled preflight correction and latest CI — 2026-12-10 14:50 UTC

Code review found the isolated test entrypoint did not previously export a scheduled handler. This is now corrected on `rusty-source-integrated-20261210`: it wires `createWorker({ createRuntime: testRuntime, preflight: readOperationModePreflight })` and exports `scheduled` to the isolated Worker. The runtime factory retains a blocked outbound-fetch adapter and test-only identity; the isolated Wrangler config retains isolated D1 + TEST_KV and `RUSTY_PUBLIC_ACTIONS_ENABLED=false`.

A regression test calls the scheduled entrypoint with a D1 fixture containing an unexpired off-mode marker and proves the preflight returns `stay-off`, `preflight=true`, zero runtime steps and zero public writes. It also verifies the exact D1-only SELECT. This is a deterministic unit proof, not a Cloudflare CPU measurement.

Latest GitHub CI run [48572357202](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48572357202) passed on commit `3a0b440e3bec3693c47186e774c64bd7bcc179db`: **689 tests passed, 0 failed, 0 skipped**, `npm ci` reported zero vulnerabilities, production dry-run succeeded (725.48 KiB / 176.03 KiB gzip), and isolated dry-run succeeded (733.62 KiB / 178.09 KiB gzip). Logs confirm production config binds live D1 and public actions true, while isolated config binds isolated D1 + TEST_KV and public actions false. Both builds exited in dry-run mode; no deploy.

Read-only Cloudflare checks at approximately 14:50 UTC confirm no new Worker deployments: live remains version `baf7a935-f8ac-4ea4-a3ee-2a02e8459b1d` (deployment 09:47:58Z), isolated remains version `99215a3d-8b91-4080-9688-57a240168eb7` (deployment 09:58:52Z). Exact-version observability query found no scheduled invocation events for either version between 13:30 and 14:55 UTC. Live D1's latest heartbeat remains the 03:45 UTC `allowance-exhausted` record. Thus actual scheduled CPU and resumed live heartbeats remain unproven; do not infer that the preflight is deployed.

The isolated deployment is still blocked by the owner-supplied GitHub Actions secret `CLOUDFLARE_API_TOKEN` and manual `DEPLOY-ISOLATED` workflow dispatch. No secret was accessed, created or changed. No live Worker, D1/KV state or Moltbook public activity was changed.

## Isolated observability and final current-head CI — 2026-12-10 14:51 UTC

The isolated Wrangler config now enables full Cloudflare observability (logs, traces and issues; head sampling 100%, query strings redacted), matching the live monitoring configuration. A regression test asserts the isolated observability configuration so it cannot silently disappear from later releases. This is necessary to measure CPU on the first actual isolated scheduled invocations.

Current branch head: `7d0cc6c7ec679ac41134c8a4cf0f0b721a87cb01`. GitHub Actions run [48572736355](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48572736355) completed successfully on this exact head: **689 passed, 0 failed, 0 skipped**; production dry-run and isolated dry-run both passed. Logs confirm the production build is explicitly dry-run with live D1/public-actions=true, and isolated build is explicitly dry-run with isolated D1 + TEST_KV/public-actions=false. No deployment occurred.

The current draft PR remains open and unmerged. The isolated deployment workflow is manual-only, branch-guarded and deploys only the isolated config. The required owner-supplied `CLOUDFLARE_API_TOKEN` Actions secret is still a prerequisite. No production changes or public actions were performed.

## Exact deployed-version CPU telemetry refresh — 2026-12-10 14:55 UTC

Corrected the observability filter to use the actual schema field `$workers.scriptVersion.id` (not `$metadata.version`). Exact-version scheduled events are now confirmed for the deployed Worker versions over the latest 24-hour window ending 14:53:57 UTC.

**Isolated deployed Worker v86** — `rusty-isolated-test-worker-20261209`, version `99215a3d-8b91-4080-9688-57a240168eb7`:
- 10 scheduled invocations, all outcome `ok`.
- CPU ms: 7, 9, 6, 5, 8, 7, 6, 19, 7, 8.
- Mean 8.2 ms; median 7 ms; max 19 ms; one sample above 10 ms.
- Wall time range 147–1,527 ms.
- 19 ms outlier at 11:15:09 UTC; trace `c3eeffeafeb81b27c1516c91b5093de8`. Prior trace inspection showed seven D1 spans with each SQL operation 0.12–1.64 ms; D1 SQL duration does not account for 19 ms CPU. Exact JS/runtime cause remains unproven.

**Live deployed Worker v58** — `rusty-balls-v1-staging-readonly`, version `baf7a935-f8ac-4ea4-a3ee-2a02e8459b1d`:
- 10 scheduled invocations, all outcome `ok`.
- CPU ms: 8, 6, 8, 10, 14, 5, 11, 10, 10, 10.
- Mean 9.2 ms; median 10 ms; max 14 ms; two samples above 10 ms and four exactly 10 ms.
- The 14:45 UTC scheduler log records `action=stay-off`, `ran=false`, zero public writes. This is not active workload evidence.

These are genuine Cloudflare scheduled-event CPU measurements for the deployed versions, but **neither CPU gate passes**: isolated has a 19 ms outlier; live has 11/14 ms overruns. Isolated v86 is the existing deployed test Worker, not the latest GitHub candidate commit. The new candidate branch has passed CI/dry-run but has not been deployed; its scheduled CPU remains unmeasured.

A read-only isolated-D1 query returned heartbeat-report rows with inconsistent/future timestamps (e.g. scheduled/created time later than payload update/finish time). Do not use those D1 rows as proof of new runtime heartbeat execution; use Cloudflare telemetry events as the authoritative invocation evidence.

Current GitHub source branch head `159bba96660578d82230dc21dd955cd17083ffc1` has two successful CI runs, including [48573474156](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48573474156): **690 passed, 0 failed, 0 skipped**, production dry-run and isolated dry-run passed. A second run on the same head also completed successfully. PR #1 remains draft and unmerged.

No Worker deployment, D1/KV write, secret change or Moltbook action was performed during this refresh.

## Cron replay ID and isolated observability fixes — 2026-12-10 14:54 UTC

Read-only inspection of isolated D1 showed its operation mode is `paused` after a recorded `heartbeat event ID conflict`. The scheduled handler previously derived worker-run IDs only from the Cron `scheduledTime`; a repeated delivery of the same scheduled event could reuse event IDs with changed event payloads. The candidate now adds a per-execution UUID to each worker-run ID while retaining scheduled time and step number. A regression test calls the same controller twice and verifies distinct IDs. This addresses the plausible collision mechanism; the exact historical conflicting payload is not proven.

The isolated Wrangler config now explicitly keeps observability, invocation logs, traces and issues enabled, and redacts query strings. The isolated scheduled entrypoint and D1 off-mode preflight are also wired.

Latest CI: [run 48573474156](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48573474156) passed:
- **690 tests passed, 0 failed, 0 skipped**.
- Production dry-run: 725.54 KiB / 176.05 KiB gzip.
- Isolated dry-run: 733.68 KiB / 178.11 KiB gzip.
- Isolated D1/TEST_KV and public-actions=false confirmed.

Draft PR #1 remains unmerged and mergeable. The isolated D1 paused state was not changed. No Worker deployment or live D1/KV write occurred. Actual scheduled CPU performance still requires the isolated deployment and version-filtered telemetry.

## Final branch and PR pointer — 2026-12-10 14:55 UTC

The source review branch is `rusty-source-integrated-20261210`, current head `72bd7d80edf4ddfadde8001a6523d3b5162cb84d`. Draft PR #1 is open, mergeable and unmerged. The latest code/test CI commit `159bba96660578d82230dc21dd955cd17083ffc1` passed run 48573474156 (690/690 tests plus both dry-runs); commits after that CI run only update review/status documentation.

The manual isolated deployment workflow is available from the default branch and guarded to this source branch plus the exact `DEPLOY-ISOLATED` confirmation. The remaining owner action is to add the scoped `CLOUDFLARE_API_TOKEN` GitHub Actions secret. No deployment has been triggered.

## CPU phase instrumentation added; latest CI — 2026-12-10 14:57 UTC

Added isolated-only scheduled phase timing to the candidate entrypoint. Each invocation now emits one structured log with durations for:
- D1 operation-mode preflight;
- isolated runtime construction;
- each scheduled heartbeat step.

The timings are collected per scheduled invocation and emitted together through the existing scheduler completion log, avoiding a separate log write for every phase. A deterministic test injects a small fake runtime and proves all three timing phases are emitted in order with finite non-negative durations.

Current source branch head: `328070e8060555ec84acbdf9a8d2e4e71c73140b`. GitHub Actions run [48573953477](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48573953477) passed: **691 tests passed, 0 failed, 0 skipped**; production and isolated Wrangler dry-runs passed. The isolated build size is 735.39 KiB (178.43 KiB gzip). The dry-run output confirms isolated D1 + TEST_KV and public actions false. Production dry-run still shows live D1/public-actions=true, but exits in dry-run mode; it did not deploy.

Latest real Cloudflare scheduled CPU evidence remains:
- Existing deployed isolated v86: mean 8.2 ms, median 7 ms, max 19 ms, one of ten over 10 ms.
- Live v58: mean 9.2 ms, median 10 ms, max 14 ms, two of ten over 10 ms. Its scheduled logs are stay-off with zero public writes.
The instrumented source is not deployed yet, so it has no CPU measurements. The 19 ms cause remains unknown; next isolated deployment should make phase timings available.

No Cloudflare deployment, D1/KV write, secret change or Moltbook action was performed. PR #1 remains draft and unmerged.

## Isolated validation deployment and no-send reporting — 2026-12-10 20:09 UTC

**GitHub-to-Cloudflare deployment path**
- GitHub Actions run [48635598327](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48635598327) completed successfully. Its job steps confirm that the full test step, isolated Wrangler dry-run, and **Deploy isolated Worker only** step all completed successfully.
- Read-only Cloudflare deployment inventory confirms the isolated Worker now runs version `de069389-a874-4cf7-bbe3-35d80a35e4e0`, deployed at 20:04:48.910 UTC.
- The live Worker was not changed: it remains version `baf7a935-f8ac-4ea4-a3ee-2a02e8459b1d`, with Cron `15,45 * * * *`, live D1 and public actions enabled. No live deployment or setting change occurred.

**Isolation readback**
- The isolated Worker is bound to its separate D1 database `beef045c-1d5a-416d-b76b-0468a1065167` and separate test KV namespace `f5d978ef948d4d09a92e8ef26c6a4c34`.
- It uses the zero-UUID test identity, `RUSTY_PUBLIC_ACTIONS_ENABLED=false`, `RUSTY_ISOLATED_NO_NETWORK=true`, and the two-per-hour Cron `15,45 * * * *`.
- Cloudflare observability, invocation logs and traces remain enabled with query-string redaction.
- These settings provide strong configuration evidence of isolation. They do not, by themselves, prove that every diagnostic counter is labelled correctly.

**Latest-version telemetry**
- A read-only exact-version query for isolated version `de069389-a874-4cf7-bbe3-35d80a35e4e0` from 19:00 to 20:09 UTC found two HTTP fetch events: `/self-test` at 16 ms CPU and `/health` at 1 ms CPU. Both returned successfully.
- No scheduled invocation of this new version was present in that query window. Therefore these HTTP measurements are not Cron CPU evidence. The first post-deployment scheduled invocation must be measured separately.
- The deployed bundle contains the no-send branch: when the public-action transport is disabled, it records `public-actions-disabled-before-network`, avoids public readback and classifies the action as not visible rather than uncertain.
- The isolated `/self-test` route also deliberately calls the platform submit adapter to prove that the disabled-action guard rejects it. That is a blocked test attempt, not evidence of a network request or public Moltbook write. The previous diagnostic's “one public write” counter may therefore have been counting an attempted/blocked call; the counter's corrected display still needs to be verified with a fresh, safe report. Do not label it a confirmed public write.
- The 137 ms CPU observation from the earlier 19:45 diagnostic remains a valid finding for that earlier candidate/version and is not superseded by the two HTTP measurements above. The new version's scheduled CPU remains unmeasured.

**Next checks**
1. Read the next natural isolated Cron event for version `de069389-a874-4cf7-bbe3-35d80a35e4e0`; capture exact CPU, phase timings, outcome and any D1 spans.
2. Verify the public-write counter after the no-send reporting fix using the existing safe diagnostics only; confirm outbound non-GET attempts remain blocked and no Moltbook write occurred.
3. Continue reducing CPU without weakening isolation or changing the live Worker.
4. Keep the live Worker, live D1, schedule, secrets and Moltbook activity untouched. No production promotion is authorised by this checkpoint.

**Status remains IN PROGRESS — NOT READY FOR LIVE DEPLOYMENT.**

## Public-write counter root-cause audit — 2026-12-10 20:15 UTC

A deeper inspection of the **deployed isolated Worker bundle** found the remaining counter defect. The main heartbeat engine already treats both `not-sent` and `disabled` as not attempted. However, the separate community-action executor still used:

```js
const attempted = transportOutcome !== 'not-sent' || resolution.state === 'visible';
```

That expression incorrectly treats `disabled` as an attempt, so a guarded submit call can still be reported as one public write even though the public-action adapter rejects it before network access. This explains the earlier one-write diagnostic without establishing that anything was posted to Moltbook.

**Fix staged on the draft source-review branch only**
- Updated `src/application/community-action-executor.js` so a known `disabled` transport skips public readback and is counted as zero attempted/public writes.
- Added `tests/application/community-action-executor-disabled.test.js`, asserting disabled submit is not sent, no readback is attempted, the reservation is released, and `publicWrites=0`.
- Source commit: `6c9e531924fe0aa07898cb9e4ad293cf41f9c12e`.
- Regression-test commit / current PR #1 head: `061f8a1ee00e9637b8a671a80166601aae227f60`.
- PR #1 remains draft and unmerged. No CI run for this new head was returned by GitHub Actions at the time of this note; the new test is **not yet verified as passing**.
- The fix has **not** been deployed to Cloudflare. The currently deployed isolated bundle still contains the old counter expression. Live Rusty remains untouched.

**Next gate:** obtain a successful full `npm test` run on PR #1's current head, rebuild and deploy only the isolated Worker, then verify the next natural Cron and the same safe diagnostic show `publicWrites=0`. Do not promote to live until this is proven and the other release gates are closed.

## Post-deployment Cron delivery check — 2026-12-10 20:15:36 UTC

A second exact-version Cloudflare telemetry query was run after the 20:15 UTC scheduled boundary. It still returns only the two earlier HTTP fetch events (`/health` 1 ms and `/self-test` 16 ms); **no scheduled event is yet recorded** for isolated version `de069389-a874-4cf7-bbe3-35d80a35e4e0`.

The Worker schedule API still reports Cron `15,45 * * * *`, so the configured schedule exists, but the expected 20:15 invocation is not evidenced in telemetry. This is a separate blocker: investigate Cron delivery/observability before interpreting any absence of CPU records as a pass. No manual heartbeat or synthetic scheduled event was triggered. The next natural boundary is 20:45 UTC.

The disabled-action counter fix remains staged on draft PR #1 only; it has not been validated by CI or deployed. Do not deploy it until the full test suite passes. Live Rusty remains unchanged.

## Corrected disabled-action handling passes CI; first active isolated CPU measurement — 2026-12-10 20:19 UTC

**Regression fix**
- The first new CI run exposed a mismatch: the isolated runtime's public-action guard throws `code=PUBLIC_ACTIONS_DISABLED` and `notSent=true`. The test initially omitted the real `notSent` marker, and the executor did not map the explicit disabled code to the domain's `disabled` transport state.
- Corrected the executor to classify `PUBLIC_ACTIONS_DISABLED` as `disabled`, retain the no-send classification, skip readback after that known no-send, and count zero attempted public writes.
- Corrected the regression test to model the actual runtime error contract.
- Current PR head: `c5ae9080b750135598d4ecc743a20cba3131d901`.
- GitHub Actions PR run [48638194811](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48638194811) passed: **706 tests, 0 failures**, production Wrangler dry-run passed (727.86 KiB / 176.57 KiB gzip), isolated Wrangler dry-run passed (742.38 KiB / 179.76 KiB gzip).
- No deployment of this fix yet. It remains on the draft review branch.

**Cron delivery and first normal-mode scheduled measurement**
- The apparent missing Cron was a timing issue: the query was made before the 20:15 Cron event had arrived in telemetry. A later all-version query confirmed the natural scheduled event at 20:16:01.888 UTC for the expected 20:15 schedule.
- Exact isolated version: `de069389-a874-4cf7-bbe3-35d80a35e4e0`.
- Cloudflare recorded scheduled outcome `ok`, CPU **104 ms**, wall time **9,062 ms**, one scheduled step, and **publicWrites=0**.
- Structured step report: operation mode `normal`, action `start-normal-heartbeat`, status `completed-with-holds`, one step; phase durations: operation-mode preflight 134 ms, runtime creation 0 ms, scheduled step 8,904 ms.
- Trace summary: 68 spans, 9,102 ms trace duration, no trace errors. The detailed span-level CPU breakdown has not yet been obtained.
- This is the first real normal-mode scheduled measurement for the isolated candidate, not an off-mode preflight measurement. It is not a representative production/public workload: isolated D1 and fake AI/network blockers remain in place, and public writes stayed at zero.
- The 104 ms result is materially above the earlier off-mode 5–9 ms readings and requires investigation. Do not declare CPU compliant or release-ready. Compare against the verified applicable Cloudflare Free CPU limit and find the dominant active-step work before making further code changes.

**Next gates**
1. Inspect the scheduled trace and instrumented step timings to isolate the 104 ms CPU cost without enabling outbound network or public writes.
2. Obtain the next natural Cron sample at 20:45 UTC and compare CPU/phase timing.
3. Verify the corrected no-send counter on a newly deployed isolated version only after the current CI-passing fix is deployed; confirm `publicWrites=0`.
4. Keep draft PR #1 unmerged and keep live Worker, production D1/KV, schedule, secrets and Moltbook activity unchanged.

## CPU-limit verification: active path is above Workers Free limit — 2026-12-10

- Verified the current official Cloudflare Workers limits documentation (updated 25 November 2026): Workers Free allows **10 ms CPU per Cron Trigger invocation**. Paid allows 5 minutes by default for intervals under one hour. Source: https://developers.cloudflare.com/workers/platform/limits/
- The isolated normal-mode scheduled invocation measured **104 ms CPU**, therefore it is approximately **10.4× the documented Free per-invocation CPU limit**. Cloudflare's occasional over-limit execution flexibility is not a compliant operating strategy and must not be relied on.
- The 9,062 ms wall time is not CPU time; network and database waiting are excluded from CPU measurement.
- The trace summary showed 68 spans and no errors, but the available telemetry query did not provide per-span CPU breakdown. The Cloudflare app's deeper read path was declined by the account owner; do not retry that same protected path without the user's renewed approval.
- Static source review shows a normal-mode step can perform: London-day post-slot seeding, open/recoverable job loading, heartbeat and operation-mode persistence, profile check, notification sync, research/RSS cycle, and final resource/report snapshots. These are candidate areas, not yet proven CPU hotspots.
- Do not blindly lower the number of jobs or disable required departments. Do not treat a successful invocation as evidence that 104 ms is acceptable.
- Next engineering step is CPU profiling / phase attribution of the exact isolated scheduled path, then reduce synchronous JS work and unnecessary repeated parsing/serialization while preserving all required work. If Cloudflare's free 10 ms limit cannot support the full required workload after measured optimisation, stop and present the architecture/plan trade-off rather than silently degrading functionality or deploying it live.
- Current production/live Worker remains unchanged. The isolated candidate's 104 ms scheduled measurement was on version `de069389-a874-4cf7-bbe3-35d80a35e4e0`, with `publicWrites=0`.

## Latest candidate CI refresh — 2026-12-10 20:22 UTC

- Draft PR #1 remains open, draft and unmerged. Its current head at this check is `3f41c2bdde6ab88edffa89e0a06605ef80cbf588`.
- GitHub Actions run [48639045522](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48639045522) completed successfully on that exact head.
- Full offline suite: **706 passed, 0 failed, 0 skipped**.
- The test log includes individual safety regression cases for archived verification failure records RVF-001 through RVF-045. This demonstrates fail-closed handling coverage; it does not establish that the original redacted challenges can all be solved.
- Production Wrangler dry-run passed: 728.63 KiB / 177.23 KiB gzip.
- Isolated Wrangler dry-run passed: 743.15 KiB / 180.41 KiB gzip.
- These are test/build checks only. No deployment was triggered by this run.
- The previously measured isolated normal-mode scheduled invocation remains **104 ms CPU**, versus the documented Workers Free 10 ms per-Cron limit. No newer active-path CPU sample or CPU hotspot attribution has been verified.
- Keep the candidate unmerged and do not deploy live. The no-send classification fix is CI-verified in source but has not yet been confirmed on a newly deployed isolated version. Live Rusty remains untouched.

## Clarification: 24-hour replay evidence scope — 2026-12-10 20:23 UTC

The passing offline suite includes two different kinds of replay evidence, neither of which is a 24-hour production Cloudflare run:
- `integrated-24-hour-workload.test.js` simulates 96 scheduled wakes and all workload lanes, with fake AI usage and outbound/public actions blocked. Its scheduled-step implementation is a test harness, not the deployed Cloudflare Worker runtime.
- `actual-runtime-24-hour.test.js` exercises the D1-backed Rusty runtime across 96 simulated wake times and recreates the runtime object at each wake, but uses offline/fake AI, platform, notification and research adapters; it does not contact Moltbook or execute on Cloudflare.
- These tests provide useful offline workflow, persistence, restart, budget and recovery evidence. They do not establish live API behaviour, account-wide AI usage, or Cloudflare CPU compliance.
- The full 24-hour integrated replay on actual deployed Cloudflare infrastructure remains an open release gate. Do not describe the offline replay as a completed live 24-hour run.

## Candidate CI failure diagnosis and correction — 2026-12-10 20:27 UTC

- Candidate head `1ff6f6eb9f2ada9b8aac51498a185739dafe678c` failed full CI because `tests/worker/runtime-factory.test.js` contained invalid escaped double quotes in Unicode-mode regular expressions (`SyntaxError: Invalid regular expression`). The runtime source itself was not implicated by this failure.
- The test assertions were corrected to use literal string inclusion for escaped JSON inside the prompt. First correction removed the syntax error but exposed that the test was checking unescaped JSON; the second correction now checks the exact escaped JSON representation with `String.raw`.
- Latest candidate head: `e41f4e08096c78a7d57d7f439d5e4f8343bdf7a1`.
- GitHub Actions run [48640101319](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48640101319) completed successfully: **706 passed, 0 failed**; production dry-run passed (728.63 KiB / 177.23 KiB gzip); isolated dry-run passed (743.17 KiB / 180.42 KiB gzip).
- The isolated deployment workflow attempt [48638833494](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48638833494) stopped at its full test suite and skipped build/deploy because it ran before the test correction. Therefore it did **not** deploy the newer CPU optimisation.
- No deployment was performed by CI run 48640101319; it contains dry runs only. The latest isolated Worker remains the previously verified deployment until a separately approved isolated deployment is completed.
- PR #1 remains draft and unmerged. Live Rusty remains untouched.
- Release gates remain: active-path CPU evidence (prior 104 ms vs 10 ms Workers Free Cron limit), fresh isolated deployment and no-send verification, live/account-wide AI usage audit, and deployed-runtime 24-hour testing. Do not promote live.

## CPU static review follow-up — 2026-12-10 20:35 UTC

- Rechecked draft PR #1 metadata: still open, draft and unmerged; GitHub currently reports `mergeable=true`. This is repository mergeability only, not release approval. The release gates below remain in force.
- Reviewed the exact scheduled execution path in `src/worker/scheduled-handler.js`, `src/worker/isolated-test-entry.js`, `src/application/heartbeat-scheduler.js`, `src/persistence/d1-heartbeat-runtime.js`, `src/application/heartbeat-engine.js`, and `src/persistence/d1-heartbeat-repository.js`.
- The isolated active-path harness deliberately substitutes local profile, notification and research adapters and blocks outbound network. Its normal step still performs persistent operation-mode/heartbeat work, daily post-slot/job reconciliation, open and recoverable-held job loading, progress/event persistence, heartbeat state/lease work, and final resource snapshots.
- Static inefficiency candidates identified for measurement (not proven CPU hotspots):
  1. `listPostSlots(localDate)` currently loads up to 2,000 post-slot payloads and filters by local date in JavaScript; this is repeated by daily slot reconciliation.
  2. `getBudgetSnapshots(at)` groups D1 usage rows once, then scans the grouped rows separately for every configured budget bucket.
  3. `getAiUsageReport(at)` separately reads and iterates AI reservation rows for its purpose breakdown.
  4. Heartbeat execution includes multiple JSON payload parse/clone/serialize operations and state/report/event readbacks; D1 network/database waiting is not itself CPU time.
- These findings justify targeted profiling and bounded SQL-query review, but do not establish which item caused the measured 104 ms. No speculative source change was made and no required department/work lane was disabled.
- The isolated deployment workflow remains manual-only (`workflow_dispatch` with exact confirmation `DEPLOY-ISOLATED`) and deploys only `wrangler.isolated-test.jsonc`. No dispatch capability was available through the connected GitHub actions in this session, so no deployment was triggered or bypassed.
- Live Worker, live D1/KV, schedule, secrets and Moltbook activity remain untouched. The 104 ms active-path CPU sample remains the release blocker; next change must be supported by CPU evidence or a controlled, benchmarked optimisation followed by a fresh isolated deployment and real Cron measurement.

## Date-scoped post-slot query optimisation — 2026-12-10 20:37 UTC

- Candidate branch `rusty-source-integrated-20261210` now replaces `listPostSlots(localDate)`'s previous behaviour (load up to 2,000 post-slot payloads, parse them, then filter in JavaScript) with a date-scoped D1 query using the existing `day_utc` column and stable scheduled ordering.
- Added migration `0005_post_slot_day_index.sql` with a partial index on `(day_utc, scheduled_at, record_id)` for `record_type='post_slot'`.
- Added cross-date repository assertions, migration-index assertion, and updated both explicit SQLite migration fixtures to apply migration 0005.
- This is a bounded, semantics-preserving query optimisation based on observed code; it has not yet passed CI or been measured on Cloudflare. No CPU reduction is claimed until verified.
- Latest candidate branch head at this note: `811e19839f6b725b3d5af89ca44892ee1bdee759`. Full CI run [48641407454](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48641407454) was queued/pending at the time of this update.
- PR #1 remains draft and unmerged. GitHub now reports `mergeable=false`; branch comparison shows it has diverged from main (157 commits ahead / 49 behind). Do not merge or force-update; reconcile against current main only after the candidate checks complete and review the resulting diff.
- Clarification of CPU evidence: PR body records five real Cron samples on isolated Worker version 88 (9, 7, 5, 7, 6 ms), but all five were `stay-off`, `ran=false`, `publicWrites=0` with isolated D1 paused. These prove only the guarded off-mode path. Separately, the later normal-mode active-path sample on isolated version `de069389-a874-4cf7-bbe3-35d80a35e4e0` measured 104 ms CPU. The samples are not contradictory: they exercise different paths/versions. Active-path CPU remains unproven against the 10 ms Free Cron limit.
- No isolated deployment was triggered for migration 0005. No live Worker, live D1/KV, live schedule, secrets, or Moltbook actions were changed.

## Post-slot query optimisation CI result — 2026-12-10 20:39 UTC

- Latest candidate head `811e19839f6b725b3d5af89ca44892ee1bdee759`.
- GitHub Actions run [48641419336](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48641419336) passed on that exact head:
  - 706 tests passed, 0 failed.
  - Production Wrangler dry-run passed: 728.74 KiB / 177.23 KiB gzip.
  - Isolated Wrangler dry-run passed: 743.28 KiB / 180.43 KiB gzip.
- Run [48641407454](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48641407454) is a duplicate queued run and does not supersede the successful exact-head run.
- These results validate the new SQL query, index migration, date-isolation assertions and migration fixtures offline. They do not measure Cloudflare CPU and do not deploy anything.
- PR #1 remains draft, unmerged and currently reports mergeable=false; comparison to main is diverged (157 commits ahead / 49 behind). Reconciliation is required before merge review. No force merge/rebase performed.
- No deployment was triggered. Active-path Cloudflare CPU and fresh isolated no-send verification remain release gates; live Rusty remains untouched.

## Automated isolated deployment and migration verification — 2026-12-10 20:53 UTC

- The owner was rightly frustrated by the previous manual-only deployment process. The isolated deployment workflow now automatically runs on relevant pushes to `rusty-source-integrated-20261210`; no user-operated GitHub Actions dispatch is needed for routine isolated candidate updates.
- Workflow: [Rusty isolated validation and deploy](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48645006546), push event, commit `842c94d8ddf4b8db4c696473cbc1acdc46028ecd`.
- Result: **success**. Full offline test suite passed (706/706); isolated Wrangler dry-run passed; isolated D1 migration apply passed; explicit index verification passed; isolated Worker deployment passed.
- The first automated follow-up attempt exposed a workflow-only issue: the D1 verification step did not receive the Cloudflare API token, so deployment was skipped. The migration itself had applied successfully. The token was added to the verification step, and the subsequent workflow completed successfully. No manual action was required from the owner.
- The isolated D1 migration ledger now confirms all five migrations are recorded: `0001_research_history.sql` through `0005_post_slot_day_index.sql`. A read-only `sqlite_master` query independently confirms `idx_rusty_post_slots_day_schedule` exists.
- Latest isolated Worker: `rusty-isolated-test-worker-20261209`, version **105**, ID `492a4b43-0314-4652-8579-7621085e6414`, deployed 2026-12-10 20:53:31 UTC. Cloudflare deployment `f7b5b752-c450-407e-b9a8-6964b1931155` assigns 100% of traffic to this version.
- The deployed settings were re-read after deployment: D1 points to isolated database `beef045c-1d5a-416d-b76b-0468a1065167`; test KV points to `f5d978ef948d4d09a92e8ef26c6a4c34`; zero-UUID test identity remains configured; `RUSTY_PUBLIC_ACTIONS_ENABLED=false`; `RUSTY_ISOLATED_NO_NETWORK=true`; observability/logs/traces remain enabled with query-string redaction.
- The new D1 index is now deployed and active alongside the date-scoped query. This is a CPU optimisation hypothesis with the required database index present; **no CPU reduction is claimed yet**.
- Next measurement: the next natural Cron after deployment is the 21:15 UTC scheduled boundary. Capture exact version-105 CPU, outcome, phase timings and public-write count. The previous active normal-mode sample was 104 ms CPU versus the documented Workers Free 10 ms Cron limit; the CPU gate remains open.
- The public-write/no-send regression fix is included in the deployed candidate source. Reconfirm its safe diagnostic accounting and zero actual outbound/public writes.
- This deployment and migration affected only the isolated candidate resources. Live Rusty, live D1/KV, production schedule, production secrets and Moltbook public activity remain unchanged.
- PR #1 remains draft and unmerged. No promotion to live is authorised until the remaining CPU, AI-usage, replay, department and safety gates pass and the owner explicitly approves.

## Automated post-deployment isolation guard — 2026-12-10 20:55 UTC

- Added a post-deploy GitHub Actions verification step to the isolated-only workflow. After each candidate deployment it reads the Worker settings from Cloudflare and fails unless the D1 ID, test KV namespace, zero-UUID identity, `RUSTY_PUBLIC_ACTIONS_ENABLED=false`, and `RUSTY_ISOLATED_NO_NETWORK=true` all match the expected isolated configuration.
- The guard deliberately checks only the isolated Worker settings endpoint. It does not modify production resources.
- New automatic run [48645514351](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48645514351), commit `3bdd3910ea64db6d2fd210006935ff752b79e68a`, was queued at 20:55:41 UTC and is currently progressing through dependency installation. Await its final result before considering this additional guard proven.
- Existing verified isolated deployment remains version 105 with 100% traffic; the D1 index and migration 0005 are present.
- Next scheduled Worker Cron is 21:15 UTC. Active-path CPU measurement remains outstanding; no reduction from the 104 ms baseline is claimed.

## Version 105 isolated diagnostics and controlled normal-mode resume — 2026-12-10 20:55 UTC

- The deployed workers.dev health route returned `ok=true` and identified the isolated candidate runtime.
- The safe isolated `/self-test` passed: D1 repository read, isolated KV read, notifications/research/writing ports present, writing draft accepted and fake usage verified, public submit explicitly blocked, `publicWritesEnabled=false`, and zero injected outbound fetch calls. This is a fixture-backed candidate diagnostic, not proof of live Moltbook behaviour.
- The safe `/network-self-test` passed: public writes false, community actions unavailable, network guard enabled, 17 outbound attempts rejected before the injected fetch, zero injected fetch calls, and no errors. Profile and inbox reads were unavailable as intended under the no-network isolation flag; research reported safe source warnings.
- The `/d1-replay` route reported that today's replay marker already exists. No second replay was forced and no duplicate test records were created.
- D1 query-plan checks show:
  - The date-scoped post-slot query uses `idx_rusty_post_slots_day_schedule`.
  - The budget snapshot query uses `idx_rusty_usage_day_status`, with a temporary B-tree for grouping.
  - The AI usage report query uses `idx_rusty_usage_day_status`, with a temporary B-tree for ordering.
- Isolated operation mode was found paused after the earlier controlled 20:15 CPU run, with no active heartbeat lock and a completed-with-holds report for the prior logical heartbeat. To permit the next natural CPU measurement, that completed stale logical-heartbeat pointer was closed in the isolated D1 state using a version-checked update; operation mode is now `normal`, version 18, with no active logical heartbeat or pause marker.
- This resume affects only the isolated candidate. The deployed Worker still has `RUSTY_PUBLIC_ACTIONS_ENABLED=false` and `RUSTY_ISOLATED_NO_NETWORK=true`; no Moltbook write or outbound network is possible through the candidate's guarded runtime.
- The next natural isolated Cron boundary after version 105 deployment is 21:15 UTC. Capture exact version-105 CPU, outcome, phase timings and public-write count. Do not treat the diagnostic HTTP request timings as Cron CPU.
- The 104 ms active-path CPU result from the older version remains the previous measured reference. The CPU gate is still open until version-105 active-path telemetry is collected and repeated samples demonstrate acceptable operation.

## Automated CPU follow-up scheduled — 2026-12-10 20:56 UTC

- A one-time read-only follow-up is scheduled for 21:20 Europe/London to inspect the natural 21:15 Cron event for isolated Worker version 105.
- The task is restricted to the exact version ID `492a4b43-0314-4652-8579-7621085e6414`; it must report CPU ms, wall time, outcome, phase timings where available, and public-write count.
- The task must not trigger a Worker, write to Cloudflare, alter D1/KV, inspect or alter live Rusty, perform Moltbook actions, or retry the previously declined protected trace-access path.
- If no exact-version Cron record is available, the task must report that no measurement is available rather than infer a result.

## Automated isolated deployment guard — completed (2026-12-10 20:56 UTC)

- Workflow run [48645514351](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48645514351) completed successfully. All 10 steps passed: dependency install, full offline tests, isolated Wrangler dry-run, D1 migrations, CPU index verification, isolated deployment, and post-deployment isolation guard.
- Full offline test suite passed: **706 passed, 0 failed**.
- Cloudflare confirms isolated Worker version **106**, ID `6d68b410-89dc-4b6b-807b-7cb1c82f0def`, deployed at 2026-12-10 20:56:04 UTC. Deployment `ec8d3d91-9862-487d-8d97-19d588f79de9` assigns 100% of isolated Worker traffic to version 106.
- Read-back of deployed settings confirms isolated D1 `beef045c-1d5a-416d-b76b-0468a1065167`, isolated KV `f5d978ef948d4d09a92e8ef26c6a4c34`, zero-UUID identity, `RUSTY_PUBLIC_ACTIONS_ENABLED=false`, and `RUSTY_ISOLATED_NO_NETWORK=true`. Observability, logs and traces remain enabled with query-string redaction.
- Routine validation/deployment does **not** need to wait for the 15-minute Cron schedule. Candidate pushes trigger the isolated CI/deploy workflow immediately. Cron is only the scheduled Worker runtime heartbeat; an actual scheduled-workload CPU sample still requires either the next Cron or an explicitly safe on-demand invocation that exercises the same scheduled path.
- CPU compliance is still unproven. The earlier 104 ms active-path measurement remains the reference until exact-version-106 active-path CPU telemetry is collected. No CPU reduction is claimed.
- Live Rusty, live D1/KV, production schedule, production secrets and Moltbook activity remain unchanged. PR #1 remains draft and unmerged.

## On-demand scheduled workload execution — 2026-12-10 21:05 UTC

- Added an isolated-only `POST /run-scheduled-now` diagnostic endpoint to `src/worker/isolated-test-entry.js`. It calls the same `createIsolatedScheduledWorker().scheduled()` handler used by Cron, enforces a 60-second per-isolate rate limit, and uses the existing isolated scheduled runtime: zero public actions and outbound network blocked.
- The endpoint replays the latest due UTC :15/:45 slot, rather than the current wall-clock minute, so it exercises a real normal-mode scheduled step instead of returning `wait-for-normal-slot`.
- Added a test that requires `ran === true`, `publicWrites === 0`, and the scheduled-step timing record. Candidate CI run [48647051789](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48647051789) passed on exact head `9dc8f3454a5cb055f58fb10272f994df33c57b74`: **707 tests passed, 0 failed**; dry-run, isolated D1 migration/index checks, deployment, isolation guard, and immediate scheduled invocation all passed.
- The workflow now invokes the endpoint automatically after isolated deployment and validates the response. Routine candidate validation and scheduled-handler exercise no longer wait for the next Cron boundary.
- Verified isolated Worker version **112**, ID `0ca45c20-9749-49b7-9e3c-b2aea22ed4dc`, deployment `c7d7f082-c882-46be-af13-758c4ffdd5d4`, 100% traffic, deployed 2026-12-10 21:04:19 UTC. Settings read-back confirms isolated D1/KV, zero UUID identity, `RUSTY_PUBLIC_ACTIONS_ENABLED=false`, and `RUSTY_ISOLATED_NO_NETWORK=true`.
- On-demand run result: scheduled slot `2026-12-10T20:45:00.000Z`; action `start-normal-heartbeat`; `ran=true`; heartbeat `rusty-normal-20261210204500000`; status `completed`; step wall duration **5,703 ms**; phase wall timings: preflight 163 ms, runtime creation 0 ms, scheduled step 5,703 ms; public writes 0. The isolated profile check was unavailable because network is deliberately blocked. No external request or Moltbook action was made.
- **CPU milliseconds were not returned by the Worker handler or the GitHub job logs.** The 5,703 ms value is wall time, not CPU time. The previously measured 104 ms CPU result remains the release blocker; no CPU reduction or compliance is claimed. Obtaining the matching Cloudflare per-invocation CPU-ms field still requires the previously declined protected observability access path; do not retry it without renewed owner approval.
- This run exercised the scheduled-handler workload with the isolated test adapters and no external network. It is not a production/Cron event and does not replace representative natural Cron sampling.
- Live Rusty, production D1/KV, production schedule, secrets and Moltbook activity remain untouched. PR #1 remains draft and unmerged.

## Vercel snapshot incident and Vercel-independent recovery path — 2026-12-11

### What failed

- The Vercel Hobby team hit its Sandbox Snapshot Storage quota. The v98 build sandbox stopped after its execution window; attempting to restore it returned HTTP 402 for snapshot storage. The stopped session's filesystem read endpoint now returns HTTP 410 (`sandbox_stopped`). No billing change or paid upgrade was made.
- The source snapshot chain was left intact. No candidate or parent snapshot was deleted, because removing a parent before a verified recovery could destroy the only remaining recovery path.
- The normal Rusty release process must not depend on Vercel sandboxes or persistent Vercel snapshots.

### v98 artefact recovered from Cloudflare

- The v98 candidate is independently present on the isolated Cloudflare Worker `rusty-isolated-test-worker-20261209`.
- Cloudflare version: `852fbe4e-0f3b-491b-951e-216754e737d4`, version number 193; deployment `02861b23-7af3-408e-bab4-1e02b85ac654`, assigned 100% of the isolated Worker.
- The version settings carry the exact source commit annotation `ee2262315d860d401932d92d9d2ab43258eaf85c` and build tag `ci-v98-fix-20261211`.
- Read-only retrieval of the deployed module returned 848,320 bytes. Its SHA-256 is `2faf0c6e9d9b1a36aee6ff3d5c37efc085ca4f474e0b9e70a8890e1c7d6c07f9`, matching the recorded v98 candidate bundle hash exactly.
- The deployed version's bindings are isolated D1 `beef045c-1d5a-416d-b76b-0468a1065167`, test KV `568b184b34f742d685f726cae6a36a1f), zero-UUID test identity, `RUSTY_PUBLIC_ACTIONS_ENABLED=false`, and `RUSTY_ISOLATED_NO_NETWORK=true`. No live Moltbook writes were possible through this candidate.
- This recovers the exact compiled Worker artefact and proves its identity. It does **not** recover the original source tree or test files from the stopped Vercel session, and it is not a production deployment.

### Replacement release path: GitHub Actions + Cloudflare

- GitHub is the durable source and review record. GitHub Actions provides disposable hosted runners; Cloudflare Workers and D1 remain the runtime and state platform. No sandbox snapshot is required.
- On exact commit `14ff992a60f6afe48970c9d4f3f3afc8f4a88eae`, source CI run [48859091493](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48859091493) passed: all 829 offline tests, production dry-run and isolated dry-run.
- On that same commit, isolated validation run [48859080987](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48859080987) passed every step: full tests, isolated dry-run, isolated D1 migrations/index check, isolated-only deployment, configuration isolation guard, scheduled-handler self-test, writing/runtime self-test, outbound-network guard and D1 replay. The workflow deploy target is only `rusty-isolated-test-worker-20261209`.
- A later branch head `fbd520b0f9006d99c80376863d6aaebda9a2daa3` has failing inbox pagination and 24-hour notification-reply regression tests (runs [48859996195](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48859996195) and [48859996059](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48859996059)). This is a source/test failure, not a Vercel issue. Do not deploy that head until fixed and all checks pass.
- The replacement path is therefore proven operational on a passing commit, but every candidate still has to pass its own exact-head CI and isolated checks. Production promotion remains a separate release gate requiring explicit owner approval and exact version/configuration read-back.

### Permanent operating rules

1. No Vercel sandbox or snapshot is required for source changes, tests, builds or isolated deployment.
2. Candidate changes are committed to GitHub first. The GitHub Actions workflow runs the full suite and builds on an ephemeral hosted runner, then deploys only the isolated Cloudflare Worker and verifies its isolation.
3. Keep exact commit SHA, workflow run IDs, Worker version ID, deployed bundle hash, test results and binding read-back in the release record. Retain the exact build artefact in GitHub Actions artefacts or Cloudflare version history rather than keeping a mutable development VM alive.
4. Production deploy is a distinct, explicitly approved operation; tests and candidate deployment must never target the production Worker, D1, secrets, schedules or Moltbook public actions.
5. If Vercel is ever used for a one-off diagnostic again, create it as non-persistent. Any genuinely persistent sandbox must set snapshot retention to one snapshot with eviction deletion enabled. Vercel is no longer an operational dependency.

**Current release position:** v98's exact isolated compiled artefact is recovered and hash-verified; its original Vercel source workspace is not. The permanent GitHub Actions replacement is available and has successful end-to-end evidence. The latest later branch head still has failing tests and remains blocked. Production remains unchanged.

### Recovery workflow completed — 2026-12-11

- Recovery PR [#36](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/36) was merged to `main` as `d8cf8def676c71a1253d6f501adc21e82d60c61b`. It adds the v98 recovery provenance and read-only Cloudflare verification workflow only; it does not touch Rusty's production runtime.
- GitHub Actions push run [48895341264](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48895341264) and pull-request run [48895348225](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48895348225) both passed all steps.
- The workflow re-read Cloudflare version 193, its exact commit/tag annotations, the isolated D1/KV and safety bindings, and the 100% isolated deployment. It fetched the module through the Cloudflare read-only content endpoint and verified 848,320 bytes plus SHA-256 `2faf0c6e9d9b1a36aee6ff3d5c37efc085ca4f474e0b9e70a8890e1c7d6c07f9`.
- GitHub Actions artefact `rusty-v98-compiled-isolated-worker` was created (artifact ID `16579094313`, 203,165-byte ZIP, expires 2027-01-10). The durable source of the compiled copy remains Cloudflare's isolated Worker version history; the Actions artefact provides a convenient verified recovery copy.
- The first attempt to upload the full 848 KB text file through the GitHub Contents connector was caught by the checksum gate at 22,855 bytes. That incomplete copy was deleted. The final workflow avoids the connector size limit by retrieving the module directly on a GitHub-hosted runner and checking its hash before archiving it.

**Vercel dependency removed from the recovery path:** source, test and build work can be carried out by the existing GitHub Actions workflows on ephemeral hosted runners. The exact v98 compiled artefact is preserved independently. Do not rely on Vercel snapshots to resume work; do not change Vercel billing. The original v98 source workspace itself remains unrecovered, so future source edits must start from a GitHub source branch and pass exact-head CI plus isolated validation before production consideration.

### Live production v98 read-back — 2026-12-11 23:03 UTC

A subsequent read-only Cloudflare check found that production has now been promoted to v98. This supersedes the earlier point-in-time statement above that production remained on v97.

- Worker: `rusty-balls-v1-staging-readonly`
- Active production deployment: `04227c47-0996-4a36-94b1-d1aa31caf811`, 100% on version `1db9729f-c919-42e4-96b5-a154e26d651b`.
- Worker version number: 98; created `2026-12-11T23:02:55Z`; deployment `2026-12-11T23:03:05Z`.
- Version annotations: commit `ee2262315d860d401932d92d9d2ab43258eaf85c`, tag `rusty-v98-ee226231-20261211`.
- Production module retrieved read-only: `index.js`, 838,362 bytes, SHA-256 `3fe23ef587b15b0439e1a63f79759f1c2b0b4c8849b947fabb3de5761c1605e1`.
- The production deployment is **not** the isolated test bundle: it retains AI, production D1 `7d3e71bd-77c5-4840-9e72-f38686a900b6`, live identity `rustybollocks`, the existing `MOLTBOOK_API_KEY` secret binding, live test mode false and public actions enabled.
- Cron remains `15,45 * * * *`; its creation and modification timestamps remain `2026-12-11T16:12:18Z`.
- This verification was read-only; no production deployment or configuration write was made by the recovery/check workflow in this task.

The next scheduled production heartbeat after this deployment is the `23:15 UTC` slot. Its result still needs to be inspected independently before claiming the v98 runtime behaviour is proven in live operation.

## Notification drafting pacing race and isolated validation rerun — 2026-12-11

- Review PR [#35](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/35), branch `rusty-reliability-current-release-20261211`, current head `b7fde5f815de7719ed99d3fbd460ed2eab276d51`.
- Notification draft pacing cooldown is now **20 minutes**, below the production 30-minute Cron cadence. The next scheduled wake can take one bounded draft slot without allowing multiple drafts in the same wake.
- Pacing reservations now use the later of the scheduled wake timestamp and the live clock. This prevents stale-clock reservations and rejects retrograde timestamps safely.
- If pacing confirmation or the pre-AI attempt marker write fails, the code conditionally releases only the exact reservation owned by that attempt. The D1 delete compares `lastDraftAt`, so an older failed wake cannot clear a newer reservation.
- Tests now verify one draft per wake, continuation of saved notifications and busy comment pages across subsequent wakes, no duplicate drafts, and the conditional rollback behavior. Full offline suite: **831 passed, 0 failed**. Source CI [48898120536](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48898120536); production and isolated Wrangler dry-runs passed.
- Isolated validation [48898120493](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48898120493) passed every step: 831 tests, isolated D1 migrations/index, isolated deployment, config guard, scheduled-handler smoke test, runtime self-test, network isolation proof and idempotent D1 replay readback. Isolated version `b86ad9bc-44f8-47a6-a34a-85e1e1cd2ca7` received 100% of isolated Worker traffic; D1 `beef045c-1d5a-416d-b76b-0468a1065167`, test KV `f5d978ef948d4d09a92e8ef26c6a4c34`, zero-UUID identity, public writes disabled and network blocked were verified.
- The persistent isolated D1 had only 300/1,200 Neurons remaining in the community-comment lane and 2,735/3,575 in the notification lane. Therefore the ten-plus-ten live AI benchmark was explicitly **skipped**, with zero benchmark attempts, rather than falsely reported as a pass or failure. A previous clean-budget isolated run on candidate `14ff992a60f6afe48970c9d4f3f3afc8f4a88eae` recorded **10/10 community drafts and 10/10 notification replies** (run [48859080987](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48859080987)). The latest change is isolated to pacing, persistence rollback, tests and budget-aware self-test orchestration; the writer prompts/validators are unchanged.
- The D1 replay endpoint returned the existing completed-today marker with all 11 checks true; it did not insert duplicate replay records.
- **Production unchanged:** live Worker remains v98, commit `ee2262315d860d401932d92d9d2ab43258eaf85c`, version `1db9729f-c919-42e4-96b5-a154e26d651b`, 100%. Production D1/AI/secret bindings, identity, public-action setting and Cron `15,45 * * * *` were re-read and remain unchanged. PR #35 has not been deployed or merged to production; explicit approval remains required.

## Notification recovery and current operational lock — 2026-12-12 19:54 UTC

- Latest deployed Worker is v111, version ID `5cf1d9f8-f249-4c4f-8ff9-afdb6f9694de`, deployment `ba38d430-935b-42b3-a9af-bdfdeecd925c`, 100% traffic. Deployed source `c291c7ea2ff7d6ae1faed1fd498359c282a51588`; bundle SHA-256 `a663f33aba86678876babae030a7143d7d54e520473427ab82cc6017ea2dca3d`.
- PR #124 merged and released. Exact source CI 922/922, offline proof successful, production release run 49018760150 successful. The release did not call Workers AI or perform public writes; no D1 migration.
- Current production D1 operation mode: paused; stopReason allowance-exhausted; separate pause reason is unresolved public verification/drafting; operation version 622. The lock is not cleared by deployment or by midnight.
- At the release readback, the AI quota refresh was due at 00:00 UTC; next Cron remains 00:15 UTC. Check telemetry without inference after reset, reconcile uncertain public outcomes, and only resume through a version-checked update after the independent safety gate clears.

## PR #293 — verification learning and Moltbook read recovery (2026-12-14T01:25:49Z)

- **PR:** #293 merged as `cf68b53255d144ae2ad57525ec2db5dea1eb9aca`.
- **Post-merge full tests:** Source CI run 49190906904 — PASS.
- **Isolated runtime:** run 49190906940 — PASS, including isolated D1/lease, network guard, scheduled-handler proof, fresh-isolate restart persistence and diagnostic-access cleanup.
- **Controlled production release:** run 49191598261 — PASS.
- **Live Worker:** `rusty-moltbook-live`, version `463c1b8e-5dc4-4eb9-a295-59860b7dd376`, deployment `bb9e2a1e-4865-4be6-bb40-c696c53f925c`, 100% traffic, deployed 2026-12-14T01:25:49.202229Z.
- **Verification learning:** every challenge prompt now receives the complete 13-rule local-check lesson set, within the 2,300-character solver-prompt limit; saved failure history is also loaded. Verification is not weakened and failed checks are not bypassed.
- **Moltbook reads:** safe GET reads now retry connection failures and timeouts up to three times with bounded exponential backoff (250/500/1,000 ms). HTTP denials and rejected redirects are not retried; public writes and one-use challenge submissions remain on the separate action client and are not automatically retried.
- **Evidence before deployment:** the genuine 01:15 heartbeat completed with holds. One fresh comment was publicly visible but verification remained pending after four local-check failures; a second comment's public readback failed with a connection error after two retries. This is pre-deployment evidence, not proof of the new version's live behaviour.
- **Safety:** no production D1 migration, no artificial heartbeat, no challenge replay and no test comment. The isolated runtime checks used isolated bindings; production settings and scheduled Cron remained intact.
- **Next live acceptance:** verify the next natural :15/:45 heartbeat using fresh public comment readback. Do not replay a heartbeat or resubmit an uncertain action.


## Live wake check — 2026-12-14 02:15 UTC

- The 02:15 wake ran on the previous Worker version (`260040ef-d0a3-4475-ac55-537b50bee178`); the new verified release was promoted while that wake was still running at 02:16:46 UTC. Do not attribute this wake to the new version.
- One discussion reply was authoritatively read back as publicly visible. Its comment ID is `adc6ca5c-e7b0-4f19-b491-963f4f3cd6d1`; its challenge remained pending because four solver attempts failed local checks. It is visible, but not green-verified.
- A second discussion reply was held because public readback was unavailable. No resend was attempted.
- Saved report: `completed-with-holds`; 2 worker steps; 1 public action confirmed visible, 1 held; 0 runtime errors. Profile A research completed. Notifications: 17 newly seen, 100 unread reported, 2 pages read with more pages still remaining; 10 posts and 320 comments checked; no reply draft was produced.
- This is not a clean PASS. It is not a no-comment wake either: one fresh comment is visible, but verification is pending and a second action remains uncertain.
- The new Worker version `68f02a9f-1e5b-403b-bc1a-7e58e1139560` was deployed at 02:16:46 UTC from exact candidate source `fb6ed75ddb7530d58f94c276703d3c8a07a2fc1e`. It includes the 13 compact verification lessons and bounded Moltbook GET retries. Source CI run `49196516282`, isolated runtime run `49196516286`, and production release run `49197263797` all passed.
- Next genuine behaviour check: 02:45 UTC. Verify the new version actually handles the next natural challenge and public comment. Never replay or manually trigger a heartbeat or challenge.

# Current production checkpoint — 2026-12-18T12:06:41Z

- **Live Worker:** `rusty-moltbook-live` v272, version `55a4ebbf-9a1f-4c2a-a4c8-ce398c6adf34`, deployment `f154bb25-ac4b-4e6b-a3be-e2c0a1b9677e`, 100% traffic. Deployed 12:05:29 UTC. Exact deployed bundle SHA-256 `7d30c51380f62834dfa5a5a1cc970b7ef872c429bbf74cc1667e41ee8ca12b04`.
- PR #728 (compact notification reply prompt overflow) merged as `c0345b77ee878f78f2ad4f04c21533fc4aa1b18a`. Exact-merge Source CI: 1,477/1,477; first-pass writing: 92/92; fast feedback: 1,449/1,449; controlled production release: PASS.
- Root cause: 15 December live records showed notification system prompts at 1,818 and 1,827 characters against the 1,800-character limit. This consumed the source/context reservation and failed before Workers AI inference. PR #728 keeps the notification rubric compact and reserves space for the actual source comment.
- No editorial score, sentence limit, verification rule, public-action cap, retry cap or resource allowance was weakened. Free D1 reserve gate passed; no production D1 migration/data modification. Production bindings and Cron `15,45 * * * *` unchanged.
- Cockney restoration was already in v271 and is preserved in v272. PR #727 remains unmerged and diagnostic-only.
- Documentation-only follow-up commits: completion register `f611cbe0caf13083b895f68ee38ba61f55eeafe1`; operations manual `a1ae9a4a980e0d7fa41cfb897666d1e7bcecf4f5`. These markdown-only changes do not trigger another Worker release.
- **Live acceptance pending:** at 12:06:41 UTC no heartbeat report existed after the v272 deployment. Last pre-deployment natural 11:45 heartbeat: 2 comments confirmed/verified, 7 notification items seen, 0 notification replies confirmed, 1 notification draft rejected (`writing-quality-rejected`), overall outcome FAIL; inbox reported 50 unread and 38 held reply jobs. The next natural :15/:45 heartbeat is the first post-v272 test. No manual heartbeat, replay, challenge replay or test public write.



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


## 12:14 UTC — bounded historic RST-RUN-001 log result

- One exact-heartbeat Observability event query was run for `rusty-online-20261221154500000` over 15:40–16:05 UTC on 21 Dec, using the known historical request/trace context. It returned exactly one matching event: `rusty-worker-step-batch-finished`, level info, `errorName=Error`, `errorCode=RST-RUN-001`, `reasonCode=unclassified-runtime-error`, `ran=false`, `finished=false`, one failed step, zero public writes. It contains no source frame, stack or underlying exception text. The previously recorded focused error-level query returned zero error-level events. This confirms the old evidence is insufficient; it does not reveal the cause.
- Query was dry-run/read-only but still scanned 3,995,452 rows / 101,823,551 bytes. Stop historical log queries here; do not repeat or widen. Preserve the exact request ID `1d7036149981089e548ed662cd7290b9`, trace ID `25a63b2a99bba96f3ce58eb36ccc69d0`, and event ID `01MACMFSHR00000000000000C4` for the evidence locker. The source-frame instrumentation in the candidate remains a future-diagnostics fix only.
- No production data, D1, KV, Worker configuration, traffic, Cron, Workflow resource or secret was changed by this query. PR #963 remains draft/unmerged.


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


## 2026-12-22 13:35 UTC — promotion-time CPU cutover and exact-head CI checkpoint

- Code-bearing candidate SHA: `8e3f463798a93ea2a9d14c5981d5117dda0a3509`; PR #971, clean base `rusty-production-release-20261211`, 18 commits ahead / 0 behind, 88 files changed. PR remains draft/open/unmerged.
- All five checks passed on that exact code-bearing SHA: Source CI #51070231582 (2,139 tests passed, 0 failed; production and isolated builds dry-run only; exact candidate artifact #17551564314), Fast PR feedback #51070231319 (2,139 passed, 0 failed), Offline verification #51070231405, Offline CPU profile #51070231597, and First-pass writing #51070231476.
- The five controlled workflow files (Source CI, isolated deploy, isolated-runtime deploy, live release deploy, offline CPU profile) are byte-for-byte identical between candidate and `main`. Workflow-only sync PR #979 passed Source CI and merged as `3136c2fbf3bc504922c3db5af363bbba464d84e4`.
- The candidate now anchors post-activation CPU acceptance to the exact promotion timestamp (`RUSTY_WORKFLOW_ACTIVATED_AT`), not Workflow resource creation. The evaluator validates promotion time is after resource creation and no later than the reserve check. Regression tests exclude pre-promotion natural Cron slots and reject invalid earlier timestamps.
- Strict-shell rollback now receives `WORKFLOW_PREEXISTING` and `CREATED_WORKFLOW_ID`; it removes only the exact new Workflow resource after confirming identity and all instance counters zero. Existing or uncertain resources are preserved.
- Offline matched benchmarks: writing-quality median 0.0791→0.0254 ms/call (67.8% lower), same output; modern London-time conversion 17.807→7.193 ms per 1,825 conversions (59.6% lower). 38 CPU profiles collected. These are isolated Node/V8 results only, not Cloudflare CPU compliance or proof that historic `RST-RUN-001` is fixed.
- Production snapshot remains Worker v331 at 100%, Cron `15,45 * * * *`, no production Workflow resource/binding. No production deploy, D1/KV change, secret change, manual heartbeat/restart, public Moltbook action/retry, Firecrawl capture, paid service or Barry Onions change.
- Remaining release gates: full diff review of the 88-file candidate; fresh account-wide Cloudflare Free and D1 reserve preflight; merge/release exact-SHA artifact validation; post-activation natural Workflow CPU ≤10ms/step; per-action rendered green Verified badge evidence; observer acknowledgement bridge (separate secret/D1 write approval); historical `RST-RUN-001` remains unreconstructable and unverified. Do not merge/deploy while any required gate is open.


## 2026-12-22 13:52 UTC — staged release parity and production recheck

- Fresh read-only Cloudflare snapshot: Worker `rusty-moltbook-live` version `9afebf6d-2c5c-41b1-b0df-b7020212c747` remains at 100%; Cron remains `15,45 * * * *`. Existing settings keep observability enabled, test mode false, public actions enabled and both secret bindings present. Production Workflow resource `rusty-research-workflow` still returns 404/not found; no production change was made.
- Candidate PR #971 exact head at checkpoint: `2c1145bc346b05a927d16826629fe041c7f55e64`, 49 commits ahead / 0 behind the dedicated production release branch, 89 changed files.
- Latest exact-head candidate checks visible at checkpoint: first-pass writing PASS; offline verification PASS; offline CPU profile PASS; fast PR feedback PASS. Source CI is not yet recorded for this exact SHA and remains NOT AVAILABLE / NOT PASS.
- Candidate and main now have byte-identical two-stage live-release workflow files. PR #987 is the workflow-only synchronisation for the expanded two-stage Source CI validator and matching release tests; its branch was refreshed to the latest candidate source files. No successful check run is yet recorded for its refreshed head, so do not merge it until exact PR CI passes.
- Previous CI failures were isolated to stale workflow-policy assertions, parity timing, step-label mismatch and ambiguous JavaScript escape assertions. Current tests use `String.fromCharCode(92)` to detect even a single literal backslash before GitHub expressions and shell version variables.
- Remaining gates: exact-SHA Source CI and all five current checks; exact artifact proof; fresh account-wide Cloudflare Free + D1 reserve preflight; post-activation natural Workflow CPU <=10ms/step; per-action rendered green Verified badge evidence; separate approval for observer acknowledgement bridge. Historical `RST-RUN-001` remains unreconstructable/unverified.
- Production remains untouched: no deployment, restart, Cron edit, Workflow creation, D1/KV write, secret change, manual heartbeat, public Moltbook action/retry, Firecrawl capture, paid service or Barry Onions change.


## 2026-12-22 13:52 UTC — final binding readback and current candidate checks

- Exact candidate head at this checkpoint: `2c1145bc346b05a927d16826629fe041c7f55e64` (PR #971; 89 changed files; 49 commits ahead of the production release branch, zero behind at the last comparison). PR #971 remains draft/open/unmerged.
- Fixed the final deployed-Worker binding readback: it now checks the presence/type/name of both `MOLTBOOK_API_KEY` and `POSTHOG_PROJECT_API_KEY` as `secret_text` bindings without reading or exposing either value. The existing test had correctly caught this omission. Earlier fast-feedback run #51073996683 failed on that missing readback; this is corrected on the current exact head.
- On exact SHA `2c1145b...`, the four PR workflows have passed: Fast PR feedback (2,143 tests, zero failures; run #51074304209), Offline verification (#51074304195), First-pass writing (#51074304347), and offline CPU profile (#51074304224). The CPU profile generated 38 isolated profiles and uploaded artifact `rusty-comparative-cpu-profiles-b96d9adadfbe2363f5f679937cf061d88dd81865` (artifact ID 17554725175). Matched isolated workloads showed writing-quality median 0.0547→0.0193 ms/call (64.7% lower) and modern London-time conversions 12.874→5.645 ms per 1,825 conversions (56.2% lower). These are offline microbenchmarks only, not Cloudflare CPU or production Cron/Workflow compliance.
- Source CI remains NOT VERIFIED on the current candidate: no Source CI PR run is present in the exact-SHA PR run list. A push-triggered Source CI run (#51074289446) reported failure but the available job-list endpoint returned no jobs, so its cause is not established and it is not a pass. An over-indented Python assignment in the embedded release validator was found and corrected; do not assume that alone explains the earlier run.
- PR #985 is the workflow-only sync to `main`, now carrying the candidate's exact `rusty-source-ci.yml` and `deploy-live-release.yml` so the default branch can validate and match the two-stage release design. PR #985 is open/mergeable; it has no retrievable successful PR checks and must not be merged until checks are evidenced. Its head is `48e8e61476940445c7f9338926b5b0c19cf614ba`.
- Remaining blockers: Source CI exact-SHA evidence and workflow parity; ancestry/release review; fresh account-wide Cloudflare Free + D1 reserve preflight; exact artifact proof; safe staged production release; post-promotion natural Workflow CPU at or below 10ms/step; rendered per-item green Verified badge evidence; separate approval for any observer acknowledgement bridge. Historical `RST-RUN-001` remains unreconstructable and unverified.
- Production remains untouched: Worker v331 at 100%, Cron `15,45 * * * *`, no production Workflow resource/binding. No deploy, restart, Cron edit, D1/KV mutation, secret change, manual heartbeat, public Moltbook action/retry, Firecrawl capture, paid service or Barry Onions change.


## 2026-12-22 13:54 UTC — CI sync consolidation and exact-secret readback

- Candidate PR #971 remains draft/open/unmerged. Current PR head at this checkpoint: `bf77b3ba2f289fd4b41587e15f3ff5c264d5c68c`; branch `candidate/rusty-release-clean-20261222`. The candidate remains based on `rusty-production-release-20261211`; last measured ancestry was 56 commits ahead, 0 behind, 89 changed files. Recheck ancestry on the final source-bearing SHA before any merge.
- Corrected the final live Worker settings readback to require both `MOLTBOOK_API_KEY` and `POSTHOG_PROJECT_API_KEY` secret-text bindings by name/type only. No secret values are fetched or printed. This was prompted by a fast-feedback regression at test line 45 and is now represented in the candidate deployment workflow.
- The four PR checks (fast PR feedback, offline verification, first-pass writing, offline CPU profile) passed on the earlier code-bearing SHA `2c1145bc346b05a927d16826629fe041c7f55e64`; do not transfer those PASS results to later commits without fresh exact-SHA evidence. Latest fast-feedback regression was fixed by adding the final secret-binding assertions.
- Source CI is still NOT VERIFIED on the current candidate. Push run `51074593895` for SHA `f7f1bb167e3a255f213accbe5a1785dd559b7a36` concluded failure but GitHub reports zero jobs, zero check runs, no artifacts, and no downloadable logs. This is not evidence of a passing or failing test assertion; treat it as an unexplained workflow-run failure and investigate the workflow trigger/runner evidence before proceeding.
- Closed superseded PR #985 without merging to avoid overlapping edits to the same Source CI policy. PR #987 (`sync/rusty-source-ci-two-stage-gate-20261222`) is the sole current CI-policy sync, open/mergeable, with two files changed: `.github/workflows/rusty-source-ci.yml` and `tests/release-workflow-staging.test.mjs`. It has no successful exact-head Source CI run yet; do not merge until checks are evidenced. The deployment workflow sync is deliberately separated until the CI-policy sync is resolved.
- Candidate two-stage release sequence is unchanged: capture rollback state and Cron; preflight Workflow resource; upload/promote/verify legacy-safe Worker; register/read back Workflow; upload Workflow-enabled candidate; wait for natural-Cron gap; promote exact candidate; verify bundle, bindings, 100% traffic and Cron; await genuine post-promotion Workflow heartbeat and enforce Free-plan CPU <=10ms/step; guarded rollback preserving pre-existing/uncertain Workflow resources.
- Current tests and validator reference the candidate's exact step labels; all referenced release step names are present. Candidate Source CI validator contains the expanded two-stage order/config/CPU/rollback checks. Do not infer that these checks ran merely because the files are present.
- PR #987 currently changes Source CI and release regression tests only. PR #985 was closed unmerged. Main and candidate deployment workflow files are not yet byte-identical following the new final secret-binding readback; a separate deployment-workflow sync is still required after CI sync is resolved.
- Remaining blockers: exact-SHA Source CI and all five checks; exact-SHA artifact/offline proof; safe branch ancestry/release review; fresh account-wide Cloudflare Free + D1 reserve preflight; post-activation natural Workflow CPU <=10ms/step; per-action rendered green Verified badge evidence; separate approval for observer acknowledgement bridge. Historical `RST-RUN-001` remains unreconstructable/unverified.
- Production remains untouched: Worker v331 remains the last verified 100% production version; Cron `15,45 * * * *`; no production Workflow binding/resource. No deploy, restart, Cron edit, D1/KV mutation, secret change, manual heartbeat, public Moltbook action/retry, Firecrawl capture, paid service, or Barry Onions change was performed.


## 2026-12-22 13:56 UTC — Free reserve and legacy CPU baseline

Fresh read-only Cloudflare analytics (UTC day through 13:55; 48-hour Cron CPU window through 13:45): Workers AI 1,796.36 / 6,821 protected working ceiling; account Worker requests 56 / 75,000; D1 rows read 1,175,534 / 3,750,000 and rows written 14,526 / 75,000. D1 inventory is 10/10 databases (no count headroom); account storage 111,464,448 bytes / 3.75GB working ceiling; largest DB 97,824,768 bytes / 375MB working ceiling. Required D1 database IDs both exist; one has no usage row today and contributes zero only after complete inventory confirms its existence.

Legacy live Cron CPU baseline: 96/96 natural slots successful; median 595.092ms, p95 1,307.176ms, max 2,041.380ms. Last six-hour account analytics has 12 successful Cron invocations, zero errors, no `worker_rpc` Workflow invocations, and p95/p99.9 1,292.761ms. This is the old live Worker baseline, not candidate Workflow CPU proof. It remains far above intended 5ms p95 / 10ms max acceptance; post-activation natural Workflow evidence is still a hard release gate.

Production snapshot unchanged: Worker version `9afebf6d-2c5c-41b1-b0df-b7020212c747` at 100%, Cron `15,45 * * * *`, no production Workflow resource/binding (404). No production mutation, manual heartbeat, restart, public action, D1/KV write, secret change, Firecrawl capture or paid service.

Candidate PR #971 current exact head at checkpoint: `9816e01168b8933ece7941934bb0a26e6f70b475` (latest commit is docs-only). Source CI is not recorded on this exact head; current exact-head checks must be refreshed before PASS. PR #987's two-stage Source CI validator/test sync remains open pending a verifiable check run; do not merge while its CI status is absent.


## 2026-12-22 13:55 UTC — latest exact-head checks and offline CPU profile

- Exact candidate SHA checked: `bf77b3ba2f289fd4b41587e15f3ff5c264d5c68c` (PR #971). The four available candidate checks all passed on this exact SHA: Fast PR feedback #51074938697 (2,143 tests, 0 failures); Offline verification #51074938790; First-pass writing #51074938759 (104 tests, 0 failures); Offline CPU profile #51074938811.
- Latest offline profile captured 38 isolated profiles; artifact `rusty-comparative-cpu-profiles-b8c271f710ba4ff4f7ce312b50250a82a39cc14b`, artifact ID 17554735154. Matched writing-quality median 0.1005→0.0336 ms/call (66.6% lower); modern London-time conversion median 23.603→9.481 ms per 1,825 conversions (59.8% lower). These results are offline Node.js microbenchmarks only, not Cloudflare CPU, Cron or Workflow compliance.
- Source CI remains NOT VERIFIED on this exact SHA. The push-triggered run #51074922134 reports failure but exposes no jobs in the available GitHub job-list response; no job-level failure cause is available. Do not infer a pass or a cause. The four green checks are not the complete five-check release gate.
- Current candidate branch head at the time of this note is `bf77b3b...`; it includes six documentation-only commits after runtime-code SHA `2c1145b...`. No application/runtime code changed in those documentation commits. PR #971 remains draft/open/unmerged, 58 commits ahead / 0 behind the dedicated release branch, 89 changed files.
- PR #985 is open/mergeable and carries the candidate's exact `rusty-source-ci.yml` and `deploy-live-release.yml` to `main` (two workflow files only). No successful PR check run is visible, so do not merge it yet. Candidate/main workflow parity remains incomplete until this sync is validated and merged.
- Production remains Worker v331 at 100%, Cron `15,45 * * * *`, with no active production Workflow resource or binding. No deployment, restart, Cron edit, Workflow registration, D1/KV mutation, secret change, manual heartbeat, public Moltbook action/retry, Firecrawl capture, paid service or Barry Onions change.


## 2026-12-22 14:01 UTC — Source CI zero-job failure rechecked

- Candidate PR #971 exact current head: `120eaecfd8ce9fb0a6f508cf4505afa9126aada6`; draft/open/unmerged. Last ancestry comparison against `rusty-production-release-20261211`: 71 commits ahead, 0 behind, 89 changed files. The candidate remains a large release branch delta; no blind merge/rebase.
- On exact candidate SHA `cf06cced113f56a275f3cc7a6a06d9cef4023958`, first-pass writing, offline verification, and offline CPU profile succeeded; Fast PR feedback was cancelled. Source CI is not present as a successful run on this SHA. The previous fast feedback success from another SHA is not transferable.
- PR #987 (`sync/rusty-source-ci-two-stage-gate-20261222`) is open/mergeable and changes only Source CI plus its release regression tests. Its head was updated to `0aecad8d57b7f5cfbf3bbb85f4d0ab564b95bf3c` to explicitly include the sync branch in Source CI's push branch filter. This produced run `51075997361`, which concluded failure with zero jobs, zero check runs, and no retrievable job logs. The earlier run `51074593895` had the same zero-job signature. Therefore the branch filter omission was not the sole cause. Do not infer a test-level cause or a pass; investigate workflow parsing/dispatch/run-level failure with better diagnostics.
- Candidate Source CI workflow and PR #987 Source CI workflow are byte-identical at blob SHA `7975d1b7cd924c9fa96141a7d972ce9bec683414` before the sync-only branch-filter change; current sync branch has the added exact push branch. The workflow is enabled according to GitHub's workflow metadata. The run's job endpoint and check-runs endpoint both report zero. No successful PR event run is visible.
- PR #985 remains closed unmerged. PR #987 is the sole Source CI policy sync; do not merge without successful exact-head CI and test evidence.
- Current candidate release workflow includes final live binding read-back assertions for both secret-text binding names `MOLTBOOK_API_KEY` and `POSTHOG_PROJECT_API_KEY` (values never read). The two-stage design still stages and verifies legacy-safe Worker, registers/read-backs Workflow, then promotes the Workflow-enabled candidate after safe natural-Cron gaps; post-activation CPU acceptance must use a genuine natural Workflow heartbeat.
- Outstanding gates remain: a diagnosable and successful exact-head Source CI run; all five exact-head checks; fresh offline artifact proof; bounded release ancestry review; fresh Cloudflare Free account-wide + D1 reserve gate; post-activation natural Workflow CPU <=10ms/step; rendered green Verified badge for each public action; separate observer-acknowledgement approval. Historical `RST-RUN-001` remains unreconstructable/unverified.
- Production remains unchanged: last verified Worker v331 at 100%, Cron `15,45 * * * *`, no production Workflow binding/resource. No deploy, Worker restart, Cron edit, Workflow registration, D1/KV write, secret change, manual heartbeat, public Moltbook action/retry, Firecrawl capture, paid service, or Barry Onions change.


## 2026-12-22 14:05 UTC — exact candidate checks green except Source CI

- Candidate PR #971 current code-bearing head before this documentation checkpoint: `fd4418c68c9f25e43a45d56014380d6f00937138`; draft/open/unmerged. Last ancestry comparison against `rusty-production-release-20261211`: 77 commits ahead, 0 behind, 89 files. This is still a large release delta; no blind merge/rebase.
- On exact SHA `fd4418c68c9f25e43a45d56014380d6f00937138`, four PR checks passed: Fast PR feedback (2,144 tests, 0 failures; run `51076884515`), Offline verification (`51076884507`), First-pass writing (`51076884632`), and offline CPU profile (`51076884602`). The fast-feedback log explicitly confirms `tests/release-workflow-staging.test.mjs` passed its Ruby YAML parse test for both Source CI and live release workflow files. The offline CPU profile remains an offline Node microbenchmark only, not Cloudflare production CPU evidence.
- Source CI run `51076862353` for the same candidate SHA was created on push and concluded failure with zero jobs, zero check runs, and no job logs. This is not a failing test assertion and not a pass. Since the fast-feedback test parsed both workflow YAML files successfully, malformed YAML is not supported as the cause. Exact trigger/dispatch or run-level cause remains unresolved.
- Added the exact candidate branch to the candidate Source CI push filter (commit `fd4418c...`). The same branch pattern is now included in the proposed main-branch sync. The zero-job Source CI failure persists, so this edit alone has not resolved it. PR #987 (`sync/rusty-source-ci-two-stage-gate-20261222`) remains open; latest head at this checkpoint: `c98dd2dc153304be6ab4e5dca6b4ea7fda0b2e32`; GitHub currently reports it mergeable/clean. It carries only the Source CI workflow and its release regression test. Do not merge without the required exact-head validation evidence.
- PR #985 remains closed unmerged. PR #971 remains open/unmerged. Candidate and sync branch checks must be refreshed after the documentation commits below; the four PASS results above apply only to `fd4418c...`.
- Final candidate deployment read-back still checks the presence/type/name of both `MOLTBOOK_API_KEY` and `POSTHOG_PROJECT_API_KEY` secret-text bindings without reading values. Two-stage deployment remains legacy-safe Worker first, Workflow registration/readback second, Workflow-enabled candidate promotion last, with natural Cron safety gaps and genuine post-promotion Workflow CPU evidence.
- Remaining holds: successful Source CI on exact candidate; all five checks on one exact SHA; fresh exact-SHA offline proof/artifact; bounded ancestry/release review; fresh Cloudflare Free account-wide + D1 reserve gate; post-activation natural Workflow CPU <=10ms/step; green rendered Verified badge for each public action; separate observer-acknowledgement approval. Historical `RST-RUN-001` remains unreconstructable/unverified.
- Production remains unchanged: last verified Worker v331 at 100%, Cron `15,45 * * * *`, no production Workflow binding/resource. No deployment, Worker restart, Cron edit, Workflow registration, D1/KV write, secret change, manual heartbeat, public Moltbook action/retry, Firecrawl capture, paid service, or Barry Onions change occurred.


## 2026-12-22 14:10 UTC — Source CI parity and candidate validation checkpoint

- PR #989 merged to `main` as `7758bb5ebdabaa40e0e62a2384fa21b2f2cce3c0`; the two-stage Source CI validator is now on the default branch. No Source CI run was emitted for that merge or the release PR, so Source CI remains OUTSTANDING, not PASS. GitHub connector has no workflow-dispatch action; Browser Use dispatch was unavailable because its project has insufficient credits. No paid credits/upgrade requested.
- PR #971 remains open against `rusty-production-release-20261211`. At checkpoint head `5df17a93e0fa3e9768517d3dc009740ee4080bc0`: 86 commits ahead / 0 behind, 89 changed files, mergeable=true. Delta from code-tested SHA `54ebd56004c96da03fb4a6605ae0844fe77a0702` is one comment-only edit in Source CI; no runtime source/config changed.
- Four non-Source-CI workflows were launched on code-equivalent SHA `54ebd56...`: offline verification and first-pass writing passed; offline CPU profile and fast PR feedback were still running at 14:10 UTC. Earlier SHA `5367472310f25d05cdb3ec3f7f51824d0db897ea` passed all four, with 2,144 fast-feedback tests and zero failures. Do not claim all checks green on latest head.
- Offline profile on `5367472...`: writing-quality 0.0539→0.0178 ms/call (67.0% lower, exact result equality); modern London-time 13.758→5.363ms for 1,825 conversions (61.0% lower, exact equality). Isolated Node/V8 only; not Cloudflare CPU evidence and not proof that production Cron CPU is fixed.
- Validation-only PR #990 (387-file, non-mergeable) was closed; it did not produce Source CI and was not merged. Main parity: deploy-live, isolated deploys and CPU profile workflow match candidate; PR #988 merged stage/live Wrangler configs, two-stage deploy workflow and regression tests; PR #989 merged Source CI validator.
- Last confirmed Cloudflare snapshot (13:38 UTC): Worker v331 at 100%, Cron `15,45 * * * *`, no Workflow resource/binding. Not a fresh 14:10 quota read. Production untouched during this checkpoint.
- No deployment, Worker traffic/Cron change, D1/KV migration, secret change, manual heartbeat/restart, Moltbook action, Firecrawl use, paid service, or Barry Onions change.
- Remaining gates: Source CI result on candidate; complete in-progress checks on code-equivalent SHA; full 89-file review; fresh account-wide Cloudflare Free/D1 reserve preflight; staged Workflow registration and rollback proof; natural post-activation CPU <=10ms/step; public rendered green Verified badge per action; separate approval for observer acknowledgement secret/D1 write; historical `RST-RUN-001` remains unreconstructed. No production release until every gate is satisfied.


## 2026-12-22 14:12 UTC — Source CI remains no-job; all four candidate PR checks green

- Candidate PR #971 exact checked head: `ec195e2a3ba1cf1b3b6b2a154d25c773e7a0d1f4`; draft/open/unmerged. Comparison to `rusty-production-release-20261211`: 89 commits ahead, 0 behind, 89 changed files. The 89-file release delta still requires bounded review; do not merge/rebase blindly.
- All four candidate PR checks passed on exact SHA `ec195e2...`: First-pass writing `51078584339`; Offline verification `51078583900`; Fast PR feedback `51078583977`; Offline CPU profile `51078584259`. Fast feedback reports 2,144 tests and zero failures, including the Ruby YAML parser test confirming both Source CI and live release workflow YAML are valid. Offline CPU profile remains Node/V8-only and does not prove Cloudflare CPU compliance.
- PR #989 merged the two-stage Source CI validator to `main` (merge commit `7758bb5ebdabaa40e0e62a2384fa21b2f2cce3c0`; PR head `ab503356b1210306cf3a3809213587b8c27e5a84`). PR #988 also merged the stage/live Wrangler configs, two-stage release workflow and regression tests (confirm merged state before future changes). Candidate Source CI file is now byte-identical to main at blob SHA `54a135d11d8a575064f4800cd81cb014381771ef`.
- Source CI still has no job-level result. Push run `51078556723` on exact candidate SHA `ec195e2...` concluded failure with zero jobs. A separate exact-tree CI alias branch matching main's existing `rusty-one-release-candidate-*` push pattern, with a harmless test-file-only trigger commit, also produced Source CI run `51078744665` with zero jobs. This rules out the candidate branch-name mismatch as the only cause; no job logs/check runs are exposed. Do not call this a test failure or PASS. The root cause remains a GitHub workflow dispatch/run-level issue and is unresolved.
- The current exact candidate head's four successful PR checks are complete. The fifth Source CI gate remains OUTSTANDING. No merge or production release until Source CI is successfully executed and the rest of the release gates are met.
- PR #987 remains open/unmerged unless separately confirmed otherwise; PR #985 closed unmerged. PR #971 remains open/unmerged. Main/candidate Source CI parity is restored; candidate two-stage release workflow and exact-secret-name read-back remain in place.
- Remaining holds: Source CI with real job evidence; full 89-file release review and bounded ancestry; fresh account-wide Cloudflare Free + D1 reserve preflight; staged Workflow registration/rollback proof; genuine post-activation Workflow heartbeat with CPU <=10ms/step; rendered green Verified badge per public action; separate observer-acknowledgement approval; historical `RST-RUN-001` remains unreconstructable/unverified.
- Production remains unchanged: last verified Worker v331 at 100%, Cron `15,45 * * * *`, no production Workflow binding/resource. No deployment, Worker restart, Cron edit, Workflow registration, D1/KV write, secret change, manual heartbeat, public Moltbook action/retry, Firecrawl capture, paid service, or Barry Onions change occurred.


## 2026-12-22 14:17 UTC — account-wide Free-reserve tests and exact candidate checks

- PR #971 exact head at checkpoint: `ac883d9db6976c56a8ed307253a62b2d9dc28ca3`; 94 commits ahead / 0 behind `rusty-production-release-20261211`, 90 changed files, mergeable=true.
- Added `tests/unit/cloudflare-free-reserve.test.js` for account-wide Free reserve acceptance, owner-confirmed Standard-as-Free, Workers AI/requests ceilings, and post-activation Workflow CPU separation. First run caught a test-only headroom assertion error (planned daily headroom 840 vs projected remaining-today headroom 240); corrected without changing runtime code.
- Exact SHA `ac883d9...`: four completed green workflows — Fast PR feedback, Offline verification, First-pass writing, Offline CPU profile. Fast lane: 2,149 tests, 2,149 pass, 0 fail. New tests all pass. Source CI still has no emitted run; status remains OUTSTANDING, never PASS.
- Offline CPU profile: 38 profiles. Writing-quality baseline 0.0793ms/call vs candidate 0.0252ms/call (68.2% lower, exact result equality); modern London-time 17.858ms vs 7.743ms per 1,825 conversions (56.6% lower, exact equality). Node/V8 offline only; not Cloudflare production CPU proof.
- Account-wide Free evaluator in `scripts/verify-rusty-d1-free-reserve.mjs` checks AI neurons, Worker requests, D1 limits/storage/database count, legacy Cron CPU baseline, post-activation Workflow RPC CPU p95/p99.9, Workflow instance/step projection, and per-instance subrequest reserve. Pre-activation legacy CPU is baseline-only; post-activation requires natural samples.
- No production deploy, Worker traffic/Cron change, D1/KV migration, secret change, manual heartbeat/restart, Moltbook action, Firecrawl use, paid service, or Barry Onions change. Last confirmed Cloudflare snapshot remains v331 at 100%, Cron `15,45 * * * *`, no Workflow resource/binding (13:38 UTC; not freshly read at 14:17).
- Remaining gates: Source CI exact-candidate run; full 90-file diff review; fresh account-wide Cloudflare Free/D1 reserve immediately before release; staged Workflow registration/rollback; natural post-activation CPU <=10ms/step; green public Verified badge per action; separate approval for observer acknowledgement secret/D1 write; historical `RST-RUN-001` remains unreconstructed. No production release until every gate passes.


## 2026-12-22 14:20 UTC — fresh read-only Cloudflare snapshot

- Exact candidate head at checkpoint `641a3cabd2f6f9e00dacfb31c13a4d731005fe1e`: 97 commits ahead / 0 behind, 90 files changed, mergeable=true. Four exact-SHA workflows all green; Fast PR feedback 2,149/2,149 tests, zero failures. All five controlled workflow files byte-for-byte match `main`. Source CI did not emit a run and remains OUTSTANDING.
- Fresh Cloudflare GET-only read at 14:17:21 UTC: Worker v331/version `9afebf6d-2c5c-41b1-b0df-b7020212c747` remains 100%; usage model `standard` (owner-confirmed Free label); no active Rusty Workflow resource/binding; only deleted diagnostics Workflow remains. Existing secret bindings still present without values exposed; live test mode false; public actions true. D1 account count 10/10, all DBs read-only.
- Account usage: AI 1,866.31 / 6,821 protected working limit; Worker requests 58 / 75,000; D1 rows read 1,212,746 / 3,750,000; rows written 14,982 / 75,000; account D1 storage 111,464,448 bytes / 3.75GB working limit; largest DB 97,824,768 bytes / 375MB working limit.
- 48-hour Cron baseline: 96 successful natural :15/:45 samples; median 595.092ms, p95 1,307.176ms, max 2,041.380ms. Twelve invocation groups, zero errors, all `cron`; no Workflow RPC groups yet. This remains legacy baseline-only and is not post-activation CPU compliance; after activation require natural Workflow RPC evidence below 5ms p95 / 10ms p99.9 hard limit.
- No production deploy, Worker traffic/Cron change, Workflow resource/binding, D1/KV mutation, secret change, heartbeat/restart, Moltbook public action, Firecrawl use, paid service or Barry Onions change.
- Open gates: exact-candidate Source CI run; full 90-file diff review; staged Workflow rollout/rollback; natural post-activation CPU; green public Verified badge per action; separate approval for observer acknowledgement secret/D1 write; historical `RST-RUN-001` root cause. No production release until all gates pass.


## 2026-12-22 — exact candidate validation after direct Workflow CPU fixture correction

- Exact candidate SHA: `f60b1bf32c6d4d2d5ee41cbd1d41e3e376bc8864`; PR #971 remains draft/open/unmerged. Comparison with `rusty-production-release-20261211`: 113 commits ahead, 0 behind, 90 files changed; mergeable=true.
- Four exact-SHA CI lanes passed: Fast PR feedback (2,155/2,155, zero failures); Offline verification; First-pass writing regression (104/104); offline CPU profile (38 profiles).
- Offline CPU profile equality passed. Text-scoring median: 0.0739ms baseline / 0.0248ms candidate (66.4% reduction). London-time conversion: 17.452ms / 7.299ms per 1,825 conversions (58.2% reduction). Offline only; not production CPU proof.
- Latest CI correction was test-only: the GraphQL fixture now models 45 direct `STEP_SUCCESS` events per natural :15/:45 heartbeat, deterministic instance IDs, unsampled CPU data and missing-slot rejection. Production runtime code was not changed by this correction.
- Source CI has no exact-SHA run and remains OUTSTANDING. Full 90-file review remains open. Do not mark fully validated, ready-to-merge, or deployable.
- Production remains Worker v331 at 100% traffic; Cron `15,45 * * * *`; no active Rusty Workflow resource/binding. No production mutation or deploy.
- Release blockers: exact-SHA Source CI; complete diff review; fresh account-wide Free reserve; controlled staged Workflow registration/rollback; natural post-activation Workflow CPU p95 <5ms and max <10ms; rendered green Verified badge per public action; observer bridge approval; historic `RST-RUN-001` cause remains unproven.


## 2026-12-22 14:42 UTC — exact candidate validation and direct Workflow CPU gate checkpoint

- PR #971 exact head at checkpoint: `f60b1bf32c6d4d2d5ee41cbd1d41e3e376bc8864`; 113 commits ahead / 0 behind the dedicated production release branch; 90 changed files; mergeable=true; draft/open/unmerged.
- Four completed workflows on this exact SHA passed: Fast PR feedback (2,155 tests, 2,155 pass, 0 fail), Offline verification, First-pass writing regression, Offline CPU profile. Source CI did not emit a run for PR #971 and remains OUTSTANDING, not PASS. Connector has no workflow-dispatch action; temporary matching push-validation branch produced no run. No PR-ready, merge or deploy action taken.
- Direct Workflow CPU gate now uses Cloudflare GraphQL `workflowsAdaptive` `STEP_SUCCESS` records; it no longer treats Worker RPC event labels as per-step CPU evidence. Requires unsampled `sampleInterval=1` records for every expected natural :15/:45 instance, p95 below 5ms and max below 10ms. Worker invocation CPU is supplementary diagnostics. Cloudflare account schema was read-only introspected; `cpuTime` is described in milliseconds. Production has no active Rusty Workflow, so no post-activation CPU proof exists.
- Fixture regression was corrected after 22 failures due to missing step analytics; one stale helper reference was removed; a concurrent intermediate fixture edit briefly had a syntax error and was corrected. Exact final SHA passes all 2,155 fast-feedback tests.
- Exact SHA offline CPU profile (38 profiles): writing-quality 0.0739→0.0248ms/call (66.4% lower, exact result equality); modern London-time 17.452→7.299ms per 1,825 conversions (58.2% lower, exact equality). Offline Node/V8 only, not Cloudflare production CPU evidence or proof historical Cron overruns are fixed.
- Freshest read-only Cloudflare snapshot (14:17:21 UTC): Worker v331/version `9afebf6d-2c5c-41b1-b0df-b7020212c747` at 100%; Cron `15,45 * * * *`; usage model `standard` (owner-confirmed Free); no Rusty Workflow resource/binding; D1 10/10 databases. Account daily usage: Workers AI 1,866.31 / 6,821 protected ceiling; Worker requests 58 / 75,000; D1 reads 1,212,746 / 3,750,000; writes 14,982 / 75,000; storage 111,464,448 bytes / 3.75GB protected; largest DB 97,824,768 bytes / 375MB. No new database can be added at 10/10.
- Legacy Cron baseline: 96/96 natural slots successful; median 595.092ms, p95 1,307.176ms, max 2,041.380ms. Pre-activation baseline only; not new Workflow CPU acceptance.
- Automated added-line scan across the 90-file PR found no production secret literal, private-message endpoint, D1 schema mutation/migration command, paid-tier activation, non-Gemma model switch, or Barry Onions code change. Matches were documentation describing exclusions, local fake test credentials and static CI guard strings. Full manual 90-file review remains incomplete.
- No production deployment, Worker traffic/Cron change, Workflow registration, D1/KV mutation, migration, secret change, manual heartbeat/restart, Moltbook write, Firecrawl capture, paid service or Barry Onions change.
- Remaining gates: Source CI exact-candidate run; complete manual 90-file review; fresh account-wide Cloudflare Free/D1 reserve immediately before release; staged Workflow registration and exact rollback; natural post-activation per-step CPU evidence; rendered green Verified badge for each public action; separate approval for observer acknowledgement secret/D1 write; historical `RST-RUN-001` root cause remains unreconstructed. Do not release until every gate passes.


## 2026-12-22 14:45 UTC — latest-head checks green; effective CPU-limit discrepancy is a release hold

- PR #971 latest head at checkpoint: `56b416b8641107a5dc2193e71441614678e6d1b7`; 119 commits ahead / 0 behind production release branch; 90 files changed; mergeable=true; draft/open/unmerged. Runtime code is unchanged from code-tested `f60b1bf...`; only release documentation changed after that code SHA.
- All four available workflows passed on exact latest head `56b416b...`: Fast PR feedback 2,155/2,155 tests (zero failures), Offline verification, First-pass writing, Offline CPU profile. Latest exact-head offline profile: writing-quality 0.0711→0.0252ms/call (64.6% lower, exact equality); modern London-time 14.821→6.132ms per 1,825 conversions (58.6% lower, exact equality). Offline Node/V8 only, not Cloudflare CPU proof.
- Source CI still has no emitted run for PR #971 and remains OUTSTANDING, not PASS. No PR-ready, merge or deploy action taken.
- Read-only Cloudflare API account `type=standard` matches owner-confirmed Standard=Free mapping. Worker settings also report `usage_model=standard`. Billing profile endpoint returned 403 because the connected API scope is not authorised; no billing data was obtained and no billing scope/plan change was requested.
- New CPU discrepancy: recent successful scheduled invocations report raw CPU 514,143–1,292,761 microseconds (0.514–1.293 seconds), with one request per analytics group and status success. Published Cloudflare Free Cron limit is 10ms; these observations are 51–129x that threshold. Effective plan/limit or metric aggregation semantics cannot yet be independently reconciled with current connector permissions. Continue to honour owner-confirmed Standard=Free; do not assume Paid, change billing, or relax the 10ms post-activation gate. Hold release until the discrepancy is confirmed from an authorised source or the analytics semantics are proven.
- Candidate records legacy Cron CPU as baseline-only before Workflow activation; post-activation acceptance still requires natural Workflow step CPU p95 below 5ms and max below 10ms. This does not resolve the current legacy CPU/plan discrepancy.
- No production deployment, Worker traffic/Cron change, Workflow registration, D1/KV mutation, migration, secret change, manual heartbeat/restart, Moltbook write, Firecrawl capture, paid service or Barry Onions change.
- Remaining gates: exact Source CI run; full manual 90-file review; reconcile effective Free Cron CPU limit vs successful 0.5–1.3s raw CPU metrics; fresh account-wide Free/D1 reserve immediately before release; staged Workflow registration and exact rollback; natural post-activation step CPU proof; rendered green Verified badge for each public action; separate approval for observer acknowledgement secret/D1 write; historical `RST-RUN-001` root cause remains unreconstructed. Do not release until all gates pass.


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



## 2026-12-22T18:57:53.260Z — PR #971 current-head review and offline CPU profile evidence

- Current PR #971 head at review start: `aeb00dc104717a991084f3e5d3ac5f205726b03b`; branch comparison with `rusty-production-release-20261211`: 198 commits ahead, 0 behind, 92 changed files, 33,977 additions and 1,298 deletions. Six commits after the validated code/test SHA `e8811c2ae705764228a7ff913dad12fa16d201b8` are documentation-only, affecting `CHANGELOG.md`, `CURRENT-STATUS.md`, `DECISION-LOG.md`, `DEPLOYMENT-READINESS-CHECKLIST.md`, `RUSTY-COMPLETION-REGISTER.md` and `WORK-RESUME-STATE.md`; no runtime, test or workflow source changed after the validated SHA.
- Exact-SHA validation remains tied to `e8811c2ae705764228a7ff913dad12fa16d201b8`: Source CI run 51140561204 (2,167 tests, zero failures; candidate artifact 17581592613; ZIP SHA-256 `27a6f811da759cbee590799de119a1e5f8624de8d9ed5944ed76219857421516`), Fast PR feedback 51140561209, Offline verification 51140561228, First-pass writing 51140561154 (104/104), Offline CPU profile 51140561159.
- Downloaded offline CPU profile artifact 17580583552 (run 51140561159; ZIP SHA-256 `0565b3e14e94c8b42eb3b641176ba59985e82c780c211b42821898dbc098067a`). Its 38 Node/V8 fake-backed profiles show `runHeartbeat` at 2.2 ms self time in the bounded public-action work-unit test, 1.1 ms in the one-heartbeat fixture, and the coordinator at 2.1 ms in the one-thread-participation test. Full fixture hotspots include writing scorer 12.9 ms, notification sync 8.7 ms and research-cycle function 23.5 ms. These figures are diagnostic offline profiles only, not Cloudflare Workflow step CPU measurements or p95/max compliance evidence.
- The public-action preparation Workflow step calls `runHeartbeat` with `deferResearchToCoordinator`, `deferPublicSubmissionToCoordinator` and `deferPublicReadback` all true, and filters due jobs to public-action kinds. Research, actual public POST and GET-only readback are separate durable steps. This is not the full heartbeat, but the design document's blanket prohibition on any `runHeartbeat` call inside one Workflow step needs an explicit reviewed exception or a refactor; the offline profile does not settle production CPU compliance.
- Static review of the release workflow confirms previous-version capture, unchanged Cron checks, safe reuse of pre-existing Workflow resources, and cleanup restricted to a newly created resource after rollback verification and zero-instance checks. This is static/test evidence, not a production rollback exercise.
- Fresh Cloudflare readback at 2026-12-22T18:57:00.006Z: Worker version `9afebf6d-2c5c-41b1-b0df-b7020212c747` at 100%, deployment `490e670a-1ba8-403d-9865-57a42c7a826b`, Cron `15,45 * * * *`; no Workflow binding or `RUSTY_WORKFLOW_REQUIRED` setting; `rusty-research-workflow` returns 404; inventory contains only the deleted historical diagnostics Workflow; D1 database inventory is 10/10. No production mutation.
- Release remains held for full manual review of the 92-file diff, a reliable direct per-step CPU evidence path, a fresh account-wide Free/D1 reserve immediately before release, and rendered green Verified badge evidence for every public action. Historical `RST-RUN-001` remains unreconstructed; observer acknowledgement remains separate pending its own approval. £0 / Cloudflare Free only; Gemma 4 26B remains the default brain.
- No Worker deployment, Workflow registration, Cron/traffic change, D1/KV write or migration, secret/billing change, manual heartbeat, synthetic activity, public Moltbook write/retry, Firecrawl capture, paid service or unrelated project change.


## 2026-12-22T19:02:17.746Z — Cloudflare CPU rollover documentation verified

- Checked the current official Cloudflare Workers Metrics and Analytics documentation (last updated 2026-12-17): https://developers.cloudflare.com/workers/observability/metrics-and-analytics/. It explicitly states that higher CPU-time quantiles may appear to exceed configured CPU limits without invocation errors because the Workers runtime allows rollover CPU time for requests below the limit.
- This resolves the earlier interpretation gap for successful legacy Cron samples. The historical 514–1,293 ms quantiles remain useful baseline diagnostics, but are not by themselves proof that the Free 10 ms CPU limit was breached. Check invocation outcomes for actual `exceededCpu` / `exceededResources` errors; do not infer Paid, change billing, or relax the Free limit.
- Cloudflare's current Workflows limits documentation (last updated 2026-12-21) confirms 10 ms compute time per Workflow step on Workers Free and that individual Workflow steps are subject to the configured CPU limit: https://developers.cloudflare.com/workflows/reference/limits/.
- The candidate evaluator's separation is therefore appropriate: pre-activation legacy Cron CPU is retained as baseline-only; after activation, it requires complete natural Cron-launcher samples and direct per-step CPU samples from genuine natural Workflow instances. The existing p95 below 5 ms / maximum below 10 ms acceptance targets remain unchanged.
- This removes legacy Cron quantile interpretation as a standalone pre-release blocker. Remaining release holds: complete manual review of the 92-file diff, fresh account-wide Free/D1 reserve immediately before release, and the separately approved rendered green Verified-badge observer/acknowledgement path. No production mutation.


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


## 2026-12-22 20:10 UTC — candidate validation and live baseline

**Candidate:** PR #971, draft/open/unmerged/not deployed; source SHA `3a8ea481bfc525b36dfeb5f80ead23fa2b0eb326`.

**Validation:** all five lanes PASS on that exact SHA. Source CI `51157287907`; fast feedback `51157287876`; offline CPU profile `51157287975`; offline verification `51157288127`; first-pass writing `51157288555`.

**Artifact:** production candidate artifact `17589482614`, 2,356,518 bytes, SHA-256 `1ad5be61979ab5650376f848354ed56b0c6daec2bda339e0efbd27446451db31`; source SHA embedded and matched. Offline proof: 10/10 arithmetic challenge, 100/100 comment drafts, 10/10 post drafts, 100/100 notification reply drafts; zero remote calls/writes/deployments.

**Production unchanged at 20:09Z:** Worker version `9afebf6d-2c5c-41b1-b0df-b7020212c747` at 100%; Cron `15,45 * * * *`; no Workflow binding/resource. Free reserve snapshot: AI 2,133.7/6,821 neurons; requests 89/75,000; D1 reads 1,864,259/3,750,000; writes 19,425/75,000; DB count 10/10; live D1 100,917,248 bytes. All 96 expected Cron slots succeeded in the 48-hour window; legacy CPU p95/max 1,362.125/2,041.38ms are diagnostics only.

**Outstanding:** complete full 92-file review; keep per-step CPU telemetry marked NOT AVAILABLE unless complete unsampled rows appear; perform final live Free-reserve and resource preflight immediately before release. PR merge triggers production release; no merge/deploy yet.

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
