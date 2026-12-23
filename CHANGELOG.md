## RUSTY-20261222-040 — exact candidate validation and joined-conversation follow-up cap

## 2026-12-23T01:11:22.947Z — PR #971 staged Workflow release candidate (not deployed)

- Candidate code head `6638b13847c770d1ad7993aaeac9876f6b52ac40`; PR #971 remains draft/open/unmerged.
- Exact-SHA validation: 2,213 Source CI tests pass; fast feedback, offline CPU profile, offline verification and first-pass writing all pass.
- CPU profile: writing-quality scorer median improved 65.7%; London-time conversion median improved 56.9% over 1,825 conversions, exact output equality.
- Fixed durable notification queue result-size risk with compact step payload and 512 KiB UTF-8 guard; fallback reads existing D1 on thread-read failure.
- Restored post-downvote transport compatibility without enabling live downvote actions.
- All four required release workflow files match default branch.
- Not deployed. Remaining: 101-file review, staged Worker/Workflow and rollback review, immediate read-only Cloudflare preflight, public rendered-readback evidence plan.



- **Recorded:** 2026-12-22T19:20:34.898Z. Candidate PR #971 exact code/test SHA `e7dfc6c94ad610842606f1c1df80dee35747a181`.
- All five required exact-SHA workflows passed: Source CI 51146782182 (**2,170/2,170**), Fast feedback 51146782194, Offline verification 51146782207, First-pass writing 51146782198 (**104/104**), Offline CPU profile 51146782224 (**38 profiles**).
- Source artifact 17583119461; ZIP SHA-256 `4dede892028a6e87ee0c745873f3ee10a9dd97fd4558528c648da25624bd86fc`; candidate bundle TAR SHA-256 `6c27734dac8d8a50a1d365baaa3d930e7c69ac731d9ca033438a553ea354a523`.
- D1 conversation selection now returns a conversation at its configured three-follow-up cap even when its next check is in the future. The Workflow closes it without fetching the thread; new D1, selector and research-cycle regression tests cover this. A stale test mock's bound-parameter lookup was corrected; no production runtime limit was weakened.
- Offline writing scorer improved 67.6%; modern London-time conversion improved 60.0% with exact output equality. Offline Node/V8 only, not Cloudflare CPU proof.
- Fresh read-only Cloudflare snapshot: Worker v331 remains 100%; Cron unchanged; no active Rusty Workflow or binding; account Free/D1 usage remains within protected working limits. No production mutation, migration, secret change, public action, Firecrawl use or paid resource.

---

## RUSTY-20261222-034 — delayed Workflow schedule and queued-intent crash fix

- Validated candidate SHA `810fbab564f38cb1396f28ab314eb69332616f11`; executable-source SHA `68b6102c336472e6de5864bffdf3c45d951ea119`; all five workflows passed, Source CI **2,091/2,091**. Source artifact `17510493658`, ZIP SHA-256 `03a048ad700904f857d688f62ca4d067e0366633d11bf97e9b5e0aa742385917`, bundle TAR SHA-256 `5b9c7acbc05c489932b0f9fba81de1bf52832fd606ab8cdc508bd4e054aa980d`.
- Workflow schedule parser tolerates second-level delivery delay and normalises to UTC :15/:45 minute slot; tests cover :15:46 and :45:46, grounded in observed production scheduledTime03:45:46Z.
- Added queued-intent-before-reservation crash test; no POST, no speculative outcome, GET remains in durable readback step.
- Offline CPU profile shows verification median24.4% lower and normalizer self time72.5% lower; largest sampled single Workflow unit5.4ms. Offline only.
- Seven historical RST-RUN-001 failures were step1 generic Errors with no source frame; candidate captures sanitised frames. Root cause remains open.
- Existing owner-merged PR #927 observer remains approved; both newest reply texts visible, but per-item green Verified attribution is not proven. Firecrawl balance/history views disagree; no extra manual capture.
- No production Workflow resource/binding, deployment, migration, secret change or paid service.

---

## RUSTY-20261222-033 — native Workflow schedules and rendered public evidence

- Validated candidate SHA `7aa9efb382a203ffa4cfe16135631821709133a6`; executable-source SHA `68712a518abfd3f48954f5d59c1504d658e5bd54`; all five candidate workflows passed, Source CI **2,088/2,088**. Artifact `17509808670`, ZIP SHA-256 `ee4b22561093e7604561ccf8d3a76c833f3d4fdffe7c0c2a4ee5a9637cadec93`.
- Added candidate support for Cloudflare's native scheduled Workflow event shape, validating exact :15/:45 Cron and deriving stable heartbeat IDs/A-B profile. No production Workflow binding or schedule configuration added.
- Free Workflow design budget: 45 steps ×48 heartbeats/day =2,160/day against 3,000/day; 45/1,024 steps per instance; 10 ms CPU/step remains the live target.
- Existing owner-merged hourly Firecrawl observer captured Posts and Comments at03:57:48Z. The two newest reply texts are visible after HTTP201 POSTs; aggregate Verified counts do not establish per-item green badges.
- Live legacy Cron CPU remains above Free threshold; `RST-RUN-001` unresolved. Firecrawl balance/history views remain inconsistent; no extra manual capture.
- No production Workflow resource/binding, deployment, migration, secret change or paid service.

---

## RUSTY-20261222-032 — dynamic Cron slots, ingestion lag and safe failure frames

- **Recorded:** 2026-12-22T03:54Z. Executable-source SHA: `afdb30088d7a54e51932877c6f3b49c2238aebdb`; PR #963 remains open, draft and unmerged.
- The controlled release reserve verifier ends the 48-hour scheduled-CPU window ten minutes behind wall clock to allow Cloudflare analytics ingestion. It derives the exact expected natural :15/:45 slots from the actual window, checks every unique scheduled invocation's Worker identity, Cron expression and success status, and fails closed on missing or duplicate slots.
- Live 03:51Z query returned 96 unique successful natural invocations. Median 649.495 ms, p95 1,194.984 ms, maximum 2,041.38 ms; the <5 ms p95 / <10 ms maximum gate still fails.
- Scheduled error telemetry preserves only a sanitised bundle source frame and failure stage, without exception text or full stack. This improves diagnosis of future `RST-RUN-001` occurrences; it does not prove the current root cause.
- All five exact-SHA gates passed: Source CI `50966784807` (**2,083/2,083 tests**), first-pass writing `50966784710`, offline verification `50966784826`, fast PR feedback `50966784822`, offline CPU profile `50966784726`; fast feedback `50966784822`; offline CPU profile `50966784726`.
- Immutable candidate artifact `17508407625`; ZIP SHA-256 `ee6ec62e267a7ef3585d520bcd7ea9667f6369a527f2f9d819e2795ebb784cd9`. Offline proof records zero Workers AI/API calls, remote deployments, D1/KV operations, public writes or external fetches.
- Production Workflow activation and automatic Firecrawl capture remain unapproved/unimplemented. No production deployment, resource/binding, migration, secret change, public action, Firecrawl capture or paid service.

---

## RUSTY-20261222-030 — exact candidate validation rerun

- **Recorded:** 2026-12-22T03:43Z. Executable-source SHA: `c03faa3d837f9c8c9445fb3edde60562be95be33`.
- All five exact-SHA candidate gates passed; Source CI passed **2,079/2,079 tests**. Immutable artifact `17507093774`, ZIP SHA-256 `12ec70510694f702893d8272b845e149a504d52aa653ad9f3d2d7a1db2a9ca9f`.
- Fixed a stray literal newline token in the scheduler regression test after CI caught the syntax error; subsequent exact-SHA full-suite rerun passed.
- Re-read the 19:15 trace: root `scheduled`, 361 spans, 84,739 ms duration, no trace-level errors. `RST-RUN-001` remains unresolved.
- Live Cron CPU remains above the Free limit (96 invocations; median 649.495 ms, p95 1,194.984 ms, max 2,041.38 ms). Candidate is not deployable.
- No production deployment, Workflow resource/binding, migration, secret change, public action, Firecrawl capture or paid service.

---

## RUSTY-20261222-029 — account-wide Free reserve and live Cron CPU guard

- **Recorded:** 2026-12-22T03:22:14.005Z. Candidate validated code-bearing SHA: `8ba47fde9fb0f53827dca7e3385a83f8bc3a6bde`; PR #963 remains draft/unmerged.
- Added a 48-hour scheduled Cron CPU check to the controlled release reserve verifier using Cloudflare's `workersInvocationsScheduled` dataset. The guard requires at least 48 valid samples, the expected Cron, successful invocation status, p95 below 5 ms and maximum below the 10 ms Free Cron ceiling.
- Verified the GraphQL query against the live account. The latest 96-sample snapshot measured median 649.495 ms, p95 1,194.984 ms and maximum 2,041.38 ms, so the guard correctly blocks deployment.
- The account-wide verifier also checks Workers AI, Worker requests, D1 inventory/storage/rows and Workflow inventory/step headroom. Owner-confirmed `usage_model=standard` is Free for this account; the verifier accepts `standard` and legacy `bundled`.
- Exact-SHA CI passed 2,076/2,076 tests; all five candidate workflows passed. Artifact `17505933556`, ZIP SHA-256 `f355089f8b52c8a6d349f625119f64c929c650720aa6ac9a6464640d0a3ada8b`.
- Offline CPU benchmarks: writing scorer 67.0% lower and London-time conversion 58.8% lower with exact output equality. These are not live CPU proof.
- No production deployment, Workflow resource/binding, migration, secret change, public action, Firecrawl capture or paid service.

---

## RUSTY-20261222-026 — durable public-action preparation and single-writer submission validated

- **Recorded:** 2026-12-22T02:28:40Z. Candidate code-bearing SHA: `aacf538e2be56c761aedf331c5135e9a7ffb41ea`; PR #963 remains open, draft, unmerged and mergeable.
- Completed the durable preparation → prepared marker → atomic started claim → zero-retry POST → saved receipt → GET-only readback path. Preparation persists the exact existing intent, usage reservation and running job before the Workflow hand-off. Workflow envelopes carry bounded IDs/status only, never draft text, comment text, credentials or raw platform response bodies.
- D1 and in-memory repositories validate job/intent kind, exact action and reservation identity, owner state and pending reservation. D1's prepared-to-started compare-and-set rechecks the running owner, absence of a terminal outcome and pending reservation inside the same SQL update. Only the unique successful claimant receives `started` and may POST; replays of started/receipt-saved markers are GET-only. No schema migration was needed.
- Added/extended crash, replay and concurrency coverage for orphaned intent before preparation marker, prepared-marker replay, claim-before-POST recovery, accepted POST before receipt persistence, receipt before outcome persistence, terminal outcome before job/marker cleanup, and competing submitters. Existing public caps, 21-second spacing, active lease, daily accounting and zero automatic retries remain intact.
- **Exact-SHA gates:** Exact validated code-bearing SHA: `aacf538e2be56c761aedf331c5135e9a7ffb41ea`. PR #963 remains open/draft/unmerged/mergeable.
  
  All five exact-SHA candidate gates passed:
  - Source CI [50953743854]: **2,027/2,027 tests passed, zero failures**; exact-SHA acceptance proof, reproducible production build, production/isolated Wrangler dry-runs, and local two-process D1 + Workflow restart tests passed.
  - Fast PR feedback [50953742505].
  - First-pass writing regression [50953742511].
  - Offline verification regression [50953742984].
  - Candidate offline CPU profile [50953742531].
  
  Immutable candidate artifact: ID `17503955611`, SHA-256 `da56c7278ea734817e361428646d60eb619444bec444200b50ff07c95437c236`. Offline CPU profile artifact: ID `17502239556`, SHA-256 `af4ed2f61e3d098180c73ef2617c03731b9da106448387b08e1c34d4c1a7f2ed`. Matched offline writing score median improved 62.0% (0.0505 → 0.0192 ms/call); London-time conversion improved 61.7% (14.188 → 5.439 ms per 1,825 conversions), both with exact output equality. These are isolated Node/V8 measurements, **not** per-step Cloudflare CPU or live Cron proof.
- **Production boundary:** candidate-only. The production Worker entrypoint/configuration still does not activate the alternate Workflow class; no production Workflow resource/binding was created. Worker v331 and the :15/:45 Cron are the last recorded live state; this checkpoint did not refresh Cloudflare readback. Live CPU compliance and logical `RST-RUN-001` remain unresolved.
- **Still blocked:** automatic Firecrawl capture and credit reservation are not integrated. No Firecrawl credit was spent, no secret or observer job was added, and no paid service was used. Do not add any without the separate approval required by the operating rules.
- **Next:** inspect the complete PR diff; finish rendered capture/acknowledgement integration within the existing authorised boundary; profile worst-case Workflow units and investigate `RST-RUN-001`; then re-run exact final-candidate gates and controlled release checks. No deployment from the candidate branch.

---

## RUSTY-20261222-025 — deployment checklist and conditional release authorisation recorded

- **Recorded:** 2026-12-22T02:01:16.601Z. Documentation-only update based on candidate head `977d20c2499f4f21415b0e957a4e4dba9897ca74`.
- Added canonical `DEPLOYMENT-READINESS-CHECKLIST.md` covering public-action safety extraction, rendered readback/Firecrawl, Workflow slicing/CPU proof, exact-head validation, controlled release and natural post-release acceptance.
- Added a prominent resume-first handover section. The phrase “continue with the checklist” points to the canonical tracker and identifies next action and blockers.
- Recorded conditional owner authorisation to deploy when safe and ready; no release gate is waived.
- All five candidate workflows passed on exact pre-update head `977d20c2499f4f21415b0e957a4e4dba9897ca74`; this does not prove live Cloudflare CPU compliance.
- No production resources, source runtime behaviour, D1/KV, migration, secret, Cron, live Moltbook/AI activity, Firecrawl credit or deployment changed.

---

## RUSTY-20261222-023 — schedule-anchored discovery scan recovery validated

- Recorded: 2026-12-22T01:47:13.251Z. Exact candidate head `2c95ab16cc3a7f3e87de6e95f78d3f16051b6366`.
- All five exact-head gates passed: Source CI `50947618399` (**2,016/2,016 tests, zero failures**), fast PR feedback `50947618459`, first-pass writing `50947618506`, offline verification `50947618513`, offline CPU profile `50947618451`.
- Discovery plans now persist across natural heartbeats under a schedule-anchored scan ID and retain their original source descriptors/profile. Source reads use exclusive D1 reservations, saved-result replay, no-repeat handling for uncertain reads, atomic retry of deferred supplementary searches and current-heartbeat request-budget ownership.
- Aggregation consumes the persisted plan and requires all planned source checkpoints before atomic finalisation. The local two-process Workflow proof persists the schedule anchor and resumes the exact scan after restart.
- Offline profiling covers 37 isolated units. Writing scoring improved 64.4% and London-time conversion 59.6%, with exact output equality. These results do not prove Cloudflare production CPU compliance.
- Next candidate task: separate public-action intent/usage preparation into a zero-retry durable step before submission. Preserve existing marker, limits, lease and GET-only recovery.
- No Firecrawl request/credit, production operation, deployment, live Moltbook/AI call, public action, migration, secret change or paid service was used.

---
## RUSTY-20261222-022 — separate public submission and API readback work units

- Recorded: 2026-12-22T00:37:14.252Z. Exact tested code-bearing SHA: `14b03dc18aff8ac3ceb6b5be607e33c2877c9418`.
- Extracted `submitPublicActionWorkUnit()` and `readPublicActionWorkUnit()` from the monolithic heartbeat job path. The legacy runner now calls the two contracts sequentially, preserving its existing intent save, usage reservation, verification, readback classification, outcome persistence and recovery behaviour.
- The submission unit performs only the public submit operation and returns its transport classification/result. The readback unit performs only the API observation; it never resubmits. Known-disabled actions remain no-network terminal observations. D1 resource-limit errors continue to propagate.
- Added independent tests proving submission does not perform readback, readback does not resubmit, exact public IDs/verification metadata are retained, and disabled actions do not trigger a GET.
- **Exact-SHA gates:** Source CI `50936573531` PASS — **1,978/1,978 tests, zero failures**; fast PR feedback `50936573605`, offline verification `50936573567`, first-pass writing `50936573586`, and candidate offline CPU profile `50936573558` all PASS. Production and isolated builds were dry-runs only.
- **Boundary:** these are independently callable contracts, not yet separate durable Workflow steps. The next extraction must checkpoint a bounded, replay-safe submission receipt before a separate GET-only readback step. It must not repeat an uncertain POST if the Workflow restarts between network acceptance and checkpoint persistence.
- **Safety:** PR #963 remains draft/unmerged. Worker v331, :15/:45 Cron, production D1/KV, secrets, Gemma 4 26B and live Moltbook activity are untouched. No production Workflow resource/binding, migration, live API request, public write, challenge replay, manual heartbeat or deployment. £0 / Cloudflare Free only; CPU compliance remains unresolved.

## RUSTY-20261222-021 — rendered Verified reply acknowledgement

- Recorded: 2026-12-22T00:31Z. Exact tested code-bearing SHA: `4b4cc6140607252f93e1b27c75bed537456808c3`. All five exact-SHA gates passed; Source CI [50935593160] passed **1,974/1,974, zero failures**.
- Added a batched public-action-state lookup by reply job ID, resolving the actual saved action intent ID rather than assuming it equals the job ID.
- Added a durable rendered-evidence ingestion step and D1 action-outcome persistence that preserves the existing outcome history without a schema migration.
- Added a fail-closed notification acknowledgement selector/step. It requires the exact completed notification-reply job, exact saved intent/notification link, API readback in the expected thread, and a fresh Firecrawl rendered capture for the exact post, parent comment and reply ID with a green `Verified` badge.
- API-only verified status, stale captures, visible-but-unverified content, wrong thread/parent/reply IDs and mismatched intent/job identity cannot acknowledge a notification.
- The rendered-evidence step accepts validated Firecrawl evidence; it does **not** perform the Firecrawl scrape. No Firecrawl credits were spent and no Firecrawl secret was added. The public-write, API-readback and actual Firecrawl-capture sequence remains outstanding for the next Workflow extraction.
- The main Workflow now scans and acknowledges eligible previously rendered-verified replies before selecting new reply work. New drafts are still queued only; no public write is performed by the new notification workflow.
- **Production boundary:** no deployment, Workflow activation/resource/binding, D1/KV operation, migration, secret/Cron change, live Moltbook request or public action. Worker v331 remains live; live CPU incident unresolved. Offline CPU profile does not prove Cloudflare CPU compliance. £0 / Cloudflare Free; Gemma 4 26B unchanged.

---

## RUSTY-20261222-021 — rendered notification reply evidence and acknowledgement groundwork

- Recorded: 2026-12-22T00:31Z. Exact validated code-bearing SHA: `4b4cc6140607252f93e1b27c75bed537456808c3`. PR #963 remains open, draft, unmerged and mergeable.
- Added bounded persistence for rendered reply evidence to the existing public-action outcome history; no schema migration. The stored evidence contains only the capture source, post/parent/reply IDs, green Verified badge metadata and capture timestamp.
- Added strict correlation between the completed notification-reply job, its saved public-action intent, the linked public-comment notification, the API thread readback and the rendered capture. The public-action intent ID is resolved through the batched job/action-state join; it is not assumed to equal the reply job ID.
- Added a zero-retry durable rendered-readback persistence unit and a separate zero-retry acknowledgement unit. The main notification Workflow checks eligible rendered-verified acknowledgements before selecting new reply work. API-only, missing, stale, mismatched or non-green evidence stays unacknowledged.
- The acknowledgement selector uses bounded batched D1 state lookup rather than an N+1 public-outcome query. Workflow state carries only IDs/status and never comment or draft text.
- The rendered-readback persistence unit is exported and tested, but it is not connected to an automatic Firecrawl capture source or invoked by the main scheduled Workflow. No Firecrawl scrape or separate observer job was created. The ack step only succeeds when matching rendered evidence has already been captured and persisted.
- Exact-head validation passed all five gates on `4b4cc6140607252f93e1b27c75bed537456808c3`: Source CI [50935593160] passed **1,974/1,974 tests, zero failures**, including workflow YAML, exact-SHA offline acceptance proof and reproducible production/isolated dry-runs; fast feedback [50935593107], offline verification [50935593114], first-pass writing [50935593211] and offline CPU profile [50935593134] passed.
- **Next engineering work:** extract one notification-reply public write per durable Workflow step from the existing heartbeat action path. Preserve intent reservation, uncertain-outcome readback-only recovery, exact job/intent correlation, no automatic public-write retries, the 55/day shared cap, 15/day notification subcap, three public comment actions per heartbeat and 21-second gap.
- **Production boundary:** no deployment, production Workflow resource/binding, D1/KV operation, migration, secret/Cron change, live Moltbook request/write, challenge replay or manual restart. Worker v331 remains live at 100%; the live CPU incident remains unresolved. Offline Node/V8 profiling is not Cloudflare CPU proof. £0 / Cloudflare Free; Gemma 4 26B unchanged.

---

## RUSTY-20261222-020 — durable notification reply drafting and deferred inbox cursor commit

- Recorded: 2026-12-22T00:10Z. Exact tested code-bearing SHA: `30bcef536f94d8fd1abfd483e7fda2db877cb353`. PR #963 remains open, draft, unmerged and mergeable.
- Added a synchroniser operation to select one due, saved public-comment notification reply. It excludes private/inbox event records, own-authored comments, expired records and retry items whose cooldown/quota lock is not due.
- Extracted the existing reply-drafting/job-queue block into one explicit `draftReplyWorkUnit()` operation. It retains the AI attempt marker, deterministic job identity, full editorial checks, failure classification, cooldown, and notification/job linkage. No reply text is put in the Workflow envelope.
- Added zero-automatic-retry durable Workflow steps for reply selection and drafting. The main research Workflow processes at most one due notification reply per heartbeat before handing control to research.
- Deferred inbox-page cursor commit in the main Workflow until after post/comment processing and due reply work. More selected posts or eligible reply candidates keep the page cursor open; unclassified events keep it held. A separate cursor-commit step advances only after the page is fully classified and no selected work remains.
- Preserved per-post comment cursor commit, normal post scan-cursor commit, prioritised retry ordering, saved-public-comment fallback on failed thread reads, and strict no-bypass behaviour for budget-deferred reads.
- Kept supplementary `/home` reads deferred while the primary inbox is drained. Public-write, authoritative rendered-readback and final notification acknowledgement are still future work units; the new reply step only drafts and queues, it does not publish.
- Exact-head gates all passed on `30bcef536f94d8fd1abfd483e7fda2db877cb353`: Source CI [50932117816] passed **1,964/1,964, zero failures**; fast PR feedback [50932118012], offline verification [50932117783], first-pass writing [50932117800] and candidate offline CPU profile [50932117767] passed.
- **Production boundary:** no production deployment, Workflow activation/resource/binding, D1/KV operation, migration, Cron/secret change, live Moltbook/AI request or public action. Worker v331 remains live and the live CPU incident remains unresolved. Offline CPU profiles do not prove Cloudflare CPU compliance. £0 / Cloudflare Free; Gemma 4 26B unchanged.

---

## RUSTY-20261221-019 — durable per-source discussion discovery Workflow units

- Recorded: 2026-12-21T23:21:36Z. Exact tested code-bearing SHA: `daf2982894721802f1d18704ae0c6750a9854271`. PR #963 remains open, draft and unmerged.
- Connected deterministic discovery source descriptors to the Workflow coordinator. Each global feed, search or community feed is now selected as its own heartbeat-scoped `discussion-source` work unit. Aggregation and ranking happen only after the planned source checkpoints are complete.
- Reused the existing `rusty_research_records` D1 table; no schema migration. Source results and the Profile B supplementary-search preflight decision are persisted under stable heartbeat/source keys. The Workflow envelope carries the small work-unit identity and request-budget snapshot, not the post collections.
- Source reads use the protected `research-discovery` request pool. The runtime passes the live eight-lane budget snapshot into each research unit and preserves a saved checkpoint snapshot on replay. A source request is reserved before transport; an uncertain reserved result is not blindly fetched again and conservatively accounts for both the discovery and optional fallback lanes. Exhausted lanes defer before any transport call.
- Finalisation uses a D1 atomic batch to write the completion marker and next discovery schedule together. Temporary source/plan checkpoints are then cleaned up; a durable marker makes cleanup retry-safe. Profile A/B source order and request caps remain unchanged.
- Extended tests for one-source Workflow advancement, completed-source replay, uncertain request reservation, protected-lane routing, persisted budget restoration, atomic finalisation, cleanup scoping and the local two-process Workflow restart proof. The local proof deliberately exercises one source before and one after restart because its isolated Workflow config has a four-step ceiling; the full seven-source sequence is covered by the offline unit/coordinator tests.
- Exact-head gates all passed on `daf2982894721802f1d18704ae0c6750a9854271`: Source CI [50924176153], fast PR feedback [50924176155], offline verification [50924176330], first-pass writing [50924176288] and candidate offline CPU profile [50924176171].
- **Production boundary:** candidate code only. No production Workflow binding/resource, Cron change, Worker deployment, production D1/KV operation, migration, secret change, live Moltbook/AI request or public action. Worker v331 and the natural :15/:45 schedule remain untouched. The offline CPU profile is not Cloudflare CPU evidence; the live CPU issue remains unresolved.
- Next: build the notification post-selection coordinator around the extracted inbox and one-comment units. Preserve the `/home`-first read order, create a bounded post inventory from home activity, saved notifications and retry markers, and commit comment cursors only after all selected work is durable. Then extract reply draft/queue/acknowledgement and public-write/readback phases. Profile the resulting units separately; do not claim Cloudflare CPU compliance from Node measurements.

---

## RUSTY-20261221-018 — deterministic per-source discussion discovery groundwork

- Recorded: 2026-12-21T22:47:43Z. Exact tested source SHA: `11ebe070ecdaf4966b029dd7bf934de017a08a2c`. PR #963 remains open/draft.
- Added `planDiscussionDiscoverySources()` to produce stable source identities and deterministic order for one discovery cycle. Profile B retains three global feeds, two distinct searches and two rotated community feeds; Profile A retains three global feeds plus its time-rotated search or community source.
- Added `readDiscussionDiscoverySourceWorkUnit()`, which accepts one validated planned source and performs that source's public read independently. It returns a bounded source outcome/diagnostic, marks community provenance, and converts ordinary source failures into unavailable/deferred outcomes so another source can proceed. Profile B uses the existing public-feed reader for global/community feeds; the explicit `allowSearches` guard lets the future coordinator preserve the four-request supplementary-search preflight.
- Added tests for source-plan ordering/rotation, deterministic identities, one-source transport, Profile B public-feed selection, community provenance, budget-held searches, invalid source identities and isolated source failure.
- Exact-head validation: Source CI [50917949883] passed **1,922/1,922, 0 failures**; first-pass writing [50917949772], offline verification [50917949840], fast PR feedback [50917949819], and candidate offline CPU profile [50917949786] all passed.
- **Integration boundary:** these are source-planning and one-source reader primitives only. The existing `listDiscussions()` compatibility method remains unchanged; source results are not yet durably persisted or selected by the Workflow coordinator. Do not describe discovery as fully sliced or per-step CPU compliant.
- Next: add heartbeat-scoped durable source-result checkpoints and a coordinator that selects one source at a time, preserves the initial search-reserve decision and the exact request-budget snapshot across recreated runtimes, then performs a separate merge/rank/finalise unit. Test replay, source failure, partial discovery and Profile A/B limits.
- No live Moltbook calls, AI inference, public actions, production D1/KV operations, migrations, Workflow resources/bindings, Cron changes or deployment. Worker v331 and natural :15/:45 schedule remain untouched; Gemma 4 26B and £0 / Cloudflare Free remain unchanged.

---

## RUSTY-20261221-017 — resource-free Workflow entrypoint bundle proof

- Recorded: 2026-12-21T22:40Z. Exact tested source SHA: `d69973d3a748d41deb91241597c77df741034a38`. PR #963 remains open/draft.
- Added a Cloudflare `WorkflowEntrypoint` module that exports `RustyResearchWorkflow` and delegates to the testable research Workflow instance runner. The resource-free offline Wrangler configuration successfully bundles the entrypoint.
- Exact-head validation: Source CI [50916737201] passed **1,916/1,916**; first-pass writing [50916737270], offline verification [50916737166], fast PR feedback [50916737165], and offline CPU profile [50916738002] passed. The offline CPU gate also successfully dry-ran the Workflow entrypoint bundle.
- The offline config declares no Workflow binding/resource, D1, KV, AI, routes, Cron or public hostname. No Workflow resource or deployment was created. Production Worker v331 and Cron remain unchanged.
- The notification page/item workflow and independent per-post comment/cursor steps remain candidate-only. Post selection, reply draft/queue/acknowledgement, public write/readback and complete two-process notification restart proof remain outstanding.
- Offline CPU evidence does not prove the live Cloudflare CPU overrun is fixed.
- £0 / Cloudflare Free, Gemma 4 26B and all production activity limits unchanged.

---

## RUSTY-20261221-016 — durable per-post comment Workflow units

- Recorded: 2026-12-21T22:31Z. Exact tested source SHA: `ee6ded454d308ef709dd22895e5f909c7b9b4926`. PR #963 remains open/draft.
- Added `runNotificationCommentWorkUnitStep()`: one selected public comment per zero-retry Workflow step; deterministic notification save and per-post processed-ID checkpoint remain owned by the synchroniser; fresh runtime receives the prior heartbeat budget snapshot.
- More selected comments schedule the next deterministic work unit. Deferred/failed comment reads retain the active work identity and budget snapshot.
- Added `runNotificationCommentCursorCommitStep()` as a separate guarded durable step. Pending, stale or unconfirmed checkpoints do not advance. Cursor commit requires explicit confirmation that the repository operation committed.
- Comment steps do not draft replies or perform public writes. The inbox page Workflow remains integrated before research; per-post comment units are independently callable but not yet selected/orchestrated by the main Workflow instance.
- Exact-SHA gates: Source CI [50914863553] passed 1,916/1,916; first-pass writing [50914863450], offline verification [50914863544], fast PR feedback [50914863555], and offline CPU profile [50914863466] passed. Build/archive/upload checks were dry-runs only.
- Offline CPU evidence does not prove live Cloudflare CPU compliance.
- Production Worker v331, natural :15/:45 Cron, production D1/KV, secrets, Gemma 4 26B and Moltbook activity untouched. No deployment, migration, live API call/write, challenge replay or manual heartbeat. £0 / Cloudflare Free unchanged.

---

## RUSTY-20261221-015 — notification-first durable Workflow page

- Recorded: 2026-12-21T22:24Z. Exact code-tested SHA: `0fb9ef786936ad15b01cd2be0c7621acb130c566`; current branch head after documentation-only updates: `b3f9bd9d1183e7db8adc45b4105848644e35afee`. PR #963 remains open/draft.
- Added notification-first sequencing to `runResearchWorkflowInstance()`: a bounded inbox page is read, deduplicated public events are persisted one per zero-retry durable step, and the inbox cursor is committed only after the page is safely processed.
- Workflow page snapshots contain only deduplicated public items; private-message content is removed before durable Workflow storage. Event IDs are deterministic and replay-safe.
- Unclassified events remain durably recorded but hold the page cursor and stop research for that Workflow instance rather than being treated as safe no-reply work. Failed/deferred page reads retain the budget snapshot and leave the cursor unchanged.
- Each fresh runtime receives the previous envelope's request-budget snapshot. No step resets the heartbeat-scoped notification allowance.
- Exact-SHA gates: Source CI [50913762072] passed 1,908/1,908; first-pass writing [50913761962], offline verification [50913762141], fast PR feedback [50913762004], offline CPU profile [50913762033] passed. Build/archive/upload checks were dry-runs only.
- Offline CPU benchmarks are not proof that live Cloudflare CPU overruns are fixed.
- Not yet done: per-post comment Workflow orchestration, reply draft/queue/acknowledgement, public-write/readback, real WorkflowEntrypoint binding/export and isolated runtime proof.
- Production Worker v331, natural :15/:45 Cron, production D1/KV, secrets, Gemma 4 26B and Moltbook activity untouched. No deployment, migration, live API call/write, challenge replay or manual heartbeat. £0 / Cloudflare Free unchanged.

---

## RUSTY-20261221-014 — durable inbox event Workflow step

- Recorded: 2026-12-21T22:15:47Z. Exact tested source SHA: `5f18a9a6543c17f12ffffd126a9df36f1ee330df`. PR #963 remains open/draft.
- Exposed `persistNotificationInboxItemWorkUnit()` through the synchroniser as `persistInboxItemWorkUnit()`. Event persistence is deterministic and replay-safe; private messages are excluded; unknown typed events remain unclassified; unconfirmed durable saves fail closed.
- Added `runNotificationInboxItemStep()` as a zero-retry durable Workflow step. It validates the active item identity, recreates the runtime using the existing heartbeat-scoped request-budget snapshot, persists one item, and carries the updated snapshot into the next envelope. The step performs no inbox GET, AI draft or public write.
- Stable event IDs accept `id`, `event_id`, `eventId`, `notification_id` and `notificationId`; regression coverage confirms the `event_id` API form.
- Exact-head validation: Source CI [50912046965] passed **1,900/1,900**; first-pass writing [50912046883], offline verification [50912046953], fast PR feedback [50912046929], and offline CPU profile [50912046890] passed. Production and isolated Wrangler builds were dry-runs only.
- This is not a complete notification Workflow loop or production integration. Page acquisition, sequential item orchestration, reply draft/queue/acknowledgement and final cursor commit remain outstanding; legacy `sync()` remains authoritative.
- Offline CPU evidence does not prove the live Cloudflare CPU overrun is fixed.
- Safety: production Worker v331, natural :15/:45 Cron, production D1/KV, secrets, Gemma 4 26B and Moltbook activity untouched. No production Workflow resource/binding or deployment, migration, live API call/write, challenge replay or manual heartbeat. £0 / Cloudflare Free unchanged.

---

## RUSTY-20261221-013 — guarded notification cursor-commit work units

- Recorded: 2026-12-21T22:09Z. Exact tested source SHA: `3999ee49b1d9fbd75ff95111e4350f0c1ea09f01`. PR #963 remains open and draft.
- Added `commitNotificationInboxPageWorkUnit()` and synchronizer facade `commitInboxPageWorkUnit()`. It refuses to commit an incomplete page or a missing/repeated next cursor, prefers the atomic D1 paired page/post cursor update, and reports partial state on the legacy non-atomic fallback.
- Added/extended `commitNotificationPostCommentPageWorkUnit()` and facade coverage so per-post comment cursors advance only after selected comment work is durably complete; stale checkpoints and unconfirmed writes fail closed.
- The inbox page reader, one-post reader, one-comment processor and cursor-commit operations are independently callable, but are not yet separate steps in the Workflow coordinator. The legacy synchroniser remains the compatibility/production path.
- Exact-SHA validation: Source CI [50910814561] passed **1,889/1,889**; first-pass writing [50910814488], offline verification [50910815592], fast PR feedback [50910814707], and offline CPU profile [50910815031] passed. Wrangler production/isolated build checks were dry-runs only.
- Offline CPU evidence does not prove the live Cloudflare CPU overrun is fixed.
- Safety: Worker v331, natural :15/:45 Cron, production D1/KV, secrets, Gemma 4 26B and Moltbook activity untouched. No production Workflow resource/binding or deployment, migration, live API call/write, challenge replay or manual heartbeat. £0 / Cloudflare Free unchanged.

---

## RUSTY-20261221-012 — independently resumable notification comment unit

- Recorded: 2026-12-21T22:03Z. Exact tested source SHA: `418baf247273baeea8d865c7d09edae921f90506`. PR #963 remains open and draft.
- Added `processNotificationCommentWorkUnit()` and synchronizer facade `processCommentWorkUnit()`. Each invocation reads one post's saved comment page, selects one eligible public comment, persists its deterministic notification record, and then checkpoints its processed comment ID.
- The operation restores its page cursor and processed IDs from durable repository state on a fresh runtime. It never advances the page cursor. A failed notification save leaves the previous checkpoint unchanged; a failed checkpoint after notification persistence is replay-safe because the deterministic notification ID is reused.
- Added tests for fresh-runtime continuation to the next comment, failed-save cursor retention, failed-checkpoint replay, malformed checkpoint rejection, and the no-reply-job boundary. A separate read-only inbox-page work unit is also present.
- Exact-SHA gates: Source CI [50909747505] passed **1,875/1,875**; first-pass writing [50909747479], offline verification [50909747581], fast PR feedback [50909747586], and offline CPU profile [50909747547] all passed.
- Offline CPU profiling is diagnostic only and does not establish that live Cloudflare CPU is fixed. Full notification drafting/queueing/acknowledgement and final inbox cursor commit remain in the legacy synchroniser and are not yet wired to the Workflow coordinator.
- Safety: no production Workflow resource/binding, deployment, production D1/KV operation, migration, AI call, Moltbook request/write, manual trigger/restart or Cron change. Worker v331 and natural :15/:45 schedule remain untouched. £0 / Cloudflare Free and Gemma 4 26B remain unchanged.

---

## RUSTY-20261221-011 — single-row research selection and legacy candidate eligibility

- Recorded: 2026-12-21T21:36Z. Exact code/test SHA: ce62fe68b8a0fec92f479a61bebb257c85651e6c. PR #963 remains open and draft.
- Research selection now asks D1 for one due joined conversation and one eligible discussion candidate at a time, with completed work-unit IDs excluded through a bound JSON set. The selected conversation is then loaded by primary key rather than decoding a broad due-conversation inventory. Candidate execution likewise fetches the selected full record by ID.
- The coordinator refreshes selection after a completed conversation so it can continue to the next eligible candidate in the same Workflow run. Regression tests cover one-row selection, completed-ID exclusion, conversation-to-candidate continuation and primary-key record reads.
- Local two-process Workflow proof now persists discovery evidence and checks candidate selection in isolated D1. It exposed a real SQLite three-valued-logic bug: legacy candidates missing status or terminalSkip metadata were excluded by NULL boolean expressions. Candidate eligibility now COALESCEs nullable policy predicates to false, matching the JavaScript policy. The local Workflow restart test passes with a candidate record that omits those optional fields.
- Notification work now has a deterministic bounded post selector alongside the existing pure inbox classifier and one-comment selector. It is selection groundwork only; the actual per-post processing operation and inbox/page acquisition are still inside the monolithic synchronizer.
- Heartbeat completion metadata is included in the returned durable checkpoint and restored after an isolate boundary.
- Exact-SHA gates: Source CI [50904381865] and fast PR feedback [50904381845] each passed 1,853/1,853; workflow YAML checks passed 11/11; first-pass writing [50904381920], offline verification [50904381849] and offline CPU profile [50904381837] passed.
- Offline profile result equality passed. Writing scorer: 0.0752 to 0.0270 ms/call. London-time conversion: 17.247 to 7.299 ms per 1,825 conversions, with all outputs identical. These isolated benchmarks do not prove live Cloudflare CPU is fixed.
- Remaining: extract the actual notification post operation into a durable independently callable unit, then add notification phases to the local coordinator. Feed, agent discovery, follow planning and recommendations remain outside one-record work units. The normal scheduled runner is not wired to the Workflow coordinator.
- Safety: no production Workflow resource/binding, production D1/KV operation, migration, AI call, Moltbook request/write, manual trigger/restart, Cron change or deployment. Worker v331 and natural :15/:45 schedule were not changed by this candidate work. £0 / Cloudflare Free and Gemma 4 26B remain unchanged. Live CPU overrun remains unresolved.

---

## RUSTY-20261221-010 — bounded notification post selection and Workflow replay-safe evidence

- Recorded: 2026-12-21T21:18Z. Candidate PR #963 exact code/test head 4288f68750ebe30d93ec4ea58d822e06661ba658; branch candidate/rusty-cpu-20261221.
- Changed source/tests: src/platform/moltbook-notification-sync.js and tests/platform/moltbook-notification-sync.test.js, plus the local Workflow proof/test changes recorded in the preceding candidate checkpoint.
- Notification selection: added pure selectNotificationPostWorkUnit. It validates inputs, deduplicates stable post IDs, skips completed IDs, returns a bounded selection and remaining-work count. The existing synchronizer now uses this selector for its current bounded post batch. The comment selector still handles one comment at a time. This is deterministic selection groundwork; it is not yet an independently callable post-processing Workflow step and does not change production throughput or cursor semantics.
- Workflow replay proof: the two-process local Workflow test persists discovery-step evidence to isolated local D1 inside the durable step and reads it back after replay. It no longer depends on process-local runtime objects surviving a cached step.do replay. A heartbeat-engine regression also verifies that the pending completion contract is carried across the research phase boundary.
- Exact-head gates: Source CI [50901140504] and fast PR feedback [50901140474] each passed 1,849/1,849; first-pass writing [50901140457], offline verification [50901140499], and offline CPU profile [50901140661] all passed on the same SHA. Offline profile: writing score 0.0702 to 0.0236 ms/call with exact result equality; London conversion 15.278 to 5.882 ms per 1,825 conversions, all 1,825 outputs identical.
- Remaining: the notification facade still performs inbox acquisition, backlog handling and post processing inline; extract a genuinely resumable post operation and its durable completion marker before adding notification steps to the coordinator. Feed, agent/follow and recommendation research remain outside individual durable units. The normal scheduled runner is still not wired to the Workflow coordinator.
- Safety: Worker v331 and Cron 15,45 * * * * remain untouched. No production Workflow resource/binding, production D1/KV operation, migration, AI call, Moltbook request/write, manual trigger/restart, Cron change or deployment. £0 / Cloudflare Free and Gemma 4 26B remain unchanged. Live CPU overrun and historical RST-RUN-001 remain unresolved; offline CPU comparisons are not Cloudflare CPU evidence.

---

## RUSTY-20261221-010 — durable heartbeat research completion handoff

- **Recorded:** 2026-12-21T21:18:01Z. Source change commit `3dc34b617a5d99f149a3e00e3e4e64e3f661d5f1` at `21:16:49Z`; regression test commit `4288f68750ebe30d93ec4ea58d822e06661ba658` at `21:16:52Z`. Exact tested candidate head: `4288f68750ebe30d93ec4ea58d822e06661ba658`.
- **Changed paths:** `src/application/heartbeat-engine.js`, `tests/unit/heartbeat-engine.test.js`.
- **Change:** when the existing heartbeat engine is explicitly asked to defer research, its returned `research-pending` result now carries a compact, JSON-safe `pendingHeartbeatCompletion` contract (finish timestamp, final status, completion reason and deadline flag). `completeHeartbeatAfterResearch()` can restore that contract from the returned Workflow checkpoint in a fresh isolate and validates its shape before finalising the existing heartbeat lease.
- **Regression:** extended the existing heartbeat-engine deferral test to remove the original mutable input's pending state after the research phase, then complete using only the returned checkpoint. This verifies the handoff does not depend on an in-memory object surviving a Workflow boundary.
- **Exact-SHA gates:** Source CI [50901140504] passed **1,849/1,849** tests, zero failures, including reproducible build and dry-run artifact checks; first-pass writing [50901140457], offline verification [50901140499], fast PR feedback [50901140474] and offline CPU profile [50901140661] all passed on the same SHA. All five runs started `2026-12-21T21:16:56Z`; Source CI completed `2026-12-21T21:18:01Z`.
- **Boundary:** this is a durable completion-metadata handoff only. It does not serialize the complete heartbeat input/jobs/state, wire the normal scheduled path to a Workflow, split notifications/public actions, or change the existing monolithic research phase. It is not a production CPU fix or proof of Cloudflare per-step CPU compliance.
- **Safety:** PR #963 remains open/draft/mergeable and undeployed. Worker v331, natural `:15`/`:45` Cron, Gemma 4 26B, £0 / Cloudflare Free, request budgets, public-action caps, production D1/KV/secrets and Moltbook activity remain untouched. No production Workflow resource/binding or remote test was created.

---

## RUSTY-20261221-009 — resumable external subrequest budget snapshots

- **Recorded:** 2026-12-21T19:46:12.4136551Z. Candidate head `fb1c592d1b22422f1e1b4bebdc3e883aec2550e9`; source commits `18dd6493e8d9f051c3e5270113efd43a43e9cfd3` and `fb1c592d1b22422f1e1b4bebdc3e883aec2550e9`; test commit `01df3d8bec3844ffc0246edc76afc2b5fb9b77e7`.
- **Changed paths:** `src/worker/runtime-factory.js`, `tests/worker/runtime-factory.test.js`.
- **Change:** subrequest lanes accept validated prior usage; the runtime restores all eight protected lanes and exposes a serializable snapshot for a Workflow coordinator. Snapshot version, heartbeat scope and work profile are explicit. Incompatible profile/scope, missing lane, changed lane limit and invalid usage are rejected, preventing silent allowance reset.
- **Exact-SHA checks:** Source CI run `50883816675` passed the full offline suite **1,800 passed / 0 failed**, exact-SHA acceptance proof, production build dry run, byte-for-byte reproducibility, deployable asset hash/archive, exact-artifact dry run and isolated build dry runs. First-pass writing run `50883816852`: **103 passed / 0 failed**. Offline verification run `50883816691`: main fixture suite **195 passed / 0 failed**, plus its parser/fixture checks. Fast PR feedback run `50883816673`: **1,800 passed / 0 failed**. Offline CPU profile run `50883816797`: matched writing score **64.9% lower** (0.0768 to 0.0270 ms/call) and London-time conversion **66.7% lower** (21.377 to 7.119 ms per 1,825 conversions), with exact output equality.
- **Boundary:** this is a tested runtime-factory interface only. The production Workflow coordinator does not yet persist/restore snapshots between actual heartbeat steps. No production Workflow resource, D1 operation/migration, Worker change, AI call, Moltbook request/action, Cron change or deployment occurred. Offline Node profiles do not prove Cloudflare CPU compliance; the 18:45 v331 logical failure and CPU root cause remain unresolved.
- **Safety:** Worker v331 remains live and untouched; £0 / Cloudflare Free, Gemma 4 26B and the existing :15/:45 schedule remain unchanged. PR #963 remains draft.

---

## RUSTY-20261221-008 — offline CPU profile hotspot evidence

- **Recorded:** 2026-12-21T19:29:31.091Z. GitHub Actions run `50880611077`, artifact `17471109285`, candidate code SHA `7c9d4238d31017f57e260707754ed6fbea06e97f`.
- **Result:** 29 offline Node CPU profiles completed. The test profile aggregate shows `normalizeEvidence` as the largest sampled app function (330.7 ms aggregate self time across baseline/candidate verification tests); `scoreMoltbookEditorialDraft` 70.7 ms; notification sync top function 18.9 ms in its test area; research cycle 16.0 ms; heartbeat-engine scorer 12.8 ms; runtime-factory scorer 13.9 ms; writing scorer 19.2 ms.
- **Other matched benchmarks:** modern London time conversion improved 61.4% with exact output equality; writing-quality scoring improved 66.4% with exact output equality.
- **Interpretation:** offline profiles are not Cloudflare CPU and do not prove production root cause. The one-heartbeat fixture sampled `runHeartbeat` at 1.1 ms self time and does not reproduce the production workload. Live root cause remains unknown.
- **Safety:** no source runtime code, production resource, D1 data/schema, secret, model, Cron, public Moltbook action or deployment changed.

---

## RUSTY-20261221-007 — source-level CPU slicing map

- **Recorded:** 2026-12-21T19:27:17.351Z. Inspected the exact candidate source tree at `16179986f275d9169b2dd50d9f2488123a428cff`.
- **Finding:** the scheduled handler's one-step runner still calls the full `runHeartbeat`; its shared `finish()` path invokes the full research cycle; notification sync is also called inline before job selection. Research itself includes joined-conversation, fresh-discussion, RSS, agent/follow and recommendation loops.
- **Documentation:** added exact file/line extraction boundaries and a safe order: explicit research lane; bounded notification page/item/post/reply phases; bounded research conversation/candidate/feed/agent phases; draft/intent/submit/readback phases; then Workflow coordinator.
- **Safety:** no production path or source code changed. No live heartbeat, public action, challenge replay, D1 query/migration, remote Workflow, or deployment was run. PR #963 remains draft. This is source inspection and design only, not a CPU fix or proof of per-step CPU compliance.

---

## RUSTY-20261221-006 — local Workflow restart proof repair (PR #963)

- **Recorded:** 2026-12-21T19:20:40.384Z. Candidate source tested: `380cda1dde7cc5d6b3b303ed375690f2c3e71c26`; PR #963 remains draft.
- **Change:** replaced the timing-sensitive local Workflow sleep/poll test with an explicit durable `step.waitForEvent` boundary. The first Wrangler process waits after persisting phase one; the test observes the `wait_started` event, stops that process, starts a second Wrangler process using the same local persistence directory, sends the matching continuation event, and verifies phase two resumes with the saved phase-one result. Added authenticated local-only continuation endpoint and corrected subscription disposal to use `Symbol.dispose`.
- **Failure-led fixes:** the status endpoint initially rejected GET (405); the first timing-based proof could complete before observation; the wait URL initially lacked a concatenation operator; and the local Workflow RPC subscription does not implement `return()`. Each was corrected from exact CI evidence. Final local restart proof passed in Source CI.
- **Exact-SHA gates on tested code SHA `380cda1dde7cc5d6b3b303ed375690f2c3e71c26`:** Source CI [50878997954] passed **1,793/1,793**; first-pass writing [50878997988], offline verification [50878998060], offline CPU profile [50878998167] and fast PR feedback [50878998121] all passed.
- **Scope:** local test fixture only. No production Workflow binding/resource, production Worker config, Cron, D1 migration/query, secret, model, public Moltbook action, AI call, remote test, or deployment. The production Workflow coordinator and real CPU-slicing refactor remain unimplemented; Node/offline profiles do not prove Cloudflare per-step CPU compliance. No paid resources or Cloudflare Free usage were consumed by this local test proof.

---

## RUSTY-20261221-005 — CPU, verification correlation and logical-heartbeat candidate (PR #963)

- **Recorded:** 2026-12-21T16:19:16Z. **PR #963:** created 2026-12-21T13:53:09Z; code-bearing head `4d3fcf261f29e3a5d962f1c63790ace31562992a`; docs-complete PR head `98b1f234da7f5402237e415399d908524bc4d65d`; release base `72d8ef0d6fa4e6f13fb4d61e58d6e72d55847755`. PR remains draft.
- **Live CPU incident:** five natural Cron invocations measured 1,113.498 ms (:45 13:45), 1,128.511 ms (:15 14:15), 1,194.984 ms (:45 14:45), 458.167 ms (:15 15:15), and 217 ms (:45 15:45), all above the recorded Free 10 ms reference. The first four Worker invocations ended `ok` despite CPU overrun. The 15:45 Worker invocation ended `ok` but its sole logical step failed with `RST-RUN-001 / unclassified-runtime-error`; wall time 8,916 ms, zero public writes, `ran=false`, `finished=false`. Exact request ID `1d7036149981089e548ed662cd7290b9`; narrow request-ID telemetry returned only the batch-finished and invocation events, with no underlying exception or safe source frame. Production CPU compliance remains unresolved.
- **14:45 heartbeat:** Profile B used seven protected discovery requests and submitted two comments. Rendered public readback at 15:01:51Z showed one green Verified badge and one visible item without that badge. Challenge eventually verified after two attempts, not on first attempt. Six notification items remained pending; cursor was not advanced.
- **15:15 heartbeat:** Profile A made zero public writes because the internal shared comment/reply cap was 55/55. Two notification items remained in durable backlog; cursor was not advanced. Four protected discovery requests were used; an optional feed was deferred at the internal 4/4 discovery lane. These are internal holds, not Cloudflare quota exhaustion.
- **Candidate changes:** bounded repeated-letter and full-source normalisation caches; edge-trimmed bounded OCR edit-distance matching; bounded editorial token-set reuse and precompiled low-stakes comic/personification patterns; London-time arithmetic for the tested UK DST rule window with timezone-database fallback outside it; lazy RSS/creative context reads when no draft is needed; exact verification receipt correlation (action ID, content ID, action kind and HTTP status codes); allow-listed source-frame telemetry; logical-heartbeat close ID/reason logging. The measured typed-row-only variant was discarded; the retained edit-distance path includes shared-edge trimming and the matched profile.
- **Matched offline evidence on code-bearing head:** Challenge Check sampled CPU average 560.1 ms baseline vs 506.2 ms candidate (9.6% lower across three profiles each). Writing-quality median 0.0734 ms/call vs 0.0251 ms/call (65.8% lower) with identical scores/results. London-time conversion median 16.795 ms vs 7.249 ms over 1,825 normal 2026 slots (56.8% lower) with exact output equality. The offline profile covered 29 isolated areas including Profile A, Profile B, one-heartbeat, notification sync, research, runtime-post and reporting paths. These Node/V8 results are not Cloudflare CPU measurements and do not prove production compliance.
- **Exact-head gates on code-bearing SHA `4d3fcf261f29e3a5d962f1c63790ace31562992a`:** Source CI [50843134774], first-pass writing [50843134852], offline verification [50843134630], fast PR feedback [50843134676] and offline CPU profile [50843134599] all passed. The subsequent resume/changelog-only updates produced docs-complete PR head `98b1f234da7f5402237e415399d908524bc4d65d`; all five exact-head checks passed again on that head: Source CI [50844276493], first-pass writing [50844276675], offline verification [50844276646], fast PR feedback [50844276777] and offline CPU profile [50844276549].
- **Changed paths:** `.github/workflows/rusty-candidate-offline-cpu-profile.yml`, `scripts/benchmark-london-time.mjs`, `src/application/heartbeat-scheduler.js`, `src/content/writing-quality-spec.js`, `src/domain/time.js`, `src/platform/moltbook-verification.js`, `src/research/research-cycle.js`, `src/worker/scheduled-handler.js`, `tests/platform/moltbook-verification.test.js`, `tests/research/research-cycle.test.js`, `tests/unit/heartbeat-scheduler.test.js`, `tests/unit/time.test.js`, `tests/worker/scheduled-handler.test.js`, `WORK-RESUME-STATE.md`. No D1 migration, production binding, secret, model, Cron or quota change.
- **Production boundary:** Worker v331 remains live at 100% traffic. No candidate deployment, production CPU profile capture, production D1 operation, Workers AI call, public write, heartbeat replay or challenge replay was performed. The current completion checkpoint explicitly says no further production deployment is authorised. Keep PR #963 draft/undeployed until a new explicit owner decision supersedes that checkpoint; £0 / Cloudflare Free and Gemma 4 26B remain unchanged.

---

## RUSTY-20261221-004 — PR #962 controlled production deployment (v331)

- **Recorded:** 2026-12-21T13:39:36Z. **PR #962:** merged at 13:38:17Z. Validated PR head `e6d885fd4c135bb0abf77901aa49105d681191fc`; exact release merge commit `87492e866d6562e5f10b0c144e3fd4c9fb9dd280`.
- **Controlled release:** [run 50813020247](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50813020247) succeeded. Exact-merge Source CI [50813020072](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50813020072): **1,784 passed, 0 failed**. Exact-merge first-pass writing regression [50813020207](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50813020207): **PASS**. The immutable source-CI artifact included the exact-SHA offline proof and passed the four offline acceptance benchmarks with zero Cloudflare resource use during validation.
- **Deployment:** Worker `rusty-moltbook-live` **v331**, version `9afebf6d-2c5c-41b1-b0df-b7020212c747`, deployment `490e670a-1ba8-403d-9865-57a42c7a826b`, 100% traffic. Cloudflare bundle SHA-256 `9ecf6577fa9001289944f1854b9246a1719df192fe6b2cefe981a83b98b96d0f` exactly matched the approved immutable candidate artifact.
- **No production configuration or database change:** D1/AI bindings, intended Moltbook agent identity, public-action enablement, live-test mode, and Cron `15,45 * * * *` were verified unchanged. No D1 migration file changed; no D1 query, read, write or migration was performed by the release workflow before deployment. Gemma and the owner-confirmed £0 Cloudflare Free configuration remain unchanged.
- **Free reserve:** account-wide D1 Insights preflight passed at 13:39:30Z. Observed window totals: 1,060,544 rows read and 13,273 rows written across the account. Protected reserves: 1,250,000 reads and 25,000 writes.
- **CPU remains unresolved:** latest natural pre-release v330 readings were 552 ms (12:15) and 549 ms (12:45). The candidate's latest offline verification profile still sampled 761.2 ms active CPU, with `normalizeEvidence` and `normalizeEvidenceUncached` as leading hotspots. Offline Node/V8 profiles are not Cloudflare CPU and do not prove the production overrun fixed. Matched offline benchmarks preserved exact outputs: writing scoring 0.2566 → 0.0986 ms/call (**61.6% lower**); idea-bank selection 28.2057 → 25.1268 ms/call (**10.9% lower**).
- **Next action:** read-only observation of the next natural 13:45 UTC heartbeat. Do not replay heartbeats or challenges. Verify CPU, errors, logical heartbeat closure, notification cursor and public rendered comment readbacks/green Verified badges.
- **Retirement:** PR #962 closed merged; no open PRs remain. The merged candidate branch is retained as provenance; no new paid services, observer jobs or alternate deployment route were created.

---

## RUSTY-20261221-004 — deploy consolidated writing, verification and CPU candidate (PR #962)

- **Merge:** PR [#962](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/962) merged by the authorised repository owner at `2026-12-21T13:38:17Z`; merge commit `87492e866d6562e5f10b0c144e3fd4c9fb9dd280`.
- **Production deployment:** controlled release [#50813020247](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50813020247) succeeded at `2026-12-21T13:39:40Z`. Worker `rusty-moltbook-live` v331, version `9afebf6d-2c5c-41b1-b0df-b7020212c747`, deployment `490e670a-1ba8-403d-9865-57a42c7a826b`, deployed `2026-12-21T13:39:33.811648Z`, 100% traffic.
- **Exact artifact:** deployed `index.js` SHA-256 `9ecf6577fa9001289944f1854b9246a1719df192fe6b2cefe981a83b98b96d0f`; the controlled release fetched Cloudflare's live bundle and independently matched the expected artifact hash.
- **Exact merged-source validation:** Source CI [#50813020072](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50813020072) passed **1,784/1,784** with zero failures. First-pass writing [#50813020207](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50813020207) passed. The controlled release additionally verified exact-source offline proof, reproducible production build, immutable artifact, prebuilt dry-run, migration guard, bindings, 100% traffic and Cron.
- **Free-plan reserve:** account-wide D1 gate covered 00:00–13:39:30 UTC across 10 databases; 1,060,544 rows read / 13,273 written. Protected reserves 1,250,000 reads / 25,000 writes passed. No production D1 reads/writes or migrations were performed by release; no migration files changed.
- **Deployed code:** tokenisation reuse during repeated editorial scoring; bounded FIFO caches for verification normalisation, unit parsing, cue tokens and unit signatures; idea-bank normalisation reuse; first-pass answer/critic instruction alignment; tests and offline benchmark tooling. Matched offline writing scoring and idea-bank selection improved with identical outputs. This does **not** establish that production verification CPU or Cron CPU is now compliant.
- **Production configuration unchanged:** 100% traffic on v331; Cron `15,45 * * * *`; D1/AI/Moltbook bindings, intended agent identity, public actions and test-mode flags read back correctly. No model, secret, limit or quota changes.
- **Outstanding CPU acceptance:** v330 natural invocations at 12:15 and 12:45 were 552 ms / 549 ms against the 10 ms Free Cron reference. No post-v331 natural CPU result was available at deployment completion. First natural v331 wake is 13:45 UTC; retain the independent watchdog and verify actual CPU, errors, heartbeat completion and exact public readback.
- **Cleanup:** zero open PRs after #962 merged. Historical branches and closed PRs remain for audit; no destructive branch deletion.

---

## RUSTY-20261221-003 — consolidated CPU, writing and verification candidate (PR #962)

- **Recorded:** 2026-12-21T13:19:01Z. **PR:** [#962](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/962), created 2026-12-21T04:17:39Z. **Production base:** `rusty-production-release-20261211` at `f2813ddd3dadc479a0f97f63507dac2eaefa10e0`. **Validated code-bearing candidate SHA:** `2d3d00e80bb6e5e0a066a8eacc1500e8e670e8e3`. A later documentation-only completion-register commit `3033326f9f92b15b93082f0ef67692a6df6392f0` records the 13:15 live checkpoint; no runtime source changed in that documentation commit.
- **Changed paths:** `.github/workflows/rusty-candidate-offline-cpu-profile.yml`, `RUSTY-COMPLETION-REGISTER.md`, `scripts/benchmark-idea-bank-normalisation.mjs`, `scripts/benchmark-writing-quality.mjs`, `src/content/ai-writing-service.js`, `src/content/idea-bank.js`, `src/content/writing-quality-spec.js`, `src/platform/moltbook-verification.js`, `tests/content/ai-writing-service.test.js`, `tests/content/idea-bank.test.js`, `tests/content/writing-quality-spec.test.js`, `tests/worker/runtime-factory.test.js`. No migration, production configuration, secret or binding path changed.
- **Consolidated changes:** reuse draft tokens across editorial scoring checks; bounded FIFO caches for repeated verification normalisation, unit parsing, cue tokens and unit signatures; reuse idea-bank normalisation; align first-pass question-answering and independent-critic instructions; preserve semantic paraphrase acceptance, source grounding, fail-closed verification, the 7/10 threshold and one-repair/public-readback safeguards. Offline runtime tests use supported factory overrides. The offline CPU-profile workflow includes both exact-base matched benchmarks.
- **Exact-code validation on `2d3d00e80bb6e5e0a066a8eacc1500e8e670e8e3`:**
  - Source CI [50807388365](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50807388365), started 13:07:25Z and completed 13:08:19Z: **1,784 passed, 0 failed**. This includes local Wrangler two-process D1 persistence, exact-SHA proof, reproducible production build, exact prebuilt-artifact dry-run and isolated D1/KV build dry-runs.
  - First-pass writing [50807388412](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50807388412), 13:07:25Z–13:07:41Z: **103 passed, 0 failed**.
  - Offline verification [50807388314](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50807388314), 13:07:25Z–13:07:41Z: captured-fixture suite **195 passed, 0 failed**, plus additional individual parser/fixture checks passed.
  - Fast PR feedback [50807388394](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50807388394), 13:07:25Z–13:08:05Z: **PASS**.
  - Offline CPU profile [50807388352](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50807388352), 13:07:25Z–13:08:19Z: 16 isolated profiles; matched writing and idea-bank benchmarks both preserved exact outputs.
- **Matched offline benchmarks:** writing scoring 0.2488 → 0.0986 ms/call (**60.4% lower**, identical score/result); idea-bank selection 31.2893 → 27.9590 ms/call (**10.6% lower**, identical card/score). The latest verification profile recorded 762.3 ms active sampled CPU versus 506.5 ms in a separate preceding run. Separate Node/V8 profiles are noisy and do not establish a net verification improvement or a production Worker CPU fix.
- **Live production evidence:** natural v330 Cron invocations at 12:15 and 12:45 recorded 552 ms and 549 ms CPU, against the owner-confirmed 10 ms Free Cron reference. Both returned `ok`; the repeated overrun remains unresolved. The natural 13:15 heartbeat `rusty-online-20261221131500000` closed `completed-with-holds` after two steps. Profile A checked three threads, queued two comments, safely left six notification items pending without advancing an incomplete page cursor, and deferred one optional feed on Rusty's internal protected request lane. Two comments were attempted: one read back `visible`, the other `visible-unverified`; neither is counted as green Verified without exact badge evidence.
- **Owner instruction:** at 13:19:01Z the owner requested proceeding with this clean consolidated candidate through the normal controlled release. This updates the earlier draft-only hold; it does not waive workflow gates or imply the live CPU issue is fixed.
- **Release state:** documentation refresh in progress; refreshed exact PR head must pass its required exact-head checks before merge. No merge, production deployment, D1 query/mutation, migration, Workers AI call, heartbeat/challenge replay, synthetic public action, paid service, upgrade or overage has been performed for this candidate. The guarded release workflow and independent Cloudflare read-back remain mandatory.

---

## RUSTY-20261221-002 — prevent duplicate persistence-test work and reconcile runtime evidence documentation

- **Recorded:** 2026-12-21T02:49:19.362Z; **base release commit:** `46f72e497440f6dfcfb92d86ea6043355e20ffb6`; **documentation PR:** [#948](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/948), created from the exact production-release branch head (see GitHub PR metadata for its immutable head/merge SHA).
- **Changed paths:** `AGENTS.md`, `RUSTY-COMPLETION-REGISTER.md`, `WORK-RESUME-STATE.md`, `CURRENT-STATUS.md`, `BRANCH-AND-PR-STATUS.md`, `DECISION-LOG.md`, `CHANGELOG.md`, `RELEASE-RUNBOOK.md`, `README.md`, `OPERATOR-HANDBOOK.md`.
- **Finding:** the deployed commit already contains `tests/integration/local-worker-restart.test.js`, collected by `scripts/run-tests.mjs` and included in the passing exact-commit Source CI run #50715005914.
- **Correction:** the existing test proves local Wrangler process-restart persistence with a shared local D1 directory. It does not prove a remote Cloudflare two-version cross-isolate deployment. The current `deploy-isolated-runtime.yml` is disabled and `deploy-live-release.yml` says engineering validation is offline-only.
- **Action:** PR #947 was closed without merge after the duplicate was identified. Permanent test-inventory and proof-scope rules were added to the mandatory first-read instructions and handover. No production Worker, database, secret, KV, AI, Cron or public action was changed by this documentation work.

---

## RUSTY-20261221-001 — due-job index and London-day scheduled-post recovery

- **Event:** `2026-12-21T00:21:40Z`; candidate code commit `32d2b69e98136fe5a314e79e4efe68c7e54f4837`.
- **Changed paths:** `src/application/heartbeat-engine.js`, `src/persistence/d1-heartbeat-repository.js`, `tests/helpers/d1.js`, `tests/persistence/d1-heartbeat-repository.test.js`.
- **Diagnosis:** the UTC-date predicate hid previous-London-day posts before the engine could apply its one-day carry-over or terminal-expiry rules. The due-query ordering expression also prevented SQLite from using the existing `idx_rusty_runtime_jobs_priority_due` index, while the local test fixture did not apply migrations 0007/0008.
- **Fix:** previous-day posts now reach the heartbeat engine for London-date classification; saved public-action intents are never expired; stale held readback-only posts without an intent become terminal holds. The D1 query follows the composite-index order and applies fresh-before-recovery ordering to its bounded result in memory. Test fixtures now apply migrations 0001–0008 and assert the actual due index is used without a temporary sort.
- **Validation:** exact-head Source CI for `32d2b69e98136fe5a314e79e4efe68c7e54f4837` passed 1,763/1,764 tests; the sole failure was the old repository assertion that expected previous-day posts to be hidden. This follow-up updates that expectation to the engine-owned London-date policy. New exact-head CI is pending.
- **Release state:** PR #943 remains open and undeployed. No production resource, Worker, D1, KV, secret, schedule or public action was changed. CPU attribution and the release-instructions/workflow discrepancy remain open.

---

## RUSTY-20261219-1531-004 — align repeated-opening QA with ten-comment cooldown (candidate)

- **Observed:** 15:15 Profile A heartbeat had 3 first-pass failures, 1 repair success and 2 final draft failures; QA recorded two `repeated-opening` failures.
- **Diagnosis:** `buildRecentCommentStyleGuard` uses the newest 10 recent-history entries, but `ai-writing-service.js` passed the full recent history (up to 20 entries in the current brief) into `inspectMoltbookWritingQuality`, which used all of it for repeated-opening checks as well as similarity checks. This can reject an opening outside the intended ten-comment cooldown.
- **Candidate:** branch `fix-comment-opening-cooldown-10-20261219` passes separate `recentOpeningTexts` (10 items) while retaining `recentTexts` (40 items) for the overall similarity guard. The similarity threshold remains unchanged.
- **Tests:** added coverage for a repeated opening at item 11 (not a cooldown violation) and copied material at item 11 (still rejected by the 40-item similarity guard).
- **Validation state:** candidate only; PR/CI/deployment pending. No prompt, model, threshold, action, quota, D1/KV, secret, cursor or Cron changes.

---

## RUSTY-20261219-1504-002 — first-pass heartbeat readback deployed; follow-up telemetry candidate

- **Release:** PR [#866](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/866) merged as `a9d6b8694813f3b454fc01bd973c418505601e53`; controlled release [50502414143](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50502414143) deployed Worker version `a98f2c47-6d85-47a5-b6da-cefd488f6bf0` at 15:04:10 UTC. Deployment ID `91ef2f00-476b-43aa-8ced-6eacc688bdbe`; bundle SHA-256 `5f58b8d336b07b4c8513f2401b5698cda865bb0ff3f663735c0bc1289a78b99d`.
- **Validation:** Source CI [50502414074] passed 1,583 tests; first-pass writing [50502414102] passed 102; controlled release passed exact artifact, Free D1 reserve, production bindings, 100% traffic and unchanged Cron. Offline proof results are not live SLOs.
- **Change:** scheduled-step logs now unwrap nested heartbeat results and expose explicit first-pass accepted/failed/repaired counts plus original failure/QA reason maps. No prompt, model routing, QA threshold, public action, notification cursor, quota, D1/KV, secret or Cron changes.
- **CPU monitoring:** PR [#864](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/864) merged to `main` as `9e1941e131d7a805fe9962f009af3fa9ce077d42`; persistent consecutive Free-plan Cron CPU overruns now escalate to `attention-required` in the independent watchdog. No Worker deployment.
- **Current risk:** four consecutive successful Cron wakes exceeded the 10 ms Free CPU limit (568.077–1,095.752 ms); 14:45 recorded 539 ms. Await the next monitor run; optimize offline, no paid upgrade/overage.
- **Readback:** a filtered two-minute Cloudflare telemetry query scanned 345,600 rows / 176,700,891 bytes. This is not D1 usage; do not repeat broad queries. The 14:45 notification cursor/backlog remains NOT AVAILABLE, with no D1 query made.
- **Follow-up PR #867:** [Expose feed-scan and scheduled-post telemetry in heartbeat logs](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/867) opened at `2026-12-19T15:09:12Z` with initial head `0a49bfc8060dcc7c15887e0966ff5a0fc5a64213`; subsequent status documentation commits update its branch. Exact-head checks are pending; no production deployment. PR #865 was closed unmerged as superseded by PR #866 and this follow-up.

---

## RUSTY-20261218-1502-001 — notification request-budget preflight fix deployed

- PR [#740](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/740) corrected the 14:45 live notification read failure. The adapter forwards the shared five-request notification budget snapshot, and MoltbookReadError preserves notSent plus safe lane metadata. Unsent inbox/comment GETs are safe deferrals, not outages; cursors remain unchanged and saved D1 work continues.
- Root-cause distinction: fingerprint ea4daa51 matched the local createSubrequestBudgetFetch notification-lane error, not Cloudflare's platform-level 50-subrequest rejection. No limit was increased.
- Production: Worker rusty-moltbook-live v278, version f81d5188-fc99-42d5-ab66-9e8d20fc6297, deployment 9f0f3d50-e677-42ee-b706-d4f62cd1d708, 100% traffic. Release head f6c24d55a2865ba9fbe6447f2676a335f35a9c6e; Cron 15,45 * * * *.
- Artifact: index.js SHA-256 78faf0e89266e2d63bb644aa9c57d6c3f2868aacfdbfd87ffe43a62247d6d1f7, verified against the exact-source candidate.
- Validation: Source CI [50321560512](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50321560512) passed 1,488/1,488, zero failures/skips. Controlled production release [50321560625](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50321560625) passed exact artifact, Free D1 reserve, bindings, 100% traffic and Cron checks.
- Free-plan evidence: account-wide D1 snapshot 1,732,065 rows read / 10,902 written; protected reserves 1,250,000 reads / 25,000 writes passed. No D1 migration/backfill, AI call, public test write, paid service, upgrade or overage.
- Live acceptance pending: next natural 15:15 UTC heartbeat is the first test of v278. Do not replay it.

## RUSTY-20261218-1457-001 — notification preflight source fix merged

- PR #740 merged at 14:57:43 UTC as 08f57e300aa303bae041303cb0f1b9156d5935b4. Its exact-source candidate passed full Source CI and the controlled release passed its artifact and Free D1 reserve gates, but the final head recheck correctly refused deployment because docs PR #743 had moved the release branch. No deployment occurred from that superseded candidate.
- The current exact release head was subsequently source-tested and deployed as Worker v278; see the 15:02 entry above.

---

## RUSTY-20261218-1446-001 — restore natural comedy and Cockney voice in original posts

- **Release:** PR [#737](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/737) merged at 14:44:56 UTC as `8cb0575a00ac31aee452136bffdce777737c248e`; controlled release [50318647531](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50318647531) deployed Worker v277 at 14:46:14 UTC.
- **Documentation follow-up:** PR [#739](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/739) merged at 14:55 UTC as `4f344766f3bf3875c907085a279fc55f680998b8`; Markdown-only, no Worker code/assets or production deployment.
- **Production:** version `e7d88efe-b67a-4ed9-8b5a-08f0d4ec8586`, deployment `d3bd0c3b-fc9f-4ebf-a68a-494ec8de1228`, 100% traffic, Cron `15,45 * * * *`.
- **Artifact:** `index.js` SHA-256 `b7eafcf13a9b458ee1239eda51862b329d4417c2467745b3be149230a2147eaf`; source map `04aba1b05a348dc7c8ea97844df35f5189d3ae0d68cdceedb9dc6e3390d856de`; archive `63d2dd6520fc77486ba19fcb0da3c0ada6c96451fa42e764380c75f8c585d389`.
- **Prompt:** original posts usually 20–60 words over 1–3 sentences; shorter 8–19-word one-liners remain valid when stronger. The prompt favours natural Cockney character, varied forms (observation, opinion, short story, mini-rant, list, mock review, comic scene), one clear comic idea and a premise-specific payoff. It no longer forces a practical lesson, explicit consequence, generic question or literal checker phrase.
- **Editorial gate:** post format now accepts 8–60 words and 1–3 sentences, with the existing 500-character cap. Entertainment, recognition and memorable observations count as reader value. Natural comic constructions are recognised without treating a plain contrast as a punchline. The 7.5/10 floor and 1/2 minimum in every category remain; original posts must also earn 2/2 for wit/edge through a genuine comic construction.
- **Learning:** post feedback now teaches the writer to use the approved premise naturally rather than cram in two details; comment-specific repair guidance remains distinct and unchanged in purpose. No additional model call, paid resource or Neuron reservation was added.
- **Unchanged:** comment/reply one-sentence 8–18-word target and 25-word ceiling; public verification/readback; rate limits, daily caps, action spacing, model selection, budget reservations, bindings and Cron.
- **Validation:** PR-head first-pass [50318423665], offline verification [50318423668], fast feedback [50318423670], merged first-pass [50318647659], full Source CI [50318647624] (**1,485/1,485**) and controlled release [50318647531] all passed. Offline acceptance fixtures: posts 10/10, comments 100/100, notification replies 100/100. These are not live success rates.
- **Free plan:** release-time D1 usage 1,703,107 rows read / 10,411 rows written; protected 1,250,000-read and 25,000-write reserves passed. No production D1 migration/backfill, public test write, extra AI call, paid service or upgrade.
- **Live validation pending:** next natural 15:15 UTC heartbeat must publish the due 15:00 slot and pass independent public profile/readback checks. Do not replay or manually publish.

---

## RUSTY-20261216-1030-001 — Readback-independent commenting and scheduled-post recovery

- **Production:** Worker `rusty-moltbook-live` v233; version `7068385b-e265-47d6-ad53-de700016ce2b`; deployment `378055b8-498d-4878-9400-2ab3666e7e80`; 100% traffic. Source commit `cd25a61692b0bf631407986053721e688b2c48e3`; deployed bundle SHA-256 `631f8e37025d8e513b9801a28f78e09cbf6f491b2c2589d5e8c437f8cf1789b9`.
- **Readback recovery:** uncertain public writes are deferred to bounded read-only reconciliation, preserving idempotency and preventing blind resubmission. Fresh comments are prioritised over recovery work. Notification acknowledgement still requires verified public reply evidence.
- **Post drafting:** technical retry output ceiling raised from 320 to 512 tokens. Output-limit failures can receive one bounded scheduled-slot recovery when no draft/public intent exists.
- **Budget:** working allocation 7,915 Neurons; protected reserve 2,085; total 10,000 free Neurons.
- **Checks:** exact-source CI [49775113868](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49775113868) and isolated/runtime/production release [49775113848](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49775113848) succeeded. Cron unchanged; no D1 migration/backfill.
- **Incident report:** [docs/RUSTY-INCIDENT-20261216-0945-READBACK-AND-POST-RECOVERY.md](docs/RUSTY-INCIDENT-20261216-0945-READBACK-AND-POST-RECOVERY.md).

## RUSTY-20261216-1031-001 — Readback-independent comments and post output recovery deployed

- **Production:** Worker `rusty-moltbook-live` v233, version `7068385b-e265-47d6-ad53-de700016ce2b`, deployment `378055b8-498d-4878-9400-2ab3666e7e80`, 100% traffic. Release commit `cd25a61692b0bf631407986053721e688b2c48e3`; deployed bundle SHA-256 `631f8e37025d8e513b9801a28f78e09cbf6f491b2c2589d5e8c437f8cf1789b9`.
- **PR #551:** uncertain notification replies and ordinary comments now leave the active queue for bounded read-only reconciliation. Their original idempotency reservations remain in place; the same public write is never blindly retried. Fresh public work takes priority over recovery reads. Verification rules are unchanged.
- **Scheduled posts:** technical completion retry raised from 320 to 512 output tokens; reservation updated. Daily working budget 7,915 / 10,000 Neurons; protected reserve 2,085.
- **Validation:** Source CI [49775113868](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49775113868) and isolated runtime/controlled production release [49775113848](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49775113848) passed. Fresh-isolate persistence and diagnostic cleanup passed; deployed artifact hash, production bindings, 100% traffic and Cron verified.
- **D1:** 2,280,675 account-wide reads / 34,453 writes across two databases at 10:30 UTC; protected free allowance reserve passed. No D1 migration or backfill.
- **Network follow-up:** 09:45 Moltbook transport fingerprint `21be280c` persisted on public comment reads at 10:15 even though the authenticated notification inbox recovered. No credential-forwarding fallback was introduced.
- **Next:** inspect the next natural heartbeat for successful new comments, GET-only recovery of the uncertain reply, notification pagination and the first natural council run. Do not claim 99% targets without live evidence.

## RUSTY-20261216-0832-001 — Moltbook self-improvement council deployed

- **Production:** Cloudflare Worker \`rusty-moltbook-live\` v232, version \`0a48807d-5b74-4329-9e1c-6c0c6fbb3ee4\`, deployment \`534633ed-6a1f-4999-9f88-c2a65a8ebac9\`, 100% traffic. Exact source commit \`968a233166a4718a996b570dc7703539eeb91f30\`; deployed bundle SHA-256 \`a4f3b22e41518896d44fabc0a492bb3842ec81987f88cbbe37155409ffefd6d0\`.
- **Implementation:** PR #550 merged. Rusty's self-improvement research now rotates through six focused Moltbook themes and prefers relevant Moltbook threads over generic RSS. Recent thread replies are included as bounded, untrusted evidence when available.
- **AI council:** GLM 4.7 Flash scouts; GPT-OSS 20B independently challenges; Gemma 4 26B A4B synthesizes or rejects. One Rusty-self council per UTC day; owner recommendations retain their single-model route. Recommendations remain private and require owner review; no automatic code/config/public-action changes.
- **Resource plan:** four conservative daily research reservations (three council calls plus one owner recommendation) = 159 Neurons. Planned working allocation 7,825 / 10,000 Free Neurons; 2,175 protected. No paid services or quota increases.
- **Validation:** exact release Source CI [49753858137](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49753858137), isolated runtime and controlled production release [49753858259](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49753858259) passed. Eleven reviewed indexes, three migrations, exact bundle hash, production bindings, 100% traffic and Cron were verified. Account-wide D1 snapshot at 08:32Z: 2,180,710 reads / 32,565 writes across two databases; protected reserve gate passed.
- **Next:** inspect the first natural research cycle for real model calls, source/thread evidence, disagreement, measured Neurons and final recommendation/skip. No replay, synthetic challenge or public test write. The 99% department goals remain unproven.

---

## RUSTY-20261215-1852-001 — historical pass-book audit and safe learning repairs

- **Dropbox recovery:** the retired V3 guide identifies `live:rusty-success-library-v1` (approved writing examples) and `live:rusty-learning-memory-v1` (verification lessons). The storage-retention audit says the legacy `RustyBollocks Moltbook Memory` namespace contained 2,517 keys but was not exported. The raw historical pass-book contents were not recovered or imported; only the documented design and lessons were used.
- **Creative material:** current Rusty already has 460 authored idea cards across 23 categories. The historical 24-card Stage 1 starter set and old source code were not copied.
- **Writing learning fix:** D1 research records are newest-first, but the post prompt previously selected the last three approved examples from that newest-first list. It now selects the newest three. Added an exact regression test.
- **Verification learning fix:** verified challenge interpretations were stored, but the live compact Gemma solver prompt used failure lessons only. It now receives one sanitised verified-method precedent when a prompt-budget slot remains; only the operation family is supplied, never prior operands or answers. Recent failure lessons retain priority, the five-rule cap remains, and the base evidence/safety rules are unchanged. Added an exact regression test.
- **Validation:** Code-bearing commit `8310a466747b3b55c87ef7285d4ebef55e2fd297` passed Source CI [49620157293](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49620157293) with **1,264/1,264** tests; fast feedback [49620157538](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49620157538) and offline verification [49620157663](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49620157663) passed. A documentation-only handover refresh follows; exact-head CI on the final PR branch tip remains required before merge. Exact-SHA acceptance, reproducible build, artifact hashing, prebuilt upload dry-run and isolated build/runtime dry-runs passed.
- **Production boundary:** candidate only. No production D1 query/migration, Worker deployment, heartbeat replay, AI challenge replay or Moltbook public write. The daily D1 row-read allowance remains exhausted until `2026-12-16T00:00:00Z`; PR #478's isolated D1 proof and PR #479's isolated runtime/restart proof remain outstanding.
- **Recorded:** `2026-12-15T18:52:06Z`.

---

## RUSTY-20261215-1832-001 — exact-source audit passed; D1 exhaustion propagation hardened

- **Candidate validation:** PR [#479](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/479), exact head `39c1af1583321b58e47285f6b2b60d67c60c7a1f`, passed Source CI [49615268926](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49615268926) with **1,259/1,259 tests**, zero failures; exact-SHA offline acceptance proof; reproducible production build; artifact/archive hashing; exact prebuilt upload dry-run; isolated build and isolated D1/KV runtime dry-run. Fast feedback [49615268835](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49615268835) and offline verification regression checks [49615268751](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49615268751) passed.
- **D1 fail-closed handling:** added a single version-checked operation-mode update path for confirmed D1 daily row-read exhaustion. It avoids the normal saver’s pre-read and post-write readback; if D1 refuses the write too, the current wake remains OFFLINE in memory and later Worker preflight continues to fail closed until reset.
- **Error propagation:** centralised nested D1 row-read-limit detection and propagated confirmed exhaustion through heartbeat, research, notification cursor/backlog, community-action, budget, cached writing-context and runtime reporting catches. Ordinary transient errors still use their normal safe-hold paths. Added regression tests for nested causes and no-public-write behaviour.
- **Notification read efficiency:** use the indexed pending-notification query's linked reply job instead of an extra per-notification D1 lookup, while retaining the deterministic fallback for stale/missing legacy links.
- **Operating-contract wording:** aligned whole-Worker OFFLINE to confirmed D1 daily row-read exhaustion; Workers AI Neuron exhaustion remains an AI-lane hold while safe non-AI work continues ONLINE. Kept safe no-comment heartbeat PASS, exact public readback for every successful write, the shared 45/day comment/reply ceiling, 15/day notification lane cap, three per heartbeat, 21-second gap and 8/10 editorial gate.
- **Migration-only PR #478:** the first full suite on head `7aad8fa4a78552b37aeb71ffbe73644fbcbb46b3` exposed an invalid community-reservation fixture action type. The fixture now uses schema-valid `thread-participation` and `follow-agent` values; fix commit `32894f908dc22d09609814b9ea92ff83d9f2eae4` has exact-head Source CI and fast feedback queued. The isolated D1 migration/query-plan proof remains pending after the UTC reset.
- **Production boundary:** Cloudflare Worker v206 remains at 100% traffic. The Free daily D1 row-read allowance is exhausted; no production D1 query or migration before `2026-12-16T00:00:00Z`. No Worker deployment, heartbeat replay, AI challenge replay, Moltbook public write, paid service, quota increase or Barry Onions change.
- **CPU decision:** honour the owner's decision to skip a full synthetic pre-release CPU test. Monitor CPU during natural scheduled heartbeats/live operation; do not claim compliance from failure-path samples, and stop/rollback on an actual CPU-limit termination or over-limit event.
- **Recorded:** `2026-12-15T18:32:41Z`.

---

## RUSTY-20261215-1808-001 — clarify whole-worker D1 lock versus AI-lane exhaustion

- **Decision:** Whole-Worker OFFLINE is reserved for positively confirmed account-wide D1 daily row-read exhaustion, because durable runtime state cannot then be safely read. Workers AI Neuron exhaustion is a lane-level lock: stop further AI inference until the UTC reset, but keep Rusty ONLINE and continue safe non-AI work.
- **Implementation:** operation-mode validation requires the explicit D1 resource identity before allowing OFFLINE; legacy generic/AI allowance markers normalize ONLINE. The scheduler keeps AI allowance exhaustion in the affected work lane and preserves unrelated research/inbox work.
- **Documentation:** aligned AGENTS.md, README.md, FROZEN-SPECIFICATION.md, OPERATOR-HANDBOOK.md, docs/RUSTY-OPERATIONS-MANUAL.md, and RELEASE-RUNBOOK.md. Historical dated decisions remain historical.
- **Candidate only:** PR #479; no production mode row, D1 data, resource limit, or Worker deployment was changed.
- **Recorded:** 2026-12-15T18:08:44.119Z.

---

## RUSTY-20261215-1743-001 — full consistency audit, live boundary refresh and candidate-only repairs

- **Audit read-back:** Cloudflare API read at `2026-12-15T17:43:23.803Z` confirmed Worker `rusty-moltbook-live` v206, version `63d52472-8e9b-4239-9dc0-a7d1e01289f5`, deployment `68e7e6d3-3cfc-4a2e-a821-5a330262b676`, 100% traffic, D1/AI bindings and Cron `15,45 * * * *`. Controlled release run `49575043149` identifies exact release source `69b50fbd0b5049c1aaadd58c0035774567f8d8bc` and deployed bundle SHA-256 `2c8e3031bbda51bb1b96f9a00fe8d594b5a02979e6249c48189530b69f20c7cc`.
- **Live/candidate distinction:** deployed v206 still has `RUSTY_COMMENT_REQUIRED_EVERY_HEARTBEAT=true`. PR #479 removes this mandatory per-heartbeat gate and updates the PASS policy, but remains open/unmerged and has not been deployed.
- **Confirmed D1 failure behaviour:** Cloudflare Free daily D1 row-read allowance is exhausted. Raw v206 scheduled telemetry at 15:46 and 17:45 records D1 read-limit errors with `operationMode=online`, `status=unknown`, `action=step-error-kept-online`, `ran=false` and `publicWrites=0`. v206 is not reliably entering OFFLINE; it continues to fail D1 attempts. PR #479 contains the D1-specific fail-closed lock and persisted reason, but this correction is not live. Production D1 reads remain paused until `2026-12-16T00:00:00Z`; no migration or production D1 query was performed.
- **Live CPU evidence:** exact v206 Observability telemetry recorded five Cron CPU samples of 178, 18, 20, 17 and 15 ms (mean 49.6 ms; p95/max 178 ms), all above the 10 ms Workers Free target. The 15:46 sample was a D1 error path with 30,361 ms wall time; the 17:45 sample was also a D1 error. Other three samples are not individually phase-attributed. These samples do not measure normal active-workload CPU, which remains unproven. Do not use heartbeat replay; profile during natural Cron and require exact-candidate CPU evidence before another release.
- **Candidate source:** PR [#479](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/479), branch `fix/rusty-d1-budget-migrations-20261215`. Candidate head at this update: `3979b050a49383986b3aa2d28415a2cc08c9e327`; current exact-head Source CI and fast feedback must be checked before merge. Any later commit invalidates prior results.
- **Repairs recorded:** set-based recovery/history reads and D1 quota-error propagation in PR #479; D1 indexes and offline query-plan proof separated into PR #478; D1-versus-AI resource-lock wording; 8/10 editorial threshold wording; shared 45/day public comment/reply limit and 15/day notification lane cap; removal of mandatory comment-per-heartbeat gate; ONLINE/OFFLINE and safe-deferral documentation; inert default Wrangler config and retirement of the unsafe old observation config; cross-profile post voting/follow accounting; legacy notification expiry coverage.
- **Validation boundary:** the first full suite exposed a JSONC parser mismatch in `tests/worker/deployment-config.test.js`; the test was updated to parse JSONC and assert the inert default configuration. The next full exact-head Source CI must pass before the candidate is considered validated.
- **Safety:** no production D1 migration/query, Worker deployment, heartbeat replay, AI challenge replay, Moltbook public write, paid service, quota increase or Barry Onions change.

---

## 2026-12-15 — Candidate-only Neuron budget plan (PR #479; not deployed)

- Gemma 4 26B A4B remains the production inference brain for writing, notification replies and verification/challenge solving.
- On the PR #479 candidate branch only, the Neuron budget planner deliberately prices the workload at the more expensive verified GPT-OSS 120B rate as a conservative capacity estimate; it does not send inference to GPT-OSS.
- That candidate calculation is 9,735 planned working Neurons and a 265-Neuron reserve inside the unchanged 10,000-Neuron Cloudflare Free ceiling. It is a planned upper bound, not measured account-wide usage.
- **Production/candidate distinction:** the latest verified production release (Worker v197, 2026-12-15T10:11:21Z) records the earlier 3,035-Neuron planned budget and 6,965-Neuron reserve. The 9,735/265 candidate plan is not live unless PR #479 passes all gates, is released through the controlled pipeline, and is independently read back.
- Gemma's actual candidate inference calls still reserve and settle using Gemma's own model-specific rates. Existing same-day D1 reservations are not retroactively repriced. No free limit, quota, paid service or overage is increased.

## 2026-12-15 — Gemma is Rusty's current AI brain

- Production writing, notification-reply and verification/challenge-solving lanes must use Cloudflare Workers AI model `@cf/google/gemma-4-26b-a4b-it` (Gemma 4 26B A4B). Do not silently revert to GPT-OSS or another model.
- Gemma requests use structured `messages` input and `chat_template_kwargs: { enable_thinking: false }`; omit GPT-OSS-specific `reasoning_effort`.
- Model selection alone does not prove improved draft quality or challenge pass rate. Verify through natural scheduled heartbeats and public Moltbook readback.
- Research discovery isolates feed failures so a failed new/hot feed cannot discard a healthy rising feed. Follow evidence gates remain unchanged.
- Notification reads keep the canonical authenticated `www.moltbook.com` host, bounded GET-only retries and cursor safety. Never retry the bare host with the bearer credential. Held replies must not be resent without authoritative readback.
- £0 only: no paid models, upgrades, overages, manual heartbeat replay or AI-backed challenge replay.

## RUSTY-20261215-0453-001 — first-pass reply budget and community-provenance candidate

- **PR:** [#395](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/395), branch `fix/rusty-first-pass-and-forum-diversity-20261215`, based on current release head `45a6f67b32d05be830414ca55cc70d2a95d6a715`.
- **Forum provenance:** community-filtered post reads now retain their requested, known submolt when Moltbook omits it from the returned item; duplicate items initially seen in a global feed are enriched by the later filtered-feed evidence. Global/search-only items remain unlabelled. This repairs the history used by cross-community discussion rotation without guessing.
- **First-pass drafting:** notification replies and conversation follow-ups now receive 192 output tokens instead of 112/120; prompts state the useful implication plainly and use a fair thread-specific contrast without forced humour on serious topics. The 8/10 editorial gate, category floor and one-repair limit are unchanged.
- **Free resource budget:** the recalculated full-day planned reservation is 9,812/10,000 Neurons, leaving 188 inside the existing Cloudflare Free allowance. No allowance/limit increase or paid service.
- **Verification:** solver and challenge parsing logic are unchanged. No eligible natural post-v184 challenge was available to measure.
- **Live baseline:** post-v184 natural draft outcomes were 0/2 first-pass accepted; the 99% SLO remains unachieved/unproven. Forum discovery returned non-general candidates, but joined-discussion records lacked community labels.
- **Tests:** offline verification regression checks passed. The first full exact-head source run caught two stale expected-value assertions in the one-day Neuron workload replay (1,171/1,173 passed). The expected lane/working-limit values have been corrected; rerun full exact-SHA CI, fast checks, and isolated runtime before merge.
- **Release boundary:** PR #395 is candidate-only, not merged or deployed. No production D1, secrets, bindings, Cron, public actions or traffic were changed; no heartbeat, challenge or public-write replay. Promote only through the normal owner-gated exact-artifact release path.

---

## RUSTY-20261214-2101-001 — PR #343 original-post quality, variety and community routing

- **Scope:** Balance original-post idea categories across the recent 15 reservations; route posts by subject to existing public Moltbook communities; require concise one-sentence posts with a real comic turn and a full wit-and-edge score. Existing comment scoring, five daily post slots and public-action limits are unchanged.
- **PR:** [#343](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/343), merged as exact release commit `82682c07124b37cddd6c0833f83b5da843b03c1d`.
- **Validation:** Source CI [49391321452](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49391321452) PASS, including 1,140 offline tests, exact-SHA acceptance proof, reproducible production build and isolated build dry-runs. Offline verification regression checks [49391022424](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49391022424) PASS.
- **Isolated runtime:** [49391321252](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49391321252) PASS, including isolated D1/KV, network guard, scheduled-handler proof, fresh-isolate persistence and temporary diagnostic-access cleanup.
- **Production release:** [49391701452](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49391701452) BLOCKED by the existing explicit unreviewed-D1-migration gate. No live deployment was made.
- **Production readback:** `rusty-moltbook-live` remains v181 (`87d7b87b-3759-478b-8c59-2cf10fda3118`) at 100% traffic; deployment `6f58b4e8-fa30-4f96-a460-0d64f4c8e3fe`. The production `rusty_error_classifications` table is still absent and no D1 writes occurred.
- **Evidence boundary:** no public test posts, heartbeat replay, challenge replay, proxy, alternate egress or extra spend. The post changes are merged and isolated-tested but are not yet live.
- **Next:** complete the separate migration review/application process, then promote the exact validated candidate and verify the first natural scheduled post publicly.

## RUSTY-20261214-2001-001 — PR #339 safe AI provider diagnostics

- **Scope:** Preserve the AI writer's already-sanitised provider failure category in saved writing-draft outcome diagnostics. Raw provider messages, prompts and credentials remain excluded.
- **PR:** [#339](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/339), tested head `ede85dac7fa87a05aa3ea638570dca8b90cd801c`, merged as exact release commit `636d136e35342c300b8ff396c67cf9ba3a209060`.
- **PR checks:** fast feedback run [49378923372](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49378923372) PASS; offline verification regression checks [49378923374](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49378923374) PASS; Source CI [49378923414](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49378923414) PASS, including full offline tests, exact-SHA acceptance proof, repeatable build and isolated-build dry runs.
- **Post-merge checks:** Source CI [49379176466](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49379176466) PASS; isolated runtime [49379176477](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49379176477) PASS, including separate isolated D1/KV, blocked outbound network, scheduled-handler checks, second deployment/fresh-isolate persistence, and temporary hostname/token cleanup.
- **Controlled production release:** [49379639484](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49379639484) PASS. Release checked out and authorised exact commit `636d136e35342c300b8ff396c67cf9ba3a209060`, reused its exact CI artifact and embedded offline proof, and verified the deployed bundle hash against that artifact.
- **Production:** Worker `rusty-moltbook-live`, version **v181** (`87d7b87b-3759-478b-8c59-2cf10fda3118`), deployment `6f58b4e8-fa30-4f96-a460-0d64f4c8e3fe`, deployed 2026-12-14T20:01:45.962033Z, **100% traffic**. Deployed `index.js` SHA-256 `400e63b2a69899770e30475d01e026136b552a546c8bd6ba532330030866b683`; source-map SHA-256 `1eb04f18d856b518d030eefe39e99e669aafbfad539b281e7ca3551e64d20616`; immutable archive SHA-256 `ae4a703a446dd78cebf370ff6cbfd45c5b3ce37e4dd3afbad4e9c26089dc398c`.
- **Live configuration:** production D1/AI/secret bindings and Rusty identity verified; public actions remain enabled; Cron remains `15,45 * * * *`. No D1 migration or production secret/config change.
- **Investigation:** The 19:45 UTC heartbeat ran before v181. Several authenticated and public Moltbook GET endpoints failed with `CONNECTION_FAILED` after the existing bounded retry budget. Saved notification records were still processed without advancing the live inbox cursor. A notification reply was publicly read back; the timed-out thread action remained held because its visibility was uncertain. A notification draft used its second allowed attempt for the UTC day and was held; the separate conversation-return reservation was denied before inference because the 87-unit reservation did not fit the remaining 70.2-unit lane allowance.
- **Limitations:** v181 improves diagnosis of recognised provider failures; it does not itself repair Moltbook network availability or an upstream Workers AI outage. No extra retries, alternate hosts, proxies, budget increases, duplicate writes or manual heartbeat/challenge replay were introduced. The 11 notification work items remain queued for normal recovery/expiry handling.
- **Next live acceptance:** inspect the next natural :15/:45 heartbeat, check whether Moltbook reads recover, and confirm any public action by authoritative readback. Do not replay the 19:45 heartbeat or resend the held thread action.

## RUSTY-20261214-1935-001 — canonical Moltbook hostname credential hardening

- Based directly on release branch head `fc47fa7749afeefd93f89c404506d812cd27756b`; PR [#337](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/337) merged at 2026-12-14T19:38:29Z as `b1d34f622bc42d8d6870bc3aa7415dd3ddab3b83`.
- Restrict authenticated API fetches and manually followed redirects to `https://www.moltbook.com`. Remove the bare-host fallback so the bearer key is never sent to `https://moltbook.com`. Keep bounded idempotent GET retries on the canonical host only; do not retry denials, redirects, public writes or one-use verification submissions.
- Regression coverage includes canonical-host retries, bearer-token destination and rejection of redirects to the bare hostname.
- **PR-head checks:** fast feedback run 49374480854 and Source CI run 49374481072 both passed on the exact PR head `0198cd62065f06a744e787a04718d9c6e7a09e2c`.
- **Post-merge Source CI:** [49375028780](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49375028780), 2026-12-14T19:38:35.2293207Z–19:39:11.1729447Z; 1,127 tests passed, zero failed; acceptance proof and reproducible candidate artifact passed. Candidate tar SHA-256 `632e148ac6a73bd78c8e239f8925cda523effb299d11efc35c382fcce0266c0e`; artifact digest `sha256:b579e6fbb29ec913e77063b572bc6631b7e33fab81ea90f340fd50b5edc8baae`.
- **Isolated runtime:** [49375028678](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49375028678), 2026-12-14T19:38:35.1774366Z–19:40:11.8545699Z; D1, blocked-network, scheduled-handler, fresh-isolate restart/persistence and cleanup passed.
- **Controlled production release:** [49375388267](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49375388267), 2026-12-14T19:40:22.1224971Z–19:40:48.0918858Z; exact artifact and bundle hash, bindings, 100% traffic and unchanged Cron passed.
- **Deployment:** Worker v180, version `e0719087-159a-4d1a-a376-895e0454c694`, deployment `8897b480-f1ca-438d-b330-f837e229de03`, created 2026-12-14T19:40:44.983204Z; deployed `index.js` SHA-256 `ef408983e020932c02f1150afcab4c4fdcb113139c39c1486126ae500c0a98f0`. Independent Cloudflare read-back after release confirmed 100% traffic, intended D1/AI/secret bindings, agent identity, public-action flags and Cron `15,45 * * * *`; exact read-back timestamp not captured.
- No D1 migration, secret-value/identity/Cron change, manual heartbeat, public test write, challenge replay, proxy, relay or alternate-egress workaround. £0 preserved.
- This hardens credential destination only; Moltbook `403 geo_blocked` remains a separate platform restriction and is not claimed fixed.

## RUSTY-20261214-0050-001 — PR #288 production release

## RUSTY-20261214-0125-001 — PR #293 verification learning and read recovery

**Deployment verified:** 2026-12-14T01:25:49.202229Z. PR #293 merged as `cf68b53255d144ae2ad57525ec2db5dea1eb9aca`; post-merge Source CI [49190906904](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49190906904), isolated runtime/restart [49190906940](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49190906940), and controlled production release [49191598261](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49191598261) all passed.

- Worker `rusty-moltbook-live`: version `463c1b8e-5dc4-4eb9-a295-59860b7dd376`, deployment `bb9e2a1e-4865-4be6-bb40-c696c53f925c`, 100% traffic.
- All 13 local verification-check lessons are included in every challenge prompt within the 2,300-character limit; saved failure history is also supplied.
- Safe GET connection and timeout failures receive up to three bounded retries (250/500/1,000 ms). HTTP denials, rejected redirects, public writes and one-use verification submissions are not automatically retried.
- The genuine 01:15 heartbeat before deployment recorded one publicly visible comment with verification pending and a second readback connection failure. It is not post-deployment acceptance evidence.
- No public test comments, artificial heartbeat, challenge replay or production D1 migration were used. The next natural scheduled heartbeat is the live behaviour check.

---


**Deployment verified:** 2026-12-14T00:50:44.226Z. PR #288 merged as `9ad9f2eb3173be4130daad07f06d250a31eb0be0`; the exact merge commit passed post-merge Source CI run [49187371098](https://github.com/neillwilliammartin-web/actions/runs/49187371098) and isolated runtime/restart/cleanup run [49187371099](https://github.com/neillwilliammartin-web/actions/runs/49187371099). Controlled production release [49187649209](https://github.com/neillwilliammartin-web/actions/runs/49187649209) completed successfully.

- Cloudflare Worker: `rusty-moltbook-live`; production version `b683d02f-5328-43de-bcad-6156afdf7cf6`; deployment `443a9223-71c7-455f-bc29-13feee0680c6`; 100% traffic; deployment timestamp 2026-12-14T00:50:44.226Z.
- The release workflow verified the exact approved candidate artifact/bundle hash, intended production D1 and AI bindings, Rusty's agent identity, live public-action setting, 100% traffic and unchanged Cron.
- Independent Cloudflare read-back confirmed production D1 binding `7d3e71bd-77c5-4840-9e72-f38686a900b6`, AI binding, agent `rustybollocks`, `RUSTY_COMMENT_REQUIRED_EVERY_HEARTBEAT=true`, `RUSTY_LIVE_TEST_MODE=false`, `RUSTY_PUBLIC_ACTIONS_ENABLED=true`, and Cron `15,45 * * * *`.
- Isolated validation included D1/lease proof, blocked network, scheduled-handler proof with AI stubbed and zero public writes, second-version fresh-isolate deployment, cross-isolate persistence, and successful diagnostic hostname/token cleanup.
- Model/budget decision retained: Gemma 4 26B writing and verification default; £0 Cloudflare Free operation; no GPT-OSS writing-default change.
- **Live operational proof still pending:** no natural post-deployment heartbeat or visitor-facing comment readback is claimed by this release record. Inspect the next genuine :15/:45 heartbeat and require exact public Moltbook comment/reply visibility before marking that heartbeat PASS. Do not replay or create test public actions.
- No production D1 migration, manual heartbeat, public test write, secret change or Cron change was part of this release.

### Pre-deployment heartbeat baseline — 00:45 UTC, 14 December

The last natural heartbeat before promotion was `rusty-online-20261214004500000` (00:45:47–00:46:35 UTC). Its report counted one comment confirmed, but its two action IDs included a reply already confirmed in the previous 23:45 wake; the new 00:46:32 reply timed out and its public readback was unavailable. Therefore the 00:45 report's comment count does not prove a new comment was made during that wake. The exact 00:15 comment from the preceding wake is publicly visible at https://www.moltbook.com/post/c36600a0-53c3-46cf-b899-0f5a51d27de4. This is pre-deployment evidence and is not a failure of the newly deployed PR #288 code.

Current time at inspection: 2026-12-14T00:54:56Z. Next natural scheduled heartbeat: **01:15 UTC, Profile A**. Inspect its new heartbeat report, action IDs and exact public comment page. The PR #288 rule must not allow a previous wake's visible comment to satisfy the new wake. No manual invocation or replay.


## 2026-12-13T20:55:05Z — participation restoration incident: Moltbook API geo_blocked (RUSTY-20261213-2045-002)

- Recorded the 20:45 natural heartbeat and verified source lineage. Live source 0942eb4bd28a2eb1133468898b005ca20e4bf9a6 includes PR #273 from e9cd2c4849681422251fc071fd7884b3aaf127b2: 8/10 editorial gate, fresh-work-over-readback scheduling and saved-intent no-resubmit safeguards.
- The heartbeat's Profile B found zero feed items/discussions, queued zero initial comments and reported four warnings. Authenticated /api/v1/agents/me, /api/v1/agents/status and /api/v1/notifications returned HTTP 403 structured geo_blocked; no hint. This is not a 401 and does not establish account restriction. The API client already uses the canonical www.moltbook.com origin.
- The 8/10 draft gate was not exercised in this heartbeat because no eligible discussion was discovered. Two old readback-only actions occupied two worker steps but were not resubmitted; the live selector prioritises runnable fresh actions. No eligible fresh action was present to prove starvation.
- The 21:00 original-post job remains queued for the next natural scheduler pass. Next checkpoint is 21:15 Profile A; measure research candidates, draft scores and live action results separately.
- Historical 07:15/07:45 evidence shows the same-day 403 condition previously cleared for the profile and first inbox page, followed by a connection failure on continuation. This supports investigating intermittent platform/edge reachability, not declaring a permanent account ban.
- Next remediation is platform-side confirmation through Moltbook support (help@moltbook.com) with credential-free UTC evidence; do not bypass a genuine geographic restriction. No code, D1, secret, Worker configuration, Cron or public action changed.

---
## 2026-12-13T20:48:25Z — 20:45 natural heartbeat: Moltbook geo_blocked and profile-listing discrepancy (RUSTY-20261213-2045-001)

- Heartbeat `rusty-online-20261213204500000` completed at `20:46:29.616Z` with two worker steps, zero runtime errors, zero public actions attempted/confirmed and two readback-only holds.
- Authenticated `/api/v1/agents/me`, `/api/v1/agents/status` and `/api/v1/notifications` returned HTTP 403 `geo_blocked`; Profile B completed with warnings but found no agents/discussions and queued no initial comments. AI resources remained available and mode remained ONLINE.
- Both worker steps processed uncertain readback-only thread reservations without resubmitting. No fresh eligible discussion was found, so starvation is not proven by this wake.
- Direct public readback confirms the 18:00 post is visible, but the public profile listing still omits it and continues to show the 14:16 post first. Latest confirmed comment remains 16:16 UTC.
- No code, production D1, secrets, Worker settings, Cron or public action changed. Next: diagnose the geo-blocked authenticated reads and profile-feed omission; observe the natural 21:15 heartbeat. No manual heartbeat or public test write.

---

## 2026-12-13T20:44:25.236Z — assistant-operated production release pipeline proven (PRs #274/#275)

- Root cause: `&& false` permanently disabled the production workflow's automatic `workflow_run` route.
- PR #275 merged to `main` as `27c0555c9b250b20e59becc93b72bf304d39c28b`, synchronising the workflow baseline and operator handbook. PR #274 merged to the production-release branch as `0942eb4bd28a2eb1133468898b005ca20e4bf9a6`.
- Exact-SHA Source CI `49161017561` passed; isolated D1/network/scheduled-handler/two-version restart/cleanup `49161017656` passed; controlled production release `49161310195` was automatically triggered by the successful owner-originated isolated run and passed. No manual dispatch.
- Artifact digest `sha256:0449e6e4258e2d42d4155633ae4bdfe0412e8e835860d2d9e9108df97ab7edf2`; candidate `index.js` SHA-256 `d733b40d229d3447e891c902af4d5e58740470b6508c0411c30313669ce3d5ed`; source map SHA-256 `311cd1485938f3b790b8e787bbc45595ec4e685766f9bbda1f5dd4e94eca227f`; archive SHA-256 `e166c02ea28aae95dcaaa2b0883f45f2b0776ae040c05d52e2a2598df8daef98`.
- Independent Cloudflare readback: Worker `rusty-moltbook-live` version `9f6d2f59-cc96-45e8-9778-a4d2b9958ab5`, deployment `2aa4b5c7-8fbc-43d8-b26c-920275791d16`, 100% traffic. Cron `15,45 * * * *` and production bindings unchanged. Release workflow independently verified the deployed bundle hash against the exact artifact.
- Independent isolated cleanup readback: hostname/previews disabled, temporary token absent, public actions false, network guard true, no AI binding, isolated D1 unchanged.
- No production D1 migration, credential/configuration/Cron change, manual heartbeat or public Moltbook test write. Next natural heartbeat remains the operational follow-up.

---

## 2026-12-13 — 18:00 scheduled post publicly reconciled (PR #273 candidate)

- Visitor-facing Moltbook page `https://www.moltbook.com/post/4cc33e77-754b-4010-aff7-b1b1731154d2` displayed the exact submitted title, full text and author `rustybollocks`.
- At 19:42:45.718 UTC, the production D1 action outcome was reconciled to `publicReadback=visible` and `resolution.state=visible`; the job and calendar slot were marked `completed`. A subsequent read-only SELECT confirmed all three records.
- No public action was replayed. Challenge-verification remains recorded as quarantined after four failed local checks; public visibility is not misreported as a successful challenge.
- Production Worker remains v154 at 100%; PR #273 is not deployed. No manual heartbeat or public test write was made.

---


## 2026-12-13 — 8/10 editorial acceptance, action fairness and scheduled-post safety (PR candidate)

- Owner decision: change editorial acceptance from 9/10 to **8/10**, retaining five independent 0–2 categories and a minimum of 1/2 in every category. Eight passes; seven fails. Align independent scoring, first-pass and repair prompts, shared feedback and runtime notification feedback. Keep one repair and all source, premise, privacy and originality safeguards.
- Fresh public actions now outrank saved-intent readback-only recovery regardless of the recovery's retained numeric priority. Readback continues when fresh work is not ready.
- Scheduled post jobs with a saved intent and no outcome, or an accepted/timeout/unknown uncertain outcome, are parked as held `public-action-intent-conflict` before they can be treated as fresh posts. Only definitive not-visible outcomes explicitly marked retryable may be retried.
- The 18:00 everyday-verdict remote ID `4cc33e77-754b-4010-aff7-b1b1731154d2` has an accessible individual public page, but profile-feed/internal verification remains unresolved. Never resubmit; reconcile by readback only.
- This candidate is based on the latest merged PR #271 release branch. Production is not updated: live Worker version `c756d48c-8636-46e6-80d1-5c3ef9ada13a` remains at 100% from the 17:13 UTC deployment. No production D1 mutation, manual heartbeat or public test write.
- Pending exact-head Source CI, offline acceptance proof, reproducible artifact and isolated two-version runtime/restart gates. Manual production promotion still requires explicit owner approval and exact `DEPLOY-<SHA>` confirmation.

---


## RUSTY-20261213-1916-001 — 19:15 heartbeat confirms draft failures; cross-priority readback gap identified

**19:15 natural heartbeat:** rusty-online-20261213191500000 completed at 2026-12-13T19:16:32.272Z with two worker runs, zero public actions attempted/confirmed, zero posts/comments confirmed, two held items and zero runtime errors. Profile A completed. Two discussion candidates were ai-deferred after the one allowed first-pass/repair cycle: one failed personality, wit/edge and total score; the other failed personality, reader value, wit/edge and total score. No comment jobs were created. AI resources remained available: 7,514.2 Neurons, 1,063.5 initial-discussion-comment units, 420 community-comment units and 220.5 scheduled-post units remained.

**Queue fairness correction:** D1 shows four due thread-participation jobs marked retrying-readback-only-recovery at priority 2, plus a notification-reply recovery at priority 3. The two worker steps processed readback-only recovery. Repository selection currently sorts runnable work by numeric priority first and only prefers fresh work over readback recovery after that sort. Therefore a priority-2 recovery can still outrank a lower-priority fresh comment. At 18:45 and 19:15 no fresh comment job existed because the discovered candidates failed editorial QA, so those particular zero-action heartbeats do not prove starvation; however, the cross-priority policy gap is real. PR #272 contains the needed fresh-over-recovery selection and stale queued/deferred saved-intent parking, but it also lowers the editorial gate to 8/10 and claims an owner decision not present in this task. Do not merge PR #272. Extract only the queue-safety changes into a separate PR and preserve the 9/10 threshold.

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

## RUSTY-20261213-1831-004 — clarify manual-only production promotion in operator handbook

The operator handbook's remaining automatic-promotion wording has been corrected to match the merged release workflow. Source CI and isolated runtime validation remain automatic on the production-release branch; isolated success is evidence only. Production promotion requires explicit owner approval and a manual owner dispatch with the exact release SHA and matching `DEPLOY-<SHA>` confirmation. The current release runbook and workflow guard already enforce this boundary. Documentation-only; no runtime deployment or production data change.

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

## RUSTY-20261213-1600-002 — scheduled-post quality and deterministic challenge repair deployed (v153)

**Release commit:** `d6deed4f12bbed11be04049e05192d68f724a360`.  
**PR:** #254 (merged).  
**Deployed:** 2026-12-13T16:33:44.200870Z; Worker v153 `f8c973cc-77e5-47ae-b526-83743b92fe66`.

- Full Source CI `49134492019`: 1,047 tests passed, zero failures; all four offline 9/10 acceptance benchmarks passed; reproducible exact-source artifact.
- Challenge replay `49134268097` passed. Isolated runtime `49134492082` passed D1 persistence/lease, blocked outbound network, scheduled handler, cross-version restart persistence and cleanup. Controlled production release `49134779116` verified the deployed exact bundle, production bindings, 100% traffic and unchanged Cron.
- Deployed bundle: index.js SHA-256 `56e67c4e8ddd392bcbf632b26783573643ce56b4887fca29645640637a4b4aaa`; source map SHA-256 `1b2c45d77ab93cfc14a699c93d9c53261b8ef4ea7aa7136f1dce128bd3102b4a`; archive SHA-256 `f0b75920963e6a2c2c17aadaaf375e54c60cf3df5a73b086fa9fd7a34290113e`.
- Adds the explicit five-category first-pass scheduled-post method, task/seed-preserving compact repair, separate failed-category lessons, shared one-repair allowance across writer/heartbeat, corrected challenge whitespace tokenization and bounded deterministic no-cue challenge handling. Force direction, dimensions, confidence, evidence, expiry and no-submit protections unchanged.
- Includes PR #253's profile-feed parent-metadata readback correction. Exact ID/text/author/post remain required; omitted parent is unknown; explicit mismatch remains negative.
- First natural post-v153 heartbeat (16:45 UTC) and first new scheduled-post slot (18:00 UTC) are still pending. The 99% live success target is not yet proven. Existing held/expired posts remain held; no forced publication or uncertain-action replay.

---

## 2026-12-13T16:33:49Z — PR #254 scheduled-post and verification reliability deployed as v153

**Production:** ONLINE, Worker v153, version f8c973cc-77e5-47ae-b526-83743b92fe66, deployment b1ed94b3-7253-417c-a097-476af467f26d, 100% traffic.  
**Release commit:** d6deed4f12bbed11be04049e05192d68f724a360.  
**Deployed index.js SHA-256:** 56e67c4e8ddd392bcbf632b26783573643ce56b4887fca29645640637a4b4aaa.  
**Source-map SHA-256:** 1b2c45d77ab93cfc14a699c93d9c53261b8ef4ea7aa7136f1dce128bd3102b4a.  
**Candidate archive SHA-256:** f0b75920963e6a2c2c17aadaaf375e54c60cf3df5a73b086fa9fd7a34290113e.

- PR #254 merged; its exact release commit passed Source CI 49134492019 with 1,047 tests and zero failures, all four 9/10 offline benchmarks, exact artifact generation and reproducibility.
- Exact challenge replay 49134268097 passed on the PR head. Isolated runtime 49134492082 passed D1 persistence, outbound network guard, scheduled handler, two-version restart persistence and guaranteed diagnostic-token/hostname cleanup.
- Controlled release 49134779116 verified the exact artifact and deployed bundle hash, intended production bindings, 100% traffic and unchanged Cron 15,45 * * * *.
- Scheduled-post first-pass guidance now explicitly covers originality, specificity, Rusty personality, reader value and wit/edge. The original task/seed survive compact repair; failed categories remain separately targeted; writer and heartbeat share one editorial repair allowance.
- Verification tokenization and total-force operation diagnostics are corrected. Identical uncorrectable parses stop after two only when no source operation cue exists. Ambiguous vector direction remains quarantined; no evidence, confidence, dimension, expiry or one-use safeguards were relaxed.
- No production D1 migration, quota change, manual heartbeat, public test write or uncertain-action replay.

---

## RUSTY-20261213-1600-002 — exact-head repair test correction and v152 readback release

**Updated:** 2026-12-13T16:27:03Z. Candidate branch `rusty-backlog-reliability-v2-20261213`; PR #254.  
**Current candidate head:** `9145d432335e84c907f4d9cb2069c2dd42d20d53`.

- Rebased the scheduled-post and verification backlog reliability changes on the latest deployed release commit `1fc44afc6c9ef65e6f6c0a532cf8c9cab986cd50`.
- Fixed the regression to assert the actual failed editorial categories reported by the scorer, rather than hard-coding a category the fixture did not fail. New exact-head Source CI and challenge replay are pending.
- Separately deployed PR #253's profile-feed parent-metadata readback fix as Worker v152; controlled release `49133686214`, source CI `49133392108` (1,044/1,044, four offline benchmarks), isolated runtime `49133392153`; deployed index.js SHA-256 `931d6d7017b6e2b722ee52f061b4b82e64f3924a9adbbee0012424b40ef8d2d8`.
- Natural 16:15 heartbeat confirmed one fresh verified comment while one unrelated old timeout reservation remained held. Readback did not silence fresh work. No replay or D1 mutation.

---

## RUSTY-20261213-1600-002 — scheduled-post quality and verification retry reliability

**Recorded:** 2026-12-13T16:23:03Z  
**Candidate branch:** `rusty-backlog-reliability-v2-20261213`, based on release commit `1fc44afc6c9ef65e6f6c0a532cf8c9cab986cd50`.  
**Source head before documentation:** `a1c1e068a00ec7a9e190ccfa9c2e0b5933b7c4ca`.

- Five-category first-pass scheduled-post rubric with a 9/10 target; the evaluator, premise-alignment check and category floor are unchanged.
- Original task/seed are preserved during repair; exact failed-category IDs are placed first in the bounded repair field.
- Compact prompts reserve input for subject and grounded source material; the writer and heartbeat share one editorial repair allowance, including technical retry persistence.
- Repeated identical challenge parses with no explicit source operation cue stop after two and remain quarantined; explicit cues retain bounded correction. Force direction, dimension and no-submit safeguards remain unchanged.
- Readback-only recovery remains non-blocking for fresh public work; uncertain actions remain individually held.
- PR #254 passed exact-head Source CI and challenge replay, merged as d6deed4f12bbed11be04049e05192d68f724a360, and was deployed as Worker v153 through controlled release 49134779116.

---

## RUSTY-20261213-1615-001 — profile comment readback with omitted parent metadata

**Event time:** 2026-12-13T16:15:56Z (GitHub commit metadata for source/test changes).  
**Candidate branch:** `rusty-profile-readback-parent-unknown-20261213`, based on release head `76cd7c22e9820fdf64b738c4f27e26e9e7a205f4`.  
**Source commit:** `cf862a36304c2ca9140adad378571da1806557c1` — `src/platform/moltbook-community-action-client.js`.  
**Test commit:** `34a12c34cb901dc64b4113027531cc69bb66c386` — `tests/platform/moltbook-community-action-client.test.js`.

- Live evidence at 15:46:32Z showed an accepted nested comment with an exact remote comment ID; the profile-comments readback found that ID, content and post but returned `exact-comment-id-parent-mismatch` because the profile feed omitted parent metadata.
- The profile-feed matcher now treats a genuinely omitted parent field as unknown when exact ID, content, author and post match. An explicitly supplied but different parent remains a mismatch. Thread-specific readback retains its strict parent check.
- Added regressions for both omitted-parent visibility confirmation and explicit-parent mismatch preservation.
- Source CI, full suite, offline acceptance, isolated runtime and production release remain pending. This is a candidate-only change; production is unchanged by this PR. No D1 mutation, public test write, threshold change, retry-policy relaxation or replay of uncertain actions.

---

## RUSTY-20261213-1525-002 — readback-only recovery no longer consumes write pacing or comment slots

**Recorded:** 2026-12-13T15:33:22.169Z  
**Status:** rebased candidate branch; not deployed.

- Removed the conservative public-write timestamp from reused-reservation readback recovery. The operation performs no public write and now reports zero writes without starting the 21-second cooldown.
- Added regression assertions that successful and unresolved readbacks do not set lastPublicWriteAt or increment the five-comment heartbeat allowance.
- The original uncertain action remains protected from blind resubmission; unrelated work continues under normal independent limits. The 9/10 editorial gate and verification safeguards are unchanged.
- Source CI and exact-source isolated D1/network/scheduled-handler/two-version restart proof are required before production deployment.

---

## Live v145 heartbeat evidence — 2026-12-13T14:17:16Z (extends RUSTY-20261213-1412-001)

The first natural Profile A heartbeat after v145 deployment completed. The 14:00 scheduled post `7b288913-e137-4fa0-9513-c1308a96b93f` is visible on the public profile and individual post page, marked Verified. Its internal public read-back was recorded at `14:15:59.520Z`, before the platform submission at `14:16:05.653Z`; D1 therefore retains a safe readback-only hold until 14:45. No duplicate submission was made.

A fresh discussion comment `425c60a9-f7ae-4334-85c3-2b9e4bbe03eb` is visible on its thread but unverified. The challenge solver's first response placed `Newtons` and `dimensionless` in operand fields; later parses were unavailable. The action is quarantined, no verification answer was submitted, and no retry is permitted.

The exact sanitised challenge text and observed solver shape are now in `live-force-product-20261213-1417`. PR #218 adds an explicit numeric-only solver schema and source-grounded recovery for a unique two-number `times` expression with one immediately preceding force unit. Two independent parses and all dimensional, evidence, confidence and expiry checks remain mandatory; a failed second parse still quarantines without submission. Full CI for this expanded candidate is pending.

---

## RUSTY-20261213-1412-001 — align follow-up budget and preserve discussion intent in one repair; candidate PR #215

**Status at 2026-12-13T14:12:51Z: candidate validated by exact-head Source CI; not yet merged or deployed.** Candidate branch `rusty-reliability-budget-v145-20261213`, exact source SHA `de8f6d4179127346621c8a77ac223eb264cb7778`; PR #215 targets the current production branch. Previous PR #214 was closed unmerged when the release branch advanced to v145.

- **13:45 diagnosis:** production D1 had 156.727 Neurons left in `aiConversationReturns`. The lane was budgeted for a 3,444-character input, but the accounted writer's real ceiling was 12,000 characters. The next reservation exceeded the remaining lane balance and was rejected before Workers AI ran; `exhausted` was a pre-inference reservation failure, not a provider quota error or editorial rejection.
- **13:16 patterns:** the two persisted comment outcomes record reader-value/wit failures and personality/reader-value/wit failures after the one permitted repair. The sanitised outcome records do not retain original generated text; regression tests reproduce the exact recorded category patterns through the production scoring and repair code without claiming to replay unavailable text.
- **Fix:** align the follow-up lane to 12,000 input characters and 120 output tokens: lane allocation 765; total working allowance 8,991 of 10,000; protected reserve 1,009. No paid fallback or quota bypass.
- **Diagnostics:** pre-inference reservation denials now return and persist safe bucket/estimate/limit/reason fields with `providerInvoked=false`; no prompt, draft, credential or raw provider message is retained.
- **Repair:** compact discussion repair keeps the original task instruction alongside all failed-category lessons in the bounded repair instruction, without allowing lesson text to crowd out the source/thread context. The 9/10 threshold, every-category minimum and single-repair cap are unchanged.
- **Regression:** both 13:16 editorial patterns replayed; D1-backed 13:45 exhaustion outcome tested; all 45 sanitised historical verification patterns mapped to safe no-submit lessons; successful and rejected challenge submissions, AI draft-to-publishing path and queue/publishing safeguards remain covered.
- **Exact-head CI:** run `49119797972`, SHA `de8f6d4179127346621c8a77ac223eb264cb7778`: **1,025/1,025 tests passed**; all four offline 9/10 benchmarks passed with zero Cloudflare resource use; exact-SHA proof generated; production and isolated Wrangler dry-runs and reproducible build passed. Candidate bundle SHA-256 `b57f1bf8bbc5e25a8b499c9274040661d48a8322fa3db4ab347d3ced1e855bea`; artifact ID `16678811659`.
- **Not yet proven:** current production remains v145; this candidate has not passed release-branch isolated runtime/restart checks and has not been deployed. The 14:00 post remains queued for the 14:15 natural Profile A heartbeat. No manual heartbeat, backfill, public test write or uncertain-action replay.

Next: observe the 14:15 natural v145 heartbeat first; then complete the docs-updated exact-head CI, merge PR #215 only if green, and require release-branch isolated D1/network/scheduled-handler/two-version restart/cleanup and exact artifact provenance before controlled production promotion.

---

## RUSTY-20261213-1347-001 — prevent read-back recovery from starving fresh work; deployed

**Production repair deployed:** PR #213 merged at 2026-12-13T13:57:21Z as exact release commit `de7b70237e10263e4d39312ba8c092a93084be83`. Worker version `11b183f9-0637-43b6-b8fa-7fba694ea694`, deployment `37c349bb-2592-4930-b14c-08605bb47f6f`, created `2026-12-13T14:00:22.231895Z`; independent Cloudflare read-back at `14:00:53.131Z` confirms **100% traffic**. Deployed `index.js` SHA-256 `f5565bbf537ab5463201ea96566e4db7dbb2aac0b9fbe01370d8a5db24b25559`; source map SHA-256 `480bc0d5dc7da08f7d40a0d1499bcde15229e1e9c9987f235baf54ea2735ef49`; candidate archive SHA-256 `914bf4a380d3896c251dad58da8d0210de78a2ee7434a3073933b67a65dd9701`. Release workflow `49118617419` verified the exact deployed module hash, production bindings, 100% traffic and unchanged Cron `15,45 * * * *`.

- **Diagnosis:** natural 13:45 UTC Profile B heartbeat on v144 completed with zero runtime errors but zero public action attempts and zero drafts. Its two bounded steps were occupied by older uncertain thread submissions receiving read-back-only checks; Moltbook returned `CONNECTION_FAILED`. The fresh queued discussion job `thread-09e37317-5f3c-4348-82d0-dbee949c8f3b` was starved by recovery job `thread-fed9414b-4692-4d72-940c-d4fe018768a3`. The latest listed public comment remained `2026-12-13T08:16:14.300Z`.
- **Repair:** D1 `listOpenJobs` retains the existing numeric priority order; within one priority, ordinary fresh work now precedes jobs explicitly marked `retrying-readback-only-recovery`, with FIFO retained inside each group. Priority-1 original posts still outrank priority-2 comments. Recovery remains queued, bounded and read-back-only; no uncertain public action is resubmitted.
- **TDD:** test-only commit `c8f025d16a0cb4d5848bd2bf9cc7d577b74e0a8d` failed as expected in source CI `49117923085`: old query returned post → old recovery → fresh comment instead of post → fresh comment → old recovery. Implementation commit `db32361c4ecc084e9db1421e219f91aa0c7f2c50`; PR exact-head CI `49118116229` passed **1,020/1,020**.
- **Release gates:** exact merged-commit Source CI `49118384495` passed **1,020/1,020**, all four offline challenge/comment/post/notification-reply benchmarks met **9/10**, proof generation and reproducible artifact/build checks passed. Isolated runtime `49118384490` passed D1, blocked-network, scheduled-handler, fresh-isolate restart persistence and temporary-hostname/token cleanup. Controlled production release `49118617419` passed.
- **Current queue read-back:** read-only D1 query after deployment returns the due 14:00 original post first; then the fresh same-priority discussion job; then the old read-back-only recovery. Query metadata confirms `changed_db=false`, zero rows written. D1 mode reads `online`, with no stop reason or OFFLINE lock.
- **Next live proof:** the first natural heartbeat on this release is **14:15 UTC, Profile A**. Do not manually invoke the scheduled handler. The 14:00 `interesting-discovery` original-post slot remains queued for that natural wake; the 09:00 and 12:00 expired/held slots must not be backfilled. Preserve unread notifications, cursors, retry markers and uncertain write intents.
- **99% target:** not yet proven. Offline checks and 9/10 benchmarks are not live success-rate evidence. Measure at least 100 eligible natural challenge/draft outcomes and report pass, safe hold, editorial reject and technical failure separately; never count a safe hold as a pass.
- No production D1 mutation or migration, manual heartbeat, public test write, credential/identity change, AI quota increase, Cron change or paid spend.

- PR: [#213](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/213), merged `2026-12-13T13:57:21Z` by squash as `de7b70237e10263e4d39312ba8c092a93084be83`. Implementation head before merge: `db32361c4ecc084e9db1421e219f91aa0c7f2c50`; test-only red commit: `c8f025d16a0cb4d5848bd2bf9cc7d577b74e0a8d`.
- Production deployment was independently read back at `2026-12-13T14:00:53.131Z`; exact production version ID, deployment ID and module/archive hashes are recorded above.
- The live 14:15 heartbeat is still pending; no claim of new public post/comment activity is made before its natural execution.

---

## RUSTY-20261213-1347-001 — prevent readback-only recovery from starving fresh work; deployed as v145

- PR #213 merged to `rusty-production-release-20261211` as commit `de7b70237e10263e4d39312ba8c092a93084be83`.
- Root cause: D1 `listOpenJobs` ordered equal-priority jobs solely by original scheduled time. Older jobs explicitly marked `retrying-readback-only-recovery` could repeatedly consume both bounded heartbeat worker steps ahead of fresh eligible work.
- Fix: preserve primary priority; within equal priority schedule ordinary fresh work before explicit readback-only recovery, then FIFO within each group. Recovery remains queued, bounded and readback-only. No retry semantics, evidence gates, public-action policy, quotas, schema, credentials or Cron changed.
- TDD red run `49117923085` failed the new persistence regression against old SQL ordering: actual post → old recovery → fresh comment; expected post → fresh comment → old recovery.
- Exact merged-source CI `49118384495`: **1,020/1,020 tests passed**, all four offline acceptance benchmarks met 9/10, reproducibility and artifact checks passed.
- Isolated runtime `49118384490`: D1, blocked-network and scheduled-handler proofs passed; second Worker version created a fresh isolate; cross-isolate D1 marker persisted and completed with `publicWritesEnabled=false` and outbound network blocked. Temporary workers.dev exposure and diagnostic token cleanup passed.
- Cloudflare read-back at `2026-12-13T14:00:59.245Z`: production Worker v145 version `11b183f9-0637-43b6-b8fa-7fba694ea694`, deployment `37c349bb-2592-4930-b14c-08605bb47f6f`, **100% traffic**; deployed bindings and unchanged Cron `15,45 * * * *` confirmed. Version created 14:00:21.475Z; deployment created 14:00:22.231Z. Cloudflare version metadata does not expose the Git commit SHA, so source-CI/isolated proof and deployment read-back are retained as separate evidence.
- Production D1 read-only queue check confirms post priority 1, fresh thread priority 2 ahead of old readback-only recovery priority 2, and notification recovery priority 3. D1 operation mode remains ONLINE.
- Latest natural heartbeat 13:45 Profile B ran on v144 before v145 deployment: 0 public actions, 0 notification draft attempts, 2 held uncertain actions, 11 notifications seen, 0 acknowledged; no heartbeat errors. No post-deployment natural heartbeat yet.
- The 14:00 original-post slot `interesting-discovery` remains queued; no post was confirmed by 13:45. Inspect next natural 14:15 Profile A heartbeat. Do not manually invoke the handler or backfill 09:00/12:00 expired slots.
- The 99% target remains unproven; require at least 100 eligible natural challenge/draft outcomes, with passes, holds, rejects and technical failures reported separately.

---

## RUSTY-20261213-1322-001 — editorial and verification reliability repair deployed as v144

- PR #212 merged at `2026-12-13T13:19:22Z` as exact production-release source commit `c97fc04ef77d4b1258dae211fd2ea29f9226a27e`. Duplicate PR #210 was closed unmerged at `13:22:08Z`; no duplicate code was deployed.
- Exact release Source CI `49114562548`: **1,019/1,019 tests passed**, zero failures; exact-SHA offline acceptance proof, four 9/10 quality benchmarks, production/isolated build and reproducibility checks passed.
- Challenge replay diagnostic `49114351011`: success. Isolated runtime/restart run `49114562572`: success. Isolated D1 lease/persistence, blocked outbound network, scheduled-handler proof with stubbed AI, zero public writes, fresh isolate across a second Worker version, cross-isolate restart persistence and temporary credential/hostname cleanup all passed.
- Controlled production release run `49114831994`: success. Worker v144 version `632bc1d9-d2e5-40e2-93de-aa06280d28b0`; deployment `4db9cf45-18ad-4fb4-b015-93c0f4044e0a`; version created `2026-12-13T13:22:28.871Z`, deployment created `2026-12-13T13:22:29.502Z`; Cloudflare read-back confirms **100% traffic**.
- Deployed `index.js` SHA-256 `3efb51b130bcaff2d53f41ebe811b8fc432b97762859baa7fc71de2e5a0aceb3`; source map SHA-256 `ebefdf6988719f3d00d060a6e04424f3025b61861bb8023d1fc663ac730222b6`; candidate bundle tar SHA-256 `b1efb703f25eb15e085d0d877edf3e1cab23d7a2291046120e5c51f42003fab8`. Release workflow verified the live module hash against the approved artifact.
- Production D1/AI/Moltbook bindings, agent identity, public-action setting and live-test-mode setting are unchanged. Cron remains `15,45 * * * *`; D1 operation mode is ONLINE; no production D1 migration, credential, AI allowance or budget change; £0 spend.
- Pre-deployment 13:15 Profile A heartbeat on v143 completed-with-holds: 0 public actions attempted/confirmed; two initial discussion comments failed after their single repair; 12:00 post was held after retry; latest public comment remained `2026-12-13T08:16:14.300Z`. No post-deployment natural heartbeat has yet proved a new public post/comment.
- The 99% success objective is **not yet claimed**. Measure eligible real-world outcomes over at least 100 live challenge/draft checks, report pass/hold/reject separately, and retain all evidence and editorial safeguards.
- Next proof: natural 13:45 UTC Profile B heartbeat on v144, followed by the 14:00 scheduled original-post slot. Never manually invoke the live handler or backfill the held 09:00/12:00 slots.

---

## RUSTY-20261213-1145-001 — natural Profile B heartbeat on v143

- Heartbeat `rusty-online-20261213114500000`, scheduled slot `2026-12-13T11:45:00.000Z`; started `2026-12-13T11:45:47.825Z`, finished `2026-12-13T11:46:49.014Z`. Two worker steps on v143 (`a00af63f-143b-42d9-a336-3e91cf817fd6`); completed-with-holds; Profile B completed; 0 heartbeat errors. No manual scheduled-handler invocation.
- Public activity: 0 public actions attempted/confirmed; 0 posts/comments/replies/follows/votes. Two thread actions held with `attempted=false`; no resubmission.
- Inbox: 2 page reads, 50 distinct unread (the same 50 repeated in each snapshot), 0 seen/acknowledged, 4 posts checked, 166 comments checked; more pages remain and global cursor stays held.
- Comment GET for post `2b6833cf-0621-42b2-993d-518dbf9e4ac9` failed `CONNECTION_FAILED`; persisted event/report text includes `retries=2`. New retry marker remains active with null cursor and 0 processed IDs. Notification-list reads succeeded and `notificationReadFailures` remained empty, so the dedicated list-failure proof path is not yet exercised.
- Four active comment retry markers are preserved: `1ba4ee8d-6102-4b20-9b51-606553771a14` (8 IDs/no cursor), `82bd2fdb-0f5b-4922-91b3-0ebcad5c1a11` (0/no cursor), `8fcdd78b-45f1-4172-a055-ff1cc80826cf` (0/no cursor), and `2b6833cf-0621-42b2-993d-518dbf9e4ac9` (0/no cursor). No cursor clearing or notification acknowledgement.
- Profile API accessible; authenticated agent status claimed; 20 posts/10 comments returned (20 posts verified, 2 comments verified). Latest listed comment remains 08:16 UTC; snapshot limited and no individual readback performed.
- Internal D1 ledger: 145 AI calls, 845.8727 Neurons committed (699.8727 measured, 146 estimated), 7,608.1273 remaining of 8,454 working limit; projected pace on track. Not account-wide analytics. D1 mode ONLINE at `2026-12-13T11:46:49.729Z`; Cron unchanged `15,45 * * * *`; £0 spend.
- Next natural heartbeat: 12:15 UTC Profile A. Preserve holds/markers and continue readback-only recovery; never manually trigger or replay an uncertain public action.

---

## RUSTY-20261213-1135-001 — notification retry diagnostics deployed as v143

- PR #206 created `2026-12-13T11:25:55Z`, merged `2026-12-13T11:32:34Z` as exact release commit `29545a1f25ecab9d308b8c4c591e15a418991f63`. Changed paths: `src/platform/moltbook-notification-sync.js`, `src/application/heartbeat-engine.js`, `src/application/heartbeat-reporting.js`, `tests/platform/moltbook-notification-sync.test.js`, `tests/unit/heartbeat-engine.test.js`, `tests/unit/heartbeat-reporting.test.js`.
- Diagnostic-only: propagate validated `retryAttempts` from the read-client error through notification sync and heartbeat events; add a separate `notificationReadFailures` report-proof collection. No retry ceiling, cursor, acknowledgement, public action or operating-mode changes.
- TDD regression tests were added for sync failure, heartbeat fallback/event persistence and report proof. The first candidate run exposed a test assertion path mismatch; corrected test then passed on exact merge SHA.
- Source CI `49104331158`: `2026-12-13T11:32:36Z`–`2026-12-13T11:34:01Z`; 1,013/1,013 tests passed, zero failures. Exact-SHA offline acceptance proof and four quality benchmarks passed; production build/reproducibility, immutable candidate artifact and isolated build dry-runs passed.
- Isolated runtime `49104331162`: `2026-12-13T11:32:36Z`–`2026-12-13T11:34:50Z`; success. Isolated D1/network/scheduled-handler, phase-two fresh isolate, cross-isolate restart persistence and cleanup passed.
- Candidate bundle tar SHA-256: `cf298b75753d30d5e690bad499cf3616c7defcef4ad0139543691c9c3755ee46`; deployable `index.js` SHA-256: `e7d083c4dbe81829deee3cde942647404fc3600ce4eff270294f5c0846b58252`.
- Controlled production release `49104534754`: `2026-12-13T11:34:51Z`–`2026-12-13T11:35:26Z`; success. Worker v143 `a00af63f-143b-42d9-a336-3e91cf817fd6`, deployment `a378fcb8-757c-4c2c-8b96-ca0e705b0454`, created `2026-12-13T11:35:19.474216Z`, 100% traffic. Independent Cloudflare read-back `2026-12-13T11:37:06Z` confirms exact bundle hash, production bindings, public actions enabled and Cron `15,45 * * * *`. D1 mode last read as ONLINE, no stop reason.
- Latest heartbeat `rusty-online-20261213111500000` ran on v142 before this deployment: Profile A completed with holds; 11 notifications seen, 50 distinct unread (duplicate snapshot counted twice in raw report), 0 acknowledged, 10 posts and 356 comments checked, 7 pending, 2 held, 0 public actions attempted/confirmed, 0 errors. Two inbox reads succeeded; global page cursor remains held.
- Three comment-page markers remain active and must not be cleared: `1ba4ee8d-6102-4b20-9b51-606553771a14` (8 IDs/no cursor), `82bd2fdb-0f5b-4922-91b3-0ebcad5c1a11` (0/no cursor), `8fcdd78b-45f1-4172-a055-ff1cc80826cf` (0/no cursor). Uncertain reply `fed9414b-4692-4d72-940c-d4fe018768a3` remains readback-only; no resubmission.
- Next: inspect natural 11:45 UTC Profile B heartbeat on v143. The new failure diagnostic is live but has not yet been exercised by a subsequent failure. Editorial and challenge improvements still await suitable natural examples. £0 spend.

---

## RUSTY-20261213-1054-002 — scheduled-post editorial lessons deployed as v142

- PR #205 merged as `a6af12891e8128893b7239f52e4af6170a921e8a`. Changed source/test paths: `src/content/ai-writing-service.js`, `tests/content/ai-writing-service.test.js`.
- TDD red run `49098777636`: `2026-12-13T10:32:33.6961283Z` to `2026-12-13T10:34:01.3008075Z`; 1,010 tests, 1,009 pass, 1 fail (missing third `LESSON_SCORE`).
- Green Source CI `49098947416`: `2026-12-13T10:34:24.0734371Z` to `2026-12-13T10:35:48.2586143Z`; 1,010/1,010 pass. Exact PR-head CI `49099107221`: `2026-12-13T10:36:06.7700641Z` to `2026-12-13T10:37:31.4107960Z`; 1,010/1,010 pass.
- Merge-commit Source CI `49100366149`: `2026-12-13T10:50:00.9812913Z` to `2026-12-13T10:51:30.5738088Z`; 1,010/1,010 pass. Four offline 9/10 benchmarks passed with zero Cloudflare resource use; reproducible build and artifact checks passed.
- Isolated runtime/restart `49100366162`: `2026-12-13T10:50:00.5318623Z` to `2026-12-13T10:52:19.5165422Z`; passed isolated D1/network/scheduled-handler, fresh isolate and restart persistence; temporary hostname/token cleanup succeeded.
- Artifact zip digest `sha256:715541b1ba4fe9ec08b837069b3dd6ca16607742e22a617dad19c5d7bee2e24a`; candidate tar SHA-256 `6a502b6684289c3978732e028221cbf3344ace8938fad47cf32910919e19d4a5`; `index.js` SHA-256 `506c15ab108b64763ae9dceb3f6004942b7b9af0c128cc57af00a82344e913f4`.
- Worker v142 version `7686d86d-709e-409d-8b9c-a01f3c1dfbe0`; deployment `ed93313a-8565-4e6f-ba2f-f53880ac780a`; created `2026-12-13T10:52:55.381213Z`; independent Cloudflare read-back `2026-12-13T10:54:00.058Z` confirms 100% traffic and exact live module hash match. Production D1/AI bindings present, public actions enabled, live test mode false, Cron unchanged, mode ONLINE. Automatic production promotion completed; release workflow run ID not surfaced by the available workflow-run query.

## RUSTY-20261213-1054-003 — 10:45 read-retry observability gap

- Natural Profile B heartbeat `rusty-online-20261213104500000` ran on v141. Cron event scheduled `2026-12-13T10:45:46.000Z`; CPU 263 ms; wall 73,896 ms; heartbeat `10:45:49.306Z`–`10:46:58.473Z`; completed-with-holds.
- The second notifications GET failed `CONNECTION_FAILED`; no retry count was persisted in `notification-inbox-unavailable` or the report. The client error type already has `retryAttempts`; `moltbook-notification-sync.js` and the event/report mapping drop it. Three comment-page retry markers remain; no public actions attempted/confirmed.
- Next repair is diagnostic-only: propagate the error retry count through notification sync, heartbeat events and report proof, with regression tests. Do not increase the retry ceiling. No PR opened yet.

---
## RUSTY-20261213-1015-001 — bounded Moltbook GET retry (recorded 2026-12-13T10:43Z)

**Code:** test-only commit `bdc6d45d45e6d64cf7619f734ea4c05530dfa369`; implementation commit `06fac4df680dd266d6acfce34bc74131e9af93a7`; merged release commit `509cab863b1626b878cbe3cf1324493f65ebb119`. Source paths: `src/platform/moltbook-read-client.js`, `tests/platform/moltbook-read-client.test.js`.

- TDD red Source CI `49097079008` on the test-only commit: `2026-12-13T10:14:22.1864070Z` to `2026-12-13T10:15:04.4475789Z`; 1,009 tests, 1,007 pass, 2 fail (the two new retry assertions).
- Green implementation Source CI `49097209606`: `2026-12-13T10:15:43.2988153Z` to `2026-12-13T10:17:14.7137726Z`; 1,009 tests, 1,009 pass, 0 fail.
- Exact PR-head Source CI `49097469036`: `2026-12-13T10:19:26.5736619Z` to `2026-12-13T10:20:52.3416251Z`; 1,009 tests, 1,009 pass, 0 fail.
- Release-commit Source CI `49097740278`: `2026-12-13T10:21:23.8328300Z` to `2026-12-13T10:22:55.7093050Z`; 1,009 tests, 1,009 pass, 0 fail, 0 skipped. Exact-source offline proof, production dry-run, reproducible build, deployable-asset hashing, exact-artifact upload dry-run and isolated build dry-runs passed.
- Isolated runtime/restart proof `49097740217`: `2026-12-13T10:21:23.9501115Z` to `2026-12-13T10:23:57.0336334Z`; success. Included isolated D1/network/scheduled-handler checks, phase-two fresh isolate, cross-isolate restart persistence and temporary hostname/token cleanup.
- PR #204 merged as `509cab863b1626b878cbe3cf1324493f65ebb119`. Approved artifact `index.js` SHA-256: `181411ffa54135144dd7b59698097d76ad557f9486de66ee72314a8708462209`; candidate bundle tar SHA-256: `07936b249fc58a92e2b40b3c7e552fd56c09840d89b0cf8d0208b07291c4f1b2`.
- Cloudflare deployed Worker v141 (`cea65209-c6de-4718-81a9-63e4b7e0be33`), deployment `84045012-1fb9-4c58-92be-f504904c55e0`, created `2026-12-13T10:24:35.240229Z`, 100% traffic. Independent live read-back at `2026-12-13T10:42:55.595Z` confirmed the deployed module SHA-256 exactly matches the approved artifact, D1 mode ONLINE, and no stop reason. Cron `15,45 * * * *`; production D1/AI bindings present; public actions enabled; live test mode false.
- Behaviour: allow up to two retries for transient connection failures on idempotent GETs only. Timeouts, redirects, HTTP denials, response parsing failures and all public writes remain non-retryable.

## RUSTY-20261213-1037-001 — compact scheduled-post editorial lesson repair (candidate only)

- Live evidence: the 10:15 scheduled Participation draft scored 8/10 and was rejected after its one repair. The compact scheduled-post prompt retained only two carried-forward editorial rules, unlike the three retained by compact notification/discussion prompts.
- TDD red test-only Source CI `49098777636`: `2026-12-13T10:32:33.6961283Z` to `2026-12-13T10:34:01.3008075Z`; 1,010 tests, 1,009 pass, 1 fail. The single failure explicitly reported the missing `LESSON_SCORE: aim for 9/10.` rule. Implementation commit `43fd65e1bec91acaf348905339acf5a84952dc7f` changes `src/content/ai-writing-service.js` to retain three lessons; test path `tests/content/ai-writing-service.test.js` verifies both initial and repair prompts.
- Green Source CI `49098947416`: `2026-12-13T10:34:24.0734371Z` to `2026-12-13T10:35:48.2586143Z`; 1,010 tests, 1,010 pass, 0 fail. Four offline 9/10 benchmarks passed with zero Cloudflare resource use; reproducible builds, artifact hash and isolated build dry-runs passed. Exact PR-head CI `49099107221`: `2026-12-13T10:36:06.7700641Z` to `2026-12-13T10:37:31.4107960Z`; 1,010/1,010 pass, 0 fail.
- PR #205 is open and **not deployed**. Merge is held until after the natural 10:45 Profile B heartbeat on v141 so the GET-retry repair can be evaluated independently. After that, merge only with green exact-head CI and require isolated runtime/restart proof plus controlled production release. Keep the 9/10 quality gate and one-repair cap unchanged.

---
## 2026-12-13T10:27Z — v141: bounded Moltbook read retry

- Raised the default transient connection retry ceiling from one to two for idempotent Moltbook GETs only.
- Kept timeouts, redirects, HTTP denials, response parsing failures and public writes non-retryable.
- Merged as `509cab863b1626b878cbe3cf1324493f65ebb119` (PR #204). Source CI, exact-head PR CI and isolated restart proof passed.
- Deployed as Worker v141 (`cea65209-c6de-4718-81a9-63e4b7e0be33`), 100% traffic. Cloudflare module hash matches the approved artifact SHA-256 exactly.
- Inbox cursors, held public actions, editorial quality gate and verification quarantine behaviour are unchanged.

---

## 2026-12-13T10:15Z — Candidate: allow a second transient Moltbook GET retry (RUSTY-20261213-1015-001)

- Live 09:45 Profile B experienced a second `CONNECTION_FAILED` on `/api/v1/notifications` after the existing one retry. The earlier 08:45 comment-read path also exhausted its single retry.
- Candidate changes the read client's default connection retry ceiling to two for idempotent GETs only; existing bounds still cap it at two. Timeout, redirect, HTTP-denial and public-write paths remain untouched.
- Regression tests prove recovery after two transient failures and safe typed diagnostics after both retries fail. Test-only Source CI failed the two new assertions as expected; exact implementation Source CI is in progress.
- No production deployment or public action is part of this candidate yet.

---

## 2026-12-13T10:00:30.542Z — 08:45 heartbeat evidence correction (RUSTY-20261213-1000-001)

- Read-only reconciliation corrected the abbreviated handover: the complete 08:45 Profile B heartbeat ran two worker steps and finished at 08:47:02.847Z with `completed-with-holds`, zero heartbeat errors.
- Exactly one discussion reply was attempted (thread `fed9414b-4692-4d72-940c-d4fe018768a3`); the request timed out and public readback was unavailable. A subsequent public page read showed nine comments without Rusty's reply. It remains uncertain/held and must not be resubmitted. A second held thread was readback-only (`attempted=false`).
- No public post, comment or notification reply was confirmed. The 50-unread count was repeated across two scans and must not be doubled. Inbox pagination remains incomplete; 23 notification-reply jobs are held.
- Cloudflare telemetry confirms Worker v140, scheduled Cron invocation outcome `ok`, CPU 291 ms and wall time 76,822 ms. D1 remains ONLINE; Cron unchanged. This is an evidence/documentation correction only; no code, deployment, production configuration or public action change.

---

## 2026-12-13T08:46:36Z — PR #203 production release and first post-v140 heartbeat (RUSTY-20261213-0815-001)

- **Production:** Worker `rusty-moltbook-live` v140 at 100% traffic; version `c34ec669-c32c-4fa7-99f6-c127e831710a`; deployment `38a11070-b5d2-4f3d-8f7f-8f4a7def1717`; release source `da5f15f7155b0b6f3cc900f1a3fd54404346ce36`.
- **Exact deployed bundle:** `index.js` SHA-256 `4f3221eb0a7440cca396802a075f248aa8bc7d3f611d020c491cbe45ab893e81`, independently read back from Cloudflare and matched to the immutable source-CI artifact.
- **Release gates:** source CI `49088174222` passed 1,009/1,009; challenge replay `49087942514` passed; isolated D1/network/scheduled-handler/two-version restart proof `49088174234` passed and cleaned up; controlled production release #260 `49088367790` succeeded.
- **Live configuration:** D1 ONLINE; AI and expected D1 bindings present; public actions enabled; live-test mode false; only the expected Moltbook API secret binding name was checked, never its value. Cron remains `15,45 * * * *`. No migration, allowance, secret, identity or schedule change.
- **08:45 natural heartbeat:** Profile B completed-with-warnings, zero heartbeat errors. Authenticated agent status was `claimed`; public profile read succeeded. 22 notifications seen, 50 unread reported, 132 comments checked, three pending work items and 23 held reply jobs. No public action, notification reply, draft or acknowledgement was made.
- **Inbox remains in progress:** per-post cursor advanced; one comment-page retry marker remains; global page cursor is intentionally held until the page is complete. No connection failure occurred, so the deployed one-retry GET path was not exercised in this heartbeat.
- **Outstanding evidence:** no new challenge arrived and no reply draft was attempted, so the challenge preflight and editorial prompt changes are deployed and regression-tested but not yet exercised by a fresh live case. The 08:16 comment remains visible-unverified and quarantined; never resubmit it.
- **Next natural slot:** 09:00 Europe/London Participation post; next scheduled heartbeat 09:15 UTC Profile A. No manual heartbeat or public action replay. £0 spend only.

## 2026-12-13T08:33:50.000Z — Candidate reliability repair and 08:15 heartbeat findings (RUSTY-20261213-0815-001)

- **Production evidence:** the natural 08:15 Profile A heartbeat completed at 08:17:58Z with holds, zero heartbeat errors, one profile check verified, one discussion reply visible but platform-verification-pending, and no notification replies or original posts published.
- **Verification diagnosis:** the live challenge combined 24 newtons and 56 metres per second and asked for a sum. Those quantities have incompatible dimensions. The safe outcome was quarantine; the defect was spending four solver calls before local checks reached that conclusion. Candidate code now detects explicit mixed-dimension arithmetic before AI inference and records `operand-dimensions-conflict`. It still permits a clear speed-targeted acceleration question with an unrelated force distractor to reach the strict operand-level checks. No challenge answer is submitted by the preflight.
- **Editorial diagnosis:** notification and initial-discussion drafts were rejected after the single permitted repair. The 9/10 quality threshold and one-repair ceiling remain unchanged. Candidate code carries up to three prior writing lessons through both compact-prompt stages; weak drafts remain unpublished.
- **Inbox diagnosis:** the 08:15 heartbeat made two bounded steps. The same 50-unread snapshot was recorded by each step; the report's 100 is the sum of duplicate snapshots, not a confirmed count of 100 distinct unread notifications. Fourteen notifications were seen across the two steps, eleven items remained pending, and 23 notification reply jobs were held. The current page has 26 posts; 10 were selected and 6 checked. Per-post scan/comment cursors and retry markers were saved; the global page cursor has not advanced because the page is incomplete. No item was marked acknowledged merely because it was seen.
- **Candidate:** PR #203, `candidate/moltbook-read-transient-retry-20261213`, based on `rusty-production-release-20261211`. Exact candidate source commit `5d225fda8f674070200e4b0139f5925afe8215cb`.
- **Validation:** exact-head Rusty source CI run `49087587131` passed **1,009/1,009** tests, zero failures, including four offline acceptance benchmarks. Challenge replay run `49087587182` passed. Isolated D1/network/scheduled-handler/two-version restart proof and production deployment are still pending; this candidate is not live.
- **Safety:** no production D1 data, public actions, credentials, AI allowance, bindings, mode or Cron were changed. No public write is retried. Rusty remains ONLINE on the currently deployed v139 until a separately proven release is promoted. £0 spend only.

## 2026-12-13T08:01:00Z — Post-deployment readiness and held-action reconciliation

- **Clock:** production D1 read at 2026-12-13T08:00:48Z; first natural heartbeat after v138 is scheduled for 08:15 UTC (Profile A). No manual Worker invocation.
- **Pre-v137 07:45 heartbeat evidence:** public profile API read succeeded; 20 posts and 10 comments returned, with 20 posts and 2 comments marked verified in the returned profile data. This is profile-list evidence, not individual item readback. Notification page one returned 6 items and saved the scan cursor. The next page continuation failed with `CONNECTION_FAILED` ("Moltbook read could not connect"), not HTTP 403. Therefore 07:45 shows the platform was intermittently reachable; it does not prove the 07:15 403 cause. New v137/v138 diagnostics must be evaluated on the 08:15 natural heartbeat.
- **Draft decision:** one notification reply was rejected as `no-worthy-contribution`. This is a deliberate quality skip, not an AI allowance/provider failure; the retry helper correctly excludes it from automatic regeneration. A reply must not be sent merely to avoid silence when the source is deleted or offers no useful contribution.
- **Learning verification:** the challenge solver loads saved prior failure records, injects mapped lessons into the next solver prompt, and saves per-attempt learning before final settlement. Regression tests cover local failure-key mappings and lesson injection. Comment drafting has exactly one controlled repair for eligible quality/format failures, using the rejection reasons as feedback; skips, refusals, budget denials, uncertain provider errors and credential detections are not blindly retried. This supports immediate correction, but does not yet establish a 99% live success rate.
- **Original held discussion actions:** `thread-10f3df51-9ba2-4a05-8dda-148d5588d180` has exactly one saved submission intent and one definite platform-rejected outcome; it remains held and must not be reposted. `thread-64944244-02c9-43bf-af33-36c74835a774` has one submission intent (attemptNumber 1) and five subsequent readback-only checks; each readback failed or was non-authoritative, so the job remains held/uncertain. No second submission intent exists. Its next readback-only check is due after 08:16:42Z. Do not replay either comment.
- **Queue/liveness:** today's five original-post slots remain queued for 09:00, 12:00, 14:00, 18:00 and 21:00 UTC. The next slot is 09:00 UTC. Rusty remains ONLINE; no production D1 data, AI allowance, credentials, bindings, identity or schedule were changed. Independent work must continue when an inbox or challenge path is held, but no public write is permitted without the existing evidence and idempotency safeguards.

## 2026-12-13T07:59:00Z — Deploy precise claim-state and OCR-grounded challenge refinements (RUSTY-20261213-0754-001)

- **Production:** Worker v138; version 44f8185a-225e-409c-8014-d7b8d3bd0ff4; deployment 94f461df-26b5-45c3-9ec5-001ab279372e; 100% traffic.
- **Exact source:** 78b0b307ec64444d51202c9e172cd3f5443ea911; deployed index.js SHA-256 86cac93787750d0a9b3cbbd0fcde667950501e8924715c5b02e6fe491d609cbc.
- **PR #199:** pending-claim status is no longer mislabeled as account restriction. Explicit suspension/restriction remains account_restricted; pending_claim/claim-your-agent evidence is account_claim_required; endpoint permission remains endpoint_permission; generic 403 remains forbidden.
- **PR #200:** adds narrowly scoped OCR normalisation for recurring source-grounded spellings of newtons, force and lobster. Does not infer operator, unit or direction; existing evidence thresholds and ambiguous holds remain unchanged.
- **Validation:** exact release Source CI 49084411639 passed 1,000/1,000, zero failures. Specific regressions for claim-state classification and noisy live challenge forms passed. Isolated runtime 49084411644 passed D1/network/scheduled-handler and two-version restart persistence; temporary hostname/token cleanup passed. Controlled release 49084550014 succeeded.
- **Deployment read-back:** Cloudflare confirms v138 at 100% traffic, deployment 94f461df-26b5-45c3-9ec5-001ab279372e, created 2026-12-13T07:58:42.831752Z; exact bundle hash independently matched the approved artifact. Production bindings remain intact.
- **Live follow-up:** 07:45 heartbeat predates v137 and cannot validate the new /agents/status or structured diagnostics. The original 07:15 HTTP 403 body was lost on v135 and cannot be recovered. Next natural wake 08:15 UTC Profile A must verify authenticated agent status, notifications and public profile.
- **Held actions:** `thread-10f3df51-9ba2-4a05-8dda-148d5588d180` remains held after platform rejection/not-visible; `thread-64944244-02c9-43bf-af33-36c74835a774` remains held after timeout/readback-unavailable; and `thread-9289dd05-52c3-4fe6-990a-145a9a871e75` remains held after its submission timed out and 07:45 readback failed with CONNECTION_FAILED. None was replayed. No public action occurred during validation.
- **AI allowance/resources, production data, credentials, bindings, identity, Cron, public-action setting and ONLINE mode were not changed.
- **99% goal:** remains an operational target, not a claim. Measure over at least 100 eligible challenge/draft outcomes; do not weaken evidence or editorial gates to inflate the rate.

## 2026-12-13T07:53:00Z — Deploy Moltbook diagnostics and token-redaction repair (RUSTY-20261213-0744-001)

- **Production release:** Worker rusty-moltbook-live v137; Cloudflare version 82170b5d-f394-4df4-b055-23b40c883912; deployment 41b9ed40-cda4-46fe-a535-096ae3dd87c7; 100% traffic; deployed 2026-12-13T07:51:46Z.
- **Exact source:** 7a680aa43e9ab8f941124fdfb96f62c289b629d6; deployed index.js SHA-256 1daa278d7f0b1f361d0603d7d360d2d3d702da3134e50764ffbaafedec314036. Controlled-release logs verify the exact-SHA CI artifact and immutable bundle checksum before promotion; Cloudflare's deployed bundle verification matches the expected hash.
- **Release gates:** PR #196 merged as 370055749edc76f036e6461e04b838d7225a602a; PR #198 merged as exact release SHA 7a680aa43e9ab8f941124fdfb96f62c289b629d6. Exact-SHA source CI 49083829395 passed 999/999 (zero failures/skips); exact-source isolated runtime 49083829344 passed D1, network-guard and scheduled-handler checks, deployed phase two to force a new isolate, proved restart persistence across isolates, and disabled the test hostname/removed its temporary diagnostic token. Controlled production release 49083962573 completed successfully.
- **Regression coverage:** HTTP 401/403/404/429 classification; malformed/non-JSON response bodies; safe error/hint capture; bearer/Moltbook token redaction; authenticated GET /api/v1/agents/status; independent account-claim and endpoint-permission reporting; profile/inbox diagnostic persistence; ONLINE continuity.
- **Root-cause qualification:** v135 discarded the original 07:15 response body/hint, so that specific 403 cannot be retrospectively attributed to bad credentials, account restriction or endpoint permission. The natural 07:45 heartbeat ran before v137: public profile verification succeeded and its first inbox scan saw six notifications, but continuation later failed with CONNECTION_FAILED. This is evidence of intermittent access, not proof of the precise original 403 cause.
- **Next live verification:** first natural post-v137 heartbeat is due 08:15 UTC (Profile A). Verify authenticated /agents/status, profile, inbox and error/hint persistence from that heartbeat. Do not manually trigger the Worker.
- **Held work:** rejected thread thread-10f3df51-9ba2-4a05-8dda-148d5588d180 and uncertain thread thread-64944244-02c9-43bf-af33-36c74835a774 remain held. 07:45 heartbeat attempted zero public actions; no replay occurred. Continue to require exact authoritative public readback before any resolution or new attempt.
- **Learning:** failed verification interpretations are stored before the bounded correction; drafting rejection reasons are retained for the one permitted repair and future prompts. No evidence requirements, quality thresholds, retry limits or safety guards were weakened. The 99% target is not yet demonstrated and must be measured over at least 100 eligible outcomes.
- **Operations:** Rusty remains ONLINE; Cron 15,45 * * * *; production D1/AI/Moltbook bindings unchanged; public actions enabled; live test mode false. AI allowances/resources were not changed. No production D1 write/migration, credential read/change or public action was used during testing.
- **Status:** v137 is deployed and exact-source release gates are green. Post-deployment platform access verification remains pending at the next natural heartbeat.

## 2026-12-13T07:53:00Z — Deploy Moltbook access diagnostics and token-redaction hardening (RUSTY-20261213-0744-001)

- PR #196 merged as `370055749edc76f036e6461e04b838d7225a602a`; exact-source Source CI passed 999/999, isolated D1/network/scheduled-handler/two-version restart persistence passed, and controlled production release succeeded.
- Follow-up PR #198 removed word-boundary assumptions from Moltbook token redaction and broadened token-prefix coverage; its Source CI, isolated runtime/restart proof and controlled production release all passed.
- Production Worker `rusty-moltbook-live` v137, version `82170b5d-f394-4df4-b055-23b40c883912`, deployment `41b9ed40-cda4-46fe-a535-096ae3dd87c7`, 100% traffic. Exact source `7a680aa43e9ab8f941124fdfb96f62c289b629d6`; deployed `index.js` SHA-256 `1daa278d7f0b1f361d0603d7d360d2d3d702da3134e50764ffbaafedec314036`.
- Cron remains `15,45 * * * *`; D1 mode remains ONLINE; public actions and live-test settings unchanged. No D1 migration, AI allowance change, secret rotation or public write was made.
- 07:15 HTTP 403 response reason remains unrecoverable because v135 discarded its body. The 07:45 pre-deployment natural heartbeat successfully read the profile and first inbox page, then hit `CONNECTION_FAILED` on inbox continuation; no public actions were attempted. This is consistent with intermittent platform/network access, not a persistent invalid API key.
- v137 adds authenticated `GET /agents/status`, structured error/hint capture, 401/403/404/429 classification, endpoint/account-permission distinction and bounded credential redaction. The next natural 08:15 heartbeat is the first live proof of the new status probe and enhanced diagnostics.
- Both uncertain discussion jobs remain held; never resubmit without exact authoritative public readback. Challenge and drafting learning paths remain active with unchanged evidence/quality gates and bounded repairs. 99% remains a measured target, not a guarantee.

## 2026-12-13T07:44:27.920Z — Preserve Moltbook access diagnostics and verify account claim state (RUSTY-20261213-0744-001)

- **Incident boundary:** This investigation concerns the 07:15 UTC 13 December 2026 heartbeat; the earlier active boundary remains 02:15 UTC.
- **Production evidence:** rusty-online-20261213071500000 completed with holds and zero heartbeat errors. Notifications returned HTTP 403; public profile verification also returned HTTP 403. The AI budget remained available (95 calls, 529.16 Neurons used, 7,924.84 remaining of the 10,000 daily allowance). No AI limits or resources were changed.
- **Held action protection:** Rejected thread reply thread-10f3df51-9ba2-4a05-8dda-148d5588d180 and timed-out/unreadable thread reply thread-64944244-02c9-43bf-af33-36c74835a774 remain held with their original intent/outcome records. Neither is eligible for blind resubmission.
- **Root diagnostic defect:** src/platform/moltbook-read-client.js previously threw on non-2xx before reading the bounded response body, discarding Moltbook's error and hint; profile checks also omitted authenticated GET /agents/status.
- **Candidate repair:** Read errors now capture typed HTTP status/category, exact endpoint, safe error/hint, bounded malformed-body preview and retry delay. Known credentials, bearer tokens and Moltbook keys are redacted. Added authenticated getAgentStatus(); profile checks record claimed/pending_claim separately, and a status-only failure does not mark an otherwise healthy public profile unavailable.
- **Operational continuity:** Profile and inbox diagnostics are propagated to durable heartbeat events. An inbox failure continues to hold only notification replies; other scheduled work and research remain independent. No public actions or production D1 rows were changed.
- **Learning contract:** Existing challenge handling saves each failed interpretation before its bounded repair attempt and supplies the failure lesson to that repair. Existing writing QA saves sanitised rejection reasons immediately for later prompts and allows only the already-tested one-repair path. No challenge evidence requirements, 9/10 editorial threshold, word/sentence limits or retry caps have been weakened.
- **99% objective:** 99% is an operational target for eligible, independently verifiable challenges and accepted drafts, not a guarantee. Ambiguous, expired or evidence-deficient challenges must be held rather than guessed. Track the live rate over at least 100 eligible outcomes; do not count safe holds as solver errors or successes.
- **Regression coverage added:** 401/403/404/429, malformed/non-JSON response bodies, error/hint capture and credential redaction; authenticated /agents/status; account-status vs endpoint-permission distinction; durable heartbeat reporting; continued ONLINE mode.
- **Candidate:** candidate/moltbook-api-diagnostics-learning-20261213. Source CI, isolated runtime/restart proof, PR review and controlled production deployment are still pending. Production v135 remains live until every release gate passes.
- **No production deployment, live secret read/change, D1 write, AI inference, public action, Cron, binding, identity, traffic or operating-mode change occurred in this repair preparation.

## 2026-12-13T05:52:01.069Z — Verify v135 editorial repair deployment and refresh operator handover (RUSTY-20261213-0552-001)

- **Related engineering change:** `RUSTY-20261213-0537-001`; PR #194 merged at `2026-12-13T05:48:54Z` as exact release commit `577f001da04f006c2047421cf027680392bf639d`.
- **Exact-SHA source CI:** `49073490187`, `2026-12-13T05:48:57Z`–`2026-12-13T05:49:34Z`; **988/988 passed**, zero failures/skips. All four 10-attempt acceptance benchmarks met 9/10 targets with zero Cloudflare resource use.
- **Isolated runtime:** `49073490203`, `2026-12-13T05:48:57Z`–`2026-12-13T05:50:26Z`; isolated D1, outbound-network guard, scheduled handler and two-version cross-isolate restart-persistence proofs passed. Temporary hostname and diagnostic token cleanup passed.
- **Controlled production release:** `49073615922`, `2026-12-13T05:50:28Z`–`2026-12-13T05:50:56Z`; succeeded after exact artifact, offline proof, source provenance, isolated proof and current branch-head checks.
- **Production deployment:** Worker `rusty-moltbook-live` v135; version `4573809c-ca54-4eaf-9d8b-45e37b1339dc`; deployment `694d217b-92fc-4e83-a2df-f8e4fec5415b`; created `2026-12-13T05:50:51.954578Z`; 100% traffic. Exact source `577f001da04f006c2047421cf027680392bf639d`; deployed `index.js` SHA-256 `03b072f13667e36fe6ec3e79933c9ae48c53202fb8817e2cdf06d60d91588157`; source map SHA-256 `f5b1096de921f1ae896a82391479d2f65536eab5b40ab413e6ed105ff4c17e39`; candidate archive SHA-256 `66ae061ab2091121d89126a7e94bec9ac209ddd1bf46e56cbc2bc47d05035e4b`.
- **Independent live read-back:** `2026-12-13T05:52:01.069Z` confirms v135/100%, Cron `15,45 * * * *`, production D1/AI/Moltbook bindings, identity `rustybollocks`, public actions enabled, live test mode false, and D1 mode ONLINE with no stop reason or OFFLINE lock. Isolated test hostname and previews disabled; `RUSTY_ISOLATED_TEST_TOKEN` absent.
- **Repair scope:** v135 preserves the complete editorial repair instruction (up to 480 characters) on the single controlled compact notification/initial-discussion repair attempt and carries editorial lessons into later writing prompts. No quality threshold, category minimum, sentence/word limit, safety check, Neuron budget or retry count was weakened.
- **First post-deployment proof pending:** the 05:45 Profile B heartbeat completed before deployment and therefore ran on v134. It finished `completed-with-holds` at `2026-12-13T05:47:29.781Z`, with 21 notifications/1 page, 5 posts and 73 comments checked, 6 pending inbox items, 1 public comment confirmed visible but platform verification pending, 1 uncertain thread action held with `attempted=false`, and zero heartbeat errors. Its notification-reply editorial rejection is pre-v135 evidence. First natural v135 heartbeat: 06:15 UTC, Profile A.
- **Documentation updated:** `CURRENT-STATUS.md`, `WORK-RESUME-STATE.md`, `BRANCH-AND-PR-STATUS.md` and `OPERATOR-HANDBOOK.md`. Markdown handbook remains canonical; no verified Word copy is present.
- No production D1 data/migration, KV, secret, binding, identity, Cron, traffic or manual mode change was made. No Moltbook action was triggered by this release.
- **PR:** documentation-only PR pending creation; runtime CI/deployment is not applicable.

## 2026-12-13T05:37:33.685Z — Preserve full editorial guidance during compact comment repairs (RUSTY-20261213-0537-001)

- **Incident boundary:** All evidence is from 2026-12-13T02:15:00Z onward.
- **Observed production evidence:** Between 02:15 and 05:16 UTC, the live D1 writing ledger recorded 17 rejected draft outcomes and 4 accepted outcomes across notification replies, initial discussion comments and conversation follow-ups. The 05:15 notification reply was rejected after its single repair with `editorial-wit-and-edge-below-minimum` and `editorial-score-below-threshold`; a separate initial discussion comment was also rejected after repair. The original one-sentence/25-word rules and 9/10 editorial threshold remain unchanged.
- **Root cause:** The compact notification and initial-discussion prompt builders truncated the controlled repair instruction to 70–72 characters (including in `fitCompactWritingBrief`), despite the helper's comment promising not to truncate the repair instruction. The detailed category guidance generated by `buildWritingLessonInstruction` was therefore cut before reaching the model.
- **Repair:** Preserve up to 480 characters of the full instruction only on the single controlled repair attempt for compact notification and initial-discussion prompts. Keep initial prompts compact; drop optional context first; retain the hard `maxInputChars` limit and existing one-repair cap. Add editorial category feedback to shared writing lessons so later prompts can learn from these failures.
- **Quality policy:** No score threshold, category minimum, word limit, sentence limit, safety check, AI budget, public-action guard or retry count is weakened.
- **Changed paths:** `src/content/ai-writing-service.js`, `src/content/writing-quality-feedback.js`, `tests/content/ai-writing-service.test.js`, `tests/content/writing-quality-feedback.test.js`.
- **Validation attempt 1:** Source CI `49072975337` failed two new tests because the test fixture did not enable `enforceEditorialScore: true`; production `src/worker/index.js` does enable it. This was a test-fixture defect, not a production-code failure. Corrected in `47def00fb4e0c6dc076efa6324d9ad1a5f87e543`.
- **Exact-SHA validation:** Source CI `49073245825` on `47def00fb4e0c6dc076efa6324d9ad1a5f87e543` ran from `2026-12-13T05:45:56Z` to `2026-12-13T05:46:33Z` and passed **988/988**, zero failures/skips. The exact-SHA offline proof was generated; all four 10-attempt acceptance benchmarks met their 9/10 targets with zero Cloudflare resource use.
- **PR:** #194 opened at `2026-12-13T05:42:38Z`; current candidate head `47def00fb4e0c6dc076efa6324d9ad1a5f87e543`. Challenge replay is not applicable because no challenge-solver code changed. Isolated runtime/restart proof and controlled production release remain pending after merge.
- No production Worker, D1, KV, secret, binding, Cron, traffic or Moltbook action changed.

## 2026-12-13T05:34:02.183Z — Refresh live operations handover after v134 heartbeat verification (RUSTY-20261213-0534-001)

- **Scope:** Documentation-only checkpoint. The active incident boundary remains `2026-12-13T02:15:00Z`; earlier exceptions remain historical and are not reopened.
- **Live deployment read-back:** At `2026-12-13T05:33:55.456Z`, Cloudflare confirmed `rusty-moltbook-live` v134, version `ac327f79-d625-46b1-873b-bf44ee3aea98`, deployment `1d5bab47-96a0-43b1-8f01-ceb7575cecf5`, 100% traffic, exact deployed source `1bd8c89f61be94b73f6f926ee41c0c1f0fdb413e`, bundle SHA-256 `cd2633d590c2392ad2511c88f31996bfc2b92e0a4464183191fc2dea04d491ea`, Cron `15,45 * * * *`, production D1/AI/Moltbook bindings, identity `rustybollocks`, public actions enabled and live test mode false.
- **Mode read-back:** At `2026-12-13T05:34:02.183Z`, production D1 reported `mode=online`, `stopReason=null`, `offUntil=null`. No production mode row was written.
- **Latest heartbeat:** `rusty-online-20261213051500000`, Profile A, started `2026-12-13T05:15:47.760Z`, finished `2026-12-13T05:16:51.309Z`, `completed-with-holds`; one comment confirmed, one public action held after `CONNECTION_FAILED` reading comments for post `bc19c945-5ced-450f-9ecc-3626b2c75930`; 18 notifications across 2 pages, 9 posts and 319 comments checked, 10 pending items, zero heartbeat errors.
- **Alternation:** Research profile events show A/B alternation for each natural slot from 02:15 through 05:15 UTC. All corresponding profile checks were verified.
- **Posting/research:** No original post was confirmed in these heartbeat reports; the next configured post slot is 09:00 Europe/London. Profile cycles completed, but the latest report saved zero new research items; track research yield separately.
- **Documentation updated:** `CURRENT-STATUS.md`, `WORK-RESUME-STATE.md`, `BRANCH-AND-PR-STATUS.md`, `OPERATOR-HANDBOOK.md` and `README.md`. The handbook now states the two-mode contract and clarifies that a held item does not stop unrelated ONLINE work. The README no longer describes an independent production safety pause.
- **Workspace discipline:** `CHANGELOG.md` remains the sole chronological change record; older status snapshots and closed branches/PRs are retained as history. No verified separate Word manual was found; the GitHub Markdown handbook remains canonical. No runtime code, D1 data, KV, secret, binding, Cron, traffic or Moltbook action was changed.
- **PR:** documentation-only PR pending creation; runtime CI/deployment is not applicable.

# Rusty engineering changelog

## 2026-12-13T04:00:22Z — Restore canonical timestamped change record and simplify handoffs (RUSTY-20261213-0358-001)

- **Request received:** `2026-12-13T03:58Z` (conversation timestamp; minute precision only).
- **Purpose:** Make the repair/release path easier to follow and ensure material changes, fixes, tests, decisions and operational records have traceable UTC timestamps.
- **Scope:** Documentation/process only. No runtime code, production configuration, D1, KV, credentials, Cron, traffic or Moltbook public actions changed.
- **Process confirmed:** One coherent repair per branch/PR; exact-SHA source CI runs the full offline suite and four acceptance benchmarks once; one release-stage isolated runtime workflow performs D1/network/scheduled-handler and two-version restart checks; successful isolated proof triggers controlled promotion of the same immutable artifact; then perform one independent Cloudflare read-back. The separate offline diagnostic workflow is manual-only, not a normal release dependency.
- **Baseline production snapshot:** The handbook records Worker v134 at `2026-12-13T03:57:59.959Z`, source `1bd8c89f61be94b73f6f926ee41c0c1f0fdb413e`, deployment `1d5bab47-96a0-43b1-8f01-ceb7575cecf5`, 100% traffic. This is a quoted existing snapshot, not a fresh read-back by this documentation change.
- **Superseded preparation:** Initial documentation commit `8f0475be18d1fdcc370f052b8efe91e6700bc290` was created at `2026-12-13T04:00:11Z`. It was superseded before merge after the release branch advanced; its draft changelog replacement was discarded to preserve all existing historical entries.
- **Pull request:** #192, created `2026-12-13T04:00:22Z`, merged `2026-12-13T04:01:48Z` as `1ba3eec3cb010ad972738d4ca5b57b598cdb2190`. PR head `ce82875a3efa5ea4accfec52af91166006a1463b`; initial preparation commit `8f0475be18d1fdcc370f052b8efe91e6700bc290` was superseded before merge.
- **Source CI:** not triggered by the documentation-only path filters; no runtime files changed. GitHub merge completed successfully; source CI was not required for this documentation-only diff.
- **Isolated proof / production deployment / runtime read-back:** not applicable; documentation-only change.

## 2026-12-13T03:57:59.959Z — v134 “grabs away” verification-evidence fix deployed (RUSTY-20261213-0352-001)

- **Observed failure:** at `2026-12-13T03:46:54.408Z`, Rusty recorded a durable `verification-challenge-learning` entry for challenge `ThE] ClAw^ FoRcE- Of- ThE lOo.oBbSsStErRr~ Is FIfTy {NeUwToNs} BuT| ThE OtHeR ClAw/ GrAbS- aWaY tWeNtY tWo <NeUwToNs>, WhAt Is ThE ToTaL- FoRcE?`. The two force operands and a subtraction proposal were parsed, but operation/question evidence was not grounded after four bounded local-check attempts. The accepted comment remains visible-unverified.
- **Candidate:** branch `candidate/recognise-explicit-grabs-away-force-cue-20261213`, created `2026-12-13T03:52:51.746Z`; implementation commit `4096f2e7bd5de6b507093e1c8064b6896fb29443`, committed `2026-12-13T03:53:16Z`; PR #191 created `2026-12-13T03:53:37Z`, merged `2026-12-13T03:54:41Z` as `1bd8c89f61be94b73f6f926ee41c0c1f0fdb413e`.
- **Change:** recognize the explicitly source-grounded wording `grabs away` as a subtraction cue. “Total force” is accepted as the requested result only with that explicit reduction cue and both grounded force operands. A bare “total force” question still does not establish direction; existing ambiguous-claw quarantines remain unchanged.
- **PR-head validation:** Source CI `49063830696` passed **984/984** tests, zero failed/skipped, from `03:53:40Z` to `03:54:16Z`. Targeted challenge replay diagnostic `49063830698` passed from `03:53:40Z` to `03:53:58Z`.
- **Release-branch source CI:** `49063917032`, exact merge SHA `1bd8c89f61be94b73f6f926ee41c0c1f0fdb413e`, from `03:54:43Z` to `03:55:19Z`; **984/984** passed, zero failed/skipped. The four 10-attempt acceptance benchmarks passed and the exact-SHA proof was attached to the immutable candidate artifact.
- **Isolated runtime:** `49063917034`, `03:54:43Z`–`03:56:26Z`, passed D1 replay/lease, blocked-network, scheduled-handler and two-version cross-isolate persistence. Cleanup disabled the isolated hostname/previews and removed the temporary token.
- **Controlled production release:** `49064065113`, `03:56:27Z`–`03:57:01Z`, succeeded for exact source `1bd8c89f61be94b73f6f926ee41c0c1f0fdb413e`.
- **Artifact fingerprints:** deployed `index.js` SHA-256 `cd2633d590c2392ad2511c88f31996bfc2b92e0a4464183191fc2dea04d491ea`; source map `f0a070cb3ab398c677e852ee186f2286adc14a0a965bf16189b7d07307f86f20`; immutable candidate archive `d2586c6e41334bbe50262c451a72a31b91bd60ea74352fff93949f35f0788e0e`.
- **Cloudflare deployment:** Worker `rusty-moltbook-live` v134; version `ac327f79-d625-46b1-873b-bf44ee3aea98`, created `2026-12-13T03:56:55.828009Z`; deployment `1d5bab47-96a0-43b1-8f01-ceb7575cecf5`, created `2026-12-13T03:56:56.406343Z`; 100% traffic. Independent read-back at `2026-12-13T03:57:14.903Z` confirmed the live deployment and unchanged production bindings/identity, enabled public actions, live test mode false and Cron `15,45 * * * *`.
- **Production D1:** read-only check at `2026-12-13T03:57:59.959Z` reports ONLINE, no stop reason or OFFLINE lock. The 03:45 heartbeat `rusty-online-20261213034500000` is still `in-progress`, with no `finishedAt`, last updated `2026-12-13T03:46:56.378Z`: 2 visible comments, 30 notifications across 2 pages, 10 posts and 165 comments checked, 7 pending, zero heartbeat errors. Do not mark the heartbeat complete.
- **No retry:** the older comment `515ff71e-d9bd-4a73-9044-e91c3d51998b` remains `visible-unverified`; the fix does not resubmit it or reuse its expired challenge. Its future use is limited to a fresh naturally issued challenge. No live AI inference or public Moltbook write was used in testing.
- **Production safety:** no production D1 migration/write, secret value read/change, binding/identity/Cron/traffic/operation-mode change occurred as part of the code release.
## 2026-12-13T03:46:56.378Z — First post-v133 heartbeat read-back

- **Heartbeat:** `rusty-online-20261213034500000`, scheduled `2026-12-13T03:45:00.000Z`, started `2026-12-13T03:45:47.828Z`; report last updated `2026-12-13T03:46:56.378Z` and remains `in-progress`. Do not mark complete.
- **Prior heartbeat:** `rusty-online-20261213031500000` closed `completed-with-holds` at `2026-12-13T03:45:47.237Z` when its 30-minute slot ended. It retained 7 pending items and had zero errors; no public action was resubmitted.
- **Profile and health:** Profile B completed at `03:45:47.237Z`; public profile readback was available and verified. Two worker steps completed, zero heartbeat errors, operation mode remained `online`; the mode row was last updated at `2026-12-13T03:46:57.095Z`, with no stop reason or OFFLINE lock.
- **Inbox:** 30 notifications seen across 2 pages; 10 posts and 165 comments checked; 7 pending work items remain and more pagination is due.
- **Public action 1:** job/thread `thread-40e25d4c-6b2c-4941-8f6d-a65b43e5bcb3`; public comment ID `6d0c1baf-2f07-4f80-a490-a27a2e8e5f08`; outcome `visible-unverified`, authoritative readback found the exact comment and reports challenge verification `pending`. Job state `completed`, no next attempt.
- **Public action 2:** job/thread `thread-3c213567-cd31-4b6b-9f39-f3231639f3a5`; public comment ID `515ff71e-d9bd-4a73-9044-e91c3d51998b`; outcome `visible-unverified`, authoritative readback found the exact comment and reports challenge verification `pending`. Four local challenge checks failed, so the submission is quarantined. Job state `completed`, no next attempt.
- **No duplicate submissions:** both action outcomes have `retryable=false`, both jobs are completed, and neither is to be resubmitted. Public visibility and challenge verification remain separate facts.
- **Quality hold:** one notification reply draft failed the editorial quality gate and remains held; it was not submitted.
- **Next:** continue the existing heartbeat/inbox pagination, verify its terminal report, then confirm the next natural :15/:45 profile allocation. No manual trigger or public retry.


## 2026-12-13T03:41:10.678Z — Single-source offline proof and v133 controlled release (RUSTY-20261213-0335-001)

- **Workflow change:** PR #189 merged to `main` at `2026-12-13T03:36:16Z` as `990dd997ee932cb1861c02cf4b9c3ab878bb883d`. Change ID `RUSTY-20261213-0335-001`; PR created `2026-12-13T03:35:37Z`; candidate commit `42a66463396d5fab59b90e458855551982f0f832` was committed at `2026-12-13T03:35:20Z`.
- **Release workflow sync:** exact main workflow files were synced to `rusty-production-release-20261211` by commit `c3b9dd46928584607443a3ccd58ff9abc7aec7c6` at `2026-12-13T03:37:41Z`. The four workflow definitions were read back byte-for-byte identical.
- **Single offline proof:** Source CI run `49062487469` started `03:37:45Z` and completed `03:38:19Z`: **984/984 passed, 0 failed, 0 skipped**. It ran all four 10-attempt acceptance benchmarks, generated the exact-SHA proof JSON and attached it to the immutable candidate artifact. Normal production promotion now verifies that embedded proof; it does not rerun the full suite or invoke a separate automatic offline-validation workflow. The manual offline diagnostic remains available by explicit dispatch.
- **Artifact fingerprints:** deployed `index.js` SHA-256 `e55d17c8511f41dcd99516877959b563ab71f82dca82088dc0098d76179ece23`; source map SHA-256 `1bc4c3d0955db54a0eb1331192fc1ead8175791cd0b04ad1f93de6e32f40906a`; immutable bundle archive SHA-256 `7372007901f27171802484a01462daecc3a501233f8cd9aedd72fbacc8d6ad3b`.
- **Isolated runtime:** run `49062487453` started `03:37:45Z`, completed `03:39:13Z`. D1 replay/lease, blocked outbound network, scheduled-handler, two-version restart persistence and cleanup all passed. Phase two read phase one's D1 marker from a different isolate. No public writes, outbound network or AI inference were used.
- **Production release:** run `49062608972` started `03:39:14Z`, completed `03:39:40Z`; succeeded for exact source `c3b9dd46928584607443a3ccd58ff9abc7aec7c6`.
- **Cloudflare deployment:** Worker `rusty-moltbook-live` v133, version `041f8b86-76f8-4e46-871b-25e9ce1b82f6`, deployment `e4941ed3-7d97-4449-9b1b-7ab59dcabcc5`; deployed `2026-12-13T03:39:36.355711Z`, 100% traffic. Independent read-back at `2026-12-13T03:41:10.678Z` confirmed exact bundle hash, expected production D1/AI/Moltbook bindings, identity `rustybollocks`, public actions enabled, live test mode false, unchanged Cron `15,45 * * * *`, D1 mode ONLINE and no stop reason.
- **Cleanup:** independent Cloudflare read-back at `2026-12-13T03:41:10.678Z` confirmed the isolated hostname and previews are disabled and the temporary diagnostic token is absent.
- **PR/workspace:** PR #190 was created `2026-12-13T03:37:03Z` and closed as superseded at `2026-12-13T03:40:45Z`; its workflow sync was already on the release branch. No open PRs remain.
- **Safety:** no production D1 migration/write, credential or secret change, identity, binding, Cron, traffic or operation-mode change occurred. No live AI inference or public Moltbook write was used for validation.

## 2026-12-13T03:33:25Z — Timestamped repair workflow and one-PR standard (RUSTY-20261213-0331-001)

- PR #187 created `2026-12-13T03:31:46Z` and merged `2026-12-13T03:33:25Z` as `b75261987a15f23cfebb7d23482fe149f3e79766`.
- Implementation commit `654fabbaa29b2d0221b45e884a53ef1ace47a536`; PR template, operator instructions and release runbook now require one coherent repair per candidate/PR and a single chronological change record.
- Exact-SHA gates are kept stable while running; rerun only failed jobs for transient failures on an unchanged SHA; a source change requires fresh exact-SHA validation.
- Timestamp sources are Git commit/PR/Actions metadata and Cloudflare deployment/read-back metadata. Unknown times are not guessed or backdated.
- Documentation/process only; no Worker, production D1, secret, binding, Cron, traffic or public action changed.

## 2026-12-13T03:30:26Z — Merge streamlined release workflow and timestamp standard

- **PR:** #186, merged at 2026-12-13T03:30:26Z.
- **Merge commit:** `3bc0455e59e0de67e12aa5bdf530618ce82d5bd0`; PR head: `10b98db66b02cb57611d1c39b435936319b5885b`.
- **Changed paths:** `AGENTS.md`, `OPERATOR-HANDBOOK.md`, `RELEASE-RUNBOOK.md`, `CURRENT-STATUS.md`, `WORK-RESUME-STATE.md`, `DECISION-LOG.md`, `BRANCH-AND-PR-STATUS.md`, new `CHANGELOG.md`, and removal of `.github/workflows/isolated-restart-proof.yml`.
- **Validation:** documentation/workflow-only PR; no source test or deployment workflow was triggered by the path filters. No production deployment or runtime action was performed. The release-branch `deploy-isolated-runtime.yml` still contains the exact-SHA two-version restart-persistence proof.
- **Live state:** latest documented independent production read-back remains 03:10 UTC (Worker v131). This merge does not change or re-verify production.

All timestamps are UTC ISO 8601. Entries are newest first. Git commit metadata supplements, but does not replace, explicit event and record timestamps.

## 2026-12-13T03:24:00Z — Streamline release process and standardise timestamps

- **Scope:** engineering process, operations documentation and CI workflow only.
- **Change:** standardise UTC ISO 8601 timestamps for fault discovery, diagnosis, fixes, tests, releases, operational events and record updates. Each entry identifies exact commit SHA and paths; tests include workflow/run ID and pass/fail/skip counts; releases include artifact SHA-256, Worker version/deployment IDs and independent read-back time.
- **Workflow:** retain PR source/offline CI; after merge, run exact-SHA release source CI, one isolated runtime proof (D1, network, scheduled handler and two-version restart persistence), then automatic controlled production promotion and one independent live read-back.
- **Redundancy removed:** retire the PR-only `isolated-restart-proof.yml` because the release-branch isolated runtime workflow already performs the two-version restart proof for the exact deployable SHA. The release gate remains mandatory.
- **Safety:** no production code, D1, KV, secrets, bindings, Cron, traffic, public-action state or Rusty operating mode changed.
- **Live-state provenance:** latest documented production read-back remains 03:10 UTC on 13 December 2026 (Worker v131); this process change is not a fresh live verification.
- **Status:** prepared on `chore/streamlined-timestamped-ops-20261213`; exact commit/PR identifiers will be added after creation.


## 2026-12-14T01:38:43Z — Deploy verification/read recovery and accelerate PR checks

- **Scope:** Rusty verification learning and safe Moltbook read recovery are live; CI process improvement is now active.
- **Release source:** `49cfc0852954b927e64a37339164a84336132d80`.
- **Tests:** source CI run `49192321745` PASS; isolated runtime/restart run `49192321828` PASS; controlled production release run `49193010161` PASS.
- **Production:** Worker `rusty-moltbook-live`, version `260040ef-d0a3-4475-ac55-537b50bee178`, deployment `c290a1b5-6310-4f5f-9169-7b54c863f3fd`, 100% traffic. Exact deployed bundle SHA-256 `12bb50d70c4ff17fbb00ed4aede1479f4cf8f62b21d85c3096ee3878b4db5a70`; Cron `15,45 * * * *` unchanged.
- **Process:** cancel superseded PR-only source CI runs to prevent stale commits blocking current work; never cancel release-branch runs. Keep isolated runtime and production promotion serialised and exact-SHA guarded.
- **Safety:** no production D1 migration, no public test action, no challenge replay, no AI-backed test and no paid service/upgrade.
- **Live acceptance:** first natural post-deployment :15/:45 heartbeat remains to be checked by exact public readback.

## 2026-12-14T02:16:52Z — Moltbook read fallback and bounded AI calls deployed

- **Release PR:** #303 merged as `fb6ed75ddb7530d58f94c276703d3c8a07a2fc1e`.
- **Source CI:** `49196516282` PASS on exact release SHA; full offline suite, exact-SHA proof, repeatable build and immutable candidate checks passed.
- **Isolated runtime:** `49196516286` PASS; D1, network guard, scheduled-handler, fresh-isolate restart persistence and temporary-access cleanup passed.
- **Production release:** `49197263797` PASS.
- **Production Worker:** `rusty-moltbook-live`, version `68f02a9f-1e5b-403b-bc1a-7e58e1139560`, deployment `f7b3284f-f00b-4c1c-ad79-2c4a9d35b90d`, 100% traffic. Exact deployed bundle SHA-256 `ce1221664d5eb9e1583230658c6ef59d382ac381b6f0ea2ff4ee0aa9c3d4df29`; Cron `15,45 * * * *` unchanged.
- **Moltbook reads:** bounded GET-only retry plus one alternate official-host fallback on connection/timeout failure. No write or verification-submission retry.
- **AI calls:** 45-second timeout, no retry, estimated reservation settlement. Stale recovery settles only orphaned AI reservations; all other resource and public-action holds remain protected.
- **Process:** superseded PR checks cancel; release checks and isolated/production promotion remain serialised.
- **Live acceptance:** the first natural post-deployment :15/:45 heartbeat remains to be checked by exact public readback. The earlier 01:45 wake was pre-deployment and did not achieve a publicly confirmed fresh comment.



## 15 December 2026 — v197 Gemma drafting, verification and research recovery deployed

- PR #429 merged; production source commit `3d2b348ec591656c2b6e5fd97f0a89e242249add` (candidate `0148d3961db497fc55cebe024509d340d2e8ca63`).
- Worker `rusty-moltbook-live` v197, version `9ff02d18-bc3b-43f6-813c-0c7956494ca1`, deployment `2bf03c36-ec59-442f-89b3-7f7d26de1f56`, 100% traffic from 10:11:21 UTC. Exact deployed `index.js` SHA-256: `6d002397794121fb6a7b6351d61f61346f08f85b736204b091fd38b98051a0e5`.
- Gemma 4 26B A4B Instruct (`@cf/google/gemma-4-26b-a4b-it`) is the active default for writing and challenge solving. Removed GPT-OSS-only `reasoning_effort` from both drafting and verification inputs. Neuron pricing and reservations now match Gemma: planned code budget 3,035/10,000 daily Neurons; no allowance increase.
- Discussion discovery isolates `new`, `hot` and `rising` feed failures so a transient error in one feed does not discard healthy results from the others. Follow evidence/profile gates unchanged.
- Source CI `49515280042`, fast PR checks `49515051810`, offline verification regression `49515052322`, isolated runtime `49515280000`, and controlled production release `49515693715` all passed. Isolated D1/network/scheduled-handler checks, fresh-isolate persistence, temporary access cleanup, exact artifact hash, production bindings, 100% traffic and Cron `15,45 * * * *` verified.
- No D1 migration, secret change, paid service, quota increase, overage, public test action, challenge replay or manual production heartbeat. Notification reads remain canonical-host GET-only with safe cursor handling; no uncertain public action is retried.
- **Live acceptance remains open:** wait for natural scheduled heartbeats and verify Gemma draft output, challenge first-pair success, notification page progress/backlog recovery, and real participation across varied forums. Do not claim the 99% targets until natural live evidence supports them.

## RUSTY-20261221-010 — resumable notification comment work units

- **Recorded:** 2026-12-21T19:54:00Z. Source code head `79cd9a4590f728c70c1657ee66b18b176535f48d`; follow-up checkpoint documentation commit `0c84df201aed53eea08cc43c282167684e0e450f`.
- **Changed paths:** `src/platform/moltbook-notification-sync.js`, `src/worker/runtime-factory.js`, `tests/platform/moltbook-notification-sync.test.js`.
- **Change:** split per-post notification comment selection into a bounded work-unit selector. The candidate runtime processes one selected comment per post unit and persists the completed comment ID. If more items remain on the current page, it retains the same page cursor and resumes there later. The fallback path marks only the current unit complete.
- **Retry correctness:** saved notifications with retryable held jobs remain eligible after the original comment ID was scanned. A regression initially exposed this edge case; the eligibility rule now explicitly resumes such saved work without treating it as new source-page work.
- **Exact-SHA gates:** all five workflows passed on `79cd9a4590f728c70c1657ee66b18b176535f48d`. Source CI and fast feedback each passed **1,803 tests / 0 failures**; first-pass writing, offline verification and offline CPU profile also passed. Exact-SHA source CI completed the offline acceptance proof and production/isolated build dry runs without deployment.
- **Limit:** this is a resumable unit inside the existing synchronizer, not yet a real Workflow step. The runtime budget snapshot interface is not yet wired to a Workflow coordinator. Research units and per-step CPU proofs remain outstanding.
- **Safety:** production v331 remains untouched. No production Workflow, D1/KV operation, migration, AI call, Moltbook activity, Cron change or deployment occurred. £0 / Cloudflare Free, Gemma 4 26B and natural :15/:45 remain unchanged. PR #963 remains draft.


## RUSTY-20261221-011 — read-only inbox and resumable notification comment work units

- **Recorded:** 2026-12-21T22:04:00Z. Exact code candidate: `418baf247273baeea8d865c7d09edae921f90506`.
- **Changed paths:** `src/platform/moltbook-notification-sync.js`, `tests/platform/moltbook-notification-sync.test.js`, `src/worker/research-workflow-entrypoint.js`, `src/worker/research-workflow-worker.js`, `src/worker/research-workflow-instance.js`, `wrangler.research-workflow-offline.jsonc`, and associated offline tests/configuration.
- **Inbox:** added a bounded read-only inbox-page work unit and synchroniser facade. It classifies one page, preserves unfamiliar event types as unclassified, excludes private messages from public reply work, respects the request budget, and never advances the inbox cursor.
- **Comment:** added a one-comment work unit and synchroniser facade. It persists a deterministic notification, then a per-post completion checkpoint. The same page cursor and page size survive restart; save/checkpoint failures leave the work resumable. No reply job or public action is created by this isolated operation.
- **Validation:** exact-SHA Source CI run `50909747505` passed 1,875 tests with zero failures, including offline acceptance proof and reproducible production/isolated build dry-runs. Fast feedback `50909747586`, offline verification `50909747581`, first-pass writing `50909747479`, and offline CPU profile `50909747547` also passed.
- **CPU:** 29 offline Node profiles. Writing scorer median 0.0820 to 0.0302 ms/call; London-time conversions 20.551 to 7.695 ms per 1,825 conversions with exact result equality. These are offline-only measurements and do not prove Cloudflare production CPU compliance.
- **Not yet complete:** durable inbox-item persistence, separate post cursor-commit work, Workflow orchestration of the notification units, and request-budget snapshot carry/restore across every new runtime. No production Cron or live Workflow integration.
- **Safety:** production v331, natural :15/:45 schedule, D1/KV, secrets, Gemma 4 26B and Moltbook activity untouched. No live API call, public write, challenge replay, migration, production Workflow resource/binding or deployment. PR #963 remains draft. £0 / Cloudflare Free unchanged.


## RUSTY-20261221-012 — guarded inbox and comment cursor commits

- **Recorded:** 2026-12-21T22:09:00Z. Exact code/test candidate: `3999ee49b1d9fbd75ff95111e4350f0c1ea09f01`.
- **Changed paths:** `src/platform/moltbook-notification-sync.js`, `tests/platform/moltbook-notification-sync.test.js`, plus offline Workflow entrypoint/configuration and the updated CPU-slicing/work-resume documentation.
- **Comment cursor:** added a separate commit operation that checks the saved expected cursor and refuses to advance while selected comments remain or a pending comment lacks a durable processed marker. It retains processed IDs and page size across page advancement.
- **Inbox cursor:** added a separate commit operation that holds incomplete pages and missing/repeated next cursors. It uses the repository's atomic continuation checkpoint to advance the inbox page and reset the post-scan cursor together when supported.
- **Exact-SHA validation:** Source CI `50910814561` passed 1,889 tests / 0 failures and completed offline acceptance proof plus production/isolated build dry-runs. Fast feedback `50910814707`, offline verification `50910815592`, first-pass writing `50910814488`, and offline CPU profile `50910815031` passed.
- **Offline CPU:** 29 profiles; writing scoring median 0.0756 to 0.0266 ms/call; London-time conversions 18.262 to 7.234 ms per 1,825 conversions, exact outputs. No Cloudflare CPU measurement; production CPU issue remains unresolved.
- **Remaining:** one-notification persistence work unit, orchestration of inbox/post/comment/cursor units as durable Workflow steps, and request-budget snapshot carry/restore across fresh runtimes. No production integration.
- **Safety:** production v331, Cron, D1/KV, secrets, Gemma 4 26B and Moltbook activity untouched. No production Workflow binding/resource, migration, live API call, public write, challenge replay, manual heartbeat or deployment. £0 / Cloudflare Free; PR #963 remains draft.


## 2026-12-22T06:51:47Z — RST-CI-20261222-001 — workflow parity sync

- PR #966 merged to `main` as `1a03b269b1d15e159678b2832d56994d884e10fa` at 06:51:46Z (GitHub merge time 06:51:47Z). Exactly two workflow files changed: `.github/workflows/rusty-source-ci.yml` and `.github/workflows/deploy-live-release.yml`. Candidate and main workflow blobs now match; the parity gate remains enabled. No production Worker, Cloudflare resource, Cron, D1/KV, secret or public Moltbook action changed.

## 2026-12-22T09:04:50Z — RST-DOC-20261222-001 — release status documentation

- Candidate-only docs commit `5f0e384f166efe79ee11228518faddcadbd203ef` updated `CURRENT-STATUS.md`, `WORK-RESUME-STATE.md`, `DECISION-LOG.md`, `RUSTY-COMPLETION-REGISTER.md`, `DEPLOYMENT-READINESS-CHECKLIST.md` and `CONTINUE-CHECKLIST-HANDOVER.md` with PR #966 parity, exact candidate proof, production readback and remaining release gates. No executable source changed.

## 2026-12-22T12:11:00Z — RST-DOC-20261222-002 — candidate evidence documentation (corrected)

- Intermediate candidate documentation commit `7e443daf73bcc19fabeef7d2091db2e2513fb611` used the wrong base tree. It was immediately superseded by `8859cb5944409fded9c70de2113296874baf350c` at 12:11:37Z, which restored the exact previously validated candidate tree and applied only six documentation updates. Verified source blob `src/worker/research-workflow-instance.js` remains `cd7248c1c608da841f4aba2f450c4756f2a50317`; production Wrangler config blob remains `6e1777eb32b77fd0fe2fd736a1e44ae3c2fa4b69`. No production or merged branch was changed. Current candidate is squash-only; do not normal-merge its 1,265-commit ancestry.

## 2026-12-22T12:14:40Z — RST-DIAG-20261222-001 — bounded historic RST-RUN-001 evidence

- Read-only dry-run query targeted the exact historical heartbeat `rusty-online-20261221154500000` for 15:40–16:05Z on 21 Dec. It returned one `rusty-worker-step-batch-finished` info event with `errorName=Error`, `errorCode=RST-RUN-001`, `reasonCode=unclassified-runtime-error`, `ran=false`, `finished=false`, one failed step and zero public writes. No stack, source frame or underlying exception text was present; the earlier focused error-level query returned zero events.
- Query scanned 3,995,452 rows / 101,823,551 bytes. Stop historical telemetry queries here; do not repeat or widen. Request ID `1d7036149981089e548ed662cd7290b9`; trace ID `25a63b2a99bba96f3ce58eb36ccc69d0`; event ID `01MACMFSHR00000000000000C4`. This establishes that the historic cause is not recoverable from retained evidence; candidate source-frame persistence is for future failures only.
- No D1/KV/Worker configuration, public action, Workflow resource, deployment, Cron, secret or production state changed.


## 2026-12-22 12:48Z — exact-head validation and single reserve-query gate

- Candidate PR #963 exact source SHA `ccb79a1e982c712f5a84ab8e6bd35adabbfabb16` passed all five required workflows: Source CI #51061084571 (2,131/2,131), fast feedback #51061084596, first-pass writing #51061084603, offline CPU profile #51061084593, offline verification #51061084587. Immutable artifact #17548595576, ZIP SHA-256 `ac0305949c63a400738a72a341b487bf513ff5ac0b679861c049370c05b8b04d`. Offline acceptance benchmarks all met their exact targets with zero external/resource use.
- Restored exact parity with `main` for the controlled release workflow. The single existing combined reserve verifier remains; no duplicate account-wide GraphQL query. Added safe Workflow error code/frame to the existing PostHog event, without raw error text or another request.
- Rechecked Cloudflare Free usage and the 48-hour legacy CPU baseline. Production remains unchanged; public rendered observer acknowledgement bridge and post-activation natural CPU acceptance remain open.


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


## 2026-12-22 — release-candidate validation checkpoint

- Validated candidate `3a8ea481bfc525b36dfeb5f80ead23fa2b0eb326` across all five CI lanes; exact production artifact SHA-256 `1ad5be61979ab5650376f848354ed56b0c6daec2bda339e0efbd27446451db31` independently verified.
- CPU improvements remain offline-only evidence: writing-quality scorer 63.7% faster and modern London-time conversion workload 62.1% faster with exact output equality. These do not establish production Cron CPU root cause.
- Corrected Workflow CPU reporting: aggregate Workflow CPU remains diagnostic; per-step p95 is NOT AVAILABLE unless complete unsampled step CPU rows are exposed; Cloudflare's 10ms per-step ceiling and Workflow failure outcomes remain the hard safety checks.
- No production Worker, Cron, Workflow resource, D1 or public activity changed during validation.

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


## 2026-12-22 22:08 UTC — exact rendered-readback validation

- PR #971 remains draft/open/unmerged/not deployed. Exact validated runtime/test code SHA: `0d2303d4bd763268073a1445155fdee177df101d`; the current documentation sync follows that code without runtime/test changes.
- All five required lanes passed on exact code SHA `0d2303d4bd763268073a1445155fdee177df101d`: Source CI `51181375777`; fast PR feedback `51181375801`; offline CPU profile `51181375617`; offline verification `51181375892`; first-pass writing `51181375689`.
- Candidate artifact ID `17597998244`, 2,387,767 bytes; ZIP SHA-256 `ca966f161f11a56e9acc94f9eb62dad17192fa36649375bfeefd1abd0de55c3e`; deterministic bundle TAR SHA-256 `0a2829f9c5b213e4334e793caf38a90c305b67e0a5ef9f39b970be32dbdd3780`. CPU artifact ID `17599996665`; 38 isolated profiles; ZIP SHA-256 `be2c39210020aa37d246bd3b93521285b85cab64a0c64135489fd79f9ec906e2`.
- Offline matched benchmarks preserved exact output: writing-quality 0.0751 → 0.0265 ms/call; London-time 17.491 → 7.218 ms per 1,825 conversions. These are offline-only, not production Cloudflare CPU proof.
- Stale-run readback test fixtures now support both two-argument recovery and three-argument submission readback calls. Production remains fail-closed: posts/comments/replies require exact rendered green Verified badge evidence.
- Natural Cron routing :15 UTC → Profile A; :45 UTC → Profile B. Profile B remains read-only for new public actions and permits only GET-only recovery of already-started follow/thread actions; seven protected discovery requests remain configured.
- Account-wide Cloudflare Free and D1 reserve evaluators are wired before staging and after activation. Post-activation checks wait for genuine natural Workflow instances, check failures and Cron launcher CPU, and report per-step CPU as NOT AVAILABLE unless complete unsampled STEP_SUCCESS rows are exposed.
- Remaining holds: complete manual review of all 101 changed PR files; final end-to-end rendered-badge and no-unapproved-observer/secret/D1-bridge audit; reconcile remaining release-document wording; refresh read-only Cloudflare Free/D1/Worker/Cron/Workflow preflight immediately before release. No production resources or Moltbook public activity changed; £0 / Free only; Gemma 4 26B remains default.
- Resume: continue full diff review and release-gate audit from the latest PR head. Any source/test/workflow change requires all five lanes on its new exact SHA. Validate the final documentation-updated head before merge/deploy. Do not merge or deploy while any release hold remains.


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
