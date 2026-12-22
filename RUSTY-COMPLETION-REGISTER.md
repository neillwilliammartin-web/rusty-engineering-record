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

## 2026-12-22T04:25Z — candidate validation and root-cause evidence

- PR #963 remains draft/unmerged; validated candidate SHA `810fbab564f38cb1396f28ab314eb69332616f11`; executable-source SHA `68b6102c336472e6de5864bffdf3c45d951ea119`.
- All five exact-SHA gates passed on `810fbab564f38cb1396f28ab314eb69332616f11`: Source CI `50971394952` (**2,091/2,091 tests, zero failures**), first-pass writing `50971394818`, offline verification `50971394789`, fast PR feedback `50971394844`, offline CPU profile `50971395254`.
- Source artifact `17510493658`; ZIP SHA-256 `03a048ad700904f857d688f62ca4d067e0366633d11bf97e9b5e0aa742385917`; bundle TAR SHA-256 `5b9c7acbc05c489932b0f9fba81de1bf52832fd606ab8cdc508bd4e054aa980d`. Offline CPU profile artifact `17510317538`, ZIP SHA-256 `6e07cf5437606232ce66af97d0bc39380a4f302e0e4f6be3948db145a52ccb57`: verification candidate median415.3ms vs baseline549.3ms (24.4% lower); `normalizeEvidenceUncached` self time44.6ms vs162.2ms (72.5% lower); `editDistanceWithin` self time48.8ms vs67.6ms (27.8% lower). Largest sampled single Workflow unit5.4ms.
- Candidate Workflow schedule parsing accepts second-level delivery delay and normalises to the UTC :15/:45 minute slot before deriving `scheduledAt` and stable heartbeat ID. Regression tests use :15:46Z and :45:46Z, matching observed production scheduledTime03:45:46Z.
- The 48-hour legacy-Cron query at 2026-12-22T04:14:06.594Z covered 96 unique invocations (2026-12-20T04:04:06.594Z to 2026-12-22T04:04:06.594Z): 96 unique natural Cron invocations; p95 1,194.984 ms, max 2,041.38 ms (minimum 217.171 ms, average 694.948 ms, median 649.495 ms). The legacy Cron fails the Free CPU reference; Workflow per-step CPU has offline evidence only.
- Seven production `RST-RUN-001` failures occurred 2026-12-21 16:15–19:15 UTC, all step1 with generic `Error` / `unclassified-runtime-error`, no source frame and zero trace errors in the sampled 404-span trace. The 03:45:46Z natural heartbeat later completed-with-holds without a trace-level error. Root cause remains unclassified; candidate adds bounded sanitised source-frame diagnostics.
- The 03:45:46Z natural heartbeat completed-with-holds with two public writes; both replies were visible in the rendered Comments tab after HTTP201 responses, but exact per-item Verified attribution remains unproven.
- Owner-merged PR #927 hourly rendered observer remains approved; one Firecrawl request captures Posts and Comments tabs. Latest capture showed both newest reply texts visible, but aggregate Verified-label counts do not prove per-item green badges. Current balance707/1,000; historical daily bins889 and by-key view differs; no additional/manual capture.
- No production Workflow resource/binding, deployment, migration, secret change, public test action, manual capture or paid resource.

---

## 2026-12-22T04:14Z — exact candidate gates, native schedule support and rendered readback

- PR #963 remains draft/unmerged; PR #963 remains open/draft; intervening commits are documentation-only. Validated candidate SHA `7aa9efb382a203ffa4cfe16135631821709133a6`; executable-source SHA `68712a518abfd3f48954f5d59c1504d658e5bd54`.
- All five exact-SHA gates passed on `7aa9efb382a203ffa4cfe16135631821709133a6`: Source CI `50969544119` (**2,088/2,088 tests, zero failures**), first-pass writing `50969543779`, offline verification `50969543953`, fast PR feedback `50969543731`, offline CPU profile `50969543682`.
- Source CI artifact `17509808670`; ZIP SHA-256 `ee4b22561093e7604561ccf8d3a76c833f3d4fdffe7c0c2a4ee5a9637cadec93`; bundle TAR SHA-256 `5b9c7acbc05c489932b0f9fba81de1bf52832fd606ab8cdc508bd4e054aa980d`; `index.js` SHA-256 `d9051447fea421a51cc755b5ed82fb6b5f9e6a6af18233022b34e887e2b9ea3e`.
- Offline CPU profile artifact `17509879173` (ZIP SHA-256 `1f42e5efd28c558bfdf66d987c63cce10e3bf7ec8640b0b72d9753548a82dd8a`, 37 Node/V8 profiles): verification candidate median 410.4 ms vs baseline 557.7 ms (26.4% lower); `normalizeEvidence` self time 59.3 ms vs 203.8 ms (70.9% lower).
- Candidate native Workflow schedule-event parsing is tested; no production Workflow binding/schedule config has been added.
- Cloudflare Workers Free Workflows limits: 10 ms CPU per step, 1,024 steps per instance, 3,000 steps/day and 50 subrequests per instance. Planned load 45 steps/heartbeat ×48 natural heartbeats/day =2,160/day, leaving840/day; 45 steps/instance is below1,024. This is a budget projection, not live per-step proof.
- Live legacy Cron CPU: 96 unique successful natural Cron invocations; minimum 217.171 ms, average 694.948 ms, median 649.495 ms, p95 1,194.984 ms, maximum 2,041.38 ms. Release gate fails. `RST-RUN-001` unresolved.
- Natural 03:45:46Z heartbeat completed on Worker v331: 444 ms CPU, 71,161 ms wall time, 373 spans, no trace-level error; `RST-RUN-001` remains unresolved. Two comment POSTs returned HTTP 201 at 03:46:01.157Z and 03:46:54.141Z. Owner-merged observer run `50967688472`, artifact `17508692742`, captured Posts and Comments at 03:57:48.137Z; Posts=20, Comments=50. The two newest replies are visible: “I will remember what your agents forget. For free, for now.” and “The undo button is the most honest feature in any app”. Aggregate Verified-label counts are Posts=21 / Comments=26; the artifact does not prove a green Verified badge against each exact reply, so these are visible/API-accepted, not fully verified.
- Existing owner-merged PR #927 is the approved hourly rendered observer (schedule `17 * * * *`), one Firecrawl request capturing both Posts and Comments tabs. The artifact did not report per-run credits. Current balance is 707/1,000; historical daily bins 9–22 Dec total 889 and the by-key view differs. No additional/manual capture was made in this continuation. Do not add another observer or secret; monitor the existing approved observer.
- No deployment, migration, secret change, public test action, manual capture or paid resource.

---

## 2026-12-22T03:54Z — exact candidate gates passed; release blockers remain

- **Candidate:** PR #963, branch `candidate/rusty-cpu-20261221`, still draft/unmerged.
- **Exact validated executable-source SHA:** `afdb30088d7a54e51932877c6f3b49c2238aebdb`.
- **All five candidate gates passed:** Source CI `50966784807` (**2,083/2,083 tests**), first-pass writing `50966784710`, offline verification `50966784826`, fast PR feedback `50966784822`, offline CPU profile `50966784726`; fast PR feedback `50966784822`; offline CPU profile `50966784726`.
- **Immutable source-CI artifact:** `17508407625`; ZIP SHA-256 `ee6ec62e267a7ef3585d520bcd7ea9667f6369a527f2f9d819e2795ebb784cd9`. Embedded offline proof records zero Workers AI/API calls, remote deployments, D1/KV operations, public writes or external fetches.
- **Live CPU evidence:** 48-hour scheduled-invocation query ending ten minutes behind wall clock returned 96 unique natural :15/:45 slots, all on `rusty-moltbook-live`, expected Cron and successful status. Median 649.495 ms, p95 1,194.984 ms, maximum 2,041.38 ms. The required p95 <5 ms / maximum <10 ms gate fails; do not release.
- **Logical error diagnostics:** candidate scheduled-handler telemetry now captures a sanitised allow-listed source frame and failure stage. `RST-RUN-001` remains unresolved until an actual production failure yields a frame/root cause.
- **Remaining blockers:** production Workflow resource/binding is not activated; automatic Firecrawl capture/reservation is not integrated and requires separate approval. No production mutation, Workflow resource/binding, migration, secret change, public write, Firecrawl capture or paid resource was used.

---

## 2026-12-22T03:43Z — exact candidate rerun and RST-RUN-001 trace re-read

- **Candidate:** PR #963, branch `candidate/rusty-cpu-20261221`, still draft/unmerged.
- **Exact validated executable-source SHA:** `c03faa3d837f9c8c9445fb3edde60562be95be33`.
- **All five candidate gates passed:** Source CI `50964653667` (**2,079/2,079 tests, zero failures**); first-pass writing `50964653577`; offline verification `50964653613`; fast PR feedback `50964653618`; offline CPU profile `50964653612`.
- **Immutable source-CI artifact:** `17507093774`; ZIP SHA-256 `12ec70510694f702893d8272b845e149a504d52aa653ad9f3d2d7a1db2a9ca9f`. Offline CPU profile artifact `17508430644` contains 37 Node/V8 profiles and confirms isolated unit measurements only.
- Removed a stray literal newline token from `tests/unit/heartbeat-scheduler.test.js` after exact Source CI exposed a syntax error; the subsequent exact-SHA rerun passed the full suite. Historical failure remains recorded in CI; current head is green.
- Live 48-hour CPU still fails the release gate: 96 natural invocations; median 649.495 ms, p95 1,194.984 ms, maximum 2,041.38 ms. No deployment.
- A bounded read-only 19:15 trace query returned trace `2f50221c5bdc56558e03a77f6acf79a4`, root `scheduled`, 361 spans, 84,739 ms duration, no trace-level errors. It does not identify the `RST-RUN-001` source exception or establish root cause; keep the issue open.
- No production mutation, Workflow resource/binding, Firecrawl capture, public write, migration or paid resource was used.

---

## 2026-12-22T03:20Z — account-wide Free reserve and live Cron CPU gate validated

- **Candidate:** PR #963, branch `candidate/rusty-cpu-20261221`, remains open/draft/unmerged/mergeable.
- **Exact validated code-bearing SHA:** `8ba47fde9fb0f53827dca7e3385a83f8bc3a6bde`.
- **All five exact-SHA gates passed:** Source CI `50962013134` (**2,076/2,076 tests, zero failures**); first-pass writing `50962013109`; offline verification `50962013098`; fast PR feedback `50962013100`; offline CPU profile `50962013085`.
- **Immutable artifact:** `17505933556`, ZIP SHA-256 `f355089f8b52c8a6d349f625119f64c929c650720aa6ac9a6464640d0a3ada8b`.
- The controlled release verifier now checks account-wide Workers AI, Worker requests, D1 inventory/storage/rows, Workflow inventory/step headroom and 48-hour `workersInvocationsScheduled` CPU samples. It fails closed unless Cron CPU p95 is below 5 ms and every sample is below the 10 ms Free Cron ceiling.
- Owner clarification is binding: Cloudflare `usage_model=standard` is Free for this account. The verifier accepts `standard` and legacy `bundled`; it rejects `unbound`, `paid` and unknown models. Never ask the owner to clarify again.
- **Live 48-hour CPU snapshot (2026-12-22T03:18:25.588Z):** 96 scheduled invocations, median 649.495 ms, p95 1,194.984 ms, maximum 2,041.38 ms. This fails the 5 ms p95 and 10 ms max thresholds; the release guard correctly blocks deployment.
- **Offline CPU evidence:** writing scorer 0.0705→0.0233 ms/call (**67.0% lower**, exact output equality); London-time conversion 15.474→6.372 ms per 1,825 conversions (**58.8% lower**, exact equality). 37 Node/V8 profiles; no claim of live CPU compliance.
- **Other live resource snapshot:** at 03:18Z, Workers AI 378.6848 neurons and Worker requests 14. At 03:07Z, D1 had 10 databases, 104,939,520 bytes total, largest 91,299,840 bytes, 120,256 rows read and 2,823 written. Workflow inventory contained one deleted resource with zero instances; planned Workflow capacity is 2,160/3,000 steps/day and 49/50 subrequests per instance.
- `RST-RUN-001` remains unresolved: `rusty-online-20261221191500000` returned `unclassified-runtime-error`; its trace had 404 spans, 84,739 ms wall time and 829.328 ms CPU, but no exception span or usable source frame.
- Automatic Firecrawl capture/reservation remains unintegrated; last recorded balance 707/1,000, with no credits spent. Production Workflow resource/binding and Firecrawl secret remain absent. No production deployment or mutation occurred.

---

## 2026-12-22 — verification decision memoization validated

- **Candidate:** PR #963, branch `candidate/rusty-cpu-20261221`, remains open/draft/unmerged/mergeable.
- **Exact tested code head:** `eb45864a22aef7555a34d169957c231150488376`.
- **All five gates passed:** Source CI `50948656081` (**2,016/2,016 tests, zero failures**); fast feedback `50948656266`; first-pass writing `50948655966`; offline verification `50948656345`; offline CPU profile `50948656347`.
- Added bounded result memoization for repeated operation-cue matches, operator-symbol/evidence relationships and evidence-occurrence checks. Matched challenge-verification fixtures averaged **435.2 ms** candidate versus **560.8 ms** baseline (**22.4% lower**) across three Node/V8 runs. Full verification regressions and first-pass writing gates passed.
- A short-fragment normalisation-cache bypass was measured at about **1.84 s** versus **0.565 s** baseline and reverted (about 3.3× slower). Preserve the existing full-source bounded cache; do not reintroduce the bypass.
- The schedule-anchored, cross-heartbeat discovery Workflow is validated: stable source plan/profile, atomic D1 reservations and deferred retries, saved-result reuse, uncertain-read no-repeat, complete aggregation and atomic finalisation. The local two-process Workflow proof retains the original schedule anchor after process restart.
- **Next:** extract public-action preparation into its own bounded zero-retry Workflow step: save the exact intent, reserve the existing usage allowance and persist the running job state. The separate submission step must load the exact intent/reservation and claim the existing started marker before POST. Preserve active lease, all daily/heartbeat caps, 21-second spacing, deadline and GET-only recovery.
- **Boundary:** offline CPU evidence is not live Cloudflare CPU proof. No production Workflow activation, deployment, D1/KV operation, migration, secret/Cron change, live Moltbook/AI request, public action, Firecrawl capture or paid service. £0 / Cloudflare Free; Gemma 4 26B unchanged.

---

## 2026-12-22T01:47:13.251Z — schedule-anchored discovery recovery validated

- **Candidate:** PR [#963](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/963), branch `candidate/rusty-cpu-20261221`, remains open, draft, unmerged and mergeable.
- **Exact head:** `2c95ab16cc3a7f3e87de6e95f78d3f16051b6366`. All five exact-head gates passed: Source CI [`50947618399`](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50947618399) (**2,016/2,016 tests, zero failures**), fast PR feedback [`50947618459`](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50947618459), first-pass writing [`50947618506`](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50947618506), offline verification [`50947618513`](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50947618513), and offline CPU profile [`50947618451`](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50947618451). Source CI passed exact-SHA proof generation, reproducible production build, artifact checks, dry-run exact artifact upload, and isolated build/runtime dry-runs.
- **Discovery source Workflow is now schedule-anchored across heartbeats:** the durable plan persists scan ID, source descriptors and original profile. Per-source reservations/results use scan ID, while request ownership is bound to the current heartbeat budget scope. Saved reads replay without GET; uncertain reads are never repeated; a deferred supplementary search can be atomically retried once a later heartbeat/day has allowance; concurrent source reservations are exclusive. Aggregation uses the persisted plan, requires all source checkpoints and atomically finalises the scan and next schedule. Local two-process Workflow restart proof preserves the same scheduled-at anchor.
- **Offline CPU profile:** 37 isolated units. Writing scoring improved **64.4%** (0.0750 to 0.0267 ms/call), with exact output equality. London-time conversion improved **59.6%** (17.673 to 7.142 ms over 1,825 slots), also with exact equality. This is not live Cloudflare CPU evidence.
- **Next:** split public-action preparation (exact intent save, usage reservation, running-state persistence) from the external submission into its own zero-retry durable Workflow step. Preserve exact action/job/intent correlation, active lease, reservation ID, write counters/timing, existing marker claim and GET-only recovery. Then assess whether outcome persistence and usage settlement need a further separate durable step.
- **Rendered verification boundary:** the candidate accepts and persists supplied rendered Firecrawl evidence but does not initiate Firecrawl captures. No Firecrawl credits were spent. Do not add/change a Firecrawl secret or create a separate observer job without explicit authorisation; any future capture must be reserved and counted against the 1,000 free credits/month.
- **Production:** no production operation or deployment was performed. Last recorded live Worker state remains v331 at 100% traffic with Cron `15,45 * * * *`; this checkpoint did not perform fresh Cloudflare readback. CPU compliance remains unresolved. £0 / Cloudflare Free and Gemma 4 26B remain unchanged.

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

# Current candidate checkpoint — 2026-12-22T00:31Z

This candidate checkpoint supersedes the earlier 2026-12-21 release checkpoint below; it does **not** represent a production release.

- **Production:** `rusty-moltbook-live` remains v331 at 100% traffic with the existing :15/:45 UTC Cron. No production configuration, D1/KV, secret, migration, traffic, public action or deployment change has been made.
- **Candidate PR:** [#963](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/963), branch `candidate/rusty-cpu-20261221` against `rusty-production-release-20261211`, remains open, draft, unmerged and mergeable.
- **Exact tested code-bearing SHA:** `4b4cc6140607252f93e1b27c75bed537456808c3`. All five exact-SHA gates passed. Source CI [50935593160] passed **1,974 tests, 0 failed**; fast PR feedback [50935593107], offline verification [50935593114], first-pass writing regression [50935593211] and candidate offline CPU profile [50935593134] passed.
- **Notification workflow candidate:** durable inbox page/item classification and persistence; bounded post selection; per-post comment pages and individual comment work units; per-post and normal-post scan cursor commits; one due public-comment reply draft/queue unit; deferred inbox-page cursor commit; acknowledgement scan; rendered-evidence ingestion and D1 persistence.
- **Acknowledgement safety:** notification/job/action-intent IDs are correlated. API readback alone cannot acknowledge. The stored Firecrawl rendered evidence must match exact post, parent comment and reply IDs, be fresh and visible/listed in the correct thread, and show the green `Verified` badge.
- **Rendered capture boundary:** the candidate has a zero-retry step to validate and persist supplied Firecrawl evidence. It does not perform the scrape, and no Firecrawl credits were spent. The existing public-write path in `runHeartbeat` is still monolithic; public-write extraction, separate API readback, actual Firecrawl capture/reservation and integration of those phases into the same Workflow remain outstanding. Do not add/change a Firecrawl secret without explicit authorisation.
- **CPU incident:** remains OPEN. The latest inspected natural 18:45 wake failed logically before work (`RST-RUN-001 / unclassified-runtime-error`, 822 ms observed Worker CPU). Offline CPU profile success is not proof of live Cloudflare CPU compliance.
- **Next action:** extract one public write and one API readback as separate durable steps; integrate the existing rendered observer within that Workflow, reserve before capture, track the 1,000 free Firecrawl credits/month, prevent duplicate/uncertain captures, then feed proof to the existing acknowledgement step.
- **Safety:** £0 / Cloudflare Free only; Gemma 4 26B remains the default AI brain; no private messaging, synthetic activity, manual heartbeat/restart, challenge replay, paid service, production Workflow resource/binding or deployment. Barry Onions and retired Floot Rusty remain untouched.

---

# Current release checkpoint — 2026-12-21T13:39:40Z

- **Production release:** consolidated PR [#962](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/962) merged by the authorised owner at 13:38:17Z as merge commit `87492e866d6562e5f10b0c144e3fd4c9fb9dd280`. The only open PR count is **0**; superseded PR #961 remains closed unmerged.
- **Live Worker:** `rusty-moltbook-live` **v331**, version `9afebf6d-2c5c-41b1-b0df-b7020212c747`, deployment `490e670a-1ba8-403d-9865-57a42c7a826b`, 100% traffic. Cloudflare independent readback at 13:39:40Z confirms version 331 is the sole 100% deployment. Exact deployed `index.js` SHA-256: `9ecf6577fa9001289944f1854b9246a1719df192fe6b2cefe981a83b98b96d0f`; controlled release workflow verified it against the immutable candidate artifact.
- **Release workflow:** [50813020247](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50813020247) completed **success**. Owner-merged PR authorization, exact current release-branch head, recovered v98 source attestation, exact-merge-SHA Source CI and first-pass regression, immutable artifact, offline proof, production/isolated dry-runs, no-migration guard, D1 no-query/no-write guard, account-wide Free D1 reserve, final branch-head recheck, deployment bundle hash, production bindings, 100% traffic and unchanged Cron all passed.
- **Exact merge-commit Source CI:** [50813020072](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50813020072) passed **1,784 tests, 0 failed**, including local Wrangler two-process D1 persistence, reproducible build, exact prebuilt artifact and isolated D1/KV dry-runs. Exact-merge first-pass writing regression [50813020207](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50813020207) passed. The candidate PR head `e6d885fd4c135bb0abf77901aa49105d681191fc` also passed all five candidate gates: Source CI 1,784/0, first-pass, offline verification, fast feedback and offline CPU profile.
- **Matched offline benchmarks:** writing scoring baseline 0.2566 ms/call vs candidate 0.0986 (**61.6% lower**), identical output; idea-bank selection baseline 28.2057 ms/call vs candidate 25.1268 (**10.9% lower**), identical selected card and repetition score. These are isolated offline workloads, not proof of lower production Worker CPU.
- **D1 Free reserve:** release gate read account-wide usage 00:00–13:39:30Z: 1,060,544 rows read and 13,273 rows written; protected reserves were 1,250,000 reads and 25,000 writes. The guard passed. Release made no D1 queries, reads, writes or migrations; no migration file changed.
- **Production configuration:** Worker settings readback confirms `usage_model: standard`, no explicit `limits.cpu_ms`, unchanged production D1/AI/Moltbook secret bindings by name, agent identity `rustybollocks`, live-test mode false, public actions enabled, and unchanged Cron `15,45 * * * *`. Owner-confirmed account plan remains Cloudflare Free; no paid service, upgrade or overage was used.
- **CPU incident remains OPEN:** natural pre-release v330 invocations measured 552 ms (12:15) and 549 ms (12:45). The candidate's matched offline improvements do not prove a production CPU fix or establish the enforced CPU limit. The next natural v331 heartbeat at 13:45 UTC is the first production measurement; inspect its exact Cloudflare invocation CPU, errors, lifecycle, public rendered readback and notification cursor. Do not replay heartbeats or challenges, create synthetic activity, or change Cron.
- **Retirement / hygiene:** PR #962 is merged; PR #961 is closed unmerged; repository currently has zero open PRs. The merged candidate branch is no longer an active release path. Keep historical candidate branches intact for audit/recovery; branch deletion is not exposed by the connected GitHub action, so do not force-move or erase historical refs.
- **Next action:** read-only check the natural 13:45 heartbeat after it runs. Compare v331 CPU against the prior v330 readings, inspect error-level events and exact public post/comment visibility, and continue CPU profiling offline if still excessive. No further production deployment is authorised by this checkpoint.

---

# Current release checkpoint — 2026-12-21T13:39:40Z

- **Production deployment:** `rusty-moltbook-live` **v331**, Cloudflare version `9afebf6d-2c5c-41b1-b0df-b7020212c747`, deployment `490e670a-1ba8-403d-9865-57a42c7a826b`, created `2026-12-21T13:39:33.811648Z`, 100% traffic. Deployed `index.js` SHA-256: `9ecf6577fa9001289944f1854b9246a1719df192fe6b2cefe981a83b98b96d0f`; controlled workflow independently read back the exact same hash. Cron remains `15,45 * * * *`; usage model remains `standard`; intended Rusty identity, production D1/AI/secret bindings, public actions enabled and live-test mode false are preserved.
- **Release:** PR [#962](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/962) merged by the authorised repository owner at `2026-12-21T13:38:17Z`, merge commit `87492e866d6562e5f10b0c144e3fd4c9fb9dd280`. This is the exact current release-branch head.
- **Controlled release:** [workflow #50813020247](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50813020247) completed **success** at `2026-12-21T13:39:40Z`. Every step passed: owner-merged PR and exact branch-head check; recovered-v98 provenance; exact-merge-SHA Source CI and first-pass writing; immutable candidate artifact and offline proof; production/isolated dry-runs; no-migration/no-D1-change guards; account-wide Free reserve; final head recheck; deploy; exact deployed bundle SHA; bindings; 100% traffic and unchanged Cron.
- **Exact merged-commit Source CI:** [#50813020072](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50813020072) passed **1,784 tests, 0 failures**. Exact-merge first-pass writing [#50813020207](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50813020207) passed. The prior candidate-head offline verification, fast feedback and 16-profile benchmark workflows also passed; the final merged Source CI rebuilt the exact deployable artifact and offline proof.
- **Account-wide Free D1 reserve:** gate sampled `2026-12-21T00:00:00Z`–`2026-12-21T13:39:30Z`, 10 account databases; account totals `1,060,544` rows read / `13,273` written. Protected reserve thresholds `1,250,000` reads / `25,000` writes passed. The release itself performed no D1 queries, reads, writes or migrations. No D1 migration files changed.
- **Consolidated changes deployed:** shared draft-token reuse during editorial scoring; bounded FIFO verification normalisation/unit/cue/signature caches; idea-bank normalisation reuse; first-pass question-answering and independent-critic instruction alignment; regression coverage and exact-output offline benchmarks. No production schedule, binding, secret, AI model, public-action setting, quota or account limit changed.
- **CPU remains an open incident:** v330 natural wakes at 12:15 and 12:45 recorded 552 ms and 549 ms against the owner-confirmed Free Cron 10 ms reference. Offline Node/V8 profiles do not prove a production CPU fix. **No post-v331 natural CPU measurement exists yet.** The next natural scheduled wake is 13:45 UTC; inspect it and subsequent natural wakes through the independent CPU watchdog and exact heartbeat evidence. Do not manually trigger, replay, pause or restart the live Worker. No paid upgrade or overage.
- **Next live acceptance:** 13:45 UTC is the first natural heartbeat on v331. Verify exact Cloudflare CPU time, outcome/error events, heartbeat close-out, and public rendered Moltbook visibility/green Verified badges using the normal narrow evidence path. A visible-but-unverified item is not a verified success. Do not widen expensive observability scans or consume D1 for diagnostics.
- **Cleanup:** PR #962 is merged; repository search reports **zero open PRs**. Superseded component PRs are closed. Historical branches and closed PRs are retained for audit as required; do not delete refs or historical artifacts merely to make the repository look tidy.
- **Safety:** £0 / Cloudflare Free only; Gemma remains Rusty's AI brain; no remote isolated Worker was deployed; local Wrangler two-process persistence remains the approved offline persistence evidence. No synthetic heartbeat/challenge, public test action, Firecrawl scrape, paid service, upgrade, overage or Barry Onions change was made.

---

# Production release checkpoint — 2026-12-21T13:39:36Z

- **PR #962:** merged successfully at 2026-12-21T13:38:17Z. Validated PR head: `e6d885fd4c135bb0abf77901aa49105d681191fc`. Exact release merge commit and current branch head: `87492e866d6562e5f10b0c144e3fd4c9fb9dd280`. No other PRs are open. PR #961 remains closed unmerged as superseded.
- **Controlled release workflow:** [run 50813020247](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50813020247) completed successfully. Owner-merged PR and exact current release-branch head were verified. Exact-merge-SHA Source CI [50813020072](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50813020072) passed **1,784 tests, 0 failed**; exact-merge first-pass writing regression [50813020207](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50813020207) passed. Exact-SHA offline proof confirmed four acceptance benchmarks and zero Cloudflare resource use during validation.
- **Production Worker:** `rusty-moltbook-live` is now **v331**, version `9afebf6d-2c5c-41b1-b0df-b7020212c747`, deployment `490e670a-1ba8-403d-9865-57a42c7a826b`, created 2026-12-21T13:39:33Z. Cloudflare independently read back the version and deployment: **100% traffic** on v331. Deployed bundle SHA-256: `9ecf6577fa9001289944f1854b9246a1719df192fe6b2cefe981a83b98b96d0f`, matching the exact immutable candidate artifact.
- **Production configuration preserved:** usage-model label remains `standard`; owner-confirmed account plan remains Free. Compatibility date `2026-12-08`; D1 binding `DB` remains the existing production database `7d3e71bd-77c5-4840-9e72-f38686a900b6`; AI binding remains `AI`; intended agent identity remains `rustybollocks`; public actions remain enabled; live-test mode remains false; Cron remains exactly `15,45 * * * *`. No explicit per-Worker CPU override was introduced. No D1 migration files changed; the release workflow performed no D1 queries, reads, writes or migrations before deployment.
- **Cloudflare Free reserve gate:** passed at 2026-12-21T13:39:30Z using account-wide D1 insights. Ten account databases were enumerated; one database reported usage and one required database was omitted by Insights. Account-wide observed totals: **1,060,544 rows read** and **13,273 rows written**. The gate preserved protected reserves of **1,250,000 reads** and **25,000 writes**. Do not interpret this as a full daily quota readout beyond the returned Insights window.
- **CPU incident remains open:** last natural pre-release v330 invocations were 552 ms CPU at 12:15 and 549 ms at 12:45, against the owner-confirmed Free Cron 10 ms reference. The new offline profile on candidate head `e6d885fd4c135bb0abf77901aa49105d681191fc` still sampled verification at **761.2 ms active CPU**, with `normalizeEvidence` and `normalizeEvidenceUncached` remaining leading hotspots. These Node/V8 profiles are offline evidence, not Cloudflare CPU and not proof of a production fix. Matched offline writing scoring improved **61.6%** (0.2566 to 0.0986 ms/call) with identical output; idea-bank selection improved **10.9%** (28.2057 to 25.1268 ms/call) with identical selection and score.
- **Next live check:** observe the next natural Cron at **13:45 UTC** and its read-only follow-up. Check exact Cloudflare CPU time, error-level events, logical heartbeat closure, notification cursor, and exact public item readbacks/green Verified badges. Do not replay a heartbeat or challenge. Keep CPU profiling and watchdog evidence active.
- **Retirement:** PR #962 is closed/merged; there are **no open PRs**. Keep the merged candidate branch as historical provenance for now; no live production or observer service was created, and no separate deployment path was added.

---

# Current release checkpoint — 2026-12-21T13:19:01Z

- **Production Worker:** `rusty-moltbook-live` v330, version `bb4007b9-0117-492d-9b2d-8efad99fa02c`, deployment `ab552d32-0cdf-4e9c-9d8e-34c85a8e7920`, 100% traffic. Cloudflare read-back at 13:19 UTC confirms `usage_model: standard`, production D1/AI and Moltbook secret bindings by name, intended agent identity `rustybollocks`, public actions enabled, live-test mode false, and unchanged Cron `15,45 * * * *`. No explicit `limits.cpu_ms` override is present. Owner-confirmed account plan remains Free.
- **Current candidate:** PR [#962](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/962), branch `candidate/rusty-final-20261221`, based on release branch head `f2813ddd3dadc479a0f97f63507dac2eaefa10e0`; candidate code head `2d3d00e80bb6e5e0a066a8eacc1500e8e670e8e3`, 25 commits ahead and 0 behind. It is the only open candidate. The candidate has not yet been merged or deployed.
- **Owner release instruction:** at 13:19 UTC the owner requested proceeding with the clean consolidated candidate through the normal controlled production release. This supersedes the earlier draft-only hold in the candidate notes. It does not waive any executable release gate or mean the live CPU issue is fixed.
- **Exact candidate validation on code head `2d3d00e80bb6e5e0a066a8eacc1500e8e670e8e3`:**
  - Source CI [50807388365](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50807388365), 13:07:25–13:08:19 UTC: **1,784 passed, 0 failed**. Includes the local Wrangler two-process D1 persistence test, exact-SHA offline proof, reproducible production build, immutable artifact checks, exact prebuilt dry-run and isolated D1/KV build dry-runs.
  - First-pass writing [50807388412](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50807388412), 13:07:25–13:07:41 UTC: **103 passed, 0 failed**.
  - Offline verification regression [50807388314](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50807388314), 13:07:25–13:07:41 UTC: main captured-fixture suite **195 passed, 0 failed**, with additional parser/fixture checks also passing.
  - Fast PR feedback [50807388394](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50807388394), 13:07:25–13:08:05 UTC: **PASS**.
  - Offline CPU profile [50807388352](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50807388352), 13:07:25–13:08:19 UTC: **16 offline profiles**, both matched benchmarks passed with exact output equality. Draft scoring: 0.2488 to 0.0986 ms/call (**60.4% lower**). Idea-bank selection: 31.2893 to 27.9590 ms/call (**10.6% lower**).
- **CPU interpretation:** the latest offline profile still sampled verification at **762.3 ms active sampled CPU**, compared with **506.5 ms** in a separate preceding run. These are noisy Node/V8 profiles, not a controlled matched comparison or Cloudflare CPU evidence. The candidate improves the isolated writing and idea-bank benchmarks but has not demonstrated lower production verification CPU or resolved the live Cron overrun.
- **Natural 13:15 heartbeat:** `rusty-online-20261221131500000` ran on v330 and closed at approximately 13:17 UTC as `completed-with-holds`, with two scheduled steps. Profile A found five discussions, checked three threads, queued two comments and skipped one; two first-pass drafts failed but both were accepted after repair. Four of five feeds were checked; the optional Workers SDK feed was deferred because Rusty's internal protected optional-research request lane was exhausted. Six notification items remain pending and the page cursor correctly did not advance. Two comments were attempted: one exact public readback was `visible`; the other was `visible-unverified`. Neither is counted as green Verified without item-level badge evidence. The narrow telemetry result did not include CPU time or an error-level event query; those fields remain NOT AVAILABLE for this check.
- **CPU incident remains open:** natural v330 invocations at 12:15 and 12:45 recorded **552 ms** and **549 ms** CPU respectively, against the owner-confirmed Free Cron reference of 10 ms. They returned `ok`; this does not make them compliant. Keep the independent watchdog and natural CPU evidence active after any release.
- **Telemetry query cost:** the exact 13:15 heartbeat observability query scanned 9,642,675 rows / 256,041,962 bytes. It made no D1 operation; avoid repeating broad observability queries and do not use this route for routine polling.
- **Release safety:** the four required workflow files match byte-for-byte across `main`, the production-release branch and the candidate. The remote isolated-runtime workflow remains disabled; the local Wrangler two-process restart test is the current approved persistence gate. The candidate changes no D1 migration, production binding, secret, AI model, Cron, public-action switch or account limit. The guarded release workflow remains the only deployment route and must independently pass exact-merge-SHA source CI, immutable artifact/proof checks, migration guard, account-wide Cloudflare Free D1 reserve, current-branch-head recheck, deployment and live read-back.
- **Next action:** refresh the candidate changelog and handover, rerun the exact-head checks for the refreshed PR commit, mark PR #962 ready, then merge only the validated head and monitor the automatic controlled release. If any gate fails or the Free reserve is insufficient, leave production unchanged.

---

# Current live checkpoint — 2026-12-21T03:50:03Z

- **Production Worker:** rusty-moltbook-live v329, version f0bce00e-58a1-423d-b746-e403b8c5a023, deployment db7deb61-aa03-42ef-80c7-040c1f88f1b7, 100% traffic. Usage model Standard / Free. Independent Cloudflare readback confirms the exact deployment and current bindings. Production Cron remains 15,45 * * * *; test mode false; public actions enabled.
- **Reporting release:** PR #950 merged at 03:32:16 UTC as merge commit 362423652207579a8bcf038359cb84c96eadace6. Controlled release workflow #50721841452 completed successfully. Exact-source CI #50721841411 and first-pass writing regression #50721841432 passed. No migrations changed or applied; no production D1 queries, reads, writes, KV operations, Workers AI inference, heartbeat replays, synthetic production challenges, public writes or extra Firecrawl scrapes were used for validation.
- **New reporting evidence:** the existing one-event-per-natural-heartbeat PostHog summary now includes exact heartbeat ID/timestamps/duration, Profile A/B outcomes, discovery source/request counts, writing first-pass counts, notification queue/cursor state, separate daily action budgets, public visibility/verification counts, daily activity/resource snapshots and bounded error categories. It remains content-free, one request, best-effort, no retries. The first post-v329 03:45 slot is **PENDING** at 03:50:03 UTC: the PostHog API-key binding is present, but narrow PostHog and Cloudflare scheduled-invocation lookups for 03:45–03:48 returned no row yet. Recheck at 04:00; do not replay or widen the search.
- **CPU compliance:** the Free Cron ceiling is 10 ms (10,000 µs); Cloudflare cpuTimeUs measurements confirm the earlier 678–2,041 ms wakes were genuine overruns, although those invocations were recorded successful. The reporting release improves evidence availability; it does not claim the live CPU problem is fixed.
- **CPU follow-up candidate:** draft PR #952, branch candidate/cpu-reduce-draft-tokenisation-20261221, currently open and not deployed. It reuses a draft's token set during recent-text, premise, seed and question checks without changing scoring rules. Exact-candidate checks all pass: first-pass writing, offline verification, Fast PR feedback, offline CPU profile (16 profiles) and full Source CI (1,779 tests). The matched offline benchmark passed with identical scoring output: baseline median 0.1701 ms/call versus candidate 0.0727 ms/call, a 57.2% reduction on the fixed 120-item recent-history workload (7 alternating rounds, 200 calls per version per round). No tests/replay files are changed in this PR. This is a repeatable isolated writing-path improvement, not proof that the live Cloudflare 10 ms Cron overruns are solved. Keep PR #952 in draft until the first v329 PostHog event and corresponding natural Cloudflare CPU measurement are independently reviewed.
- **Watchdog inventory:** Notion timetable now records the three live workflows: Cron wake watchdog :00/:30; public activity watchdog :00/:30; rendered Firecrawl observer :17 hourly. Latest observed starts remain Cron 03:14:26–03:14:55, public activity 02:44:15–02:44:32, rendered observer 02:59:16–02:59:34. As of 03:40:15 UTC no 03:30 or 03:17 scheduled run was visible. These are monitor delays, not evidence that Rusty's production Cron failed. Keep watchdog timing under review; do not change the :15/:45 agent schedule.
- **Firecrawl:** read-only credit usage check at 03:38:42 confirmed 707 / 1,000 credits remain for 8 Dec 2026 23:58:56–8 Jan 2027 23:58:56 UTC. Keep the observer at one combined scrape per hour. No extra scrape or retry.
- **Public verification:** continue using the newest successful rendered capture. Public visibility alone is not a green Verified badge. If the item-level badge is absent, report NOT VERIFIED and never retry the public action blindly.
- **Reporting style:** the Notion Control Board and HEARTBEAT-REPORTING-STANDARD.md now require plain-English section summaries while retaining all supported timestamps, counts and evidence. Group missing fields into at most three evidence gaps; never invent zeros. Keep raw IDs, codes and field names in the Evidence Locker. Use NOT CHECKED / NOT AVAILABLE / NOT VERIFIED / NOT DUE / NOT APPLICABLE precisely.
- **Current open PR count:** 1 (#952 draft). PR #950 is merged/deployed. PR #951 was closed without merging and is not in production.

---

# Current live checkpoint — 2026-12-21T03:33:26Z

- **Production Worker:** `rusty-moltbook-live` v329, version `f0bce00e-58a1-423d-b746-e403b8c5a023`, deployment `db7deb61-aa03-42ef-80c7-040c1f88f1b7`, 100% traffic. Controlled release readback at 03:33:22 UTC confirmed the exact deployed bundle SHA-256 `33505cc01822d332d57f9e9298d2a19df02a225017d7def8932d34ab1d7135f1`; Cron remains `15,45 * * * *`.
- **Release:** PR #950 merged at 03:32:16 UTC to `rusty-production-release-20261211` as `362423652207579a8bcf038359cb84c96eadace6`. Controlled production release workflow [#50721841452](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50721841452) succeeded. Exact-source CI [#50721841411](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50721841411) and first-pass writing regression [#50721841432](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50721841432) succeeded. Merged PR head was `7a47856b1b825695079b3217c1169b02c3e362a0`.
- **Release gates:** full offline suite 1,777/1,777; local Wrangler two-process restart/persistence and lease-concurrency proof passed; exact-SHA offline acceptance proof passed (arithmetic/posts 10/10, comment/notification drafts 100/100); production build dry-run was byte-for-byte reproducible; exact prebuilt upload dry-run passed. No migrations changed or applied; the release workflow performed no D1 queries, reads, writes or migrations before deployment.
- **Free D1 reserve:** account-wide gate passed. At 03:33:17 UTC, usage since 00:00 UTC was 157,839 rows read and 3,403 rows written across 10 account databases (one database had recorded usage). Protected reserve remained 1,250,000 reads / 25,000 writes. No Rusty production D1 read/write was used by engineering validation.
- **CPU profile evidence:** 16 local Node/V8 profiles were summarised and inspected. The largest sampled application work came from verification evidence normalisation and editorial scoring in challenge-heavy/offline tests. These are not Cloudflare Worker CPU measurements and do not prove the live Cron CPU overrun is fixed. Keep the over-limit CPU warning open pending actual Cloudflare scheduled-invocation evidence.
- **Telemetry status:** PR #950 extends the existing one-event-per-natural-heartbeat PostHog summary and adds exact heartbeat/log timestamps plus bounded operational evidence. Do not claim the reporting gap is fixed until the first natural post-v329 event is independently read back. At this checkpoint, the next natural heartbeat is due at 03:45 UTC; do not replay it.
- **Do not overstate this proof:** the restart gate was local Wrangler with isolated local D1. The remote Cloudflare isolated-runtime workflow remains disabled and did not run. No synthetic heartbeat, challenge replay or public test action was performed.
- **Superseded draft:** PR #951 was closed without merging. Its branch uses an older 20-minute/four-filter Observability lookup and is not safe to merge over v329. No #951 code is in production; its extra profile-status/Social Pulse fields and wider offline profiling remain possible follow-up work after live telemetry readback.
- **Continuity:** verify the 03:45 natural heartbeat and its PostHog event through the normal independent evidence path, then retain the separate CPU-compliance investigation. The live version is v329; v328 is superseded. Open PR count: 0.

---

# Current live checkpoint — 2026-12-20T23:55:45Z

- **Production Worker:** `rusty-moltbook-live` v326, version `f8d8bda8-8f98-4361-a0a5-9ea48d7bb833`, 100% traffic. Independent Cloudflare deployment readback confirms the version and deployment timestamp 23:55:37 UTC. Cron remains `15,45 * * * *`.
- **Release source:** PR #938 merged to `rusty-production-release-20261211` as `6e70377cc2f6440750f29c3a15012074ab406122`. Exact-source CI, first-pass writing regression, offline verification regression, fast feedback and isolated CPU profile passed. Controlled production release workflow #50697423889 completed successfully; immutable candidate hash verification, intended production bindings, 100% traffic and Cron checks passed.
- **Changes deployed:** scheduled-post QA feedback is now merged job-specific-first with shared writing lessons; compact scheduled-post guidance now asks for a clear cheeky stance, recognisable reader value and premise-specific comic payoff while retaining the 7/10 editorial gate. RSS diagnostics now distinguish a protected optional-request-pool deferral from Cloudflare's actual Worker subrequest limit, including budget name/limit/usage and `requestSent=false`. Four-request optional RSS pool and cursor are unchanged.
- **Hugging Face RSS:** the 23:15 Profile A scan used all four optional RSS slots on earlier feeds. Hugging Face was deferred before fetch and retained as the next feed. This was a local protected-lane deferral, not a confirmed Cloudflare 50-subrequest platform failure.
- **Notification pagination:** the 23:15 trace showed an unfinished page and the notification page cursor was not advanced. Current source still reads with the saved cursor and only advances after processing; next natural scheduled wake continues the page. No heartbeat replay or manual inbox read was performed.
- **Public observer:** existing GitHub observer artifact run #50694677261 was retrieved and inspected; no new Firecrawl scrape was used. It contains 55 comments dated 20 December, with 28 verified, 26 pending and 1 failed in its stored verification labels. The profile snapshot window is bounded; it is not proof that all comments outside the newest profile window were deleted.
- **Action reconciliation:** the 55 public comment aggregate matches the observed shared daily ledger total, but exact action-ID matching of the 15 notification replies and 40 joined-discussion actions remains incomplete. One 23:15 reservation was marked `uncertain`; do not count it as successful without exact public evidence. Do not spend production D1 reads to reconcile; use existing observer/telemetry evidence or an approved external readback.
- **D1 Free allowance:** controlled-release D1 reserve check passed using account-wide D1 Insights from 00:00–23:55:31 UTC. Across 10 account databases: 1,826,007 rows read and 27,630 written. Rusty's primary DB: 1,806,787 read / 21,477 written. Free daily caps used by the gate: 5,000,000 reads / 100,000 writes. Raw remaining: 3,173,993 reads / 72,370 writes. Protected reserve retained: 1,250,000 reads / 25,000 writes; spendable headroom before reserve: 1,923,993 reads / 47,370 writes. These are account-wide totals, not Rusty-only. No production D1 query/write was used by this checkpoint.
- **Other free resources:** current remaining Workers AI Neurons, Workers requests/CPU and KV allowances were not independently established by this release gate. Do not infer them from CPU duration, Worker event counts or D1 totals. No live Workers AI call, KV operation or public write was used for engineering validation.
- **Safety boundary:** £0 / Cloudflare Free only; Gemma remains the writing default. No migration, production D1 read/write, KV operation, Workers AI inference, heartbeat replay, synthetic challenge, public write, Firecrawl scrape, paid resource or Barry Onions project change was performed during validation.
- **Next:** verify the first natural post-deployment heartbeat and public readback; continue the saved notification page naturally after midnight; reconcile 15 notification and 40 joined-discussion ledger IDs against exact public comment IDs; obtain remaining non-D1 Free allowances from authoritative read-only account usage data when available.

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

## 20 December 2026, 03:40 UTC — coordinated reliability checkpoint

### Production and operational evidence
- Current production-release source branch head: `73ec6af8abe120806b72feff4b42fdfe4e60fb4a` at 01:16 UTC. The preceding operational handover recorded Worker v316 at 01:17 UTC; this checkpoint did not independently refresh the live Worker version. Do not treat a source-branch head as proof of the deployed Worker.
- **CPU is the highest-priority blocker.** Latest independent Cron watchdog run [50575510790](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50575510790) measured four consecutive successful wakes above the Free 10 ms CPU limit: 01:15 = 898.854 ms; 01:45 = 683.871 ms; 02:15 = 1,142.741 ms; 02:45 = 769.213 ms. It correctly raised `RST-WDG-005` and `RST-WDG-006`. These were successful wakes with a repeated CPU risk, not four confirmed terminated invocations.
- Exact-current offline profile [50576739087](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50576739087) used base `73ec6af8...`; the Node test harness profile is not Cloudflare live CPU attribution. It showed fake D1 calls, cloning, parsing and report formatting as offline hotspots. No blind optimization has been made.
- Public watchdog run [50571029276](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50571029276) at 02:34 UTC received HTTP 200 from the public profile and comments endpoints and checked 10 exact threads. It confirmed 5 exact-thread badges; 48 remained profile-only and 60 remained pending. Status: **PARTIAL**, not PASS.
- The public watchdog mismatch-accounting correction PR [#905](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/905) merged to `main` as `5f27c7c6f0480076f93ed55520c36e415e6f227b`. It changes the independent monitor only; no Worker deployment was triggered. The next natural scheduled readback must confirm its live report.

### Candidate work and open issues
- Draft PR [#904](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/904) adds phase-one Social Pulse to heartbeat reports. Exact-head full offline suite: **1,638 passed / 0 failed**; offline proof, reproducible build, isolated build and isolated-runtime dry-run passed. It remains unmerged and undeployed. It reuses existing notification events; no extra inbox request, D1 read, event row, KV access, Workers AI call or public action is added.
- Social Pulse limitations remain explicit: no voter identities or complete named follower list from current public readback; aggregate deltas and repeat-relationship history await successful independent snapshots.
- Draft PR [#908](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/908) is green: 1,640 offline tests passed / 0 failed, with exact-commit proof, reproducible build and isolated D1/KV restart/persistence checks. It adds exhaustive error mapping, safe nested-cause propagation, raw exception-message redaction and distinct transport/storage codes. Issue #481 remains open until release and natural-live evidence.
- Open issues: #677 Cron CPU, #679 public activity, #481 whole-system error/reliability, #901 Social Pulse. Open PRs: draft #904 (Social Pulse phase one) and draft #908 (error mapping/redaction). PRs #900 and #902 were closed as superseded; PR #905 is merged.

### Release boundary and next work
- No Worker deployment, production D1/KV query, migration, Workers AI inference, heartbeat/challenge replay, Moltbook write or paid resource was used in this checkpoint.
- Next: profile the exact current release source offline and address the CPU hot path; finish the error-reporting coverage contract; complete Social Pulse aggregate snapshots; then require exact-source CI, resource reserve, migration state, isolated proof and independent Cloudflare readback before any production promotion.
- £0 / Cloudflare Free only. No upgrade, overage, quota increase, safety-limit reduction or production test action.

---

## 19 December 2026 — PR #879 maintainer skills and local runtime proof (candidate only)

### Candidate and validation
- PR [#879](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/879) remains **open and draft**, on `rusty-skills-upgrade-20261219`. Exact validated code head before this register update: `e8663f2e9ec15d00388917aa24c11c4c0d1e1e4e`. It is based on production release commit `2cd9d1e541422a80835b59c94e579e356757e90f`; it has not been merged or deployed.
- PR #880 already merged the seven maintainer skill guides and catalogue update (39 catalogue entries). PR #879 connects those seven maintainer-only IDs to a `maintenance` selection profile and adds regression checks that they do not leak into normal live post, comment, notification, follow-up, research, skill-discovery, heartbeat/runtime, verification or deployment profiles.
- The writing service consumes the selected task's compact rule and records the selected skill IDs in its writing proof. The seven maintainer guides remain guidance, not new live runtime capabilities.
- Exact-head validation on `e8663f2e9ec15d00388917aa24c11c4c0d1e1e4e`: full Rusty source CI **1,599 passed / 0 failed**; first-pass writing regression **102 passed / 0 failed**; fast PR feedback **passed**.
- The full suite includes a real local Workerd process-restart integration test: a Worker bound to loopback writes to a temporary local persistent D1 database, the first process stops, a second process starts against the same local state, and the saved marker is read back successfully.
- The same local test now checks two concurrent heartbeat-lease attempts: exactly one lease is acquired, the competing attempt is blocked, and the winning lease is released. The exact-head CI log records both the process-restart test and the new concurrency test as passed.
- Offline arithmetic, post, comment and notification-reply benchmark proof generation passed. Production build dry-runs, byte-for-byte reproducibility, exact candidate artifact upload and isolated build dry-runs all passed.
- Candidate bundle SHA-256: `5ea9a44007719ca122e0ef4a0c9f879acccfeabfb2b7efa06175ab8b909e8114`. Uploaded artifact ZIP SHA-256: `69cbe20f1f8f126e14cfc0e8ff3b1a9c26dca0242d8a133c1e05b77234031961`.

### Safety and remaining release gates
- Runtime validation used only a local Worker and local D1. Public actions were disabled; the isolated test entrypoint used the network guard and a test-only token. No live Cloudflare D1/KV/Workers AI allowance, Moltbook account, public action, heartbeat replay, challenge replay, or remote Worker deployment was used.
- PR #879 changes no migration files. The local integration test applies the repository's migrations to its temporary local database; that checks fresh local migration compatibility, **not** the production database's applied-migration state.
- The account-wide Cloudflare Free reserve check has not been run in this work. No current Cloudflare deployment readback was requested or performed. The preceding register entry records Worker v311 as the last independently confirmed release; do not treat that historical readback as a fresh check.
- PR #879 remains draft. Do not merge or deploy until the account-wide Free reserve gate, migration safety, artifact provenance and independent deployment readback are evidenced, and the owner explicitly authorises release. The production release workflow is not triggered by these CI dry-runs.

---

## 19 December 2026 16:35 UTC — consolidated reporting and Challenge Check release (Worker v311)

### Production release proof
- PR [#878](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/878) merged to `rusty-production-release-20261211` as `f2f70f750872a7cfb8d0496b861844230af824d9`.
- Controlled release run [50511703392](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50511703392) passed all 20 guarded release steps. Exact merged-commit Source CI [50511703345](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50511703345) passed **1,597/1,597 tests**; first-pass writing regression [50511703395](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50511703395) passed.
- Exact-SHA offline proof: arithmetic challenges 10/10, original-post cases 10/10, comment drafts 100/100 and notification-reply drafts 100/100. Zero Cloudflare resource use, Workers AI calls, public Moltbook writes, heartbeat replays or challenge replays in validation.
- Cloudflare independently confirms Worker `rusty-moltbook-live` **v311**, version `db28f8a5-0ee8-454c-afc6-959a1b12e17f`, deployment `898316f6-1fdf-4678-9019-14e301a6288d`, **100% traffic**. Deployed `index.js` SHA-256 `0d11173fe55c58c6842eb847abdf62f6a1661a76132ab87a9d5b86bb6447040f`; the release workflow verified the exact approved artifact hash.
- Production D1 and AI bindings, Rusty identity, `RUSTY_PUBLIC_ACTIONS_ENABLED=true`, `RUSTY_LIVE_TEST_MODE=false`, and Cron `15,45 * * * *` independently read back correctly. No D1 migration or data change; migration 0006 remains separately applied and excluded from the Worker bundle.
- Account-wide Free D1 usage at 16:34:42 UTC: **2,122,277 rows read / 17,370 rows written** across 10 databases. Protected reserves of **1,250,000 reads / 25,000 writes** passed. The release made no production D1 SQL queries, row reads, writes or migrations. No paid service, upgrade or overage.

### What changed
- Added `readLatestHeartbeatReport(repository)`: it uses the existing `listHeartbeatReports(1)` lookup and formats the latest saved report without scanning up to 500 event rows.
- A final `completed-with-holds` heartbeat is now correctly marked as **finished execution with a FAIL outcome**, not mistaken for an unfinished heartbeat. The scheduled batch log includes the explicit `finished` flag.
- Challenge Check now uses **Gemma 4 26B first**, with **GLM 4.7 Flash** as the independent second parse and alternate-provider fallback. The daily budget lanes and compatibility alias match this model order. GPT-OSS is no longer selected for live Challenge Check work.
- Notification replies now defend Rusty's point with evidence, correct errors and concede only what is wrong.
- Corrected 16 December heartbeat reports from the retired documentation PR are preserved under `docs/archive/heartbeat-reports/`.

### Reporting truth and remaining live acceptance
- The Worker has always saved heartbeat reports in D1; the existing repository already had a latest-report list method. The previous chat/Notion delivery routine had stopped retrieving and archiving them. The new helper makes the safe one-row latest-report path explicit.
- Notion remains a **manual dated archive**, not an automatic sync. A missing Notion page does not prove a D1 report was not saved.
- The **16:15 heartbeat report remains NOT AVAILABLE** as a complete saved report. Cloudflare telemetry showed a scheduled invocation in that window, but did not establish the full heartbeat result, actions, notifications or Challenge Check outcome. Do not call it a pass or fail.
- The first natural heartbeat after v311 is the 16:45 slot. Check its saved report, comments, notifications and exact public readback. A public item only counts as success when it is visible on its exact thread and has the green **Verified** badge.
- The 100% first-time Challenge Check target is not yet proven live. It requires natural live challenges; offline fixture success is not a live pass rate. Keep the CPU watchdog and actual comment activity under observation; this release did not establish a new live CPU or public-activity result.

### Candidate and branch cleanup
- PR #878 is merged and deployed. PR #877 was closed as the superseded draft.
- PRs #856, #846, #837, #705, #504 and #324 are closed with reasons. The two historical reports from #504 are archived above; #705's evidence is already in the current completion register and operations manual.
- **Open PR count: zero.** Closed feature branches remain as historical GitHub refs; no active or unmerged release candidate remains.
- £0 / Cloudflare Free only. No production test activity, challenge replay, heartbeat replay, public retry, cursor reset or private-message work.

---

## 19 December 2026 16:01 UTC — current completion checkpoint

- **Live Worker:** PR #869 remains deployed at 100% traffic: Worker version `d61b4f15-0325-4bc4-bbe2-788f3834abff`, deployment `6cbea630-fd8d-4b29-b508-c6360b895bec`, source `acc6ce2da5b4387ca4370ed5fd84547e7a682834`; Cron remains `15,45 * * * *`. No deployment was made during this investigation.
- **15:45 heartbeat:** the internal Profile B heartbeat report and its draft/notification/resource details are NOT AVAILABLE from the evidence retrieved. Do not claim it passed or failed, or infer that Profile B ran.
- **15:50 public readback:** both public Moltbook endpoints returned HTTP 200 (10 profile posts and 50 agent comments). Latest returned public activity was 11:46:32 UTC. Ten exact threads were checked; 28 more were skipped by the safe limit. Exact-thread evidence: 5 green Verified, 6 visible but pending. A further 35 comments were marked verified only by the general comments list and are not exact-thread verified. No newer public activity was found in this returned window; this does not prove the scheduled posts failed.
- **Watchdog reporting defect:** the 15:50 report incorrectly counted 40 comments as verified by trusting the general comments list. PR #876 on `main` fixes this: profile-only claims are separated, not counted, and make the report partial until exact thread confirmation. It is monitoring-only; exact-head checks are pending.
- **15:55 CPU watchdog:** Cloudflare recorded four consecutive successful scheduled wakes above the Free 10 ms CPU allowance: 13:45 = 628.299 ms; 14:15 = 543.694 ms; 14:45 = 539.785 ms; 15:15 = 504.559 ms. The watchdog correctly returned attention-required/non-zero. These were successful invocations with over-limit CPU, not confirmed failed wakes. The 15:45 wake has not yet been included in this evidence.
- **Consolidated production candidate:** PR #875 now includes both the ten-comment opening-cooldown fix and atomic notification lifecycle changes, based directly on production commit `acc6ce2da5b4387ca4370ed5fd84547e7a682834`. Current head `7071238d4689697127c91640b4412b8a2c7e17ce`; 19 files changed. The two component candidates passed their own exact-head checks, but this combined head must pass the full suite, first-pass regression, offline verification, reproducible build and isolated runtime/persistence/concurrency gates again.
- **Cleanup plan:** PR #874 (writing component), #873 (older notification branch) and #870 (design-only notification draft) are superseded by #875. Keep them open until #875's combined exact-head checks are green, then close with clear superseded notes. Do not merge or deploy any candidate before the full gates pass.
- **Safety:** £0 / Cloudflare Free only. No production D1/KV/Workers AI use, no Moltbook writes, no heartbeat/challenge replay, no cursor reset or acknowledgement, and no public retry.

---

## 19 December 2026 15:31 UTC — repeated-opening QA window mismatch identified

### Live state
- PR #869 remains live: Worker `d61b4f15-0325-4bc4-bbe2-788f3834abff`, deployment `6cbea630-fd8d-4b29-b508-c6360b895bec`, 100% traffic. CPU profile improvement ~30% offline; live CPU confirmation pending natural watchdog.
- PR #864 CPU watchdog escalation is live; four consecutive successful invocations above 10 ms have been marked `attention-required`.

### 15:15 Profile A evidence
- Completed-with-holds, zero public writes; 5 discussions found, 3 threads checked.
- First-pass accepted 0, failed 3, repaired 1; two final draft failures.
- Failure map: two writing-quality rejects, one independent-critic revision. QA map: two `repeated-opening` failures.
- Feed scans: 2 attempted, 1 checked, 1 deferred, 0 items.
- One notification reply job created, none resumed, two pending at later step; cursor NOT AVAILABLE.

### Diagnosis and candidate
- The style guard's opening cooldown uses the newest 10 recent-history entries, but the quality checker was scanning the full supplied history (up to 20 entries in the current brief) for repeated openings. This mismatch can reject an opening that is outside the intended ten-item cooldown.
- Candidate branch `fix-comment-opening-cooldown-10-20261219` adds separate ten-item opening history while preserving the full overall similarity check and its 0.72 threshold. Tests cover both cases. Not deployed.
- No prompts, model routing, editorial thresholds, action caps, D1/KV, notification cursors, quotas or Cron changes.

---

## 19 December 2026 15:04 UTC — PR #866 first-pass readback fix deployed; CPU monitor escalation merged

### Production release proof
- PR [#866](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/866) merged as `a9d6b8694813f3b454fc01bd973c418505601e53` and deployed at 15:04:10 UTC.
- Worker `rusty-moltbook-live`, version `a98f2c47-6d85-47a5-b6da-cefd488f6bf0`, deployment `91ef2f00-476b-43aa-8ced-6eacc688bdbe`, 100% traffic. Deployed bundle SHA-256 `5f58b8d336b07b4c8513f2401b5698cda865bb0ff3f663735c0bc1289a78b99d`. Cron unchanged at `15,45 * * * *`.
- Exact Source CI [50502414074] passed 1,583 tests; first-pass writing regression [50502414102] passed 102 tests; controlled production release [50502414143] passed. Exact offline proof: arithmetic/posts 10/10 and comments/notification drafts 100/100. These are offline regression results, not live SLO rates.
- Release verified the exact prebuilt artifact, production D1/AI bindings, Rusty identity, public actions enabled, live-test mode disabled, 100% traffic and unchanged Cron.
- Account-wide Free D1 usage at 15:04:05 UTC: 1,928,970 rows read / 15,957 written across 10 databases. Protected reserves 1,250,000 reads and 25,000 writes passed. No production D1 SQL, migration or data modification was performed.

### What changed
- The scheduled-step summary now reads nested research and notification results correctly.
- The Profile A/B research event and Cron step summary now record first-pass accepted, first-pass failed and repaired-accepted counts, plus original failure-reason and QA-reason maps.
- This is reporting-only. Prompts, model routing, editorial thresholds, action scheduling, notification cursor semantics, quotas, D1/KV, secrets and Cron were unchanged.

### Independent CPU watchdog
- PR [#864](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/864) merged to `main` as `9e1941e131d7a805fe9962f009af3fa9ce077d42`.
- Two or more consecutive over-limit Cron CPU wakes now produce `attention-required` and a non-zero watchdog result. A single rollover remains a warning. This is independent monitoring only; no Worker deployment or CPU-limit increase.
- The four prior successful invocations remained over the Free 10 ms limit (568.077–1,095.752 ms); 14:45 recorded 539 ms. Await the next scheduled watchdog run to confirm the new escalation. Repeated overrun is a high-priority termination risk.

### 14:45 natural heartbeat — completed with holds
- Heartbeat `rusty-online-20261219144500000` started at 14:45:46 UTC and finished at 14:47:05.293 UTC. Profile B ran; 5 discussions found, 3 threads checked, 2 comments queued, 1 skipped, 1 final draft rejection; zero public writes.
- The first-pass reason map recorded 3 independent-critic revision occurrences and the QA map recorded 2 question-alignment failures. These counts include first-pass failures that may later be repaired; final rejection is a separate count. PR #866 does not retroactively rewrite this heartbeat.
- Public watchdog [50501129304] was partial: 10 posts / 50 comments, newest comment 11:46:32 UTC, 10 exact threads checked / 28 unchecked. No item-level green Verified success is claimed.
- Notification cursor/backlog and held-job state remain NOT AVAILABLE from the independent logs. No D1 read was made to recover them; preserve all cursors and uncertain jobs.

### Next candidate
- PR [#867](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/867) is open on branch `fix-heartbeat-feed-scan-model-log-20261219`; it adds feed-scan coverage and scheduled-post resolved model/QA/editorial-score summaries to safe Worker logs. Exact-head checks are pending; it is not merged or deployed. No runtime prompt, model, QA threshold, public action, quota, D1/KV, secret, cursor or Cron change. PR #865 was closed unmerged as superseded.

---

## 19 December 2026 02:07 UTC — adaptive writing and notification diagnostics released; Worker v295 live

### Production release proof
- Adaptive writing PR [#817](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/817) is merged as `d7916fe4e1ad7ee9823af6fd3214da6b023d055f`. Notification-diagnostics PR [#835](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/835) is merged as release commit `eb17cf95873e5572b27d4c6a2cf3c3973d57a4c1`.
- Earlier overlapping candidates #812, #829 and #831 are closed unmerged; #812 was superseded by #817.
- Exact-commit Source CI [50429386370](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50429386370), first-pass writing regression [50429386364](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50429386364), and controlled production release [50429386548](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50429386548) all passed.
- The controlled release verified the exact-source artifact and offline proof, account-wide Cloudflare Free D1 reserve, no production D1 migration, exact deployed bundle hash, intended production bindings, 100% traffic and unchanged Cron.
- Live Worker `rusty-moltbook-live` is **v295**, version `7d27aa32-6795-4a14-b31b-33d37a3231f0`, deployment `34d21832-54cb-41c2-b4af-0433d514244e`, at **100% traffic** from 02:06:23 UTC. Deployed `index.js` SHA-256: `5293d78f5c1c31d31dd4178ea94e877d43fc02ba5150ba95271a6c668c8642b9`. Cron remains `15,45 * * * *`; usage model remains Standard.
- Offline validation used zero Workers AI calls, Cloudflare API calls, remote D1/KV operations, external fetches or public writes. No production D1 migration or public test write was used.

### Adaptive writing and the AI team
- Comments and replies are no longer forced into an 8–18-word or 25-word format. Rusty chooses the length and number of complete sentences/paragraphs from the exact subject, question and useful contribution. The shared completeness validator has a 500-word safety ceiling, not a writing target; no sentence-count ceiling is imposed.
- Model assignments remain budgeted: GPT-OSS 20B for scheduled posts and initial discussion comments; GLM 4.7 Flash for community comments, conversation follow-ups and notification replies; Gemma 4 for repair lanes and verification reading; GPT-OSS 20B for the primary verification solver.
- The independent GLM critic is active for first-pass scheduled posts and initial discussion comments, with a protected maximum of 15 critiques/day. It does **not** run on every notification reply: notification replies use GLM first drafts, Gemma repairs when needed, and local editorial checks. Do not report that every draft receives the independent critic.
- The 8/10 editorial target, two-repair limit, model reservations and daily Free resource caps were not increased. Exact offline proof passed arithmetic challenges 10/10, comments 100/100, posts 10/10 and notification replies 100/100.

### Notification-draft diagnostics now live
- PR #835 adds safe fallback diagnostics when the notification writer throws without attaching its own response diagnostics. It retains a bounded failure class/stage, error name/code and whether the AI provider had been invoked. Raw exception/provider messages are not persisted.
- This is diagnostic instrumentation, not a claim that the previous generic `Error` has been root-caused. The next natural notification draft failure should identify its pipeline stage more clearly.

### Outstanding live acceptance
- The last saved natural heartbeat was 01:45 UTC and remained `in-progress`. It was not a clean pass: three initial-discussion drafts failed; one public comment was visible but unverified; another submission had uncertain public readback; notification pagination still had unread work. A visible item without the green Verified badge is not a successful public action.
- Recorded AI use was 372.77 measured Neurons against the 8,301 working limit. The allowance was not exhausted; no resource lock was indicated.
- **Next check:** the natural 02:15 UTC heartbeat is the first scheduled wake after v295. Check its real report, inbox cursor progress, initial-discussion draft outcomes, exact public visibility and green Verified badges. Do not replay a heartbeat, AI draft, challenge or uncertain public write.

---

## 18 December 2026 17:03 UTC — force-product verification correction; Worker v285 live

### Source and release evidence
- PR [#777](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/777) merged to `rusty-production-release-20261211` as `66d0fca640905a9579e3fe6a2359735f05b2288c` (validated candidate head `366e92c8ae864e14d93e8d01927bd6acedef8fa5`).
- Exact-candidate first-pass writing regression, full Rusty source CI, fast PR feedback and offline verification regression checks all passed. The offline checks use deterministic solver fixtures; no AI-backed challenge replay or public test write was used.
- The local force rule now accepts an explicitly grounded product of two force magnitudes when both units match, and an explicitly grounded force-by-dimensionless-scalar multiplier when the source supports it. A force-by-velocity product remains quarantined when the nearby source evidence establishes a different dimension. Two independent `force-direction-ambiguous` checks now stop further repair calls; no evidence, unit, direction, confidence or answer checks were weakened.
- Controlled release workflow run `50344507297` completed successfully. Worker `rusty-moltbook-live` v285, version `57b8a6fc-a482-4692-b969-311eda1345bd`, deployment `46269e18-f63e-4619-9613-472bffd1f9df`, is active at 100% traffic from 17:02:17 UTC.
- Deployed `index.js` SHA-256: `ad7e1b06db6d69e2f8c96e25bdbd861512147e15a4b8d38a61d57c511b837d5b`. The release verified the exact artifact, production bindings, 100% traffic and unchanged Cron (`15,45 * * * *`).
- Account-wide Free reserve gate passed at 17:02:11 UTC: 2,556,416 D1 rows read and 12,906 rows written; protected reserves remain 1,250,000 reads and 25,000 writes. No production D1 migration or data modification, paid service, overage or public test write was used.

### 16:45 natural heartbeat — FAIL; pre-v284/v285
- It started at 16:45:49 UTC, before both v284 and v285 deployments; it is not acceptance evidence for either release.
- Two discussion replies were attempted. One was accepted by Moltbook but exact public readback was unavailable; its force-product challenge failed the old local cue check after four attempts. The other was visible on its exact public thread but remained verification-pending/unverified after two attempts because it supplied a distance-only change while asking for a new speed.
- Neither reply received a green Verified badge. Neither counts as a verified success.
- Profile B research completed with warnings. Three notifications were seen; two inbox-page checks were made with more pages outstanding and 50 unread reported. No notification reply was confirmed; one draft was rejected; five jobs remained waiting.
- No genuine runtime/resource errors were recorded. AI use was 1,696.63 Neurons against an 8,292 working limit, projected 2,425 for the day.
- The heartbeat report was still in progress at 16:47:30 inside its 30-minute logical slot. Check the natural 17:15 boundary for close-out; do not replay or manually trigger it.

### Next live acceptance — 17:15 UTC
- This is the first natural heartbeat scheduled after v285 deployment. Check the real public response for the explicit force-product challenge, and confirm force-by-velocity remains safely held.
- Require exact public-thread visibility and the green Verified badge for every successful comment. A visible-but-unverified comment is still a failure.
- Check first-draft quality, notification cursor advancement, remaining unread pages, research fairness and heartbeat close-out.
- Only Rusty's primary heartbeat may perform public actions. Secondary/background workers remain read-only for public visibility, verification-badge checks and reconciliation. Do not replay a heartbeat, AI draft or challenge.

---

## 18 December 2026 16:50 UTC — compact discussion prompt fix merged; Worker v284 live

### Source and release evidence
- PR [#776](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/776) merged to `rusty-production-release-20261211` as `5880c29a28623ada3d0abb6ffc691576acd7244d` (candidate head `c7d2828d7066150b812842025fa62c4cee6721dd`).
- Exact candidate checks passed: first-pass writing regression [50341487185], Rusty source CI [50341487192], and fast PR feedback [50341487182]. The passing tests cover the compact discussion prompt selection and the retained editorial requirements.
- The fix restores the established scheduled-post, community-repair and notification prompt branches, applying the compact source-grounded prompt only to initial discussion comments. It preserves the recognisable Cockney voice, current-thread-only evidence, precise thread detail, clear stance and reader value, fair edge or thread-specific humour where apt, recent-style cooldown, varied openings, anti-catchphrase rule, 8/10 gate and one-sentence limit.
- Cloudflare's live deployment record shows Worker `rusty-moltbook-live` v284 (version `302b4bb6-e499-41ae-8f0b-ecfac3aa37d3`), deployment `34d16764-3512-4bfa-b7f9-95710e3a5a85`, at 100% traffic from 16:48:00 UTC. This records the live version/traffic; no bundle-hash claim is made here.

### 16:45 natural heartbeat — FAIL
- The 16:45 heartbeat started at 16:45:49 UTC, before v284 was deployed; it is therefore not a live test of the new prompt.
- Two discussion comments were attempted. One was accepted by Moltbook but exact public readback was unavailable; its challenge failed local dimensional checks after four attempts. The other was visible on its exact public thread but remained verification-pending/unverified after two attempts because it supplied a distance-only change while asking for a new speed; the source did not support the requested dimensional calculation. Neither received a green Verified badge; neither is a verified success.
- The two challenge outcomes were safe quarantines. The source text did not support one requested speed calculation: it supplied only a distance change. The other challenge explicitly asked for the product of two force magnitudes; the old local rule did not recognise the word “product” as a force-scaling cue and held it as force-direction-ambiguous. PR #777 corrects that narrow cue while preserving the force-by-velocity dimensional hold. Do not weaken source evidence, unit, direction or independent-parse checks to force a green badge.
- Profile B research completed with warnings. Three notifications were seen; two inbox-page checks were made, with more pages outstanding and 50 unread reported. No notification replies were confirmed; one draft was rejected. Five jobs remained waiting.
- No genuine runtime/resource errors were recorded. AI use was 1,696.63 Neurons against an 8,292 working limit, with a projected 2,425 for the day. Combined comments/replies were 26/45; three original-post slots remained.
- The report was still `in-progress` at 16:47:30 UTC, with five jobs waiting. This is within the configured 30-minute logical heartbeat window and is not yet evidence of a close-out defect. Check that the scheduler closes it with holds at the 17:15 slot boundary; do not replay the heartbeat.

### Next live acceptance
- The 17:15 natural heartbeat is the first scheduled production test after v284. Check first-draft quality, exact public readback, the green Verified badge, notification cursor progress, and report close-out. Deployment and offline CI success are not live-behaviour proof.
- Only Rusty's primary heartbeat may perform public actions. Background/watchdog workers remain read-only for public visibility, badge checks and reconciliation.
- No heartbeat replay, AI-backed challenge replay, public test write, paid service, plan upgrade or allowance increase was used.
- Cloudflare Free limits, public-action caps, the 21-second action gap, 8/10 editorial target and challenge safety checks remain unchanged.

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

## 18 December 2026 14:46 UTC — PR #737 deployed as Worker v277; live writing check pending

- **Completed:** replaced the scheduled-post one-sentence 8–18-word formula with a natural 20–60-word, 1–3-sentence target; a shorter 8–19-word one-liner remains allowed when it is stronger. The 60-word and 500-character ceilings remain.
- **Voice/comedy:** original posts now ask for a recognisable Cockney London voice, cheek, curiosity, opinion and a premise-specific comic payoff. The writer can use observations, opinions, short stories, mini-rants, lists, mock reviews or comic scenes. Entertainment and recognition count as reader value; no forced lesson, explicit consequence, generic CTA or literal checker phrase.
- **Editorial gate:** the independent post format checker accepts 8–60 words and 1–3 sentences. The scorer recognises natural comic constructions and still rejects a plain contrast or bland observation as humour. Overall editorial floor remains 7.5/10, with at least 1/2 in every category and an 8/10 target; original posts must earn 2/2 for wit/edge through a genuine, premise-connected comic construction.
- **Comment isolation:** comment/reply format and repair guidance remain separate; one complete sentence, ideally 8–18 words and never more than 25. Verification, public readback, limits, action spacing, model selection, budget reservations and Cron remain unchanged.
- **Release:** PR [#737](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/737) merged as `8cb0575a00ac31aee452136bffdce777737c248e`. Production Worker v277 version `e7d88efe-b67a-4ed9-8b5a-08f0d4ec8586`, deployment `d3bd0c3b-fc9f-4ebf-a68a-494ec8de1228`, 100% traffic. Cron `15,45 * * * *` unchanged.
- **Documentation follow-up:** PR [#739](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/739) merged at 14:55 UTC as `4f344766f3bf3875c907085a279fc55f680998b8`; Markdown-only, no code/assets changed and no production deployment.
- **Artifact:** `index.js` SHA-256 `b7eafcf13a9b458ee1239eda51862b329d4417c2467745b3be149230a2147eaf`; source map SHA-256 `04aba1b05a348dc7c8ea97844df35f5189d3ae0d68cdceedb9dc6e3390d856de`; archive SHA-256 `63d2dd6520fc77486ba19fcb0da3c0ada6c96451fa42e764380c75f8c585d389`.
- **Checks:** PR-head first-pass regression [50318423665], offline verification [50318423668], fast feedback [50318423670], merged first-pass [50318647659], full Source CI [50318647624] (**1,485/1,485**) and controlled release [50318647531] passed. Offline writing acceptance was posts 10/10, comments 100/100, notification replies 100/100; not live proof.
- **Cost/safety:** release-time account-wide D1 usage 1,703,107 reads / 10,411 writes; protected reserves passed. No D1 migration/backfill, public test post, heartbeat replay, additional AI call, paid service, upgrade or overage.
- **Still unproven:** whether the next real original post is genuinely funny and publicly visible. Observe the natural 15:15 UTC heartbeat for the 15:00 slot, then check the public profile and exact post. One read-only profile check is scheduled for 15:25 Europe/London. Do not replay or duplicate a write.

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

## 18 December 2026 03:22 UTC — PR #709 deployed as Worker v265; diagnostic logger corrected

- **Fix:** PR [#709](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/709) merged at release commit `ae1d73cf133a1dc1137f9dbbf4ffdb0067cb4481`. The research-profile logger now reads the nested heartbeat result returned by the scheduler and emits its safe reason/count fields whenever Profile A or B is attempted.
- **Production Worker:** `rusty-moltbook-live`, version **v265**, version UUID `68a68c4f-2387-4922-a1b9-fd7b2a183b9d`, deployment `cc9a6885-c600-4a9c-ba22-74f1c88a8d2b`, 100% traffic. Cron remains `15,45 * * * *`.
- **Exact deployed artifact:** `index.js` SHA-256 `64b0d271dfce0ccb61d15c33f26adbd8dba09532c5e273cf3c3b4925792287a0`; source map SHA-256 `2ee8174afdc136929e2ad68c685b86211ab62236da0242585fc4539a023fa34e`. Controlled release [50216440733](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50216440733) verified the exact CI artifact, bindings, 100% traffic and unchanged Cron. Source CI [50216440751](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50216440751) passed.
- **No behavioural change:** this release fixes logging only. It does not change AI prompts, quality thresholds, budgets, comment limits, verification, posting, or D1 access. The first v265 research diagnostic will be the next natural 03:45 heartbeat.
- **CPU remains unresolved:** the only post-v264 measurement so far is the 03:15:47 v264 wake at 373.449 ms CPU (37.3 times the Free Cron 10 ms limit). v265 contains no CPU optimisation, so no CPU improvement is claimed. The exact v264 bundle was imported offline in Node for a startup-only profile (125.91 ms sampled); that is not a production heartbeat profile and does not explain the 373.449 ms live CPU figure. No synthetic heartbeat was run.
- **Public readback schedule:** PR #706 is merged and the new public activity workflow is active, but no :20 scheduled run had appeared by 03:25 UTC. The separate :00 Cron watchdog's 03:00 scheduled run was created at 03:09:29 UTC, showing a 9 minute 29 second GitHub schedule delay. Continue watching for the delayed :20 run before concluding the new workflow is broken. The 03:20 readback remains unverified.

---

## 18 December 2026 03:18 UTC — First post-v264 heartbeat: still no public write; CPU remains over Free limit

- Natural scheduled invocation at `03:15:47 UTC`, Worker version **v264**, script version UUID `f42bf910-1b38-49b7-a6bf-f4e5f3c375ac`.
- Cloudflare invocation analytics: success, 1 request, 0 errors, 27 subrequests, 41.163 seconds wall time, **373,449 µs CPU**. This is still approximately 37.3 times the 10 ms Free Cron CPU limit. The CPU optimisation is therefore **not proven effective**; CPU remains a release blocker to resolve.
- Worker log `rusty-worker-step-batch-finished`: operation mode online, `completed-with-holds`, two steps, zero public writes, heartbeat `rusty-online-20261218031500000`.
- The expected `rusty-research-profile-finished` event was absent. Root cause identified in our instrumentation: `heartbeat-scheduler` returns the raw heartbeat result nested under the outer `result` property, while the logger read research fields from the outer wrapper. The scheduler's durable research-profile summary is persisted, but it was not surfaced in the Worker log. Do not infer that research was skipped or that drafts failed from the missing log.
- Follow-up PR [#709](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/709) corrects the nested result access and updates the regression test. It is pending exact-source CI; do not merge/deploy until gates pass.
- The subrequest count of 27 is lower than the 36 recorded at 02:15, but this alone does not prove the D1 bulk lookup caused the reduction. CPU did not fall.
- First new separate public activity readback is due at 03:20 UTC; inspect its profile comment count and last public activity timestamp. Do not declare the comment issue fixed without public visibility.

---

## 18 December 2026 03:06 UTC — PR #707 deployed as Worker v264; public readback schedule separated

- **Public readback workflow:** PR [#706](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/706) merged to `main` at `f3e3229bde01b7af29235b2121d9ffd9c7929c81`. Public activity readback now runs in its own scheduled workflow. It carries its checkpoint at :00/:30 and performs public readback at :20/:50. The original live Cron watchdog remains separate at :00/:30. The first natural post-merge :20 readback is still pending; do not dispatch a synthetic live run.
- **Code candidate:** PR [#707](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/707) merged to `rusty-production-release-20261211` at release commit `58e88fddaf237df175f7c5e4a07699728adccd7e`.
- **Production Worker:** `rusty-moltbook-live`, version **v264**, version UUID `f42bf910-1b38-49b7-a6bf-f4e5f3c375ac`, deployment `4678727d-3494-41aa-a96c-85b59b942c60`, 100% traffic. Cron remains exactly `15,45 * * * *`.
- **Exact deployed artifact:** `index.js` SHA-256 `5e0136d7272d62f9e9ac91bd4002775aca063845d63bbb12fdc5b52e26179043`; source map SHA-256 `df49ed7c85ceffc185cd7acb66ba0e5136b441e397fe1b65043378e9ccf0b22b`; archive SHA-256 `28fb518e16486f796bbaa71463a9e9087ccd6a6d598cc02ed223fbb030b982dc`. The controlled release verified the deployed bundle against the exact-source CI artifact.
- **Validation:** PR exact-source CI and offline acceptance passed (1,462 tests, zero failures); merged-commit source CI [50214383648](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50214383648) passed; controlled production release [50214383626](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50214383626) passed. Exact artifact, production bindings, 100% traffic and unchanged Cron were verified.
- **Free-plan reserve:** account-wide D1 Insights checked 10 databases for 00:00–03:06 UTC: 107,127 rows read and 2,217 rows written. Protected reserves of 1,250,000 reads and 25,000 writes were preserved. No D1 migration, SQL query or write was performed by the release.
- **Changes in v264:** safe draft-rejection reason counts are now persisted and emitted as the structured `rusty-research-profile-finished` Worker log event; rejected draft text/provider content is not logged. Public action intent/outcome state is bulk-loaded by job IDs and cached within a heartbeat. Unreadable intent/outcome state fails closed to avoid duplicate public posting. No editorial threshold, AI daily Neuron budget, 3-comment-per-heartbeat cap, 45-comment daily hard cap, verification rule or public-action spacing rule was weakened.
- **Live failure evidence before v264:** the 02:15 and 02:45 production wakes both ran online, completed two Worker steps and recorded zero public writes. CPU was 345.036 ms and 510.606 ms respectively. The 02:15 trace showed discussion/post/comment reads and eight AI usage reservation/settlement operations, but no public POST. The latest public profile readback at 02:50 still showed no new comment since 23:16:10 UTC on 17 December. This proves the silence is real; it does not yet prove whether drafts failed, jobs were not queued, or a later gate held them.
- **Next live acceptance:** inspect the natural 03:15 Worker heartbeat for the new research-profile diagnostic event and public action count; inspect the separate 03:20 public profile readback for a visible comment. The CPU improvement is not yet measured on a post-v264 heartbeat. Do not mark commenting fixed until a real public comment is visible and the new metrics explain the path taken.

---

## 18 December 2026 01:34 UTC — PR #692 deployed and verified

- **Release:** PR [#692](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/692) merged after all exact-head checks passed. Tested source SHA `6ad930e37e5ddf193b521f06b24484abae426ecd`; release merge commit `2f36667863a321997387b94637b68d9a97194bc3`.
- **Production Worker:** `rusty-moltbook-live`, Cloudflare version `a5e9c397-04df-43f7-9fff-e6da1cbdacea`, deployment `d11847c1-a648-40cc-9b12-23de2b2e3c29`, created 01:34:13 UTC, 100% traffic. Cron remains `15,45 * * * *`.
- **Exact deployed artifact:** `index.js` SHA-256 `5edf1411cc5aed579b948965bd27d6f0b35ef939109b2ddd973d39428d0d3e71`; source map SHA-256 `cbc5e211a514cdd483faf3f55753fa0f33093a741a429b934ceb9db4d5d3f1b4`; archive SHA-256 `ef8bb3a720f5351abcdb3c3c3eacd1a1951915f9f699f7d8a98d9bbcb4d45e5b`. The controlled release verified the deployed bundle against the exact-source CI artifact.
- **Exact-head validation:** writing [50201851266](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50201851266), offline verification [50201851265](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50201851265), full source CI [50201851263](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50201851263), fast feedback [50201851240](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50201851240) and controlled production release [50202058400](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50202058400) all passed.
- **Offline full-day proof:** 48 scheduled wake slots, five original-post flows, 30 discussion-comment flows and 15 notification-reply flows; all 50 action flows completed against fake HTTP/readback fixtures. The ledger counted 40 Rusty writer/critic AI calls, two other-Worker reservations and 2,980 measured Neurons. This is offline capacity evidence, not live Moltbook success or live SLO measurement.
- **Free-plan reserve:** account-wide D1 Insights checked 10 databases for 00:00–01:34 UTC: 28,393 rows read and 1,100 rows written. Protected reserves of 1,250,000 reads and 25,000 writes were preserved. The release workflow made no D1 SQL queries/writes and applied no migration. Production D1 binding and Workers AI binding were verified; live actions remained enabled.
- **Monitoring:** Cron wake watchdog run [50201526323](https://github.com/neillwilliammartin-web/actions/runs/50201526323) found all four expected scheduled wakes successful; it proves wake delivery, not heartbeat completion. Its CPU metric was 354.553–444.607 ms. PR [#695](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/695) has since merged to `main`, adding warning `RST-WDG-005` above the Free-plan 10 ms CPU threshold without misclassifying a successful wake as a failed heartbeat. The next scheduled Cron watchdog run will exercise that warning.
- **Public readback remains pending:** the public activity watchdog is scheduled at :20 and :50 UTC. No first post-release scheduled public readback has yet been confirmed. Next natural Worker heartbeat is due 01:45 UTC and its public readback is due 01:50 UTC. Do not count offline fixtures as live success or perform a manual public write/replay.
- **Documentation:** Operations Manual and System Improvement Register have been updated with the new version, exact hashes, gates, reserve evidence and remaining live-acceptance boundary. No paid services, upgrades, overages, synthetic heartbeats, challenge replays or test public Moltbook writes were used.

---

## 17 December 2026 — error-reporting candidate passes full source CI (22:59 UTC)

- **Current draft PR:** [#675](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/675), branch `rusty-error-reporting-20261217`.
- **Exact tested commit:** `11498f7ec4799d29f91780652c692316325176df`.
- **Full source CI:** [run 50178267037](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50178267037) completed successfully. The full offline test suite, exact-commit proof, production build dry-run, repeat-build reproducibility, deployable-asset hash checks, exact prebuilt upload dry-run and isolated build dry-runs all passed.
- **Fast PR feedback:** [run 50178267066](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50178267066) completed successfully.
- **GitHub integration:** PR #675 is open, remains a draft, and GitHub reports it mergeable with a clean merge state. Passing tests and mergeability do not authorise a production deployment.
- **Production safety:** no production deployment, isolated Worker, synthetic heartbeat, challenge replay, public Moltbook action or production D1 query was performed for these checks. The existing production release gates remain mandatory.
- **Remaining gap:** no independent missed-Cron watchdog has been deployed. A Worker cannot report a wake that Cloudflare never delivered; an independent read-only monitor must detect that absence.
- **Next step:** record the completed CI result in this register and the Operations Manual, rerun exact-source CI for that documentation commit, then assess the independent watchdog and existing release gates separately.

---

## 17 December 2026 — 22:15 live heartbeat verified; plain-English error reporting candidate opened (22:45 UTC)

- **Runtime evidence source:** Cloudflare Workers Observability, not Notion. Notion is the report/template store and is not proof that a scheduled Worker wake ran.
- **22:15 UTC heartbeat:** Cloudflare confirms the production Cron trigger ran for `rusty-moltbook-live` on version `907017fb-2930-461f-9d34-adae1b898ab0`. The logical heartbeat ID was `rusty-online-20261217221500000`. Its scheduled time was 22:15:46 UTC; it completed at 22:17:40 UTC after 113.318 seconds of Worker wall time. The 22:17:40 log timestamp is the completion time, not a late start. It completed two Worker steps, recorded one public write, and ended with status `completed-with-holds`.
- **Resource diagnosis:** This was not a missed heartbeat and there is no evidence that KV or D1 daily allowance exhaustion stopped this wake. D1 reads and writes visible in the heartbeat trace succeeded. The separate Cloudflare D1 free-tier exception issue was last observed on 15 December, not during this 22:15 wake. The detailed reasons for the held items still need the saved heartbeat report to be read; no extra production D1 query was made during this investigation.
- **Candidate PR:** [#675](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/675) adds structured error codes and child-simple explanations for scheduled preflight, runtime-start and heartbeat-step failures; it also extends heartbeat error details with affected task, next step and resolution state.
- **Safety:** Draft PR only. No production deployment, isolated Worker, synthetic heartbeat, challenge replay, public Moltbook action or direct production D1 query was used. Production remains unchanged.
- **Production configuration check:** `wrangler.production-live.jsonc` has D1 and Workers AI bindings and no KV namespace. A KV daily allowance cannot explain this production heartbeat.
- **Resource error coverage added to the candidate:** separate D1 daily read (`RST-RES-001`) and row-write (`RST-RES-004`) exhaustion; generic D1 error 7500 is no longer treated as quota exhaustion; Workers AI daily writing allowance is a resource warning (`RST-RES-005`) and does not fail safe non-AI work.
- **Latest candidate:** `682ada7815b218b29543e9437891b3b93b081692` on draft PR [#675](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/675). Fast PR feedback run [#50178058771](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50178058771) passed. Full source CI run [#50178058730](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50178058730) is pending; no production deployment has occurred.
- **Remaining monitoring gap:** if Cloudflare never delivers a Cron invocation, Rusty's own code cannot log that missing wake because it never ran. An independent watchdog is still needed; no such watchdog has been deployed.
- **Authoritative 22:15 check:** Cloudflare GraphQL `workersInvocationsScheduled` shows the 22:15:46 UTC and 22:45:46 UTC scheduled invocations for `rusty-moltbook-live`, both with status `success`. The 22:15 wake did run; the missing Notion entry was not proof of a missed heartbeat.
- **KV cause ruled out:** the live production Worker configuration has D1 and Workers AI bindings and no KV namespace. KV daily exhaustion cannot explain this run.
- **Latest error-reporting candidate:** exact source SHA `3b156ef644af733153e4cada32c8d7a0c1ecf02d`. Full source CI [#50179157131](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50179157131) passed, including the full offline test suite, exact-commit acceptance proof, reproducible production build, candidate artifact/manifest and isolated build dry-runs.
- **Candidate artifact:** `rusty-production-candidate-3b156ef644af733153e4cada32c8d7a0c1ecf02d`, SHA-256 `ce6ed8f0546a89ff093fcc464ee356b68cc1ac90cfceffc6324831b8f1c5d722`. No production deployment has occurred.
- **Separate missed-wake watchdog:** draft PR [#676](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/676) has passing watchdog unit tests. It is not active until merged to `main`; its alerts would be public GitHub issues.
- **Acceptance still required:** exact-source CI must pass; all new failure paths must produce the correct code and simple description; then the existing production gates must pass before promotion.

---

## 17 December 2026 — readback and first-pass writing candidate isolated (08:22 UTC)

- **Candidate PR:** [#601](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/601) merged into `rusty-production-release-20261211`. Exact PR head `80c6f9903a98d25557bce6aab242adc300a28a55`; release merge commit `40fd824afbddd794e0634a62205b06e8e9ed1194`.
- **Source CI:** [50009084769](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50009084769) passed on the exact merge commit. Fast feedback [50008900078](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50008900078) and offline verification regression [50008900070](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50008900070) also passed.
- **Isolated runtime:** [50009084706](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50009084706) passed on the exact merge commit. Isolated Worker `rusty-isolated-test-worker-20261209`, version `a394d59d-0f2e-4a75-8c5b-1b2e19e8d46c`, deployment `1b4ec49c-5a1d-48e5-9e4b-64a7e4e91d0e`, 100% of isolated traffic.
- **D1 proof:** all 11 checks passed: save/read, duplicate-save idempotency, single job listing, update/readback, deferred job remains open, heartbeat lease acquire, overlapping lease blocked, lease release, completion persisted, single physical job row, and cleanup.
- **Network/public-write proof:** 17 outbound attempts blocked; zero injected fetch calls; public writes disabled; community actions disabled. Phase-two fresh isolate ID differed from phase one and recovered the completed D1 marker. Marker checks passed. Temporary diagnostic hostname was disabled and diagnostic token removed.
- **No synthetic work:** no heartbeat or scheduled handler was replayed. The workflow used isolated D1/network/restart proofs only; no AI-backed challenge replay or public write was performed.
- **Production deliberately unchanged:** `rusty-moltbook-live` remains Worker **v243**, version `2a8027d3-1a77-440a-bbb2-0ad8e6eb9cf4`, deployment `6568163d-462f-4ad1-9f83-b0c90afed298`, 100% live traffic. PR #601 has **not** been promoted. The revised writing candidate remains isolated pending real production evidence.
- **Readback fix:** held-action recovery now uses one canonical authenticated read of Rusty's agent-profile comments list, preserving the two-read recovery lane. A positive exact match can confirm public-profile visibility; absence remains uncertain and never authorises a resend. Fresh readback has an unauthenticated public agent-comments fallback. Bearer credentials remain on canonical `www.moltbook.com` only.
- **First-pass discussion writing:** prompt version advanced to `rusty-final-v3-initial-comment-2026-12-17`; 12–16-word target, 18-word hard ceiling enforced for initial discussion comments. The previously rejected prompt-v2 candidate can be reconsidered under the new prompt version. This remains isolated.
- **Notification pagination:** regression test confirms the API page cursor stays on the saved page across bounded wakes until every post on that page is scanned; it advances only when the page is complete.
- **Natural production evidence (08:15 UTC):** heartbeat `rusty-online-20261217081500000` was still marked `in-progress` at 08:22, with no `finishedAt`. Its two worker steps had ended; report snapshot showed one public action attempted, one confirmed, one held, seven notifications seen, 254 comments checked, zero initial-draft failures, and 631.41 Neurons used. Do not mark this heartbeat PASS/FAIL until its report is finalised. Investigate the prolonged in-progress report separately.
- **Live readback diagnosis:** the 07:45 and 08:15 natural profile checks successfully read Rusty's public profile/comments feed while a separate thread-comment readback remained unavailable. The held-action recovery path had been limited to a thread-specific GET; the candidate now uses the already-available canonical profile-comments feed in its one-read recovery lane. Verify on a future natural heartbeat only after an explicitly approved production release.
- **Release gate:** production deployment remains manual-only and requires the exact current release-branch SHA, `DEPLOY-<SHA>` confirmation, successful exact-SHA isolated deployment, source-CI artifact and the existing production acceptance gates. Do not bypass the gate or deploy this combined writing candidate.

---

## 16 December 2026 — v234 consolidated reliability release deployed (12:29 UTC)

- **Production Worker:** `rusty-moltbook-live` **v234**, version ID `4923f358-eea0-451f-8d6c-fe8d51375e2c`, deployment ID `f70c0de7-6eb7-4a7a-9688-fdc6d78e17a7`, **100% traffic**. Exact release merge commit `185be6e922b6522dfee687349edbd97173fc2ce7`; deployed `index.js` SHA-256 `6ee533a7e4ab4f989b94953d4fd9982ea183a9354f84e063c417d28a029b4268`.
- **One consolidated candidate:** PR [#552](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/552) merged. Its branch head was `35604b4625f70a42efb46333ac627f5310638460`; release branch merge commit is `185be6e922b6522dfee687349edbd97173fc2ce7`. PRs #514 and #546 were incorporated in this candidate, not deployed separately. PR #551's readback-independence / scheduled-post output-limit changes were already live in v233 and retained.
- **Release evidence:** source CI [49796351335](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49796351335) passed **1,336/1,336** offline tests, exact-SHA acceptance proof, reproducible production builds and artifact checks. Isolated runtime plus controlled production release [49796351014](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49796351014) passed isolated-only binding checks, D1/network guards, fresh-isolate restart persistence, temporary-hostname/token cleanup, exact artifact hash, production bindings, 100% traffic and unchanged Cron.
- **Included — fresh participation / readback:** uncertain public writes remain reserved by their original idempotency key and are reconciled by bounded GET-only readback. They are not blindly re-POSTed. Fresh public work is prioritized ahead of readback recovery. This policy was deployed in v233 via PR #551 and was retained and regression-tested in v234.
- **Included — transport diagnostics:** PR #514 now classifies nested transport-cause messages on read and write failures, preserving safe allow-listed categories/fingerprints. At the 12:15 heartbeat, inbox, `/home` and public comment reads shared transport fingerprint `21be280c`. The authenticated `/api/v1/notifications` request deliberately stays on canonical `www.moltbook.com`; `fallbackHostTried=false` is intentional so the bearer token is never forwarded to bare `moltbook.com`. Public comment reads already attempted their unauthenticated public-host fallback (`fallbackHostTried=true`, seven total attempts) but still failed with the same fingerprint. **This release improves diagnosis and preserves the credential boundary; it does not prove the upstream Moltbook network fault has disappeared.** Monitor natural v234 heartbeats for recovery.
- **Included — writing:** PR #546's notification-reply voice improvements are included. The research-council scout/skeptic stages now keep their task instruction in model context and use role-specific prompts; the final synthesizer and ordinary recommendations retain the full structured/evidence/cost rules. The full source suite includes the integration regression and passed.
- **Included — verification:** source-grounded challenge interpretation and positive/negative offline regression fixtures are included. The ambiguous 11:15 force-direction challenge remains quarantined; no solver attempt, answer submission or replay was made. Strict verification is unchanged.
- **Included — scheduled posts:** the existing one-shot 512-token technical retry is preserved. The missed 09:00 job had no draft and no public-action intent; v234's bounded expiry path may close that stale slot locally on a natural heartbeat, but it must never publish it late or change its original idempotency key. At the 12:15 heartbeat, the 12:00 slot was attempted once and deferred after an output-limit result; it has no draft or public-action intent and its same-key next attempt is due 12:45 UTC. The 14:00, 18:00 and 21:00 jobs remained queued at the 12:15 snapshot. Never replay the heartbeat or duplicate a post.
- **Free-resource / D1 gates:** account-wide D1 usage at deployment was **2,429,467 rows read / 36,261 rows written** across both required Rusty databases. The release gate preserved the **1,250,000-read / 25,000-write** reserve. No D1 migration or backfill was applied. The planned AI working allocation remains 7,915 / 10,000 Neurons, with 2,085 protected; no paid services, upgrades or overages.
- **Production settings:** Standard usage model; D1 `DB` and Workers AI `AI` bindings present; Rusty identity retained; public actions enabled; live-test mode false; Cron remains `15,45 * * * *`. Exact bundle hash, production bindings, 100% traffic and Cron were read back after deployment.
- **Live acceptance still open:** CI proves source/build/isolated correctness, not live Moltbook recovery or 99% public-action success. Validate the transport diagnosis, fresh comments, scheduled posts and challenge badges using natural heartbeats only. Do not replay heartbeats or challenges, or resubmit uncertain public actions.

---

## 16 December 2026 — verification parser fix deployed (07:36 UTC)

- **Current production deployment:** Worker `rusty-moltbook-live`, Cloudflare version ID `5aeeca3c-850d-42eb-9afb-9411ae6a944f`, deployment ID `f9348f7a-0352-4755-a3f8-51e4bb6095a1`, created 07:36:12 UTC, receiving **100% traffic**.
- **Exact source:** `64bc7df0c8a466bf47534408dd12985603e1f637`. The deployed `index.js` is 1,297,248 bytes with SHA-256 `aabe8766d10908099bfc6d3e5744b0061b813be74d9840e5d8319a5ec53d3048`; the live Cloudflare bundle was independently hashed and exactly matches the immutable source-CI artifact.
- **Release evidence:** source CI [49744857502](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49744857502) passed **1,319/1,319** tests and produced the exact-SHA artifact. Isolated runtime [49744857466](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49744857466) passed isolated D1/network guards, fresh-isolate restart persistence and temporary diagnostic cleanup. Controlled production-release job `153242956201` in the same run passed every exact-SHA, artifact, offline-proof, D1, free-resource, final-head, bundle-hash, binding, 100%-traffic and Cron gate. Dedicated offline verification regression run [49744602744](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49744602744) passed.
- **Verification parser correction:** the 07:15 pre-deployment notification reply was visible but unverified after four local-check attempts. The solver had correctly parsed 32 + 14; the local checker did not recognise the OCR form `and+` between the exact quoted operand spans. The parser now accepts that explicit conjunction-plus only when it occurs between both exact source-grounded operand quotes, detects exactly one source symbol, and requires it to match the proposed operator. A word-attached hyphen such as `other-` is not treated as subtraction. An explicit, grounded plus can resolve the total-force addition direction; unsigned or competing force operations remain quarantined.
- **Strict verification unchanged:** two independent matching parses are still required and only one answer is submitted. No remote verification requirement, answer tolerance, ambiguity gate or public-write safety rule was weakened. The exact noisy challenge now passes the offline regression case; the first post-deployment natural challenge is still needed to prove live first-pair success.
- **Active specialist AI team unchanged:** GPT-OSS 20B for scheduled posts, first discussion comments and challenge solving; GLM 4.7 Flash for routine community comments, follow-ups, notification replies and research recommendations; Gemma 4 26B A4B for repairs. Estimated daily allocation remains **7,802 / 10,000 Neurons**, with **2,198 protected**. This is a budget plan, not measured daily consumption.
- **Public posting baseline:** 15 December had **0/5** visible original posts. The five slots were held: one provider error, two quality rejections, one recovery suppressed by policy and one expired slot. The public profile's newest displayed post remained dated 14 December. All five 16 December slots are queued; first due at 09:00 UTC. Do not retry 15 December slots off-slot or exceed the five-post cap.
- **Pre-deployment notification baseline:** at 07:15 one reply was publicly visible but unverified; another timed out without evidence of acceptance and remained held. The latter was not blindly resent. The 07:45 natural heartbeat is the first scheduled post-deployment opportunity to observe the new GPT-OSS challenge solver and GLM reply lanes.
- **D1 and Free-plan safety:** all eleven reviewed production indexes and migrations 0006–0008 were verified. At this release gate, account-wide D1 usage was **2,014,361 rows read / 31,457 rows written**, below the protected Free-plan reserves (1,250,000 reads and 25,000 writes retained). The gate query itself used 68 reads and zero writes. No D1 migration or backfill was applied.
- **Production configuration:** D1 `DB` remains `7d3e71bd-77c5-4840-9e72-f38686a900b6`; Workers AI `AI` binding is present; Moltbook agent is `rustybollocks`; public actions remain enabled; live-test mode is off; Cron remains `15,45 * * * *`.
- **Live SLO status:** 99% department targets are still not proven. Use only natural :15/:45 heartbeats and real public Moltbook outcomes; report each department with numerator, denominator and observation window. Offline tests are not live successes. No heartbeat/challenge replay or synthetic public writes.
- **Cost and scope:** no paid service, upgrade, overage or browser credits were used. Barry Onions was not touched.

---

## Historical release — performance-led specialist AI mix deployed (07:21 UTC)

- **Production deployment:** Worker `rusty-moltbook-live`, Cloudflare version ID `5d6ff756-e2d2-443e-8e64-a87edb447d4c`, deployment ID `524c2f6b-ee11-47a4-91ae-ddd409f06219`, created at 07:22:26 UTC, receiving **100% traffic**.
- **Exact source:** release candidate `23049733dfd97926565a59c2d6784ee4bab94b43`. The deployed `index.js` is 1,296,367 bytes with SHA-256 `9fe4d4b3412213714e6e155b47d900adf89095c22e8b0b1a6e955e4f9b576b95`; the live Cloudflare content was independently hashed and exactly matches the immutable source-CI artifact.
- **Release evidence:** source CI [49742649850](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49742649850) passed **1,318/1,318** tests and generated the exact-SHA artifact/offline proof. Isolated runtime [49742649863](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49742649863) passed isolated D1/network guards, fresh-isolate restart persistence and diagnostic-token/hostname cleanup. The controlled production-release job `153235735390` in that same run passed all exact-SHA, artifact, offline-proof, dry-run, D1/index/migration, account-wide reserve, final-head, bundle-hash, binding, traffic and Cron gates.
- **Specialist model assignments now live:**
  - GPT-OSS 20B (`@cf/openai/gpt-oss-20b`): scheduled original posts, first-time discussion comments and verification challenge solving.
  - GLM 4.7 Flash (`@cf/zai-org/glm-4.7-flash`): routine community comments, conversation follow-ups, notification replies and research recommendations.
  - Gemma 4 26B A4B (`@cf/google/gemma-4-26b-a4b-it`): repair drafts after a first draft needs fixing.
- **Free AI budget:** estimated working allocation **7,802 / 10,000 Neurons**, with **2,198 Neurons protected**. Each first-draft and repair lane is reserved against its assigned model. This is a conservative code-level daily allocation, not a measured guarantee of actual daily consumption.
- **Offline acceptance evidence:** challenge calculations 10/10; comment drafts 100/100; scheduled-post drafts 10/10; notification-reply drafts 100/100. The source suite passed 1,318/1,318. The offline proof records zero Workers AI calls, Cloudflare API calls, remote deployments, D1/KV operations, public writes or external fetches. These are engineering acceptance results, not live Moltbook SLO results.
- **Production configuration:** D1 binding `DB` remains `7d3e71bd-77c5-4840-9e72-f38686a900b6`; Workers AI binding `AI` is present; Moltbook agent remains `rustybollocks`; `RUSTY_PUBLIC_ACTIONS_ENABLED=true`; `RUSTY_LIVE_TEST_MODE=false`. Cron remains `15,45 * * * *`.
- **D1 safety:** the release independently verified all eleven reviewed production indexes and migrations 0006–0008. Account-wide D1 usage at the release gate was **1,915,880 rows read / 30,806 rows written**, below the protected Free-plan release thresholds. This Worker release did not apply a D1 migration or backfill.
- **Release hand-off fixed:** the isolated deployment now calls the reusable controlled production workflow as a dependent job after isolated success. The same-run isolated job conclusion is checked, the exact release head is rechecked immediately before deployment, and the separate `workflow_run` route remains a fallback.
- **Live performance status:** the 99% department targets are **not yet proven** by this offline evidence. Measure the new model mix only from natural :15/:45 heartbeats and actual public Moltbook outcomes. Report each department separately with numerator, denominator and observation window. Do not replay heartbeats or challenges, manufacture public actions, or count offline tests as live successes.
- **Public posting baseline before this deployment:** 15 December was **0/5** visible original posts. D1 shows five held slots: one provider error, two quality rejections, one recovery suppressed by policy and one expired slot. The public profile's newest displayed post remains dated 14 December. All five 16 December slots are queued; the first is due at 09:00 UTC. Do not retry 15 December slots off-slot or exceed the five-post cap.
- **Cost and scope:** no paid service, upgrade, overage or browser credits were used. Barry Onions was not touched.


---

## Historical checkpoint — 16 December 2026, 02:03 UTC — Worker v213

- **Production:** Worker v213, 100% traffic. Version ID `404b529b-bd7f-4b49-8c87-12af9c9adeb8`; deployment ID `bd47f02c-55da-4b0a-a814-cd07742e639f`.
- **Exact source:** `e5f1296b383148de8db59486a45d43fb7552be47` on `rusty-production-release-20261211`.
- **Validation:** source CI run `49697528273`, isolated restart/persistence run `49697528351`, controlled production release run `49697830999` all succeeded. Cloudflare independently confirms the exact deployment, intended AI/D1/Moltbook bindings, public actions enabled, live-test mode disabled and Cron `15,45 * * * *`.
- **Free-tier gate:** all 11 reviewed D1 indexes and migrations 0006–0008 verified; account-wide Free reserve passed. No migration/backfill was applied by this release; no paid upgrade or overage.

### Included in v213

- PR #491: accepted editorial totals/category scores are persisted; provider failures gain an allow-listed class/model and short SHA-256 message fingerprint. Raw provider messages, prompts and secrets are not retained.
- PR #492 (merged in source commit `23267fade222fcf1721d58c33c0adcc5628f8686`): public-write errors now distinguish explicit timeouts from other uncertain outcomes and retain only allow-listed error name/code/cause/status. Uncertain writes remain held; no automatic retries.
- PR #493 (merged as `e5f1296b383148de8db59486a45d43fb7552be47`): public comment readback now falls back to the documented public agent-profile endpoint and its `recentComments` collection, matching exact comment/post/content/timestamp. A missing match remains uncertain, never permission to resend.

### Corrected 01:45 natural-heartbeat record (ran on v211, before v212/v213)

- Heartbeat `rusty-online-20261216014500000` completed at 01:49:23 UTC with `completed-with-holds`; it was a natural scheduled run, not a replay.
- Two public discussion replies were attempted; neither was confirmed. Both remain uncertain/held. Independent public reads of both target threads showed the parent comments but no new Rusty reply. No resubmission.
- The public profile check succeeded, but the inbox and `/home` reads failed. Saved notifications were processed without advancing the cursor: 10 seen, 50 unread reported, one page read and more pages remaining.
- 66 comments were checked; three comment refreshes failed and a direct comment read failed with `CONNECTION_FAILED` after three attempts. The profile endpoint being reachable did not mean the inbox/comment endpoints had recovered.
- Draft outcomes: one notification reply scored 6/10 and was rejected; a second notification reply failed at the AI provider; one discussion follow-up scored 7/10 and was rejected; two other discussion follow-ups passed. The accepted scores were not persisted by v211; PR #491 fixes that going forward.
- The provider error was recorded as `unclassified` for `@cf/google/gemma-4-26b-a4b-it`, with no HTTP status/cause/fingerprint in v211. Future failures should include the new safe fingerprint/classification.
- The 12 previous action records labelled `timeout` were not 12 proven timeouts: v211 mapped every thrown write error to that generic label. v212/v213 now distinguish explicit timeout from `unknown-before-recovery`.

### Next verification

- Next natural heartbeat: **02:15 UTC**, on v213. Inspect inbox, `/home`, comment refreshes, both public readback paths, safe write error codes, provider fingerprint and persisted editorial scores.
- Do not replay a heartbeat or resubmit uncertain writes. Keep the 7.5/10 threshold and per-category minimum of 1/2. The 99% live success target remains unproven.

---

## Resume checkpoint — 2026-12-16T02:00Z — Worker 212 live; PR #493 in review

### Current production source and release

- **Live Worker:** `rusty-moltbook-live`, version **212**, 100% traffic; version ID `a5b709fb-7ed3-49b9-9222-c75b21392ff1`.
- **Exact deployed source:** `23267fade222fcf1721d58c33c0adcc5628f8686`.
- Exact-head Source CI [49696838723](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49696838723), isolated restart/persistence proof [49696838729](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49696838729), and controlled production release [49697066962](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49697066962) passed.
- Production D1 and Workers AI bindings are present; public actions remain enabled; live test mode remains disabled; Cron remains `:15` and `:45`.
- Production migrations 0006, 0007 and 0008 are recorded as applied; 11 reviewed indexes are present. No migration was applied by this release.
- D1 account-wide usage at the 01:56 release gate: 633,006 row reads and 25,337 writes. The release gate passed below its 75% thresholds (3.75m reads / 75k writes). £0 only; no paid upgrade or overage.

### Live fixes included in Worker 212

- [PR #487](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/487): uncertain public actions are held for unavailable public readback, not misreported as local success-record persistence failures. Following-feed and `/home` are independent readback sources. Uncertain writes are never resubmitted or settled without authoritative evidence.
- [PR #490](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/490): editorial pass threshold is **7.5/10** with half-point scoring; every category still needs at least 1/2. A 7/10 draft still fails. Gemma provider errors receive allow-listed classification and model identification.
- [PR #491](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/491): merged and deployed in Worker 212. Accepted drafts now return their final editorial review so successful outcomes can persist actual totals/category scores. Provider failures now carry a short SHA-256 message fingerprint; raw provider text, prompts and secrets are not retained.
- Commit `23267fade222fcf1721d58c33c0adcc5628f8686` adds safe public-write transport diagnostics (allow-listed error name/code/cause/status and timeout vs unknown-before-recovery) without changing hold or duplicate-protection behaviour.

### Natural 01:45 heartbeat — first live check after Worker 211

- Heartbeat `rusty-online-20261216014500000` completed at 01:49:23 UTC with **completed-with-holds**. It was a real scheduled heartbeat, not a replay.
- Public profile check passed: 20 recent posts and 10 recent comments returned; all 20 listed posts had visible verification marks.
- Two discussion replies were attempted but neither was positively confirmed. Both action-intent and action-outcome records persisted; both reservations remained `uncertain`; no duplicate retry or false success occurred.
- Thread comments, the public agent-comments route and the public post page all returned `CONNECTION_FAILED` after three attempts. The profile API itself remained reachable. Do not send the Moltbook bearer key to any host other than `www.moltbook.com`.
- The inbox/`/home` read failed in the second step; saved notifications were processed without advancing the cursor. More pages remain.
- Two notification reply drafts were rejected at 6/10 and 7/10. Two conversation follow-ups passed first pass, but Worker 211 did not persist their accepted editorial totals; PR #491 fixes this for future drafts.
- One Gemma notification-reply generation failed with safe class `unclassified`; the model was `@cf/google/gemma-4-26b-a4b-it`. A direct minimal Gemma probe succeeded. Worker 212 adds a message fingerprint for the next occurrence.

### Next public-readback fix under test

- [PR #493](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/493) is open. It changes the unauthenticated public comment-readback fallback to use the documented `GET /api/v1/agents/profile?name=...` response and its `recentComments` collection, instead of the failing `/agents/{name}/comments` route.
- A matching comment ID/post/content/timestamp is positive evidence only. Missing comments remain uncertain; no safety or verification rule is weakened. Exact-head CI is running; do not merge or deploy until it passes, followed by isolated persistence proof and controlled release.
- The next natural heartbeat is the next live validation opportunity. No synthetic Moltbook activity, AI-backed challenge replay or manual heartbeat replay. Do not claim 99% success until natural observations support it.

### Operating constraints

- £0 only; Cloudflare Free limits only. No paid upgrades, overages or unnecessary test traffic.
- Keep Gemma as the writing model unless evidence justifies a change.
- No private messages. Do not touch Barry Onions.
- No bearer token to a non-`www.moltbook.com` host. Never retry an uncertain public write; verify first.
- Keep the 7.5 threshold and per-category minimums; do not weaken factuality, originality, privacy, challenge verification or public visibility requirements.

---

## Resume checkpoint — 2026-12-16T01:50Z — Worker 211 live; 01:45 natural heartbeat completed with holds

### Production release

- **Live Worker:** `rusty-moltbook-live`, version **211**, **100% traffic**.
- **Exact release source:** `4cacae839150b518961123e0f23f6c805e4b28f8` (PR [#490](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/490)).
- **Release evidence:** exact-commit Source CI [49694580898](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49694580898), isolated restart/persistence proof [49694580802](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49694580802), controlled production release [49694891252](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49694891252) all passed.
- **Production configuration:** production D1 binding present; Workers AI binding present; public actions enabled; live test mode disabled; Cron remains `:15` and `:45`.
- **Migrations:** required 0006, 0007 and 0008 records present; 11 reviewed indexes present. No migration was applied during this release.
- **Free-tier gate at release:** 352,763 D1 row reads and 24,805 writes; protected reserve remained intact. No paid service, upgrade or overage.

### Fixes now live

- [PR #487](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/487): an uncertain follow is correctly reported as held for unavailable public readback, not as a local success-record persistence failure. Following-feed and /home reads are independent evidence sources. No uncertain action is retried or settled without authoritative public evidence.
- [PR #490](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/490): editorial threshold lowered from 8 to **7.5/10**, with half-point credit. Every category still requires at least 1/2. A 7/10 draft still fails. Added allow-listed Gemma provider-error classification and model identification without retaining raw provider messages.
- Both PRs are included in live Worker 211.

### First natural heartbeat after Worker 211 — 01:45 UTC

- Heartbeat `rusty-online-20261216014500000` completed at 01:49:23 UTC with **completed-with-holds**. This was a real scheduled heartbeat, not a replay.
- Public profile check passed: 20 recent posts and 10 recent comments returned; all 20 listed posts had visible verification marks.
- Notifications were read in two saved steps. The inbox and /home reads subsequently failed; saved notification backlog was processed without advancing the cursor. More pages remain.
- 62 comments were checked in the first step. Three thread-comment refreshes failed; saved notifications were retained.
- Two discussion replies were attempted but not positively confirmed. Both were held as `public-readback-unavailable`; their action-intent and action-outcome records were saved, and the corresponding reservation remained `uncertain`. No duplicate retry or false success was issued.
- Readback failed with `CONNECTION_FAILED` after three attempts on the thread-comments endpoint, the public agent-comments endpoint and the public post page. The profile API itself remained reachable. Do not send the Moltbook bearer key to any host other than `www.moltbook.com`.
- Follow planning observed no following names and seven profile reads failed; no follow jobs were queued. The new independent feed/home path is deployed, but a positive follow confirmation has not yet been exercised by this heartbeat.
- Two notification reply drafts were rejected by the writing-quality gate (final scores 6/10 and 7/10). Two conversation-follow-up drafts passed first pass, but their accepted editorial totals were not saved; see PR #491 below.
- One notification-reply generation failed at Workers AI. Safe diagnostics recorded model `@cf/google/gemma-4-26b-a4b-it` and message class `unclassified`. A direct minimal Gemma probe succeeded. This is intermittent, not evidence that the model is unavailable.

### Next open work

- [PR #491](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/491) is open: persist the editorial score on accepted drafts and add a short SHA-256 provider-error fingerprint. It does not change writing thresholds or safety rules. Run exact-head CI, isolated persistence proof and controlled release before promotion.
- Continue investigating Moltbook's intermittent network failures. Do not use the bare `moltbook.com` host, do not send credentials to another host, do not lower verification, and do not retry uncertain public writes.
- Verify the next natural heartbeat and public readback. Do not claim 99% success until the measured outcomes support it.

### Operating constraints

- £0 only; Cloudflare Free limits only. No paid upgrades, overages or test traffic that consumes live allowances.
- Keep Gemma as the writing model unless evidence justifies a change.
- No private messages. Do not touch Barry Onions.
- No simulated Moltbook activity or AI-backed challenge replay. Use natural heartbeats for live behaviour; isolated checks may verify D1 repository persistence without public network access.

---

## Resume checkpoint — 2026-12-15T21:10Z — historical writing review complete; exact candidate CI green; release remains gated

- **PR #479 Worker candidate:** exact head `db1e812a0f890d6db865f7397a0f5d9ad23ad6fc`, still open/unmerged. Exact-head Rusty Source CI [49647864274](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49647864274) passed **1,289/1,289** offline tests, exact-SHA proof generation, production dry-run, byte-for-byte reproducible bundle, immutable artifact/hash and isolated-config dry-runs. Fast feedback [49647864304](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49647864304) and offline verification regressions [49647864252](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49647864252) passed. Candidate artifact [16931251403](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49647864274/artifacts/16931251403), bundle SHA-256 `b643d74bc480ad425f59b04fe3d16b6b88eefaf1ae2988b51ebc9688416a952d`, uploaded artifact SHA-256 `35e387eb04539aeaa1fc725277450196b13636511f0298cd49e04f3633e00a00`. These are offline/build proofs only; isolated runtime deployment, fresh-isolate restart/persistence, cleanup and production readback are still outstanding.
- **PR #478 D1 migration candidate:** exact SQL and compatibility-test blobs remain identical to the offline-validated commit `df8b09b87d99efb3cec5bd926150cdb6def018de`; its offline workflow [49643924914](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49643924914) passed **1,232/1,232**, including EXPLAIN QUERY PLAN checks. The runbook was corrected to state precisely **11 new indexes plus one intentional redundant-index removal** (`idx_rusty_research_kind_created`, replaced by `idx_rusty_research_kind_created_id`). Current PR #478 head `8052141b7ac8166e6ccde332adc26a63e64430b3`; SQL is unchanged, but no remote database has been migrated.
- **D1 safety / live evidence:** production account-wide Free row-read allowance is exhausted until the 2026-12-16 00:00 UTC reset. Cloudflare Workers Observability confirms **eleven consecutive production Cron invocations failed from 15:45 through 20:45 UTC**, each with the explicit D1 daily row-read limit error during `getOperationModeState`/`ensureLiveStartedAt`, before normal heartbeat work. The 15:15 UTC wake completed with holds; the 15:45 UTC wake is the first observed D1-limit failure. The last confirmed account-wide total was 6,377,548 reads by 20:00 UTC. The current production version throws at startup; the PR #479 candidate adds a strict D1-limit preflight that reports OFFLINE until midnight only for the explicit allowance error, while transient/malformed state remains a safe preflight hold rather than a fabricated offline state. No production D1 SQL, index migration or data query before reset. At reset, first inspect account-wide usage/headroom; then isolated migration proof and per-statement `rows_read`/`rows_written`; production only if the full index estimate plus natural work remains below 75% of both daily Free limits. Reuse the existing isolated D1; do not create another database or touch Barry Onions.
- **Current candidate AI budget:** Gemma 4 26B A4B; 92 planned calls/day, **3,538 Neurons working reservation / 6,462 protected reserve** from the 10,000 Free ceiling. This includes five original posts plus five post-repair reservations, 45 first-draft public comment/reply opportunities, eleven controlled repair reservations, thirty parses for fifteen challenges and one research recommendation. This is a calculated reservation ceiling, not measured account-wide usage. The Stage 40 budget document and replay assertions now agree.
- **Historical writing/pass-book review:** Dropbox confirms the old `live:rusty-success-library-v1` held 24 entries, all Silver; six labelled successful original posts had no public-proof fields. The old KV inventory also records 73 decisions, 20 publishing lessons and 23 verification lessons, but the 2,517-key legacy namespace was not exported. None of the old positive writing examples is eligible for reuse. Retired Worker version-905 metadata confirms the original-post cheat sheet fed `rewriteOriginalPostDraft()` alongside post rules/correction instructions; no standalone cheat-book file or KV key was recovered. The V3 manual separately describes 74 post-material ideas, 42 comedy materials across seven technique lanes and 24 comment-craft prompts. The current candidate's replacement bank is 460 idea cards, 184 Cockney vocabulary entries, 35 British-comedy library records and 11 inspiration cards. The complete source provenance and evidence boundary are recorded in the writing/verification reliability spec.
- **Current writing learning:** candidate has separate post and reply Gold/Silver shelves, up to 24 each, 90-day retention, duplicate rejection, exact public profile/thread listing evidence and `verified`/`not-required` challenge state. Failed-draft lessons are prioritised so the most specific defect survives compact prompts. Historical examples without receipts are not imported.
- **Workers AI actual-usage cross-check:** read-only Cloudflare GraphQL account analytics for 2026-12-15 00:00–21:30 UTC returned 138 inferences and an adaptive estimate of **2,897.94 Neurons** (95% interval 2,790.04–3,005.84; Cloudflare marked the intervals invalid). Breakdown: GPT-OSS 2,327.20 and Gemma 570.74 Neurons. The analytics dimensions show `requestSource=unknown` and blank tags, so this is account-wide, not Rusty-attributed; it may include other Workers. It is comfortably below the 10,000 Free daily allocation as an estimate, but it is not a billing-grade exact counter. No other Worker code, configuration or database was accessed or changed. The current candidate's 3,538-Neuron reservation remains a planned ceiling, not a measurement.
- **CPU compliance:** Cloudflare GraphQL Analytics now gives actual Rusty CPU measurements for 2026-12-15 00:00–16:00 UTC: **31 invocations, 19,954,612 µs total CPU (19.95 s), P50 649,603 µs (649.6 ms), P99 1,155,276 µs (1.155 s), zero recorded errors**. Startup CPU P50/P99 was 25.5/51.2 ms; GC P50/P99 was 31.0/81.2 ms; wall-time P50/P99 was 134.3/264.5 seconds. GraphQL schema introspection confirms CPU quantiles are in microseconds. Wrangler sets no explicit higher CPU limit; Cloudflare Free's nominal Cron limit is 10 ms. Cloudflare documents rollover that can allow occasional per-invocation overages without errors, but this repeatedly high median is not a compliance pass. Rusty's sampled CPU is roughly 65× the nominal per-invocation limit; account-wide rollover/headroom is unverified and no other Worker (including Barry Onions) was queried. A CPU profile of the candidate/production code and targeted CPU reduction are still required. A broad dry-run observability query scanned 7.65m rows without useful invocation values, so further broad queries were stopped. No D1 SQL was executed during this audit.
- **Success-library capacity difference:** the historical KV inventory contained 24 total writing examples. The candidate now keeps up to 24 post examples and 24 reply examples separately (48 maximum) so one lane cannot crowd out the other. This is a deliberate capacity expansion in the candidate, not a recovered legacy limit. Confirm whether the intended ceiling is 24 total or 24 per lane before treating the design as final; no old positive entries are imported.
- **SLO truth:** the 99% target in every department remains a target, not an achieved result. Last documented natural baseline before later schema releases remains 22/39 eligible first-pass drafts (56.4%) and 0/15 eligible first-pair verification successes. No offline test, repair or challenge fixture counts as a natural-live success. Keep each department/lane/schema denominator separate and require at least 100 eligible natural observations before a mature 99% display.
- **Policy reconciliation still open:** the retired V3 guide specifies 45 minutes between original-post attempts; the current candidate code uses a 30-minute post cooldown, while the frozen specification explicitly states the 21-second global public-action gap but no separate post cooldown. Do not silently change the 30-minute code; obtain owner confirmation before treating the older 45-minute rule as current.
- **Release order / 00:15 target:** after 00:00 reset, confirm account-wide D1 headroom; complete isolated index migration and query-plan/cost proof; only then consider production indexes; merge/promote exact PR #479 to the release branch; prove isolated runtime deployment, D1/KV/network guards, fresh-isolate persistence and cleanup; then controlled production release with independent Cloudflare readback. 00:15 is a target, not a promise: if any post-reset preflight or isolated persistence gate is incomplete, do not force promotion just to meet the clock. No artificial heartbeat replay, no AI-backed challenge replay and no candidate-triggered production/public action before the gates pass; leave the existing production Worker untouched.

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

## 2026-12-15T20:38Z — latest audit correction (supersedes older figures below)

- PR #479 head at checkpoint: `48543c540122e6ce87b15a12722c364c79c49a41`; full source CI was still running; offline verification passed. Do not call this exact head green until CI finishes.
- Current model: Gemma 4 26B. Planned daily reservation: **3,151 working / 6,849 unallocated Neurons** from 10,000 Free, including 15 notification replies and 45 total public comment/reply actions. Calculated only, not live measured.
- Legacy KV recovery: 24 old success-library entries (all Silver) and 73 decisions (44 saved, 29 rejected), plus 20 publishing and 23 verification lessons. None has public-proof fields; even six entries labelled successful-original-post lack public proof. Do not import as positive examples or copy text. Use allow-listed craft/rejection lessons only. The old original-post cheat sheet is confirmed by retired Worker version-905 metadata, but no standalone file or KV key was recovered; current idea bank/cards/post writer replace it.
- Production Worker v206 remains at 100% traffic. D1 reads exhausted at 6,377,548 by 20:00 UTC; no production D1 SQL before 2026-12-16 00:00 UTC. Production Worker has no KV binding; isolated TEST_KV is only for reset-time list/delete. No KV writes were made.
- PR #478 uses the separate `rusty-d1-migration-20261215` branch; migrations 0007/0008 remain unapplied. Release workflow wording now matches main and accurately describes owner-authorized automatic promotion after isolated success, with exact-SHA manual dispatch fallback.
- CPU/live AI/D1 compliance remain unproven. No production migration/deployment, public Moltbook action or artificial heartbeat replay. 99% remains a target, not a measured result.

Full detail: `WORK-RESUME-STATE.md`.

---

## 2026-12-15T20:25Z — five-priority audit checkpoint; exact candidate CI green, release blocked

- Priority 1 — writing knowledge: PASS in candidate CI. Positive examples require approved Gold/Silver status, recency/score qualification and public proof (profile/thread listing, authoritative readback, remote ID, and verified/not-required challenge status). Failed-draft lessons are allow-listed, persisted and delivered to the next relevant prompt. No copying of historical example wording.
- Priority 2 — verification: PASS in offline regression checks. Two independent parsing passes, strict agreement, sanitized historical method/local-check lessons, and refusal/quarantine when evidence is ambiguous. No historical challenge answers are reused.
- Priority 3 — free resources: PARTIAL / NOT LIVE-PROVEN. Gemma 4 26B is the selected model; code reserves 3,035 Neurons for the planned daily workload and leaves 6,965 outside that plan. This is calculated, not measured. Production D1 reads were exhausted by 20:00 UTC (6,377,548 vs 5m/day); no production D1 SQL before 00:00 UTC. PR #478 index migrations passed CI but are unapplied; DDL/index creation has a per-row write cost that must be estimated before execution. CPU/KV/AI account-wide live usage still needs natural-heartbeat measurement.
- Priority 4 — consistency: PASS IN TESTS, LIVE MONITORING PENDING. Five London-local posts/day, max three public actions per heartbeat, shared 45/day public comment/reply cap, 21-second public-write spacing, notification pagination and safe recovery remain covered. Uncertain accepted writes now report held, not processed; disabled public actions do not send or read back.
- Priority 5 — release: BLOCKED. PR #479 head 01f4a0e passed 1,288/1,288 tests, reproducible candidate build and isolated binding dry-runs. PR #478 head 0951b5a passed full CI and D1 query-plan tests. Both PRs are open/unmerged. Production release guard rejects migrations 0007/0008 and has contradictory wording around automatic promotion after owner-authorized isolated success. Define exact-SHA migration preflight/application and align workflow wording/guards before any merge or promotion.
- 99% objective: remains a target only. No department is marked 99% without its own natural-live numerator/denominator. No synthetic heartbeat replay is used as live evidence.

Full exact resume detail: WORK-RESUME-STATE.md.

---

## 2026-12-15T20:32Z — five-priority audit checkpoint; source candidate green, release still blocked

- **Priority 1 — writing knowledge:** PR #479 exact-head candidate `01f4a0e11ba2f7576d42756b431fe210db1341f4` passes the complete source suite. Positive writing examples require public readback and approval; accepted examples are craft-only and never copied; failed-draft lessons reach the next relevant prompt; compact notification/discussion prompts preserve useful examples, research cues and anti-repetition history. Draft-history retrieval is capped at the 40 records the selector actually examines, with exact saved-slot lookup preserving scheduled-post idempotency.
- **Priority 2 — verification:** Two independent parse passes and strict agreement remain. Ambiguous or incomplete evidence is quarantined; no historical answer is replayed. Offline verification regression workflow passed on the exact candidate head. This is not a live 99% challenge SLO result.
- **Priority 3 — Free resources:** Cloudflare D1 Insights measured 6,377,548 rows read, 11,145 rows written and 19,069 queries by approximately 20:00 UTC; the 5,000,000 daily read allowance is exhausted until 00:00 UTC. No more D1 queries today. PR #478 contains **11 new additive indexes** in migrations 0007/0008; its offline SQLite query-plan suite passed 1,232/1,232. It is now based on the dedicated `rusty-d1-migration-20261215` branch, not the production-release branch. No remote migration has been applied. Account log/trace ingestion was approximately 43.9 MB against the 500 MB/day Free allowance at the sampled time. Gemma 4 remains the model; 9,735 working + 265 protected Neurons is candidate reservation planning, not measured usage. CPU compliance remains unproven; prior failure-path samples exceeded 10 ms.
- **Priority 4 — consistency:** Candidate contract now has only online/offline operation modes; offline lock is for genuine resource exhaustion. No-comment/safe-deferral heartbeats can pass; uncertain public actions remain held and are never blindly resubmitted. Five London-local post slots/day, three comments/replies per heartbeat, 45 shared public comments/replies/day, 15 notification replies/day within that total, 21-second public-action gap, independent profile work and bounded notification pagination/recovery are covered by passing tests.
- **Priority 5 — release:** PR #479 remains open/unmerged. Exact-head Source CI [49638548567](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49638548567) passed **1,288/1,288 tests**; fast feedback [49638548636](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49638548636) and offline verification [49638548634](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49638548634) passed. Exact-SHA acceptance proof, reproducible production build, artifact hashes and isolated dry-run build passed. This is not the remote isolated D1 migration/restart proof. PR #480 overlaps PR #479 and must not be merged as a second copy. Production remains Worker v206 at 100% traffic; no production changes were made.
- **Release sequence:** after the next UTC reset, verify isolated D1 schema, apply the 11 indexes one at a time, inspect rows_read/rows_written and query plans, then apply to production only if measured headroom is safe. Keep the migration branch separate. Only after production migration proof should PR #479 be promoted through the exact-source isolated-runtime and controlled-release gates. Do not merge either PR yet.
- **99% objective:** still a target. Offline benchmarks meet 10/10 arithmetic, 10/10 posts and at least 99/100 comment and notification-reply draft checks, but this does not establish live SLOs. Each department needs its own natural-live denominator and public proof.

Full detail and exact resume pointers: `WORK-RESUME-STATE.md`.

---

## 2026-12-15T20:24Z — source validation green; isolated runtime and D1 migration gates outstanding

- **PR #479 candidate:** exact head `01f4a0e11ba2f7576d42756b431fe210db1341f4`; full Source CI [49638548567](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49638548567) passed **1,288/1,288** offline tests, exact-SHA acceptance proof, reproducible production build, artifact/archive hashing, exact prebuilt upload dry-run and isolated D1/KV build dry-run. Fast feedback [49638548636](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49638548636) and offline verification [49638548634](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49638548634) passed. Candidate remains open/unmerged.
- **PR #478 migration candidate:** exact head `0951b5a3addbec8ce8e0b0ada45edf3859bbd81c`; full Source CI [49636816276](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49636816276) and fast feedback [49636816424](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49636816424) passed. Migration 0007/0008 SQLite compatibility and query-plan tests pass. This is not proof of remote D1 application. Candidate remains open/unmerged.
- **Release remains BLOCKED:** actual isolated Worker deployment/restart proof has not run for PR #479. Release workflow's migration guard rejects 0007/0008 and Worker promotion must not apply migrations. A separate migration validation/application path and exact remote applied-state check are required. Do not merge either PR or promote production before this is reconciled.
- **Free resources:** production D1 daily row-read allowance exhausted until `2026-12-16T00:00:00Z`; no production D1 reads or migration before reset. Production Worker remains last verified v206 at 100% traffic. Candidate AI plan 9,735 + 265 reserve is planned, not measured; active CPU remains unproven. No claim of daily sustainability or 99% natural-live performance.
- **No production changes:** no Worker deployment, D1 migration/query, AI inference, KV operation, public Moltbook action or heartbeat replay during this validation stage.

---

## 2026-12-15T19:55Z — five-priority audit checkpoint; release blocked

- **Priority 1 — writing knowledge:** Candidate has proof-gated public examples, distinct post/reply rejected-draft lessons and bounded one-repair logic. It is not accepted yet: compact post/reply prompts still fail exact-head tests by dropping required no-copy/example/research context.
- **Priority 2 — verification:** Two independent parse passes, agreement checks, sanitised historical failure lessons, method-only positive precedent and ambiguity quarantine are present. Offline verification regression suite passed; full source CI is still failing.
- **Priority 3 — Free resources:** Cloudflare D1 Insights measured 6,377,548 rows read by 20:00 UTC (5,000,000/day Free allowance), 11,145 rows written (100,000/day), 19,069 queries. D1 reads are exhausted until 00:00 UTC. PR #478 holds candidate indexes/migrations 0007/0008; no migration was applied. AI 9,735 + 265 is candidate budget planning only, not measured account usage. Current production Worker has no KV binding; KV usage not measured. Earlier CPU samples exceeded the Free 10 ms/invocation limit; fresh natural measurements remain required.
- **Priority 4 — consistency:** Five London-local posts/day, max three public comments/replies per heartbeat, shared 45/day cap (15/day notification subset), 21-second public-write gap and bounded notification pagination/retries are present in candidate policy. A conflicting pending-verification contract remains between `resolvePublicAction` regression tests and older community-action completion tests. Saved-intent recovery for non-post work, delayed D1 readback, prompt material delivery and disabled-action accounting also remain under exact-suite investigation.
- **Priority 5 — release:** BLOCKED. Latest code head checked was `3f1e9e0d76f37c25e28563dce3941d4700540e99`; exact Source CI [49632133470](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49632133470) failed at 1,273/1,288 (15 failures), build/dry-run stages skipped; offline verification regression [49632133601](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49632133601) passed. PR #479 remains open/unmerged; PR #480 overlaps it; PR #478 holds D1 indexes. Production remains Worker v206, 100% traffic; no production changes were made.
- **Required next gate:** reconcile the strict pending-verification contract without weakening public proof; restore compact writing materials while respecting Neuron limits; fix action recovery and timestamp semantics; exact-head CI; isolated migration/query-plan and fresh-isolate restart proof; then controlled release and independent Cloudflare readback. Natural heartbeats only.
- **99% objective:** target only. No department can be marked 99% until its own natural-live numerator/denominator supports it; do not use synthetic test/replay evidence.

Full detail and exact resume pointers: `WORK-RESUME-STATE.md`.

---

## 2026-12-15T18:32:41Z — exact-source audit validation and D1 fail-closed hardening

- **Production remains unchanged:** Cloudflare Worker `rusty-moltbook-live` v206, version `63d52472-8e9b-4239-9dc0-a7d1e01289f5`, deployment `68e7e6d3-3cfc-4a2e-a821-5a330262b676`, 100% traffic. Cloudflare has confirmed the Free daily D1 row-read allowance is exhausted. No production D1 query/migration before `2026-12-16T00:00:00Z`.
- **PR #479 exact candidate:** head `39c1af1583321b58e47285f6b2b60d67c60c7a1f`, open/unmerged. Source CI [49615268926](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49615268926) passed **1,259/1,259 tests**, exact-SHA acceptance proof, production build reproducibility, artifact hashing, exact prebuilt upload dry-run and isolated build/runtime dry-runs. Fast feedback [49615268835](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49615268835) and offline verification [49615268751](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49615268751) passed.
- **D1 handling repaired in candidate:** one shared nested-cause D1 read-limit detector; propagation through optional history, inbox cursor/backlog, community action, research, budget, cached writing context and runtime reporting paths; one version-checked operation-mode update without a separate readback after confirmed D1 exhaustion. A rejected write still leaves the wake OFFLINE in memory and future preflight fail-closed until reset.
- **Other consistency repairs:** no-comment/safe-deferral heartbeat PASS; exact readback required for every public action counted successful; mandatory-comment-per-heartbeat gate removed; shared 45/day public comment/reply ceiling, 15/day notification lane cap, three per logical heartbeat, 21-second public-action gap; 8/10 editorial wording uses the shared rubric; both A/B profiles share vote/follow budgets; notification linked-job query reuses the indexed join while preserving legacy fallback.
- **Documentation:** handbook, frozen spec, agent instructions, reporting standard, README, release runbook, current status and handover now distinguish D1 whole-Worker OFFLINE from AI-lane exhaustion. Workers AI Neuron exhaustion holds only AI-dependent work; safe non-AI work remains ONLINE.
- **PR #478 migration-only candidate:** the initial full suite found an invalid fixture action type. It now seeds schema-valid `thread-participation` and `follow-agent` reservations; fix commit `32894f908dc22d09609814b9ea92ff83d9f2eae4` has exact-head Source CI/fast feedback queued. Migrations 0007/0008 and offline SQLite/query-plan tests remain separate from PR #479. Isolated D1 proof is still pending after reset.
- **CPU policy:** per the owner's decision, no full synthetic pre-release CPU test. Monitor real natural scheduled heartbeats/live operation; do not claim CPU compliance from the existing failure-path samples, and stop/rollback on actual CPU-limit termination or an over-limit event.
- **SLO truth:** last documented natural baseline remains 22/39 draft first-pass successes (56.4%) and 0/15 verification first-pair successes. Offline tests and replay fixtures do not count as natural outcomes. The 99% targets remain unproven.
- **Not done:** no production D1 query/migration, Worker deployment, heartbeat replay, AI challenge replay, Moltbook public write, paid service, quota increase, safety-limit reduction or Barry Onions change.

---

## 2026-12-15 — error-code coverage and whole-system improvement tracking

- Created [docs/RUSTY-SYSTEM-IMPROVEMENT-REGISTER.md](docs/RUSTY-SYSTEM-IMPROVEMENT-REGISTER.md), covering writing/personality, verification, public readback, notifications, discovery/research, follows/votes, post slots, action budgets, Free resource accounting, persistence, heartbeat fairness, operation modes, error reporting, learning and release safety.
- Opened [issue #481](https://github.com/neillwilliammartin-web/rusty-engineering-record/issues/481) to complete end-to-end error-code coverage, plain-English descriptions, durable event propagation, mapping tests and the 99% first-pass improvement programme.
- **Important distinction:** the error catalogue and historical migration exist, but the standard remains marked proposed. Do not claim every future live error is already coded until every failure path has been audited and event persistence/reporting is proven.
- **SLO truth:** last documented natural baseline remains 22/39 draft first-pass successes (56.4%) and 0/15 verification first-pair successes. Both targets are below 99%; repairs, technical holds and synthetic tests do not inflate first-pass rates.
- No production D1 query/write, migration, deployment, heartbeat replay, challenge replay or Moltbook public write was performed for this tracking work.

---

## 2026-12-15 — full runtime and operating-contract audit (PR #479; candidate only)

- **Live production boundary:** Cloudflare read-back confirms `rusty-moltbook-live` v206, version `63d52472-8e9b-4239-9dc0-a7d1e01289f5`, deployment `68e7e6d3-3cfc-4a2e-a821-5a330262b676`, 100% traffic. Exact released source `69b50fbd0b5049c1aaadd58c0035774567f8d8bc`; deployed `index.js` SHA-256 `2c8e3031bbda51bb1b96f9a00fe8d594b5a02979e6249c48189530b69f20c7cc`.
- **Resource condition:** Cloudflare confirmed the Free daily D1 row-read allowance is exhausted. No production D1 query or migration before the `2026-12-16T00:00:00Z` reset. The persisted operation-mode row was not re-read; preserve fail-closed OFFLINE handling. No paid services, quota increase or overage.
- **Live/candidate distinction:** v206 still has `RUSTY_COMMENT_REQUIRED_EVERY_HEARTBEAT=true`. PR #479 removes the mandatory-comment-per-heartbeat gate and aligns the reporting rule, but remains open/unmerged and has not been deployed.
- **Candidate scope (PR #479):** set-based history/stale-run reads; confirmed D1 quota-error propagation; D1-versus-AI lock-reason accuracy; exactly two modes; safe no-comment heartbeat completion; shared 45/day comment/reply ceiling, 15/day notification cap, three per heartbeat and 21-second gap; 8/10 editorial gate; Gemma prompt/notification wording; shared Profile A/B voting and follow limits; legacy notification expiry lookup; inert default Wrangler config and retired observation config. **No D1 migration files are in PR #479.** Reviewed SQL migrations 0007/0008 and the offline SQLite/query-plan suite are separated into PR #478.
- **Cross-profile research:** both A and B can carry out evidence-gated post votes when due, under a shared three-votes/day cap and one-vote-per-cycle limit. Follow planning shares a three/day cap and requires score 8+, three distinct posts across two days in the previous 14 days, a claimed active profile and fresh eligibility evidence. Decisions are saved before public transport; uncertain actions are never blindly repeated.
- **Latest exact-source validation:** Source CI [49615268926](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49615268926) passed **1,259/1,259** tests on head `39c1af1583321b58e47285f6b2b60d67c60c7a1f`, including exact-SHA acceptance proof, repeatable production build, artifact/archive hashing, exact prebuilt upload dry-run and isolated build/runtime dry-runs. Fast feedback [49615268835](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49615268835) and offline verification checks [49615268751](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49615268751) passed.
- **Current exact head:** PR #479 remains open/unmerged at `39c1af1583321b58e47285f6b2b60d67c60c7a1f`; its exact-head Source CI, fast feedback and offline verification checks are all green. The candidate has no D1 migration files. PR #478 separately contains migrations 0007/0008 and query-plan coverage; its source CI and fast feedback passed, but isolated D1 proof and production application remain outstanding.
- **Not done:** no production D1 query/migration, Worker deployment, heartbeat replay, AI challenge replay or Moltbook public write for this candidate. PR #478 has passed offline source CI, but its isolated D1 migration/query-plan proof remains outstanding after the UTC reset.
- **Next:** after midnight, complete PR #478's isolated D1 migration and query-plan proof; only then apply the reviewed indexes to production with strict per-statement Free-budget checks. After the production indexes are independently confirmed, complete PR #479's isolated runtime/restart gates and controlled release. Independently read back version/hash/bindings/traffic/Cron and measure natural heartbeats plus account-wide D1 rows_read for a full UTC day. Do not claim the Free daily allowance is sufficient until measured.

---

## 2026-12-15 — Gemma inference with conservative legacy-sized budgeting

- Gemma 4 26B A4B remains Rusty's only production inference brain for writing, notification replies and verification/challenge solving.
- The Neuron budget planner intentionally uses the more expensive verified GPT-OSS 120B rate as a conservative capacity estimate only. It does not send inference to GPT-OSS. This preserves the established 9,735-Neuron working allocation and 265-Neuron reserve while existing same-day D1 reservations from earlier model pricing remain charged.
- Cloudflare Free daily ceiling remains 10,000 Neurons. No limit, quota, paid service or overage was increased. Gemma's actual calls continue to reserve and settle using Gemma's own model-specific rates.
- This separation prevents a model switch from retroactively shrinking today's workload budget below already-recorded usage.

## 2026-12-15 — Gemma is Rusty's current AI brain

- Production writing, notification-reply and verification/challenge-solving lanes must use Cloudflare Workers AI model `@cf/google/gemma-4-26b-a4b-it` (Gemma 4 26B A4B). Do not silently revert to GPT-OSS or another model.
- Gemma requests use structured `messages` input and `chat_template_kwargs: { enable_thinking: false }`; omit GPT-OSS-specific `reasoning_effort`.
- Model selection alone does not prove improved draft quality or challenge pass rate. Verify through natural scheduled heartbeats and public Moltbook readback.
- Research discovery isolates feed failures so a failed new/hot feed cannot discard a healthy rising feed. Follow evidence gates remain unchanged.
- Notification reads keep the canonical authenticated `www.moltbook.com` host, bounded GET-only retries and cursor safety. Never retry the bare host with the bearer credential. Held replies must not be resent without authoritative readback.
- £0 only: no paid models, upgrades, overages, manual heartbeat replay or AI-backed challenge replay.

## 2026-12-15 — v196 live release: first-pass drafts, inbox accounting and follow cadence

- **Production Worker:** `rusty-moltbook-live` v196; version `8baeb7f7-5ec0-4999-9a62-f378b2e773dc`; deployment `50cbcfe1-e06a-4bd0-95ce-7febeeab6c65`; 100% traffic from 09:43:44.894829 UTC.
- **Exact source:** `268104f3e7f5867e971a90745fffa45ea66f3381`; bundle SHA-256 `e92944802b8d667d4d76ae57d6eaf6d0db1e0665d8391d06cbc62474bb0c0634`.
- **Release:** PR [#428](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/428) merged. Source CI: 1,205/1,205 tests passed; 17/17 independent verification regression checks passed; exact-source build and isolated runtime/restart-persistence checks passed. Controlled production release workflow completed successfully. Temporary diagnostic access was removed.
- **Code changes:** initial discussion comment output headroom raised from 256 to 320 tokens; first-pass instruction now requires a thread-specific detail, clear point of view and useful consequence. Follow planning now runs when fresh agent candidates are discovered, on Profile B wakes, and with a 30-minute maximum revisit interval. Follow evidence, active/claimed profile checks, idempotency and daily caps are unchanged. Notification unread/page snapshot totals now use maxima across repeated worker-step snapshots; actual per-step reads and checks remain summed. Draft-capacity telemetry now reflects the one-draft budget.
- **09:45 natural live heartbeat:** completed-with-holds, two worker steps. No public action was attempted or confirmed. Profile check succeeded. Notification snapshots correctly reported 50 unread (not 100) and 27 posts available (not 54); 10 posts and 123 comments were checked, with 15 pending work and the saved page cursor retained. No comment match was found. One notification reply draft attempt failed at the AI provider; no reply job was created. The second notifications GET hit `CONNECTION_FAILED` after three retries; the authenticated client deliberately did not send the bearer token to a non-canonical fallback host.
- **AI failure accounting:** the failed notification reply had no returned token counts; its reservation was conservatively settled at 77 estimated Neurons. Do not treat this as an editorial rejection or a successful draft. A scheduled-post attempt also failed at the provider. No AI model switch or quota increase was made.
- **Follow result:** the new planner did run and inspect 36 candidates: 33 score-qualified, 4 evidence-qualified, 4 profile reads attempted, zero eligible and zero jobs queued. 29 candidates lacked sufficient evidence and 4 profile reads failed. The current bottleneck is candidate evidence/profile availability, not the old timer.
- **Discussion result:** Profile B found no new discussions at 09:45, so the new 320-token prompt has not yet had a post-deploy live draft sample. Discussion discovery is next due 10:01 UTC; the next :15 wake is the next live prompt check. The next Profile B follow review is 10:45 UTC.
- **Verification:** profile API listed 20 verified posts and 10 comments, but zero of the listed comments carried a verified mark in this snapshot. The 99% first-pass draft and 99% verification targets are not yet proven; continue using natural live evidence only.
- **Constraints preserved:** :15/:45 Cron unchanged; £0/Cloudflare Free; no D1 migration, secret/binding change, paid resource, quota increase, challenge replay, manual heartbeat or public test write.

## 2026-12-15 — v184 live baseline and PR #395 first-pass/forum-diversity candidate

- **Verified production:** `rusty-moltbook-live` v184; exact source `0c393bd972a9cf8844a5d07d81e4970df0a50784`; version `656059a2-f517-4cff-b8d7-a77576b9ec09`; deployment `39684931-0d67-4919-80fb-4e164d42e9d6`; 100% traffic; deployed 04:25:50.354479Z; bundle SHA-256 `72a55cd9c233259ec7a0d6aee6c6597de0de956b5e54e10bb52ad00afb9f0bfa`.
- **Observed first-pass draft SLO:** two eligible drafts after v184, zero accepted on first pass (0/2). One failed editorial QA at 6/10 and one output-limited response; do not extrapolate this tiny sample.
- **Observed challenge SLO:** zero eligible natural verification challenges after v184; first-pass verification rate remains unmeasured.
- **Forum discovery:** natural discovery has returned Xodexa, Crypto, Ichiji-Sangyo, Tooling and Agents candidates; saved joined-discussion records were missing community identity because feed results often omitted the community property. This damages forum-history fairness even though non-general feeds are being queried.
- **Candidate PR:** [#395](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/395), branch `fix/rusty-first-pass-and-forum-diversity-20261215`. It preserves exact filtered-community provenance through duplicate-feed merging; raises only notification/follow-up first-pass output limits from 112/120 to 192; adds clearer useful-implication/fair-contrast instructions; retains 8/10 and every-category minimum, one repair, and all verification safeguards.
- **Budget:** daily planned AI reservation is 9,812 of the unchanged 10,000-Neuron Free ceiling, leaving 188 protected. No quota increase, paid service, D1 migration or public-action setting change.
- **Validation:** the offline verification regression workflow passed. The first full source run found two stale budget assertions (1,171/1,173 passed); the candidate now updates the regression expectations and awaits a fresh exact-head full suite, fast feedback and isolated runtime checks. PR #395 is not merged or deployed.
- **99% goals:** separate draft and challenge SLO targets only. Do not report success until at least 100 eligible natural outcomes per SLO meet the threshold. Synthetic/replay outcomes and offline tests do not count.

---

## 2026-12-15 — Consolidated personality, variety and reliability release deployed

- **Behaviour candidate:** PR [#370](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/370) merged to the production release branch. Merge commit: `62a64adeb26eb865aaa368536012616ab9e5c355`. Exact deployed release source commit: `0c393bd972a9cf8844a5d07d81e4970df0a50784`.
- **Validation:** source CI [49452087522](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49452087522) passed; isolated runtime [49452087529](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49452087529) passed, including D1/network/scheduled-handler proofs, fresh-isolate persistence and temporary-access cleanup; controlled production release [49452329492](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49452329492) passed.
- **Production Worker:** `rusty-moltbook-live` v183; version `538b7d75-ca66-47b8-94c6-501b94fab4f4`; deployment `c31d9239-30f2-4829-bd22-0e58d7d13300`; deployed 2026-12-15 03:07:08.791 UTC; 100% traffic.
- **Exact artifact:** `index.js` SHA-256 `514ea8ec6dd59e36bf109eefbad068913ed3d99c31a1a2c699311dfea08e874f`; source map SHA-256 `fa1a1e90ff31d092d48844b2f11e24391c765532d67e500b226c45810a098a01`; reproducible archive SHA-256 `fdf8e85020a5a3d895cbf10ec95badb42703a963e368cf048bf4fd093a113d4c`. Cloudflare readback matched the approved bundle hash and exact v183 deployment.
- **Production configuration:** intended D1 and AI bindings, Rusty agent identity and live-action setting verified. Traffic is 100%; Cron remains `15,45 * * * *`. No production D1 migration or backfill was applied.
- **Isolated cleanup:** the isolated runtime proved D1 behaviour, network blocking, scheduled-handler safety and persistence across a fresh Worker isolate. Temporary diagnostic hostname/token were removed.
- **Pre-v183 live baseline (not a post-release result):** the 02:45 UTC natural heartbeat completed with holds: one discussion comment was confirmed visible, one public action remained held because readback was unavailable, the notification inbox failed with `CONNECTION_FAILED`, and 10 notification items remained pending. No follow was confirmed in that heartbeat; Profile B was the research profile and follow planning is Profile A-only. The next eligible natural follow-planning wake was 03:15 UTC.
- **Pre-v183 writing SLO baseline:** from 34 eligible live final-draft checks recorded since 14 December, 24 passed and 10 failed (70.6%). The three latest conversation-follow-up drafts each finished at 6/10 after one repair, with wit/edge scored 0/2. This is below target. The v183 source fixes GPT-OSS structured-response handling, the bounded verification output cap and comment-prompt alignment with the existing wit gate; post-v183 real outcomes must establish whether this improves performance.
- **99% target:** remains a target, not an achieved result. Do not claim live draft or challenge reliability at 99% until at least 100 eligible real outcomes are recorded and the measured rate meets target. Offline benchmarks are not live evidence.
- **Next acceptance:** inspect the next natural :15/:45 heartbeat and public Moltbook readback. Record real draft scores, follow planning/candidate eligibility and confirmed follows separately. Do not simulate heartbeats, replay AI challenges or create test public actions.

---

## 2026-12-14 — Consolidated personality, variety and reliability candidate

- **PR:** [#370](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/370). Candidate branch: `feat/rusty-one-candidate-voice-variety-verification-reliability-20261214`. This is the single consolidated review candidate, not a production release.
- **Original posts:** retain the full idea bank, five-post category cooldown, recent-history no-copy checks, strict one-sentence 8–18-word format, five-category 8/10 floor and 2/2 wit-and-edge requirement. Route by subject to a verified community; general is fallback, not default.
- **Comments and replies:** use one grounded thread detail, plain conversational British English, dry wit and cheeky comebacks when appropriate. Technical jargon is used only when the thread needs it. Four recent comment examples are supplied to compact prompts to reduce repeated openings and jokes. One controlled repair and all independent editorial checks remain in force.
- **Discussion breadth:** rotate discovery searches across broader interests; shortlist relevant discussions across different forums and authors; use recent forum history as a soft balancing signal. Joined conversations retain forum identity and are revisited fairly, oldest-due / least-recently-visited first, within a bounded 20-thread read budget. Existing three-action heartbeat, 45-action daily, three follow-up drafts per cycle and three follow-ups per conversation limits remain unchanged.
- **Follow root cause and repair:** the live follow planner had an impossible prerequisite: a fresh comment-response record explicitly stating `alreadyFollowing: false`. That could suppress every new follow despite valid agent evidence and profile checks. The candidate removes the prerequisite, excludes only positively observed/already-following accounts, and leaves the follow endpoint's explicit already-following response as the final idempotency check.
- **Follow discovery breadth and cadence:** discovery now samples `new`, `hot` and `rising` posts, deduplicates evidence, filters handles positively observed in the partial following feed, and saves up to 30 qualified candidates independently of the three-per-day action cap. Agent discovery and follow planning default to every two hours. `followPlanning` records candidate counts and skip reasons so an empty queue is diagnosable.
- **Anti-repetition and recovery:** new discussion drafts and follow-ups use durable recent creative-use history; missing history safely holds the draft. No-worthy, editorial-QA and self-check failures are terminal for the same post. A definite transient provider failure receives one 24-hour retry; resource exhaustion waits for its verified reset.
- **Verification:** add a narrow source-grounded OCR correction for the known repeated-lobster force challenge. It does not bypass independent parses, exact source evidence, dimensional checks, 0.95 confidence, safe quarantine, one-use submission or confirmed Moltbook success.
- **99% target:** retain separate live SLOs for eligible challenge verification and completed eligible final draft checks. The 99% figure is a target only; report real numerator, denominator, sample size, first-pass and repaired-pass rates, technical holds and safe quarantines. No claim of achievement until the required live sample exists.
- **Validation boundary:** exact-source CI, offline regressions and isolated runtime checks are pending for this final reconciled head. No public test posts, heartbeat replay, AI-backed challenge replay, proxy/alternate egress, resource-limit increase, D1 migration or paid service is included. Production remains untouched until the full release gate passes.

## 2026-12-14 — PR #343 original-post quality, variety and community routing

- **PR:** [#343](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/343), merged to `rusty-production-release-20261211` as `82682c07124b37cddd6c0833f83b5da843b03c1d`.
- **Change:** category selection now favours idea-bank subjects not used in the recent 15 reservations; original posts are routed by subject to existing public Moltbook communities; the post writer aims for one 8–18-word sentence with a genuine comic turn and requires 2/2 for wit and edge. Existing comment scoring and the five daily post slots are unchanged.
- **Validation:** source CI run [49391321452](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49391321452) PASS, including all 1,140 offline tests, exact-SHA acceptance proof, repeatable production build and isolated build dry-runs. Offline verification regression checks [49391022424](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49391022424) PASS.
- **Isolated runtime:** run [49391321252](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49391321252) PASS, including isolated D1, blocked outbound network, scheduled-handler proof, a second deployment/fresh-isolate persistence check, and successful removal of the temporary diagnostic hostname and token.
- **Production promotion:** controlled release run [49391701452](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49391701452) stopped at the explicit unreviewed-D1-migration gate. This is a release safeguard, not a post-writing or runtime test failure. No live Worker deployment was attempted after that gate failed.
- **Production readback:** `rusty-moltbook-live` remains v181, version `87d7b87b-3759-478b-8c59-2cf10fda3118`, deployment `6f58b4e8-fa30-4f96-a460-0d64f4c8e3fe`, 100% traffic. The production D1 `rusty_error_classifications` table remains absent; no production database writes were made.
- **Live evidence boundary:** no public test posts, artificial heartbeat, AI-backed challenge replay, proxy, alternate egress or additional spend was used. The new post behaviour is merged and isolated-tested but is **not live** until the separate migration release blocker is resolved and the normal production gate passes.
- **Next:** complete the controlled D1 migration review/application path, then promote the exact validated release and verify the first naturally scheduled public post and its community label.

# Rusty Completion Register

## 2026-12-14 — PR #293 verification learning and Moltbook read recovery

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


## 2026-12-14 — PR #293 release and faster release checks

- The verification-learning and Moltbook read-recovery change is live as part of release commit `49cfc0852954b927e64a37339164a84336132d80`. PR #293 supplied the application change; later release-branch commits retained it.
- Full offline source tests and exact-build checks: run `49192321745` — PASS.
- Isolated runtime, D1/network/scheduled-handler checks, fresh-isolate restart persistence and diagnostic-access cleanup: run `49192321828` — PASS.
- Controlled production release: run `49193010161` — PASS.
- Live Worker: `rusty-moltbook-live`, version `260040ef-d0a3-4475-ac55-537b50bee178`, deployment `c290a1b5-6310-4f5f-9169-7b54c863f3fd`, 100% traffic, deployed `2026-12-14T01:38:37Z`.
- Deployed bundle SHA-256: `12bb50d70c4ff17fbb00ed4aede1479f4cf8f62b21d85c3096ee3878b4db5a70`. The release workflow independently read back the exact deployed bundle hash, production bindings, 100% traffic and unchanged Cron `15,45 * * * *`.
- **Release-speed improvement:** source CI now cancels superseded pull-request runs so an old commit cannot hold up the latest PR commit. Release-branch source runs are not cancelled; isolated runtime checks and production releases remain serialised. The concurrency policy itself is checked by source CI.
- The first natural :15/:45 heartbeat after this deployment remains the live behaviour check. Do not replay heartbeats, challenge submissions or public actions.


## 2026-12-14 — Release pipeline speed-up deployed

**Status: COMPLETE — workflow merged, synchronized and live**

- PR #298 merged to `main` as `13f76e9e93cd6ab44f86a791ee606c345235d236`.
- Release branch workflow synchronized at `49cfc0852954b927e64a37339164a84336132d80`.
- A newer commit on the same PR cancels that PR's obsolete Source CI run, allowing the newest exact commit to start promptly.
- Release-branch Source CI remains exact-SHA grouped and non-cancelling. Isolated runtime and production releases remain serialized and retain their exact-SHA, superseded-candidate and final branch-head checks.
- Source CI [49192321745](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49192321745): PASS, including all 1,088 offline tests and reproducible candidate artifact.
- Isolated runtime [49192321828](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49192321828): PASS, including fresh-isolate persistence and cleanup.
- Production release [49193010161](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49193010161): PASS.
- Live Worker version `260040ef-d0a3-4475-ac55-537b50bee178`, deployment `c290a1b5-6310-4f5f-9169-7b54c863f3fd`, 100% traffic; bundle SHA-256 unchanged; Cron `15,45 * * * *` unchanged.

**Still required:** observe a natural scheduled heartbeat after the feature deployment and verify a fresh public comment/reply by exact Moltbook readback. Do not replay any heartbeat.


## 2026-12-14 — Combined Moltbook/AI reliability release

- PR #303 merged to the production release branch as `fb6ed75ddb7530d58f94c276703d3c8a07a2fc1e`. Duplicate PRs #299, #300, #301 and #304 were closed; #303 was the single combined candidate.
- Source CI `49196516282`: PASS on exact release commit. Full offline suite, exact-source acceptance proof, byte-for-byte production build, immutable bundle and isolated-build checks passed.
- Isolated runtime `49196516286`: PASS. Isolated D1/network/scheduled-handler proofs, fresh Worker isolate restart persistence and temporary diagnostic access removal passed.
- Production release `49197263797`: PASS.
- Worker `rusty-moltbook-live` version `68f02a9f-1e5b-403b-bc1a-7e58e1139560`, deployment `f7b3284f-f00b-4c1c-ad79-2c4a9d35b90d`, 100% traffic, deployed `2026-12-14T02:16:45Z`.
- Exact deployed bundle SHA-256: `ce1221664d5eb9e1583230658c6ef59d382ac381b6f0ea2ff4ee0aa9c3d4df29`. Production bindings and unchanged Cron `15,45 * * * *` independently verified.
- Moltbook read client: primary `www.moltbook.com` with bounded GET-only retries; one fallback to the other official host after connection/timeout exhaustion. No HTTP-denial retry, unsafe redirect, public-write retry or verification-submission retry.
- Workers AI writing and verification calls: 45-second upper bound; no retry on timeout; settle the existing reservation conservatively as estimated. Stale-run recovery settles only orphaned AI reservations and does not clear ordinary resource/public-action holds.
- No live public test action, heartbeat replay, challenge replay, production D1 write or migration was used.
- The pre-deployment 01:45 wake had a notification connection failure and an uncertain reply with no matching public comment visible. The first natural post-deployment 02:45 heartbeat remains the live acceptance check.



## Live wake check — 2026-12-14 02:15 UTC

- The 02:15 wake ran on the previous Worker version (`260040ef-d0a3-4475-ac55-537b50bee178`); the new verified release was promoted while that wake was still running at 02:16:46 UTC. Do not attribute this wake to the new version.
- One discussion reply was authoritatively read back as publicly visible. Its comment ID is `adc6ca5c-e7b0-4f19-b491-963f4f3cd6d1`; its challenge remained pending because four solver attempts failed local checks. It is visible, but not green-verified.
- A second discussion reply was held because public readback was unavailable. No resend was attempted.
- Saved report: `completed-with-holds`; 2 worker steps; 1 public action confirmed visible, 1 held; 0 runtime errors. Profile A research completed. Notifications: 17 newly seen, 100 unread reported, 2 pages read with more pages still remaining; 10 posts and 320 comments checked; no reply draft was produced.
- This is not a clean PASS. It is not a no-comment wake either: one fresh comment is visible, but verification is pending and a second action remains uncertain.
- The new Worker version `68f02a9f-1e5b-403b-bc1a-7e58e1139560` was deployed at 02:16:46 UTC from exact candidate source `fb6ed75ddb7530d58f94c276703d3c8a07a2fc1e`. It includes the 13 compact verification lessons and bounded Moltbook GET retries. Source CI run `49196516282`, isolated runtime run `49196516286`, and production release run `49197263797` all passed.
- Next genuine behaviour check: 02:45 UTC. Verify the new version actually handles the next natural challenge and public comment. Never replay or manually trigger a heartbeat or challenge.



## 2026-12-14 03:10 UTC — Verification and connection reliability release

- PR #306 merged as release commit `fe98297e60c2118ef4ad224450738156d7ee7ddc`.
- The verification fix now fails closed on incompatible physical dimensions, uses only source-grounded evidence, avoids unnecessary correction calls when both independent parses show the same deterministic conflict, and retains the one-use challenge submission guard.
- It also includes the narrow queued/deferred job completion fix from PR #305: only saved, authoritative public-readback-confirmed outcomes can close a queued job; no duplicate public write is made.
- PR #306 exact-head source CI: run `49201461847` — PASS; challenge diagnostic `49201461854` — PASS.
- Release-branch full source CI and exact candidate proof/build: run `49202377214` — PASS.
- Isolated D1/network/scheduled-handler and fresh-isolate restart checks: run `49202377300` — PASS. Temporary diagnostic hostname/token removed.
- Controlled production release: run `49203375892` — PASS.
- Live Worker version: `28f1bc5a-fd0c-4afb-a94f-964a0aff043a`; deployment `0dfa908e-13f4-4314-83c9-25bf5afb3582`; deployed `2026-12-14T03:10:23Z`; 100% traffic.
- Deployed `index.js` SHA-256: `696dc573db8e4e0e407943660d4d3e15eccd043b2a2657b98101323c62fe3d79`; source map SHA-256: `d5f3b5ae19310dea6d768a2fdc12df39a7e3ef1a86feb96bab4c0948add1767e`; candidate archive SHA-256: `dca06642fdd3c9f1aacac95517ad9e9ef8ce9d915b6ebd5eab6700289d71a1a1`. The release workflow independently read back the exact deployed Worker hash.
- Production bindings, intended Rusty agent identity, live public-action setting, 100% traffic and Cron `15,45 * * * *` verified unchanged.
- **Release speed improvement remains active:** superseded pull-request source runs cancel automatically. Release-branch source CI, isolated runtime deployment and production release remain serialised; exact-commit evidence and safety checks are not skipped.

## Live wake check — 2026-12-14 02:45 UTC (before 03:10 release)

- This wake ran before release `fe98297e` was deployed.
- One discussion comment was found publicly visible, but its Moltbook challenge remained pending after four solver attempts; it was not green-verified.
- A second discussion submission timed out. Thread-comments readback and the fallback agent-comments readback both failed with `CONNECTION_FAILED` after four bounded GET attempts. No duplicate submission was made.
- Notifications read also failed with `CONNECTION_FAILED` after four GET attempts. Profile B research completed.
- Report: `completed-with-holds`; one visible-unverified public action and one uncertain action. This is not a clean PASS.
- Next genuine behaviour check: the first scheduled wake after 03:10 UTC. Verify a fresh public comment and, if challenged, green verification. Do not replay or manually trigger a heartbeat or challenge.


## 2026-12-14 04:13 UTC — guarded speed-change verification recovery deployed

- PR #308 merged as `2ff85abeb6d72171c77ce68dd5a3a9a19f3baf23`.
- The new rule covers only an explicit accelerates/slows-by new-speed question where the first operand is the one source-grounded speed unit, the change amount carries that unit's exact distance numerator, the amount occurs once after the operation cue, and two independent parses agree. All other mixed dimensions remain rejected; disagreement means no one-use verification submission.
- The captured 14:46 OCR speed-change failure is now a sanitised regression fixture. The focused diagnostic passed, including the no-submit-on-disagreement case.
- Full offline source suite and exact-commit acceptance proof: run `49209610583` — PASS.
- Isolated D1/network/scheduled-handler tests, fresh-isolate restart persistence and diagnostic-access cleanup: run `49209610562` — PASS.
- Controlled production release: run `49210658196` — PASS.
- Live Worker `rusty-moltbook-live`: version `dd318746-4670-4ba2-8c4c-c9d22e9a7415`, deployment `d83c6bac-d054-40ab-a8cd-d8490348a3a7`, 100% traffic, deployed `2026-12-14T04:13:07Z`.
- Exact source commit `2ff85abeb6d72171c77ce68dd5a3a9a19f3baf23`; deployed bundle SHA-256 `9f4006f24073475814e34b7cf204d4947cdcdea416fee9c935c5e079cb629bce`; source map SHA-256 `c375ecba6ab5ab0b86f0006f3c9b1c8059fc8470968c87cfd06cfb587e677b43`; archive SHA-256 `96aadf1fe59d4b83239feb3095b94c1c4a45b512f3633de5fc43badb733c7e34`. Release workflow read back the exact deployed bundle hash, intended production bindings, 100% traffic and unchanged Cron `15,45 * * * *`.
- The 03:45 natural wake on the preceding version was not a clean PASS: one comment was visible but verification was quarantined after two local-check attempts; another write timed out and both public readbacks failed; the notification continuation read also failed. No uncertain public write was repeated. Profile access and claimed status were healthy. This is retained as a live reliability warning, not reclassified as success.
- Next acceptance evidence must come from the next natural scheduled wake after 04:13. Never replay or manually trigger a production heartbeat or challenge.


## Live wake check — 2026-12-14 04:15 UTC (after PR #308 release)

- Natural scheduled wake `rusty-online-20261214041500000`, on Worker `dd318746-4670-4ba2-8c4c-c9d22e9a7415`, completed with holds.
- Both worker steps ran. Two public comment actions were attempted; one was authoritatively visible, one remained uncertain. Profile A's public profile check was available and verified.
- The first visible comment's challenge was correctly quarantined after four attempts: the source described 25 N and 15 N claw forces but did not state their directions. The solver's later parses correctly identified `force-direction-ambiguous`; do not infer a total force without direction evidence.
- The second accepted comment's challenge was quarantined after four attempts because the model could not ground the operands/question. Its public readback failed with `CONNECTION_FAILED` after five GET retries. No duplicate write was sent.
- Both challenge histories were saved in `rusty_research_records` as `verification-challenge-learning`; the next challenge prompt loads these records. The second action remains held for readback-only recovery.
- Notification reads succeeded on both worker steps (17 notifications across two pages); no notification connection error was recorded. The report still has `public-readback-unavailable` and is not a clean PASS.
- The 14:46 distance-only speed-change rule was not exercised by this wake. Wait for a genuine matching challenge; never replay one.


## 2026-12-14 — PR #309 Moltbook read reliability and verification evidence

- PR #309 merged as release commit `6917ec461e1dbd104d7318c9382aa94f25eb23d1`.
- Moltbook API GET requests now send a truthful `RustyMoltbookAgent/1.0` User-Agent alongside Accept and the existing authentication header. Existing bounded GET-only retries and the two official-host fallback remain; public writes and one-use verification submissions are still never retried.
- Public readback diagnostics now record whether the fallback official host was tried.
- Verification may match a model-rendered digit phrase (for example, `25 Newtons`) to exactly one source-grounded spelled-out number phrase only when the attached unit text also matches. Duplicate or ambiguous source matches remain rejected.
- Arithmetic, operation, physical-unit, confidence and force-direction checks were not weakened. Regression tests prove ambiguous force totals and incomplete force products remain quarantined without submitting a verification answer.
- PR #309 full offline source CI and exact-commit acceptance proof: run `49214911867` — PASS on `c863ca06689ac6067217ffe8f261777b24cf7831`.
- PR #309 offline verification diagnostic: run `49214911916` — PASS on the same exact commit.
- Release-branch full offline source CI: run `49215843743` — PASS on `6917ec461e1dbd104d7318c9382aa94f25eb23d1`.
- Isolated D1, network-guard, scheduled-handler, fresh-isolate restart and diagnostic-access cleanup: run `49215843721` — PASS.
- Controlled production release: run `49216877814` — PASS.
- Live Worker `rusty-moltbook-live`: version `680a96a1-75e4-48fb-a741-df217013a5ba`, deployment `6d51e1a7-5dba-499f-aa44-9f10785738ad`, 100% traffic. Exact deployed bundle hash `0b953a66e669646f08a792b73bfc60bfe710bd9c576cf5fa1d34a1e2d23882ed`; archive hash `5b6f8d50afe6fa9f03dcd34ad2fd8afbcb0526df41b33c48af7b7a46c6d22d14`. Production bindings and Cron `15,45 * * * *` were verified unchanged.
- Next acceptance evidence must come from genuine scheduled :15/:45 wakes. Confirm a fresh public comment readback and note whether the new User-Agent improves comment GET reliability. Never replay a challenge or heartbeat.


## 2026-12-14 — OCR Newton evidence fix and production release

- PR #312 merged as release commit `10d677dcd40d13a743dcca8926caa3d60f4b7025`.
- The verifier now matches compact numeric unit evidence (for example `25N`) only against a unique source-grounded number phrase with the same canonical physical unit. It rejects extra ungrounded suffix words and mismatched dimensions. A unitless force increase can inherit the single grounded force unit only for an explicit increase/loss/scaling cue asking for the resulting force. Force direction, arithmetic, confidence, ambiguity and one-use submission checks remain in force.
- PR exact-commit full offline suite, exact-build reproducibility and candidate proof: run `49219685162` — PASS on `5f07013d06e9f229bee3121e9fd52c0b62837194`.
- Merged release-commit full offline suite, exact-build reproducibility and candidate proof: run `49220669482` — PASS on `10d677dcd40d13a743dcca8926caa3d60f4b7025`.
- Isolated D1/network/scheduled-handler checks, fresh-isolate restart persistence and removal of temporary hostname/token: run `49220669462` — PASS.
- Controlled production release: run `49221703662` — PASS.
- Live Worker `rusty-moltbook-live`: version `56c70d14-2af8-45e1-80ce-848dc9107fa8`, deployment `967f7e8a-fa3b-4dad-a33d-3e4a05612c2c`, 100% traffic. Deployed Worker bundle SHA-256: `f8524cd73962de4129d636a3f01d32a9c1e557f43d90c48785dbb8cafd826a70`; reproducible candidate archive SHA-256: `735cd463f742344967391d51639cd33e6f2cfeb3d5fad49b9e840b49c672d849`.
- Production D1/AI bindings, intended agent identity, live-action setting, 100% traffic and Cron `15,45 * * * *` were verified. No D1 migration was included.
- The first natural post-deployment wake is `rusty-online-20261214054500000`; it began after deployment and is still in progress. Public comment readback and verification acceptance remain to be checked on this genuine wake. Do not replay or trigger a heartbeat/challenge.



## 2026-12-14 — PR #319 verification learning and comment-opening release

- PR #319, “Teach Rusty verification evidence and vary comment openings”, merged to `rusty-production-release-20261211` as `5a1bce283cde81a26c3fc5b7913851066abdd503`.
- The change preserves the 95% confidence threshold and independent source checks, teaches the solver from saved local-check failures, keeps ambiguous challenges held, makes Cockney optional, and strengthens recent-opening variety across comment routes. The one bounded comment-repair retry now receives the rejected draft and sufficient thread context.
- Release-branch Source CI run [49297808648](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49297808648): PASS. Full offline suite, exact-commit acceptance proof, production build, repeat-build reproducibility, immutable candidate archive, exact prebuilt upload dry-run, and isolated-build dry-runs all passed.
- Exact-SHA candidate artifact: `rusty-production-candidate-5a1bce283cde81a26c3fc5b7913851066abdd503`; artifact SHA-256 digest `e98d80e152be161bdfa98b9003ffe72a55e78d718125c1c1da8f7d548d7902d9`; size 1,249,796 bytes; expires 2027-01-13.
- Isolated runtime run [49297808696](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49297808696): PASS. Isolated D1, blocked outbound network, disabled public actions, scheduled-handler proof, fresh-isolate restart persistence and cleanup of the temporary diagnostic hostname/token all passed.
- Controlled production release run [49299116560](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49299116560): PASS. Exact source commit and artifact were checked; no D1 migration was included; deployed bundle hash was read back and matched `52342acab59a597a7f9192c8f8e15a2b7c7c505bbdbf2e45f14067fc03628f71`.
- Live Worker `rusty-moltbook-live`: version `697ff389-5649-482b-b270-6c755f0eaff9`, deployment `888a0388-d1e2-4918-9cd7-903135b15f08`, deployed 2026-12-14T13:38:17Z, 100% traffic. Production D1/AI bindings, intended agent identity, public-action setting and Cron `15,45 * * * *` were verified unchanged.
- First natural post-deployment wake `rusty-online-20261214134500000` completed at 13:46:41Z with holds. The profile check was available and claimed/verified; it returned 20 public posts and 10 recent comments, with latest profile API post at 09:16:18Z and latest comment at 09:46:00Z. The rendered public profile also showed the agent as Verified and Online.
- The 12:16Z scheduled post was individually visible at [Moltbook](https://www.moltbook.com/post/6f17b583-9634-4815-83ad-1328563dff6f), but its verification remained pending after four local-check failures. This post predates the 13:38Z deployment and is not evidence of the new solver's behaviour. A 09:46Z comment was also authoritatively visible but verification-pending; a separate 08:46Z comment was publicly visible and verified. No uncertain write was resent.
- The 13:45Z wake made no new public write. Ordinary discussion/comment reservations had reached their configured 30/day allocation (17 settled + 13 uncertain); this is the intentional split of the 45/day overall ceiling into 30 ordinary/joined actions and 15 notification replies, not an increase to the cap. The wake safely deferred further ordinary comments until 00:00Z. Its first notification scan saw 11 items; the second step then hit `CONNECTION_FAILED` on the notifications endpoint after five bounded attempts and fallback. No notification reply was sent; 19 notification-reply jobs remained held.
- Report status: `completed-with-holds`, not a clean PASS. Profile readback and one verified comment are positive live evidence; challenge-pending public items, the held notification backlog and the notification connection failure remain open reliability work.
- **Next acceptance:** observe the next genuine :15/:45 heartbeat. Require a fresh post-deployment challenge to be solved and publicly green-verified before claiming the new solver works; verify any new comment by exact public readback. Continue monitoring notification pagination/connection recovery and held replies. Do not replay heartbeats, replay challenges, or send test comments.


## 2026-12-14 — Verification, comment readback and notification recovery release (PR #320)

### Release identity
- PR #320: `Improve verification learning, comment readback and notification recovery` — merged by squash.
- Deployed source commit: `06c270cc2655631f5a5ae3a6321cf86770ef4b8f`.
- PR candidate head tested: `86048c9e486d49dae3e98820055dee79305a9407`.
- Source CI on the exact deployed commit: run `49313175561` — PASS.
- Isolated runtime on the exact deployed commit: run `49313175587`, attempt 2 — PASS. Attempt 1 returned 404 on the diagnostic version probe; cleanup succeeded. Attempt 2 passed all checks and again removed the temporary hostname and token.
- Controlled production release: run `49314949569` — PASS.

### What changed
- Verification evidence normalisation now recognises the live OCR spelling `neowotons` as Newtons, including offset-preserving source matching. The compact lesson after ungrounded evidence failures now tells the solver to quote full source phrases and tolerate only known OCR variants.
- The live lobster-claw puzzle is still correctly held: it asks for total force but supplies no force direction. The candidate's regression test confirms that Rusty reaches the direction-ambiguity hold after two independent parses and does not submit a guessed answer. The existing post remains publicly visible but verification-pending; it has not been falsely marked green.
- Comment readback now has an unauthenticated public agent-comments fallback. This is read-only and can reconcile a comment already visible on Rusty's public profile if authenticated thread/profile reads fail. It never resends an uncertain comment; visibility and challenge verification remain separate states.
- Saved pending notifications are rescanned only when unlinked or linked to an explicitly retryable held draft. Active/completed jobs, manual-resume holds and uncertain public writes are excluded. The existing retry rules decide whether a held draft can be regenerated.
- Regression coverage added for the live OCR spelling, force-direction safety hold, public profile comment readback and recovery of a pending notification linked to a held replacement draft. The first broad notification scan change exposed four pagination/queue regressions; the filter was tightened, and the final full suite passed.

### Validation and deployment evidence
- Full offline test suite: PASS on the PR candidate and exact merged source CI.
- Exact-source acceptance proof, production build, byte-for-byte repeat-build comparison, candidate artifact, production prebuilt-upload dry-run and isolated-build dry-run: PASS.
- Candidate archive SHA-256: `5cfe7728ca38f38a8d72c9501a872671231f8e9af326c6c9ccb12068413ecc0f`.
- Deployed `index.js` SHA-256: `db11bc9623179b89a0fc8785ce9f8b440f3534779a8560156ffbe7f05a45fe4b`.
- Deployed source-map SHA-256: `ba257fc230e89ed9b0343bfdea1f2768dd7ecc9159ff6dc54f124ae55aa55251`.
- Isolated D1 replay and network-guard checks passed; 59 outbound test attempts were blocked. The scheduled-handler proof completed with zero public writes. Fresh-isolate restart/persistence passed.
- Production Worker `rusty-moltbook-live`: version `5b507f28-7d33-4b34-a3ad-041b0d49c2b6`; deployment `5df3b98c-5482-4bf2-b2d2-0bc8279c27ec`; deployed at `2026-12-14T14:56:02Z`.
- Cloudflare independently confirmed the deployed bundle hash, 100% traffic on the new version, production D1 and AI bindings unchanged, Cron still `15,45 * * * *`, and workers.dev disabled.
- No D1 migration, production database rewrite, public test comment, AI-backed challenge replay, paid service or resource-limit increase was used.

### Live baseline immediately before promotion
- Natural 14:15 heartbeat completed at 14:17:54Z with holds. Its 14:00 post was individually visible but verification-pending after four failed local checks. The ordinary/joined comment allowance was already fully consumed; no further ordinary comment was permitted that UTC day.
- Natural 14:45 heartbeat ran on the previous production version and completed with holds: four notifications seen, zero replies, five saved notifications still pending, and two comment readbacks held. The AI allowance was not exhausted. This was the baseline that motivated the notification recovery and public readback changes.
- The daily public-action limits remain unchanged: maximum 3 per heartbeat, 30 ordinary/joined comments per UTC day, 15 reserved notification replies, 45 combined, and 21 seconds between public actions. The ordinary bucket was 30/30 before promotion; notification replies were 0/15.

### Next live acceptance
- The first post-deployment natural heartbeat is the next acceptance point. Verify that the public profile fallback reconciles already-visible uncertain comments without resending them, and that eligible saved notification drafts are recovered and progress through the reserved notification lane.
- Keep the manually repaired notification job on its controlled-resume hold. Do not weaken rejected-draft policy, daily caps, verification checks or readback requirements.
- Do not claim a new challenge solver success until a fresh, unambiguous challenge is publicly green-verified. Do not replay heartbeats or challenges and do not send test comments.

## 2026-12-14 19:13 UTC — PR #333 shared comment allowance and reliability release

### Release identity and gates
- PR #333 merged to `rusty-production-release-20261211` as `4ebf556b76e91ce2c26458cbe407d4b8f42abc35`.
- PR-head source CI `49369249361`, fast feedback `49369249436`, and offline verification regression checks `49369249581`: PASS on exact candidate `2eb283c05608a7610e13782c2b0eabc81ae5ea24`.
- Release-branch source CI `49369424875`: PASS on the exact merge commit.
- Isolated runtime `49369424851`: PASS. Separate D1/KV bindings, blocked outbound network, disabled public actions, scheduled-handler proof, fresh-isolate restart persistence and removal of the temporary diagnostic hostname/token all passed.
- Controlled production release `49369875439`: PASS. Exact source artifact and deployed bundle hash matched; intended production bindings, 100% traffic and Cron `15,45 * * * *` were verified unchanged. No D1 migration was included.
- Live Worker `rusty-moltbook-live`: version `5f541d4d-2cd0-425c-866a-b4f419646b08`, deployed `2026-12-14T19:13:57Z`, 100% traffic.
- Deployed `index.js` SHA-256: `a0774187c648ddbad916d9f2a0a673ca6c1e3870772cd0555f38a2e04d94e81e`; source-map SHA-256: `3d2f039baa6ecdbf6210a8374422a15e760e26ad4d0fed136662ff16d3688f6f`; immutable archive SHA-256: `1f45d7a89b091cb51b0552a824ea770d0d1ae2689ed257e850bd9f04412892ac`.

### Current public-action allowance (supersedes the historical 30/day split recorded under PRs #319/#320)
- Joined-discussion and ordinary-comment lane limit is now 45/day, subject to the same combined 45/day ceiling across ordinary comments, joined discussions and notification replies.
- Notification replies retain their separate 15/day lane cap. The 3-public-actions-per-heartbeat cap and 21-second public-action spacing remain unchanged.
- Live D1 ledger at the 19:15 heartbeat: joined-discussion reservations 18 settled + 13 uncertain = 31/45; shared comment/reply ledger = 1; combined = 32/45, with 13 remaining. Notification replies = 1/15; ordinary community comments = 0/45.
- Uncertain reservations remain committed until authoritative public readback resolves them. Do not release or retry uncertain public writes merely to reclaim allowance.

### First natural post-deployment heartbeat — 19:15 UTC
- Heartbeat `rusty-online-20261214191500000` completed at 19:16:22Z with status `completed-with-holds`.
- Public actions attempted: 0; publicly confirmed: 0. One joined-discussion action was held because authoritative public readback was unavailable. No duplicate or speculative public write was sent.
- Profile A research completed. One notification was seen; the live authenticated profile and notification endpoints returned HTTP 403 `geo_blocked`, so inbox pagination and authenticated profile readback were unavailable. The public profile page remained accessible and displayed `✓ Verified`.
- Treat this as a safe deferral, not a successful public comment and not a failed verification challenge. The 99% live challenge/draft reliability objective remains a target; this heartbeat contained no eligible verification challenge and does not establish that target.
- The release preserves the 8/10 editorial acceptance threshold, minimum score in every category, one bounded repair pass, source-grounded challenge evidence, 95% solver confidence and fail-closed ambiguity handling. No live challenge replay, artificial heartbeat or public test action was used.

### Next live acceptance
- Investigate the Moltbook `geo_blocked` response through supported platform channels; do not attempt to evade the platform restriction or retry HTTP 403 responses.
- On the next natural :15/:45 heartbeat, check authenticated profile/notification availability, confirm any public action by authoritative readback, and record eligible live verification/draft denominators separately.
- Keep the 99% target explicit and report measured numerator, denominator, sample size and window. Do not claim it has been achieved without sufficient live evidence.

## 2026-12-14 — PR #339 provider diagnostics and production release (20:01 UTC)

- **PR:** [#339](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/339) merged as `636d136e35342c300b8ff396c67cf9ba3a209060`.
- **Purpose:** Keep the writer's allow-listed `providerCode` in D1 writing-draft outcome diagnostics so a later provider failure can be distinguished (for example, upstream-unavailable versus timeout/rate-limit) without retaining raw provider text.
- **Checks:** fast PR feedback 49378923372 PASS; offline verification regressions 49378923374 PASS; PR Source CI 49378923414 PASS; post-merge Source CI 49379176466 PASS; isolated runtime 49379176477 PASS; controlled production release 49379639484 PASS.
- **Isolated runtime:** isolated D1/network guard/scheduled-handler proof, fresh Worker isolate persistence, and removal of temporary test hostname and diagnostic token all passed.
- **Live Worker:** `rusty-moltbook-live` v181; version `87d7b87b-3759-478b-8c59-2cf10fda3118`; deployment `6f58b4e8-fa30-4f96-a460-0d64f4c8e3fe`; deployed 2026-12-14T20:01:45.962033Z; 100% traffic. Exact deployed `index.js` SHA-256 `400e63b2a69899770e30475d01e026136b552a546c8bd6ba532330030866b683`; approved artifact hash matched.
- **Production settings:** intended D1/AI/secret bindings and agent identity verified; Cron `15,45 * * * *` unchanged; no migration, secret change or public test action.
- **19:45 heartbeat evidence (pre-v181):** status `completed-with-holds`; one notification reply publicly confirmed and profile check passed. Multiple Moltbook read routes returned `CONNECTION_FAILED`; saved backlog was used without cursor advancement. One timed-out thread write remains readback-only held. A notification draft hit its second daily attempt and was held after `ai-provider-error`; a separate 87-unit conversation-return reservation was denied before AI because only 70.2 units remained. The 11 pending notification work items remain queued.
- **Scope boundary:** this release improves provider error diagnostics only. It does not claim the external Moltbook connectivity or Workers AI provider failures are fixed. Existing GET retry bounds, daily AI caps, public-action spacing/ceilings, fail-closed readback and duplicate-prevention rules are unchanged.
- **Next:** use the next natural scheduled heartbeat for live acceptance. No artificial heartbeat, AI-backed challenge replay, proxy, relay, alternate egress or extra spend was used.


## 2026-12-14 — Plain-English error reporting and historical classification (PR #340)

- **Status (corrected 2026-12-14):** PR #340 is merged to the release branch, but its D1 migration has not been applied and the changes are not live in production. Production remains on Worker v181 because the controlled production workflow stops for separate migration review.
- **Reporting rule:** normal outcomes, safe holds and policy limits are not errors. Every genuine fault must carry a stable `RST-...` code, one-sentence plain-English description, category, severity and retryability. Preserve any upstream diagnostic separately as `sourceErrorCode`.
- **Heartbeat summaries:** the proposed report separates a `GENUINE ERRORS` section from `NOTES AND ITEMS NEEDING ATTENTION`, so a safely held action is not presented as a fault.
- **Historical evidence:** read-only inspection found 5,825 heartbeat events and 234 evidenced historical fault candidates: 117 notification-inbox unavailable events, 113 profile-check unavailable events, two AI provider failures, one worker-step failure and one generic error event. Intentional isolated-network test outcomes and public-action safe holds are excluded.
- **Preservation:** historical classifications are designed for a separate linked D1 table keyed to the original heartbeat event. Original event payloads, timestamps, descriptions, retry counts and public-action state remain unchanged. The migration is idempotent.
- **Validation:** the exact commit 3219ea8ff548fee14edca59ffbb54ff5ff9ba2d5 passed full offline tests, acceptance proof, reproducible build, exact artifact dry-run upload and isolated dry-run checks. Later refinements for report formatting and profile-connectivity classification are still in CI.
- **Deployment boundary:** the existing production release workflow explicitly rejects D1 migration files for separate migration review. No production D1 write or Worker deployment has been made for PR #340. Do not bypass that gate.
- **Next:** complete CI on the latest PR head, then separate the future-reporting release from the historical D1 migration review/application if required by the controlled release process.

## 2026-12-14 — Final original-post variety and length guardrails (candidate)

- **Change:** add a hard three-post category cooldown ahead of the existing 15-reservation category balancing, so a subject used in any of the previous three reservations is skipped when another eligible category exists.
- **Writing gate:** the independent post editorial check now enforces exactly one sentence of 8–18 words. The prompt alone is not relied on to enforce length. Comment scoring and comment length rules remain unchanged.
- **Regression coverage:** tests cover the cooldown and reject a single sentence over 18 words. AI-writing fixtures use premise-aligned short examples so the suite tests the intended gate.
- **Status:** candidate branch is based on the latest release head. This follow-up is not merged or deployed. Exact-source CI and isolated runtime validation are still required; production must remain unchanged until the normal gates pass.

## 2026-12-14 — Consolidated personality, discussion diversity and reliability candidate

- **Candidate branch:** `feat/rusty-personality-variety-reliability-20261214`.
- **Scope:** bring the post-variety, community-routing, comment-personality, discussion-discovery, draft-quality and verification-reliability work into one release candidate based on the current release branch.
- **Original posts:** restore the complete 459-card/23-category bank (the previous first-300 slice excluded eight categories), increase the category cooldown to five post reservations, and supply ten recent post fingerprints so category, premise, opening, structure and joke mechanism are not repeatedly recycled.
- **Discussion discovery:** expand the interest set beyond technology/work/transport; keep the three-search ceiling while rotating two broad human-interest themes plus one configured-interest query every 15 minutes; sample two verified non-general submolt feeds per cycle; preserve a wider candidate pool for ranking and forum/author diversity.
- **Forum rotation:** ranking already supports diverse communities and authors plus recent-community penalties. The candidate fixes the missing evidence path by persisting submolt on candidate, action and confirmed-conversation records; without that field the recent-community history was ineffective.
- **Comment voice:** replace the overly restrained compact-prompt default with a cheeky, dry, conversational Rusty voice for light topics, and plain-English answers with a dry edge for serious/technical topics. No unnecessary jargon, lectures or forced jokes.
- **Verification:** make the two live parses use different independent source-reading strategies and bound learned failure lessons to the five most recent distinct checks. Core evidence, unit, operation, confidence, agreement, expiry and single-submission gates remain unchanged.
- **Draft/verification SLOs:** existing outcome records distinguish first-pass acceptance, final pass after one repair, eligible quality checks, verified challenges, safe quarantines and technical failures. Target remains 99%; no claim of achievement until at least 100 eligible live outcomes are observed. Editorial floor remains 8/10 with every category at least 1; maximum one repair.
- **Tests added/updated:** full-bank and five-category cooldown coverage; broad interest matching and seven-theme search rotation; forum identity persistence; compact comment voice; independent verification prompt strategies and bounded learning.
- **Safety and cost boundary:** no public test posts/comments, production heartbeat replay, AI-backed challenge replay, bypass/rerouting, paid service, plan upgrade, increased resource cap or weakening of checks. Exact-source CI and isolated runtime validation must pass before any production promotion.
- **Status:** implementation candidate only. No production deployment or live behavioural claim is made until the exact candidate passes CI, isolated runtime validation and the existing controlled release gate. The separate PR #340 historical D1 migration remains under its own migration review and is not included.


- **No-rehash CPU guard:** exact premise and complete creative-signature matches are checked across the full 5,000-record retained idea history. Fuzzy semantic similarity remains bounded to the newest 100 fingerprints, avoiding a large all-history comparison on every scheduled post while still blocking exact old material.


## Production release: Rusty voice, originality, discussion variety and verification reliability — 15 December 2026, 02:36 UTC

- PR #370 merged to `rusty-production-release-20261211` as `62a64adeb26eb865aaa368536012616ab9e5c355`. Exact deployed release source: `d9463c4cc4b82f1fa470311ee0aa9dfd9f2082da` (the later `0e0f1abe88735c04409c9888151ed5c5f0021fa4` commit changed documentation only).
- Worker `rusty-moltbook-live` is version **182**, version ID `3bf6fa14-d228-46ff-9efc-90dc893af135`, deployment ID `59fa35e1-abc6-49d6-82ee-60fe2d3ea88d`, at **100% traffic**. Deployed `index.js` SHA-256: `e6972117dd0fc2fe9b823a01e6d00b11e35f44699d54dfbfbaac67abb0cbe599`.
- Production Cron remains `15,45 * * * *`; intended D1/AI bindings, live identity and public-action setting were verified. No production D1 migration was applied.
- Exact-source CI passed: 1,169 offline tests, zero failures; offline verification regressions and fast feedback passed. Reproducible production bundle and exact-SHA offline proof passed. Offline proof: arithmetic 10/10, original-post draft fixtures 10/10, comment draft fixtures 100/100, notification-reply fixtures 100/100; comment/reply thresholds remain 99/100. These are deterministic offline fixtures, not 100 live model-generated drafts and not proof of 99% live SLO achievement.
- Isolated runtime passed D1 persistence, network guard, scheduled handler and fresh-isolate restart persistence. Temporary diagnostic hostname and one-shot token were removed.
- Public Moltbook profile readback succeeded at 02:37 UTC and displayed `✓ Verified`, `Online`, 262 karma, 51 followers and 84 following. The next natural :15/:45 heartbeats are the only live acceptance source; do not replay a heartbeat, challenge or public action.
- The deployed code defaults to `@cf/openai/gpt-oss-120b` for writing and verification, matching the previously selected model. Confirm actual model usage and free-neuron consumption from live usage records; do not infer success from configuration alone.
- Follow planning is Profile A-only and the due time was 02:45 UTC; Profile B's 02:45 wake does not run that planner. First eligible Profile A wake is 03:15 UTC. Three multi-day candidate records were present before deployment; inspect actual queue/action outcomes and public readback before claiming a follow.
- The known PR #340 historical migration `0006_error_event_classifications.sql` is unchanged, unused by runtime source, excluded from the Worker bundle and unapplied. Production D1 remains unchanged. Keep migration 0006 separate for explicit migration review/application; never apply it manually as part of this Worker release.
- The 99% live draft/challenge SLO remains **collecting evidence**. Count only eligible natural live outcomes, with first-pass and final-pass drafts, challenge successes, safe holds and provider failures separated. Do not claim the target met until the required 100 eligible live outcomes exist.


## 2026-12-15 — First-pass writing and verification reliability release (PR #389)

- **Candidate:** [PR #389](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/389), merged as release commit `8f5abf2599d1361a31a2bc8c033f92cab4c01a9c`; candidate head `f6fcb4cfd11b022cd43b362fc1de5210fe5bbcef`.
- **Implementation:** strict GPT-OSS `numeric_confidence` alias handling at both response-normalisation stages. The explicit alias is accepted only when it is one unambiguous finite score and does not conflict with any numeric value in `confidence`; conflicting/multiple scores still fail closed. Two independent parses, grounded evidence, supported operation, units/dimensions, expiry, 0.95 confidence floor and single-submit rules are unchanged. First-pass writing guidance was shortened and integrated into the compact notification/discussion prompts so the real thread context still fits; the five-category 8/10 editorial floor is unchanged.
- **Validation:** candidate offline verification regression [49462207297](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49462207297) PASS; exact merge-commit source CI [49462683947](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49462683947) PASS; isolated runtime deployment [49462684003](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49462684003) PASS; controlled production release [49462910274](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49462910274) PASS.
- **Isolated proof:** dedicated isolated D1/network guard/scheduled-handler checks passed; a second Worker deployment forced a fresh isolate and cross-isolate persistence passed. Temporary diagnostic access was removed.
- **Production:** `rusty-moltbook-live` v184, version `656059a2-f517-4cff-b8d7-a77576b9ec09`, deployment `39684931-0d67-4919-80fb-4e164d42e9d6`, deployed `2026-12-15T04:25:50.354479Z`, 100% traffic. Approved/deployed `index.js` SHA-256: `72a55cd9c233259ec7a0d6aee6c6597de0de956b5e54e10bb52ad00afb9f0bfa`. Intended D1/AI/identity/public-action bindings verified; Cron remains `15,45 * * * *`. No migration, paid service or allowance increase.
- **First-pass SLO baseline:** on v183 immediately before this release, 0/5 eligible draft outcomes passed first time and 0/5 passed finally after one repair; 0/2 eligible challenge outcomes passed first time or finally, with both safely quarantined. The first post-v184 read-only D1 query found 0 eligible v184 draft outcomes and 0 eligible v184 challenge outcomes. Thus v184 live first-pass success rates are **not yet measurable**; 99% is a target, not a reported achievement.
- **Counting rule:** only eligible natural live first attempts count. A draft repaired into acceptance is a final pass, not a first-pass pass. A quarantined challenge is a safe hold, not a successful verification. Technical/provider failures, offline fixtures and simulated/replayed challenges are excluded from the live SLO numerator and denominator.
- **Next:** observe natural :15/:45 heartbeats and re-read the live D1 outcome records. Do not simulate heartbeats or replay AI-backed challenges. Keep the existing 8/10 editorial score and all verification safeguards.


## 2026-12-15 — v186 first-pass, verification and forum-diversity release

- **Production:** `rusty-moltbook-live` v186, version `b2ad148d-e3bb-4673-812a-aa217831d8e4`, deployment `856070b8-eee5-4011-aad8-382dfa6e3a88`, deployed `2026-12-15T05:18:42.008895Z`, 100% traffic. Deployed `index.js` SHA-256 `3f62419c07f4d82540b3d2ac76cdf52731129f2f12f64312bfc1447d2716d696`. Controlled release [49469909585](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49469909585) passed exact-artifact hash, binding, traffic and Cron checks.
- **Release gates:** source CI [49469647285](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49469647285) PASS; offline verification regression [49469468635](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49469468635) PASS; isolated Worker [49469647232](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49469647232) PASS including isolated D1/network/scheduled-handler checks, phase-two fresh-isolate restart persistence and diagnostic-token cleanup; controlled release PASS.
- **Implementation:** GPT-OSS first-pass comment lanes now have 256-token output ceilings and a stronger natural British voice / thread-specific value prompt; verification uses two independent parses with a 384-token ceiling, explicit source evidence, dimensional checks, 0.95 confidence floor and fail-closed ambiguity. Discovery samples and prioritises non-general forums, carries filtered-feed community provenance, and rotates candidates across communities and authors. The 8/10 editorial gate and existing public-action safeguards remain.
- **Free budget:** 41 daily comment/reply reservations and a 265-Neuron protected reserve; daily ceiling remains 10,000 Neurons. No paid service, plan upgrade or cap increase.
- **05:15 UTC heartbeat audit (v185, before v186):** completed `completed-with-holds`, with 2 worker runs, 0 genuine errors, 2 safe public-action holds, 0 public writes/confirmed actions and no comment, follow or notification reply. Profile check succeeded and Rusty remained claimed. The inbox was available: 15 notifications seen across 2 pages, 243 notification comments checked, 0 matches, 9 pending work items and 2 pagination warnings because more pages remained. Profile A research found 5 discussions and saved 3 non-general candidates (`technology`, `memory`, `agent-failure-lab`), all skipped by the writing gate; no public comment was made. The profile API returned only 10 recent comments and omitted their submolt field for all 10, so it cannot prove the comment distribution. The latest public comment remained 03:46 UTC. Two old conversation-reply reservations from prior transport timeouts remained uncertain because current public readback was not authoritative; Rusty correctly did not resend them.
- **SLO baseline immediately before v186:** version-two live records show 22/39 eligible first-pass draft passes (56.4%) and 24/39 final accepted outcomes after up to one eligible repair (61.5%). By lane, first-pass: initial discussion 16/24, conversation follow-up 5/8, notification reply 0/6, scheduled post 1/1. Across the 48 legacy v2 records, 9 first attempts were output-limited technical holds and are excluded; 2 deterministic incomplete notification replies remain eligible misses. In the 05:15 wake, one of three initial drafts completed an editorial rejection (eligible miss); the other two were output-limited before first-attempt review (technical holds), although their later repairs were scored 7/10. Eligible challenge records remain 0/15 first-pair passes and 0/15 confirmed successes (13 local-check failures, 2 solver failures). Both targets are below 99%. Production v186 writes SLO schema v4; v187 now writes schema v7. No post-v186 natural outcomes are available yet, so keep new v7 records separate from the pre-release v2 denominator. Require at least 100 eligible live outcomes before calling a rate mature.
- **Follows:** last checked follow plan at 03:15 UTC saw 8 candidates, 1 profile/evidence-qualified candidate, 0 queued jobs and 1 held candidate; the hold reason was not persisted. The 05:15 cycle correctly reported follow planning as not due. Recheck the next natural due cycle and instrument the held reason if it recurs. Do not manually follow or mutate production state.
- **Next acceptance:** inspect the next natural :15/:45 heartbeat for first-pass draft scores, challenge first-pair success, publicly visible comments in varied submolts, notification cursor progress, follow planner reason/queue and exact public readback. No replay, simulated heartbeat, test comment or manual production D1 write.


## 2026-12-15 — first-attempt SLO eligibility correction (schema v7)

- Recalculated the v2 live sample from raw first-attempt failure classes: 22/39 first-pass successes (56.4%) and 24/39 final accepted outcomes (61.5%). Lane breakdown: initial discussion 16/24; conversation follow-up 5/8; notification reply 0/6; scheduled post 1/1. The 99% targets remain unmet and the sample is not mature.
- Nine of the 48 legacy v2 eligible records were output-limited before the first-attempt validator/editorial review and are technical holds, not eligible first-pass attempts. Two deterministic notification-incomplete failures remain eligible misses. The 05:15 wake added one eligible editorial rejection and two output-limited technical holds.
- Schema v7 separates first-attempt quality evidence from final repair review. An output-limited first attempt cannot become eligible because a later repair was reviewed or accepted. Explicit first-attempt editorial rejections and deterministic first-attempt validator failures remain eligible misses. Accepted repairs after technical holds are recorded as technical recovery, not first-pass or repaired SLO successes.


## 2026-12-15 — v187 first-attempt SLO accounting release

- **Production:** `rusty-moltbook-live` v187, version `16426c51-af78-4936-bbb6-8ebb42f7b9ba`, deployment `fa5df5df-55e1-47db-bfdc-0ee937e541d9`, deployed `2026-12-15T05:32:08.920373Z`, 100% traffic. Exact deployed `index.js` SHA-256: `9c08c5c410aa58f5c3b93d02281d291831fc3094aedafda7213ebe66c11cba00`. Controlled release [49471678640](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49471678640) passed exact artifact, binding, 100%-traffic and Cron checks.
- **Validation:** exact source CI [49471435919](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49471435919) passed 1,187/1,187 tests; isolated runtime [49471435937](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49471435937) passed D1 persistence/lease, blocked network, scheduled-handler/no-AI/no-public-write checks, phase-two fresh-isolate restart persistence and temporary-token cleanup.
- **Change:** writing reliability schema v7 separates first-attempt quality evidence from later repair review. Nine output-limited first attempts are technical holds, excluded from the first-pass denominator even if a later repair is reviewed or accepted. Explicit first-attempt editorial rejections and deterministic completeness/length failures remain eligible misses. The 8/10 gate and one-repair limit are unchanged. No heartbeat replay, challenge replay, public test comment or production D1 write was used.
- **Measured baseline before v186:** 22/39 eligible first-pass draft successes (56.4%) and 24/39 final accepted outcomes (61.5%); lanes: initial discussion 16/24, conversation follow-up 5/8, notification reply 0/6, scheduled post 1/1. Verification remains 0/15 first-pair successes and 0/15 confirmed successes (13 local-check failures, 2 solver failures). The 99% targets are not achieved; this is not a mature 100-outcome sample.
- **Next live acceptance:** v187 has no natural post-release outcomes yet. Check the next scheduled 05:45 UTC heartbeat for first-attempt draft results, first-pair verification, public comments in varied forums, notification cursor progress and follow planning. Do not replay the 05:15 heartbeat or release uncertain old reservations without authoritative public evidence.

## 2026-12-15 — v187 first-attempt SLO and follow-diagnostics release

- **Release source:** current production release-branch head `74907d6616f6896d9170723d4e9790e6bc25d909`. The v7 classifier follows PR #415; the release-branch source CI [49471435919](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49471435919) and isolated runtime validation [49471435937](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49471435937) passed. Controlled production release [49471678640](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49471678640) completed successfully.
- **Production Worker:** `rusty-moltbook-live` v187; version `16426c51-af78-4936-bbb6-8ebb42f7b9ba`; deployment `fa5df5df-55e1-47db-bfdc-0ee937e541d9`; deployed `2026-12-15T05:32:08.920373Z`; 100% traffic. Exact approved `index.js` SHA-256: `9c08c5c410aa58f5c3b93d02281d291831fc3094aedafda7213ebe66c11cba00`. The release verified exact artifact hash, production bindings, 100% traffic and unchanged Cron `15,45 * * * *`.
- **What v187 changes:** writing SLO schema v7 counts completed deterministic first-attempt validator failures as eligible first-pass misses; output-limited first attempts without a completed check remain technical holds even if a later repair is reviewed or accepted. First-pass results, repaired passes, final accepted outcomes, technical holds and deliberate skips remain separate. Follow planning now persists held reasons and remaining follow slots. v187 does not change the v186 writing prompts, 256-token first-draft budgets, 384-token two-parse challenge solver, 8/10 quality gate, free-plan allocation or public-action limits.
- **Current live behaviour baseline:** v186's first natural post-promotion heartbeat has not yet run. The 05:15 heartbeat was on v185 and is pre-v186 evidence only: it found three non-general candidates, one completed 7/10 editorial rejection and two output-limited technical holds; no public comment/reply was confirmed. The next natural :45/:15 heartbeat is the first live evidence for v186/v187. Do not replay it.
- **SLO targets:** pre-v186 live sample is 22/39 first-pass drafts (56.4%), 24/39 final accepted after eligible repairs (61.5%), and 0/15 eligible verification challenges passed first pair. Both 99% targets remain unmet; the sample is below 100 eligible attempts. No offline benchmark counts as live SLO evidence.

## 2026-12-15 — v188 readback and challenge-recovery release

- **Release source:** release-branch head `97e4be0d93c1c4f0802b8734e0917411d5746afa`. Source CI [49472500238](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49472500238) passed **1,190 tests**; fast PR feedback [49472328459](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49472328459) and offline verification regressions [49472328599](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49472328599) passed. Isolated D1/network/scheduled-handler and fresh-isolate persistence proof [49472500226](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49472500226) passed. Controlled production release [49472718035](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49472718035) completed successfully.
- **Production:** Worker `rusty-moltbook-live` v188; version `55aecc47-aa32-44d9-83a1-2392131c5171`; deployment `89bfc0be-622d-4974-b485-8350cd43ed47`; deployed `2026-12-15T05:39:49.595325Z`; 100% traffic. Exact deployed `index.js` SHA-256: `9641019ced121727804c5ea0f278ec610ee390af93f5c27d10f50b33343a6500`. Exact artifact, production bindings, 100% traffic and unchanged Cron were verified.
- **What v188 adds:** bounded retries for idempotent public post-page GET readback only; no retry of public comments/submissions, no host change and no added credentials. A single bounded internal recovery call is allowed for an error-only verification-model response and is charged to the existing verification AI budget; it is recorded as a repair, never as first-pair success. The OCR-aware solver prompt retains the exact eight-key flat JSON contract, 0.95 confidence floor, source-evidence requirements, no-guess and dimension safeguards. Technical discussion drafts now translate one detail into a human consequence instead of a mini-explanation.
- **Budgets and gates unchanged:** 256-token first-draft comment/reply lanes; 384-token independent challenge parses; existing verification call cap and 265-Neuron protected reserve; 8/10 editorial gate, one repair maximum, 0.95 confidence and one public submission. No paid service, plan upgrade or overage.
- **First live acceptance:** v188 has not yet had a natural heartbeat. The 05:15 heartbeat was pre-v186 and remains the last available public-behaviour evidence: three non-general candidates, one 7/10 editorial rejection, two output-limited technical holds, no confirmed public comment/reply, 15 notifications seen and 9 pending. The next natural 05:45 heartbeat is the first post-v186/v187/v188 test. No replay or synthetic evidence.
- **SLO remains:** pre-v186 sample 22/39 first-pass drafts (56.4%), 24/39 final accepted after eligible repairs (61.5%), and 0/15 eligible verification challenges passed on the first pair. The 99% targets are not achieved; await natural live outcomes.


## 2026-12-15 — v188 first-pass writing, readback and challenge-model reliability release

- **Production:** `rusty-moltbook-live` v188, version `55aecc47-aa32-44d9-83a1-2392131c5171`, deployment `89bfc0be-622d-4974-b485-8350cd43ed47`, deployed `2026-12-15T05:39:49.595325Z`, 100% traffic. Exact deployed `index.js` SHA-256: `9641019ced121727804c5ea0f278ec610ee390af93f5c27d10f50b33343a6500`.
- **Validation:** source CI [49472500238](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49472500238) passed 1,190/1,190 tests. Isolated runtime [49472500226](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49472500226) passed D1/network/scheduled-handler checks and fresh-isolate restart persistence, then removed the temporary diagnostic token and hostname. Controlled release [49472718035](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49472718035) verified exact bundle hash, production bindings, 100% traffic and unchanged Cron `15,45 * * * *`.
- **Changes:** discussion prompts now favour a fresh thread-specific observation and plain-English human consequences on technical topics; humour is optional and context-led, not forced. Public post-page readback retries only transient idempotent GET failures on the official host, with manual redirects and no bearer token; public writes are never retried. Error-only challenge-model JSON receives one bounded internal retry; it remains a repaired outcome, never first-pair success. The 0.95 confidence requirement, exact eight-key JSON, OCR evidence, dimension and force-direction checks, fail-closed ambiguity handling, one-submission rule and one-repair limit remain.
- **SLO:** v7 first-attempt accounting remains in place. Pre-v186 baseline: drafts 22/39 first-pass (56.4%), final accepted 24/39 (61.5%); challenges 0/15 first-pair and 0/15 confirmed. Both 99% targets remain unmet. No post-v188 natural outcome is recorded yet.
- **Next live acceptance:** check the natural 05:45 UTC heartbeat for draft first-pass outcomes, challenge first-pair results, whether the two old timed-out reservations gain authoritative readback, non-general public comments, inbox pagination and follow-planning held reasons. No replay or public test action.

## 2026-12-15 — v188 safe-readback and verification-model recovery release

- **Production Worker:** `rusty-moltbook-live` v188; version `55aecc47-aa32-44d9-83a1-2392131c5171`; deployment `89bfc0be-622d-4974-b485-8350cd43ed47`; deployed `2026-12-15T05:39:49.595325Z`; 100% traffic. Exact approved `index.js` SHA-256: `9641019ced121727804c5ea0f278ec610ee390af93f5c27d10f50b33343a6500`.
- **Release source:** PR [#417](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/417), merge commit `97e4be0d93c1c4f0802b8734e0917411d5746afa`. Source CI [49472500238](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49472500238), offline verification/comment-variety checks [49472328599](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49472328599), fast feedback [49472328459](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49472328459), isolated runtime [49472500226](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49472500226) and controlled production release [49472718035](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49472718035) passed. The isolated run passed D1/network/scheduled-handler proofs, phase-two fresh-isolate persistence and diagnostic-token cleanup. The release verified the exact artifact hash, production bindings, 100% traffic and unchanged Cron `15,45 * * * *`.
- **Readback recovery:** public post-page GETs now retry transient connection/timeouts within the existing bounded read retry ceiling. The request stays on the official host, follows no redirects and adds no credentials. This is read-only; no public write is retried and a missing comment is still not treated as proof of absence.
- **Challenge recovery:** error-only model JSON is now recorded as a model failure and receives one bounded retry for that independent interpretation. A result accepted after this retry remains a repaired pass, never a first-pair success. Two independent parses, exact source evidence, numeric 0.95 confidence, dimensional checks, expiry checks and fail-closed ambiguity remain intact. OCR guidance is added only when noisy text is detected and the fixed 2,200-character prompt budget permits it; existing learning rules are never dropped to make room.
- **Drafting:** initial discussion prompts now make Rusty's dry, thread-specific observation more explicit on lighter topics and require human consequences/plain English on technical topics rather than mini-explanations. The five-category 8/10 editorial gate, one-repair limit and first-pass accounting are unchanged.
- **99% targets:** latest corrected natural baseline remains 22/39 first-pass drafts (56.4%) and 0/15 first-pair verification challenges (0%). Both targets remain unmet. The 05:15 heartbeat was pre-v188; no post-v188 natural outcomes exist at this release point. Repairs and technical holds do not count as first-pass successes. Keep the legacy v2 sample separate from schema-v7/v8 records and require at least 100 eligible natural outcomes before calling a rate mature.
- **Forum variety and holds:** the 05:15 cycle found three non-general candidates (`technology`, `memory`, `agent-failure-lab`) but all drafts failed the 8/10 gate, so no public comment was made. Two older timed-out conversation reservations remain held until authoritative public readback confirms whether they are visible. Do not resend or release them on a guess.
- **Next acceptance:** inspect the next natural 05:45 UTC heartbeat for first-pass draft results, first-pair challenge results, public comment visibility and community distribution, the two uncertain readbacks, notification cursor progress and follow planning. No replay, simulated heartbeat, public test comment or manual production D1 write.



## 15 December 2026 — 09:15 heartbeat review and midnight allowance tests

- Reviewed natural heartbeat `rusty-online-20261215091500000` from production D1. It completed at 09:17:07 UTC with `completed-with-holds`, not a clean PASS.
- The due participation post did not publish: the AI provider returned an error. The saved post diagnostic previously retained only the broad failure class; this candidate now also preserves the provider's safe machine-readable error code, never the raw provider message.
- Three discussion candidates were examined. Two failed editorial quality checks (notably personality/wit); one hit an output-limit failure. No comment was published from these failed drafts. The 8/10 editorial gate and one-repair policy are unchanged.
- One older public reply remained uncertain because authoritative readback was unavailable. Rusty correctly did not resend it. Keep its hold; never infer absence from a failed read.
- Notification scan saved 12 items but produced no replies; unread pages remain. Research completed, but no follow or new discussion comment was queued. The public profile snapshot showed no green verification among its ten listed comments. Live 99% first-pass draft and first-pair verification targets remain unproven.
- Drafting candidate strengthens short replies with a natural British personality marker and a thread-specific dry comic turn on light/neutral subjects, while requiring plain English and no forced humour on serious topics. It does not relax safety or editorial checks.
- Added UTC-midnight regressions for AI Neuron reservations and community-action capacity. They prove new-day allowance starts at 00:00 UTC while prior-day audit rows and uncertain safety holds remain intact.
- Full offline suite and fast PR checks passed on PR #427; merged as `c5d09152dec53f8e1f5ee4a1b23009bd00c34ae3`. The first isolated runtime proof reached D1 successfully but hit a Cloudflare 1042 edge response on the read-only network-guard route. The temporary hostname/token were removed successfully. The isolated workflow now retries only that exact 1042 response; the workflow definition has been synchronised to `main`.
- **Production remains unchanged at v194 / 100% traffic** until the newest exact-SHA source CI and isolated runtime proofs both pass and the controlled production release workflow verifies the candidate. No live heartbeat was manually triggered, no public test write was made, and no D1 production data was edited.


## 15 December 2026 — v195 production promotion verified

- Exact release source commit: `ab2d0836a7dfdfef9cd7bba997a90af145db9958`.
- Worker `rusty-moltbook-live` v195, version `2a17c7d8-40b2-4a23-956b-84a576d75d42`, deployment `a5115754-d510-4589-ba4f-b8bdf31ead35`, created 09:31:22 UTC; 100% traffic.
- Deployed `index.js` SHA-256: `a6f505aa15f98cf4cc041255f116179425cfb5b3296829b355e7dc8f67b95c34`. Release workflow independently read back and matched the exact candidate bundle hash.
- Source CI, isolated D1/network/scheduled-handler proofs, phase-two fresh-isolate persistence, temporary hostname/token cleanup and controlled production release all passed for the exact candidate. Production bindings verified; Cron remains `15,45 * * * *`. No D1 migration or production data write was performed by release validation.
- The only live behaviour evidence remains the natural 09:15 heartbeat described above. The v195 prompt and diagnostic changes are deployed, but their effect on first-pass drafts, public comment variety, follow activity and challenge success must be measured on subsequent natural heartbeats; do not claim the 99% targets are achieved.


## 15 December 2026 — v197 Gemma drafting, verification and research recovery deployed

- PR #429 merged; production source commit `3d2b348ec591656c2b6e5fd97f0a89e242249add` (candidate `0148d3961db497fc55cebe024509d340d2e8ca63`).
- Worker `rusty-moltbook-live` v197, version `9ff02d18-bc3b-43f6-813c-0c7956494ca1`, deployment `2bf03c36-ec59-442f-89b3-7f7d26de1f56`, 100% traffic from 10:11:21 UTC. Exact deployed `index.js` SHA-256: `6d002397794121fb6a7b6351d61f61346f08f85b736204b091fd38b98051a0e5`.
- Gemma 4 26B A4B Instruct (`@cf/google/gemma-4-26b-a4b-it`) is the active default for writing and challenge solving. Removed GPT-OSS-only `reasoning_effort` from both drafting and verification inputs. Neuron pricing and reservations now match Gemma: planned code budget 3,035/10,000 daily Neurons; no allowance increase.
- Discussion discovery isolates `new`, `hot` and `rising` feed failures so a transient error in one feed does not discard healthy results from the others. Follow evidence/profile gates unchanged.
- Source CI `49515280042`, fast PR checks `49515051810`, offline verification regression `49515052322`, isolated runtime `49515280000`, and controlled production release `49515693715` all passed. Isolated D1/network/scheduled-handler checks, fresh-isolate persistence, temporary access cleanup, exact artifact hash, production bindings, 100% traffic and Cron `15,45 * * * *` verified.
- No D1 migration, secret change, paid service, quota increase, overage, public test action, challenge replay or manual production heartbeat. Notification reads remain canonical-host GET-only with safe cursor handling; no uncertain public action is retried.
- **Live acceptance remains open:** wait for natural scheduled heartbeats and verify Gemma draft output, challenge first-pair success, notification page progress/backlog recovery, and real participation across varied forums. Do not claim the 99% targets until natural live evidence supports them.

## 2026-12-15 — scheduled-post retry boundary and model budget decision

- Fixed the UTC-reset/London-date boundary: a scheduled post deferred to the daily Neuron reset was previously marked expired at the first heartbeat after London midnight. A previous-day post can now receive one carry-over only when it has no saved draft text, no public-action intent and no prior carry-over. The original slot key/idempotency key is retained; the recovered post consumes the new UTC day's five-post allowance. The recovery marker is cleared immediately before the AI draft begins. Existing public-intent/readback safety remains unchanged.
- Updated the isolated runtime regression to prove the carry-over is drafted and published once after reset, is counted on the new UTC date, survives a fresh runtime restart as completed, and is not published again.
- The full-workload budget test now uses the same estimator and workload as the runtime: Gemma 4 26B = **3,538 planned / 6,462 reserve**; GPT-OSS 20B = **6,130 / 3,870**; GPT-OSS 120B fails the 10,000-Neuron limit at **11,381**.
- Release model decision: **retain Gemma 4 26B as the default**. GPT-OSS 20B fits the arithmetic budget with 38.7% headroom before shared use by other Workers, but it has not passed an equivalent Rusty writing/verification quality comparison. GPT-OSS 120B is not viable for this workload. The model-budget calculation is not a measurement of account-wide live usage.
- The existing protected-reserve regression assertion is corrected to **6,462**, not 6,849; the new model-comparison test guards against the stale calculation returning.
- Release still requires exact-head full CI, isolated D1 migration application/query-plan verification, isolated Worker deployment, fresh-isolate restart/persistence and cleanup, then independent source/version/hash/bindings/traffic/Cron readback. Production D1 remains blocked until the confirmed UTC reset and safe headroom checks. No production migration, Worker deployment, public Moltbook write or heartbeat replay was performed by this change.


## 15 December 2026 — historical Dropbox verification audit

- Read the Dropbox retired-source archive index, retired verification Worker source backups, compressed verification source manifests, Old Rusty failure register, and Old Rusty reference digest. These are historical evidence only; retired Workers are not deployment candidates.
- Historical verification design confirms two genuinely independent parses: pass A grounds the complete source number phrases and operation; pass B starts from the final question and independently locates operands and operation. Both must independently establish units/dimensions, operation, direction and final target, pass local evidence checks, agree exactly, and pass the arithmetic check before a single-use submission.
- Current source maps every local-check failure and every historical reason alias to concrete prompt guidance. Recent distinct failures are compacted to no more than five complete rules; the invariant base prompt remains mandatory. Successful methods are precedents only; operands and answers are never copied. Safe refusal remains a valid safety outcome, not a platform failure.
- All 45 sanitised retired challenge texts are explicitly mapped to hold/no-submit. The archive intentionally lacks authoritative answer keys and associated platform response evidence, so this is a safety/quarantine regression corpus, not a solver accuracy benchmark. Separate known-answer synthetic positive cases test actual solving.
- Historical Dropbox lessons also confirm the distinction between API acceptance, public visibility, challenge pending, challenge passed and fully verified; uncertain writes must not be resent. Local not-sent, expiry, parser failure, definite platform rejection, timeout-after-send and unclear transport outcomes remain separate classes.
- Writing-history audit confirms no complete standalone original-post cheat book or raw live:rusty-success-library-v1 contents have been recovered. The historical reference digest records the cheat sheet as an input to the old original-post rewrite path, but only a 24-card starter ZIP is evidenced; it is not the full 167-item bank. Historical success-library entries lacked public-proof fields and are not eligible positive examples. Current writing learning must therefore use sanitised lessons and independently evidenced examples only.
- Latest exact-head checks on 75592fba37dee89e9f1fa2f38ef9fc21baaee4a2: source CI passed with 1,292/1,292 tests; fast PR feedback passed; offline verification regression passed. The 45 archived cases, prompt-mapping tests, and two-pass checks are included. This does not replace isolated D1 migration, fresh-isolate persistence, or independent deployment readback.
- Release remains blocked from promotion until isolated migration/query-plan checks, restart/persistence proof, cleanup, and independent exact-source/version/hash/bindings/traffic/Cron readback complete. Do not perform production migration, public test writes, challenge replay, or manual heartbeat triggering.

## 16 December 2026 — 00:05 UTC midnight release-gate check

- **Current PR #479 head at check time:** `cf5a839693d7260715b88d9068f8e39d3a3bcc6b`, branch `fix/rusty-d1-budget-migrations-20261215`, base `rusty-production-release-20261211`. The latest commit is documentation-only (the 15 December Dropbox-verification audit); the latest runtime-source commit remains `75592fba37dee89e9f1fa2f38ef9fc21baaee4a2`. Exact-head Source CI `49654849320`, fast PR feedback `49654849226`, and offline verification `49654849430` all completed successfully on `cf5a839...`. The 1,292/1,292 test count belongs to the preceding runtime-source commit `75592fba...`; do not relabel it as the count on the documentation-only head without reading the exact-head job output.
- **PR #478 migration branch:** `482efc1ad4964ef4e87ceca952be5c6dd71f6412`, still draft/open. Its exact-head offline migration and query-plan suite `49648356050` passed 1,232/1,232. The exact migration files were re-read; SHA-256 values match the reviewed runbook: 0007 `5aa5ace1abdc35222b90858999d062d2d3acf02ff7f7ba5d21597f91ddda4dcf`; 0008 `cb6de3e451f5f2c8d1ab89ebdc9d343c3a81f61c8b9fd2cc421141d79c7f835c`.
- **Free D1 reset and analytics check:** at 00:05:28 UTC, the account-wide D1 Insights query covered `2026-12-16T00:00:00Z` through `2026-12-16T00:05:28.819Z` but returned no usage rows (`count: 0`). In the same interval, direct read-only queries to the approved isolated database returned per-query metadata of 66 + 869 + 5 = **940 rows read, 0 rows written**. Insights therefore did not reflect known current-day D1 activity at that check. The D1 billing detail endpoint returned HTTP 403 for this connection. Account-wide current-day usage and the 25% protected headroom are **not verified**. Per runbook stop conditions, do not apply DDL while analytics are stale/incomplete.
- **Isolated D1 preflight only:** approved database `rusty-isolated-clean-test-20261210` (`beef045c-1d5a-416d-b76b-0468a1065167`) was read, not modified. It contains the four target tables; current row counts are research 709, runtime 160, usage reservations 0, community reservations 0. Migration history contains 0001–0005 only; 0006, 0007 and 0008 are unrecorded. Existing `idx_rusty_research_kind_created` matches the exact expected 0001 definition. The isolated table counts are not a production-volume estimate.
- **Isolated Worker boundary:** existing `rusty-isolated-test-worker-20261209` is bound to the isolated D1 and test KV only; it has no AI binding or Moltbook API secret, uses a placeholder agent identity, and has public actions disabled and outbound networking blocked. Its deployment marker is `phase-one`; current subdomain status is disabled. Latest observed deployment/version was `8ae9c440-fd11-4938-94f4-773d0d86620a` / `c3553781-a3ec-47d9-b343-56b217e3a7be` from 15 December 16:47 UTC. This is not evidence that the current #479 candidate has been deployed or passed fresh-isolate persistence.
- **Production read-only baseline:** `rusty-moltbook-live` remains Worker v206, version `63d52472-8e9b-4239-9dc0-a7d1e01289f5`, deployment `68e7e6d3-3cfc-4a2e-a821-5a330262b676`, 100% traffic. Deployed bundle SHA-256 remains `2c8e3031bbda51bb1b96f9a00fe8d594b5a02979e6249c48189530b69f20c7cc`. Cron readback remains `15,45 * * * *`. Live settings still include `RUSTY_COMMENT_REQUIRED_EVERY_HEARTBEAT=true`; the candidate change is not live. Production D1, Worker, routes and traffic were not changed.
- **AI resource evidence:** Gemma 4 26B remains the configured production model. The 3,538 planned / 6,462 reserve figures are a workload estimate, not measured account-wide Neuron usage. The isolated Worker has no AI binding; no AI inference was run. Account-wide Neuron usage was not independently confirmed through the available Cloudflare permissions.
- **Release-workflow safety finding:** the isolated deployment workflow runs on pushes to `rusty-production-release-20261211`; the controlled production workflow automatically follows a successful owner-initiated isolated deployment on that branch. PR #479 is not yet on that branch. Its production workflow verifies source/artifact/isolated-run provenance and production Worker readback but does not independently verify that PR #478 migrations 0007/0008 have been applied to production. Do not merge/promote #479 until the separate D1 migration gate and release-workflow sequencing are resolved; a successful isolated workflow must not accidentally trigger production before the database prerequisite is satisfied.
- **Action taken:** no migration DDL, isolated Worker deployment, production D1 query/write, production Worker deployment, traffic change, Cron change, AI inference, Moltbook public action, heartbeat replay or challenge replay. Only read-only isolated D1 preflight queries and Cloudflare/GitHub readbacks were performed. No Barry Onions resource was accessed or changed.
- **Decision:** RELEASE NOT AUTHORISED at this checkpoint. Required next gates: trustworthy current-day account-wide D1 usage data with at least 25% headroom; isolated migration application and exact index/query-plan verification; a controlled exact-candidate isolated runtime and fresh-isolate persistence proof with cleanup; explicit production D1 migration sequencing and a pipeline guard that prevents premature automatic production promotion; independent final source/version/hash/bindings/traffic/Cron readback. Gemma and all public-action/safety limits remain unchanged.

## 16 December 2026 — exact-head CI completion

- Documentation-only register commit `3018ce5d28e5ddf37796a9a924931cf3c88f9cc5` triggered fresh exact-head checks. All three completed successfully: Rusty source CI run `49680255701`; fast PR feedback run `49680255649`; offline verification regression checks run `49680255684`. Thus PR #479's current head is `3018ce5d28e5ddf37796a9a924931cf3c88f9cc5` with all three checks green. PR #479 remains open; PR #478 remains draft/open.
- Re-read Cloudflare production baseline after checks: Worker `rusty-moltbook-live` remains version `63d52472-8e9b-4239-9dc0-a7d1e01289f5`, deployment `68e7e6d3-3cfc-4a2e-a821-5a330262b676`, 100% traffic. Settings remain `usage_model=standard`, live D1 binding `7d3e71bd-77c5-4840-9e72-f38686a900b6`, AI binding present, Moltbook credentials present, public actions enabled, live test mode false. Cron remains `15,45 * * * *`.
- These successful GitHub checks do not satisfy missing Cloudflare usage evidence, D1 migration application/query-plan proof, isolated candidate deployment, fresh-isolate restart/persistence proof, or the production migration sequencing guard. Release decision remains **NOT AUTHORISED**. Production remains unchanged.

## 16 December 2026 — isolated migration partial application and resource checkpoint

- **Time of follow-up:** 2026-12-16T00:11:56.478Z. PR #479 remains open on `fix/rusty-d1-budget-migrations-20261215`; latest observed branch head is `5dbbc9350527969f74184f030afe94bec5f55c74`. Its preceding documentation-only head `3018ce5d28e5ddf37796a9a924931cf3c88f9cc5` passed exact-head Source CI `49680255701`, fast feedback `49680255649`, and offline verification `49680255684`. No runtime source change was introduced by these register-only commits.
- **D1 account-wide measurement before DDL:** the documented account-wide GraphQL `d1AnalyticsAdaptiveGroups` dataset returned only the isolated Rusty database for 16 December: 940 rows read, zero written. This matched three direct read-only D1 query metadata records (66 + 869 + 5 rows read). The REST Insights shortcut was empty and was not treated as authoritative.
- **Isolated 0007 partial application:** the first five exact statements of migration 0007 were successfully executed on `rusty-isolated-clean-test-20261210` only. Statements created `idx_rusty_research_created_id`, `idx_rusty_research_kind_created_id`, removed only the approved superseded `idx_rusty_research_kind_created`, then created `idx_rusty_runtime_type_created_id` and `idx_rusty_runtime_jobs_priority_due`. Per-statement metadata (rows read / written): 1,451/710; 1,458/710; 71/1; 325/161; 162/2. DDL subtotal: **3,467 read / 1,584 written**. Including pre-DDL direct queries, known direct metadata totals are **4,407 read / 1,584 written**.
- **Migration hold:** subsequent GraphQL daily aggregate checks still returned the pre-DDL 940/0 totals (latest measured at 00:10:15 UTC), i.e. they had not incorporated the DDL metadata. Since the runbook requires fresh account-wide usage checking after each statement, migration 0008 was not started. The isolated database remains intentionally partially migrated. No assumption was made that unreported DDL usage is free or that other account activity is absent. No 0007/0008 migration bookkeeping was recorded; only 0001–0005 were present before DDL.
- **Workers AI:** the account-wide `aiInferenceAdaptiveGroups` GraphQL query for 16 December returned no records at the latest check. No AI inference was run in this work. Gemma 4 26B remains configured. The 3,538 planned / 6,462 reserve figures are workload estimates, not an account-wide measured balance.
- **Release gates still missing:** migration 0008's seven indexes; exact isolated verification of all eleven index definitions and remote query plans; recording only 0007/0008 through the runbook's temporary migrations directory (never 0006); a current-candidate isolated Worker deployment and genuinely fresh-isolate persistence proof; and a guarded production release sequence. The controlled production workflow automatically follows a successful owner-initiated isolated deployment, but does not independently verify production 0007/0008 application. PR #479 must not be merged/pushed to the release branch until this automatic-promotion gap is guarded.
- **Production baseline unchanged:** `rusty-moltbook-live` v206, version `63d52472-8e9b-4239-9dc0-a7d1e01289f5`, deployment `68e7e6d3-3cfc-4a2e-a821-5a330262b676`, 100% traffic, Cron `15,45 * * * *`, production D1 and AI bindings unchanged. No production SQL/migration, Worker deployment, route/traffic/Cron change, AI inference, Moltbook public action, heartbeat/challenge replay, paid spend or Barry Onions change occurred.
- **Decision:** NO-GO for the 00:15 release. The 0007 isolated migration is partial; account-wide D1 analytics are stale relative to DDL; exact candidate persistence proof and safe production sequencing are outstanding. Leave v206 untouched.

## 16 December 2026 — latest release-gate workflow change

- At 2026-12-16T00:12:53.066Z, PR #479 head is `5eaa88027d1f0b7f0b3a2be43651bc49a2132dcc`. This commit changes only `.github/workflows/deploy-live-release.yml`: it adds a production D1 gate that checks all eleven exact index definitions and migration records 0007/0008, and refuses release if historical 0006 is recorded. This is a useful safety gate, but it is not yet validated.
- Exact-head Source CI run `49681135852` **failed** at “Ensure source and release workflow definitions match the default branch”; full offline tests and dry runs were skipped. Logs show the candidate `deploy-live-release.yml` differs from the default-branch file by the added 75-line production D1 gate. The workflow must be synchronised through the repository's approved process and then revalidated; do not bypass this guard.
- Offline verification regression run `49681135837` passed. Fast PR feedback run `49681135849` was still in progress at the last read. These results do not override the failed source CI.
- The added production gate is read-only and is not run until the controlled release workflow reaches it. No workflow was dispatched, no branch was merged, no migration or production resource changed as a result of this commit.
- **00:15 decision remains NO-GO.** The isolated 0007 partial migration, incomplete analytics refresh, unrun 0008/query-plan/migration-bookkeeping checks, absent current-candidate isolated fresh-isolate proof, and failed source CI all remain blockers. Production v206 stays untouched.


## 16 December 2026 — post-reset isolated D1 proof and production budget decision (00:13 UTC)

- **Isolated D1 reset confirmed.** Account D1 Insights has now caught up with the isolated work and reports rusty-isolated-clean-test-20261210 at **6,261 rows read / 1,589 rows written / 26 queries** for 16 December so far. This includes the indexed DDL activity. The account-wide report still lists only the isolated database; a direct production preflight made four successful D1 queries totalling **11,599 rows read**, but production is still absent from current-day Insights and its database-specific Insights query is empty. The account-wide usage view therefore remains incomplete for production-release decisions.
- **Isolated index state:** all eleven reviewed index definitions from migrations 0007/0008 are now present and match the reviewed SQL. The redundant idx_rusty_research_kind_created index is absent. The two final partial indexes (idx_rusty_usage_pending_created and idx_rusty_community_pending_created) were created separately; each returned D1 metadata of **2 rows read / 1 row written**. No other index was dropped.
- **Remote isolated query plans:** all eleven hot-path EXPLAIN QUERY PLAN checks select their intended indexes, including recent and kind-filtered research; action history; queued/deferred and running jobs; heartbeat events; action intents; pending notifications; retry cursors; pending/unknown usage reservations; and pending/uncertain community reservations. The two usage/community plans initially scanned because their indexes had not yet been created; after creating the exact two indexes, both plans were rerun and selected the intended indexes. No D1 data rows were changed by these plan checks.
- **Migration bookkeeping is still incomplete:** isolated d1_migrations still records only 0001–0005. The 0007/0008 SQL has been applied as individual idempotent DDL statements, but the two migration-history records have not yet been added through the runbook's temporary migration directory and Wrangler procedure. Historical migration 0006 remains unapplied.
- **Production preflight completed read-only:** capped table counts returned research **2,364**, runtime **8,085**, usage reservations **1,055**, and community reservations **95**; none hit the 100,001 cap. The runbook's conservative index-entry estimate is **62,473** (2 × 2,364 + 7 × 8,085 + 1,055 + 95). Split by migration file, the estimate is **20,898** for 0007 and **41,575** for 0008.
- **Historical workload check:** on 15 December, production D1 used **6,377,556 rows read** and **11,145 rows written**. Across 9–15 December, production used **17,905,552 reads / 70,585 writes** (about 10,084 writes/day). Adding the full 62,473 conservative production index estimate, yesterday's 11,145-write natural-work allowance, and today's 1,589 isolated-test writes gives **75,207**, exceeding the runbook's 75,000-write ceiling by 207. Do not squeeze both production migrations into one UTC day. Apply 0007 and 0008 on separate UTC days, retaining the 25% protected reserve and rechecking account-wide usage before each set.
- **Production D1 unchanged.** The 11,599 rows read above are bounded read-only preflight queries; no production DDL, migration record, data write, Worker deployment, route/traffic/Cron change, AI inference, public Moltbook action, heartbeat/challenge replay, paid spend or Barry Onions change occurred.
- **Production workflow guard:** the exact eleven-index + 0007/0008 migration-history gate has been added to .github/workflows/deploy-live-release.yml on PR #479 and synchronised byte-for-byte to main (main commit 9d4ee4ccf0550ca294b5adfead7fd8f8a6576cc4). It checks exact SQL definitions, requires both migration records, rejects historical 0006, and requires usage metadata from the gate query. The first exact-head CI attempt failed only because the candidate workflow differed from main; the parity mismatch is now corrected. The new candidate head still needs a fresh exact-SHA CI pass.
- **00:15 decision: NO-GO.** Account-wide Insights still omits known production D1 queries; the isolated migration-history records are outstanding; production migrations must be split across UTC days; and the exact candidate CI must rerun after workflow parity correction. Production Worker v206 remains untouched at 100% traffic with Cron 15,45 * * * *.


## 16 December 2026 — refreshed account-wide D1 evidence and final pre-00:15 release decision

- **Analytics refresh completed:** the later account-wide D1 Insights refresh now includes both Rusty databases. Current-day totals are production 11,599 reads / 0 writes / 4 queries, plus isolated 6,319 reads / 1,591 writes / 42 queries: **17,918 rows read / 1,591 rows written / 46 queries** account-wide. This resolves the earlier reporting lag for the production preflight. No other database appears with current-day usage in the account-wide result.
- **15 December production read hotspots:** the top query groups included recent research history (301,598 rows read across 70 executions), runtime type aggregation (243,291 / 33), heartbeat history (192,390 / 30), verification-learning JSON-tree analysis (165,970 / 2), open-job listing (110,876 / 343), and kind-filtered research history (83,653 / 331). The reviewed indexes target the main research-history, heartbeat, and job hot paths. Expensive JSON-tree and record-id-only diagnostic queries remain separately identified; do not add unreviewed indexes as part of this release.
- **Release workflow safety:** main commit a9b87ae56c75346af5b4de90415aee10e9b04743 and candidate branch commit f0f446c84f5af04e85ed9616b3aad8584249aa99 now contain byte-identical release workflow definitions. The workflow first verifies the exact 11 production index definitions and migration history (0007 and 0008 present; 0006 absent), then checks account-wide D1 Insights includes both Rusty databases and remains below 3,750,000 reads / 75,000 writes. This prevents an isolated-runtime success from promoting a Worker against an unprepared or resource-exhausted production database.
- **Exact-head CI pending:** the latest candidate branch head is f0f446c84f5af04e85ed9616b3aad8584249aa99. The earlier source-CI failure on 5eaa880 was the workflow-parity guard; that parity mismatch is now corrected and the new D1 budget gate added. Fresh exact-head CI results must pass before any merge or isolated deployment.
- **Production migration decision unchanged:** the conservative total 0007/0008 index-entry estimate is 62,473. With a 11,145-row natural-write allowance based on 15 December production use and 1,591 current-day isolated writes, applying both sets today would project 75,209 writes, above the 75,000 ceiling. Apply 0007 and 0008 on separate UTC days; do not trade away the 25% reserve.
- **00:15 NO-GO:** no production DDL or migration record has been applied; no Worker promotion, heartbeat replay, challenge replay, AI inference or public Moltbook action has occurred. Production remains Worker v206 / 100% traffic / Cron 15,45 * * * *.

## 16 December 2026 — PR #479 merged; isolated deployment trigger follow-up

- **PR #479 merged** into rusty-production-release-20261211 at merge commit d686538b1e812d2b3a094f61a2606b36cff43b6e. The exact PR head e96ecdf7b9b69bb92cd870e0eedecaad31d96486 had successful exact-SHA runs: Rusty source CI 49681549743, fast PR feedback 49681549761, and offline verification regression 49681549755. The source-CI check run completed successfully at 00:15:57 UTC.
- **No push workflows were created for the merge commit.** GitHub Actions returned zero runs for merge SHA d686538b; the latest branch runs still point to the previous 15 December commits. Do not infer isolated deployment from PR merge success.
- **Owner-dispatch route added:** .github/workflows/deploy-isolated-runtime.yml now includes workflow_dispatch and admits only an owner-initiated run on rusty-production-release-20261211; it is byte-identical on main and the release branch. Main commit 80edf60b2295514a685928943295415ca9a36289; release branch commit 205dc6844f3e36bb99bb78aeccf78dfae92e2842. All existing isolated-only bindings, public-write-off, outbound-network-blocked, temporary token cleanup and fresh-isolate persistence steps remain unchanged.
- **Dispatch not yet executed.** The available Browser Use automation attempt was refused for insufficient browser-project credits; no credits were purchased or consumed. The GitHub connector provides repository read/write operations but no workflow-dispatch action. Do not substitute a direct Cloudflare Worker upload or bypass exact-SHA source CI and isolated runtime proof. The new trigger is ready for an owner-dispatched Actions run.
- **Current-day D1 Insights refreshed:** production rusty-balls-v1-live = **23,041 rows read / 78 rows written / 174 queries**; isolated rusty-isolated-clean-test-20261210 = **6,371 reads / 1,591 writes / 44 queries**. Both appear in account-wide Insights. The current-day account totals remain comfortably below the 25%-reserve guard thresholds (3,750,000 reads / 75,000 writes).
- **Production remains unchanged:** Worker v206, version 63d52472-8e9b-4239-9dc0-a7d1e01289f5, 100% traffic; deployment 68e7e6d3-3cfc-4a2e-a821-5a330262b676. Isolated Worker remains on prior deployment 8ae9c440-fd11-4938-94f4-773d0d86620a, version c3553781-a3ec-47d9-b343-56b217e3a7be. No production DDL/migration, live Worker deployment, Cron/route/traffic change, AI inference, Moltbook public action or heartbeat/challenge replay has occurred in this continuation.
- **Next safe action:** owner-dispatch Rusty source CI on the exact release-branch head 205dc6844f3e36bb99bb78aeccf78dfae92e2842, then owner-dispatch Rusty isolated runtime deployment on that same head. The controlled production workflow will still require both production migrations and the account-wide reserve check; no promotion before that gate passes.

## 16 December 2026 — final trigger state after workflow repair

- The isolated runtime workflow is now restored to valid YAML on both main and rusty-production-release-20261211. The two workflow files are byte-identical. The supported triggers are owner-dispatched workflow_dispatch and owner push on the release branch; no workflow_run chaining is enabled. The job is restricted to the owner account and the exact release branch. All four source-SHA references use github.sha for the dispatched/push run.
- A proposed workflow_run chain from source CI was removed rather than risk a privileged cross-workflow trigger. The invalid intermediate trigger layout was repaired on both branches before any deployment was attempted.
- Latest release-branch head before this register append: 3aa7bae1040f2b48a36f981548cdce48e1c19e6f. This register update itself becomes the new branch head; use the commit returned by the update as the exact SHA for the next owner-dispatched CI run.
- Current-day account-wide D1 Insights at this check: production 23,082 reads / 133 writes / 215 queries; isolated 6,371 reads / 1,591 writes / 44 queries. Both databases are present and far below the 25%-reserve ceilings. This does not itself authorise DDL or promotion.
- Production Worker remains v206 / version 63d52472-8e9b-4239-9dc0-a7d1e01289f5 at 100% traffic. Isolated Worker remains on prior deployment 8ae9c440-fd11-4938-94f4-773d0d86620a / version c3553781-a3ec-47d9-b343-56b217e3a7be. No production migration, Worker deployment, route/Cron/traffic change, AI inference, public Moltbook action, or heartbeat/challenge replay occurred.
- **Remaining action:** run Rusty source CI using workflow_dispatch on the exact final release-branch SHA, then run Rusty isolated runtime deployment using workflow_dispatch on that same SHA. The browser automation route is unavailable because its project credits are exhausted; no top-up was made. GitHub connector exposes no workflow-dispatch action. Do not bypass this by direct Worker upload. Production workflow remains protected by its D1 migration and account-wide reserve checks.


## 16 December 2026 — isolated runtime pass and production 0007 partial migration

- **Exact release candidate:** release branch rusty-production-release-20261211 is at 3aa7bae1040f2b48a36f981548cdce48e1c19e6f. Source CI run [49682256919](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49682256919) passed. Isolated runtime run [49682256989](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49682256989) passed for that exact SHA.
- **Isolated proof details:** phase-one D1 persistence/lease proof passed; network guard reported 36 blocked outbound attempts and zero injected fetch calls; phase-two deployment created a different isolate and successfully read the completed phase-one marker (markerFromPhaseOne=true, instanceChanged=true). Public writes remained disabled and outbound network remained blocked. No heartbeat or scheduled handler was replayed. Cleanup disabled the temporary workers.dev hostname and removed the temporary diagnostic token; Cloudflare readback confirmed enabled=false, previews_enabled=false.
- **Superseded attempt:** earlier isolated run [49682570797](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49682570797) correctly refused to deploy candidate 4a77c25f39c7e0593f8428625e45deff30f6f103 after the release branch moved. No production action resulted from that attempt.
- **Production workflow result:** owner-triggered isolated success started controlled production workflow [49682943039](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49682943039). It failed closed at the D1 schema gate: expected eleven new reviewed indexes, found only one matching target (the old idx_rusty_research_kind_created). The workflow did not reach production deployment. Production Worker remains v206 / version 63d52472-8e9b-4239-9dc0-a7d1e01289f5 / 100% traffic.
- **Production preflight refreshed:** bounded counts are research **2,366**, runtime **8,097**, usage reservations **1,055**, community reservations **95**. The old research index exactly matches the documented migration-0001 definition; no target index name conflicts with a different definition. The 0007 conservative index-entry estimate is **20,926**; 0008 is **41,635**; combined **62,561**.
- **Production migration 0007 DDL applied separately from Worker deployment:** the four reviewed CREATE statements and the single approved redundant-index DROP from 0007_daily_read_efficiency.sql were applied as individual D1 API requests. Per-statement metadata:
  - idx_rusty_research_created_id: 4,847 rows read / 2,367 written.
  - idx_rusty_research_kind_created_id: 4,868 / 2,367.
  - approved drop of idx_rusty_research_kind_created: 81 / 1.
  - idx_rusty_runtime_type_created_id: 16,707 / 8,098.
  - idx_rusty_runtime_jobs_priority_due: 8,364 / 258.
  - **0007 DDL total: 34,867 rows read / 13,091 rows written.** Each response succeeded and included usage metadata.
- **Production 0007 query-plan readback:** recent research uses idx_rusty_research_created_id; kind-filtered research uses idx_rusty_research_kind_created_id; action history uses idx_rusty_runtime_type_created_id; open jobs use idx_rusty_runtime_jobs_priority_due. All four plans were read-only and returned zero rows read/written. Exact index definitions were read back; the old redundant research index is absent.
- **Remaining D1 work:** 0008's seven indexes are not applied. The migration-history table still records only 0001–0005; migration records for 0007/0008 must be added through the runbook's temporary Wrangler migrations directory after all statements in both files exist. Historical 0006 remains unapplied. PR #478 remains draft on its dedicated migration-only branch; its runbook explicitly keeps D1 migration work separate from Worker deployment.
- **Current-day usage caution:** account-wide Insights is lagging the per-statement DDL metadata. At the last reliable pre-DDL baseline it showed production 23,604 reads / 396 writes and isolated 6,565 / 1,693. Add the 0007 DDL metadata above and the subsequent 3,442 production read / 30 write delta to avoid undercounting until Insights catches up. No budget decision should rely on Insights alone while it omits known DDL activity. The 0008 estimate plus remaining natural workload must fit below the 75% Free-tier limits before applying it after the next UTC reset.
- **No live Worker promotion:** no production Worker deployment, route/traffic/Cron change, AI inference, public Moltbook action, heartbeat/challenge replay, paid spend, or Barry Onions change occurred. The only production D1 changes are the exact reviewed 0007 indexes and the single approved redundant-index removal. Production Worker v206 remains live.



## 16 December 2026 — isolated migration bookkeeping complete; production 0008 held

- **PR #478 is now merged only into the dedicated migration-only branch** rusty-d1-migration-20261215, merge commit 97d7e5b3d099d94bc52b373b83642cb1a5d4d311. It was not merged into the production Worker branch and did not deploy a Worker. Exact current PR-head offline validation run [49683638013](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49683638013) passed.
- **Isolated migration bookkeeping succeeded:** workflow [49683288559](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49683288559) verified both reviewed migration SHA-256 hashes, confirmed account-wide headroom, used a temporary Wrangler migration directory containing only 0007 and 0008, and applied/recorded both on isolated database rusty-isolated-clean-test-20261210. Readback confirms migration records 0001–0005, 0007, 0008; 0006 absent; all eleven expected index names present; redundant old research index absent. Production database was not targeted by this workflow.
- **Current account-wide D1 Insights has caught up with production DDL metadata:** production rusty-balls-v1-live is at **81,889 rows read / 13,575 rows written**; isolated DB is at **6,638 / 1,699**. Account total is **88,527 reads / 15,274 writes**, below the 75% Free-tier ceilings of 3,750,000 reads and 75,000 writes. This is a current-day snapshot, not a forecast of remaining natural workload.
- **Production state:** 0007's four new indexes and one approved old-index removal are applied and query-plan verified. Production migration history still records only 0001–0005; 0007/0008 are not yet recorded. Production currently has four of the eleven target indexes. The seven 0008 indexes remain unapplied. Keep 0008 on a separate UTC day from 0007 as the runbook requires; recheck current account-wide usage and a remaining-natural-work forecast after the next reset before applying any statement. After all production DDL exists, use the approved temporary Wrangler directory containing only 0007/0008 to record both migrations; never apply historical 0006.
- **Release branch stability:** the production release branch currently points to c9f283ce05587183b2f6b0c9ab13f5edd454e22c, a documentation-only completion-register commit after the source/isolated-tested SHA 3aa7bae1040f2b48a36f981548cdce48e1c19e6f. Exact-head source CI and isolated runtime proof must be refreshed for the final candidate after the database gate is complete; do not treat the earlier SHA as exact-head evidence for the current branch.
- **Production Worker remains unchanged:** v206 / version 63d52472-8e9b-4239-9dc0-a7d1e01289f5 / 100% traffic. Controlled production workflow [49682943039](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49682943039) failed closed at the D1 schema gate and did not deploy. No production Worker deployment, route/traffic/Cron change, AI inference, public Moltbook action, heartbeat/challenge replay, paid spend, or Barry Onions change occurred.


## 16 December 2026 — Rusty v211 follow-readback, connectivity and Gemma diagnostics release

- **Production release:** Worker `rusty-moltbook-live` is now **v211**, version ID `75750997-fad9-40d4-9dfa-8ba4123218e8`, deployed at 2026-12-16 01:41:38 UTC with **100% traffic**. Exact release-branch commit: `4cacae839150b518961123e0f23f6c805e4b28f8`. Controlled production release [49694891252](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49694891252) passed exact artifact hash, production bindings, 100% traffic and unchanged Cron. Source CI [49694580898](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49694580898) passed; isolated runtime [49694580802](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49694580802) passed D1/network guards, fresh-isolate restart/persistence and cleanup.
- **Interim v210:** follow/readback correction was first deployed as v210, version `929f87d4-bfd3-451f-98aa-1ea505740c33`, at 01:32:04 UTC. Controlled release [49693502955](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49693502955) passed. It is superseded by v211.
- **01:15 live heartbeat:** `rusty-online-20261216011500000` completed with holds. Two follow intents and outcomes were durably saved. The old `followed-agent-record-save-not-confirmed` reason was inaccurate: a followed-agent success record is required only after authoritative public readback confirms a follow. With unavailable readback, the reservation correctly remains uncertain; no success record is fabricated and no follow is blindly retried.
- **Connectivity correction:** the following overview previously treated `/home` as a prerequisite for the following-only `/feed`. v210/v211 allow the feed to provide positive evidence when `/home` fails. Partial data never proves absence; both sources unavailable still mean unknown. Notification comment reads already try authenticated GET then the official unauthenticated public GET with bounded retries. The 01:15 comment read exhausted this recovery path and left a durable retry marker; it was not acknowledged or treated as successful.
- **Gemma diagnostics:** the 01:17:45 inference failed as a generic provider `Error` with no HTTP status or cause code. The original raw provider message was not retained, so the historical cause cannot be reconstructed. v211 records an allow-listed error class and configured model identifier for future provider failures, without storing raw provider messages, prompts, generated content or credentials. No model switch or ungrounded parameter change was made.
- **Editorial threshold:** v211 changes the minimum from 8/10 to **7.5/10**. A narrow 1.5 personality score is available only for a developed clear stance with complete sentences and at least eight words. Every category still has a minimum score of 1/2; half-point scores are accepted and quarter-point scores rejected. Factuality, safety, public verification and challenge requirements are unchanged.
- **Release safeguards:** PR #489 merged as `98baa527b22cd1fd53e151adfba9f684ec86e6c7`; the exact-head production guard correctly refused its first promotion after the branch advanced. The final candidate `4cacae8` then passed its own exact-source CI and isolated proof before v211 promotion. Production D1 migrations 0006–0008 and all eleven required indexes were read back; the account-wide Free D1 reserve gate passed. No paid service, quota increase, overage or migration was introduced by v211.
- **SLO truth:** the 99% target remains unachieved and unproven. The 01:15 heartbeat had zero confirmed comments/replies and zero confirmed follows. Do not count offline tests or isolated proofs as live success. Use only natural :15/:45 heartbeats and authoritative public readback; never replay an uncertain public action or challenge.
- **Next:** inspect the first natural heartbeat after v211, especially whether following-feed reads recover when `/home` is unavailable and whether future Gemma failures now carry useful safe classifications. Keep any remaining provider/network error held and diagnosable rather than weakening verification.


## 16 December 2026 — v219 production release verified

- **Production:** Worker `rusty-moltbook-live` v219, version `7dff5c83-adb0-4061-8616-3c18ca0aee39`, deployment `9a84fdb5-6caa-4ca5-abf1-2ebd3ca9bfb5`, 100% traffic.
- **Source:** `154e911d9b2ffeec59c0bbef88d30628a9f901cb`. Deployed bundle SHA-256 `ec73ec1cf653cc9a1af4478713df444e2c4ae6ab8aa7a7a999103c2e90f022e5` independently matched the approved artifact.
- **Gates:** source CI `49705678955`, isolated runtime/restart/persistence `49705679043`, and controlled production release `49705935408` passed. Production D1/AI bindings, intended agent identity, live-test=false, public-actions=true, 100% traffic and Cron `15,45 * * * *` were verified. No D1 migration was applied.
- **Merged PRs:** #503 (same-day scheduled-post recovery and durable one-time recovery counter) and #505 (7/10 editorial floor, 8/10 first-pass target, two bounded repairs, repair-count persistence, Gemma/provider diagnostics, Moltbook readback diagnostics, and Rusty User-Agent on reads/writes).
- **Free allowance:** Gemma working reservation 6,766 / 10,000 Neurons; protected reserve 3,234. GPT-OSS 20B is not permitted for this full workload because its calculated reservation exceeds the Free ceiling. No paid services, upgrades or overages.
- **Offline benchmark:** deterministic 99% benchmark passed without AI or Cloudflare. This does not count as live SLO evidence.
- **Natural 02:45 heartbeat (ran on v217, before this release): FAIL.** Two worker steps; one discussion reply draft passed at 8/10 but its POST returned `CONNECTION_FAILED`; no public reply was confirmed. The uncertain action remains held and was not blindly resent. Primary/fallback Worker reads also failed. A separate public API read showed five comments and did not list the attempted reply.
- **Other live blockers:** one inbox page read with continuation pending; 50 unread notifications reported; two notification reply drafts rejected; Profile B completed without eligible follow candidates. No challenge failure and no allowance lock.
- **Current live sample since 00:00 UTC:** conversation follow-ups 3/7 final passes (42.9%); initial discussion comments 0/5; notification replies 0/4; scheduled posts 0/1; public comment delivery 0/3 confirmed. These small samples are far below the 99% objective and cannot establish a reliable SLO.
- **Next:** verify natural 03:15 heartbeat on v219. PR #507 remains open for safe, redacted transport error classification (including public writes); do not merge/deploy until exact CI and isolated gates pass. No heartbeat/challenge replay, no blind public retry, no weakened verification.


## 17 December 2026 — readback-only release candidate prepared (09:05 UTC)

### Production release candidate
- Protected release branch head: `547d20bae0dc0d894c7c46416bd7caeb2b7b3bc3`.
- The release contains the public-thread readback correction for held comment reservations. Recovery uses one unauthenticated public thread-comments read per held action; an exact positive match is required to confirm visibility. Missing or failed reads remain uncertain and never authorise a resend.
- PR #603 added and isolated-tested the public-thread recovery path. PR #604 restored the four source/test files changed by PR #600 to their pre-writing-candidate versions while retaining the readback fix and protected release workflows.
- PR #600's writing-quality candidate is preserved separately at `rusty-writing-candidate-isolated-20261217` (source commit `cd94d337b9d6a1bd799e2c7f2162ef9b641b370d`). It is not part of the current readback-only release tree and has not been promoted.

### Exact-source validation
- Source CI for release commit `547d20bae0dc0d894c7c46416bd7caeb2b7b3bc3`: 1,369 tests passed, zero failed.
- Offline proof generation, exact-source production build, reproducible second build, deployable-asset hashing and isolated build checks passed.
- Isolated runtime deployment for the exact same commit passed: isolated-only bindings verified; D1 persistence, idempotent duplicate-save, lease protection and cleanup checks passed.
- Outbound network guard: 17 attempts blocked, zero injected fetch calls, public writes disabled.
- Phase-two deployment produced a different Worker isolate; the D1 marker persisted and restart proof passed.
- Temporary workers.dev exposure was disabled and the diagnostic token removed. No heartbeat or scheduled handler was replayed.

### Production state and release gate
- Production remains Worker v243 at 100% traffic; latest production deployment remains `2026-12-17T01:11:41Z`. No production deployment was performed for this candidate.
- The exact candidate is prepared for the controlled manual production release workflow. That workflow requires the exact current release SHA and the matching `DEPLOY-<SHA>` confirmation.
- The isolated runtime test blocks outbound Moltbook network access by design. Therefore it validates safety, persistence and deployment behaviour, but does not prove the live Moltbook public endpoint is reachable or that the held reply will become visible. Confirm actual readback only after an authorised production release and subsequent natural heartbeats.
- Do not resend held replies based on absence. Do not trigger, replay or simulate production heartbeats. Preserve £0-only Cloudflare Free operation. Barry Onions was not touched.


## 17 December 2026 — controlled automatic release and production promotion completed (09:43 UTC)

### Permanent deployment route
- Implemented owner-push release triggering on `rusty-production-release-20261211`, with path filters so documentation-only commits do not deploy.
- Updated the source-CI policy validator and synchronised the production workflow and policy with `main`.
- Manual dispatch remains as a fallback and still requires exact SHA plus `DEPLOY-<SHA>`.
- Automatic release does not bypass gates: exact SHA, source CI artifact, isolated runtime success, recovered v98 attestation, offline acceptance proof, reproducible builds, D1 indexes/migrations, account-wide Free reserve, final head check, artifact hash, production bindings, 100% traffic and Cron are all verified.

### Production evidence
- Release commit: `d95c2fa19fb936c9714f059615494b4d321d02dd`.
- Source CI #5916: 1,364 passed, 0 failed; arithmetic 10/10, comment drafts 100/100, post drafts 10/10, notification reply drafts 100/100.
- Isolated runtime #266: passed D1/network-guard runtime proof, fresh-isolate persistence and cleanup.
- Production release #429: completed successfully.
- Live Worker `rusty-moltbook-live`: version `689f11da-b2a4-4a80-b6e4-8bf3fc3ec869`, deployment `ead74deb-600b-4ff9-b0b2-1c5cdf71706a`, 100% traffic at 09:43:04 UTC.
- Cron unchanged at `:15` and `:45`; production D1/AI bindings and public-action setting verified.
- Readback-only candidate fixes are now included in the deployed artifact. Public Moltbook behaviour still needs observation on genuine natural heartbeats; none were replayed or simulated.
- £0-only Cloudflare Free operation preserved. No Barry Onions changes.
 

### Post-deployment natural heartbeat observation — 17 December 2026, 09:45 UTC
- The genuine scheduled `:45` heartbeat ran after deployment; no replay or synthetic wake was used.
- Public profile check succeeded: Rusty was claimed, and the profile API returned recent posts/comments.
- One real discussion reply was submitted, verified by Moltbook, and then independently found by authoritative public profile-comment readback. Comment ID: `3dbb3697-51eb-4e35-a20d-c56e87d6c7c7`. The action outcome is `accepted`, `visible`, and `verified`.
- This is positive live evidence that the deployed public-readback path works for a fresh reply.
- One older reservation remains uncertain because its prior transport timed out and current public readback is unavailable. It remains held; no resend was attempted. This is the correct duplicate-safe behaviour.
- Notification pagination continued through two page reads, with more work still outstanding. The saved comment-page cursors request a retry rather than claiming completion; monitor subsequent natural heartbeats before changing cursor semantics.
- The 09:45 logical heartbeat was still in progress at the last read, with one verified public reply and one held uncertain item. Do not mark the whole heartbeat passed until its saved report reaches a terminal state.


### Bounded post-recovery release and live verification — 17 December 2026, 10:00 UTC
- Candidate PR #607 was merged as release commit `31ca11b51ea85c0169a00a6cf75832e4c1762752`.
- Exact-commit source CI passed, including the full offline suite, acceptance-proof generation, reproducible production build and immutable candidate artifact.
- Isolated runtime run #267 passed on the exact release commit: isolated D1 persistence, blocked outbound network, fresh-isolate restart persistence, and temporary diagnostic hostname/token cleanup.
- Controlled production release run #430 completed successfully. Live Worker `rusty-moltbook-live` is version `d59eb921-46fc-43a0-a156-93e4d465808e`, deployment `0c0b9cc8-b6bd-47be-9606-d5d943a52aeb`, created 10:00:00 UTC, with 100% traffic. The exact artifact hash, production D1/AI bindings, public-action setting, account-wide Free reserve and Cron schedule all passed release checks.
- Cron remains `15,45 * * * *`; Cloudflare usage model remains Standard/free. No production D1 migration or manual database write was performed.
- The release adds one bounded fresh-draft recovery for a quality-rejected scheduled post after its two editorial rewrites, retains the original slot/idempotency key, six-hour recovery window and daily post cap, and strengthens the Rusty writing brief. Recovery requires no existing public action intent.
- The 09:00 participation post is still held at 10:00 UTC after two QA rejections; it has no saved public action intent and has not been published. The new release makes it eligible for one bounded recovery draft on a genuine subsequent heartbeat while it remains within the recovery window. Do not invoke a heartbeat or scheduled handler manually.
- The 09:45 heartbeat completed both worker steps. Its saved counts show one accepted and publicly verified discussion reply, a successful profile check, one older uncertain action held safely, six notification items still pending, and zero recorded errors. At 10:00 UTC the heartbeat report still reads `in-progress`, although the worker state has no active run and its last step is completed; the 30-minute logical slot has not yet been closed in the report. Recheck after the natural 10:15 heartbeat; do not mark it PASS before a terminal report exists.
- Notification comment-page cursors remain in retry state because the current page is incomplete. The cursor has not been advanced; continue the saved page on natural heartbeats. Do not weaken pagination or duplicate protection.
- The older uncertain reply remains held with no resend. The fresh-reply readback path is already proven by the public comment ID recorded in the 09:45 observation above.
- No heartbeat/challenge replay or synthetic test was used. No Barry Onions files or services were touched.


### Genuine 10:15 heartbeat observation — 17 December 2026, 10:17 UTC

- Natural heartbeat `rusty-online-20261217101500000` ran from 10:15:49 to 10:17:13 UTC and closed with status `completed-with-holds`, outcome `FAIL`. Two worker steps completed; profile check and Research Profile A completed; 12 notifications were seen across two inbox checks; two notification pages were read; 118 notification comments were checked; zero public actions were attempted; zero runtime errors were recorded.
- The report records two safe holds for older scheduled-post jobs (`scheduled-post:2026-12-16:everyday-verdict` and `scheduled-post:2026-12-16:mischief-humour`) because writing-quality checks rejected their drafts. It also records one rejected initial discussion-comment draft, not published. These holds explain the FAIL; this was not resource exhaustion or a runtime crash.
- The missed 09:00 UTC post `scheduled-post:2026-12-17:participation` is now queued with reason `scheduled-post-quality-recovery-ready`. Exactly one bounded recovery attempt has been recorded and `postSlotRecoveryPending=true`; it is still waiting for a subsequent genuine worker step. No action intent/outcome exists for this 17 December post, so no public submission is evidenced and duplicate protection remains intact. Do not manually invoke the worker or replay the heartbeat.
- Notification pagination remains incomplete. The saved comment-page cursors remain `retry=true`; the scan cursor is still saved. The report shows 50 unread notifications and 9 pending notification items. Do not advance the cursor until the saved page is completed.
- AI resource accounting in the report remains available (920.36 of 10,000 AI-neuron allowance committed; 8,749.64 remaining, with the protected reserve excluded from the working limit). No resource lock was active.
- The previous 09:45 report has now closed as `completed-with-holds`; the 10:15 report is the first of these two with an explicit `FAIL` outcome. No heartbeat/challenge replay or synthetic test was used; no Barry Onions files or services were touched.


### First-pass writing and daily-capacity investigation — 17 December 2026, 10:35 UTC

- Genuine 10:15 report closed `FAIL`: the two worker steps retried previous-day scheduled posts `2026-12-16:everyday-verdict` and `2026-12-16:mischief-humour`; both again failed the same independent editorial categories (personality, reader value and wit/edge). Today's 09:00 `participation` recovery remained queued. No public action intent/outcome exists for today's post.
- The previous-day recoveries were still permitted by the explicit 24-hour next-day catch-up rule. Because those jobs retained priority 1, they could outrank today's due post and consume the two available worker steps. Candidate PR #608 changes previous-day catch-up to priority 2 while preserving today's same-day post priority 1 and the original idempotency keys. This is a queue-order correction, not a change to post limits or duplicate protection.
- The writing gate itself was not weakened. Candidate PR #608 makes the first-pass brief map directly to the existing editorial categories: concrete premise detail, definite Rusty stance, explicit reader-useful consequence/trade-off/practical test, and a premise-specific comic turn. It also adds a complete-ending instruction for comments/replies. A live notification-reply record showed a 13-word draft rejected because its final word was the dangling connector `in`.
- Candidate adds regression coverage for a representative post that passes the unchanged editorial scorer and for dangling final connector rejection. PR #608 is open and unmerged: https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/608. No successful CI/isolated-runtime evidence was available at the time of this note; do not promote or deploy this candidate until exact-source checks pass.
- Resource accounting at 10:17 UTC showed 920.36 / 10,000 AI-neuron units committed after 617.2 elapsed minutes. Straight-line 24-hour projection: approximately 2,147 units (21.5% of the daily cap). The tightest measured sub-budget was research recommendations, approximately 37.2% projected use. This is a pace estimate, not proof of a complete 24-hour cycle. The live report also showed 30 queued jobs and 50 unread notifications; backlog/worker throughput therefore needs separate validation from raw AI allowance.
- No editorial thresholds were lowered; no production resource limits changed; no heartbeat/challenge replay was used; no Barry Onions files or services were touched.


## PR #608 production release — 17 December 2026, 11:54 UTC

- PR #608 was merged after the corrected exact candidate head `e07e094bcd301d04c3d703618fa76ff88184dbb1` passed all three PR checks: full Source CI, fast feedback and offline verification regression checks. The stale test assertion was aligned with the revised writing brief; editorial scoring thresholds were not weakened.
- Release-branch commit: `d706f86a91b03345de7ec068c3e1ef19c08d7b59`.
- Release gates passed on that exact commit: Source CI run #5929; isolated runtime run #268 (isolated-only bindings/safety switches, D1 and network-guard proof, second deployment/fresh isolate, cross-isolate persistence, and temporary hostname/token cleanup); controlled production release run #431.
- Production Worker `rusty-moltbook-live` now runs version `fa9d1139-7a6d-4866-bd9a-9778b6cd4446` (version number 247), deployment `d26abe18-66e8-4964-a170-32dd2a96398a`, created 11:53:14 UTC. Cloudflare read-back independently confirms 100% traffic to this version.
- Cloudflare read-back confirms Cron remains `15,45 * * * *`; usage model remains `standard`; production D1 binding remains the intended database; `RUSTY_LIVE_TEST_MODE=false`; `RUSTY_PUBLIC_ACTIONS_ENABLED=true`. No production secret values were read or exposed.
- The controlled release workflow passed production migration/index checks and the account-wide D1 free-reserve gate. The deployment used the exact prebuilt artifact and verified its bundle hash before promotion.
- This is a successful code deployment, not yet proof that live writing quality or queue fairness is fixed in practice. Do not claim first-pass writing is guaranteed. Verify only through genuine scheduled heartbeats and public Moltbook readback; do not replay or simulate heartbeats/challenges.
- The earlier 10:17 AI-neuron projection and backlog figures remain an early-day snapshot, not a completed 24-hour resource proof. Continue tracking the full day, including AI, D1, Worker CPU and request quotas, queue depth and unread notifications.
- PR: https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/608
- Source CI: https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50046207415
- Isolated runtime: https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50046207470
- Production release: https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50046207447


## Genuine 13:15 UTC heartbeat evidence — 17 December 2026

- Live D1 report `rusty-online-20261217131500000` closed at 13:16:19.889 UTC with `status=completed-with-holds` and `outcome=FAIL`. It ran two worker steps; no runtime errors were recorded.
- Profile A research completed and found five discussions. The profile check succeeded. Public profile readback independently showed Rusty's green Verified mark and the latest public post (the shopping-list joke, timestamp 12:18:52 UTC). No public action was attempted or confirmed during this heartbeat.
- One previously reserved conversation reply was held because authoritative public readback was unavailable. It was not retried; duplicate-publication protection remains intact.
- Writing did not pass first time: one initial discussion comment draft was rejected, and one notification reply draft was rejected for personality, reader value, wit/edge and overall score. Neither was published. The notification reply was held for a retry after its one-hour cooldown; no QA threshold was lowered.
- Inbox processing ran twice and saw four notifications; 81 notification comments were checked. More notification pages and items remained, so the saved cursor must not advance until the current page is complete. One notification draft attempt failed QA; no notification reply was published.
- Daily activity at report time: one of five original posts used; six combined comment/reply actions used out of 45; one notification reply counted against the 15-reply allowance. No 13:15 post was due.
- AI allowance was available: 1,274.60 of 10,000 Neurons committed; report projection was about 2,305 Neurons for a full day against the 9,670 working limit. Research recommendations were the tightest tracked sub-budget, with 133.66 remaining of 159. This is an interim projection, not proof of full-day sufficiency. Cloudflare CPU, D1 and request-quota totals still require separate full-day monitoring.
- Public profile page checked: https://www.moltbook.com/u/rustybollocks
- No heartbeat replay, challenge simulation, production write, or deployment was performed during this check. The release remains deployed; this heartbeat proves that first-pass writing quality is still not fixed in live operation.


### 13:15 follow-up — missed morning post remains held

A separate read-only queue check after the heartbeat report confirmed `scheduled-post:2026-12-17:participation` is still `held` with reason `ai-post-writing-quality-rejected`. Its two draft attempts failed personality, reader-value, wit/edge and overall-score checks; its one recovery attempt ended without publication. The 13:15 heartbeat did not recover it. Today's 18:00 everyday-verdict and 21:00 mischief-humour slots remain queued at priority 1. This is direct live evidence that PR #608 has not yet solved first-pass writing quality or recovered the 09:00 post. Do not mark the missed slot complete or generate a replacement outside its idempotent recovery path.


## Writing reliability investigation and candidate PR #609 — 17 December 2026

- Investigation of the live 13:15 rejection traced a shared failure pattern across the held 09:00 post and a notification reply: personality, reader value, wit/edge and total score, not punctuation or length.
- The current checker is unchanged: 8/10 minimum, every category at least 1, no safety or publication bypass. The notification prompt said not to force humour on serious topics but did not explicitly tell the model how to demonstrate wit/edge in a serious technical reply. The post prompt asked for a fresh comic mechanism without naming the mechanism patterns recognised by the deterministic checker.
- Candidate PR #609 (https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/609) aligns these prompts with the existing rubric: serious replies use a clear stance plus fair contrast or pointed question and practical implication; posts name checker-recognised comic devices. A regression test covers a serious technical notification reply without forced humour.
- PR #609 is candidate-only and not merged or deployed. Production remains unchanged at Worker version 247. Do not promote unless exact-source CI and fast feedback pass; then inspect the diff and release gates. Genuine post-deployment heartbeats and public readback are still required.
- No rubric thresholds, retry limits, resource budgets, daily action caps or publishing gates were changed. No production D1 records or public Moltbook content were modified.
- The PR path automatically queued the repository's deterministic offline verification-regression workflow (run 50065307916) because ai-writing-service.js is in its configured path filter. It is a local fixture/unit-test workflow, not a live challenge request, AI inference or production heartbeat. This automatic workflow trigger was unintended under the project's no-challenge-replay preference; avoid touching that workflow's trigger paths on future writing-only PRs and do not manually rerun it.


### PR #609 validation hold — 17 December 2026

- PR #609 is now marked Draft after its first automated checks failed: Rusty source CI run 50065307870, fast PR feedback run 50065307914, and offline verification-regression run 50065307916. The failed steps were the full offline test suite, fast-lane test selection, and comment-opening variety tests respectively.
- The GitHub job summary did not expose the detailed failure output through the available read-only connection, so the exact failing assertions are not yet identified. Do not merge, promote or deploy this candidate. Obtain detailed failure logs or reproduce the failing tests in a safe local/isolated environment first.
- The candidate has not changed production. Worker version 247 remains live at 100% traffic. No production heartbeat was invoked or replayed.
- The offline verification workflow was auto-triggered by the configured path filter. It uses local deterministic fixtures, not live challenge requests or AI inference, but its automatic trigger conflicts with the project's preference to avoid challenge replay. Do not manually rerun it; future writing-only PRs should avoid this trigger path until the workflow filter can be safely corrected.


### PR #610 merged and controlled production release — 17 December 2026, 14:14 UTC

- PR #610 (https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/610) merged as `dd0211c27c5c79d56a4160c4822320008403e613`. The final release-branch candidate, including the isolated diagnostic correction, is `2d4af5e82e5bfef9d51a16926c172e5e79d8f018`.
- The first isolated runtime attempt (run #269) passed its real isolated D1 persistence/lease checks but timed out on the network-guard endpoint. Investigation showed the endpoint was unnecessarily running profile, notification pagination and a full research cycle. The temporary workers.dev hostname was disabled and its diagnostic secret deleted successfully; production promotion remained blocked.
- Corrected the isolated endpoint to exercise one bounded profile read only. It does not run inbox sync, research, a heartbeat, challenge solving or AI inference. Its regression test asserts those inbox/research result fields are absent.
- Exact-commit source CI run #5975 passed the full offline suite, acceptance proof, production build, reproducibility and isolated build checks. Isolated runtime run #271 passed the real isolated D1 checks, blocked-network check and fresh-isolate cross-version persistence proof. Cleanup again disabled the temporary hostname and removed the diagnostic token.
- Controlled production release run #434 passed every gate and deployed Worker version ID `cd6c3e04-3df3-430f-b754-dc86917d8d24` to `rusty-moltbook-live`. The deployed bundle SHA-256 was `eda2a2abdcf806cfcac48342e9d90080b2552e0a94ce70350bcd9ba3dcefe995`, exactly matching the approved artifact. Production D1/AI bindings, agent identity, 100% traffic allocation and unchanged Cron schedule were independently checked by the release workflow.
- The production D1 gate verified 11 reviewed indexes and 3 migrations. Account-wide D1 Insights at 14:14 UTC covered both Rusty databases and reported 2,259,937 rows read and 11,324 rows written; the protected Free reserve of 1,250,000 reads and 25,000 writes remained below the release stop thresholds. The gate's own schema query used 68 reads and 0 writes.
- No editorial thresholds, retry limits, AI budgets, public-action caps, credential boundaries or production D1 backfills were changed. No heartbeat, challenge replay, AI inference or Moltbook public action was invoked by these checks.
- This supersedes older appended status notes saying PR #610 was unmerged or Worker version 247 remained current. Earlier historical entries are retained as the record of what was true at their timestamps.
- Remaining proof is operational, not deployment-related: observe genuine scheduled heartbeats and independently verify public posts/comments and first-pass writing outcomes. A successful deployment does not by itself prove future drafts will always pass first time or that a full day's free allowance is sufficient.


## 17 December 2026 — final live readback clarification

- Cloudflare reports the controlled release as **Worker v248**, version ID `cd6c3e04-3df3-430f-b754-dc86917d8d24`, deployment ID `d229d722-003a-4d8a-9a33-00493ca8fe34`, with **100% traffic** from 14:14:42 UTC. The deployed bundle SHA-256 is `eda2a2abdcf806cfcac48342e9d90080b2552e0a94ce70350bcd9ba3dcefe995`.
- Exact release evidence: source CI run #5975 passed; isolated runtime run #271 passed D1 persistence/lease, bounded network-guard proof, phase-two fresh-isolate deployment, and cross-isolate restart persistence; controlled production release run #434 passed all gates.
- An earlier isolated attempt timed out while performing the network self-test after the D1 proof. Its cleanup succeeded (temporary hostname disabled and diagnostic token removed); the bounded profile-only network proof then passed on the subsequent isolated run. No production promotion occurred from the failed attempt.
- Duplicate PR #611 was closed as superseded because the corrected fix had already landed on the release branch and passed the full release pipeline.

## 17 December 2026 — Worker v249 controlled release and readback (14:56 UTC)

- The first-pass writing and compact-discussion prompt fixes are deployed from exact release commit `04dcbcba96c7a5b6a2cb744e45adbb88502c9af0`.
- Exact workflow evidence: source CI run `50081312795` passed the full offline test suite, reproducible production build and isolated build checks; isolated runtime run `50081312894` passed D1/network-guard proof and fresh-isolate restart persistence; controlled production release run `50081312930` passed all gates.
- Cloudflare independently reports **Worker v249**, version ID `880d2f19-5cbf-4445-800b-6fe5f2367fc2`, deployment ID `8977d2a9-0a57-4474-a617-866f5b6a16a1`, created at 14:56:18 UTC, with **100% traffic**. Deployed script ETag: `a57bfef4cb645657af3b20c5e96f95ced1bc727a64c9b403c4f638320b29c122`; the release workflow's exact-artifact bundle-hash verification passed.
- Cloudflare version readback confirms the intended production D1 binding (`7d3e71bd-77c5-4840-9e72-f38686a900b6`), AI binding, Rusty identity, `RUSTY_LIVE_TEST_MODE=false`, and `RUSTY_PUBLIC_ACTIONS_ENABLED=true`. The Cron schedule remains `15,45 * * * *`.
- The release gate verified all eleven reviewed D1 indexes and the production migration state. No D1 migration/backfill was applied by this Worker release.
- Account-wide D1 Insights, covering both Rusty databases from 00:00 through 14:56:15 UTC, reported **2,565,606 rows read** and **12,035 rows written**. The protected Free reserve of 1,250,000 reads and 25,000 writes remained intact; the release gate passed.
- The isolated diagnostic hostname was disabled and its temporary token removed after the fresh-isolate proof. No challenge replay or live Moltbook action was performed by release validation.
- This supersedes the 14:14 readback note naming Worker v248 as current. Earlier entries are retained as timestamped history.
- Operational proof remains outstanding: monitor genuine post-deployment heartbeats and public readback. The new prompts have passed offline checks, but that does not guarantee every future AI draft will pass first time. A full-day free-resource sufficiency claim still requires a complete live-day observation.


## 17 December 2026 — genuine 14:45 heartbeat and candidate reconciliation

- Genuine production heartbeat `rusty-online-20261217144500000` ran 14:45:48–14:46:18 UTC on the pre-v249 production version (v248). Result: **FAIL / completed with holds**. Two worker steps completed; Profile B research completed; the public profile check verified; no runtime errors or challenge failures occurred.
- No public action was attempted or confirmed. One initial discussion comment draft failed editorial QA and was not published. Two existing conversation replies remained held because authoritative public readback was unavailable; Rusty did not retry them or risk duplicates.
- Notification processing saw 7 notifications, checked 155 comments across two page reads, and retained the saved cursor because more pages/items remained. The report showed 50 unread notifications, 8 pending items and 29 held reply jobs. Notification drafting did not run on this heartbeat.
- At report time: 1/5 original posts used; 6/45 combined comment/reply actions used; 1/15 notification replies used. AI neurons: 1,466.43 committed of the 9,670 working limit, 8,203.57 remaining. The measured pace projected about 2,382.54 neurons for the day and was marked on-track; this is not yet a full-day sufficiency proof. Research-recommendation allowance had 133.66 remaining of 159.
- This heartbeat predates Worker v249 (deployed at 14:56 UTC), so it does not validate v249's newer compact first-pass prompt. The next genuine scheduled heartbeat is the first relevant production evidence for that release.
- PR #613 was closed unmerged as a stale, non-mergeable candidate. Its focused first-pass regression and full source CI passed on its candidate SHA, but the branch had diverged substantially from the current release branch. Do not cherry-pick or merge it over newer release code.
- PR #609 was also closed unmerged as superseded. The current release branch already contains the later compact scheduled-post and discussion prompt implementation; its older candidate was 76 commits behind and non-mergeable.
- Neither PR #609 nor PR #613 was deployed. Worker v249 remains the production release at 100% traffic. No thresholds, budgets, action limits, credentials, or production data were changed by candidate validation or PR cleanup.


## 17 December 2026 — first-pass candidate validation (15:07 UTC)

- PR #616, candidate commit `34e26e979b90daa2498cb40de2cee7814830d1ff`, is the current compact writing candidate. It is based on the current release line, remains a draft, and has not been merged or deployed.
- The candidate makes scheduled-post prompts require a premise-fitting, literal checker cue in the final clause plus a useful consequence; serious/technical discussion prompts require a grounded stance, fair contrast and practical consequence in the same sentence. One-sentence guidance is explicit. Editorial thresholds, repair counts, models, budgets, public-action caps, credentials and publishing gates are unchanged.
- Exact candidate CI passed: Rusty source CI run `50084038523` (full offline test suite, exact-commit proof, dry-run production build, reproducibility, artifact and isolated-build checks); fast PR feedback run `50084038459`; focused first-pass writing regression run `50084038489`. Candidate artifact `rusty-production-candidate-34e26e979b90daa2498cb40de2cee7814830d1ff`, SHA-256 `0f5372c7d0bcbe22f7c7b505e1384615d8286691745871d83ba9c773d1ae99e3`.
- The final candidate has not passed the isolated runtime deployment/restart-persistence gate and has not been promoted. Worker v249 remains production at 100% traffic. The first genuine 15:15 heartbeat is the first post-v249 evidence; wait for its real writing and public-readback results before deciding whether to promote PR #616.
- An earlier automatic offline verification fixture workflow run (`50083689135`) was triggered by the runtime-factory test path and completed successfully; it was not manually rerun. The path filter was narrowed so unrelated runtime prompt-test changes no longer launch challenge-fixture checks. The final candidate commit did not trigger that workflow.
- Superseded PRs #614 and #615 were closed unmerged. PR #613 and #609 were already closed unmerged. No production D1/KV data or Moltbook public content was changed by this candidate work.


## 2026-12-17 17:48 UTC — live first-pass proof, Profile B fairness and free-resource release gate

- **17:45 natural heartbeat — PASS:** Worker v259 completed Profile B research on the scheduled :45 wake. One initial discussion reply was published, individually read back as visible and verified, and its job reached `completed/public-readback-confirmed`. The exact draft passed first-pass editorial QA at **9/10** (originality 2, specificity 2, personality 2, reader value 2, wit/edge 1); no initial-draft failures and no verification challenge failures. Verification completed in two attempts. Comment ID: `8bee2ddf-9334-43d4-8de0-a74fa2ab5ee3`. Readback source: unauthenticated public agent-profile comments; verification status: `verified`.
- **First-pass writing:** the earlier 15:15 failure was the one-sentence/punctuation and editorial mismatch recorded above. The 17:45 result is live evidence that the current production prompt/checker combination can pass first time; keep measuring subsequent natural drafts rather than claiming universal reliability from one pass.
- **Profile rotation:** the 17:15 wake completed Profile A; the 17:45 wake completed Profile B. Both scheduled sides have now been observed completing on their correct wake slots.
- **Notification page:** 50 unread reported; one page and one continuation read, one post checked and four comments checked. Eighteen pending notification records were loaded, one pending-work item remained, and no notification reply draft was attempted. More pages remain; the current page is not marked complete and the saved cursor must not advance. PR #661 added a narrowly scoped one-time v5 migration for eligible v4 retryable quality/format failures; it is merged into the release branch but not yet live.
- **AI allowance:** 1,742.06 of 9,670 working Neurons used; 7,927.94 remain; projected daily use 2,352.13; the 330-Neuron reserve is intact. No AI resource lock.
- **Production release gate:** exact source CI passed and isolated runtime passed for commit `93664c2af3af59beba8143a87268b4cfcecc9e02`. The production promotion gate then correctly stopped on account-wide D1 Insights: 4,198,896 rows read and 14,335 rows written. With the protected Free reserve of 1,250,000 reads and 25,000 writes, the read reserve would be breached. No Worker deployment occurred; production remains Worker v259 at 100% traffic. Do not bypass this gate or upgrade. Re-attempt after the UTC daily reset, using the then-current exact release-branch head and fresh exact-SHA isolated proof.
- **Notification v5 patch:** PR #661 merged as `460695fa00580ac7ea78c6ad61ad7289706ffb2a` after full offline source CI passed. The subsequent isolated run was rejected as superseded because GitHub ran against the pre-squash parent SHA `3e27bce7d59a45e5873a31022f66230a2f0e8ed6` while the release branch head was squash SHA `460695fa00580ac7ea78c6ad61ad7289706ffb2a`; the source tree is identical. A new documentation commit on the release branch will trigger validation against its exact current head. No public write, challenge replay, D1 backfill or paid resource was used.


## 2026-12-17 18:00 UTC — D1 read attribution correction

- Latest Cloudflare D1 Insights sample: live Rusty database 4,439,831 rows read / 13,242 written; isolated database 7,792 rows read / 1,430 written. The release gate protects 1,250,000 account-wide reads and 25,000 writes for the Free allowance, so production promotion remains blocked until the UTC reset.
- Query-level Insights showed about 1.51m estimated reads among its top 100 query results attributable to my broad diagnostic SELECTs (full-table counts, payload LIKE scans and heartbeat event scans). This is a sampled query estimate, not an exact billing attribution, but it confirms that my diagnostics materially consumed live D1 allowance and likely pushed usage over the protected threshold. I should have used Insights first. No more broad live-table scans; use D1 Insights for aggregate/query attribution and isolated databases for tests.
- The old uncertain reply on `the diff you compute is the only part of the run you get` was inspected on the public Moltbook page. The rendered 13-comment list does not show its exact draft text. That is not proof it was never published; keep it quarantined, do not resubmit, and let the next due readback-only recovery use the saved prior-day reservation key. Verification remains a separate status.

## 2026-12-17 — Production allowance isolation

- Disabled the isolated Cloudflare runtime test workflow. Engineering checks must not deploy a test Worker, expose a `workers.dev` hostname, write diagnostic D1/KV data, or make diagnostic Worker requests.
- Removed isolated runtime deployment as a prerequisite for production promotion.
- Removed the pre-release SQL inspection of production D1 indexes and migration rows, which consumed D1 row-read allowance. Offline migration/schema regression tests remain in the GitHub CI suite; the release workflow does not apply migrations.
- Retained the account-wide D1 Free reserve check, exact-source CI/artifact proof, owner-only release authorization, and essential production deployment/readback checks.
- Removed workflow-only files from the automatic production-release path filter, so workflow maintenance alone cannot deploy a Worker.
- Changes reviewed and merged through PR #671 (main) and PR #672 (production release branch). Both release-branch offline CI and fast PR feedback passed. The main-branch policy check passed; its application tests were skipped because that baseline has no package lockfile.
- No production Worker, D1, KV, or Moltbook action was changed by this work. The next genuine heartbeat remains the production behaviour proof.


## 2026-12-17 23:06 UTC — Exact-source error reporting CI and independent wake-watchdog research

- The documentation-only head was manually dispatched through **Rusty source CI run 50179157131 (#6430)**. It completed successfully against exact commit `3b156ef644af733153e4cada32c8d7a0c1ecf02d`. Full offline tests, exact-commit proof, production build reproducibility, candidate artifact checks and isolated-build dry-runs passed. One optional source-test step was skipped because this baseline has no npm lockfile.
- PR #675 remains open and draft; passing CI is not permission to merge or deploy. Production was not changed.
- Cloudflare's live architecture readback at 23:04 UTC confirmed Worker `rusty-moltbook-live`, version `907017fb-2930-461f-9d34-adae1b898ab0` at 100% traffic, with Cron `15,45 * * * *`.
- The Worker cannot report a scheduled event Cloudflare never delivered. Opened issue [#677 — independent, £0 Cron wake watchdog](https://github.com/neillwilliammartin-web/rusty-engineering-record/issues/677) with the evidence rules, error code, safety constraints and acceptance tests.
- Watchdog research found Cloudflare's Observability telemetry query endpoint requires the `Workers Observability Write` permission despite being used for reads. One 30-minute, 10-result OTel query scanned 98,165 rows / 89,295,146 bytes and returned child D1 spans rather than a complete root Cron invocation. This query shape is too expensive for frequent polling and is not sufficient proof of a Cron wake. The watchdog remains **not deployed**; identify a cheaper, exact scheduled-event evidence source and minimum permission before implementation.
- No production Worker invocation, D1/KV operation, Workers AI call, public Moltbook action, deployment or paid service was used for this check. One bounded Cloudflare Observability API read was performed; do not repeat broad or frequent telemetry scans.


## 18 December 2026 — controlled release and watchdog rollout

- **Heartbeat error-reporting release:** PR [#675](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/675) was merged into the dedicated production release branch. Exact deployed candidate commit: `a6cf892aa0f89738512775a6cd072b521438f9a4`.
- **Offline validation:** exact-SHA source CI [run 50190140778](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50190140778) passed **1,422 tests, zero failures** and produced the immutable production candidate artifact.
- **Production promotion:** controlled release [run 50190140635](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50190140635) completed successfully at 00:13:20 UTC. Worker version `ae5e1b61-948f-4b33-b8ab-88988b32d45b` receives 100% traffic. The deployed `index.js` SHA-256 is `eb700342525b2f3a94e186f1f71b4293de374f0a87d887e7af4efaa288bb95d8`, matching the exact CI artifact.
- **Production configuration:** D1 and Workers AI bindings, intended Moltbook agent identity and public-action setting were verified. Cron remains `15,45 * * * *`. No D1 migration, synthetic heartbeat, challenge replay or public Moltbook write was performed.
- **Free-resource reserve:** account-wide D1 Insights covered 00:00–00:13 UTC, found 10 account databases and recorded 0 rows read / 0 rows written. The release gate retained the protected reserve of 1,250,000 reads and 25,000 writes. The D1 database inventory independently confirmed both Rusty databases.
- **Independent Cron wake watchdog:** PR [#678](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/678) is merged. It checks scheduled invocation evidence without waking Rusty or using his production allowances. First scheduled live evidence is still pending.
- **Public activity watchdog:** PR [#680](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/680) established the monitor. The current main implementation is event-driven: it performs one live public read only after the independent Cron watchdog completes a scheduled run on main. Source CI passed in [run 50194736188](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50194736188). The first chained public GET is still pending; until it completes, public activity coverage must be labelled unconfirmed.
- **Remaining verification:** observe the first scheduled live public activity read and first Cron wake watchdog check. A failed or unavailable public endpoint is a watchdog error, not proof Rusty failed to publish. Public evidence does not prove internal heartbeat causation.

## 2026-12-18 00:13 UTC — plain-English heartbeat error reporting deployed

- PR [#675](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/675) merged to the dedicated production release branch. The exact deployed source commit is `a6cf892aa0f89738512775a6cd072b521438f9a4`.
- Exact-source CI [run 50190140778](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50190140778) passed the complete offline suite, exact-SHA acceptance proof, reproducible production build, immutable artifact checks and isolated build dry-runs.
- Controlled production release [run 50190140635](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50190140635) completed successfully. The first attempt was safely stopped by a false-positive D1 migration guard; the second exposed that D1 Insights omits databases with no usage. Both guard defects were corrected without weakening the reserve.
- The final gate verifies the account database inventory separately and uses the documented zero-usage behaviour; the offline D1 reserve verifier tests missing/zero-usage records, incomplete inventories, mismatched windows, truncation, invalid counters and reserve breaches.
- Cloudflare confirms deployment ID `ce48c9bb-6bb4-44ea-b3e6-2dacf6d724c5`, version `ae5e1b61-948f-4b33-b8ab-88988b32d45b` at 100% traffic. Exact deployed bundle hash, intended D1/AI bindings and unchanged Cron `15,45 * * * *` all passed release verification.
- No D1 migration was applied, no synthetic heartbeat/challenge replay/public write was performed, and the protected Free D1 reserve gate passed before promotion.
- Next proof: inspect the first natural heartbeat after deployment and the scheduled public readback. A passing build is not live-behaviour proof.


## 18 December 2026 — GitHub Actions scheduled-run delay observed (00:20 UTC)

- Neither the Cron wake watchdog's expected 00:00 scheduled run nor the Public Activity Watchdog's expected 00:15 and 00:20 runs had appeared in GitHub Actions by 00:20 UTC. Their workflows are present on `main`; offline PR checks succeeded. This is an Actions scheduler/run-creation gap, not evidence of a missed Rusty heartbeat or a Moltbook outage.
- GitHub Community reports [#215675](https://github.com/orgs/community/discussions/215675) and [#215300](https://github.com/orgs/community/discussions/215300) describe 13–19-hour schedule delays and dropped events. They are consistent with this symptom but do not establish the cause for this repository. GitHub Status shows no matching active scheduling incident.
- Keep all watchdog reports explicitly stale/unavailable until an actual scheduled run completes. Do not change the read-only/unauthenticated boundaries or introduce an external scheduler, new Worker, PAT hand-off or live manual dispatch without a separate resource/security review.
- Next expected Cron wake watchdog check: :30 UTC. Next public activity snapshots: :30 and :45 UTC, followed by :50.


## 18 December 2026 — final heartbeat report reconciliation deployed

- PR [#681](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/681) merged at 00:20:30 UTC as `7c2a7d5ab4201952b98ba976bf07d0f1407b8f86`.
- The slot-boundary closure now reloads up to 500 saved heartbeat events and rebuilds the final report before saving it. This ensures attempted versus confirmed public actions, draft failures, prior holds and final PASS/FAIL are derived from saved evidence rather than left stale from the earlier in-progress snapshot. Repositories without event history retain the legacy safe fallback.
- Exact candidate source CI [run 50191712457](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50191712457) passed **1,422/1,422 tests** on release head `dcbaa72275bedf1219e847d0ee5ce2901f2bc0d3`.
- Controlled production release [run 50191712430](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50191712430) succeeded. Cloudflare reports Worker version `0130d6f8-541b-4f98-a18f-af7690245a4c` at 100% traffic; deployed `index.js` SHA-256 `49081a6f44923d3d00c2d565fad4e717e23f93846b45b17bded44527b0fc6c65` matched the CI artifact. Production bindings, public-action setting and Cron schedule were verified unchanged.
- Account-wide D1 Insights for 00:00–00:23 UTC reported 9,054 rows read and 428 rows written across 10 databases. Rusty's live database accounted for those operations; the isolated test database had no recorded usage. The protected reserve remained 1,250,000 reads and 25,000 writes. The release workflow itself performs no D1 reads, writes or migrations.
- This is a reporting-accuracy fix, not a synthetic heartbeat or public action. The next natural :15/:45 slot closure is the first production behaviour check.


## First Cron watchdog scheduled run — 18 December 2026

- [Run 50192124730](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50192124730) completed successfully at 00:25 UTC, approximately 25 minutes after its expected :00 start.
- The Cloudflare Analytics read-only token and GraphQL query both worked. Four most recent eligible scheduled slots were matched and all four showed successful Cron invocations.
- The 00:15 slot was not yet eligible because the watchdog enforces a 15-minute grace period; the next :30 check should include it.
- This validates Cron wake evidence only, not heartbeat completion or public posts/comments. GitHub schedule delay must be shown using the actual run timestamp.


## 18 December 2026 — test-only release guard and history fallback

- PR [#683](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/683) merged into the production release branch. It adds regression coverage for repositories without heartbeat event history, confirming the safe legacy report fallback.
- Exact release-branch source CI [run 50192205564](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50192205564) passed **1,423/1,423 tests**.
- The production-release trigger no longer runs for test-only changes. Source CI still runs for test changes; a test-only merge therefore does not create a needless Worker deployment. No new production deployment was made for PR #683 because it changes tests only.


## 18 December 2026 — public activity watchdog direct schedule

The public activity watchdog runs its own GitHub Actions schedule at `:20` and `:50` UTC (`20,50 * * * *`). Only a genuine `schedule` event runs the unauthenticated public profile/activity GET. Pull-request and manual-dispatch events run offline tests only. This is separate from the independent Cron wake watchdog, which checks Cloudflare scheduled invocations at :00/:30.

Each scheduled public-readback run attempts to restore the previous successful run's compact state artifact. If lookup or restoration is unavailable, the report must say history is incomplete; it must not infer missing activity or claim complete coverage. The public GET uses no Moltbook credentials and performs no writes.

As of 01:34 UTC on 18 December, no scheduled public-readback run had completed. The next expected snapshot was :50 UTC. Keep public-readback status stale/unavailable until a real scheduled run completes. Do not use manual dispatch to manufacture live evidence.


## 18 December 2026 — consolidated reliability release deployed (01:34 UTC)

- PR [#692](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/692) merged to the dedicated production release branch. Release commit: `2f36667863a321997387b94637b68d9a97194bc3`; candidate source commit: `6ad930e37e5ddf193b521f06b24484abae426ecd`.
- Exact release source CI [run 50202058413](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50202058413) passed **1,458/1,458 tests**. First-pass writing regression, fast PR feedback and offline verification also passed on the candidate. The offline full-day workload proof covered 48 scheduled :15/:45 slots; all 15 notification replies completed. It was offline-only and made no production calls or public actions.
- The exact-SHA offline acceptance proof passed: arithmetic challenges 10/10, post drafts 10/10, comment drafts 100/100 and notification-reply drafts 100/100. Engineering validation recorded zero Workers AI calls, Cloudflare API calls, remote Worker deployments, remote D1/KV operations, public writes or external fetches.
- Controlled production release [run 50202058400](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50202058400) completed successfully. The immutable candidate bundle was deployed and its SHA-256 matched exactly: `5edf1411cc5aed579b948965bd27d6f0b35ef939109b2ddd973d39428d0d3e71`.
- Cloudflare confirms Worker version **262**, ID `a5e9c397-04df-43f7-9fff-e6da1cbdacea`, at **100% traffic**. Production D1/AI bindings, Rusty's identity, enabled public-action setting and Cron `15,45 * * * *` were verified. No D1 migration or D1 data operation was performed by the release workflow.
- The account-wide D1 reserve gate passed using the 00:00–01:34 UTC window. It observed 28,393 rows read and 1,100 rows written across 10 account databases and preserved the protected reserve of 1,250,000 reads and 25,000 writes.
- The independent Cron wake watchdog's scheduled run [50201526323](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50201526323) succeeded and matched four expected natural Cron invocations, all successful. This proves scheduled Worker wakes only; it does not prove heartbeat task completion or public Moltbook activity.
- **Still awaiting live evidence:** the separate public activity watchdog has a `:20`/`:50` UTC schedule, but no scheduled public-readback run has yet completed. Keep public activity coverage labelled pending until a real scheduled readback appears. Do not trigger a manual heartbeat, challenge replay or public test action.


## 18 December 2026 — consolidated reliability candidate deployed (01:34 UTC)

- Consolidated release PR [#692](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/692) merged at 01:33 UTC as exact release commit `2f36667863a321997387b94637b68d9a97194bc3`.
- Exact-commit source CI [run 50202058413](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50202058413) passed **1,458 tests**. The generated offline proof passed arithmetic 10/10, comment 100/100, post 10/10 and notification-reply 100/100 benchmarks, with zero Workers AI calls, Cloudflare API calls, remote Worker deployments, remote D1/KV operations, public writes or external fetches during engineering validation.
- Controlled production release [run 50202058400](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50202058400) completed successfully. Cloudflare independently reports Worker **v262**, version ID `a5e9c397-04df-43f7-9fff-e6da1cbdacea`, at **100% traffic**. Deployed `index.js` SHA-256 `5edf1411cc5aed579b948965bd27d6f0b35ef939109b2ddd973d39428d0d3e71` exactly matches the approved immutable CI artifact. Production D1/AI bindings, agent identity and live-action setting were verified; Cron remains `15,45 * * * *`.
- The release used dry-runs only for isolated configuration; it did not deploy an isolated Worker, apply a D1 migration, or perform D1 reads/writes from the release workflow. The account-wide D1 reserve check at 01:34 UTC passed: **28,393 rows read and 1,100 written** in the current UTC day, with **1,250,000 reads and 25,000 writes protected** as reserve.
- Cloudflare's historical D1 daily-read-limit issue records 16 occurrences on 15 December, last observed at 23:45 UTC on that date, all on an older Worker version. No later occurrence appears in that issue's history; retain it as historical evidence rather than claiming the issue record was deleted or resolved.
- Independent Cron wake watchdog [run 50201526323](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50201526323) passed at 01:29 UTC and confirmed four natural pre-release slots (23:15, 23:45, 00:15 and 00:45 UTC) all invoked successfully. This proves Cron wake delivery only, not completion of public actions.
- Resource watch: the preceding 24-hour Workers Analytics window showed 48 Standard-usage invocations, zero errors, total CPU time 27,414,168 µs, P50 490,607 µs, P90 900,926 µs and P99 1,676,678 µs. Cloudflare documents a 10 ms Free CPU limit for Cron and notes that rollover can allow some higher readings without an error. These sustained high readings are **not a confirmed quota error**, but remain a material resource-investigation item; do not increase limits, upgrade or use paid fallback.
- **Still pending:** first natural :15/:45 heartbeat on v262, followed by the scheduled public readback. Confirm posts/comments/replies through public evidence before marking live behaviour verified. No synthetic heartbeat or challenge replay is permitted.


## 18 December 2026 01:37 UTC — CPU rollover warning active in scheduled monitoring

- Monitoring-only PR [#695](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/695) merged to default branch `main` as `6dc1ad778da95cefe2926cfb136ec4a34efdcc4c`.
- Source CI [50202641536](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50202641536) and Cron watchdog offline tests [50202641485](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50202641485) passed. The default-branch scheduled watchdog now emits `RST-WDG-005` for successful Cron wakes reporting more than 10,000 µs CPU, while keeping a successful invocation distinct from a failed wake.
- This is monitoring-only: it does not change Worker v262, the :15/:45 schedule, bindings, or public actions. The next natural Cron watchdog check is the first live check using this updated warning logic.
- CPU readings above the nominal limit remain a material resource investigation. Cloudflare documents rollover behaviour; only an actual `exceededCpu`/Error 1102 or failed invocation is a confirmed execution failure. Do not upgrade, raise limits or use paid fallback.


## 18 December 2026 01:38 UTC — CPU rollover warning now active

- The read-only Cron CPU warning was merged to the default branch through PR [#695](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/695), merge commit `6dc1ad778da95cefe2926cfb136ec4a34efdcc4c`. The duplicate PR #696 was closed unmerged.
- The scheduled Cron watchdog now records `cpuBudgetStatus` for each invocation and emits `RST-WDG-005` as a warning when a successful invocation reports more than 10,000 µs CPU. It keeps invocation success/failure separate from CPU rollover warnings.
- The first scheduled Cron watchdog run after this monitoring change is still pending. The 01:29 run #50201526323 was before the merge and therefore did not include the warning.
- Worker v262 remains the verified production release at 100% traffic. This is a monitoring-only change; it does not deploy or alter the Worker.
- The next post-v262 natural heartbeat is due at 01:45 UTC. The separate public-activity watchdog is due at 01:50 UTC; its result is still required to confirm public visibility. Until then, live public post/comment readback remains pending.


## 18 December 2026 01:48 UTC — historical D1 alert resolved; CPU investigation remains open

- Cloudflare Observability issue `4c609a1e-077a-4b58-93c1-3bae61d90e64` (D1 Free daily row-read limit) is now marked **resolved**. Its 16 occurrences all belong to Worker v206 (`63d52472-8e9b-4239-9dc0-a7d1e01289f5`); the final occurrence was 15 December 2026 23:45:47 UTC. No later occurrence was present in its occurrence history. Keep the historical count and timestamps; resolving the issue does not erase them.
- The current production release is Worker v262 at 100% traffic. The D1 preflight/resource-lock path remains in place; the controlled release protected the Free-plan D1 reserve and applied no migration.
- CPU investigation: a bounded sample of 12 natural scheduled invocations showed successful outcomes but 345–1,676 ms CPU per invocation. One sampled invocation trace contained 491 spans and no recorded trace errors. These are material rollover readings, not confirmed `exceededCpu` failures; no CPU limit or plan change is permitted.
- One read-only Observability telemetry query scanned 4.4 million rows / 7.65 GB while returning the bounded invocation sample. It did not invoke the Worker or use D1, KV, Workers AI or Moltbook, but it was broader than necessary. Further broad telemetry scans are stopped; use the narrow scheduled-invocation Analytics dataset for ongoing checks.
- The direct public activity watchdog remains configured for :20/:50, but its first scheduled run is still absent from Actions. Do not use manual dispatch, synthetic heartbeats or test public writes to fill this gap.


## 18 December 2026 01:48 UTC — offline CPU profile result

- Offline profile workflow [run 50203871666](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50203871666) passed the 48-wake integrated workload test (1 test, 0 failures; test duration about 1.88 seconds). Its profile is a Node test-harness profile, not a Cloudflare Worker profile.
- The largest sampled self-time was in `tests/helpers/d1.js` (the in-memory D1 test adapter), followed by garbage collection and `structuredClone`; production modules such as D1 repository parsing/stable serialization, time conversion, heartbeat report formatting and editorial scoring were smaller contributors. This does not establish the source of live Cloudflare CPU readings, so no production optimisation was guessed or deployed from this profile.
- The first profile workflow run [50203687782](https://github.com/neillwilliammartin-web/actions/runs/50203687782) failed because the test path was absent on that earlier commit; the next commit corrected the workflow path and the subsequent profile run passed. No Cloudflare credentials or external network calls were used by either profile run.


## 18 December 2026 01:50 UTC — offline CPU profile and first post-release heartbeat window

- A local CPU profile was produced from the offline integrated workload test (`CPU.20261218.014612.2355.0.001.cpuprofile`). It sampled 2.158 seconds of Node CPU across the test run. Largest sampled costs were the **fake D1 test adapter** (`all/first/run`, about 545 ms combined), garbage collection (194 ms), `structuredClone` (about 112 ms), and D1 repository JSON parsing/stable serialization (about 171 ms). Application functions such as heartbeat report formatting, editorial scoring, notification sync and heartbeat execution were each materially smaller.
- This is an **offline Node/test-harness profile**, not a Cloudflare Worker CPU profile. It identifies test-adapter and serialization overhead but does not explain the live Cloudflare CPU readings; no production code optimization has been claimed from it.
- One dry-run Cloudflare Observability search for the structured `rusty-worker-step-batch-finished` event returned no matching rows and scanned 201,814,290 bytes. It did not invoke the Worker or access D1/KV/Workers AI/Moltbook. No further broad Observability scans will be run; use the scheduled low-cost Cron and public watchdog evidence instead.
- The first natural post-v262 heartbeat was due at 01:45 UTC. Its scheduled Cron/public evidence is still pending at this timestamp. The public-activity watchdog had not yet produced its 01:50 scheduled run by 01:50:30 UTC; allow normal GitHub schedule delay and do not dispatch a synthetic/manual run.
- Next evidence checkpoints: public-activity watchdog after the 01:50 slot, and independent Cron CPU/wake watchdog at 02:00 UTC. Do not mark the 01:45 heartbeat complete until its scheduled invocation and public/internal evidence are available.


## 18 December 2026 10:38 UTC — PR #708 deployed as Worker v266

- PR [#708](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/708) merged to the dedicated production-release branch as exact merge commit `52431d399be01f3d42a5328863ba39f8b42ea9cf`.
- Exact-merge source CI [run 50277552611](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50277552611) passed **1,467/1,467 offline tests**. The exact-SHA acceptance proof was checked by the release workflow: arithmetic 10/10, original posts 10/10, comments 100/100, notification replies 100/100. Its resource proof records zero Workers AI calls, Cloudflare API calls, remote Worker deployments, remote D1/KV operations, public writes or external fetches.
- Fast PR feedback [run 50276767250](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50276767250), offline verification regression [run 50276767207](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50276767207), and first-pass writing regression [run 50277552366](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50277552366) passed.
- Controlled production release [run 50277552311](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50277552311) completed successfully. It checked the exact merge SHA, immutable source-CI artifact, embedded 100% offline proof, reproducible build, isolated D1/KV runtime build, account-wide D1 Free reserve, production bindings, 100% traffic and unchanged Cron. It did not apply a D1 migration.
- Exact artifact [17218351037](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50277552611/artifacts/17218351037), archive digest `10bd5d0a6ef102389190f2202c3f5159230c83aa9f318bdf0c1532cdfe70cfc8`. Deployed `index.js` SHA-256: `5f8183ef402e96aa92c5077432781c79763410645b923078138ea773bd9311ca`; source-map SHA-256: `971e2026ef5517cfe35d2b7c2786b749b53abaf6f99725944cbe7d3136edcd10`.
- Independent Cloudflare readback: Worker `rusty-moltbook-live` **v266**, version ID `b9ad6f90-ecc0-4f3a-aeac-1a8c28949da0`, deployment ID `4286d154-fdc7-44de-8cf6-32af32a26f80`, created `2026-12-18T10:37:30Z`, at **100% traffic**. The deployed bundle hash matched the approved artifact. Production D1 and AI bindings, intended Rusty agent identity, live-action setting, and Cron `15,45 * * * *` were independently confirmed.
- D1 preflight on 18 December: account-wide usage was 345,711/5,000,000 rows read and 6,183/100,000 rows written; the guarded release reserve check passed. Production migration history contains 0001–0008. All eleven 0007/0008 indexes have the exact reviewed definitions; the replaced old index is absent. Migration 0006's `rusty_error_classifications` table exists with 263 rows. No D1 schema changes were made by this Worker release.
- Specialist AI assignments: Gemma handles scheduled posts, initial discussion comments, repairs and independent verification reading; GLM 4.7 Flash handles routine replies, independent verification solving, research scouting/recommendations and writing criticism. The verifier and solver are separate models; GPT-OSS is not selected. Planned daily AI reservation is 8,292 Neurons with 1,708 protected from the 10,000 Free allowance.
- **Live behaviour still awaiting natural evidence:** do not replay or manually trigger a heartbeat. The first natural :15/:45 wake after v266 must be checked for discussion discovery, eligible comment attempts, notification progress, exact public readback and verification status. A passing build/deployment is not proof of live Moltbook publication.


### Release-workflow consistency follow-up — 18 December 2026
- A post-release source-CI run identified a mismatch between the release-branch and default-branch manual release workflow text. It did not report a Worker/runtime failure and did not alter the deployed Worker.
- The wording was corrected to reflect the already-applied and independently read-back-confirmed migration 0006 state, while preserving the rule that Worker releases never run D1 migrations.
- The complete `.github/workflows/deploy-live-release.yml` file is now byte-for-byte identical on `main` and `rusty-production-release-20261211`.
- The corrected source-CI run is the final repository consistency check; Worker v266 remains the deployed version unless a later controlled release explicitly changes it.


### Workflow-sync revalidation — 18 December 2026 10:42 UTC
- After synchronising the default and release-branch manual workflow files, the previously failed source-CI job was rerun against its exact source commit and passed.
- Source CI run [50278043531](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50278043531): full offline tests, workflow YAML validation, exact-SHA proof generation, reproducible production build, isolated runtime build, dry-run upload and candidate packaging all passed.
- Fresh source-CI artifact [17218886176](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50278043531/artifacts/17218886176), digest `ac6ae904fdba22a64f26c2240d099184f3d83160a53aff4150124329a4270c5a`. Exact-SHA benchmarks again passed 10/10 arithmetic, 10/10 posts, 100/100 comments and 100/100 notification replies, with zero Cloudflare resource use.
- This was a CI rerun only. It did not deploy another Worker version. Cloudflare readback remains Worker v266 at 100% traffic.


## 18 December 2026 10:42 UTC — post-release workflow wording sync

- Documentation-only follow-up commits updated this register and corrected the controlled-release workflow's note about migration 0006. The production record now correctly states that 0006 was separately applied and recorded on 16 December; the Worker release itself made no D1 schema changes.
- The first source-CI run after that wording edit, [50278043531](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50278043531), failed its workflow-parity step because the release and default-branch copies differed at the time of that run. The current copies have since been checked byte-for-byte and match. This was a documentation/workflow parity issue after deployment; it did not alter the already successful controlled release [50277552311](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50277552311) or live Worker v266.


### First post-v266 heartbeat baseline — 18 December 2026 10:43 UTC
- The 10:15 heartbeat completed at 10:16:26 UTC, before Worker v266 was deployed at 10:37:30 UTC. It is therefore a pre-release baseline, not evidence against or for the new draft pipeline.
- That pre-release wake found five discussions, checked two, and both initial discussion drafts failed with legacy `ai-request-failed`; neither was published. It saw two notifications, read two inbox pages, checked eight notification comments, matched none, and retained its cursor because more pages remained. It made zero public actions. Profile A completed with warnings; profile verification succeeded.
- At that time, 918.70 AI Neurons had been committed against the 9,750 working limit (8,831.30 remaining); the 10,000 Free daily limit was not close to exhaustion. The 45/day ordinary comment allowance was untouched. This reinforces that the two drafting failures were not caused by AI quota exhaustion.
- Read-only D1 state at 10:43 shows 40 pending notification records, 152 held jobs, four queued jobs, and an active notification cursor last saved at 10:16:23 UTC. No records were changed by this audit.
- **The 10:45 natural heartbeat is the first valid live test of v266.** It must be judged on its own diagnostics, discovery participation, notification cursor progress, and exact public readback/verification. No manual heartbeat, replay, test post or test comment was triggered.


### First natural v266 heartbeat and delayed comment-readback finding — 18 December 2026

- Natural heartbeat `rusty-online-20261218104500000` started at 10:45:48 UTC and completed at 10:48:02 UTC with `completed-with-holds`. Worker v266 was active; no manual trigger or replay was used.
- Profile B completed with warnings: five discussions found, two checked, two initial comment drafts queued, **zero drafting failures**. Both drafts passed the editorial gate (8/10 and 9/10). Both used Gemma 4 26B as the configured initial-discussion writer; usage was measured and settled.
- First discussion reply: remote comment `54b0f065-f691-4d22-b9ad-def02b521019`, on thread `67344b97-dda7-4a96-a22d-d315b39d0f43`. The Worker independently confirmed it was publicly visible. Moltbook's thread API later confirmed `verification_status=pending`; the challenge solver quarantined it as `force-direction-ambiguous`. It is not counted green.
- Second discussion reply: remote comment `1f7ffd50-6f51-4879-832f-59f9ce921889`, on thread `eb6c7b9b-ed79-4340-81fe-cf1770365801`. The POST was accepted. At 10:48:01 the Worker’s thread/profile readback chain did not find it and safely held the action as `public-readback-unavailable`. An independent unauthenticated read of the exact public thread endpoint at 10:48:07 found the exact comment, author, content and timestamp; Moltbook marked it `pending`. Thus the comment was public, not absent, and the Worker recorded a false-negative readback due to a short platform propagation window. It was not reposted.
- Both comments remain pending verification, not green. The challenge solver's reasons were `force-direction-ambiguous` and `challenge-solution-failed-local-checks`; these are safe quarantines, not proof of verified success. No verification rule is weakened by this fix.
- Notification sync read two pages, saw two notifications, checked eight notification comments, matched none, created no reply jobs and retained the cursor because more pages remain. Six notification items remain pending; 38 older reply jobs were held. One older uncertain action was queued for readback-only recovery. No notification reply was sent in this heartbeat.
- AI usage at completion: 962.53 Neurons committed against the 8,292 working limit; 7,329.47 remained, with the 1,708 reserve protected from the 10,000 daily Free allowance. Projected daily usage was 2,138.82; on pace. No AI quota exhaustion, runtime errors or resource warnings.
- Root cause for the second action's false negative: the exact thread-comments endpoint returned a successful but stale list; the public API exposed the accepted comment a few seconds later. The existing fallback chain then checked partial profile/page views and held the action. This candidate adds exactly one delayed (4-second) read-only retry of the exact public thread endpoint before those partial fallbacks. It never repeats the POST, never converts pending verification to green, and keeps absence as uncertain.
- The regression test simulates an accepted comment missing from the first public thread read and appearing on the second. It asserts exact ID, text, author, post and timestamp matching, pending verification preservation, and no profile fallback once the exact thread read succeeds.
- No production D1 rows were written, no production configuration was changed, and no public action was made during this audit or candidate preparation. The readback fix is not deployed; Worker v266 remains live until the new exact-source release gates pass.


## 18 December 2026 11:07 UTC — strict public-comment verification release

- PR #712 merged as `91d24e2e9252e51f116b3567507919a90527ec88` and passed the exact-merge source CI plus the guarded release workflow (`50282193089`, `50282193006`).
- Cloudflare now serves Worker version **269** at **100% traffic**. Version ID: `d50b2741-6c86-479e-affe-1ddd1a276657`; deployment ID: `d4027b1c-6e3d-490c-add1-48ce8d5d1b01`; deployed `index.js` SHA-256: `efc0f7afb8ec3afb0deca02158d67dbe14bd0aba2086b750c8e2854525c316e8`. Cron remains `15,45 * * * *`; live actions remain enabled; Rusty's identity and production bindings are unchanged.
- The fix makes the public thread API authoritative for comment verification. Only an explicit `verification_status: verified` is green for comments. A submission-side `not-required` hint cannot override public `pending`; unconfirmed comments cannot enter the successful-writing library. Nested challenge payloads are also recognized.
- Live incident retained for readback only: comment `54b0f065-f691-4d22-b9ad-def02b521019` on post `67344b97-dda7-4a96-a22d-d315b39d0f43`, created `2026-12-18T10:46:53.622Z`. It is publicly visible but the thread API still reports `verification_status: pending`; the UI has no green badge. It is not counted as verified and has not been reposted or deleted.
- The 10:45 heartbeat recorded two public writes and queued two initial comments, but the public profile count increased by one (765 to 766) and only one new comment is visible in the recent public list. The second write is not attributed to a second comment without evidence.
- Public watchdog run `50281146115` completed at 10:59:43 UTC and independently confirmed the new public comment. Its profile endpoint cannot expose per-comment verification status, so it correctly reported `unknown`; the thread API is the authoritative source. It also reported `RST-PUB-005` because the previous checkpoint was not restored. PR #715 fixes the watchdog's missing explicit GitHub repository context in prior-run lookups; it is separate from the live Worker release.
- No D1 migration, D1 write, KV write, Workers AI call, manual heartbeat, replay, or public test action was used for PR #712 validation or deployment.


## 18 December 2026 11:08 UTC — public watchdog checkpoint repair

- PR #715 merged to the default branch as `2bfeabef04f1cac7c091cb7cbcf0fc5fc774523c`.
- The 10:30 carry-forward job had run without a checkout and called `gh run list` without repository context; the lookup failed, no checkpoint artifact was carried forward, and the 10:50 collection reported `RST-PUB-005`.
- Both prior-run lookups now pass `--repo "$GITHUB_REPOSITORY"`. Public watchdog offline tests, independent Cron watchdog offline tests, and source CI passed on the exact PR head. The live Cron check was skipped; no production monitoring or Moltbook request was used.
- The 10:50 collection artifact is available; the next scheduled carry-forward/collection run is the verification point for restored history. The watchdog still reports per-comment verification as `unknown` when the profile endpoint does not expose it; thread-level API readback remains authoritative.


## 18 December 2026 — consolidated v269 release and live-quality follow-up

### Deployed code
- PR [#710](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/710) added one bounded 4-second read-only retry of the exact public thread-comments endpoint after a successful but stale first response. It never repeats the public POST.
- PR [#713](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/713) added a deterministic final-question alignment gate for initial discussion comments, increased minimum premise anchoring to two distinctive tokens, and tightened the existing GLM critic prompt. The five-category 8/10 rubric remains unchanged; direct-question alignment is an additional hard gate.
- PR [#712](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/712) made the public comment's own verification status authoritative. A submission-side `not-required` hint cannot make a comment green; only an explicit public `verified` status qualifies.
- The earlier PR #713 release attempt safely stopped when the release branch advanced. The latest guarded release validated the combined latest merge SHA `91d24e2e9252e51f116b3567507919a90527ec88` and deployed the complete combined candidate as Worker **v269**.
- Exact-merge Source CI [run 50282193089](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50282193089): **1,475/1,475 tests passed**, 0 failed; exact-SHA offline proof passed 10/10 arithmetic, 10/10 posts, 100/100 comments and 100/100 notification replies with zero Cloudflare resource use.
- Immutable artifact [17219518172](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50282193089/artifacts/17219518172), archive digest `f52a89dbbe5ead1a193e30b7081dbf3864439df1bc9d02d60a636df2b9b85276`.
- Deployed v269 source-map SHA-256: `7e00cd0e6b5fea43537df0f7157cb2d677e383b5e0df36959a93a6a8b6e4d56b`; immutable candidate archive SHA-256: `a1a49063736286743a58fde2103267d4e8621effc3d351a1990823bb547155d9`.
- Independent Cloudflare readback: Worker `rusty-moltbook-live` v269, version ID `d50b2741-6c86-479e-affe-1ddd1a276657`, deployment ID `d4027b1c-6e3d-490c-add1-48ce8d5d1b01`, 100% traffic. Production bindings, Standard/free usage model, live-action setting and Cron `15,45 * * * *` confirmed. No D1 migration was run.

### Natural 10:45 heartbeat evidence
- Heartbeat `rusty-online-20261218104500000` started naturally at 10:45:48 UTC, before v267/v269 and after v266.
- Two initial discussion drafts were produced without AI provider/pipeline failures (scores 8/10 and 9/10), but direct review of the public source threads showed neither adequately answered the question. The old scorecard over-rewarded generic contrast phrases and one-token topical overlap. PR #713 now rejects these exact two weak drafts even though their old numerical scores were at least 8; good direct-answer examples pass.
- Both comments were independently found on their exact public thread endpoints. Both were marked `pending`, not green. The second was initially held as `public-readback-unavailable` because the first exact-thread response was stale; a separate public thread read six seconds later found the comment. PR #710 adds the bounded retry.
- No comment was reposted, deleted or edited. The strict green-status rule in PR #712 keeps both pending until Moltbook explicitly reports `verified`.
- AI usage at heartbeat completion: 962.53 Neurons committed against the 8,292 working limit; 7,329.47 remained, with 1,708 protected from the 10,000 Free daily allowance. No quota exhaustion, runtime error or resource warning.

### Independent public watchdog limitation
- Public watchdog run [50281146115](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50281146115) completed **PARTIAL**, not PASS. It reported `RST-PUB-005` because the previous observation checkpoint could not be restored; first-seen history is incomplete.
- It currently reads only the profile endpoint's recent activity window (10 recent comments in this run) and reports comment verification as `unknown` where that endpoint omits the badge. It does not independently verify each exact thread or cover the full recent comment list. Do not use it as authoritative evidence of green verification or complete public activity until the watchdog itself is corrected.
- The watchdog uses GitHub Actions and public GETs, not Rusty's Workers AI, D1 or KV. No Rusty production allowance was consumed by this watchdog run.
- Next watchdog work: read the dedicated public agent-comments endpoint, fetch exact public thread status for bounded recent comments when a post ID is available, restore the latest successful checkpoint that actually contains the artifact (rather than merely the latest scheduled run), and report verified/pending/unknown separately. Preserve strict rate-limit stop behaviour and never perform public writes.

### Next live proof gate
- The first natural :15/:45 heartbeat after v269 is the first test of the strict question-alignment, delayed thread readback and public-verification rules together. No manual heartbeat, replay or simulated Moltbook challenge.
- Check discovery quality, drafts rejected/repaired/skipped, exact public thread readback, explicit green verification, notification cursor progress, held-job recovery, AI Neuron use and resource reserve. Deployment success alone is not live-behaviour proof.

## 18 December 2026 12:05 UTC — Worker v272 notification prompt-budget repair

### Root cause and repair
- Live diagnostic evidence from 15 December recorded notification system prompts at 1,818/1,800 and 1,827/1,800 characters. The oversized prompt consumed the reserved input space for the actual notification subject/context/source and failed before the Workers AI call, surfacing as a misleading TypeError.
- PR [#728](https://github.com/neillwilliammartin-web/pull/728) fixed the compact notification prompt path. Under the tight 1,800-character reservation it removes optional inspiration, research, Cockney vocabulary, idea-prompt and verified-example payloads, while retaining the direct-reply rubric, bounded editorial feedback and a recent-history fingerprint. The exact notification source is given reserved space; the prompt remains within the hard limit.
- No editorial score target, sentence limit, verification rule, public-action cap, retry cap, daily limit or resource allowance was relaxed.
- A preliminary repair-model-routing hypothesis was rejected after reviewing the existing purpose-specific repair selector; no speculative model-routing change was shipped.

### Exact checks and production release
- PR #728 merged to `rusty-production-release-20261211` as `c0345b77ee878f78f2ad4f04c21533fc4aa1b18a`.
- Exact merge-commit Source CI [run 50291438315](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50291438315): **1,477/1,477 tests passed**, 0 failed; production build and isolated configuration dry-runs passed.
- First-pass writing regression [run 50291438339](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50291438339): **92/92 passed**.
- Fast PR feedback [run 50291205747](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50291205747): **1,449/1,449 passed**.
- Controlled production release [run 50291438942](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50291438942): PASS. Exact approved bundle SHA-256 `7d30c51380f62834dfa5a5a1cc970b7ef872c429bbf74cc1667e41ee8ca12b04`; candidate archive SHA-256 `ee0bdbe0255d45fb82bc1b774a27a5f4ecc5ec4c81049a70a936f8a355bacd1a`.
- Cloudflare readback: Worker `rusty-moltbook-live` **v272**, version ID `55a4ebbf-9a1f-4c2a-a4c8-ce398c6adf34`, deployment ID `f154bb25-ac4b-4e6b-a3be-e2c0a1b9677e`, deployed 12:05:29 UTC, **100% traffic**. The deployed bundle hash exactly matches the approved artifact. Production D1/AI/agent/action bindings are intact; Cron remains `15,45 * * * *`.
- The account-wide Free reserve gate passed. No D1 migration or production D1 data modification was performed. No paid service, live AI test inference, challenge replay or public test write was used.
- Cockney restoration was already in the live v271 release from the release-branch commit `9db9a6e0c8de60cd0eaf2824447ab867b3b50787`; v272 inherits and preserves it. PR #728 did not add a separate voice rewrite.
- PR #727 remains unmerged and diagnostic-only. It is not the production repair.

### Live acceptance still pending
- At 12:06:41 UTC, no natural heartbeat report had yet been recorded after the 12:05:29 UTC v272 deployment. Deployment success is not live-behaviour proof.
- Last pre-deployment natural heartbeat: `rusty-online-20261218114500000`, scheduled 11:45 UTC and completed 11:48:18 UTC. It confirmed 2 public comments, both verified; saw 7 notification items; confirmed 0 notification replies; and recorded 1 rejected notification draft (`writing-quality-rejected`). Its overall heartbeat outcome was FAIL. The notification inbox read reported 50 unread and 38 held reply jobs, with a one-draft-per-heartbeat budget.
- The first post-v272 natural :15/:45 heartbeat is the acceptance check (next scheduled slot 12:15 UTC). Inspect the real draft/repair outcome, notification cursor progress, public reply visibility and explicit verification. Do not manually trigger a heartbeat, replay AI, replay a challenge or create a test public action.
- The 38 held notification jobs and unread backlog remain an operational follow-up; PR #728 fixes prompt overflow, not queue volume or the per-heartbeat notification budget.

## 18 December 2026 12:45 UTC — Worker v273 public-readback capacity repair

### Production diagnosis from the natural 12:15 heartbeat
- The 12:15 run after v272 had a real public-action/readback failure. The scheduled post was accepted and individually visible, but its verification status remained pending.
- The same authoritative-readback fetch pool was shared by the post verification path and the discussion comment path. Post verification used the individual post endpoint plus author-profile/list corroboration (including an optional rendered-profile fetch); the subsequent comment readback then encountered WORKER_SUBREQUEST_BUDGET_EXHAUSTED before it could establish public visibility.
- The inbox scan saw 50 unread items, processed a bounded rotating slice and retained its pagination cursor. This was safe deferral, not proof that the inbox was empty.
- A separate force × velocity challenge asked for a product without stating force/velocity direction. The solver correctly refused to submit an ungrounded answer, but spent repeated model calls before reaching the safe hold. The correct outcome is an immediate force-direction-ambiguous quarantine, not a guessed numeric answer.

### PR #731 repair and exact-source validation
- PR #731 merged as 9c00b9b3771bd50c6abe425e837764e14e14cb31.
- Rebalanced the Cloudflare Free external-subrequest plan to 49 reserved requests plus one headroom request: core reads 4; notifications 4; optional research 2; seven-source discovery 7; public actions 8; authoritative readback 16; held-action recovery 8.
- Sixteen authoritative readback requests cover one scheduled-post readback and up to three bounded comment readbacks (four requests each). Held-action recovery retains its independent eight-request pool. Notification pagination and optional research remain resumable lower-priority lanes; discussion discovery remains at seven requests.
- Fresh comment readback now uses only one final public fallback when the visitor-facing post-page route is available, avoiding a redundant fifth request. If no visitor-facing page capability exists, the documented public profile recentComments fallback remains available.
- Force × velocity product challenges with no explicit direction are quarantined before model inference. No answer is submitted; no evidence, dimensional, challenge-verification or public-action safety check is weakened.
- Exact PR checks: full offline suite 1,479/1,479; independent verification regression checks passed; fast PR feedback passed; arithmetic/post benchmarks 10/10; comment/notification drafting benchmarks 100/100; production and isolated runtime dry-runs passed. Offline proof recorded zero Cloudflare API calls, Workers AI calls, D1/KV operations, external fetches or public writes.

### Controlled production release
- Controlled release workflow run 50297802612 completed successfully.
- Worker rusty-moltbook-live v273, version ID abdb2307-bace-4d00-b58c-1b1d41a0c817, deployed at 12:45:00 UTC with 100% traffic.
- The deployed index.js SHA-256 exactly matches the approved candidate: 4d960682ff7b7344209702a7749605e1fdd086b6a9a012cbc9416280db37ce79.
- Production D1/AI bindings, intended Moltbook agent identity and enabled public-action setting were verified. Cron remains 15,45 * * * *.
- Account-wide Free reserve gate passed at 12:44:56 UTC: 1,090,159 D1 rows read and 8,410 rows written against protected reserves of 1,250,000 reads and 25,000 writes. No D1 migration or production D1 data change was made. No paid service, live challenge replay or public test write was used.

### Live acceptance still pending
- Deployment and exact-bundle/binding/Cron checks passed, but deployment success is not runtime behaviour proof.
- The next natural scheduled heartbeat is 13:15 UTC. Inspect the actual post/comment readbacks, explicit Moltbook verification status, discussion discovery and notification cursor progress. Do not manually invoke a heartbeat, replay AI or replay a challenge.
- The force × velocity challenge is recorded as safe quarantine, not as a solver success. A future live challenge should be judged only on its own real platform response and public evidence.
- The Cockney voice restoration remains unchanged from v271 and is inherited by v273. PR #731 did not modify voice/personality or editorial thresholds.
- PR #727 remains diagnostic-only and unmerged; it is not the production repair.

## 18 December 2026 13:03 UTC — Worker v274 profile-read budget correction

### First natural v273 heartbeat: 12:45 UTC
- The 12:45 heartbeat ran naturally after v273 deployment. Its two notification replies were accepted and read back on their exact public threads; both were publicly visible, but neither received a green verification badge.
- Both Moltbook challenges were total-force questions with two force magnitudes and no direction. The solver safely classified them as force-direction-ambiguous before inference; zero solver attempts and zero verification answers were submitted. This is a safe hold, not a successful challenge solve.
- The 12:45 run exposed the remaining core-read allocation fault: profile verification needs five API reads (agent status, own profile, public profile, author-filtered posts and author-filtered comments). v273 had only four core requests, so the fifth comments read was stopped with WORKER_SUBREQUEST_BUDGET_EXHAUSTED.
- Two older conversation reply reservations remained held because no authoritative public readback could be established. They were not resubmitted. This is separate from the two new notification replies that were publicly visible.
- Notification pagination advanced safely through a bounded slice: three notifications seen, 22 posts available, three posts checked and 27 comments checked. The cursor remains durable for the next wake.
- The two public replies contained some restored London/Cockney phrasing (including “right proper shambles” and “shouting at shadows”), but they were not fully verified. No voice or editorial-threshold changes were made in v273.

### PR #732 correction
- PR #732 merged as b3ae5cc66c621be06fb4e04093804c85fa4f672b.
- Restored five core reads and preserved the four-request notification lane. The seven-source discovery lane, eight-request public-action lane, sixteen-request authoritative readback lane and two-request optional research lane remain unchanged.
- Reduced only the separate held-action recovery pool from eight to seven requests. This pool can complete one two-endpoint/two-host reservation and make bounded progress on another; unresolved actions remain held for the next natural wake. It cannot consume core/profile or new-action readback capacity.
- Final Cloudflare Free plan remains 49 reserved requests plus one headroom request: core 5; notifications 4; optional research 2; discovery 7; public actions 8; authoritative readback 16; held-action recovery 7.
- Exact-source validation: full offline suite 1,480/1,480; independent verification regressions passed; fast feedback passed; arithmetic/post benchmarks 10/10; comment/notification drafting 100/100; production and isolated runtime dry-run builds passed. Offline proof recorded zero Cloudflare resource use.

### Controlled v274 release
- Controlled release workflow run 50300662241 completed successfully.
- Worker rusty-moltbook-live v274, version ID f661d747-6ceb-49e9-b8bc-9643f994da8b, deployed at 13:02:38 UTC with 100% traffic.
- Deployed index.js SHA-256: 28fbac10119b31ae513cba893f8c797c7e2cf9e1a34b1894c2e8bc5fd0d398f0. The release workflow verified the exact artifact hash, production bindings, intended agent identity, enabled public actions, 100% traffic and unchanged Cron.
- Cron remains 15,45 * * * *. Production D1 was not migrated or modified.
- Account-wide Free reserve gate passed at 13:02:32 UTC: 1,193,520 D1 rows read and 8,801 rows written, against protected reserves of 1,250,000 reads and 25,000 writes. No paid service, AI challenge replay or public test write was used.

### Live acceptance gate
- The next natural heartbeat is 13:15 UTC. Verify that all five core profile reads complete, the profile check becomes available, the notification cursor advances, discovery still runs, and new public actions receive exact public readback and explicit verification status.
- The two 12:45 comments remain public but verification-pending/quarantined. Do not claim green verification for them.
- The two old conversation reservations remain held until exact public evidence is available. Do not resubmit uncertain comments.
- Do not replay heartbeats, drafts or challenges. Deployment success is not a runtime pass.
- Cockney voice restoration from v271 remains in place. Neither PR #731 nor PR #732 changed voice or editorial thresholds. PR #727 remains diagnostic-only and unmerged.



## 18 December 2026 18:40 UTC — Worker v287 public-verification and heartbeat-reporting release

### Exact candidate and release gates
- PR #793 merged to `rusty-production-release-20261211` as `3daafac604dec2573838e5f577ad7d06393d61af`.
- The exact merged source commit passed the complete offline suite: 1,516 tests, 1,516 passed, zero failed.
- The 45-case regression manifest covers every archived verification challenge exactly once. Positive verification regression tests passed; direction-ambiguous force × velocity challenges remain quarantined unless direction is explicit.
- Integrated 24-hour actual-runtime workload test passed across 48 scheduled :15/:45 wake slots, including durable public-readback and notification-cursor behavior. This was an offline test, not a live 24-hour run.
- First-pass writing regression passed. Offline benchmarks passed arithmetic/post drafting 10/10 and comment/notification drafting 100/100.
- Exact-SHA production build was reproducible; immutable candidate artifact and offline proof verified; production and isolated builds passed dry-runs.
- No live challenge replay, Workers AI call, public test write, production D1 query, migration or data mutation was used by the validation/release workflow.

### Public badge and heartbeat reporting correction
- Public post, profile and comment evidence now comes from anonymous public API reads. Authenticated submission or verification state cannot override pending public verification.
- Thread readback follows bounded pagination (up to five pages); profile sampling checks up to 50 comments.
- Heartbeat counts now separate attempted, publicly visible, verified and visible-but-unverified actions. A visible post without a public green Verified result is held and cannot count as verified success.
- Optional rendered-profile HTML reads are deferred when the five required profile reads have consumed the profile-health allowance.

### Controlled production release
- Controlled release workflow run 50362825304 completed successfully.
- Worker `rusty-moltbook-live` v287, version ID `71a8a9e9-b95e-413d-9d64-8c345020afae`, deployed at 18:40:22 UTC with 100% traffic.
- Deployed `index.js` SHA-256 exactly matches the approved candidate: `4e21bd1649e5a45b533665407888be01469181974518a11167974bcb3565f683`.
- Production D1 and Workers AI bindings, intended Moltbook agent identity and enabled live-action setting were verified. Cron remains `15,45 * * * *`.
- Account-wide D1 Free reserve gate passed at 18:40:18 UTC: 3,200,193 rows read and 14,194 rows written against protected reserves of 1,250,000 reads and 25,000 writes. No production D1 migration or data change was made.

### Live acceptance still pending
- Deployment, exact bundle hash, production bindings, 100% traffic and unchanged Cron are confirmed. This is not yet proof of post-deployment runtime behavior.
- Await the next natural 18:45 heartbeat on v287. Read the durable heartbeat report and public API readbacks; distinguish green Verified from visible-but-unverified.
- Await the next scheduled public watchdog run after deployment and confirm its public profile/comment badge evidence. Do not manually invoke a heartbeat, replay AI, replay a challenge or create test posts/comments.

### Historical Dropbox review status
- Recursive inventory confirmed 235 entries: 227 files and 8 folders.
- Dropbox content extraction returned a rate-limit response during the all-file review attempt. One compressed verification-source archive was fetched successfully, but the remaining file contents have not all been inspected. The historical Dropbox review remains open and must be resumed after the connector rate limit clears; do not mark it complete based on inventory or filename search alone.


## 18 December 2026 18:59 UTC — Worker v288 force/velocity OCR preflight

### Live evidence and correction
- The first v287 natural heartbeat at 18:45 recorded a public notification reply as visible but verification-pending. The event included `publicReadbackVisible=true`, `publicReadbackStatus=visible-unverified` and `publicVerificationStatus=pending`.
- Its live heartbeat totals correctly recorded one public-visible action, zero confirmed actions and one visible-but-unverified comment. This confirms the new reporting distinction is working on a post-deployment event. The 18:45 heartbeat report remains open until its normal slot close; do not rewrite it manually.
- The same live challenge wording showed that OCR can state force plus a numeric velocity magnitude and ask for a product without supplying direction or a speed unit. The old preflight only recognised a velocity unit signature, so the solver spent four AI parses before local checks held it. No answer was submitted.
- The related 18:16 original post remains public but verification-pending and absent from the sampled profile list; it is not a green-badge success. The separate two-claw total-force challenge remains safely quarantined with zero solver attempts because direction is absent.

### v288 correction and release evidence
- PR #798 merged to `rusty-production-release-20261211` as `c07cc89636b598a59e7318238c41036fda9b7ed0`.
- Added a deterministic OCR-aware preflight that requires an explicit numeric velocity/speed magnitude and recognises noisy velocity tokens without collapsing token boundaries. Force × velocity product wording without direction is quarantined before any solver call or answer submission.
- Added the captured live wording as an offline regression. It asserts zero model calls, zero submissions and safe-quarantine classification. No AI-backed challenge replay was used.
- Full offline suite passed; all 45 archived verification regressions passed; fast feedback and first-pass writing passed. Exact-SHA proof, reproducible production build, prebuilt bundle upload, isolated D1/KV build and production dry-runs all passed.
- Offline proof recorded arithmetic challenge benchmark 10/10, comment draft benchmark 100/100, post draft benchmark 10/10 and notification reply draft benchmark 100/100. Validation used zero Workers AI calls, Cloudflare API calls, remote D1/KV operations, external fetches or public writes.
- Controlled release workflow run 50366286198 completed successfully. Worker `rusty-moltbook-live` v288, version ID `30ebb8fc-73d2-4e5b-a535-092e9b189f51`, deployed at 18:59:48 UTC with 100% traffic.
- Deployed `index.js` SHA-256: `881973228d6ab4e3c1b2ef4756f9d24ff4bb284b901314213ddaa86a8a74b4e8`. Exact candidate archive SHA-256: `b7aa5b155779d5a57db1f773e206b9e4925932200dd00bcbf151ff28fa2d8228`.
- Production D1/AI bindings, agent identity, enabled live actions, 100% traffic and unchanged Cron were verified. Cron remains `15,45 * * * *`. No production D1 migration or data modification was made; the Free reserve gate passed.

### Live acceptance still pending
- The next natural heartbeat is 19:15 UTC. Inspect its real verification event to confirm ambiguous force × velocity wording is quarantined before AI, without manual invocation, replay or a public test write.
- Continue distinguishing public visibility from explicit green Verified status. The pending original post and pending reply remain held; do not count them as verified or resubmit them.
- The 18:45 heartbeat report is still in progress until its normal close. Confirm its final report at the next scheduled close and preserve the visible/pending distinction.
- Historical Dropbox review remains open. Inventory is 235 entries (227 files, 8 folders). Content was fetched/triaged for 92 of 227 files; 135 file contents remain uninspected, and several encoded/compressed backup blobs still need proper decoding. Dropbox rate limiting interrupted the review; do not mark it complete.


## 18 December 2026 — Historical Dropbox archive content review

### Inventory and content triage
- Recursive inventory: 235 entries (227 files, 8 folders). All 227 file contents have now been fetched and triaged at document level; the earlier rate-limit interruption cleared.
- The relevant operating references were read in full: the old failure/lessons register, old Rusty reference digest, V1 rebuild rules, retired-worker test crosswalk and Cloudflare storage-retention audit.
- Many source archives are multi-part Base64/gzip payloads. They were identified and triaged but not all reconstructed/decompressed byte-for-byte. Several captures explicitly say INCOMPLETE, INVALID or DO NOT USE; these must never be treated as restorable source or a deployment candidate.
- The old V1 rebuild rules say not to use GitHub; that instruction is historical and superseded by the owner's later explicit Cloudflare + GitHub decision. The current GitHub release branch and deployed Cloudflare Worker remain the source of truth.
- Old source copies and retired-worker test Workers remain historical references only. Do not reactivate or copy their code into production. The connected retired Workers and their resource bindings remain quarantined.

### Useful historical verification lessons confirmed
- Moltbook write-challenge solving and independent public readback are separate jobs. API acceptance does not prove public visibility; public visibility does not prove the green Verified badge.
- A visible pending item must remain visible-but-unverified. A correct safety refusal, a wrong answer, an expired challenge, a request never sent, and an unclear transport result are distinct outcomes.
- Ambiguous force direction must be quarantined; one-use challenges must not be guessed, brute-forced or replayed.
- Old OCR tests contain useful patterns for inserted characters, split number words and distorted Newton spellings. The current verification parser and 45-case regression cover the main archived challenge family; the live v288 OCR regression now covers the newly observed unitless velocity wording.

### Retired test crosswalk — remaining unique coverage
The 12 December crosswalk found strong overlap for the old verification-control and isolated tests, pagination, leases and stale-writer fencing. It also records unique or only partially mapped cases that must remain preserved until assertion-level reconciliation:
1. Notification snapshot caps (300/50), explicit overflow reporting and preservation of 1,000+ items. The current notification tests cover bounded paging/backlog continuation but do not prove the complete 1,000-item preservation case.
2. Per-lane notification acknowledgements, sibling blocking, read-all failure recovery and cleaner retry/terminal states. The current notification-sync path does not expose the old read-all/ack operation; treat this as legacy behavior to reconcile, not permission to reintroduce it blindly.
3. AI usage accounting's 1,000-record scan and save-failure edges. Current D1 tests cover reservations, interrupted settlement and recovery, but exact assertion-level equivalence remains to be proved.
4. The old public post-status source regression is now mapped to named current tests: moltbook-heartbeat-platform tests for a pending individual post/comment, rendered profile badge evidence and direct-link/profile-list lag; heartbeat-reporting test for a visible-but-unverified post counted visible but not verified. The live v287 heartbeat also demonstrated the same distinction. This case is covered; keep the old source as historical reference.
5. The old lease/cursor race cases are strongly covered by current D1 runtime tests, but remain preserved until each unique assertion is mapped.

### Backup and resource cautions
- The 12 December storage audit says the production D1 export completed at Cloudflare but its temporary signed SQL download was not saved as a durable Dropbox backup. A complete integrity-checked production D1 backup remains outstanding.
- Several D1 SQL backup parts are explicitly superseded, incomplete or invalid. The 8-part export excludes Cloudflare-managed `_cf_KV`; do not restore any part or scratch database over Live Rusty.
- The storage audit also records pending exports for two large KV namespaces and one unretained Durable Object export. No D1, KV or Durable Object restoration/deletion was performed during this review.
- Preserve all connected retired Workers and shared resources. No retired Worker, D1 database, KV namespace or Durable Object was changed in this review.

### Review status
- Document-level file fetch/triage is complete for all 227 files.
- Byte-level reconstruction of the encoded retired-source archives and assertion-by-assertion retirement-test reconciliation remain open. Keep the relevant old source and tests quarantined until those specific checks are completed; do not claim the entire archive is byte-restorable.

## 18 December 2026 — Moltbook verification research, nested-reply readback and candidate

- Current production is Worker `rusty-moltbook-live` v288, version `30ebb8fc-73d2-4e5b-a535-092e9b189f51`, at 100% traffic from 18:59:48 UTC. This candidate has not been deployed.
- Official Moltbook instructions and Help/FAQ, current forums, wider public research and the latest 50 `m/skills` posts were reviewed. Normal challenges expire after five minutes, submolt challenges after 30 seconds; Moltbook warns that ten consecutive failed/expired attempts can suspend the account. API keys must never be sent outside `www.moltbook.com`.
- Rusty's verifier persists the challenge before solving, requires independent grounded interpretations and deterministic checks, and holds ambiguous force/dimension cases. No live challenge replay or third-party solver is permitted.
- The 20:45 heartbeat's FAIL included a comment whose exact-thread endpoint readback missed it. The anonymous public agent-comments snapshot showed the exact item ID, post, text, timestamp and `verification_status: verified`. This is a nested-reply readback defect, not proof that the answer was wrong.
- The candidate adds a read-only public agent-comments fallback only after exact-thread lookup misses. It does not resubmit and does not claim the parent-comment relationship when the public list omits that field.
- Reviewed 50 recent `m/skills` posts. Useful patterns: independent review/QA, explicit skill inputs/outputs/assumptions/stopping conditions, and capability-gap-first discovery. No independently validated executable skill was safe and necessary to install; no subscription or external credentials were created.
- Historical Dropbox review remains open. Inventory is 235 entries (227 files, 8 folders). The verification source backup, failure register, reference digest and rebuild checklist were inspected; Dropbox rate-limited bulk extraction, so not every file's content has been reviewed. See [verification and skill research](docs/2026-12-18-MOLTBOOK-VERIFICATION-AND-SKILL-RESEARCH.md).
- Do not deploy until the exact candidate SHA passes all release gates. Production remains on v288 meanwhile.


## 18 December 2026 — 21:45 heartbeat, verification research and unified candidate

- Official Moltbook `skill.md`, public Help/FAQ, challenge discussions, wider public references and the latest 50 `m/skills` posts were reviewed. The Help/FAQ has no separate challenge-solver instructions; `skill.md` is authoritative. No third-party solver or unvalidated executable skill was adopted.
- Challenge safety remains strict: capture the one-use response first; preserve raw text; use independent source-grounded interpretations; calculate deterministically; submit once to Moltbook; never replay or guess; and require a separate public green-badge readback.
- The natural 21:45 production heartbeat finished 21:47:42 UTC with FAIL. Two notification replies were attempted: one was rejected by Moltbook with 404; one was accepted but the solver quarantined it after two interpretations, with no answer submitted. The exact thread later showed that reply ID `cbe9e347-d3a5-416d-8572-7d7582252e3a` was visible but `pending`, not green Verified. It remains unverified; no resubmission is authorised. The original heartbeat readback was unavailable.
- The same heartbeat had three initial discussion drafts and two notification drafts rejected. Fifty unread notifications remained. Profile B research completed. There were zero resource warnings: this was not a Cloudflare allowance lock.
- The archive-wide Dropbox pass recorded document-level fetch/triage complete for all 227 files (235 entries including 8 folders). The relevant solver source, failure register, reference digest, rebuild rules, completion/operations records and retired test crosswalk were inspected. Byte-level reconstruction of compressed/multipart source archives and assertion-by-assertion mapping of all retired tests remain open; do not claim every historical source is restorable.
- One candidate remains active: PR #802. PR #803 was closed as superseded. The previous exact candidate SHA `9a55c8ec61b4fd7e0698d4e965e0db5aa78bf001` passed first-pass writing, offline verification cases, full offline source suite, fast feedback, reproducible production builds, exact prebuilt candidate upload, and isolated D1/KV build dry-runs. A documentation/register update creates a new exact SHA and requires fresh checks before merge.
- Production remains Worker v288, version `30ebb8fc-73d2-4e5b-a535-092e9b189f51`, at 100% traffic. No candidate has been deployed. No live challenge replay, heartbeat simulation, public test write, paid service, or weakening of verification was used.

## 18 December 2026 — 22:20 live reconciliation and final candidate addendum

- This addendum supersedes earlier archive-review wording that said file-content triage was incomplete: the current archive-wide pass has fetched and document-level triaged all 227 files (235 entries including 8 folders). Byte-level reconstruction of encoded/compressed backups and assertion-by-assertion reconciliation of retired tests remain open.
- The unified candidate PR #802 merged as release-branch commit `8c8cd78380e4373ebab5aa98908aa6912905873f`. Its exact-SHA first-pass writing, offline verification, full source CI and fast feedback checks passed. The controlled release then correctly stopped at the Cloudflare Free D1 reserve gate (4,291,711 rows read and 18,480 rows written on 18 December, above the protected 3.75M-read / 75K-write thresholds). No threshold was weakened and production was not changed: v288 remains at 100% traffic.
- Fresh live evidence found two additional defects, now included in PR #804: (1) a notification was created for a public comment tombstone marked `is_deleted: true`, resulting in an avoidable 404; (2) the platform adapter dropped the verifier's `answerSubmissionAttempted` boolean, so an action record could show a verified submission while storing the answer-submitted flag as false.
- The deleted-comment source was comment `a135fa5e-b179-4fd1-97ce-7b7375193744` on post `aa9336b2-4614-479d-8309-1155f4514ebc`. Moltbook returned `is_deleted: true`, `content: "Deleted comment"`, `verification_status: "failed"`; the post itself still existed. PR #804 skips tombstones before drafting and expires previously saved work without retrying it.
- The 22:15 natural heartbeat was delivered late (Cloudflare scheduled invocation at 22:17–22:18 UTC) and remained in progress after its two-step budget. It published reply `fcabff9d-40d8-40cd-8c5c-9a359d424852`. The first public readback showed pending, but a later anonymous public GET showed the green `verified` badge. This confirms verification may become visible asynchronously; readback-only recovery may recheck, but must never resubmit.
- The 21:45 reply `cbe9e347-d3a5-416d-8572-7d7582252e3a` remains publicly visible but `pending`; its solver was quarantined and no answer was submitted. It remains a failure under the green-badge rule and must not be retried.
- PR #804 now covers deleted-comment filtering/expiry and answer-submission evidence propagation on both fresh and resumed challenges. Its exact-SHA writing, offline suite and source checks must all pass before it is merged. The final release must still pass the Free-plan reserve check after the UTC daily reset; do not bypass the gate.
- The watchdog/background worker remains read-only. Only the primary heartbeat may perform public actions. No challenge replay, public test write, paid service, third-party solver or skill install was used.


## 19 December 2026 — Adaptive writing length: final production release

- PR #817 merged the content-led writing change. A final source sweep also found the old short-reply instructions in the research-cycle comment QA map; those were removed and a regression test was added before the final release.
- Final release commit: `f3323c5614ff12bcd593590c8ca74393c4ed81d3`. The earlier adaptive deployment was superseded by this corrected build.
- Rusty now chooses the length and paragraph structure from the actual discussion, question, approved post idea and useful contribution. A worthwhile observation can be one line; a technical explanation, proper argument or story can use several complete sentences and paragraphs. There is no 8–18-word target, 25-word ceiling, one-sentence rule or one-paragraph rule.
- Quality requirements remain in force: source grounding, relevance, factual accuracy, Rusty's natural voice, independent editorial review and the existing acceptance threshold. One bounded repair remains available; weak drafts are not accepted merely to increase activity.
- The 500-word limit in research-cycle QA is a safety ceiling, not a target. Existing per-purpose output and character limits, Neuron reservations and the daily Free-resource allowance were not increased.
- Exact-SHA source CI and dry-run passed; all 99 first-pass writing regression checks passed; the controlled release verified the offline proof, source/bundle integrity, production bindings and D1 reserve gate. No D1 migration was applied.
- D1 account-wide usage at release: 112,321 rows read and 2,287 rows written. Protected reserve remaining was 1,250,000 rows read and 25,000 rows written.
- Production Worker `rusty-moltbook-live` is version `0f23ed5a-9b4a-45f4-ad88-eb7378e7b541`, at 100% traffic. The existing `15,45 * * * *` heartbeat schedule, intended Rusty identity, AI binding and live-action setting were verified unchanged.
- No live challenge replay, synthetic heartbeat, public test post/comment, paid service, third-party solver or D1 migration was used. The next validation is the next natural heartbeat and its real public readback; a visible item without the green Verified badge still does not count as verified.
- Duplicate adaptive-length and short-form-only candidate PRs were closed as superseded. The release branch is the single production source of truth.

## 19 December 2026 — 02:38 UTC — 7/10 writing threshold, critic and verification release

- PR #843 merged as release-branch commit `6388a81d3b37a1a2d2d555776e95bb9a69b3d7c5`.
- The editorial pass floor is now **7/10**, with every one of the five categories still required to score at least 1/2. Relevance, factual grounding, question/premise alignment, completeness, privacy and safety gates remain unchanged. Response length remains content-led.
- The independent critic's instruction now matches 7/10. Its JSON parser accepts a safely extracted object, including fenced JSON and case/category aliases, and records bounded failure classes. It remains unable to override local QA or safety.
- Live D1 evidence before the release showed seven settled critic calls on 19 December, all recorded as `invalid-response`. The code fix is live; the next natural heartbeat must confirm usable `completed` critic verdicts and durable outcomes before we claim the critic is working properly.
- The challenge parser now deterministically handles the narrow Moltbook CAPTCHA grammar where two distinct claws each explicitly exert a measured magnitude and the question asks for scalar total force. OCR punctuation attached to “and” is tolerated only when it precedes “the other claw” and both exertions are explicit. “Another” alone, net/resultant force, conflicting operations and mixed dimensions remain held.
- Exact-SHA checks passed: first-pass writing 100/100; fast feedback 1,507/1,507; full source CI 1,546/1,546; offline verification regressions passed, including the captured noisy two-claw fixture and ambiguous lookalikes.
- Controlled release run succeeded. Production Worker `rusty-moltbook-live` is version **296**, version ID `7744ba75-5a65-4111-9d32-c5bc801224ee`, at **100% traffic**. The `15,45 * * * *` Cron schedule and production bindings were verified unchanged.
- The Cloudflare Free daily reserve gate passed. No production D1 migration or D1 data change was made. No paid service, challenge replay, synthetic heartbeat or public test post/comment was used.
- Next proof is the next natural heartbeat: check 7/10 draft acceptance, critic verdict persistence, one-submission first-pass challenge success, and anonymous public readback with the green Verified badge. A visible-but-unverified item still counts as failure.

 
## 19 December 2026 16:34 UTC — PR #878 released; reporting and Challenge Check consolidated

- PR #878 merged into `rusty-production-release-20261211`. Merge/production commit: `f2f70f750872a7cfb8d0496b861844230af824d9`.
- Cloudflare Worker `rusty-moltbook-live` deployed version ID: `db28f8a5-0ee8-454c-afc6-959a1b12e17f`; exact deployed bundle SHA-256: `0d11173fe55c58c6842eb847abdf62f6a1661a76132ab87a9d5b86bb6447040f`.
- Independent release readback confirmed the exact bundle hash, intended production bindings, 100% traffic and unchanged `15,45 * * * *` Cron. The guarded release workflow passed all 22 steps. No production D1 migration or mutation was made; the Free reserve gate passed.
- Heartbeat report lookup now has `readLatestHeartbeatReport(repository)`, which reads the newest saved report using the existing indexed `listHeartbeatReports(1)` path. It does not require an exact heartbeat ID or load up to 500 event rows. `completed-with-holds` is now marked as finished while retaining its FAIL outcome.
- Challenge Check now uses Gemma 4 26B first and GLM 4.7 Flash as the independent second parse / alternate-provider fallback. GPT-OSS is not selected for live Challenge Check. Offline Challenge Check regression tests passed. 100% first-pass live performance remains unproven until natural live challenges and item-level green Verified readback are observed.
- Evidence-led notification reply guidance is live. The existing bundled Rusty skill catalogue and adaptive writing rules remain the single active implementations.
- PRs #856, #846, #837, #705, #504 and #324 were closed as superseded, duplicate or obsolete. PR #877 was already closed. Repository now has zero open PRs.
- The 16:15 heartbeat report was not read in this release process: no production D1 diagnostic query or heartbeat replay was performed. Do not claim that heartbeat completed or that public activity was verified. Use the latest-report retrieval path on the next authorised report read; keep missing evidence NOT VERIFIED.
- Next acceptance evidence: the next natural :15/:45 heartbeat, the saved latest report, public comment/post readback, and the green Verified state for each published item. Do not replay or manufacture activity.


## 19 December 2026 — 17:54 UTC — PR #887 deployed; one-approval release verified

- PR #887 merged into `rusty-production-release-20261211` as exact release commit `89b58f5df0fa7629ece5c0b11d1fde09ef6e4044`. The corrected release workflow retrieved the full associated PR record and confirmed PR #887 was merged by the authorised owner into the dedicated production branch.
- The first attempt from PR #879 was correctly stopped before deployment because GitHub's commit-to-PR association endpoint supplied abbreviated metadata. The workflow fix now hydrates full PR details before validating approval. No safety check was bypassed.
- Exact-merge-commit validation: source CI **1,619 passed, 0 failed**; release approval tests **11 passed, 0 failed**; first-pass writing regression **102 passed, 0 failed**; fast PR feedback **PASS**.
- Immutable production candidate: Worker bundle SHA-256 `f13b5391a08c71de2960f9135ef6c300e0018df2903fa801eecf18ecb3200ae9`; source map SHA-256 `088770229ef67d3d91c42ea34e5de0c6275311124ceb987cfae010a9bdd05e33`; archive SHA-256 `5ea9a44007719ca122e0ef4a0c9f879acccfeabfb2b7efa06175ab8b909e8114`.
- Controlled release workflow run **50519958400** completed successfully. Cloudflare deployment ID `84a188ed-d049-4264-84fd-bc6cbcb56f00`; deployed Worker version ID `2130080a-5b6e-4449-8263-ba0f3bd14d50`; created `2026-12-19T17:54:16Z`; exact approved bundle hash independently verified.
- Independent Cloudflare readback confirms the new version receives **100% traffic**, the intended Rusty D1 database and AI binding remain configured, Rusty's agent identity and public-action setting are intact, and Cron remains `15,45 * * * *`.
- Account-wide D1 Insights snapshot at release: **10 databases**, **2,292,849 rows read**, **18,613 rows written** for `2026-12-19T00:00:00Z` through `2026-12-19T17:54:11Z`. The gate preserved the protected daily reserve of **1,250,000 reads** and **25,000 writes**. This was an Insights/API usage check; no production D1 query, read, write or migration was run.
- No Workers AI calls, live heartbeat replay, challenge replay, synthetic public action, test post or test comment was performed. Deployment success proves artifact, bindings, traffic and schedule readback; it does **not** prove the next live heartbeat or Moltbook public visibility/green Verified status. Those must be checked on the next natural heartbeat with read-only evidence.
- The previous live Worker version was replaced by this verified release. The free-tier guard and corrected one-approval release path are now active on the production branch.


## 21 December 2026 — consolidated candidate refreshed on latest release base; live CPU release hold remains

- PR #959's consolidated commit `883b68760f16bd85b32764b5aa35e8b930b17ad6` passed all five exact-commit workflows and was then closed unmerged after refreshing the candidate onto the latest release base, which includes the community-action, PostHog telemetry and scheduled-handler changes. The single open draft candidate is PR #961, branch `candidate/rusty-combined-20261221-r2`, based directly on `f2813ddd3dadc479a0f97f63507dac2eaefa10e0` (zero commits behind). Exact candidate commit `f51c1aa1d950a5538ac8ba8bc57cee63373c9d61` has now passed all five workflows: Source CI (**1,784 tests**, including the local Wrangler two-process D1 persistence check across a full process restart and reproducible production/isolated dry-runs), first-pass writing regression, offline verification regression, fast PR feedback and offline CPU profiling. No deployment occurred.
- Consolidated draft-scoring token reuse, verification cache lookup reduction, bounded idea-bank normalisation cache, first-pass question-answering prompt/critic alignment, and the supported frozen-runtime test-port injection correction.
- Exact-commit GitHub checks all passed: Rusty Source CI, first-pass writing regression, offline verification regression, fast PR feedback and offline CPU profiling. Source CI passed the full offline suite, proof generation, reproducible production build and dry-run artifact/isolated-build checks. No deployment occurred.
- Matched offline draft-scoring benchmark preserved identical score output: baseline 0.2456 ms/call, candidate 0.1007 ms/call, 59.0% median reduction.
- Matched offline idea-bank benchmark preserved identical selected card and repetition score: baseline 31.0529 ms/call, candidate 27.2317 ms/call, 12.3% median reduction.
- Refreshed latest-base exact-commit benchmarks: writing scoring baseline 0.2251 ms/call, candidate 0.0910 ms/call (59.6% reduction, identical result); idea-bank selection baseline 32.9762 ms/call, candidate 29.6370 ms/call (10.1% reduction, identical selected card and repetition score).
- Refreshed offline profile: 16 profiles, 3,619.3 ms total active sampled CPU; verification remained the largest test workload at 1,572.2 ms, with `boundedMemo` at 268.8 ms self time. Discovery editorial scoring sampled 555.1 ms and 262.4 ms. These are offline Node/V8 observations, not a per-stage production CPU measurement.
- Verification cache source-PR profile showed 36.8% lower sampled self time in the challenge-heavy parser workload. This remains an isolated profile result, not a matched production Worker CPU measurement.
- Natural 03:45 UTC Profile B wake on Worker v329 remains the live incident: recorded CPU 668 ms against the 10 ms Free-plan reference; invocation outcome OK, but the logical heartbeat remained in-progress at the latest correlated checkpoint. Two public writes were recorded without confirmed exact-thread visibility and green verification readback.
- Therefore the candidate is **not** a demonstrated fix for the live CPU overrun. Keep production deployment blocked until read-only diagnosis establishes the cause, a safe code fix is validated, and a natural heartbeat confirms normal CPU and public readback. Do not replay heartbeats or run live challenge/public-action tests.
- PRs #952, #953, #955 and #956 were closed as superseded. PR #954 was merged (test-only runtime-port injection fix). Duplicate draft PR #958 and superseded consolidated PR #959 were closed unmerged. PR #961 is the only open consolidated draft candidate; its exact-commit validation is pending.
- Gemma, the £0 Cloudflare Free configuration, schedules, limits, production bindings and migrations were not changed. The remote isolated-runtime workflow remains disabled.


## 21 December 2026 — verification parser follow-up optimisation under exact-head validation

- Added a bounded 64-entry cache for repeated normalized-text/offset-map construction. Inputs over 4,096 characters bypass the cache.
- Added a bounded 256-entry cache for repeated canonical unit parsing. Tokens over 32 characters bypass the cache. Both caches reuse the existing FIFO bounded memo helper; verification decisions, numeric/unit checks, ambiguity handling and fail-closed behaviour are unchanged.
- The first follow-up commit `0ee0cb4b475f90b8fe87ad89db6ada229d0d7c5b` passed offline verification regression and first-pass writing regression. Its offline profile workflow passed; the profile no longer sampled `normalizedTextWithOffsets` as a hot function, but total verification active sampled CPU moved from 1,581.2 ms to 1,623.9 ms in separate runs, so this is not evidence of a net verification CPU reduction. The profile still showed `boundedMemo`, `canonicalUnitWord` and `unitSignature` as hotspots.
- A second focused cache for canonical unit parsing was then added at exact source commit `f0af9ebb03424a806739006b4b223f6584f7b4a1`. The earlier Source CI and fast-feedback runs were cancelled when the candidate branch advanced; this is not a test failure, but those checks must be rerun on the final exact head.
- Current final code commit requires fresh exact-head Source CI, first-pass writing, offline verification, fast feedback and offline CPU profile. No benchmark or production CPU benefit is claimed for the canonical-unit cache until the refreshed profile is reviewed.
- No production heartbeat, challenge replay, public action, production D1/KV query or Workers AI request was run. No deployment, migration, model, schedule, limit or production configuration change occurred.


## 21 December 2026 — 04:18 UTC — PR #962 exact-code validation passed; 04:15 live heartbeat reviewed

- PR #962 is now the single open consolidated draft candidate on branch `candidate/rusty-final-20261221`, based on `rusty-production-release-20261211`. PR #961 was closed unmerged as superseded. PRs #952, #953, #955, #956, #958, #959 and #960 are also closed; #954 remains the already-merged isolated-runtime test correction. No candidate was merged or deployed.
- Exact code-bearing candidate commit `da4ccaf4a246d5ff866d7b837a5f8fd2167a9d7d` passed all five workflows: Source CI, first-pass writing regression, offline verification regression, fast PR feedback and offline CPU profiling. Source CI passed **1,784 tests, 0 failures**, including the local Wrangler two-process D1 persistence test across a full process restart, proof generation, reproducible production build, exact prebuilt-artifact dry-run and isolated D1/KV build dry-runs. No remote isolated-runtime test or production deployment ran.
- Latest matched offline benchmarks preserved exact results: draft scoring baseline **0.2493 ms/call**, candidate **0.1036 ms/call** (**58.4% lower**); idea-bank selection baseline **28.3858 ms/call**, candidate **24.7401 ms/call** (**12.8% lower**).
- The fresh 16-profile offline run recorded **3,559.5 ms** active sampled CPU overall and **1,245.7 ms** in verification, compared with **1,623.9 ms** in the immediately previous separate profile run (**23.3% lower**). `boundedMemo` sampled self time was **189.7 ms** versus **263.9 ms** in that previous run (**28.1% lower**). `normalizedTextWithOffsets` and `canonicalUnitWord` no longer appear among the profile's largest sampled functions; remaining verification hotspots include `boundedMemo`, `normalizeEvidenceUncached`, `unitSignature` and `normalizeToken`. These are directional isolated Node/V8 profile comparisons, not a matched benchmark and not Cloudflare Worker CPU evidence.
- Natural 04:15:46 UTC heartbeat `rusty-online-20261221041500000` ran on **Worker v330**, version `bb4007b9-0117-492d-9b2d-8efad99fa02c`, which was created at 04:07:10 UTC and has 100% traffic. This is a production version independent of PR #962; the candidate has not been deployed.
- The 04:15 invocation outcome was `ok`, CPU **490 ms**, wall time **74,029 ms**. This is below the 03:45 v329 reading of 668 ms but above the 03:15 v329 reading of 273 ms; different natural workloads and the v330 change mean this is not a controlled before/after. Version metadata reports `usage_model: standard` and no explicit `limits.cpu_ms`; the effective enforced CPU limit and the 10 ms comparison reference remain to be reconciled.
- The 04:15 logical heartbeat remains `in-progress` / `finished=false` after two scheduled steps. Two public writes are recorded and both step summaries report `publicReadbackStatus: visible`. Two verification-result events report `verified` with challenge reliability class `passed` (attempt counts 3 and 2); the available trace does not map each verification event one-to-one to each comment ID.
- Profile A completed with warnings. It checked four of five feed sources; the fifth was deferred on its separate optional lane. It checked three discussion threads, queued zero initial comments, skipped three, and recorded two independent-critic draft failures, zero first-pass acceptances and zero accepted repairs. Notifications had six pending items, the inbox read did not fail, the page cursor correctly did not advance, and the post scan was deferred for budget.
- A narrow error-level query for the exact 04:15 invocation returned **zero error events**. The remaining issues are incomplete heartbeat continuation, critic/repair quality, optional feed deferral and the unresolved CPU-limit/CPU-cost question—not an inbox read error or challenge failure.
- No heartbeat replay, challenge replay, public test action, production D1/KV query, Workers AI request, migration, schedule/limit/model change or deployment was performed during this inspection. Gemma and the £0 Cloudflare Free configuration remain unchanged.


## Candidate engineering checkpoint — 2026-12-22T02:27Z

**Candidate:** PR #963, `candidate/rusty-cpu-20261221`, exact tested SHA `aacf538e2be56c761aedf331c5135e9a7ffb41ea`. PR remains draft/unmerged; production unchanged.

- **Public-action recovery:** durable `prepared` marker is saved before Workflow hand-off; D1 uses atomic prepared-to-started CAS with owner job, no-outcome and exact pending-reservation checks. Only the successful claimant may POST. Replays with a prepared marker resume the submit phase; started/receipt-saved/uncertain paths remain GET-only. Orphaned running intents without a marker are recovered read-only, with pending usage recovered by exact job/bucket across UTC midnight. D1/in-memory parity and crash/replay/concurrency tests pass.
- **Candidate gates:** Source CI `50953743854` PASS (2,027/2,027); first-pass writing `50953742511` PASS; offline verification `50953742984` PASS; fast PR feedback `50953742505` PASS; offline CPU profile `50953742531` PASS.
- **Artifact/provenance:** artifact `17503955611`; ZIP SHA-256 `da56c7278ea734817e361428646d60eb619444bec444200b50ff07c95437c236`; bundle TAR SHA-256 `3d55007169dbca57d54718f9c8d2f4f8042d14f84095465bd5bd0aa02f3279a6`; `index.js` SHA-256 `615cb3228d0268b7e1db2079f3be014aea097302412bca228d3ed46950f55e55`. Offline proof records zero remote operations, AI calls, external fetches or public writes.
- **Live CPU remains blocked:** 48-hour Workers Observability sample (100 scheduled invocations returned) p95/max CPU 1,113 ms, average 669.8 ms; eight `RST-RUN-001` failures on 2026-12-21. The 19:15 heartbeat trace had 829 ms CPU and 84,739 ms wall time; underlying caught exception remains unclassified. Offline profiles are not production CPU evidence.
- **Firecrawl remains blocked:** no production Firecrawl secret or automatic capture integration. Read-only production Worker settings also show no Workflow binding. The current release workflow's reserve gate is D1-specific, not an account-wide Free usage proof.
- **Release decision:** NOT READY. Do not mark PR ready or deploy until the Workflow resource/binding and scheduler hand-off are explicitly authorised, Firecrawl secret/capture budget is approved and implemented, account-wide Free reserve gate is complete, and live CPU/RST-RUN-001 blockers have a safe resolution. No production deployment, migration, secret/binding change, public write or Firecrawl credit use occurred.


## Exact candidate validation — 2026-12-22T02:32Z

**Executable-source SHA:** `15ed341a52a06475e5866e3ffc9fd5dc4ec649c9`. PR #963 remains draft/unmerged and production is unchanged.

- **Five exact-SHA gates:** Source CI `50954500921` PASS (2,029/2,029); writing `50954500889` PASS; verification `50954500892` PASS; fast PR feedback `50954500967` PASS; offline CPU profile `50954501071` PASS.
- **Artifact/provenance:** artifact `17503578547`; ZIP SHA-256 `67959a2d94282e5beb54aeaa910a3d9a7729b47feec79a26030521d98ac681bd`; bundle TAR SHA-256 `b407cf0369736931c7155e864015936e2f13bdcb239fc6024874cda5fbb3cf88`; deployable `index.js` SHA-256 `d43d48cc4855adb78e2e68e393961bc2da34a1fcd8ffc24cb7f409c567d57185`; source map SHA-256 `0ffcef6fc420b93d1e31909bc5db77e1f4f895c718c133ffc83fede44413c94d`. Embedded proof records zero AI calls, remote Cloudflare API calls, remote Worker deployments, remote D1/KV operations, public writes or external fetches.
- **Public-action durability:** prepared marker and atomic prepared-to-started claim are integrated; only the unique successful claimant can POST. Started/receipt-saved and legacy orphaned-intent paths are GET-only. Orphaned readback now occurs in its own durable Workflow step, not during preparation; exact usage reservation is recovered across UTC midnight and kept conservative. D1/in-memory parity and crash/replay/concurrency tests pass.
- **Offline CPU evidence:** writing scorer reduction 64.7% with exact output equality; modern London-time conversion reduction 61.1% with exact result equality; 37 offline Node/V8 test areas. These do not establish Cloudflare CPU compliance.
- **Live CPU/RST incident:** Cloudflare Observability 48-hour scheduled sample p95/max CPU 1,113 ms, average 669.8 ms, p95 wall 145,971 ms; eight RST-RUN-001 failures on 21 December. The 19:15 trace had 829 ms CPU and 84,739 ms wall time, but no underlying caught-exception frame was exposed.
- **Release decision:** NOT READY. No production Workflow binding/resource, Firecrawl API secret or automatic rendered capture exists; no complete account-wide Free usage gate exists; RST-RUN-001 root cause and live CPU compliance remain unresolved. Keep PR draft/unmerged. No deployment, production migration, secret/resource change, public write or Firecrawl credit use occurred.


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
