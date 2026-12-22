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
