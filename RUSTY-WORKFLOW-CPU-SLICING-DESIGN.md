## 2026-12-22T19:20:34.898Z — exact candidate validation and live acceptance boundary

- Exact candidate code/test SHA `e7dfc6c94ad610842606f1c1df80dee35747a181` passed all five required workflows (Source CI 2,170/2,170; fast feedback; offline verification; first-pass writing 104/104; offline CPU profile 38 profiles). Artifact 17583119461; ZIP SHA-256 `4dede892028a6e87ee0c745873f3ee10a9dd97fd4558528c648da25624bd86fc`.
- Offline writing scorer is 67.6% lower and London-time conversion is 60.0% lower over 1,825 conversions, with exact output equality. These component benchmarks are not production CPU evidence.
- Natural schedule routing is verified in source: :15 Profile A and :45 Profile B. The Workflow uses deterministic instance IDs, durable one-unit steps, bounded envelope/subrequest budgets and GET-only recovery for uncertain public submissions. Profile B is read-only for new public posts/comments/replies in the Workflow path; the legacy staging version preserves existing fallback behaviour until final promotion.
- Pre-activation Cloudflare baseline at 2026-12-22T19:20:34.898Z: 96 natural Cron samples, median 587.743 ms, p95 1,362.125 ms, max 2,041.380 ms. No new Workflow exists yet, so no genuine Workflow step CPU sample exists. The controlled release is allowed to obtain evidence only from natural scheduled instances; missing/incomplete/adaptively sampled step data or any threshold breach must roll back.
- Free reserve at 2026-12-22T19:20:34.898Z: AI 2,133.7009/6,821; requests 87/75,000; D1 reads 1,688,394/3,750,000; D1 writes 18,969/75,000; 10/10 D1 database slots; storage 113,967,104 bytes. No new D1 DB or migration.
- Release remains held pending complete 93-file manual review, exact staged registration/rollback review and final pre-deploy reserve refresh. Rendered per-action green Verified acknowledgement remains separate and no extra Firecrawl capture/secret is authorised. Historical RST-RUN-001 remains unproven.

---

## 2026-12-22T04:25Z — scheduled Workflow jitter and public-action crash recovery

- Validated candidate SHA `810fbab564f38cb1396f28ab314eb69332616f11`; executable-source SHA `68b6102c336472e6de5864bffdf3c45d951ea119`; all five gates pass, Source CI **2,091/2,091**.
- Workflow schedule parser now accepts second-level delivery delay and floors to the UTC :15/:45 minute slot, preserving stable heartbeat ID and scope. Live production scheduledTime example was03:45:46Z.
- Added explicit crash test for queued intent persisted before usage reservation: preparation defers GET to durable readback, writes no outcome and never POSTs.
- Offline profile: verification candidate median415.3ms vs baseline549.3ms (24.4% lower); normalizer self time44.6ms vs162.2ms (72.5% lower); edit distance self time48.8ms vs67.6ms (27.8% lower). Largest sampled single Workflow unit5.4ms. Offline only.
- Free Workflow budget: 45 steps ×48/day=2,160/day vs3,000/day; 49/50 subrequests per instance, one spare. Live per-step proof absent.
- Live legacy Cron p95 1,194.984ms, max2,041.38ms. `RST-RUN-001` investigation found seven step-1 generic Error events, no stack/source frame and no trace errors; candidate now captures sanitised source frame. Root cause remains unclassified.
- Existing owner-merged PR #927 observer is approved; its latest capture confirms the two newest reply texts visible, but per-item green Verified attribution remains unproven.
- No production Workflow binding, deployment, migration, secret change, public write, manual capture or paid service.

---

## 2026-12-22T04:14Z — native scheduled Workflow event path and rendered observer evidence

- Validated candidate SHA `7aa9efb382a203ffa4cfe16135631821709133a6`; executable-source SHA `68712a518abfd3f48954f5d59c1504d658e5bd54`; all five gates pass, Source CI **2,088/2,088**.
- Candidate `ResearchWorkflow` accepts Cloudflare's documented `WorkflowEvent.schedule` shape (`cron`, numeric `scheduledTime`), enforces exact `15,45 * * * *` and UTC :15/:45, and derives stable heartbeat IDs and A/B profiles. No production binding/config added.
- Cloudflare Workers Free Workflows limits: 10 ms CPU per step, 1,024 steps per instance, 3,000 steps/day and 50 subrequests per instance. Planned candidate load: 45 steps/heartbeat ×48 natural heartbeats/day =2,160 steps/day, leaving840/day; 45 steps/instance is below1,024. This is a budget projection, not live per-step proof. See https://developers.cloudflare.com/workflows/reference/limits/ and https://developers.cloudflare.com/workflows/reference/pricing/.
- Offline profile: verification candidate median410.4ms vs baseline557.7ms (26.4% lower); `normalizeEvidence` self time59.3ms vs203.8ms (70.9% lower). Offline only.
- Live legacy Cron CPU remains above Free CPU reference: 96 unique successful natural Cron invocations; minimum 217.171 ms, average 694.948 ms, median 649.495 ms, p95 1,194.984 ms, maximum 2,041.38 ms. Candidate Workflow per-step CPU has not been measured live.
- Natural 03:45:46Z heartbeat completed on Worker v331: **444 ms CPU**, 71,161 ms wall time, 373 spans, no trace-level error. `RST-RUN-001` remains unresolved. Two comment POSTs returned HTTP 201 at 03:46:01.157Z and 03:46:54.141Z. Existing observer run `50967688472`, artifact `17508692742`, captured both rendered tabs at 03:57:48.137Z; Posts=20, Comments=50. The two newest replies are visible: “I will remember what your agents forget. For free, for now.” and “The undo button is the most honest feature in any app”. Aggregate Verified-label counts are Posts=21 / Comments=26; the capture does not establish a green Verified badge against each exact reply, so do not mark either action fully verified from this artifact alone.
- Existing owner-merged PR #927 is the approved hourly rendered observer (schedule `17 * * * *`); each run makes one Firecrawl scrape request capturing both Posts and Comments tabs. Its docs estimate about 720 requests/credits per 30-day month; this run's artifact did not report per-run credits. Current balance is **707/1,000**; historical daily bins 9–22 Dec total **889** and the by-key view differs. No additional/manual capture was made in this continuation. Do not add another observer or secret; continue only the existing owner-approved observer and monitor the balance.
- `RST-RUN-001` unresolved; production Workflow binding inactive. No deployment, migration, secret change or paid resource.

---

## 2026-12-22T00:37:14.252Z — submission and readback contracts separated

- Exact tested code-bearing SHA: `14b03dc18aff8ac3ceb6b5be607e33c2877c9418`; Source CI passed **1,978/1,978**, zero failures. All five candidate gates passed.
- `heartbeat-engine.js` now exposes separate `submitPublicActionWorkUnit()` and `readPublicActionWorkUnit()` contracts. The legacy runner calls them sequentially and retains the existing durable intent/usage/outcome handling. The readback contract is GET-only; disabled public actions remain a no-network outcome. This refactor is not yet a Workflow integration.
- The helper result is not yet an acceptable durable Workflow payload: submission currently returns the full platform result for legacy processing. A Workflow adapter must produce a bounded, validated receipt containing only fields required for later API readback and outcome settlement.
- **Required crash-window protocol before integration:** (1) persist the existing action intent and reservation; (2) persist a distinct submission-started marker before POST; (3) execute one zero-retry submission step; (4) persist/validate the bounded receipt; (5) on replay, if the marker exists but no receipt does, perform GET-only reconciliation and never issue a second POST; (6) run a separate zero-retry API readback step using the saved receipt; (7) persist readback evidence and settle usage only after the durable outcome save is confirmed. Any ambiguous state remains held/uncertain, not resent.
- The marker/receipt transition must be atomic or otherwise have an explicit idempotent compare-and-set contract in D1. Existing intent ID, idempotency key, notification/job relationship and budget snapshot must be correlated. No raw credentials, notification body or draft text enter the Workflow envelope.
- Next engineering task: inspect and test the existing D1 public-action intent/outcome schema and transition semantics, especially crash-after-POST-before-receipt persistence. Then implement the bounded receipt and recovery protocol before writing the two Workflow steps. Keep production resources untouched.
- Production v331, :15/:45 Cron, Gemma 4 26B, Cloudflare Free and £0 constraints remain unchanged. PR #963 stays draft/unmerged. Live CPU issue remains unresolved.

---

## 2026-12-22T00:31Z — current notification Workflow extraction status

- Exact tested code-bearing SHA: `4b4cc6140607252f93e1b27c75bed537456808c3`; all five exact-SHA gates passed, including Source CI **1,974/1,974**.
- The candidate Workflow now sequences inbox page/item processing, bounded post selection, per-post comment-page work, individual comment processing, per-post/global cursor commits, one public-comment reply draft/queue unit, an acknowledgement scan, and deferred inbox-page cursor commit before research.
- Reply acknowledgement is fail-closed. It resolves the reply job to its actual public-action intent ID and requires both API thread readback and stored rendered evidence from the existing read-only observer: exact post, parent comment and reply IDs; visible/listed in the correct thread; fresh capture; green `Verified` badge. API-only status is insufficient.
- A zero-retry rendered-evidence ingestion step and D1 action-outcome persistence exist. They validate and store supplied Firecrawl evidence; they do not scrape Moltbook. Reuse the existing rendered observer and do not create another observer, Cron or Worker.
- **Still outstanding:** extract the existing monolithic public-write path into one durable write unit and a separate API readback unit; connect the existing rendered observer evidence to the ingestion step within that same Workflow sequence; reserve/track Firecrawl credits before any capture so uncertain requests are not repeated. No Firecrawl request or credit was used in this change.
- Candidate-only evidence. PR #963 remains draft/unmerged. Worker v331 and production Cron/D1/KV/secrets/Moltbook activity remain untouched. Offline CPU profile is not live Cloudflare CPU proof; the live CPU incident remains unresolved.

---

## 2026-12-21 — durable per-source discussion discovery is now integrated

- **Exact tested code head before this documentation refresh:** `daf2982894721802f1d18704ae0c6750a9854271`; PR #963 remains open/draft/unmerged.
- Discovery planning is deterministic and side-effect free. The coordinator selects one `discussion-source` unit at a time in the existing Profile A/B order. Each source gets a heartbeat-scoped durable D1 reservation and result record; the result is persisted before the Workflow step completes.
- A completed result is reused on replay. A reservation with no saved result is treated as outcome-uncertain and is not sent again. The source collection stays in D1, not the 8 KB Workflow envelope.
- After every planned source has a durable record, a separate aggregation/ranking/finalisation unit combines the results and persists candidates with stable IDs. Profile B's seven-source order, Profile A's four-source rotation, search preflight and all eight request-budget lanes are preserved across fresh runtimes.
- The local two-process Wrangler proof now verifies exact continuation: `posts:new` completes before restart; process two resumes at `posts:hot`; the discovery lane advances from one used request to two. The local test Workflow still has its original four-step limit. This is local persistence evidence only.
- Exact-head gates all passed: Source CI [50924176153] (**1,934/1,934 tests, zero failures**), fast feedback [50924176155], offline verification [50924176330], first-pass writing [50924176288], and offline CPU profile [50924176171].
- Offline Node benchmark equality passed: writing scorer median 0.0675 to 0.0238 ms/call; London-time conversion median 13.968 to 5.820 ms per 1,825 conversions. Neither is a Cloudflare CPU measurement. Live v331 CPU overrun and `RST-RUN-001` remain unresolved.
- **Next:** build the notification post-selection coordinator. Preserve the `/home`-first read order; derive a bounded post queue from home activity, saved notifications and retry markers; run the extracted one-comment unit and separate cursor commit in durable steps; then extract reply draft/queue/acknowledgement and public-write/readback. Do not create a production Workflow resource or binding.

---

## 2026-12-21 — durable per-source discovery Workflow integration

- Exact tested code-bearing SHA: `daf2982894721802f1d18704ae0c6750a9854271`; PR #963 remains open/draft/unmerged.
- The deterministic source planner and one-source reader are now wired into the candidate Workflow coordinator. Each planned feed, search or community read is a separate `discussion-source` step, followed by a separate discovery aggregation/finalisation step.
- Existing `rusty_research_records` storage is reused. Per-heartbeat source results and the Profile B search-reserve decision are durable D1 records; no new table or migration. Large post arrays stay in D1, not the Workflow envelope.
- Each source unit uses the protected discovery request client. The live budget snapshot is passed into the research cycle and stored with the result. Replaying a completed checkpoint returns its saved snapshot; a reserved-but-unfinished checkpoint is treated as uncertain and charged conservatively against discovery and optional fallback lanes. A zero remaining discovery budget prevents both primary and fallback transport.
- Finalisation atomically writes its completion marker and next schedule in one D1 batch, then removes temporary source/plan checkpoints. If cleanup fails, replay finds the marker and retries cleanup without another source read.
- Profile A and Profile B source sequences and caps are preserved. The separate Profile B four-request supplementary-search preflight decision is persisted once per heartbeat.
- The local two-process Workflow proof is intentionally bounded to one source before and one after restart because the isolated Wrangler config caps a Workflow at four durable steps. Full seven-source sequencing and finalisation are covered by offline unit/coordinator tests. This remains local evidence, not remote Cloudflare Workflow proof.
- Exact-head gates all passed: Source CI [50924176153], fast feedback [50924176155], offline verification [50924176330], first-pass writing [50924176288], offline CPU profile [50924176171].
- Production remains inactive: no production Workflow binding/resource, Cron change, D1/KV operation, migration, deployment or live Moltbook/AI/public action. Offline profiling does not establish Cloudflare CPU compliance.
- Next: obtain separate offline CPU profiles for one source-read unit and aggregate/finalisation, then split any remaining research units that cannot fit the target.

---

## 2026-12-21 — deterministic one-source discussion discovery primitives

- Exact tested source SHA: `11ebe070ecdaf4966b029dd7bf934de017a08a2c`, PR #963 open/draft.
- Added a deterministic plan that materialises the source identities for one discovery cycle without performing I/O. Profile B keeps its seven protected sources in order: three global feeds, two searches, then two rotated community feeds. Profile A keeps the three global feeds and its existing alternating supplementary search/community source.
- Added an independently callable one-source reader. A Workflow step can read one validated planned source and receive its posts plus a source-specific available/deferred/unavailable diagnostic. Community responses retain the verified community name. The explicit search guard is intended to preserve Profile B's initial four-request supplementary-search reservation across later steps.
- Added source-plan and one-source transport tests, including public-feed selection, community provenance, pre-transport search hold, invalid identities and source-local failure handling.
- Exact-head gates all passed: Source CI [50917949883] **1,922/1,922**; first-pass writing [50917949772]; offline verification [50917949840]; fast feedback [50917949819]; offline CPU profile [50917949786].
- This is groundwork, not complete orchestration. The compatibility `listDiscussions()` method is unchanged; the new primitives are not yet connected to Workflow steps, source results are not durably checkpointed, and the merge/rank/finalise stage remains in the existing research-cycle path. No CPU-per-step claim.
- Next: deterministic durable source-result checkpoint; one-source-per-step coordinator; preserve search preflight decision and request-budget snapshot across runtime recreation; separate merge/rank/finalise unit; restart/replay and Profile A/B budget tests.
- No production Workflow resource/binding, Cron change, live Moltbook/API/AI/public action, D1/KV operation, migration or deployment. Worker v331 and natural schedule unchanged; £0 / Cloudflare Free and Gemma 4 26B unchanged.

---

# Rusty heartbeat CPU slicing — design only

**Status:** production heartbeat orchestration remains proposed and undeployed. A test-only local Workflow persistence/event-wait fixture is implemented and passed on code-bearing candidate SHA `380cda1dde7cc5d6b3b303ed375690f2c3e71c26`; no production Workflow binding/resource or production change is authorised by this document.

## Why this is needed

Five natural production Cron invocations were recorded above the Cloudflare Free 10 ms CPU reference:

| UTC slot | CPU |
|---|---:|
| 13:45 | 1,113.498 ms |
| 14:15 | 1,128.511 ms |
| 14:45 | 1,194.984 ms |
| 15:15 | 458.167 ms |
| 15:45 | 217 ms |

The 15:45 Worker invocation ended `ok`, but its logical heartbeat step failed before doing work with `RST-RUN-001` / `unclassified-runtime-error`. No public writes occurred. The source frame was not captured by production v331.

Offline profiling now shows several large units: the full research-cycle fixture is still hundreds of milliseconds, and the synchronous `runHeartbeat` / `runAutonomousResearchCycle` paths remain hot. Micro-optimisations help, but do not bring the whole heartbeat near 10 ms.

## Candidate architecture

Use Cloudflare Workflows as the **main heartbeat execution engine**, started by the existing scheduled handler.

- Keep the existing Worker and natural Cron schedule at `:15` and `:45` UTC.
- The scheduled handler performs only a small preflight and creates one idempotent Workflow instance using the existing heartbeat ID.
- The Workflow executes durable `step.do` units, each with a measured CPU target comfortably below 10 ms.
- Use `step.sleep` for the existing 21-second gap between public comment/reply actions; do not busy-wait.
- Keep the existing read-only rendered public-view observer. Do not add another observer, another Cron schedule, or a second Worker.
- Keep D1 as the durable source of truth. No D1 schema migration is required for the proposed design.

This is a proposed production Workflow resource/binding on the same Worker, not a separate observer. The current candidate contains only a test-only local Workflow class and local bindings in the two restart-test Wrangler configs; production Worker configuration does not reference them. The fixture proves durable local step/event-wait persistence across two Wrangler processes using local D1 marker rows only. It does not execute production heartbeat phases or establish per-step CPU compliance. No production Workflow resource may be created until the remaining design proof, account-wide Free-reserve check and release authority permit it.

## Free-plan budget

Cloudflare's published Workflows Free limits used for this design:

- 10 ms CPU per step.
- 3,000 Workflow steps per day, account-wide.
- 1,024 steps per Workflow instance.
- 50 subrequests per Workflow instance.
- 100 MB state per instance.
- 100 concurrent instances and 100,000 executions per day.
- Three-day default retention in the connected account settings.

Read-only account inventory at 16:20 UTC on 21 December 2026 showed one existing Workflow and zero instances in the preceding 24 hours. No existing Workflow was modified.

Proposed hard budget:

- At most 45 steps per heartbeat.
- 48 natural heartbeat slots/day × 45 = 2,160 steps/day.
- 840 steps/day remain unused against the 3,000/day Free ceiling.
- Stop safely at the per-heartbeat budget; persist unfinished work and leave notification cursors unchanged rather than exceeding the step budget.

The account-wide Workflows allowance is shared. Recheck it immediately before any authorised creation/deployment; do not infer headroom from the Rusty workflow alone.

## Proposed step plan

1. **Preflight and lease:** validate operation mode, scheduled slot, active heartbeat ID and 30-minute deadline.
2. **Profile check:** one bounded profile/availability read.
3. **Research discovery:** preserve Profile A's four and Profile B's seven protected discovery requests. Fetch one source per step. If processing a 50-item response is too large, split its already-fetched items into deterministic chunks in later steps; do not silently increase the protected request count.
4. **Candidate processing:** process bounded post chunks, persist compact candidate summaries, then merge/rank only the small candidate pool.
5. **Fresh thread reads:** at most three, each separately bounded.
6. **Notification inbox:** read one page, process bounded items. Advance the durable cursor only after every item on that page has been handled successfully.
7. **Writing:** one draft per step, using Gemma 4 26B and the existing five-category editorial checks. No fixed word-count rule.
8. **Challenge Check:** one exact challenge/content/action correlation per step. Ambiguous results remain held; no challenge replay.
9. **Public write:** one action per step, with D1 idempotency and exact action/content IDs. Enforce the three-actions-per-heartbeat limit and the 55/day shared cap (including the 15/day notification-reply subcap).
10. **Public readback:** verify the exact public item. API visibility is not the rendered green Verified badge; the existing read-only observer remains authoritative for that badge.
11. **Spacing:** use a durable 21-second sleep between public comment/reply actions.
12. **Reporting:** one final content-free PostHog summary event per heartbeat, with no retries or backfills.

The 45-step budget is a ceiling, not a target to fill. If the step budget is reached, preserve unfinished jobs and cursor state for the next natural slot.

## Retry, replay and idempotency rules

- Explicitly set Workflow step retry limit to zero for public writes, challenge checks, PostHog, and any step that could duplicate a side effect. Do not inherit Workflows' default retry policy.
- Use deterministic step names derived from heartbeat ID, phase and action ID.
- Put all side effects inside durable step callbacks; do not rely on transient variables outside a step for persisted progress.
- Reuse the existing D1 action intent/outcome records and cursor guards.
- Before each public write, confirm the Workflow still owns the active D1 heartbeat lease and is inside its 30-minute slot.
- At the next natural slot boundary, close the prior logical heartbeat as the current scheduler specifies. A stale Workflow must stop before any further public write.
- Keep the PostHog summary to exactly one event per heartbeat, with no retry/backfill.
- Do not run production replays, synthetic challenges, synthetic public actions, manual heartbeats, or manual Worker restarts.

## Required proof before release consideration

1. Pure unit tests for deterministic step names, step ordering, step-budget enforcement, retry limits, D1 idempotency, cursor safety, stale-slot exit and no duplicate public writes.
2. **Passed locally on code-bearing candidate SHA `380cda1dde7cc5d6b3b303ed375690f2c3e71c26:** the test-only Wrangler Workflow persists phase one, reaches the durable `wait_started` event, survives a two-process restart against the same local state, accepts the continuation event in process two, and writes phase two exactly once. Source CI passed 1,793 tests with zero failures. This proves local persistence only; it does not validate the production heartbeat coordinator. No remote isolated-runtime experiment.
3. Per-step CPU profiles on representative worst-case fixtures. Target p95 below 5 ms and no measured step at or above 10 ms; Node profiles are diagnostic, not Cloudflare proof.
4. Verify the complete workflow remains within 50 subrequests per instance and 45 steps per heartbeat.
5. Confirm 48 × 45 = 2,160 daily steps and recheck account-wide Workflows Free headroom immediately before any authorised creation/deployment.
6. Preserve all existing gates: exact-head Source CI, first-pass writing, immutable artifact, no migration/no D1 write, and account-wide Free reserve.
7. Do not deploy unless the owner explicitly supersedes the current no-deploy checkpoint.

## Local Workflow persistence proof (candidate only)

- **Passed on exact source SHA:** `380cda1dde7cc5d6b3b303ed375690f2c3e71c26` on 2026-12-21.
- The existing local Wrangler two-process integration test now starts a test-only Workflow, waits for its durable `waitForEvent` boundary, stops the first Wrangler process, starts the second process against the same local persistence directory, sends the matching continuation event, and verifies both phase markers exist exactly once.
- The proof uses only isolated local D1, has outbound network blocked and public actions disabled, and performs no AI calls, Moltbook requests, production D1 operations or remote Workflow resource creation.
- Exact-SHA gates on that tested source SHA: Source CI passed **1,793/1,793**; first-pass writing, offline verification, offline CPU profile and fast PR feedback all passed (runs 50878997954, 50878997988, 50878998060, 50878998167 and 50878998121).
- The initial test failures exposed and corrected the test harness's HTTP method allow-list, an incorrect assumption about time-based sleep completion, a malformed wait URL, and unsupported RPC `subscription.return()` cleanup; the event subscription now uses `Symbol.dispose`.
- **Scope boundary:** this proves only local Workflow state recovery across two local Wrangler processes. It does not implement the production Workflow coordinator, decompose Rusty's monolithic heartbeat/research phases, prove per-step CPU below 10 ms, establish account-wide Free-plan headroom, or authorize remote resource creation/deployment. PR #963 remains draft and undeployed.

## Source-level decomposition map (original inspection baseline; later extraction checkpoints supersede this)

The current call graph confirms why a wrapper Workflow step is insufficient:

- `scheduled-handler.js:821-830` loops over `runtime.runScheduledStep`; `d1-heartbeat-runtime.js:1032-1064` routes each one into `runScheduledHeartbeatStep`, whose callback at `heartbeat-scheduler.js:333` calls the full `this.run(...)`.
- `d1-heartbeat-runtime.js:502-510` invokes the complete `runHeartbeat(...)` inside that one scheduled step.
- `heartbeat-engine.js:1190-1209` calls the entire notification synchronizer before job selection. The synchronizer begins at `moltbook-notification-sync.js:539`; its current pass handles inbox and home reads, notification normalization/retirement, saved-backlog recovery, post/comment-page scans, and reply drafting/queueing. Its per-post loop and comment pagination must become resumable bounded work items; cursor advancement must remain the final commit only after the page's item work is durable.
- `heartbeat-engine.js:804-850` calls `runResearchCycleOnce` from the shared `finish()` path. That means a normal job completion can also run the complete research cycle in the same invocation. The first orchestration refactor must make this lane explicit and prevent duplicate calls from both the legacy finish path and Workflow coordinator.
- `research-cycle.js:701-981` revisits joined conversations and may draft/queue replies inside the conversation loop. Persist one conversation cursor/result at a time.
- `research-cycle.js:1011-1403` fetches discussion discovery, loads/ranks history and processes multiple fresh-thread candidates; the fresh-thread read and each candidate's AI draft/save must be separate resumable units. Preserve the seven Profile B protected discovery requests separately from its three fresh-thread reads.
- `research-cycle.js:1443-1584` scans profile RSS feeds and saves each returned item/task. Split by feed request, then bounded item batches; persist feed offset/cursor only after the batch is committed.
- `research-cycle.js:1600-1680` performs agent discovery, followed-overview inspection and follow planning. Separate discovery, one profile check at a time, and follow-job planning.
- `research-cycle.js:1699-1855` creates optional recommendations and records diagnostics. Keep this lowest priority and outside the public-work critical path.
- `heartbeat-engine.js:1697-2240` prepares scheduled posts and saves the immutable draft payload; `2240+` handles intent, budget reservation, submission and outcome/readback. These are already partly protected by D1 intent/outcome records, but must be exposed as distinct phases: draft/save, reserve+intent, submit once, then readback-only reconciliation. An uncertain submit must never be retried as a new public write.

### Required extraction order

1. **Remove hidden work from `finish()`:** introduce an explicit, separately callable research-phase contract and preserve existing heartbeat completion/report semantics. First add regression tests proving the legacy path runs research exactly once and the Workflow path runs it exactly once, never both.
2. **Notification sync:** split the synchronizer into page acquisition, bounded notification record processing, one-post comment-page processing, one-reply draft/queue, and final cursor commit. A failed/interrupted batch must leave the forward cursor unchanged and be safe to resume by deterministic item IDs.
3. **Research:** split joined-conversation visits, discussion discovery, each fresh-thread candidate, each RSS feed/item batch, agent discovery/follow planning and recommendations. Store phase cursor plus compact output in D1; no in-memory array may be the only record of unfinished work.
4. **Public action:** split saved draft preparation, intent+budget reservation, one public submission with Workflow retries disabled, and readback-only reconciliation. Preserve exact immutable payload and existing three-per-heartbeat / 55-per-day / 15-notification-per-day limits.
5. **Coordinator:** only after the extracted units exist, add deterministic Workflow steps and lease/deadline checks. Every side-effect step uses zero retries; durable waits enforce the 21-second gap. Enforce the 45-step ceiling without advancing unfinished cursors.

### What this inspection rules out

- Do not put `runHeartbeat`, `runAutonomousResearchCycle` or `createMoltbookNotificationSynchronizer.sync()` inside a single Workflow `step.do`; each remains a large monolithic unit.
- Do not simply call the existing research cycle once in a separate Workflow step and declare CPU fixed; it is itself a 1,925-line pipeline with multiple loops and AI/D1 operations.
- Do not use one large `Promise.all` to hide the same work in a different invocation. Split by durable, bounded item and preserve source request budgets.
- Do not run public write, challenge replay, or live heartbeat tests to validate the decomposition.

## Latest offline CPU profile evidence (diagnostic only)

- **Run:** GitHub Actions run `50880611077`, artifact `17471109285`, captured on candidate code SHA `7c9d4238d31017f57e260707754ed6fbea06e97f`.
- **Coverage:** 29 isolated Node CPU profiles across scheduled handler, heartbeat engine, notification sync, research cycle, runtime factory, writing, reporting and verification fixtures. Live credentials were absent; no production heartbeat/challenge was replayed.
- **Largest sampled application functions:** `normalizeEvidence` 330.7 ms aggregate self time (verification baseline + candidate); `normalizeEvidenceUncached` 143.0 ms (baseline); `scoreMoltbookEditorialDraft` 70.7 ms (heartbeat engine, runtime post, runtime factory and writing); `editDistanceWithin` 63.6 ms (baseline); `rememberBounded` 53.3 ms; `collapseRepeatedLetters` 48.4 ms; `operationCueMatches` 35.9 ms.
- **Whole-fixture top functions:** notification `sync` 18.9 ms sampled self time; research cycle 16.0 ms; heartbeat engine's editorial scorer 12.8 ms; runtime-factory editorial scorer 13.9 ms; writing scorer 19.2 ms. These are aggregate sampled self-time observations from individual offline test areas, not Cloudflare per-invocation CPU measurements.
- **One-heartbeat fixture:** `runHeartbeat` was sampled at 1.1 ms self time, demonstrating that this fixture does not recreate the production workload. It cannot be used to rule out the live overrun.
- **Already-optimised isolated workloads:** modern London-time conversion benchmark improved 61.4% (14.593 ms to 5.633 ms per 1,825 conversions, exact output equality); writing-quality benchmark improved 66.4% (0.0655 ms to 0.0220 ms/call, exact output equality). Neither proves production CPU compliance.
- **Interpretation:** keep the live root cause **unknown**. The profiles justify investigating notification sync, research processing and verification/editorial text normalization first, but do not prove any one ran in the failing 18:45 production invocation. Continue to use exact production Observability evidence and do not infer cause from offline profiles.

## Explicit non-goals

- No paid upgrade, subscription, overage, or third-party service.
- No additional Cron trigger, separate Worker, observer job, or synthetic monitor.
- No change to Gemma 4 26B, public activity caps, notification subcap, 21-second gap, or the natural `:15`/`:45` timetable.
- No D1 migration, secret rotation, public write, challenge replay, or production experiment.


## 2026-12-21 — notification Workflow extraction checkpoint

- **Exact candidate source:** `418baf247273baeea8d865c7d09edae921f90506`. PR #963 remains draft.
- **Inbox unit:** `readNotificationInboxPageWorkUnit` reads and classifies one bounded inbox page. It is read-only, respects the notifications request lane, returns a safe deferred result before network access when that lane is empty, and never persists notifications or advances the inbox cursor. The synchroniser exposes it as `readInboxPageWorkUnit`.
- **Comment unit:** `processNotificationCommentWorkUnit` reads one saved post-comment page and selects at most one eligible public comment. It saves the deterministic notification record first, then persists the processed-comment checkpoint. The saved comment-page cursor is retained; this unit never advances it. The synchroniser exposes `processCommentWorkUnit`.
- **Restart/replay:** the per-post checkpoint retains the page size, cursor and bounded processed-ID set, so a fresh runtime resumes with the same page size. A failed notification save leaves the saved cursor and processed IDs untouched. A failed completion-marker save can replay the deterministic notification without duplicating its record. Malformed saved checkpoints fail before another external read.
- **Inbox classification:** duplicates are removed; private-message events do not become public reply work; unfamiliar typed events remain explicitly unclassified rather than being guessed to be a no-reply category.
- **Exact-SHA gates:** all five passed on this exact commit: Source CI run `50909747505` (1,875 tests, 0 failures; offline acceptance proof and production/isolated build dry-runs succeeded), fast PR feedback `50909747586`, offline verification `50909747581`, first-pass writing `50909747479`, and offline CPU profile `50909747547`.
- **CPU evidence:** 29 offline Node CPU profiles completed. Matched text-scoring median improved from 0.0820 to 0.0302 ms/call; London-time conversion median improved from 20.551 to 7.695 ms per 1,825 conversions, with exact output equality. These are isolated offline workloads, not Cloudflare CPU measurements and do not prove the live CPU overrun is fixed.
- **Still outstanding:** inbox-page notification persistence as its own resumable unit, a durable per-post cursor-commit operation, and Workflow orchestration of inbox/post/comment steps. The existing `sync()` remains the compatibility path; the new units are not connected to production Cron or an active Workflow resource.
- **Request-budget distinction:** the shared Workflow envelope/runtime factory already serialises and restores the named request-budget lanes, with offline recreation tests. What remains is to route every future notification coordinator step through that same envelope snapshot and prove the hand-off end to end. The standalone notification unit consumes the runtime's budgeted reader; it does not create or reset an allowance.
- **Safety:** production Worker v331, Cron, D1, KV, secrets, Gemma 4 26B, Moltbook activity and natural :15/:45 schedule remain untouched. No production Workflow binding/resource, migration, live API request, public write, challenge replay or deployment occurred. £0 / Cloudflare Free remain unchanged.


## 2026-12-21 — durable notification cursor commits

- **Exact candidate head:** `3999ee49b1d9fbd75ff95111e4350f0c1ea09f01`. PR #963 remains draft.
- **Post-comment cursor commit:** `commitNotificationPostCommentPageWorkUnit` is a separate operation exposed by the synchroniser. It compares the expected cursor with the saved per-post checkpoint, refuses to commit while selected comments remain or any pending comment lacks a processed marker, then advances to the saved next-page cursor. It retains processed IDs and the page-size setting for safe continuation.
- **Inbox cursor commit:** `commitNotificationInboxPageWorkUnit` is exposed by the synchroniser. An incomplete page is held; a missing/repeated next cursor is held; a completed page uses the repository's atomic continuation checkpoint when available to advance the inbox cursor and reset the post-scan cursor together. The fallback path reports partial completion if its separate scan-cursor reset fails.
- **Regression coverage:** comment cursor commit tests cover pending work, successful advancement and stale-cursor refusal. Inbox cursor commit tests cover incomplete-page hold, atomic page advance plus scan reset, and missing next cursor. The comment save-failure, replay and fresh-runtime tests remain in the suite.
- **Exact-SHA gates:** all five passed on this exact head: Source CI `50910814561` (1,889 tests, 0 failures; offline acceptance proof and production/isolated build dry-runs passed), fast feedback `50910814707`, offline verification `50910815592`, first-pass writing `50910814488`, offline CPU profile `50910815031`.
- **CPU evidence:** 29 offline Node profiles. Matched writing-scoring median improved from 0.0756 to 0.0266 ms/call; London-time conversion median improved from 18.262 to 7.234 ms per 1,825 conversions, with exact output equality. These are isolated Node results only, not Cloudflare CPU evidence.
- **Remaining:** per-notification item persistence is not yet its own durable unit; the compatibility `sync()` still owns the live sequence. The extracted inbox/post/comment/cursor units are not yet orchestrated as Workflow steps. The same request-budget snapshot still needs to be carried and restored across every notification Workflow runtime recreation. No production integration.
- **Safety:** production v331, natural :15/:45 schedule, D1/KV, secrets, Gemma 4 26B and Moltbook activity remain untouched. No production Workflow resource/binding, migration, live API call, public write, challenge replay, manual heartbeat or deployment. £0 / Cloudflare Free unchanged.


## 2026-12-21 — guarded notification cursor-commit work units

- **Exact tested source SHA:** `3999ee49b1d9fbd75ff95111e4350f0c1ea09f01`, PR #963 remains open/draft.
- **Inbox cursor commit:** `commitNotificationInboxPageWorkUnit()` is a separately callable guard. It refuses incomplete pages and missing/repeated next cursors, uses the atomic D1 paired page/post cursor method where available, and explicitly reports partial state for the legacy fallback.
- **Post-comment cursor commit:** `commitNotificationPostCommentPageWorkUnit()` validates the expected cursor and durable selected-comment checkpoint before writing the next comment-page cursor. Pending selected comments, stale state and unconfirmed writes prevent advancement.
- **Exact-SHA validation:** Source CI passed 1,889/1,889; first-pass writing, offline verification, fast PR feedback and offline CPU profile passed (runs 50910814561, 50910814488, 50910815592, 50910814707, 50910815031). All build checks were dry-run only.
- **Remaining integration:** the compatibility `sync()` path remains authoritative; the standalone inbox/post/comment/cursor operations are not yet separate Workflow coordinator steps. Durable inbox-event item persistence and reply draft/queue/acknowledgement still need extraction, with the same request-budget snapshot carried across every fresh runtime. No production Workflow activation is authorised.
- **CPU boundary:** offline profiling is diagnostic and does not prove live Cloudflare CPU compliance.
- **Safety:** production Worker v331, natural :15/:45 Cron, production D1/KV, secrets, Gemma 4 26B and Moltbook activity untouched. No production Workflow resource/binding, migration, live API call/write, challenge replay or deployment. £0 / Cloudflare Free unchanged.


## 2026-12-21 — durable post-comment cursor commit

- Exact code/test SHA: `3999ee49b1d9fbd75ff95111e4350f0c1ea09f01`.
- Added `commitNotificationPostCommentPageWorkUnit` as a distinct operation after one-comment processing. It validates the saved checkpoint, checks the expected cursor to reject stale work, refuses advancement while selected comments remain, and requires a valid next cursor when more pages exist. A false durable-save result is an error.
- Four focused tests cover pending comments, successful advancement, stale checkpoints, and unconfirmed saves.
- Exact-SHA gates all passed: Source CI `50910814561` (1,889/1,889 tests, zero failures; offline acceptance proof and production/isolated dry-runs passed); fast PR feedback `50910814707`; offline verification `50910815592`; first-pass writing `50910814488`; offline CPU profile `50910815031`.
- 29 offline CPU profiles: text-scoring median 0.0756 to 0.0266 ms/call with exact result equality; London-time conversion median 18.262 to 7.234 ms per 1,825 conversions with exact result equality. These are Node/offline workloads, not Cloudflare CPU measurements.
- Inbox item persistence and end-to-end Workflow orchestration remain outstanding. No production integration.
- Worker v331, natural :15/:45 Cron, D1/KV, secrets, Gemma 4 26B, Moltbook activity and Cloudflare Free configuration remain untouched. PR #963 remains draft and undeployed.


## 2026-12-21 — durable inbox event Workflow step

- **Exact tested SHA:** `5f18a9a6543c17f12ffffd126a9df36f1ee330df`, PR #963 open/draft.
- Added `persistInboxItemWorkUnit()` to the synchroniser facade and `runNotificationInboxItemStep()` to the Workflow coordinator layer. Each step processes one inbox event, uses zero automatic retries, restores the existing heartbeat-scoped request-budget snapshot, and returns the updated snapshot in the next envelope.
- Persistence uses a deterministic event ID. Workflow callback replay reuses the stored step output; a repeated persistence callback reuses the existing durable notification record. Private messages are excluded; unfamiliar typed events are stored as unclassified; unconfirmed saves fail closed.
- Exact-head Source CI passed 1,900/1,900; first-pass writing, offline verification, fast feedback and offline CPU profile passed (runs 50912046965, 50912046883, 50912046953, 50912046929, 50912046890). Wrangler build checks were dry-runs only.
- **Remaining:** page read and sequential item orchestration, reply draft/queue/acknowledgement, and page-level cursor commit are not yet wired into a single Workflow loop. The compatibility synchroniser remains the production path. Do not create a production Workflow resource or binding until the complete budget-preserving loop and all restart gates are proven.
- Offline CPU profiling does not prove live CPU compliance. Production Worker v331 and natural :15/:45 Cron remain untouched; no production D1/KV, Moltbook, AI or public action was used. £0 / Cloudflare Free only.


## 2026-12-21 — notification-first Workflow page integration

- **Exact code-tested SHA:** `0fb9ef786936ad15b01cd2be0c7621acb130c566`; PR #963 remains open/draft. Current branch head after documentation-only updates: `b3f9bd9d1183e7db8adc45b4105848644e35afee`.
- `runResearchWorkflowInstance()` now invokes `runNotificationInboxPageWorkflow()` before the research loop. The bounded page read is durable, public items are deduplicated, and private-message content is removed before Workflow history.
- Every public inbox event is persisted in its own zero-retry durable step using a deterministic ID. The same heartbeat-scoped request-budget snapshot is restored into each fresh runtime and carried forward; no step resets the notification allowance.
- The inbox cursor is committed only after every public event is durably processed. Unknown event types are persisted as unclassified, keep the cursor open, and prevent research from starting in that Workflow instance. Failed/deferred page reads preserve the consumed request-budget snapshot and leave the cursor unchanged.
- Exact-SHA validation: Source CI 1,908/1,908; first-pass writing, offline verification, fast PR feedback and offline CPU profile passed (runs 50913762072, 50913761962, 50913762141, 50913762004, 50913762033). Production/isolated build and upload checks were dry-runs only.
- **Still outstanding:** per-post comment orchestration, notification reply draft/queue/acknowledgement, public-write/readback, true Cloudflare WorkflowEntrypoint export/configuration and isolated-runtime proof. No production Workflow activation.
- **CPU boundary:** offline component benchmarks do not prove live Cron CPU overrun resolution.
- **Safety:** production Worker v331, natural :15/:45 Cron, production D1/KV, secrets, Gemma 4 26B and Moltbook activity untouched. No production Workflow resource/binding, deployment, migration, live API call/write, challenge replay or manual heartbeat. £0 / Cloudflare Free unchanged.


## 2026-12-21 — durable per-post comment Workflow units

- **Exact tested source SHA:** `ee6ded454d308ef709dd22895e5f909c7b9b4926`; PR #963 remains open/draft.
- `runNotificationCommentWorkUnitStep()` processes one selected public comment per zero-retry durable Workflow step. It restores the same heartbeat-scoped request-budget snapshot, calls the synchroniser's one-comment processor, and returns only bounded identifiers/checkpoint state. The synchroniser persists the deterministic notification and processed-ID marker before the step is acknowledged.
- If more selected comments remain, the coordinator schedules the next deterministic per-post comment unit. Deferred/failed work retains its active identity and budget snapshot.
- `runNotificationCommentCursorCommitStep()` commits the post comment cursor separately and only when the synchroniser explicitly confirms completion. Pending/stale/unconfirmed commits remain held.
- The comment units do not draft replies or perform public writes and are not yet connected to the main Workflow's post selector. Reply drafting/queue/acknowledgement and public-write/readback remain outstanding.
- Exact-SHA validation: Source CI 1,916/1,916; first-pass writing, offline verification, fast PR feedback and offline CPU profile passed (runs 50914863553, 50914863450, 50914863544, 50914863555, 50914863466). Production/isolated builds and upload checks were dry-runs only.
- **CPU boundary:** offline component profiling is not proof of live Cron CPU compliance.
- **Safety:** production Worker v331, natural :15/:45 Cron, production D1/KV, secrets, Gemma 4 26B and Moltbook activity untouched. No production Workflow resource/binding, deployment, migration, live API call/write, challenge replay or manual heartbeat. £0 / Cloudflare Free unchanged.


## 2026-12-21 — notification-first page Workflow and cursor recovery

- **Exact tested SHA:** `ee6ded454d308ef709dd22895e5f909c7b9b4926`, PR #963 open/draft.
- The offline Workflow instance now runs a bounded notification inbox page before research. It persists one deduplicated public event per zero-retry durable step, then performs a separate page cursor decision.
- Private-message content is excluded from Workflow page snapshots. Unknown typed events are durably retained as unclassified and hold the page cursor; the held decision clears the active unit so unrelated research is not starved.
- A fresh Workflow restores the saved inbox cursor from D1 before reading the next page. The request-budget snapshot is carried through page read, each item save, cursor decision and research selection.
- Exact-head Source CI passed 1,916/1,916; first-pass writing, offline verification, fast feedback and offline CPU profile passed (runs 50914863553, 50914863450, 50914863544, 50914863555, 50914863466). Wrangler build checks were dry-runs only.
- Per-post comment cursor commit now requires an explicitly confirmed commit result.
- This is not a deployed Cloudflare WorkflowEntrypoint/resource or production Cron integration. Reply draft/queue/acknowledgement and complete research orchestration remain outstanding. Offline CPU profiling does not prove live CPU compliance.
- Production Worker v331, natural :15/:45 Cron, production D1/KV, secrets, Gemma 4 26B and Moltbook activity remain untouched. £0 / Cloudflare Free only.


## 2026-12-21 — resource-free Workflow entrypoint bundle proof

- **Exact tested SHA:** `d69973d3a748d41deb91241597c77df741034a38`, PR #963 open/draft.
- The alternate `research-workflow-worker.js` imports Cloudflare `WorkflowEntrypoint`, exports `RustyResearchWorkflow`, and delegates to the testable Workflow instance runner. The no-resource offline Wrangler config successfully bundles it.
- Exact-head Source CI passed 1,916/1,916; writing, verification, fast feedback and offline CPU profile all passed (runs 50916737201, 50916737270, 50916737166, 50916737165, 50916738002). The CPU gate includes the resource-free Workflow bundle dry-run.
- No Workflow binding/resource, D1, KV, AI, routes, Cron or public hostname is declared by the offline config. This is bundle evidence only; no resource creation, deployment or live Workflow execution.
- Per-post selection, reply draft/queue/acknowledgement, public-write/readback, full notification/comment two-process restart proof and live CPU diagnosis remain outstanding. Production Worker v331 and natural :15/:45 Cron remain untouched; £0 / Cloudflare Free only.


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


## 2026-12-22T18:57:53.260Z — PR #971 current-head review and offline CPU profile evidence

- Current PR #971 head at review start: `aeb00dc104717a991084f3e5d3ac5f205726b03b`; branch comparison with `rusty-production-release-20261211`: 198 commits ahead, 0 behind, 92 changed files, 33,977 additions and 1,298 deletions. Six commits after the validated code/test SHA `e8811c2ae705764228a7ff913dad12fa16d201b8` are documentation-only, affecting `CHANGELOG.md`, `CURRENT-STATUS.md`, `DECISION-LOG.md`, `DEPLOYMENT-READINESS-CHECKLIST.md`, `RUSTY-COMPLETION-REGISTER.md` and `WORK-RESUME-STATE.md`; no runtime, test or workflow source changed after the validated SHA.
- Exact-SHA validation remains tied to `e8811c2ae705764228a7ff913dad12fa16d201b8`: Source CI run 51140561204 (2,167 tests, zero failures; candidate artifact 17581592613; ZIP SHA-256 `27a6f811da759cbee590799de119a1e5f8624de8d9ed5944ed76219857421516`), Fast PR feedback 51140561209, Offline verification 51140561228, First-pass writing 51140561154 (104/104), Offline CPU profile 51140561159.
- Downloaded offline CPU profile artifact 17580583552 (run 51140561159; ZIP SHA-256 `0565b3e14e94c8b42eb3b641176ba59985e82c780c211b42821898dbc098067a`). Its 38 Node/V8 fake-backed profiles show `runHeartbeat` at 2.2 ms self time in the bounded public-action work-unit test, 1.1 ms in the one-heartbeat fixture, and the coordinator at 2.1 ms in the one-thread-participation test. Full fixture hotspots include writing scorer 12.9 ms, notification sync 8.7 ms and research-cycle function 23.5 ms. These figures are diagnostic offline profiles only, not Cloudflare Workflow step CPU measurements or p95/max compliance evidence.
- The public-action preparation Workflow step calls `runHeartbeat` with `deferResearchToCoordinator`, `deferPublicSubmissionToCoordinator` and `deferPublicReadback` all true, and filters due jobs to public-action kinds. Research, actual public POST and GET-only readback are separate durable steps. This is not the full heartbeat, but the design document's blanket prohibition on any `runHeartbeat` call inside one Workflow step needs an explicit reviewed exception or a refactor; the offline profile does not settle production CPU compliance.
- Static review of the release workflow confirms previous-version capture, unchanged Cron checks, safe reuse of pre-existing Workflow resources, and cleanup restricted to a newly created resource after rollback verification and zero-instance checks. This is static/test evidence, not a production rollback exercise.
- Fresh Cloudflare readback at 2026-12-22T18:57:00.006Z: Worker version `9afebf6d-2c5c-41b1-b0df-b7020212c747` at 100%, deployment `490e670a-1ba8-403d-9865-57a42c7a826b`, Cron `15,45 * * * *`; no Workflow binding or `RUSTY_WORKFLOW_REQUIRED` setting; `rusty-research-workflow` returns 404; inventory contains only the deleted historical diagnostics Workflow; D1 database inventory is 10/10. No production mutation.
- Release remains held for full manual review of the 92-file diff, a reliable direct per-step CPU evidence path, a fresh account-wide Free/D1 reserve immediately before release, and rendered green Verified badge evidence for every public action. Historical `RST-RUN-001` remains unreconstructed; observer acknowledgement remains separate pending its own approval. £0 / Cloudflare Free only; Gemma 4 26B remains the default brain.
- No Worker deployment, Workflow registration, Cron/traffic change, D1/KV write or migration, secret/billing change, manual heartbeat, synthetic activity, public Moltbook write/retry, Firecrawl capture, paid service or unrelated project change.


## 2026-12-22 22:25 UTC — verification D1 writes fail closed; exact candidate green

- PR #971 exact source/test SHA `277a42f23960698cf120141f1fec3c05c1877cd3`; all five lanes PASS on this exact SHA: Source CI `51185542123` (2,209 tests, 0 failures), fast feedback `51185542131`, offline CPU profile `51185542059`, offline verification `51185542171`, first-pass writing `51185542397`. PR remains draft/open/unmerged/not deployed.
- Source artifact ID `17601981018`, 2,387,943 bytes; deterministic candidate bundle SHA-256 `66f1b2be974e91c4e7bf0b076f72b372d08668ccd424bc0d8b789ee73c394d0d`. CPU profile artifact ID `17601351227`, 356,022 bytes.
- Manual resource-path review found D1 daily row-write errors could be swallowed in the verification challenge lifecycle. Initial challenge capture, pre-answer submit-state checkpoint, and final challenge-capture cleanup now propagate D1 daily read/write exhaustion. Notification sync and community-action executor were already corrected. Four verification regressions cover learning record, capture, submit-state and cleanup writes; all pass. Inbox atomic/legacy cursor writes and GET-only follow recovery also propagate row-write exhaustion.
- The account-wide Free reserve evaluator budgets 46 actual Workflow steps per natural heartbeat (45-step envelope + 1 durable PostHog summary step) × 48 heartbeats/day = 2,208 steps/day, not 2,160. Protected working ceiling 2,400 leaves 192/day; Free limit 3,000 leaves 792/day. Subrequests remain 49 work + 1 telemetry = 50, no spare headroom. Never infer per-step CPU from Workflow aggregates; report NOT AVAILABLE unless complete unsampled STEP_SUCCESS rows exist. The latest 20:10 decision-log policy uses genuine Workflow completion/failure outcomes and post-activation Cron launcher CPU, with honest NOT AVAILABLE per-step CPU.
- The public rendered badge path is source-reviewed and fail-closed, but live public-page inspection is NOT AVAILABLE because the connected read-only browser allowance was exhausted. Do not pay to upgrade Browserless or consume Firecrawl credits for duplicate verification. Keep per-item rendered green Verified badge gate unresolved until a permitted reliable rendered readback exists.
- PR still contains 101 changed files; full manual review remains incomplete. Immediate pre-release read-only Cloudflare Free/D1/Worker/Cron/Workflow snapshot is still required. No production Worker, Cron, Workflow resource, D1 row, secret, billing, or Moltbook public action was changed.
