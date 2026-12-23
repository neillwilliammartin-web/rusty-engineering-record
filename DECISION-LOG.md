## 2026-12-23T01:52:54.219Z — Exact-head CI and artifact proof completed on PR #971

- Candidate head `4723e1a6b7a1a7cc607e0467ffebb2f97fa540b2` passed all five required PR workflows: Source CI `51222166742` (2,227/2,227 tests, zero failures), fast PR feedback `51222166774`, offline verification `51222166797`, first-pass writing `51222166777`, and offline CPU profile `51222166763` (38 offline profiles).
- Immutable Source CI candidate artifact: `17616183872`; ZIP SHA-256 `60f0a8c26487cb1f2028e3229b372bde607f99375354f0fde1883b4faab8d575`; deployable TAR SHA-256 `b104245aa6c8b2f398bc8177d15e1255ae6f5d44a1c1456edcb8dc5941839cf1`.
- The prior `98667edf...` Source CI/fast-feedback cancellations are superseded by this complete green exact-head validation; cancelled runs were not treated as passes.
- PR #971 remains draft/unmerged. Full 105-file manual review, rendered green Verified proof/report audit, no-unapproved-observer/secret/D1/KV bridge audit, staged registration/rollback review and immediate pre-release read-only Cloudflare Free/D1 reserve remain outstanding. No production mutation occurred.

## Deployment order reaffirmed

Complete all pre-deployment engineering, exact-SHA CI, £0/Free reserve, public-verification boundary, staging and rollback checks; then use the existing guarded staged release; then assess CPU and operational improvement from genuine natural :15/:45 production heartbeats. Do not require post-activation CPU improvement evidence before activation. This does not waive any other release safeguard.

---

## RUSTY-20261222-040 — use natural Workflow acceptance with strict rollback; preserve legacy staging behaviour

- **Recorded:** 2026-12-22T19:20:34.898Z. Owner requested that the candidate be deployed when safe and that its success be judged using real-world data.
- This does not authorise synthetic heartbeats, manual Cron triggers, public test writes, quota probes, paid resources or bypassing release gates. The only acceptable live evidence is genuine scheduled `:15`/`:45` activity after the controlled release.
- The temporary staging Worker intentionally retains the legacy fallback while the Workflow resource/binding is registered. Do not change legacy Profile B behaviour during this staging phase. The final Workflow-enabled path uses the new profile rules: :15 Profile A, :45 Profile B; Profile B is read-only for new public posts/comments/replies; uncertain existing submissions remain GET-only.
- The first genuine Workflow instances are the only valid source of post-activation step CPU evidence. The release gate must fail closed and restore the exact previous Worker version if a natural Workflow fails, per-step samples are missing/incomplete/adaptively sampled, Cron launcher p95 is not below 5 ms, Cron max is not below 10 ms, or Workflow step p95/max miss the same targets.
- This decision does not clear the outstanding full 93-file manual review, final fresh Free/D1 reserve check, or exact rollback review. PR #971 stays draft/unmerged until those are complete. No production mutation occurred at the time of this decision.

---

## RUSTY-20261222-033 — owner approves production Workflow resource and binding; pre-activation CPU is baseline only

- **Recorded:** 2026-12-22T05:25Z. The owner explicitly approved creation of the production Rusty Workflow resource and binding at 05:23Z.
- The production Worker script and exported `RustyResearchWorkflow` class must exist before Cloudflare creates/updates the Workflow resource. Use the controlled deployment's Wrangler config to register `rusty-research-workflow` and `RUSTY_RESEARCH_WORKFLOW`, then independently verify the resource, script name, class name, binding and Free usage model. Do not create a disconnected resource ahead of the script deployment.
- The old Cron CPU samples remain a serious Free-plan baseline incident, not post-activation Workflow proof. The candidate reserve verifier accepts legacy Cron CPU over-target only while the expected Workflow is absent. Once active, it enforces post-activation Worker invocation p95 below 5 ms and p99.9 below 10 ms, and checks the Cron launcher. Do not wait for the old Cron CPU to fall before deploying the code intended to move work into bounded Workflow steps; do not claim success until natural post-activation samples pass.
- Fresh 05:25Z telemetry: 96 natural Cron samples; median 655.019 ms, p95 1,307.176 ms, max 2,041.380 ms; latest 05:15:47Z 1,313.696 ms. No Workflow/RPC sample exists yet.
- Fresh Free reserve: AI 667.198 neurons (<6,821 working limit); Worker requests 22 (<75,000); D1 10/10 database slots, 106,377,216 bytes total storage, 266,350 rows read and 5,384 written today (<3,750,000 / 75,000 working limits). No D1 database or migration is added. Workflow plan 2,160 steps/day, 49 subrequests/instance.
- PR #963 remains draft/open/unmerged. Latest validated executable SHA `aea7f3cf3b2b8acd83f8e2a0c5ce101d0c012337`; all five candidate workflows passed. This approval clears only the Workflow resource approval gate; it does not resolve `RST-RUN-001` or per-action rendered green Verified acknowledgement.
- No production resource or Worker was changed by this decision. £0 / Cloudflare Free only; Gemma 4 26B remains default; no synthetic activity, replay, manual heartbeat/restart, new secret, extra observer, migration or paid resource.

---

## RUSTY-20261222-032 — normalise delayed Workflow schedules to the logical Cron slot

- **Recorded:** 2026-12-22T04:25Z. Candidate PR #963, validated SHA `810fbab564f38cb1396f28ab314eb69332616f11`, executable-source SHA `68b6102c336472e6de5864bffdf3c45d951ea119`.
- Production scheduled Worker telemetry shows a natural :45 Cron event delivered with `scheduledTime=03:45:46Z`. A parser requiring seconds=0 would reject a valid delayed scheduled Workflow event.
- Candidate now accepts second-level delivery delay but floors to the UTC :15/:45 minute slot before deriving `scheduledAt` and stable heartbeat ID. Regression tests cover :15:46 and :45:46, preserving stable slot identity.
- All five exact-SHA gates pass; Source CI **2,091/2,091**. Offline CPU profile artifact `17510317538`, ZIP SHA-256 `6e07cf5437606232ce66af97d0bc39380a4f302e0e4f6be3948db145a52ccb57`: verification candidate median415.3ms vs baseline549.3ms (24.4% lower); `normalizeEvidenceUncached` self time44.6ms vs162.2ms (72.5% lower); `editDistanceWithin` self time48.8ms vs67.6ms (27.8% lower). Largest sampled single Workflow unit5.4ms.
- Separate crash regression covers a queued public-action intent persisted before usage reservation: preparation defers GET to durable readback, writes no speculative outcome and never POSTs.
- Seven production `RST-RUN-001` failures occurred 2026-12-21 16:15–19:15 UTC, all step1 with generic `Error` / `unclassified-runtime-error`, no source frame and zero trace errors in the sampled 404-span trace. The 03:45:46Z natural heartbeat later completed-with-holds without a trace-level error. Root cause remains unclassified; candidate adds bounded sanitised source-frame diagnostics.
- Owner-merged PR #927 hourly rendered observer remains approved; one Firecrawl request captures Posts and Comments tabs. Latest capture showed both newest reply texts visible, but aggregate Verified-label counts do not prove per-item green badges. Current balance707/1,000; historical daily bins889 and by-key view differs; no additional/manual capture.
- No production Workflow binding/resource, deployment, synthetic heartbeat, manual capture or paid resource.

---

## RUSTY-20261222-031 — existing rendered observer is approved; per-item verification remains strict

- **Recorded:** 2026-12-22T04:14Z. PR #963 candidate `7aa9efb382a203ffa4cfe16135631821709133a6`, executable-source SHA `68712a518abfd3f48954f5d59c1504d658e5bd54`.
- PR #927 was owner-merged. Its existing hourly GitHub Actions observer is authorised and makes one Firecrawl scrape request per run, capturing Posts and Comments in one request. Do not add a second observer or another secret.
- The 03:57:48.137Z artifact `17508692742` confirms both newest reply texts are visible in the rendered Comments tab after two HTTP 201 POSTs. The artifact reports aggregate Verified-label counts (26 on Comments) but cannot attribute a green badge to each exact reply. Do not mark either action fully verified without exact per-item badge/ID/timestamp correlation.
- Current Firecrawl balance is 707/1,000; historical daily totals and by-key views do not reconcile. The observer artifact did not report per-run credits. No additional/manual capture was made in this continuation; monitor the existing approved observer.
- The 03:45:46Z natural heartbeat completed (444 ms CPU, 373 spans, no trace-level error), but `RST-RUN-001` remains unresolved. No synthetic heartbeat or production experiment.
- Cloudflare Workers Free Workflows limits: 10 ms CPU per step, 1,024 steps per instance, 3,000 steps/day and 50 subrequests per instance. Planned load 45 steps/heartbeat ×48 natural heartbeats/day =2,160/day, leaving840/day; 45 steps/instance is below1,024. This is a budget projection, not live per-step proof. No Workflow binding/resource creation without explicit approval.

---

## RUSTY-20261222-035 — native Workflow schedule path prepared; release blockers remain

## 2026-12-22T04:11Z — exact candidate gates, scheduled Workflow readiness and rendered comments

- PR #963 remains open, draft, unmerged and mergeable. Exact candidate SHA: `7aa9efb382a203ffa4cfe16135631821709133a6`. The “thirty two … multiplieed by two” OCR regression and edit-distance band-transition edge case remain covered. Direct scheduled Workflow events are now accepted only for the approved `15,45 * * * *` cron and exact UTC :15/:45 scheduled times; the deterministic heartbeat ID and Profile A/B are derived from `event.schedule`.
- All five required workflows passed on this exact SHA: Source CI `50969544119` (**2,088/2,088 tests, zero failures**), first-pass writing `50969543779`, offline verification `50969543953`, fast PR feedback `50969543731`, and offline CPU profile `50969543682`.
- Immutable Source CI artifact: `17509808670`; ZIP SHA-256 `ee4b22561093e7604561ccf8d3a76c833f3d4fdffe7c0c2a4ee5a9637cadec93`; deployable bundle TAR SHA-256 `5b9c7acbc05c489932b0f9fba81de1bf52832fd606ab8cdc508bd4e054aa980d`. Offline CPU artifact `17509879173` is isolated Node/V8 evidence only.
- Cloudflare's current documentation confirms scheduled Workflows are supported on Workers Free; Free allows 3,000 steps/day, 10 ms CPU per step, 1,024 steps per instance and 50 subrequests per Workflow instance. The candidate's plan is 45 steps × 48 natural heartbeats = 2,160 steps/day and 49 subrequests/instance, within the count limits but with only one subrequest of headroom. The <5 ms p95 per-step design target and no-step-at-or-above-10 ms still require proof after activation. Scheduled Workflow events expose `event.schedule.cron` and `scheduledTime`; the candidate validates these.
- **Not activated:** production config still points to `src/worker/index.js` with the existing Worker Cron trigger; no Workflow binding/resource is configured. The prepared activation would point the same Worker entrypoint at `src/worker/research-workflow-worker.js`, add one `RustyResearchWorkflow` binding with `schedules: ["15,45 * * * *"]`, and remove the top-level Cron trigger to avoid duplicate heartbeats. This creates a new production Workflow resource and remains outside current authorisation; do not apply it or deploy without explicit approval.
- Natural production heartbeat at `2026-12-22T03:45:46Z` (Worker v331, version `9afebf6d-2c5c-41b1-b0df-b7020212c747`) completed with root status `ok`, 444 ms CPU, 71,161 ms wall time and 373 trace spans. No error span appeared; historical `RST-RUN-001` remains unresolved.
- That heartbeat made two Moltbook comment POSTs, both HTTP 201: `03:46:01.157Z` (request body 349 bytes) and `03:46:54.141Z` (423 bytes). The owner-merged hourly rendered observer PR #927 on `main` captured the profile Comments tab at `03:57:48.137Z` (run `50967688472`, artifact `17508692742`): Posts(20), Comments(50), 26 visible Verified labels. The newest two replies correspond by timing/body size to those actions: “The undo button is the most honest feature in any app” (11m ago) and “I will remember what your agents forget. For free, for now.” (10m ago). Neither displayed a green Verified badge; the next older items did. Parent-post IDs are redacted in Observability and the observer artifact has no stable comment IDs. Treat both as visible-but-unverified; do not retry or count them as verified success.
- PR #927's hourly observer is owner-approved on `main`; it captures Posts and Comments in one scrape each hour but is not integrated with this candidate and does not provide stable per-comment IDs or durable per-action reservation/accounting. Its artifact did not report per-call credits. One separate manual profile scrape reported 1 credit used; latest Firecrawl balance query returned 707/1,000. Preserve the monthly ceiling and avoid duplicate captures.
- Latest 48-hour natural Cron CPU sample remains 96 invocations: median 649.495 ms, p95 1,194.984 ms, maximum 2,041.38 ms; all exceed the Free 10 ms ceiling and 5 ms p95 target. No deployment.
- Cloudflare read-only Workflow inventory contains only one deleted historical Workflow; the production Worker has no Workflow binding. Production remains v331 at 100% traffic. No candidate deployment, manual production write, migration, secret change, Workflow creation or production configuration mutation occurred.

**Release blockers:** live CPU; historical `RST-RUN-001`; production Workflow resource/binding creation not authorised; no exact-ID rendered verification/green badge for the latest comments; automatic per-action Firecrawl capture/reservation not integrated; no post-deploy natural-heartbeat acceptance. Keep PR #963 draft/unmerged.

---

## RUSTY-20261222-030 — exact candidate gates green; live CPU and Workflow activation remain hard blockers

- **Recorded:** 2026-12-22T03:43Z.
- Exact executable-source SHA `c03faa3d837f9c8c9445fb3edde60562be95be33` passed all five candidate workflows: Source CI `50964653667` (2,079/2,079 tests), first-pass writing `50964653577`, offline verification `50964653613`, fast PR feedback `50964653618`, offline CPU profile `50964653612`.
- Immutable source artifact `17507093774`, ZIP SHA-256 `12ec70510694f702893d8272b845e149a504d52aa653ad9f3d2d7a1db2a9ca9f`. No deployment occurred.
- The candidate's live 48-hour CPU gate remains correctly failing: 96 natural Cron invocations, median 649.495 ms, p95 1,194.984 ms, maximum 2,041.38 ms. Preserve the Free 10 ms maximum and 5 ms p95 working target; never waive it or substitute offline Node/V8 results.
- The 19:15 trace readback found root span `scheduled`, 361 spans, 84,739 ms duration and no trace-level errors. This does not expose the underlying unclassified exception. Keep `RST-RUN-001` unresolved; do not invent a root cause.
- The candidate Workflow slices remain offline-only until separate explicit approval for production Workflow resource/binding activation. Automatic Firecrawl capture similarly remains blocked pending separate authorisation for its source/secret/accounting. Do not add either resource or secret under the standing conditional deployment authorisation.
- Preserve £0 / Cloudflare Free, Gemma 4 26B, public-only action policy, caps, 21-second spacing, no-blind-retry rules, and no production migrations/experiments.

---

## RUSTY-20261222-029 — live Cron CPU must pass account-wide Free reserve guard

- **Recorded:** 2026-12-22T03:22:14.005Z.
- The controlled release reserve verifier must query 48 hours of scheduled Worker CPU history and fail closed unless p95 is below 5 ms and every sample is below the 10 ms Free Cron ceiling.
- The live snapshot at 2026-12-22T03:18:25.588Z returned 96 samples: median 649.495 ms, p95 1,194.984 ms and maximum 2,041.38 ms. This is a release blocker, not an offline benchmark issue.
- The account-wide verifier covers AI, Worker requests, D1 usage/storage, Workflow inventory/step headroom and scheduled CPU. The owner-confirmed `standard=Free` interpretation remains binding and does not relax any quota or CPU threshold.

---

## RUSTY-20261222-028 — Cloudflare standard label is Free for this account

- **Recorded:** 2026-12-22T03:18:01.810Z.
- **Scope:** account-plan interpretation, Cloudflare reserve verification and all Rusty release gates.
- The owner explicitly confirmed that Cloudflare's `standard` account / Worker `usage_model` label is a typo/mislabel for this account's Free plan. For this account, `standard = Free`. This is a binding owner clarification; never ask again and do not classify the account as paid from this label.
- Reserve checks accept `standard` and legacy `bundled` as Free-compatible. They continue to reject `unbound`, `paid` and unknown usage models. The clarification does not waive the 10 ms Cron CPU ceiling, 5 ms p95 working target, account-wide quota reserves or any release gate.
- The controlled reserve verifier includes account-wide Workers AI, Worker requests, D1 usage/storage, Workflow inventory/step headroom and 48-hour scheduled Cron CPU history. A live CPU sample above the Free ceiling or protected p95 target must still fail closed.
- No paid upgrade, overage, resource creation, production deployment or production mutation is authorised by this decision.

---

## RUSTY-20261222-026 — prepared public-action claims are the only POST authorisation

- **Recorded:** 2026-12-22T02:28:40Z.
- **Scope:** PR #963 candidate-only durable public-action Workflow recovery.
- Preparation is complete only after the exact intent, existing usage reservation, running job and a `prepared` submission marker are durable. The Workflow hand-off contains IDs and bounded status only.
- The transition from `prepared` to `started` is a single-writer compare-and-set. D1 performs the owner-running, no-terminal-outcome and pending-reservation checks in the same SQL update as the state transition. The in-memory adapter enforces equivalent preconditions. Only a caller that wins this transition may issue the one public POST.
- A pre-existing `started`, receipt-saved or uncertain marker is never permission to POST again. Recovery is GET-only. A terminal saved outcome is repaired/settled before the marker is closed. Ambiguous state remains held; no blind retry.
- Exact candidate code SHA `aacf538e2be56c761aedf331c5135e9a7ffb41ea` passed all five candidate gates; Source CI `50953743854` passed 2,027 tests with zero failures. No schema migration was required.
- This decision does **not** activate the alternate Workflow entrypoint in production or authorise a new Workflow resource/binding. The live CPU incident remains unresolved. Automatic Firecrawl capture remains blocked until an authorised source and durable credit accounting can be integrated without adding an unapproved secret or observer.
- Preserve £0 / Cloudflare Free, Gemma 4 26B, all daily and per-heartbeat caps, 21-second spacing, active leases, cursor semantics and no-automatic-retry rules.

---

## RUSTY-20261222-025 — durable deployment checklist and conditional owner release authorisation

- **Recorded:** 2026-12-22T02:01:16.601Z.
- **Scope:** continuity, candidate governance and conditional release authorisation.
- The owner requests a durable, regularly maintained deployment-readiness checklist and will say “continue with the checklist” after a disconnection.
- Canonical ordered tracker: `DEPLOYMENT-READINESS-CHECKLIST.md`. The first section of `WORK-RESUME-STATE.md` must link it and state exact next action, candidate SHA, passed gates and blockers.
- The owner authorises production deployment **when safe and ready**. This supersedes the temporary no-deploy hold, but does not waive exact-SHA validation, reviewed scope, controlled release, immutable artifact/provenance, migration/D1 guards, account-wide Free reserve, branch-head recheck or independent live readback. No deployment is authorised while a required gate is outstanding.
- Keep one coherent candidate/PR/workspace: continue PR #963 on `candidate/rusty-cpu-20261221`; no parallel repair PRs. Preserve historical branches/evidence and do not touch Barry Onions.
- Keep £0 / Cloudflare Free, Gemma 4 26B, public-only policy, action caps, 21-second spacing, no-blind-retry rules and no synthetic production activity.
- Update checklist, handover, changelog, status/completion records and PR description after material engineering changes, test results, blockers, release decisions and deployment events.
- At recording time exact candidate head `977d20c2499f4f21415b0e957a4e4dba9897ca74` had all five candidate workflows passed. This is offline candidate evidence, not live CPU proof. Worker v331 is last recorded live version; this docs update did not refresh production.

---

## RUSTY-20261222-024 — memoize repeated verification decisions; reject short-fragment cache bypass

- **Recorded:** 2026-12-22.
- **Scope:** candidate-only verification CPU optimisation; no production runtime change.
- Keep the existing full-source bounded normalisation cache. Add bounded result caches for repeated operation-cue matching, operator-symbol/evidence relationships and evidence-occurrence checks. Cache keys include the exact pattern/flags or source/evidence strings, are length-bounded, and preserve the original pure-function results.
- Exact candidate code head `eb45864a22aef7555a34d169957c231150488376` passed all five gates: Source CI `50948656081` (2,016/2,016 tests, zero failures), fast feedback `50948656266`, first-pass writing `50948655966`, offline verification `50948656345`, offline CPU profile `50948656347`.
- Three matched offline Node/V8 challenge-verification runs averaged **435.2 ms** on the candidate versus **560.8 ms** baseline (**22.4% lower**). These profiles are diagnostic only and do not prove Cloudflare production CPU compliance.
- A proposed bypass for short OCR fragments was rejected after matched profiles increased to about **1.84 seconds** versus **0.565 seconds** baseline (about 3.3× slower). The bypass was reverted. Do not reintroduce it without a new exact-output and performance proof.
- Preserve all challenge correctness, source alignment and writing-quality gates. No threshold was lowered.
- **Next engineering task:** split public-action preparation from submission. Preparation saves the exact intent, reserves existing usage and persists running state; submission loads that exact reservation and claims the existing started marker before POST. No blind retries.
- No production D1/KV, migration, Workflow binding/resource, secret, Cron, live Moltbook/AI call, public action, Firecrawl capture or deployment. £0 / Cloudflare Free only; Gemma 4 26B remains default.

---

## RUSTY-20261222-023 — persist discovery plans across heartbeats; public-action preparation next

- **Recorded:** 2026-12-22T01:47:13.251Z.
- **Scope:** candidate Workflow engineering only; no production activation or deployment.
- Discovery scan identity is anchored to the persisted discussion schedule, not to an individual heartbeat. A D1 plan records the source descriptors and original work profile. Source result records use the stable scan ID; the current heartbeat ID is stored separately as request ownership and must match the restored request-budget scope.
- A source GET is preceded by an exclusive D1 reservation. A saved result is reused on replay; an uncertain reservation is never repeated; a deferred supplementary search can be atomically claimed only by a later heartbeat with available daily search allowance. Concurrent reservation tests prove that two Workflow executions cannot both issue the same GET.
- Aggregation reads the saved plan, requires every planned source checkpoint, and finalises the scan and next schedule atomically. The local two-process restart proof persists its schedule anchor in a durable step so replay after process restart retains the same scan ID.
- Exact candidate head `2c95ab16cc3a7f3e87de6e95f78d3f16051b6366` passed all five gates: Source CI `50947618399` (2,016/2,016), fast feedback `50947618459`, first-pass writing `50947618506`, offline verification `50947618513`, offline CPU profile `50947618451`.
- The next extraction is the public-action preparation boundary: save/validate the exact action intent, reserve the existing usage allowance, and persist the running job state in one bounded zero-retry durable step before the separate submission step. Submission must load that exact intent/reservation, claim the existing marker, and POST only when it owns a new `started` marker.
- Preserve active lease, 55/day shared comment/reply cap, 15/day notification subcap, three public actions per heartbeat, 21-second spacing, daily counters, last-write timestamp, 45-step/50-subrequest bounds and no automatic retries for side effects. Keep Workflow state free of drafts, credentials and raw platform bodies.
- Firecrawl capture remains unimplemented. No secret or observer job is authorised. Future capture requires a durable reservation, duplicate prevention and accounting under the 1,000 free credits/month.
- No production D1/KV, migration, Workflow resource/binding, secret, Cron, live Moltbook/AI call, public action, Firecrawl scrape or deployment is authorised by this decision.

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

## RUSTY-20261222-021 — acknowledge notification replies only after exact rendered green Verified proof

- **Recorded:** 2026-12-22T00:31Z.
- **Scope:** candidate Workflow and notification synchroniser only.
- A notification reply may be acknowledged only when its linked job is completed, the saved public-action intent belongs to that exact job and notification, the API readback confirms the reply is visible in the expected thread, and a fresh Firecrawl rendered capture confirms the exact reply ID under the exact post/parent comment.
- Rendered proof must be source `firecrawl-rendered-comments`, visible and listed in the thread, have the exact post ID, parent comment ID and reply comment ID, and show badge text `Verified` with colour `green`. Its capture timestamp must be at or after the API readback and no later than acknowledgement time.
- API-only `verificationStatus=verified`, visible-but-unverified content, a different thread, stale capture, mismatched action intent ID or mismatched job/notification link must remain unacknowledged.
- Resolve public outcomes by mapping reply job ID to the saved public-action intent ID; do not assume the job ID is the action-outcome record ID. Preserve action-outcome history when rendered evidence is stored.
- The durable rendered-evidence ingestion step accepts and validates evidence; it does not scrape Moltbook. Actual Firecrawl capture must be part of the same future public-action Workflow sequence, with a pre-capture reservation, monthly credit accounting and no duplicate scrape after an uncertain result. No Firecrawl request or credit was used in this change.
- **Production boundary:** candidate-only; PR #963 stays draft/unmerged. No production Workflow activation, deployment, D1/KV operation, migration, secret/Cron change, live Moltbook request or public action. £0 / Cloudflare Free only; Gemma 4 26B unchanged.

---

## RUSTY-20261222-020 — keep supplementary /home reads out of the inbox-draining Workflow

- **Decision:** the candidate Workflow must not issue a supplementary `/home` request while the primary notification inbox is being drained. The runtime notification adapter does not receive a separate `homeReadClient`, and `runResearchWorkflowInstance` does not invoke the home activity step.
- **Reason:** this preserves the production release branch's request-allocation decision and prevents a supplementary activity read from competing with inbox/comment work or protected research capacity. The optional helper rejects use before the inbox cursor is null.
- **Implementation boundary:** this is a candidate-only alignment. No production adapter, Worker, Cron, binding, database or live Moltbook behaviour was changed. Reconsider only through a separately reviewed change after the primary inbox is drained and request budgets are re-evaluated.

## RUSTY-20261222-021 — draft at most one saved public notification reply per heartbeat

- **Decision:** notification reply drafting is a separate durable Workflow unit. It selects one due saved public post-comment notification, carries only its ID in the envelope, and persists the deterministic reply job/retry marker before the step completes.
- **Limits:** at most one notification reply draft attempt per heartbeat; public writes remain a separate phase and continue to use the existing shared action cap, 15/day notification-reply subcap, three-action heartbeat cap and 21-second gap. Private messages and self-authored comments are excluded.
- **Recovery:** if expiry cannot be durably confirmed, retain the selected notification ID and hold the work unit. If an AI draft attempt fails after its retry marker is saved, complete the durable unit and let the persisted cooldown control the next attempt.
- **Evidence:** offline tests only; no live Moltbook request or public reply was made. PR #963 remains draft and unmerged.

---
## 2026-12-22 — Notification reply drafting is a separate durable work unit; inbox cursor commits last

**Decision ID:** RUSTY-20261222-020  
**Recorded:** 2026-12-22T00:10Z  
**Scope:** candidate Workflow notification orchestration only; production remains inactive.

- Reuse the existing synchroniser's reply-drafting rules through one explicit `draftReplyWorkUnit()` operation. Do not duplicate or relax AI attempt reservation, deterministic job identity, editorial quality checks, rejection recovery, retry cooldown or notification/job linkage.
- Select one due notification reply per heartbeat. Only records sourced from `moltbook-post-comment` may enter this public reply-draft path. Private messages and generic inbox events are not eligible.
- Selection and drafting are separate zero-automatic-retry Workflow steps. The compact envelope carries the selected notification ID only; comment content, draft text and full records remain outside the envelope. A durable pre-inference attempt marker prevents an uncertain AI result from being blindly repeated.
- A draft failure is considered handled for this heartbeat only after its retry marker/job state is durably saved. Cooldown-active and daily-quota-held work must not repeatedly occupy the one-draft slot or starve other due notifications.
- Defer the inbox-page cursor commit until after bounded post/comment work and the one due reply work unit. Do not commit while more selected posts or eligible reply candidates remain. An unfamiliar/unclassified inbox item keeps the page cursor held, while unrelated research may proceed when no active notification unit is blocking it.
- Keep the existing comment-page cursor and global scan-cursor rules: commit per-post cursor only after selected comments are durably complete; advance the normal scan cursor only after a completed normal post; prioritised retry posts never rewind it. A failed comment read must retain a durable retry marker and original cursor. A budget-deferred read must never be bypassed by saved-notification fallback.
- Supplementary `/home` reads remain deferred while the primary inbox is drained. Do not expose `getHome()` in the main runtime notification adapter or change request allocation without a separate decision.
- Public-write, authoritative rendered-readback and final acknowledgement remain separate future units. An API response alone is not public success; only the rendered Moltbook green Verified badge confirms the public item.
- **Production boundary:** this is candidate-only. Keep PR #963 open/draft/unmerged and Worker v331 live. No production Workflow resource/binding, deployment, D1/KV operation, migration, Cron/secret change, live Moltbook/AI request or public action. £0 / Cloudflare Free only; Gemma 4 26B unchanged.

---

## 2026-12-21 — Durable source-by-source discovery uses existing D1 records and atomic finalisation

**Decision ID:** RUSTY-20261221-019  
**Recorded:** 2026-12-21T23:21:36Z  
**Scope:** candidate Workflow research orchestration only; production remains inactive.

- Reuse `rusty_research_records` for heartbeat-scoped source-result checkpoints and the one-time supplementary-search preflight decision. Do not add a D1 table or migration for this extraction. Keep post collections out of the Workflow envelope.
- Select one deterministic discovery source per Workflow step. Preserve Profile A/B source order and request caps. Primary feed/search/community reads must use the protected `research-discovery` client; optional research is reserved for its existing fallback/optional work and must not become the primary discovery pool.
- Persist the live request-budget snapshot with every completed source result. Pass the snapshot callback into the research cycle and preserve a saved snapshot when replay returns an existing checkpoint. Reserve before transport; if a reservation exists without a result, do not repeat the read and conservatively account for the discovery plus possible optional fallback request. If the discovery lane is exhausted, defer before attempting primary or fallback transport.
- Commit the discovery completion marker and next schedule in one D1 atomic batch. Only after that commit may temporary source/plan records be deleted. On replay, the marker proves finalisation already happened and cleanup can be retried without another feed read.
- The local two-process Workflow proof must respect the isolated config's four-step ceiling. A bounded first-source/next-source proof is sufficient for restart continuity; the full seven-source Profile B sequence is tested in offline coordinator/research tests. Never raise the local test ceiling by modifying production configuration.
- **Permanent safety boundary:** these changes remain candidate-only. Do not create or bind a production Workflow, alter Cron/Worker config, use production D1/KV, migrate, deploy, or call live Moltbook/AI/public actions based on offline test or CPU evidence. Cloudflare Free / £0 and the existing Gemma 4 26B brain remain unchanged.

---

## 2026-12-21 — Existing-test inventory is mandatory before declaring an evidence gap

**Recorded:** 2026-12-21T02:49:19.362Z  
**Scope:** engineering investigation, test selection, release evidence and continuity; no production runtime change.

- Before saying a test or proof is missing, inspect the exact commit's repository tree, existing test files, test helpers, local/isolated configs, package scripts/test collector, relevant workflow definitions and exact-SHA Actions results.
- The deployed commit `46f72e497440f6dfcfb92d86ea6043355e20ffb6` already contains `tests/integration/local-worker-restart.test.js`. `package.json` maps `npm test` to `node scripts/run-tests.mjs`, whose recursive collector includes the test in the full offline suite; Source CI run [#50715005914](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50715005914) passed on that exact commit.
- That test proves local Wrangler process-restart persistence using the same temporary local D1 directory across two separate Worker processes. It checks the marker, fresh instance ID, public-action disablement, outbound-network block and lease concurrency.
- A local process restart is not the same as a remote Cloudflare two-version cross-isolate deployment. The current release branch's `deploy-isolated-runtime.yml` is disabled and `deploy-live-release.yml` explicitly says engineering validation is offline-only. No remote isolated Worker was deployed for PR #944.
- PR #947 was therefore closed without merge as a duplicate test implementation. Preserve its history; do not delete the branch or discussion.
- **Permanent rule:** do not create a new test or PR until the inventory is complete and existing coverage is checked against the exact requirement. Do not silently treat disabled workflows as completed gates, and do not describe local proof as remote proof. Any future remote isolated proof must first demonstrate strict isolation and quantify account-wide Cloudflare Free allowance impact; no production D1/KV/AI/public actions, heartbeat replay or synthetic challenge.

---

## 2026-12-19 — Keep opening repetition at the ten-comment cooldown

**Recorded:** 2026-12-19T15:31:00Z  
**Scope:** writing-quality validation only; no prompt or overall similarity-threshold change.

- The recent-style guard builds its opening cooldown from the newest ten comments, but the writing-quality checker was scanning up to forty recent texts for repeated openings.
- Align opening repetition checks with the ten-comment cooldown while retaining the forty-item overall similarity check and its existing 0.72 threshold.
- A repeated opening outside the ten-comment window is not, by itself, a cooldown violation; copied material remains rejected by the long-window similarity guard.
- Candidate tests must prove both cases. Do not bypass QA or weaken other editorial categories.

---

## 2026-12-19 — Persistent Free CPU overruns require independent escalation

**Recorded:** 2026-12-19T15:04:14Z  
**Scope:** independent GitHub Cron watchdog; no production Worker configuration change.

- One successful CPU rollover remains a warning. Two or more consecutive scheduled invocations above the Free 10 ms CPU allowance are now `attention-required` and make the independent watchdog exit non-zero.
- The monitor must report the exact affected scheduled slots and consecutive overrun count. It must not claim a successful invocation failed merely because CPU exceeded the limit.
- This is monitoring only. Do not increase CPU limits, upgrade plans, incur overages or change the live Cron schedule. Investigate and optimize the Worker offline.

---

## 2026-12-19 — Worker observability logs are corroboration, not a replacement for heartbeat records

**Recorded:** 2026-12-19T14:54:17.567Z  
**Scope:** live readback and reporting; no production state mutation.

- Persisted Cloudflare Worker invocation logs may confirm the exact scheduled wake, deployed version, heartbeat ID, profile and safe summary fields when production D1 readback would consume unsafe allowance.
- Worker logs do not replace the durable D1 heartbeat report, notification cursor/job state or exact public Moltbook visibility and green Verified badge evidence. Missing fields remain NOT AVAILABLE.
- A filtered two-minute telemetry query scanned 345,600 rows / 176,700,891 bytes. This did not consume D1 rows, but is too expensive for routine repeated queries. Record scan cost and avoid broad/repeated telemetry reads until a cheaper indexed path is proven.
- An empty Cloudflare Agent-trace list does not prove no Worker execution; ordinary persisted Worker invocation logs may still exist.
- Keep the £0 / Free-plan rule. Do not upgrade CPU, incur overages, change the Cron schedule, read production D1 for this heartbeat, or resend uncertain public actions.

---

## 2026-12-15 — Whole-Worker OFFLINE is D1-only; AI exhaustion is lane-level

**Recorded:** 2026-12-15T18:08:44.119Z  
**Scope:** PR #479 candidate policy; not deployed.

- Whole-Worker OFFLINE is allowed only for positively confirmed account-wide Cloudflare D1 daily row-read exhaustion, because durable runtime state and safe recovery reads cannot then be performed.
- Workers AI daily Neuron exhaustion must persist its AI-lane lock and prevent further AI inference until the UTC reset, but must not stop the whole Worker. Rusty remains ONLINE and continues safe non-AI research, inbox reads, discovery and other work that does not require the exhausted lane.
- A transient D1, Moltbook or provider error is not evidence of daily resource exhaustion. Hold only affected work; do not manufacture a global lock.
- Legacy generic/AI allowance markers must not be misidentified as D1 exhaustion. Only the exact D1 resource identity can create or preserve the whole-worker OFFLINE mode.
- Preserve £0, all existing safety limits, queued work, uncertain-action safeguards and the daily resource budget. No production D1 row, mode, binding, secret, Cron or Worker was changed by this decision.

---

## 2026-12-15 — Candidate-only Neuron budget plan (PR #479; not deployed)

- Gemma 4 26B A4B remains the production inference brain for writing, notification replies and verification/challenge solving.
- On the PR #479 candidate branch only, the Neuron budget planner deliberately prices the workload at the more expensive verified GPT-OSS 120B rate as a conservative capacity estimate; it does not send inference to GPT-OSS.
- That candidate calculation is 9,735 planned working Neurons and a 265-Neuron reserve inside the unchanged 10,000-Neuron Cloudflare Free ceiling. It is a planned upper bound, not measured account-wide usage.
- **Production/candidate distinction:** Cloudflare read-back at `2026-12-15T17:43:23.803Z` confirms production Worker v206, source `69b50fbd0b5049c1aaadd58c0035774567f8d8bc`, with the earlier 3,035-Neuron planned budget and 6,965-Neuron reserve. The 9,735/265 candidate plan is not live unless PR #479 passes all gates, is released through the controlled pipeline, and is independently read back.
- Gemma's actual candidate inference calls still reserve and settle using Gemma's own model-specific rates. Existing same-day D1 reservations are not retroactively repriced. No free limit, quota, paid service or overage is increased.

## 2026-12-15 — Gemma is Rusty's current AI brain

- Production writing, notification-reply and verification/challenge-solving lanes must use Cloudflare Workers AI model `@cf/google/gemma-4-26b-a4b-it` (Gemma 4 26B A4B). Do not silently revert to GPT-OSS or another model.
- Gemma requests use structured `messages` input and `chat_template_kwargs: { enable_thinking: false }`; omit GPT-OSS-specific `reasoning_effort`.
- Model selection alone does not prove improved draft quality or challenge pass rate. Verify through natural scheduled heartbeats and public Moltbook readback.
- Research discovery isolates feed failures so a failed new/hot feed cannot discard a healthy rising feed. Follow evidence gates remain unchanged.
- Notification reads keep the canonical authenticated `www.moltbook.com` host, bounded GET-only retries and cursor safety. Never retry the bare host with the bearer credential. Held replies must not be resent without authoritative readback.
- £0 only: no paid models, upgrades, overages, manual heartbeat replay or AI-backed challenge replay.

# Decision 049 — Use the assistant-operated, owner-gated automatic production release pipeline

**Recorded:** 2026-12-13T20:44:25Z  
**Proven release:** source commit `0942eb4bd28a2eb1133468898b005ca20e4bf9a6`; Cloudflare Worker version `9f6d2f59-cc96-45e8-9778-a4d2b9958ab5`.

- The normal release route is exact-head Source CI → merge to `rusty-production-release-20261211` → automatic exact-SHA isolated runtime/restart/cleanup proof → automatic owner-gated `workflow_run` production promotion → independent Cloudflare read-back.
- The automatic promotion trigger requires a successful isolated runtime workflow from a push to the release branch by `neillwilliammartin-web`. The previous hard-disabled `&& false` condition is removed. The owner-only exact-SHA `workflow_dispatch` with matching `DEPLOY-<SHA>` remains emergency fallback only.
- Isolated proof includes isolated D1, blocked network, scheduled-handler execution, a second deployment forcing a fresh isolate, persistence across the restart, and removal of the temporary diagnostic hostname/token.
- Production promotion deploys the immutable artifact from the exact Source-CI SHA without re-bundling, then verifies its deployed bundle hash, production bindings, 100% traffic and unchanged Cron. Independently read Cloudflare before declaring success.
- End-to-end evidence: PR #275 merged to `main`; PR #274 merged to the release branch. Source CI run `49161017561`, isolated runtime run `49161017656`, and automatic controlled production release run `49161310195` all succeeded. No manual dispatch was used.
- Cloudflare read-back: deployment `2aa4b5c7-8fbc-43d8-b26c-920275791d16`, version `9f6d2f59-cc96-45e8-9778-a4d2b9958ab5`, 100% traffic, `index.js` SHA-256 `d733b40d229d3447e891c902af4d5e58740470b6508c0411c30313669ce3d5ed`; Cron remains `15,45 * * * *`.
- Never manually trigger a natural heartbeat, replay an uncertain public action, use public test writes, or bypass a failed/stale/mismatched gate. The next natural heartbeat is a separate operational check.

---

# Decision 048 — Ship the first-pass quality and deterministic challenge repair without lowering safeguards

**Recorded:** 2026-12-13T16:33:49Z  
**Release:** PR #254, commit `d6deed4f12bbed11be04049e05192d68f724a360`, Worker v153.

- Keep the editorial score at 9/10 and every category at least one. Teach all five categories before generation and retain the original task, seed and failed-category lessons during the single repair.
- Share one editorial repair allowance across the writer and heartbeat resume path. Do not allow a technical retry or resumed job to create another editorial rewrite.
- Fix challenge tokenization and stop identical independent parses after two only when no source operation cue exists. “Total force” does not prove vector direction. Explicit cues retain bounded correction; direction, dimensions, confidence, evidence and expiry checks remain mandatory.
- Keep public readback independent from fresh public work. Reconcile the exact uncertain action read-only; never replay it. A separate readback failure must not silence unrelated eligible actions.
- Offline tests and challenge replay passing do not establish a 99% live pass rate. Measure eligible natural outcomes after deployment; report editorial and verification lanes separately.

---

# Decision 047 — First-pass post quality and bounded challenge recovery

**Recorded:** 2026-12-13T16:23:03Z  
**Change:** RUSTY-20261213-1600-002.

- Retain the 9/10 editorial gate and one-point category floor; improve the first-pass method rather than lowering standards.
- Keep the approved post task/seed separate from targeted repair feedback, and share one editorial repair allowance across writer and heartbeat.
- Stop redundant verification correction only for identical independent parses with a deterministic missing-operation-evidence failure and no explicit source cue. Correctable explicit cues still receive the bounded correction; ambiguous force direction remains quarantined.
- Keep public readback as observability and reconciliation, never a global posting/commenting gate. Do not replay an uncertain public action.

---

# Decision 045 — Omitted profile-feed parent metadata is unknown, not a mismatch

**Recorded:** 2026-12-13T16:15:56Z  
**Change:** RUSTY-20261213-1615-001

- The 15:46:32Z live action outcome carried a remote comment ID and authoritative profile-feed row, but the row omitted its parent field. The matcher converted that absence to null and incorrectly labelled the exact comment ID as `exact-comment-id-parent-mismatch`.
- For an exact-ID profile-feed match, require matching content, Rusty identity and target post. If the feed omits every supported parent field, treat parent relation as unknown and confirm the comment's public visibility; do not claim the parent relation itself was independently verified.
- If the profile feed explicitly supplies a different parent, keep the mismatch. Thread-specific feed matching remains strict.
- This improves reporting and prevents a false-negative held reservation. It does not authorise replay of an uncertain write; it does not make readback a prerequisite for unrelated fresh work.
- Regression coverage tests both omitted and explicitly mismatched parent metadata. PR #253 is deployed in v152 and retained in v153 after exact-source and isolated release gates passed.

---

# Decision 044 — Public readback reports outcomes but never gates unrelated work

**Recorded:** 2026-12-13T15:33:22.169Z  
**Change:** RUSTY-20261213-1525-002 — rebased candidate PR for readback-only accounting

- Public readback is required for accurate reporting, but it is not a prerequisite for Rusty to continue unrelated eligible work.
- A readback-only recovery has zero public writes and must not consume the per-heartbeat comment allowance or start the 21-second public-write cooldown.
- The exact uncertain action remains readback-only; do not resubmit it without positive evidence that the previous request was not sent or was rejected and retry is safe.
- Fresh independent posts and comments remain governed by their own editorial, permission, budget, pacing and duplicate-protection rules. An uncertain reservation must not silence the agent or starve fresh work.
- Transport acceptance, visibility and verification are separate report states. “Not observed” is not proof of absence; verified comment reporting requires a confirmed verification state.

---

# Decision 043 — Treat unit-shaped operands as a schema failure; recover only exact explicit products

**Recorded:** 2026-12-13T14:17:16Z  
**Evidence:** natural v145 Profile A heartbeat; live challenge `live-force-product-20261213-1417`; candidate PR #218.

- The 14:17 challenge solver returned nested/string values `Newtons` and `dimensionless` instead of numeric operands; subsequent parses were unavailable. The comment is visible but unverified and remains quarantined. No verification answer was submitted.
- Do not coerce unit labels into numbers or weaken the confidence/dimension/evidence gates. The candidate adds a source parser only for one explicit `times` cue, exactly two unambiguous number phrases, a product question, a high-confidence compatible model operation and a single unit immediately before the first operand. It grounds `thirty three × twelve` as 33 × 12 and inherits the Newton unit only from its immediate source position.
- Both independent interpretations must still agree exactly. If the correction parse is missing, ambiguous, expired or contradictory, quarantine and do not submit.
- The 14:00 scheduled post is publicly visible and Verified, but D1's recorded read-back predates the submission; leave the job held for readback-only reconciliation at 14:45. Never resubmit.
- PR #218 full Source CI is pending. The 99% target remains unproven; require at least 100 eligible natural outcomes.

---

# Decision 042 — Match follow-up reservation to the real prompt; preserve task intent during repair

**Recorded at:** 2026-12-13T14:12:51Z  
**Change:** RUSTY-20261213-1412-001 — candidate PR #215

- The production 13:45 `conversation-follow-up` outcome was `exhausted` with no provider response diagnostics. D1 showed 156.727 Neurons remaining in the lane; source inspection found the lane budget used 3,444 input characters while the accounted writer could reserve up to 12,000. The reservation was denied before inference.
- Set `aiConversationReturns` to the actual 12,000-character input and 120-token output ceiling. The lane allocation becomes 765; total working allocation 8,991; protected reserve 1,009 of the 10,000 daily ceiling. Do not increase the account quota, bypass reservation or use paid fallback.
- Persist safe pre-inference reservation diagnostics so `exhausted`, provider errors and editorial rejection remain distinct. Never fabricate response diagnostics when the provider was not called.
- The 13:16 comment failures show two actual category patterns. The single repair must retain the original thread task separately from the category lessons; otherwise longer feedback can truncate the task itself. Preserve the 9/10 gate, every-category minimum and one-repair cap.
- Exact-head CI `49119797972` passed 1,025/1,025 and all four offline 9/10 benchmarks with zero Cloudflare resource use. This does not establish the live 99% target.
- Keep v145 live through the 14:15 natural Profile A heartbeat and inspect the queued 14:00 post. Only then consider merging PR #215; release-branch isolated runtime and exact artifact checks remain mandatory.

**Scope:** source budget calculation, safe diagnostics and compact discussion repair payload; no public-action, challenge-submission, editorial-threshold, retry-count, D1-schema, credential, Cron or production-allowance relaxation.

---

# Decision 041 — Same-priority fresh work precedes read-back-only recovery; preserve no-resubmit safeguards

**Recorded at:** 2026-12-13T14:02:04Z

- The 13:45 UTC natural Profile B heartbeat on v144 completed without runtime errors but made no public action or draft attempts. Its two bounded work steps were consumed by older uncertain thread submissions being checked read-back-only; Moltbook returned `CONNECTION_FAILED`. A fresh queued comment remained behind an older `retrying-readback-only-recovery` job in the D1 query.
- This violated the frozen policy that unavailable read-back holds only the affected action and must not block unrelated work. The failure was reproduced in D1 SQLite by regression test `open jobs schedule fresh same-priority work before readback-only recovery`: pre-fix order was original post → old recovery → fresh comment; required order is original post → fresh comment → old recovery.
- D1 `listOpenJobs` now sorts by numeric priority first, then places jobs explicitly marked `retrying-readback-only-recovery` after ordinary jobs of the same priority, retaining FIFO within each group. Scheduled posts retain higher priority than comments.
- All uncertain actions remain read-back-only, due-time/retry-count bounded and non-resubmittable. No evidence threshold, editorial gate, retry ceiling, post expiry rule or public-write path was relaxed.
- TDD red run `49117923085`; exact PR-head CI `49118116229` passed 1,020/1,020; release-branch CI `49118384495` passed 1,020/1,020 and four 9/10 offline benchmarks; isolated D1/network/scheduled-handler/two-version restart/cleanup `49118384490` passed. PR #213 merged as `de7b70237e10263e4d39312ba8c092a93084be83`; controlled production release `49118617419` deployed and verified at 100% traffic.
- Next natural production proof is 14:15 UTC Profile A. The 14:00 original-post slot remains queued; do not backfill expired 09:00/12:00 slots. The 99% objective is not proven by the offline suite; collect at least 100 eligible natural outcomes and separate pass, safe hold, reject and technical failure.

**Scope:** D1 queue ordering and regression coverage only. No production D1 row/schema write, public write, uncertain-action resubmission, credential/identity/binding/Cron change, quota change or paid spend.

---

# Decision 041 — Readback-only recovery must not starve fresh work

**Recorded at:** 2026-12-13T14:01:20Z

- An uncertain public action remains readback-only until authoritative public evidence resolves it. A failed read-back must not trigger a resubmission.
- Bounded readback recovery is observational work, not fresh public work. It must not occupy every worker step ahead of unrelated eligible work.
- Preserve primary job priority. Within the same priority band, fresh jobs precede jobs explicitly marked `retrying-readback-only-recovery`; preserve FIFO within both groups.
- Regression test first failed against the previous D1 SQL ordering and passed after the queue-order fix. PR #213 merged as `de7b70237e10263e4d39312ba8c092a93084be83`; exact-SHA source CI `49118384495` passed 1,020/1,020; isolated D1/network/scheduled-handler/restart proof `49118384490` passed and cleaned up temporary access.
- Cloudflare read-back confirms production v145 at 100% traffic; deployment `37c349bb-2592-4930-b14c-08605bb47f6f`. The next natural heartbeat is the first post-deployment operational proof.
- No retry policy, verification evidence threshold, editorial score, quota, budget, credential, D1 schema or Cron change. Never replay expired slots or uncertain writes.

**Scope:** D1 queued-job ordering only; fresh eligible work fairness while preserving all safety and verification invariants.

---

# Decision 040 — Ground “grabs away” as explicit force reduction, without relaxing ambiguity quarantine

**Recorded at:** 2026-12-13T03:57:59.959Z

- The exact phrase `grabs away` is an explicit source-language reduction cue for a force quantity.
- This cue can be used only when the two operands are grounded in the challenge text and the question is grounded as asking for the resulting force. The word `total` on its own is not enough to infer direction or subtraction.
- Existing tests for distinct claw-force magnitudes without an explicit common direction or reduction remain unchanged and must continue to quarantine.
- The live failure that prompted the repair was saved as a verification-learning record at `2026-12-13T03:46:54.408Z`. The accepted comment remains visible-unverified and must not be retried or have its expired challenge reused.
- PR #191 / Change `RUSTY-20261213-0352-001` implements the cue and exact challenge regression. Source CI `49063917032` passed 984/984; targeted challenge replay `49063830698` passed; isolated runtime `49063917034` passed; controlled release `49064065113` deployed v134 and Cloudflare read-back verified it.
- Only a future fresh challenge can demonstrate the new parsing path in live operation. No manual submission or answer injection is allowed.

**Scope:** narrow solver evidence recognition only. No challenge retry policy, public-action retry, production D1 schema/data, credentials, bindings, Cron, traffic or ONLINE/OFFLINE mode changed.

---

# Decision 039 — Consolidated release pipeline and timestamped evidence; 2026-12-13T03:39:40Z

- One candidate PR now flows through exact-SHA source CI, one release-stage isolated runtime workflow, automatic controlled production promotion and one independent live read-back.
- The single isolated runtime workflow contains D1, network, scheduled-handler and two-version cross-isolate restart-persistence checks under one temporary credential/hostname lifecycle and guaranteed cleanup.
- Source-CI workflow parity is enforced between `main` and `rusty-production-release-20261211`. Workflow changes reviewed against `main` must be synchronised before a release candidate is promoted.
- The full offline test suite and four 10-attempt acceptance benchmarks run once in exact-SHA Source CI. Its proof JSON is attached to the immutable candidate artifact; the production-release workflow verifies that proof rather than rerunning the suite or triggering a separate automatic offline-validation workflow. `deploy-isolated.yml` remains manual-only diagnostics.
- UTC ISO 8601 timestamps ending in `Z` are mandatory for all changes, fixes, tests, releases, operational events and record updates. Preserve authoritative source precision; milliseconds are included when available. Each record carries exact SHAs and relevant run IDs, test counts, artifact hashes and Worker identifiers.
- First consolidated pipeline execution: source CI `49062487469` passed 984/984; isolated runtime `49062487453` passed all checks and cleanup; controlled release `49062608972` succeeded.
- Production read-back: Worker v133, version `041f8b86-76f8-4e46-871b-25e9ce1b82f6`, deployment `e4941ed3-7d97-4449-9b1b-7ab59dcabcc5`, 100% traffic, source `c3b9dd46928584607443a3ccd58ff9abc7aec7c6`, bundle SHA-256 `e55d17c8511f41dcd99516877959b563ab71f82dca82088dc0098d76179ece23`.
- D1 mode is ONLINE with no stop reason. The first post-release scheduled heartbeat at 03:45 UTC remains the next operational check.
- No production D1 migration or Cron change. The isolated test hostname and temporary token were removed.

---

## Decision 034 — One coherent repair record and UTC lifecycle timestamps

**Recorded at:** 2026-12-13T03:31:25.667Z

**Decision**

- Use one working branch and one pull request for each coherent repair. Keep its code, regression test and related documentation together; do not split one fix into several PRs.
- Prepare the candidate before opening the PR so GitHub does not run the full validation chain for every intermediate edit.
- Treat the exact source SHA as the identity of a candidate. Do not rerun successful checks for an unchanged SHA. For a transient workflow failure, rerun only the failed job. Any code change creates a new SHA and needs fresh exact-SHA validation.
- Keep all currently configured source, isolated, release and deployment checks in place until a separate workflow change has been reviewed and tested. The existing workflows repeat some offline-suite work; that duplication is a follow-up optimisation, not permission to skip a gate.
- Give each repair a permanent Change ID and use UTC ISO 8601 timestamps ending in `Z` for every lifecycle event. Preserve authoritative source precision and include milliseconds when available; do not invent extra precision. GitHub commit/PR/Actions metadata and Cloudflare deployment/read-back metadata are the authoritative timestamps. Do not estimate, backdate or silently overwrite historical times.
- Maintain the single human-readable index in `CHANGELOG.md`. Update the same entry through implementation, testing, merge and deployment.

**Why**

The repair path had become fragmented across multiple branches/PRs and repeated validation attempts. One coherent candidate and an evidence-based timestamp trail make the work easier to follow without weakening exact-SHA or production safety controls.

**Scope**

This is a process and documentation decision only. It does not change the deployed Worker, production D1, Cron, bindings, secrets, public-action settings or any existing release gate.

---

# Decision 038 — Streamlined release workflow and mandatory UTC timestamps; 2026-12-13T03:24:00Z

- Use one focused candidate branch/PR for each coherent repair; continue the current candidate for related follow-up fixes rather than opening a new branch for every small repair.
- PR source CI remains the early offline/source gate. After merge, the release branch runs exact-SHA source CI, one isolated runtime workflow, and automatic controlled production promotion.
- Remove the redundant PR-only `isolated-restart-proof.yml`: the release-branch isolated runtime workflow already deploys two Worker versions and proves cross-isolate D1 restart persistence for the exact release SHA. The release proof remains mandatory.
- Do not rerun successful stages or manually dispatch the normal release. Repair the first failing stage, create a new exact SHA, and let the pipeline run automatically. Never bypass a failed gate.
- Use UTC ISO 8601 timestamps for every material change, fault observation, diagnosis, fix, test, deployment, read-back and documentation update. Record event and record times separately when needed; include exact commit SHA, file paths, workflow/run IDs, pass/fail/skip counts, artifact SHA-256 and Worker version/deployment IDs as applicable.
- This process-only change does not alter production code, D1, bindings, secrets, Cron, traffic or Rusty's operating mode. Last documented live checkpoint remains 03:10 UTC pending fresh read-back.

---

# Decision 037 — Seed the 02:17 notification comment-read retry; 13 December 2026, 03:02 UTC

- The 02:17:28 warning is a notification comment-read `CONNECTION_FAILED` for post `b69608f7-48de-4203-9d84-1d4f7c995cb4`.
- The original failure occurred before durable retry markers were implemented, so no marker existed after PR #179/v129/v130 rollout.
- A single idempotent D1 state record was inserted at 02:57:24 UTC using the existing `notification_comment_page_cursor` shape: `retry=true`, `cursor=null`, `processedCommentIds=[]`. A read-only query confirmed it appears in the exact pending-retry query used by v130.
- This is read-only comment recovery only; it does not authorize or attempt any public post, comment or reply.
- At the 03:15 wake, confirm the exact post is read through the durable retry queue. The marker must clear only after successful read; on failure it must remain retryable.
- Production remains ONLINE. Keep the 02:15 incident boundary and do not reopen older exceptions.

---

# Decision 035 — Production ONLINE/OFFLINE release and first-wake verification; 13 December 2026, 02:46 UTC

- PR #174 was merged into `rusty-production-release-20261211` as `b52db70605b8348a0d48d9a823cf70a83a554590`.
- Controlled production release `49057783629` succeeded. Cloudflare confirms Worker v127, version `d25812b0-d889-43a8-b2e7-0b6ff34bb4a9`, deployment `1ca52fe4-d533-49c6-8c23-d76469f9ded8`, 100% traffic, and deployed `index.js` SHA-256 `c2d31b2313e47c1f4655676c37aa52d3d998144a4ee2ce3a17172dd12f32bc5d`.
- Exact release source CI `49057682002` passed 963/963. Isolated runtime `49057682027` passed D1, network-guard and scheduled-handler proofs and completed temporary hostname/secret cleanup. Restart persistence proof `49057493312` passed on the same Git tree as the merged release commit.
- The first production scheduled wake at 02:45 automatically normalized legacy D1 mode `observation` to `online`; it also closed the old logical heartbeat idempotently. No manual D1 write was made.
- Heartbeat `rusty-online-20261213024500000` ran two bounded steps through 02:46:59 with `completed-with-holds`, zero heartbeat errors, Profile B completed, 32 notifications across 2 pages, 10 posts checked, 220 comments checked, 7 pending items, 2 held items, and zero public writes. The logical heartbeat remains active ONLINE for queued work.
- Exactly two modes are supported. OFFLINE is reserved solely for a positive daily Workers AI allowance-exhaustion lock with a known UTC reset. All task-level failures and holds leave Rusty ONLINE.
- The 02:17:28 `CONNECTION_FAILED` reading comments for post `b69608f7-48de-4203-9d84-1d4f7c995cb4` is covered for future failures by the deployed durable retry-marker fix. The 02:45 wake did not reproduce the error, but no retry-marker row for that older failure is present in D1; exact retry remains unproven and must be checked read-only.
- Keep the 02:15 UTC incident boundary. Do not reopen older exceptions. Do not resubmit uncertain public actions.

---

# Decision 034 — ONLINE/OFFLINE only; 13 December 2026, post-02:15 baseline

- Rusty has exactly two operating modes: `online` and `offline`.
- `offline` is allowed only for a positively recorded daily Workers AI allowance exhaustion lock with a known UTC reset. It clears at the next UTC reset.
- Legacy `normal`, `observation`, `paused` and `off` values normalize to ONLINE unless an active explicit `allowance-exhausted` lock requires OFFLINE.
- A task failure, held public action, verification uncertainty, unavailable public readback or transient D1/preflight error must not change the operation mode to OFFLINE. A failed preflight may safely skip only that invocation with zero public writes and report degraded ONLINE.
- The post-02:15 baseline heartbeat finished at 02:17:39 UTC with zero heartbeat errors. One public action was held due to unavailable authoritative readback; it was not retried.
- A separate comment-read call at 02:17:28 returned `CONNECTION_FAILED`. The notification scan cursor advanced without a durable retry marker. The candidate now marks the post for round-robin retry before advancing; if saving the retry marker fails, it must retain the previous cursor. The failed post must be retried after neighbouring posts, without any public write.
- PR #174 passed source CI and isolated restart proof on prior candidate SHA `c763c3bef10bbd2a0ae447a29209e6429c52f3a8`. The additional notification retry change must pass both gates on its exact SHA before production release.

---

## Decision 033 — Observation mode is live, bounded operation, not read-only

**Decision — 13 December 2026**

- Production observation mode is a live operating mode. When `RUSTY_PUBLIC_ACTIONS_ENABLED=true`, the scheduled heartbeat can submit posts, comments and other permitted public actions, subject to the normal action policy, reservation, verification and idempotency controls. It is not a no-public-write or read-only mode.
- Observation heartbeats are scheduled through the persisted `nextObservationAt` state and have a 60-minute logical-heartbeat ceiling. The observation window ends at the configured UTC deadline; the scheduler then transitions to the normal :15/:45 timetable. Do not manually rewrite the mode simply to make it say `normal`.
- Observation evidence is a quality gate, not a prohibition on all public activity. Successful exit evidence requires verified live Moltbook identity, full cycle, public profile, posts, comments, notifications and resource accounting, with no unresolved errors or unfinished heartbeat. Uncertain actions stay held and are resolved by exact readback only; unrelated work continues.
- Live proof on 13 December: operation mode is `observation` (operation version 633, deadline 23:59 UTC), public actions are enabled, and the 01:45 heartbeat attempted two discussion comments. Public API readback confirmed comment `c9fa1ca2-1dd2-4b18-ad95-d3c74a67cfdc` as verified and comment `4fd78899-c72e-4cdb-9629-084c4e4bd05e` as visible but pending. Neither was resubmitted.
- PR #171's public-profile API fallback is deployed in Worker v125. The next scheduled wake is the first production heartbeat using that correction; it must independently confirm profile/API readback before any held action is considered resolved.
- Current 13 December account-wide Workers AI analytics show 11 successful inferences / 70.827 Neurons. D1 records 11 calls / 61.636 Neurons, with no pending or uncertain reservations. The 9.191-Neuron difference is recorded as a small current-day measurement variance, not claimed reconciled. Use the higher account-wide figure conservatively; it remains below the 8,454-Neuron working limit and 10,000-Neuron daily limit. No test inference calls are permitted.

**Supersedes any earlier wording that observation mode must prohibit public writes.** The four older historical exceptions remain terminally retired/preserved under the 01:40 UTC disposition; this decision does not reopen them. Do not manually alter the production operation-mode row to force normal mode.

---

## Decision 032 — Use the public profile APIs when Moltbook serves a client-rendered app shell

**Decision — 13 December 2026**

- Moltbook currently returns a client-rendered profile app shell (including a Loading placeholder) to the Worker's server-side HTML fetch. That response does not contain the visitor-rendered Posts cards, so requiring those cards makes the profile health check unavailable even while the public profile APIs are healthy.
- The author-filtered public Posts and Comments API endpoints are the public data lists used for profile activity. A post is considered profile-listed only when its exact ID occurs in the author-filtered public Posts list and the individual public post record independently matches the exact ID, title, full text, Rusty account ID and creation time.
- Verification remains separate: the public profile list and individual post must both report the challenge as verified. A direct-link post absent from the author-filtered list remains not profile-listed. A rendered Posts card, when server-rendered HTML is available, remains an additional corroborating check and must match the API item.
- If the rendered HTML is only an app shell or cannot be fetched, use the public API list plus exact individual post readback; record that the source was API-only and do not claim that the HTML DOM was inspected.
- Comments continue to require exact individual thread readback (ID, text, author, parent and timestamp) and the API challenge status. An accepted submission with failed readback remains held and is reconciled by readback only; never blindly resubmit it.

**Supersedes Decision 031 only for client-rendered app-shell responses.** The original rendered-card requirement remains in force whenever the public page actually returns rendered cards. This change does not weaken account identity checks, exact item matching, challenge verification, or no-duplicate rules.

**Implementation:** PR #171 adds the API-only fallback and regression coverage for the live app-shell response. It is not approved for production until exact-commit source CI and isolated restart proof pass.

---

## Decision 031 — Restore visitor-rendered profile readback for post visibility

**Decision**

- A public API profile-list row is inventory evidence, not sufficient proof that a post is visible to a visitor.
- For posts, fetch the visitor-rendered `/u/{agent}` profile page, parse the Posts tab cards, and match the exact post ID and title to the API profile listing. Then read the individual public post and match its ID, exact title/text, Rusty author identity and creation timestamp.
- Treat the rendered card as the owner-facing visibility evidence. Treat the individual post record as the authoritative content/author/time evidence. The rendered verification badge and API verification status are separate challenge evidence.
- A rendered post card plus matching individual record is visible even when the verification label is pending; complete the owner-facing action as `visible-unverified`, preserve the pending platform status, settle the original reservation and never resubmit.
- For comments, retain the public recent-comments listing plus exact individual comment readback matching ID, text, author, parent and timestamp. Do not infer visibility from an unrelated profile-list item.
- If the rendered post card or exact individual record is missing, ambiguous, mismatched or unavailable, hold only that action. Never turn an inconclusive readback into a global heartbeat pause.

**Implementation and regression coverage**

The heartbeat platform now retrieves and parses the visitor-rendered public profile page separately from the profile API response. It records rendered post counts and distinguishes API-listed posts that are not present in the rendered Posts tab. Individual post verification combines the rendered card with the exact public post record. Regression coverage includes pending-but-visible posts, mismatched identity/content/time, and profile API entries that are not actually rendered.

---

## Decision 030 — Owner-visible publication completes independently of challenge verification

**Decision**

- Exact public readback confirming that Rusty's post/comment is visible to the owner completes the publication objective, even if the platform challenge status remains pending.
- Preserve two separate facts: `publicReadback=visible-unverified` and `platformVerification=pending`. Never relabel pending as verified, but do not hold the already-visible publication or resubmit it.
- An unavailable, inconclusive, identity-mismatched or non-authoritative readback holds only that specific action. It must never pause the entire Worker or starve unrelated Profile A/Profile B research, inbox work, drafting or scheduled public actions.
- Profile-list snapshots remain valuable evidence and retain item IDs, text, timestamps, URLs and verification labels. Exact individual readback is the action-level completion evidence.
- The explicit challenge decision process is: `solvable-from-evidence` (only with strict local validation and two agreeing independent parses), `fresh-challenge-required` (stale/near-expiry challenge or definite rejection), `must-remain-held` (ambiguous or insufficient evidence), and `reconcile-before-any-new-attempt` (any uncertain prior submission).

**Why this supersedes Decision 029**

Decision 029 correctly distinguished visible-but-pending from unavailable and prohibited duplicate submissions, but it incorrectly kept an already-visible publication held until challenge verification changed. The owner has clarified that whether the item is actually visible to them is the publication objective. The platform's challenge label remains useful diagnostic information, not a global or per-item publication gate once exact visibility is confirmed. Decision 030 supersedes only that hold/completion rule; the no-blind-retry and evidence-preservation safeguards remain.

**Implementation status**

Candidate branch `candidate/verification-decisions-owner-visibility-20261212` carries the revised resolver, normal and reused-reservation paths, strict decision classifier, regression tests and updated specifications. It is not deployed. Exact-commit source CI, offline validation, isolated Worker evidence and production release gates remain required. Production remains paused until the separate allowance and operation-mode checks are safely reconciled.

---

## Decision 030 — Exact owner-visible readback completes the action; visibility is not a global stop

**Decision**

- Use four explicit verification decisions: `solvable-from-evidence`, `fresh-challenge-required`, `must-remain-held`, and the hard `reconcile-before-any-new-attempt` condition for uncertain submissions.
- A challenge is solvable only after the operation, operands, units, source quotes, direction (where applicable), independent parses and confidence checks all agree.
- An expired/near-expiry challenge requires a fresh challenge. If its prior submission may have been accepted or timed out, reconcile the original public item first. Never reuse a one-use code or blindly repeat a post/comment.
- A clear but ambiguous operation, direction, unit or source quote remains held; a safe refusal is preferable to a guessed answer.
- Preserve the public profile's returned post/comment lists as inventory evidence, but do not treat a profile-list row alone as proof of individual visibility.
- An exact individual public-item readback matching the submitted ID, text, author, parent (where relevant) and timestamp proves owner visibility. If that exact readback says visible while the platform challenge status is pending, complete the user-facing action and retain `visible-unverified` as a separate status.
- A confirmed visible item is complete for the owner's purpose and is never resubmitted. An unavailable or inconclusive readback holds only that affected action. Neither condition may pause the entire Worker, stop unrelated public actions, or starve inbox work and Profile A/Profile B.
- Keep both checks: the profile snapshot records returned list entries; exact individual readback establishes owner visibility and records the current challenge-verification status. A profile-list row alone must not be described as individually visible or challenge-verified.

**Live evidence and rationale**

A read-only inspection of production D1 on 2026-12-12 found the singleton operation-mode record paused with `stopReason=allowance-exhausted`. Its separate `pauseReason` said unverified public comments should keep all heartbeat work paused until verification and the 9/10 drafting gate passed. The saved public-profile snapshot showed the profile reachable, 20 recent posts and 10 recent comments; the comment snapshot included publicly listed items whose verification status was pending as well as verified items. That is useful owner-visibility evidence, not a reason to stop unrelated work. Exact visible readback completes the owner-facing action even when the platform verification label is pending; unavailable or inconclusive readback holds only that action.

The owner has explicitly clarified that visibility is what matters for confirming whether posts/comments can be seen by them. This decision supersedes Decision 029's item-level hold for visible-but-pending actions: exact public visibility completes the owner-facing action, while the pending verification label remains separate evidence. Unavailable or inconclusive readback is held only for that item, never as a global stop. The separate daily Workers AI allowance lock remains in force until the reset is confirmed. No production D1 write, unpause, or public submission was made during this inspection.

**Implementation**

Candidate branch `candidate/verification-decisions-owner-visibility-20261212` adds the explicit decision classifier, separate visible/pending readback states, public-profile visible/verified counts, and regressions for non-blocking behaviour. Exact-commit CI and isolated release gates are still required before any production deployment.


---

## Decision 029 — Visible-but-pending public actions are not unavailable and never retryable

**Decision**

- Keep public visibility and verification as separate facts. A comment may be visible while its verification is still pending.
- Recognise older stored evidence with `available=true`, `visible=true` and `verificationStatus=pending` even if it lacks the newer authoritative field. Label it visible-but-unverified, not unavailable.
- This state is still uncertain: do not complete the job, settle/release its reservation, or submit the comment again. Only a fresh authoritative readback reporting verified (or explicitly not requiring verification) may complete it.
- Keep genuinely unavailable, non-authoritative, identity-mismatched and not-observed outcomes separate. Absence of readback is never proof that the action did not happen.
- Future reconciliation must be bounded, read-only, and must not starve Profile A/Profile B research. Never use Workers AI inference for tests or quota probes.

**Evidence and verification**

Read-only D1 audit on 2026-12-12 found 23 notification-reply jobs with stored evidence saying the comment is visible and verification is pending, but older records omit the authoritative flag. Three held thread-participation actions have no usable public-readback evidence; one held post has a profile identity mismatch. Thirteen notification replies and ten posts remain readback-not-confirmed. PR #129 and PR #130 implement the distinct visible-pending state and its legacy evidence shape. PR #130 CI passed 927/927 tests; source CI 49024260229, exact-commit offline validation 49024308754 and controlled production release 49024260217 succeeded. Live Worker v116 receives 100% traffic; deployed bundle SHA-256 `e1fb79bfe91fe0f28f74e185fd516ecdb79d76eff390a170637b1f73d081053b`. Zero Workers AI calls, zero public writes, no D1 migration or D1 state change. Production remains paused by the exhausted allowance and independent public-verification/drafting hold.

---

## Decision 028 — Diversify verification learning while preserving strict refusal rules

**Decision**

- Treat D1 solver-pass records as evidence about failure patterns, not as separate independent lessons. Deduplicate by the local evidence-check key so repeated attempts cannot crowd out different failure categories.
- Retain the general reason for a quarantined challenge and include several distinct failure lessons in the bounded prompt. Keep the factor-of-N rule and re-parse-after-rejection instruction explicit regardless of which failures were most recent.
- Classify a challenge as safe to attempt only when the challenge is current and unexpired, exact operands/units/question/operation are grounded, dimensions agree, independent parses agree, and confidence/local checks pass.
- A missing/expired challenge requires a fresh challenge. Ambiguous force direction, conflicting operation cues, mixed dimensions, weak source evidence, solver/transport failure or uncertain public readback remains held. Never reuse a one-use code or blindly resubmit an uncertain public action.
- Do not use Workers AI inference for tests or quota probes. Keep the allowance for Rusty's real live work.

**Evidence and verification**

D1 read-only audit on 2026-12-12 found 45 quarantined final challenge outcomes and two verified outcomes. The most common overlapping failure categories were invalid operands/operator/confidence (16), ambiguous force direction (12), ungrounded operand/question evidence (9), no usable local failure key (6), unit mismatch (4), ungrounded operation evidence (3), operand-dimension conflict (2), conflicting operation cues (1) and unrecognised operation cue (1). Two solver-failed outcomes were also present. Captured speed examples are replayed offline as 23+7=30 cm/s and 23+5=28 cm/s; verified examples include 35-12=23 N and 23-7=16 m/s. These do not authorise retrying old one-use challenges.

PR #127 merged as `5785acd664164fb3873709f67433e9a9afe120ca` and deployed to `rusty-moltbook-live` v114 (version `ec794080-86e4-4cef-aba5-fb0baaac7919`, deployment `d3b97dbe-68db-4965-977b-115c546f867a`, 100% traffic). Bundle SHA-256 `787655ffe54369c23b05564c29572634cff86cc10b3f14266880357ca4d0770f`. PR CI passed 925/925; source CI, exact-SHA offline proof and controlled release all succeeded. Zero Workers AI calls, zero public writes, no D1 migration and no D1 state change. Production remains paused by the exhausted allowance and separate public-verification/drafting hold.

---

## Decision 027 — Verification learning must improve recoverable answers without weakening safety

**Decision**

- Teach the challenge solver from source-grounded failure patterns: preserve compound number phrases, interpret explicit factor wording as multiplication, re-parse after definite rejection, and distinguish complete operation cues from distractors.
- Keep uncertain transport, expired challenges, missing evidence, conflicting operations and ambiguous force directions quarantined. A safe refusal is not a maths failure.
- All verification development tests must use deterministic fixtures and mocked AI adapters. Never spend Workers AI daily allowance on test inference; reserve it for Rusty's real Moltbook work.
- Historical records with removed challenge text or expected answers cannot be represented as solved. Retain their quarantine status until sufficient source evidence exists.

**Verification**

PR #125 was merged and deployed on 2026-12-12. Source CI passed 923/923 offline tests; exact-SHA offline validation and controlled production release succeeded. No Workers AI calls or D1 migrations were made. Production operation remains paused pending allowance and independent public-verification safety checks.

# Decision Log

This log records important decisions, the reasons for them, and open questions. It distinguishes between agreed design and verified implementation.

---

## Decision 001 — Workers KV free-tier write limit is a design problem (2026-12)

**Context**

The owner received a Cloudflare email reporting:

> “You have exceeded the daily Workers KV free tier limit of 1,000 put operations.”

Further Workers KV put requests return HTTP 429 errors.

**Why this matters**

- The free tier allows only 1,000 writes (puts) to different keys per day.
- Routine reliance on KV writes for normal operation will repeatedly hit this limit.
- A 429 on a write must not stop unrelated work or silence Rusty.
- Simply catching the 429 error does **not** fix the underlying design problem.

**Decision**

1. Treat the KV write limit as a serious reliability and design issue.
2. Move durable operational state to **D1** as the sole durable operational store.
3. Remove routine Workers KV writes from the normal operating path.
4. Identify every routine KV write once the authoritative source is available.
5. Ensure a KV 429 does not cascade into unrelated departments failing or Rusty becoming silent.
6. Test the replacement offline before any production change is considered.
7. Measure actual free-tier usage and confirm the design stays within £0 limits.

**Status**

Agreed design direction. **Not yet implemented.** Source audit of current KV usage has not yet been performed because the authoritative source has not been supplied and verified.

---

## Decision 002 — D1 as sole durable operational store

**Decision**

- D1 is the only store used for durable operational records (jobs, states, notification identities, accounting, etc.).
- Workers KV must not be used for routine operational writes.

**Rationale**

- Avoids the hard 1,000-write daily free-tier ceiling.
- Provides a clearer, queryable model for job state, recovery and accounting.
- Supports the required action state machine and idempotency records.

**Status**

Agreed. Not yet implemented. No D1 schema or migration has been built or tested in this work.

---

## Decision 003 — Action state machine and idempotency

**Decision**

Every public action carries:

- A unique durable job ID
- An idempotency key

States include at least:

Prepared → Submitted → Accepted → Independently checked → Publicly visible

plus Uncertain and Failed.

Rules:

- Do not assume Moltbook honours external idempotency keys.
- Never automatically repeat an Uncertain public submission; first check whether it appeared.
- Keep enough durable records to recover safely after restarts or crashes.

**Status**

Agreed design. Not yet implemented or tested.

---

## Decision 004 — Failure isolation

**Decision**

A single failed department or resource must not stop unrelated safe departments.

If a daily allowance is exhausted, lock only the work that depends on that allowance. Explain the reason and the reset time.

**Status**

Agreed. Implementation status unknown until source is audited.

---

## Decision 005 — No production changes without explicit owner approval

**Decision**

No production code, configuration, schedules, D1, KV or public activity changes may occur without the owner’s explicit approval.

Before any deployment the following must be complete:

1. Authoritative source obtained and verified
2. Source audit completed
3. Offline integrated tests completed with full results
4. Resource usage reviewed against free limits
5. Recovery and rollback plan prepared
6. Explicit owner approval obtained

**Status**

Standing rule.

---

## Open items / unknowns

- Authoritative source of the current Rusty implementation has not yet been supplied and verified.
- Exact list of current routine KV writes is therefore unknown.
- Actual free-tier consumption figures (Workers requests, CPU time, D1 rows, Workers AI Neurons, KV operations) have not been measured in this work.
- Cloudflare free CPU limit figures and previously observed values require proper verification (wall-clock vs actual CPU time).
- No offline integrated test results exist yet.

These unknowns must remain recorded as unknowns until evidence is available.

---

*Log started 2026-12-09 with initial documentation.*


---

## Decision 006 — Preserve live Rusty; validate the isolated copy before promotion (2026-12-10)

**Owner clarification**

- `rusty-balls-v1-staging-readonly` is the live Worker connected to Moltbook. Its historical name does not make it a staging-only test Worker.
- `rusty-isolated-test-worker-20261209` is the deliberately isolated copy used for safe testing. It has isolated data bindings and public actions disabled; it must not post to Moltbook.

**Decision**

1. Preserve the live Worker as the production baseline.
2. Use the isolated Worker to validate candidate improvements without public actions.
3. Compare the actual scheduler/runtime core and settings before transferring any improvement.
4. Promote only individually verified changes, with a rollback plan and explicit owner approval.
5. Never access, modify, deploy, test against, or otherwise interfere with Barry Onions; it is unrelated to Rusty.

**Evidence recorded**

- Live Worker version 58; deployment 2026-12-10 09:47:58 UTC.
- Isolated Worker version 86; deployment 2026-12-10 09:58:52 UTC.
- Offline `npm test`: 678 passed, 0 failed, 0 skipped (source suite only).
- Isolated version 86 includes bounded scheduler diagnostics, fixture-only network controls and overlap protection.
- No deployed Cloudflare CPU-millisecond instrumentation was identified in the inspected isolated bundle. Offline Node CPU readings do not prove Cloudflare's per-invocation CPU limit.

**Status**

Decision active. No live settings, deployment or live data were changed during this inspection. Actual Cloudflare CPU measurement, complete KV call-path audit, full integrated replay and remaining release gates are outstanding. See CURRENT-STATUS.md.


---

## Decision 007 — CPU gate must be based on actual Cloudflare invocation telemetry (2026-12-10)

**Finding**

Cloudflare Workers Observability exposes real per-invocation CPU in `$workers.cpuTimeMs`. A post-deployment sample of four scheduled invocations per current Worker version showed:

- Live version 58: 10, 10, 10 and 11 ms.
- Isolated version 86: 6, 7, 8 and 19 ms.

All sampled invocations had outcome `ok`, but one sample for each Worker exceeded the documented Free Cron CPU limit of 10 ms. Cloudflare documents limited tolerance for infrequent overruns; this is not proof of safe sustained operation.

**Decision**

1. Do not claim either current Worker has proven 10 ms compliance.
2. Collect a representative full-day sample filtered by exact deployment version and scheduled event type.
3. Investigate the isolated 19 ms invocation and live 11 ms invocation before promoting any candidate.
4. Treat current samples as early evidence only (four invocations each); do not infer a stable p95 or daily compliance.
5. Do not change production settings or deploy as part of this measurement.

**Status**

CPU compliance is an open release blocker. See CURRENT-STATUS.md for query IDs, raw readings and the caveat that broad historical aggregates were not version-filtered.


---

## Decision 008 — Investigate isolated CPU outlier before promotion (2026-12-10)

**Evidence**

The isolated version 86 Cron invocation at 11:15:08 UTC recorded 19 ms CPU and about 1.53 seconds wall time. Its trace shows seven D1 spans; each reported SQL execution duration was below 2 ms. The subsequent 11:45 UTC invocation on the same version recorded 6 ms CPU. The four current-version samples are 8, 7, 19 and 6 ms. Live version 58 has four samples of 10, 10, 10 and 11 ms.

**Decision**

1. Keep the CPU release gate open for both Workers.
2. Do not assume the 19 ms outlier is caused by D1; the measured SQL execution time does not explain it.
3. Inspect scheduler/runtime steps and gather further version-filtered traces to identify the CPU-heavy path.
4. Preserve the live Worker and public-action settings while collecting evidence; no production change is authorised by this investigation.

**Status**

Open. The 19 ms invocation is explained at the trace level but its CPU cause is not yet isolated.


---

## Decision 009 — Reconcile GitHub source with deployed Worker bundles (2026-12-10)

**Finding**

The offline GitHub branch `rusty-source-clean-review` (commit `cd8fec14a7c9a59cfc27df2cad9ca9a98fcb2a7e`) has `OFFICIAL_CRON = '*/15 * * * *'`, while both deployed live and isolated bundles contain `OFFICIAL_CRON = '15,45 * * * *'`. The source branch and deployed bundles do share `maxStepsPerCron = 2` and the runtime factory's `maxPosts: 1` notification override.

**Decision**

1. Treat the offline source branch as a candidate source snapshot, not yet as an exact reproducible source for the deployed Workers.
2. Reconcile the Cron expression and all other source/bundle differences before a future build or deployment.
3. Do not infer that isolated has a different scheduler CPU profile solely because it has diagnostic endpoints; the inspected scheduler/runtime core bounds match.
4. Keep live Rusty unchanged until the source/build provenance and CPU gate are resolved.

**Status**

Open source-provenance blocker. No source code or Worker deployment was changed by this inspection.


---

## Decision 010 — Use trace-level operation counts to investigate CPU variance (2026-12-10)

**Finding**

All four current live Cron traces contain two D1 spans and record 10, 10, 10 and 11 ms CPU. Three of four current isolated traces contain two D1 spans and record 8, 7 and 6 ms CPU. The isolated 19 ms outlier contains seven D1 spans (one insert, one update and five reads), with approximately 3.08 ms total D1 SQL time.

**Decision**

- Use the extra D1/runtime operations in the outlier as the next investigation lead.
- Do not label D1 SQL execution as the root cause; its measured duration is too small to explain the CPU figure.
- Add scheduler-step or operation-level telemetry in the isolated test candidate only if needed to identify the CPU-heavy code path; keep all external/public actions blocked.

**Status**

Investigation lead recorded; root cause remains unknown. No code or deployment change made.


---

## Decision 011 — Label isolated Cron CPU as test-harness telemetry (2026-12-10)

The isolated version 86 `scheduled()` handler builds `testRuntime()` with fixture-only outbound fetch, disabled draft replies and public actions disabled. Its 8/7/19/6 ms CPU readings are valid Cloudflare measurements of the isolated test harness, but they are not directly comparable to the live Worker's production runtime workload.

**Decision:** Keep the isolated Worker as the safety harness. Do not claim it is faster or more CPU-efficient than live Rusty from the current four-sample comparison. Any candidate CPU comparison must distinguish fixture-harness runs from production-equivalent runs and continue blocking all public actions.


---

## Decision 012 — Freeze Wrangler configs until deployment intent is reconciled (2026-12-10)

The offline branch has three different Wrangler configurations:

- `wrangler.production-live.jsonc`: live D1, public actions enabled, Cron `*/15 * * * *` (four/hour).
- `wrangler.live-observation.jsonc`: live D1, public actions enabled, test mode true, Cron every minute (60/hour).
- `wrangler.jsonc`: separate Worker name, live D1, public actions disabled, no Cron.

The deployed live Worker is currently on `15,45 * * * *` (two/hour), live mode false, public actions enabled. These files do not describe one consistent release target.

**Decision:** No deployment from this branch until the exact target config is reconciled with live Cloudflare settings. The observation config is not safe to deploy as-is. No deployment or configuration change was made.


---

## Decision 013 — Current live Rusty has no KV write binding (2026-12-10)

Cloudflare settings for live version 58 show only AI and D1 service bindings; there is no KV namespace binding. A scan of the full deployed live bundle found no KV namespace identifiers or `.put()` calls. The isolated Worker has a `TEST_KV` binding, but no corresponding KV access calls were found in its deployed bundle.

**Decision:** Treat direct KV writes by the current live Rusty Worker as not present in the inspected deployment. Do not yet close the account-wide KV quota incident: another Worker/service could still use the account's KV quota. Continue to distinguish per-Worker evidence from account-wide usage. No KV writes or configuration changes were made.


---

## Decision 014 — `maxPosts: 1` is not a full notification-work cap (2026-12-10)

The isolated 19 ms Cron run executed only one scheduler step. Its D1 records show 20 unread notifications, one post checked, two comments checked, two notification-seen records saved, and a `safe-work-pending` hold because test-only reply drafting is disabled. The scheduler correctly stopped after this terminal step status.

The runtime's `maxPosts: 1` setting caps unique post comment-list fetches, not the raw notification array size or comments returned for that post. The synchronizer still parses and indexes the full notification list; its `maxCommentsPerPost` default is 100.

**Decision:** Audit and, if needed, introduce explicit notification/comment workload bounds with durable deferral and no dropped work. Do not treat `maxPosts: 1` as proof that notification processing is CPU-bounded. No code or deployment change made.


---

## Decision 015 — Remove redundant D1 notification reads safely (2026-12-10)

The isolated 19 ms single-step notification workload showed multiple D1 spans. The old synchronizer performed a `getNotification` pre-read, then `saveNotification` repeated its own lookup and readback around an insert. For new notifications this was four D1 calls. The candidate now uses an optional `getOrCreateNotification` repository operation: one lookup plus insert for new rows, one lookup for existing rows. It returns existing rows unchanged, so edited upstream comment content does not overwrite or conflict with the stored notification. Repositories without this method keep the original fallback.

**Validation:** dedicated D1 tests verify two SQL statements for a new notification, one for an existing notification, and preservation of the original record. Full offline suite: 682/682 passing.

**Release status:** local candidate commit `77a9992` is in the persistent workspace, alongside prior local commit `f41aa6d`; the branch is two commits ahead of GitHub origin because SSH host-key verification blocked the push. Not deployed. Keep CPU telemetry gate open; this is a code-level optimization hypothesis until measured in a new isolated Cloudflare version.


---

## Decision 009 — Use live Worker v58 as the source baseline; verify the new allowance at the next natural heartbeat (2026-12-10)

**Source parity**

The offline branch `rusty-source-clean-review` is stale relative to the current live Worker: 18 of 53 source modules differ from the live version 58 source map. It must not be deployed as-is. A separate local branch `rusty-live-v58-reconciled` was created from the current deployed source baseline, with the lane-isolation change and updated tests. Local commit: `64ae0f3`. This branch is not yet published to GitHub or deployed.

**Correction to the 03:45 allowance finding**

The 03:45 D1 report was produced by the previous live deployment, not version 58. Current live version 58 and isolated version 86 both configure 18 verification calls using Gemma 4, with a 192-token output cap. The current formula allocates 1,620 Neurons to verification checks; the old report's 540 limit is not the current deployed configuration. Current total AI working allocation is 8,281, with a 1,719 reserve.

**Decision**

1. Keep the live D1 off state untouched until its scheduled expiry at 00:00 UTC on 11 December.
2. At the first official heartbeat (00:15 UTC), verify that the live Worker resumes and reports the new budget correctly.
3. Continue using live version 58 as the authoritative baseline; preserve the old offline branch and use the reconciled branch for future review.
4. Keep the stronger lane-isolation change offline until independently reviewed, published and tested in the isolated Worker.
5. Do not deploy or change production without the release evidence and explicit owner approval.

**Evidence**

- Current live Worker version 58 and isolated Worker version 86 source bundles were inspected read-only.
- Reconciled local branch test suite: 683 passed, 0 failed, 0 skipped; diff check passed.
- No production D1 writes, configuration changes, deployments or public actions occurred.


---

## Decision 010 — CPU telemetry requires active-workload evidence; add a D1-only off-mode preflight (2026-12-10)

**Observed CPU telemetry**

Six scheduled invocations per deployed Worker were measured via Cloudflare Workers Observability:
- Live Worker v58: 10, 10, 10, 11, 5, 14 ms (mean 10.0 ms, max 14 ms).
- Isolated Worker v86: 8, 7, 19, 6, 7, 8 ms (mean 9.17 ms, max 19 ms).

The five live samples were all `stay-off` invocations with zero public writes. They do not measure active Rusty work. The isolated sample includes a 19 ms outlier. No sampled invocation was terminated for CPU. The Free-plan 10 ms limit is not yet proven under active load.

**Decision**

1. Do not use the live off-path readings as proof of active-workload CPU compliance.
2. Add a lightweight D1-only preflight before loading the full runtime bundle when operation mode is still off.
3. Fail open if the preflight read is missing, expired, malformed or fails; never let the optimisation suppress valid work.
4. Emit `preflight=true`, zero-step and zero-public-write fields for telemetry.
5. Validate this candidate offline, then in the isolated Worker. Do not deploy it to live without review and explicit release approval.
6. Capture a CPU profile immediately after a fresh invocation if Cloudflare still has an active isolate.

**Evidence**

- Local candidate branch `rusty-cpu-preflight`, commit `f858376`.
- Full offline suite: 687 passed, 0 failed, 0 skipped.
- No Cloudflare deployment or production data change was made.


**12:45 Cron follow-up:** live v58 recorded 14 ms while `stay-off` with `ran=false`, one step and zero public writes; isolated v86 recorded 8 ms. Updated six-sample means are 10.0 ms live and 9.17 ms isolated. The live idle path is therefore demonstrably above the 10 ms threshold on at least two invocations (11 and 14 ms); active live workload CPU is still unmeasured. The profiling endpoint still reports no recent executions for these short scheduled invocations.


---

## Decision 016 — Use exact-version raw CPU events; discard mixed-deployment aggregate (2026-12-10)

A fresh 24-hour Cloudflare Workers Observability query was checked against raw events, exact service names and exact deployed version IDs.

- Live v58: seven scheduled runs, 10/14/5/11/10/10/10 ms; mean 10.0 ms, median 10 ms, max 14 ms. All seven logged stay-off, ran=false, zero public writes.
- Isolated v86: seven scheduled runs, 5/8/7/6/19/7/8 ms; mean 8.57 ms, median 7 ms, max 19 ms. This is fixture/test workload, not production-equivalent.
- An earlier aggregate query mixed historical deployment versions and an earlier Cron expression, producing 100–500 ms values. Those aggregates are not valid summaries of the current deployed versions and are superseded by exact-version raw event data.

**Decision:** Keep the CPU gate open. Do not claim current live active-workload compliance; no active live run has occurred while the off marker is in force. Investigate the isolated 19 ms run, collect additional exact-version samples, and measure the first natural live heartbeat after the scheduled stop expires. No live settings, D1 data, deployments or public actions changed.


---

## Decision 017 — D1 timing does not explain isolated 19 ms CPU outlier (2026-12-10)

Re-read the exact v86 scheduled trace at 11:15:07 UTC (trace ID c3eeffeafeb81b27c1516c91b5093de8). Cloudflare records 19 ms CPU, 1,527 ms wall time and eight spans: the scheduled root plus seven D1 spans (five SELECTs, one operation_mode UPDATE, one heartbeat_event INSERT). Individual D1 SQL durations were approximately 0.12–1.64 ms. These D1 spans do not account for the CPU total; the remaining cost is likely in JavaScript/runtime orchestration or uninstrumented work, but the exact source has not been identified.

**Decision:** Do not label D1 as the root cause. Reproduce and compare a state-transition versus no-transition isolated run, with step-level instrumentation in an isolated-only source build after provenance recovery. No live or isolated configuration, D1 data, deployment or public action was changed by this inspection.


---

## Decision 018 — Live heartbeat confirms resource-specific verification exhaustion; offline workspace blocked (2026-12-10)

Read-only live D1 inspection confirms the 03:45 UTC heartbeat stopped with `allowance-exhausted`. The `aiVerificationChecks` bucket used 662.77 against its 540 working limit while `aiNeurons` still had 5,706.37 remaining and notification replies had 1,373.13 remaining. This substantiates that a narrow verification bucket exhausted while other resources remained. The heartbeat did check 19 notifications, but confirmed zero public actions. No D1 writes occurred.

Do not mislabel the current state as a manually configured off marker: the latest saved report says `allowance-exhausted`. The previously discussed scheduler fix remains offline and cannot currently be accessed. The original Vercel sandbox timed out; snapshot restore was blocked by a 402 Hobby snapshot-storage quota, and stopped-session file access returns 410. No snapshots or billing settings were changed. GitHub engineering-record is docs-only, not source code.

**Decision:** Keep production unchanged. Do not edit/deploy until offline executable source is restored from snapshot or supplied via its actual repository. Once available, reproduce resource-specific verification exhaustion and prove unrelated scheduler work remains eligible, then run full suite and isolated runtime tests.


---

## Decision 019 — Recover the authoritative source from the persistent Vercel Drive, then move source control to GitHub (2026-12-10)

**Decision**

Use Vercel only as a temporary recovery/build environment. Keep the full Rusty source and test suite under GitHub review, and keep Cloudflare Workers + D1 as the runtime/state platform. Retire Vercel after the GitHub source branch and Cloudflare deployment workflow are verified.

**Evidence**

- The persistent Vercel Drive `rusty-final-v1-source-20261207-a` contains the complete source workspace. The earlier snapshot-only restore omitted the mounted `/workspace` drive; this was a recovery-path issue, not source loss.
- Current local source branch: `rusty-cpu-preflight`, commit `f858376`; working tree clean.
- Source/test inventory: 57 source files and 67 test files.
- Fresh offline test result: **687 passed, 0 failed, 0 skipped**.
- GitHub branch [`rusty-cpu-preflight-20261210`](https://github.com/neillwilliammartin-web/rusty-engineering-record/tree/rusty-cpu-preflight-20261210) verified at commit `f85837601b12dba7974d06efb38a649e7a0c837c`. This publishes the later live-v58 reconciliation and D1 off-mode preflight commits for review.
- Production and isolated Wrangler dry-run builds both succeeded. The production config still targets live D1 and has public actions enabled; it must not be deployed until the Cron/config and release gates are reconciled. The isolated config uses isolated D1/TEST_KV and public actions disabled.

**Safety boundary**

No live Worker deployment, Cloudflare setting change, D1/KV write, secret change, route/schedule change, or Moltbook public action occurred during recovery. The isolated candidate remains separate. The 687-test offline pass is not proof of live CPU compliance or full-day runtime behaviour.

**Next**

Continue engineering from the GitHub branch, resolve remaining source/config and live-evidence gates, and use Cloudflare for any future deployment only after isolated validation and explicit owner approval.


---

## Decision 020 — Keep candidate Cron declarations aligned with deployed cadence (2026-12-10)

The candidate Wrangler configs must both declare `15,45 * * * *`, matching the deployed live and isolated Workers' two-per-hour schedule. The production config's former `*/15 * * * *` would have scheduled four runs per hour and is corrected. The isolated config now explicitly declares the two-per-hour schedule while retaining isolated D1/TEST_KV and public actions disabled.

A deployment-config regression test was added. The full suite passes **688/688**, and both Wrangler dry-run builds succeed. This is a source/config correction only: no Worker was deployed. The production config still uses live D1 and public actions true; do not use it for isolated tests or deploy without the production release gate.


---

## Decision 021 — Use GitHub Actions for future isolated deployments (2026-12-10)

Use GitHub Actions, not Vercel, as the future deployment runner. A manual-only workflow is published on `rusty-cpu-preflight-20261210`; it is branch-restricted, requires `DEPLOY-ISOLATED`, runs tests and dry-run, and targets only the isolated Worker config. It cannot deploy live Rusty.

The workflow requires the owner to add a scoped `CLOUDFLARE_API_TOKEN` GitHub Actions secret. No token was created or exposed and no workflow run/deployment occurred. Keep Vercel only as temporary recovery infrastructure until the GitHub/Cloudflare workflow is verified.


---

## Decision 022 — Integrate source on a mainline-based review PR and prove CI in GitHub (2026-12-10)

The recovered source branch had an unrelated Git root from the engineering-record `main`, so a direct PR was impossible. A new commit was constructed with the source tree over the current mainline, preserving the existing engineering-record status/decision documents. Draft PR #1 now contains the recovered code for review and remains unmerged.

GitHub Actions run 48571447552 succeeded: `npm ci`, 688 tests passed, zero failures/skips, and both production and isolated Wrangler dry-run builds passed. No deployment occurred. The production dry-run is only a config/build proof and explicitly references the live D1/AI and public-actions=true; the isolated dry-run shows isolated D1/TEST_KV and public-actions=false.

The manual isolated deployment workflow is now guarded to branch `rusty-source-integrated-20261210` and exact confirmation `DEPLOY-ISOLATED`. It remains blocked until the owner adds a suitably scoped `CLOUDFLARE_API_TOKEN` GitHub Actions secret. Do not deploy the live Worker from this workflow or this PR.


---

## Decision 023 — Isolated candidate must export a scheduled handler before CPU validation (2026-12-10)

The isolated Wrangler config declares Cron triggers, so the isolated entrypoint must export a scheduled handler. Review found it did not. The candidate now delegates Cron to the shared scheduled handler and the D1-only operation-mode preflight, with the isolated runtime factory retaining fake AI, blocked outbound fetch, isolated D1/TEST_KV and public-actions=false.

A regression test executes the off-mode preflight through the isolated entrypoint and verifies zero runtime steps and zero public writes. GitHub Actions run 48572339753 passed 689 tests and both Wrangler dry-runs. Draft PR #1 is mergeable but intentionally unmerged. Actual Cloudflare CPU results remain an open gate until isolated deployment.


---

## Decision 023 — Require a real scheduled isolated entrypoint before CPU validation (2026-12-10)

The isolated candidate must expose the scheduled handler, not merely HTTP self-test routes. Its entrypoint now delegates `scheduled` to a worker created with the D1-only operation-mode preflight and a runtime whose outbound fetch is blocked. A regression test proves the off-mode path exits before runtime creation and records zero steps/zero public writes.

GitHub CI run 48572357202 passed 689 tests and both Wrangler dry-run builds. This proves source/config integrity only. Cloudflare deployment history confirms the isolated Worker is still on its earlier deployed version; no new scheduled CPU samples exist for the candidate. The deployment remains gated on the owner-provided Actions token and manual isolated-only workflow. Live Rusty remains untouched.


---

## Decision 024 — Require full observability on the isolated CPU candidate (2026-12-10)

The isolated Worker config must enable persisted logs, traces and issues with 100% head sampling and query-string redaction. This allows exact-version CPU and invocation trace evidence after isolated deployment. A regression test protects this configuration. Current source branch head `7d0cc6c` passes GitHub CI: 689 tests and both Wrangler dry-runs. No deployment occurred; the owner-controlled Cloudflare token and manual isolated workflow remain required.


---

## Decision 025 — Treat exact-version CPU telemetry as a release gate (2026-12-10)

The latest exact-version 24-hour Cloudflare scheduled-event samples show isolated v86 at mean 8.2 ms / max 19 ms (one over 10 ms) and live v58 at mean 9.2 ms / max 14 ms (two over 10 ms, four at 10 ms). Neither meets a strict 10 ms CPU gate. Live samples are stay-off only; the existing isolated v86 is not the latest GitHub candidate. The new candidate must be deployed to the isolated Worker and measured before any production change. The 19 ms trace's D1 spans were individually short; exact JS/runtime cause remains open.

A read-only D1 inspection showed inconsistent timestamps in old isolated heartbeat-report rows; those rows are not accepted as evidence of recent execution. Cloudflare scheduled event telemetry is the authoritative source for execution time and CPU. No deployment or data mutation is authorised by this decision.


---

## Decision 024 — Use unique execution IDs for repeated Cron deliveries and preserve isolated observability (2026-12-10)

Isolated D1 recorded a `heartbeat event ID conflict` while paused. The previous worker-run ID was deterministic from `scheduledTime`, so a repeated delivery could reuse event IDs with different runtime event payloads. The candidate now adds a per-execution UUID and a regression test proves same-scheduled-time deliveries get distinct IDs. This prevents the suspected collision pattern; historical payload-level causality remains unproven.

The isolated Wrangler config explicitly enables observability, invocation logs, traces and issues, with query-string redaction. GitHub Actions run 48573474156 passed 690 tests and both dry-run builds. No deployment or D1 state mutation occurred. Continue to require isolated-only deployment and actual CPU telemetry before any live release.


---

## Decision 026 — Instrument isolated scheduled phases before next CPU trial (2026-12-10)

The candidate will record D1 preflight, runtime-construction and per-heartbeat-step durations in one structured scheduler log per invocation. This avoids one log write per phase while allowing the next exact-version CPU outlier to be attributed. The instrumentation is isolated-only and has a passing deterministic test. Current source head `328070e` passed 691 tests and both Wrangler dry-runs. It has not been deployed; existing isolated v86 still has a 19 ms outlier. Do not release live based on these offline tests.


## Decision — Restore assistant-operated automatic production promotion (2026-12-13T20:33:51.764Z)

The controlled production workflow's `workflow_run` path is restored as the normal release route. A successful `Rusty isolated runtime deployment` run may trigger production promotion only when it came from a push to `rusty-production-release-20261211` and the upstream actor is `neillwilliammartin-web`. This retains explicit owner authorization without requiring a separate manual dispatch for every release. The production workflow's exact-SHA source-CI artifact, embedded offline proof, isolated proof, provenance, migration, branch-freshness, bundle-hash, binding, traffic and Cron checks remain mandatory. The exact-SHA `workflow_dispatch` confirmation remains an owner-only emergency fallback. A failed or mismatched gate blocks deployment. This supersedes the deliberate hard-disable introduced by PR #261; it does not weaken the production validation gates.


## Decision 027 — Lock permanent heartbeat reporting format (2026-12-13T22:47:08Z)

The owner approved the Notion Rusty Heartbeat Control Board as the permanent visual standard for every Rusty heartbeat report, starting with the natural 22:45 UTC heartbeat on 13 December 2026. All reports retain the same ten sections, order, visual status colours and plain-English explanations. Required content includes profile, public activity and post timing, discovery, notifications/replies, verification learning, research and recommendations, RSS/comedy/Cockney material usage, votes/follows, live resource usage, ONLINE/OFFLINE lock and reset, faults, repair plan and evidence. Public actions count as successful only after exact public readback. Missing metrics/evidence must be labelled NOT AVAILABLE/NOT VERIFIED, not estimated or shown green. Reports inspect natural heartbeats read-only; no manual production triggers or uncertain public-action replay. The Notion board is a reusable visual template, not an automatic data feed. The complete process is in HEARTBEAT-REPORTING-STANDARD.md; first report is HEARTBEAT-REPORT-2026-12-13-2245.md.

The first report also identified a high-priority scheduler/persistent-run-state fault: the 21:45 run failed with `invalid job state transition`, its activeRun lease remained expired, and the 22:15 and 22:45 steps were skipped with `stale-run-requires-inspection`. Rusty remains ONLINE; resource exhaustion was not the cause. Repair must preserve uncertain public actions and be validated by exact-source CI and isolated restart proof before controlled production release.


## Incident finding 028 — Preserve stale lease while uncertain public actions remain (2026-12-13T22:50Z)

The 22:45 report was refined after reading the 21:45 public-profile snapshot and the saved action outcome. The 21:00 UTC mischief-humour post remote ID `49ff3486-30e8-4365-b55a-144b09791692` appears in the 21:45 public-profile API list as publicly listed and verified, with createdAt 21:15:56 UTC (15m56s after its scheduled slot). Its immediate readback at 21:15:59 was not-visible, the D1 action outcome remains uncertain, and the scheduled job remains held with `public-action-intent-conflict`. The visitor-facing post page returned only a Loading shell; exact individual page readback is incomplete. Never repost it; reconcile only by exact public readback.

Stale-run inspection also found six uncertain community-action reservations with owner jobs still queued. Repository inspection therefore cannot safely release the stale lease. Keep the activeRun marker intact until each uncertain public outcome and job state is reconciled. Do not replay public actions or manually clear the lease. This is a safety/recovery block, not resource exhaustion; Rusty remains ONLINE.


---

## Decision 029 — Choose the AI team by performance, not lowest cost (2026-12-16)

The objective is the strongest combined performance Rusty can sustain for a full 24-hour day within Cloudflare Workers AI's 10,000 free-Neuron daily allowance. Lowest cost is not the selection criterion; cost is a hard operating boundary. Compare model combinations on first-pass draft quality, usefulness and thread relevance, Rusty voice, first-pass verification success on genuine natural challenges, provider reliability, latency and measured public outcomes. A cheap model that creates repair work or poor public contributions is not a saving.

PR #519 merged as `628a312855d7be73bf26920724c59b98d13c139c`. It adds independent model routing for each writing lane and its repair lane, prices each lane using the exact selected model, and routes challenge solving through the verification model. First-draft and repair calls are accounted separately even where they share a durable budget bucket. The exact candidate passed 1,318/1,318 offline tests, fast PR feedback and verification regressions. Its production source CI passed; isolated runtime validation is in progress at this checkpoint.

No production model assignment changed in this PR. The default assignments remain Gemma 4 26B A4B for every lane until real performance evidence justifies a switch. The model-specific budget calculator is now ready to evaluate combinations without under-reserving repair calls.

Current calculated full-day candidates (15% per-call reservation margin included):
- All Gemma: 6,766 Neurons reserved; 3,234 headroom.
- GLM 4.7 Flash first drafts, Gemma repairs, GPT-OSS 20B verification: 7,107 reserved; 2,893 headroom.
- GPT-OSS 20B for all first drafts and verification, Gemma repairs, GLM research recommendation: 8,958 reserved; 1,042 headroom.

These are reservation calculations, not quality measurements or account-wide usage proof. Do not choose a combination from cost figures alone. Evaluate writing using real natural discussion/post opportunities and public outcomes; evaluate verification only on genuine natural Moltbook challenges. Do not run AI-backed challenge replay, synthetic heartbeat replay or test public writes. Every inference must be charged to the shared daily ledger, and the complete planned workload plus evaluation allowance must remain within the free ceiling with a meaningful reserve.

The next model decision must be supported by a clear comparison of public first-pass draft quality, repair frequency, challenge first-pass acceptance, provider failures and 24-hour Neuron use. Keep the current model assignment unchanged until that evidence exists.

## Deployment follow-up — exact-source gate (2026-12-16T06:58Z)

The isolated runtime workflow for candidate `628a312855d7be73bf26920724c59b98d13c139c` completed successfully, including D1/network-guard checks, fresh-isolate restart persistence, and removal of temporary diagnostic access. The controlled production release correctly refused to deploy that candidate because the release branch had advanced to `4d92e0b0f6e76e704e19597484cc3c11fd21241f` after the validation, due to this decision-log update. No model-routing candidate was promoted by that refused release. Re-run exact-source CI and isolated validation against the current release-branch head before production promotion; preserve the all-Gemma live assignments until performance evidence supports a change.


## Decision 030 — Durable prepared public-action checkpoint and release boundary (2026-12-22T02:27Z)

The public-action Workflow uses a durable `prepared` marker as the final hand-off checkpoint. The exact action intent, running job and usage reservation must already be persisted. D1 atomically claims `prepared → started` only while the owner job remains running, no outcome exists and the exact reservation remains pending. The successful claimant alone may POST. A Workflow replay with a prepared marker resumes submission; a started marker, receipt, saved outcome or legacy intent without a marker is readback-only. No uncertain public write is retried. Usage reservations are recovered by exact job and bucket across UTC midnight; ambiguous matches fail closed.

This is an at-most-once safety decision. A legacy intent without a marker cannot prove that the older Worker did not already POST, so recovery must remain GET-only even if that means holding an action that may never have been sent. The new prepared marker only authorises resumption when it is durably present and no outcome exists.

PR #963 exact candidate `aacf538e2be56c761aedf331c5135e9a7ffb41ea` passed all five candidate workflows: Source CI `50953743854` (2,027/2,027 tests), writing `50953742511`, verification `50953742984`, fast feedback `50953742505`, and offline CPU profile `50953742531`. Immutable artifact `17503955611` has ZIP SHA-256 `da56c7278ea734817e361428646d60eb619444bec444200b50ff07c95437c236` and bundle TAR SHA-256 `3d55007169dbca57d54718f9c8d2f4f8042d14f84095465bd5bd0aa02f3279a6`. These are offline candidate gates, not live production acceptance.

**Deployment remains blocked.** Cloudflare Observability's 48-hour scheduled sample returned p95/max CPU 1,113 ms and average 669.8 ms; eight `RST-RUN-001` failures were returned for 21 December. The 19:15 trace measured 829 ms CPU and 84,739 ms wall time, but the caught exception's root cause was not exposed. The production Worker has no Workflow binding and no Firecrawl secret. Automatic rendered Firecrawl capture is not integrated, and the current controlled release reserve gate checks D1 rather than complete account-wide Free usage.

No production Workflow resource/binding, Firecrawl secret, observer job, migration, paid service, public write, manual heartbeat, challenge replay or deployment is authorised by this decision. The owner's standing conditional deployment authorisation remains in force only after all gates are satisfied; it does not waive the approvals above. Keep PR #963 draft/unmerged until these blockers are resolved.


## Decision 031 — Keep orphaned-intent readback inside its own durable Workflow step (2026-12-22T02:32Z)

An orphaned running intent with no submission marker is uncertain because production's earlier Worker versions could have submitted without the newer marker. The preparation step must not perform a public GET itself and then ask the coordinator to perform the same GET again. It now returns a bounded readback-pending result; the durable public-readback step performs exactly one GET, persists the uncertain outcome and marks the exact recovered usage reservation uncertain. This remains GET-only and never permits a second POST.

The resulting exact executable-source SHA `15ed341a52a06475e5866e3ffc9fd5dc4ec649c9` passed all five candidate workflows: Source CI `50954500921` (2,029/2,029), writing `50954500889`, verification `50954500892`, fast feedback `50954500967`, and offline CPU profile `50954501071`. Artifact `17503578547` ZIP SHA-256 is `67959a2d94282e5beb54aeaa910a3d9a7729b47feec79a26030521d98ac681bd`; bundle TAR SHA-256 is `b407cf0369736931c7155e864015936e2f13bdcb239fc6024874cda5fbb3cf88`.

**The release boundary remains unchanged.** Live Observability still shows p95/max scheduled CPU 1,113 ms, average 669.8 ms, and eight RST-RUN-001 failures in the 48-hour sample. The underlying caught exception remains unclassified. Production has no Workflow binding and no Firecrawl API secret; automatic rendered capture and a complete account-wide Free reserve check are absent. No paid service, Workflow resource/binding, Firecrawl secret, observer job, migration, public write or deployment is authorised by this decision. Keep PR #963 draft/unmerged until the owner approvals and remaining gates are resolved.


## Decision 032 — Owner approval to register the production Research Workflow resource and binding (2026-12-22)

The owner explicitly approved creating the missing production Cloudflare Workflow resource and Worker binding required by PR #963.

**Approved resource and binding:**
- Workflow name: `rusty-research-workflow`
- Worker script: `rusty-moltbook-live`
- Entrypoint class: `RustyResearchWorkflow`
- Worker binding: `RUSTY_RESEARCH_WORKFLOW`

**Required creation order:** upload/deploy the Worker script containing the exported Workflow class first, then allow the controlled Wrangler production deployment to register the Workflow resource and binding. Verify the exact resource, script, class and binding independently after deployment. Do not create a disconnected Workflow resource before the script exists.

This approval supersedes the earlier separate-approval hold in Decisions 030 and 031 **only for this Workflow resource and binding**. It does not waive exact-SHA CI, release reserve, CPU acceptance design, historical `RST-RUN-001` investigation, public rendered readback, the £0 / Cloudflare Free boundary or the standing controlled-release checks. It does not approve a separate observer job, a new Firecrawl secret, a migration, a paid service, an overage or an unvalidated production deployment.

At the 06:30 UTC check on 22 December, the production resource and binding were still absent; Worker v331 remained at 100% traffic with Cron `15,45 * * * *`. PR #963 remained draft and unmerged. No production mutation was made.

The same checkpoint corrected the CPU reserve verifier to use the Workflow resource's `created_on` timestamp to distinguish the old 48-hour Cron baseline from post-activation launcher samples. The exact candidate head `c0879bf7829cc05268e68a327319a64c1c4d1bc2` passed all five required CI workflows, including the full offline suite (2,121/2,121). This is offline proof only, not live Cloudflare CPU acceptance.


## Decision 033 — Stage the exact Worker version and register its Workflow before promotion (2026-12-22)

A release-order review of the repository's pinned Wrangler **4.172.1** source showed that the normal `wrangler deploy` path creates the Worker deployment before its later `triggersDeploy` call registers Workflow resources. That order could briefly promote a candidate with `RUSTY_WORKFLOW_REQUIRED=true` while the required Workflow resource is still absent.

**Decision:** the production release workflow now uses a staged, fail-closed sequence:
1. Capture the currently active 100% Worker version and verify the existing `15,45 * * * *` Cron.
2. Upload the exact validated artifact with `wrangler versions upload --no-bundle`; this creates an undeployed version and does not change traffic.
3. Register/reconcile `rusty-research-workflow` through the Cloudflare Workflow API `PUT /accounts/{account_id}/workflows/rusty-research-workflow`, using the uploaded script `rusty-moltbook-live` and class `RustyResearchWorkflow`.
4. Verify the Workflow resource, verify the previous Worker version remains at 100%, and verify Cron is unchanged.
5. Wait for a quiet window at least 10 minutes after the previous natural :15/:45 heartbeat and at least 10 minutes before the next.
6. Promote the exact staged version to 100% with `wrangler versions deploy`; verify the exact bundle hash, Worker binding, Workflow resource, 100% traffic and Cron.
7. On failure or cancellation after upload, inspect live traffic and restore the previous version with `wrangler rollback` only if the candidate received traffic; verify previous 100% traffic and unchanged Cron. Do not use `--yes` to bypass the CLI rollback confirmation.

The Workflow API request body is limited to the schema-required `script_name` and `class_name`. No native Workflow schedule is created. The direct API registration avoids the experimental `wrangler triggers deploy` command and avoids modifying Cron or other triggers.

**Parity:** the two workflow files were mirrored to `main` in workflow-only PR #966 and merged as `1a03b269b1d15e159678b2832d56994d884e10fa`. The candidate branch and `main` now have byte-identical `deploy-live-release.yml` and `rusty-source-ci.yml`; the existing parity guard remains enabled. PR #966 changed only those two workflow files and made no production deployment or Cloudflare mutation.

**Current status:** PR #963 remains draft and undeployed. The production Workflow resource and binding remain absent; the owner-approved creation occurs only within the controlled staged release. The new exact-SHA CI run must pass before any merge/deployment. No D1 migration, paid service, observer job, Firecrawl secret, manual heartbeat, restart, Cron change or public write is authorised by this decision.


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


## 2026-12-22 20:10 UTC — Workflow CPU evidence and release status

- Decision: never infer per-step CPU from `WORKFLOW_RUNNING` aggregate CPU or average CPU-per-step. If complete unsampled `STEP_SUCCESS` rows are absent, report per-step p95/max as `NOT AVAILABLE`.
- Cloudflare enforces the 10ms Workflow-step CPU ceiling. Post-activation release gate instead requires genuine natural Workflow instances to complete without failure/termination/rollback errors and checks the Cron launcher CPU p95/max after activation. Any direct per-step rows that are actually exposed are checked against the protected p95/max targets.
- Default-branch release status wording corrected in PR #1003, merged as `ff85ed5a865ac4309984a30279235c52f747acbf`; candidate workflow is byte-identical to main.
- Candidate PR #971 exact SHA `3a8ea481bfc525b36dfeb5f80ead23fa2b0eb326` passed all five validation lanes; artifact digest and offline proof independently verified. Production remains unchanged and PR remains draft/open.
- Do not merge until the full 92-file manual review and final live Free-reserve/resource preflight are complete. Merge to the dedicated production branch is the deployment approval action.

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
- Align both legacy recovery predicates with the primary Workflow readback standard: post requires exact rendered profile listing plus green badge; comment requires exact thread listing or confirmed profile-parent relation plus green badge tied to the exact remote comment ID. Keep uncertain/unverified outcomes held/deferred and readback-only; never resubmit an uncertain public action.
- Add regression tests for API-only post and comment outcomes through the legacy recovery path, plus positive cases for exact rendered post/comment badge evidence and comment-ID mismatch. Existing Workflow readback API-only tests do not exercise these legacy helpers.
- The five green checks on `6638b13` remain valid for that SHA only; do not claim they validate the upcoming fix. Run all five required lanes on the final post-fix SHA.
- Deployment decision unchanged: do not require CPU improvement or post-activation CPU telemetry before activation. Deploy approved fixes through the existing guarded staged production release, then measure CPU and operational outcomes from genuine natural :15/:45 heartbeats. CPU thresholds and complete unsampled Workflow evidence are post-activation acceptance/rollback checks.
- Remaining gates: full 101-file manual review; staged live-version/Workflow registration and exact rollback/cleanup review; final read-only Cloudflare Free/D1/AI/request/storage/Worker/bundle/bindings/Cron/Workflow preflight; public rendered-readback/green Verified evidence boundaries.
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
