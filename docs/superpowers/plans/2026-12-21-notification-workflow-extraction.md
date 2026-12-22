# Notification Workflow Extraction Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** Turn notification synchronisation into small, resumable inbox-page, post and comment work units while preserving the existing request budgets and public-action safeguards.

**Architecture:** Keep `createMoltbookNotificationSynchronizer().sync()` as the compatibility facade, but extract pure inbox-page classification and expose deterministic bounded work units for later Workflow orchestration. Persist progress using existing notification and per-post comment-page records; carry every external subrequest lane's used counter in a JSON-serialisable state object supplied to each runtime step.

**Tech Stack:** Node.js 24, JavaScript ES modules, existing D1 repositories, Cloudflare Workers Workflows design, node:test.

**Spec:** `RUSTY-WORKFLOW-CPU-SLICING-DESIGN.md` (Source-level decomposition map; Required extraction order; Retry, replay and idempotency rules).

## Implementation checkpoint — 2026-12-22T00:10Z

- Exact tested candidate SHA: `30bcef536f94d8fd1abfd483e7fda2db877cb353`; all five exact-SHA gates passed, including Source CI **1,964/1,964**.
- Tasks 1–4 below are complete as candidate-only source and offline Workflow work. The main Workflow now sequences inbox read/classification, per-item persistence, bounded post/comment work, one due public-comment reply draft/queue, deferred inbox cursor commit, then research.
- The new reply draft unit does not publish. Public-write, authoritative rendered-readback and final acknowledgement remain the next extraction.
- No production Workflow activation, binding, migration, deployment or live CPU proof. Worker v331 and the production schedule remain untouched.

### Task 5: Extract one saved notification reply draft/queue unit

- [x] Select one due public-comment notification with retry/cooldown awareness and exclude private/inbox events.
- [x] Reuse the legacy AI attempt marker, deterministic job ID, editorial gate, failure classification, retry cooldown and notification/job linkage.
- [x] Add separate zero-automatic-retry Workflow selection and draft/queue steps; keep comment and draft text out of the Workflow envelope.
- [x] Defer the inbox-page cursor commit while selected posts or eligible reply work remain; retain research progress when a page is held but no active notification unit remains.
- [x] Add replay, held-draft, private-event exclusion and cursor-order tests; validate all five exact-SHA gates.

### Task 6: Extract public write, readback and final acknowledgement

- [x] Select one due public reply job as a durable work unit without changing action caps or ordering; main ResearchWorkflow invokes preparation after notification selection/drafting.
- [x] Persist idempotent pre-write reservation; never automatically retry a public write or challenge.
- [x] Split public-write submission and API readback into durable steps with exact job/action-intent correlation; integrate preparation, submission, readback and heartbeat completion into ResearchWorkflow.
- [x] Add durable rendered-evidence ingestion and D1 outcome persistence; validate exact post/parent/reply linkage, fresh capture timestamp and green Verified badge. Supplied proof only; no scrape.
- [x] Acknowledge only after exact completed reply has API thread evidence and stored rendered green Verified proof. API-only verification remains insufficient.
- [ ] Integrate per-action Firecrawl capture/credit reservation into the public-action Workflow. The owner-merged PR #927 observer is already approved and captures both profile tabs in one hourly request, but it is profile-level only and does not supply exact per-action badge attribution.
- [x] Public-write/readback replay, uncertain-write, no-duplicate, budget, 21-second gap and daily-cap tests pass on `7aa9efb382a203ffa4cfe16135631821709133a6`.
- [ ] Add per-action rendered-evidence correlation and capture-reservation tests after integration.
- [x] Add candidate native Workflow schedule-event validation for exact Cron and UTC :15/:45. Production schedule/binding remains inactive and unauthorised.
- [x] Keep production activation and Cloudflare CPU claims out of scope until separately authorised/evidenced.

## Implementation checkpoint — 2026-12-22T04:14Z

- Validated candidate SHA `7aa9efb382a203ffa4cfe16135631821709133a6`; executable-source SHA `68712a518abfd3f48954f5d59c1504d658e5bd54`; all five gates passed. Source CI **2,088/2,088**; artifact `17509808670`.
- Native Workflow schedule event support matches Cloudflare docs. No production schedule/binding/config created.
- Candidate Workflow budget projection: 45 steps/heartbeat ×48=2,160/day vs Free allowance3,000/day; 840/day headroom. 45/1,024 steps per instance. Live per-step CPU remains unproven.
- Natural 03:45 heartbeat, two accepted comments and 03:57 rendered capture are recorded in the handover. Both replies visible; per-item Verified attribution remains pending.
- Existing owner-merged PR #927 is the approved hourly rendered observer (schedule `17 * * * *`); each run makes one Firecrawl scrape request capturing both Posts and Comments tabs. Its docs estimate about 720 requests/credits per 30-day month; this run's artifact did not report per-run credits. Current balance is **707/1,000**; historical daily bins 9–22 Dec total **889** and the by-key view differs. No additional/manual capture was made in this continuation. Do not add another observer or secret; continue only the existing owner-approved observer and monitor the balance.
- Production Workflow binding inactive; `RST-RUN-001` unresolved. PR #963 stays draft/unmerged.


## Implementation checkpoint — 2026-12-22T00:31Z

- Exact tested code-bearing SHA: `4b4cc6140607252f93e1b27c75bed537456808c3`; all five exact-SHA gates passed, including Source CI **1,974/1,974**.
- Notification inbox, post/comment, reply draft/queue, deferred page-cursor commit, rendered-evidence ingestion and fail-closed acknowledgement units are implemented as candidate-only Workflow work.
- The rendered-evidence step accepts and persists supplied Firecrawl proof; it does not scrape. No Firecrawl credits were spent. Public write, API readback and actual Firecrawl capture remain the next extraction.
- No production activation, deployment, D1/KV operation, migration, secret/Cron change or live Moltbook action. Worker v331 remains untouched; live CPU incident unresolved.

## Global Constraints

- Production Worker v331 remains untouched; no production Workflow resource/binding, deployment, D1 operation, Cron change, secret change, or remote isolated test.
- Keep the natural `:15`/`:45` schedule, Gemma 4 26B, £0 and Cloudflare Free.
- Preserve the 50-subrequest per-instance ceiling and the existing lane limits: core 5, notifications 10, Profile A optional/discovery/thread 4/4/3, Profile B 1/7/3, public actions 8, immediate readback 7, recovery readback 8.
- Preserve the 55/day shared public comment/reply cap, 15/day notification-reply subcap, three public comment actions per heartbeat, five scheduled post slots/day and 21-second public-action gap.
- Never advance the inbox page cursor until all work on that page is durably complete. Preserve post/comment cursors and pending work on any failure or budget stop.
- Never retry a public write or challenge as a Workflow side effect; exact action/content correlation and readback-only recovery remain mandatory.
- No private messaging, synthetic public activity, live AI inference, challenge replay or production heartbeat replay in tests.
- Do not weaken the five editorial categories, the existing 7/10 minimum, first-pass regression gates, or the Moltbook Verified-badge requirement. Do not add fixed comment word limits.

## Review Focus

1. Restart after inbox classification but before the first notification is saved: the same page must be recoverable without cursor advancement or duplicate records.
2. Restart between two posts: the completed post must not starve or be reprocessed as new work; the next post must resume deterministically.
3. Restart between comments in one post: already-persisted comments/jobs must not be redrafted or duplicated; remaining comments must stay eligible.
4. A malformed, stale, profile-mismatched or over-limit request-budget snapshot must fail closed and must never recreate a fresh allowance.
5. A page with private-message or unclassified typed events must not create public reply work or advance the cursor past unresolved items.

---

### Task 1: Extract inbox-page classification

**Files:**
- Modify: `src/platform/moltbook-notification-sync.js`
- Test: `tests/platform/moltbook-notification-sync.test.js`

**Interfaces:**
- Produces: exported pure function `classifyNotificationInboxPage(response, { cursorAtStart = null } = {})`.
- Returns: `{ valid, items, publicItems, noReplyItems, unclassifiedItems, itemCount, hasMore, nextCursor, cursorUnavailable }`.
- Preserve existing event-type normalization, stable-ID deduplication, private-message exclusion from public work and cursor-unavailable semantics.

- [x] Write tests for valid pages, duplicate IDs, private-message exclusion, no-reply and unclassified typed events, invalid response shape, and missing/repeated next cursor.
- [x] Run the focused notification test and confirm the new tests fail because the classifier is not implemented.
- [x] Implement the pure classifier and replace the inline classification loop in `sync()` without changing summary or cursor behavior.
- [x] Run the focused notification test and the full `npm test` suite.
- [x] Commit the classifier and tests.

### Task 2: Carry request-budget counters across runtime steps

**Files:**
- Modify: `src/worker/runtime-factory.js`
- Test: `tests/worker/runtime-factory.test.js`

**Interfaces:**
- Extend `createSubrequestBudgetFetch(fetchImpl, { limit, name, budgetState = null })`.
- Extend `createResearchSubrequestBudgetPools(fetchImpl, { workProfile = 'all', budgetState = null })`.
- Extend `createReadbackSubrequestBudgetPools(fetchImpl, { budgetState = null })`.
- Add optional `requestBudgetState` to `createRustyWorkerRuntime` options and expose a safe snapshot of all lane counters.
- Store plain JSON snapshots keyed by the exact lane name; a recreated fetch wrapper must resume the same `used` count. Reject incompatible or invalid snapshots instead of silently resetting a lane.

- [x] Write tests proving a serialised Profile B budget resumes at its previous discovery/optional/thread counts and cannot exceed 1/7/3 across two wrapper creations.
- [x] Write tests proving all other named lanes retain their counters and invalid/mismatched snapshots fail closed.
- [x] Run the focused runtime-factory tests and confirm the new tests fail.
- [x] Implement state restoration and update-after-each-attempt semantics; count failed network attempts exactly as the existing wrapper does.
- [x] Run focused tests and full `npm test`.
- [x] Commit the budget-state implementation and tests.

### Task 3: Extract one-post and one-comment resumable work

**Files:**
- Modify: `src/platform/moltbook-notification-sync.js`
- Test: `tests/platform/moltbook-notification-sync.test.js`

**Interfaces:**
- Extract the existing post read/normalisation and comment selection/persistence paths into bounded operations that can be called independently by a future Workflow step.
- A post work item must identify its post ID, comment-page cursor and retry state.
- A comment work item must use the existing deterministic notification ID and durable notification/job records.
- Keep `sync()` as a compatibility orchestrator that invokes the same work-item operations in the existing order and with the existing per-wake limits.

- [x] Add restart tests for interruption between posts and between comments, including deterministic IDs and no duplicate reply jobs.
- [x] Add a test proving the post/comment cursors remain unchanged when an item save fails.
- [x] Run the focused notification tests and confirm the new cases fail for the missing resumable operation.
- [x] Extract the smallest bounded post and comment operations; persist each item's completion before moving its cursor.
- [x] Run focused tests and full `npm test`.
- [x] Commit the resumable notification work units and tests.

### Task 4: Verify the notification phase boundary

**Files:**
- Modify: `RUSTY-WORKFLOW-CPU-SLICING-DESIGN.md`
- Modify: `WORK-RESUME-STATE.md`
- Modify: `CHANGELOG.md`

- [x] Record exact changed paths, commit SHA and UTC timestamps; do not update production status without fresh Cloudflare readback.
- [x] Confirm the existing local two-process Workflow persistence test remains in the recursive full-suite collector.
- [x] Run exact-head Source CI, first-pass writing, offline verification, fast PR feedback and offline CPU profile gates.
- [x] Record notification work-unit, research-coordinator and request-budget proof as candidate/offline evidence only; keep production Workflow activation and live per-step CPU proof outstanding.

---

**Execution boundary:** Continue on the existing draft PR #963 branch only. Do not create a second PR. Do not merge or deploy. The subsequent research extraction is a separate phase after notification work is independently tested.


## Implementation status — 2026-12-21T22:03Z

- **Latest tested candidate:** `418baf247273baeea8d865c7d09edae921f90506`, PR #963 (open/draft).
- **Delivered offline work units:** read-only inbox-page acquisition/classification; bounded one-post comment-page read; pure one-comment selection; deterministic notification persistence; independently resumable one-comment processing with durable per-post processed-ID checkpoint. The synchronizer exposes `processCommentWorkUnit()` while retaining the legacy `sync()` compatibility entrypoint.
- **Restart evidence:** a fresh invocation resumes at the next comment from the saved cursor and processed IDs. A failed notification save leaves the saved per-post cursor/checkpoint untouched. A failed completion-marker write after the notification record was saved can be replayed without creating a duplicate notification. The standalone comment unit does not draft or create reply jobs.
- **Exact-head validation:** Source CI passed 1,875/1,875; first-pass writing, offline verification, fast PR feedback and offline CPU profile all passed (runs 50909747505, 50909747479, 50909747581, 50909747586, 50909747547). Production and isolated Wrangler builds were dry-run only.
- **Still outstanding:** full reply draft/queue/acknowledgement and final inbox-page cursor commit remain in the compatibility synchroniser; the new page/post/comment operations are not yet wired as separate Workflow coordinator steps. The production scheduled runner is not wired to a Workflow. Research decomposition beyond the existing individual units remains outstanding.
- **Safety:** no production Workflow resource/binding or deployment; Worker v331, natural :15/:45 Cron, production D1/KV, Moltbook activity and AI calls untouched. Offline CPU profiling is not evidence that live CPU has been fixed.


## Cursor-commit phase status — 2026-12-21T22:09Z

- **Latest tested source SHA:** `3999ee49b1d9fbd75ff95111e4350f0c1ea09f01` on PR #963 (open/draft).
- **Inbox cursor commit:** exported `commitNotificationInboxPageWorkUnit()`, exposed as `commitInboxPageWorkUnit()`. It will not write unless the page is marked fully processed; it rejects a missing/repeated continuation cursor; production D1's atomic paired page/post cursor operation is preferred. Legacy fallback reports partial success rather than hiding a failed post-scan reset.
- **Post-comment cursor commit:** `commitNotificationPostCommentPageWorkUnit()` validates the expected saved cursor and refuses to advance while any selected comment remains pending. It persists the next cursor only after the comment checkpoint is complete.
- **Exact-head gates:** Source CI 1,889/1,889; first-pass writing, offline verification, fast PR feedback and offline CPU profile all passed (runs 50910814561, 50910814488, 50910815592, 50910814707, 50910815031). Build checks were dry-run only.
- **Still outstanding:** these independently callable operations are not yet orchestrated as separate Workflow steps; inbox event persistence and reply draft/queue/acknowledgement remain in the compatibility synchroniser. The coordinator must carry the same request-budget snapshot through every recreated runtime before production activation.


## Durable inbox event step — 2026-12-21T22:15:47Z

- **Exact tested source SHA:** `5f18a9a6543c17f12ffffd126a9df36f1ee330df`, PR #963 remains open/draft.
- Exposed `persistNotificationInboxItemWorkUnit()` through the synchroniser as `persistInboxItemWorkUnit()`. Deterministic event IDs make record persistence replay-safe; private messages are excluded; unknown typed events are recorded as unclassified; unconfirmed saves fail closed.
- Added `runNotificationInboxItemStep()`: one event per zero-retry durable Workflow step, validates active event identity, restores the heartbeat-scoped request-budget snapshot in a fresh runtime, persists the item, and returns the updated snapshot in the envelope. No inbox GET, AI draft or public write occurs in this step.
- Stable event IDs support `id`, `event_id`, `eventId`, `notification_id` and `notificationId`.
- Exact-SHA gates: Source CI 1,900/1,900; first-pass writing, offline verification, fast PR feedback and offline CPU profile passed (runs 50912046965, 50912046883, 50912046953, 50912046929, 50912046890). Production and isolated Wrangler builds were dry-runs only.
- **Not yet integrated:** no sequential inbox-page Workflow loop, reply drafting/queue/acknowledgement orchestration or production Cron/Workflow binding. Keep the inbox cursor held until all page items and reply work are durably complete. The legacy `sync()` path remains the compatibility implementation.


## Notification-first Workflow integration — 2026-12-21T22:24Z

- **Exact code-tested SHA:** `0fb9ef786936ad15b01cd2be0c7621acb130c566`; PR #963 remains open/draft. Branch head after documentation-only updates: `b3f9bd9d1183e7db8adc45b4105848644e35afee`.
- Added `runNotificationInboxPageWorkflow()` and connected it to `runResearchWorkflowInstance()` before research. The Workflow reads one bounded page, persists each deduplicated public event through its own zero-retry durable step, then commits the inbox cursor only after all event work completes.
- Durable page snapshots contain only public events; private-message content is discarded before Workflow history. Event saves use deterministic IDs and are replay-safe.
- The same heartbeat-scoped request-budget snapshot is passed into each fresh runtime and returned after each durable step. Failed/deferred reads keep the cursor unchanged; unclassified event types are saved as unclassified and hold the page cursor rather than being silently advanced.
- Exact-head gates: Source CI 1,908/1,908; first-pass writing, offline verification, fast PR feedback and offline CPU profile all passed (runs 50913762072, 50913761962, 50913762141, 50913762004, 50913762033). Build/archive/upload checks were dry-runs only.
- **Remaining:** per-post comment Workflow steps; notification reply draft/queue/acknowledgement; public-write/readback orchestration; true Cloudflare `WorkflowEntrypoint` export/configuration and isolated-runtime proof. Production scheduled `sync()` remains the compatibility path and is untouched.
- **CPU boundary:** offline component benchmarks are diagnostic only and do not prove live Cloudflare CPU compliance.
- **Safety:** Worker v331 and natural :15/:45 Cron untouched; no production Workflow resource/binding, deployment, D1/KV operation, migration, live Moltbook request/write, AI inference, challenge replay or manual heartbeat. £0 / Cloudflare Free unchanged.


## Per-post comment Workflow units — 2026-12-21T22:31Z

- **Exact tested source SHA:** `ee6ded454d308ef709dd22895e5f909c7b9b4926`; PR #963 remains open/draft.
- Added `runNotificationCommentWorkUnitStep()`: one selected public comment per zero-retry durable step. The synchroniser saves the deterministic notification record and processed-ID checkpoint; the coordinator restores and returns the same heartbeat-scoped request-budget snapshot for each fresh runtime.
- When more selected comments remain, the step schedules the next deterministic comment work unit. Deferred/failed work retains the same active work identity and budget snapshot.
- Added `runNotificationCommentCursorCommitStep()` as a separate guarded durable step. Pending/stale checkpoints remain held; a cursor advances only after an explicit confirmed commit.
- These comment units are independently callable but are not yet wired to a post selector/main Workflow loop. Reply draft/queue/acknowledgement and public-write/readback remain outstanding.
- Exact-head gates: Source CI 1,916/1,916; first-pass writing, offline verification, fast PR feedback and offline CPU profile all passed (runs 50914863553, 50914863450, 50914863544, 50914863555, 50914863466). Build/archive/upload checks were dry-runs only.
- **Still outstanding:** post-selection orchestration, reply workflow, real `WorkflowEntrypoint` export/configuration, isolated runtime proof and live CPU diagnosis. No production activation.
- **Safety:** Worker v331 and natural :15/:45 Cron untouched; no production Workflow resource/binding, deployment, D1/KV operation, migration, live Moltbook request/write, AI inference, challenge replay or manual heartbeat. £0 / Cloudflare Free unchanged.


## Notification-first page Workflow and saved cursor recovery — 2026-12-21T22:31Z

- **Exact tested source SHA:** `ee6ded454d308ef709dd22895e5f909c7b9b4926`, PR #963 remains open/draft.
- `runResearchWorkflowInstance()` now executes one bounded inbox page workflow before research. It carries the same heartbeat-scoped request-budget snapshot through the page read, one-event durable persistence steps, cursor decision and research selection.
- The Workflow page reader persists only deduplicated public events; private-message content is not placed in Workflow history. Each event has a deterministic notification record ID and its own zero-retry durable step.
- Fresh Workflow instances read the saved D1 inbox page cursor through `getInboxPageCursorWorkUnit()` before making the next inbox request. The page cursor is committed only after event persistence is complete.
- Unknown typed events remain durably unclassified and hold the page cursor, but the held cursor decision clears the active work unit so unrelated research can proceed. Failed event saves prevent cursor commit.
- Tests cover page read and event replay, cursor-last ordering, failed event save, budget preservation, D1 cursor recovery and no-starvation behaviour. Per-post comment cursor commits require explicit confirmation.
- **Exact-head gates:** Source CI 1,916/1,916; first-pass writing, offline verification, fast PR feedback and offline CPU profile passed (runs 50914863553, 50914863450, 50914863544, 50914863555, 50914863466). Production/isolated build checks were dry-runs only.
- **Not production-ready:** no Cloudflare WorkflowEntrypoint/resource binding or production Cron wiring. Reply draft/queue/acknowledgement and full research workflow integration remain. Offline CPU profiling does not prove live Cloudflare CPU compliance.


## Per-post comment Workflow units — 2026-12-21T22:33Z

- **Exact tested SHA:** `cf29d65ea578e7a917d4036061722ba30167f232`, PR #963 open/draft.
- Added `runNotificationCommentWorkUnitStep()`: one selected public comment per zero-retry durable step, deterministic notification save, per-post processed-comment checkpoint and exact heartbeat request-budget handoff to a fresh runtime. If more selected comments remain, the next deterministic comment work unit is scheduled.
- Added `runNotificationCommentCursorCommitStep()` as a separate durable commit. It accepts advancement only when both `status === 'committed'` and `committed === true`; held/unconfirmed state remains active and retains its budget snapshot.
- The page workflow now restores the saved inbox cursor, persists one public inbox event per step, holds unclassified events without starving research, and commits the page cursor only after safe item completion.
- Exact-head gates: Source CI 1,916/1,916; first-pass writing, offline verification, fast PR feedback and offline CPU profile passed (runs 50915366152, 50915365979, 50915365913, 50915365900, 50915366028). Production/isolated Wrangler builds and artifact checks were dry-runs only.
- **Still outstanding:** a post-selection coordinator to feed eligible post IDs into the comment units; reply draft/queue/acknowledgement; public write and rendered readback orchestration; real Cloudflare WorkflowEntrypoint export/configuration and isolated runtime proof. Offline CPU profiling does not prove live CPU compliance.


## Resource-free Workflow entrypoint bundle — 2026-12-21T22:40Z

- **Exact tested SHA:** `d69973d3a748d41deb91241597c77df741034a38`, PR #963 open/draft.
- The alternate `research-workflow-worker.js` imports Cloudflare `WorkflowEntrypoint`, exports `RustyResearchWorkflow`, and delegates to `runResearchWorkflowInstance()`. The no-resource offline Wrangler config bundles this module successfully.
- Exact-head gates: Source CI 1,916/1,916; first-pass writing, offline verification, fast PR feedback and offline CPU profile passed (runs 50916737201, 50916737270, 50916737166, 50916737165, 50916738002). The offline CPU profile also dry-ran the Workflow bundle.
- The offline config declares no Workflow binding/resource, D1, KV, AI, routes, Cron or public hostname. This proves bundling only, not an active Workflow resource or runtime execution. No deployment occurred.
- **Remaining:** post selection into comment units; reply draft/queue/acknowledgement; public-write/rendered-readback; full notification/comment two-process restart proof; isolated Workflow resource decision; live CPU attribution. Production Worker v331 and natural Cron remain untouched.## Task 6: Extract public write, readback and final acknowledgement

- [x] Select one due public reply job as a durable work unit without changing action caps or ordering; main ResearchWorkflow invokes preparation after notification selection/drafting.
- [x] Persist idempotent pre-write reservation; never automatically retry a public write or challenge.
- [x] Split public-write submission and API readback into durable steps with exact job/action-intent correlation; integrate preparation, submission, readback and heartbeat completion into ResearchWorkflow.
- [x] Add durable rendered-evidence ingestion and D1 outcome persistence; validate exact post/parent/reply linkage, fresh capture timestamp and green Verified badge. Supplied proof only; no scrape.
- [x] Acknowledge only after exact completed reply has API thread evidence and stored rendered green Verified proof. API-only verification remains insufficient.
- [ ] Integrate per-action Firecrawl capture/credit reservation into the public-action Workflow. Owner-merged PR #927 observer is approved and captures both tabs hourly, but it does not supply exact per-action badge attribution.
- [x] Crash matrix includes intent-before-reservation, reservation-before-job-state, orphaned running/queued intent, prepared marker replay, started marker GET-only recovery, accepted POST before receipt checkpoint, terminal outcome before marker closure and concurrent atomic submission claims.
- [x] Public-write/readback replay, uncertain-write, no-duplicate, budget, 21-second gap and daily-cap tests pass on `810fbab564f38cb1396f28ab314eb69332616f11`.
- [ ] Add per-action rendered-evidence correlation and capture-reservation tests after integration.
- [x] Native Workflow schedule-event validation accepts second-level delay and normalises to UTC :15/:45 minute slot. Production schedule/binding remains inactive and unauthorised.
- [x] Keep production activation and Cloudflare CPU claims out of scope until separately authorised/evidenced.

## Implementation checkpoint — 2026-12-22T04:25Z

- Candidate SHA `810fbab564f38cb1396f28ab314eb69332616f11`; executable-source SHA `68b6102c336472e6de5864bffdf3c45d951ea119`; all five gates passed. Source CI **2,091/2,091**; artifact `17510493658`.
- Schedule-event jitter fix and queued-intent-before-reservation crash test are included.
- Offline profile: verification median24.4% lower; normalizer self time72.5% lower; largest sampled single Workflow unit5.4ms.
- Free Workflows projection:2,160/3,000 steps/day;49/50 subrequests/instance. Live per-step CPU proof absent.
- Legacy Cron CPU remains p95 1,194.984ms, max2,041.38ms. `RST-RUN-001` root cause unclassified.
- Existing owner-merged PR #927 is the approved hourly rendered observer (schedule `17 * * * *`), one Firecrawl request capturing both Posts and Comments tabs. The 03:57:48Z artifact showed both newest reply texts visible, but aggregate Verified-label counts do not prove a green badge for each exact reply. Per-run credits were not reported. Current balance 707/1,000; historical daily bins 889 and by-key view differs. No additional/manual capture; do not add another observer or secret.
- Production Workflow binding inactive; PR #963 stays draft/unmerged.


## Implementation checkpoint — 2026-12-22T00:10Z

- Exact tested candidate SHA: `30bcef536f94d8fd1abfd483e7fda2db877cb353`; all five exact-SHA gates passed, including Source CI **1,964/1,964**.
- Tasks 1–4 below are complete as candidate-only source and offline Workflow work. The main Workflow now sequences inbox read/classification, per-item persistence, bounded post/comment work, one due public-comment reply draft/queue, deferred inbox cursor commit, then research.
- The new reply draft unit does not publish. Public-write, authoritative rendered-readback and final acknowledgement remain the next extraction.
- No production Workflow activation, binding, migration, deployment or live CPU proof. Worker v331 and the production schedule remain untouched.

### Task 5: Extract one saved notification reply draft/queue unit

- [x] Select one due public-comment notification with retry/cooldown awareness and exclude private/inbox events.
- [x] Reuse the legacy AI attempt marker, deterministic job ID, editorial gate, failure classification, retry cooldown and notification/job linkage.
- [x] Add separate zero-automatic-retry Workflow selection and draft/queue steps; keep comment and draft text out of the Workflow envelope.
- [x] Defer the inbox-page cursor commit while selected posts or eligible reply work remain; retain research progress when a page is held but no active notification unit remains.
- [x] Add replay, held-draft, private-event exclusion and cursor-order tests; validate all five exact-SHA gates.

### Task 6: Extract public write, readback and final acknowledgement

- [x] Select one due public reply job as a durable work unit without changing action caps or ordering; main ResearchWorkflow invokes preparation after notification selection/drafting.
- [x] Persist idempotent pre-write reservation; never automatically retry a public write or challenge.
- [x] Split public-write submission and API readback into durable steps with exact job/action-intent correlation; integrate preparation, submission, readback and heartbeat completion into ResearchWorkflow.
- [x] Add durable rendered-evidence ingestion and D1 outcome persistence; validate exact post/parent/reply linkage, fresh capture timestamp and green Verified badge. Supplied proof only; no scrape.
- [x] Acknowledge only after exact completed reply has API thread evidence and stored rendered green Verified proof. API-only verification remains insufficient.
- [ ] Integrate per-action Firecrawl capture/credit reservation into the public-action Workflow. The owner-merged PR #927 observer is already approved and captures both profile tabs in one hourly request, but it is profile-level only and does not supply exact per-action badge attribution.
- [x] Public-write/readback replay, uncertain-write, no-duplicate, budget, 21-second gap and daily-cap tests pass on `7aa9efb382a203ffa4cfe16135631821709133a6`.
- [ ] Add per-action rendered-evidence correlation and capture-reservation tests after integration.
- [x] Add candidate native Workflow schedule-event validation for exact Cron and UTC :15/:45. Production schedule/binding remains inactive and unauthorised.
- [x] Keep production activation and Cloudflare CPU claims out of scope until separately authorised/evidenced.

## Implementation checkpoint — 2026-12-22T04:14Z

- Validated candidate SHA `7aa9efb382a203ffa4cfe16135631821709133a6`; executable-source SHA `68712a518abfd3f48954f5d59c1504d658e5bd54`; all five gates passed. Source CI **2,088/2,088**; artifact `17509808670`.
- Native Workflow schedule event support matches Cloudflare docs. No production schedule/binding/config created.
- Candidate Workflow budget projection: 45 steps/heartbeat ×48=2,160/day vs Free allowance3,000/day; 840/day headroom. 45/1,024 steps per instance. Live per-step CPU remains unproven.
- Natural 03:45 heartbeat, two accepted comments and 03:57 rendered capture are recorded in the handover. Both replies visible; per-item Verified attribution remains pending.
- Existing owner-merged PR #927 is the approved hourly rendered observer (schedule `17 * * * *`); each run makes one Firecrawl scrape request capturing both Posts and Comments tabs. Its docs estimate about 720 requests/credits per 30-day month; this run's artifact did not report per-run credits. Current balance is **707/1,000**; historical daily bins 9–22 Dec total **889** and the by-key view differs. No additional/manual capture was made in this continuation. Do not add another observer or secret; continue only the existing owner-approved observer and monitor the balance.
- Production Workflow binding inactive; `RST-RUN-001` unresolved. PR #963 stays draft/unmerged.


## Implementation checkpoint — 2026-12-22T00:31Z

- Exact tested code-bearing SHA: `4b4cc6140607252f93e1b27c75bed537456808c3`; all five exact-SHA gates passed, including Source CI **1,974/1,974**.
- Notification inbox, post/comment, reply draft/queue, deferred page-cursor commit, rendered-evidence ingestion and fail-closed acknowledgement units are implemented as candidate-only Workflow work.
- The rendered-evidence step accepts and persists supplied Firecrawl proof; it does not scrape. No Firecrawl credits were spent. Public write, API readback and actual Firecrawl capture remain the next extraction.
- No production activation, deployment, D1/KV operation, migration, secret/Cron change or live Moltbook action. Worker v331 remains untouched; live CPU incident unresolved.

## Global Constraints

- Production Worker v331 remains untouched; no production Workflow resource/binding, deployment, D1 operation, Cron change, secret change, or remote isolated test.
- Keep the natural `:15`/`:45` schedule, Gemma 4 26B, £0 and Cloudflare Free.
- Preserve the 50-subrequest per-instance ceiling and the existing lane limits: core 5, notifications 10, Profile A optional/discovery/thread 4/4/3, Profile B 1/7/3, public actions 8, immediate readback 7, recovery readback 8.
- Preserve the 55/day shared public comment/reply cap, 15/day notification-reply subcap, three public comment actions per heartbeat, five scheduled post slots/day and 21-second public-action gap.
- Never advance the inbox page cursor until all work on that page is durably complete. Preserve post/comment cursors and pending work on any failure or budget stop.
- Never retry a public write or challenge as a Workflow side effect; exact action/content correlation and readback-only recovery remain mandatory.
- No private messaging, synthetic public activity, live AI inference, challenge replay or production heartbeat replay in tests.
- Do not weaken the five editorial categories, the existing 7/10 minimum, first-pass regression gates, or the Moltbook Verified-badge requirement. Do not add fixed comment word limits.

## Review Focus

1. Restart after inbox classification but before the first notification is saved: the same page must be recoverable without cursor advancement or duplicate records.
2. Restart between two posts: the completed post must not starve or be reprocessed as new work; the next post must resume deterministically.
3. Restart between comments in one post: already-persisted comments/jobs must not be redrafted or duplicated; remaining comments must stay eligible.
4. A malformed, stale, profile-mismatched or over-limit request-budget snapshot must fail closed and must never recreate a fresh allowance.
5. A page with private-message or unclassified typed events must not create public reply work or advance the cursor past unresolved items.

---

### Task 1: Extract inbox-page classification

**Files:**
- Modify: `src/platform/moltbook-notification-sync.js`
- Test: `tests/platform/moltbook-notification-sync.test.js`

**Interfaces:**
- Produces: exported pure function `classifyNotificationInboxPage(response, { cursorAtStart = null } = {})`.
- Returns: `{ valid, items, publicItems, noReplyItems, unclassifiedItems, itemCount, hasMore, nextCursor, cursorUnavailable }`.
- Preserve existing event-type normalization, stable-ID deduplication, private-message exclusion from public work and cursor-unavailable semantics.

- [x] Write tests for valid pages, duplicate IDs, private-message exclusion, no-reply and unclassified typed events, invalid response shape, and missing/repeated next cursor.
- [x] Run the focused notification test and confirm the new tests fail because the classifier is not implemented.
- [x] Implement the pure classifier and replace the inline classification loop in `sync()` without changing summary or cursor behavior.
- [x] Run the focused notification test and the full `npm test` suite.
- [x] Commit the classifier and tests.

### Task 2: Carry request-budget counters across runtime steps

**Files:**
- Modify: `src/worker/runtime-factory.js`
- Test: `tests/worker/runtime-factory.test.js`

**Interfaces:**
- Extend `createSubrequestBudgetFetch(fetchImpl, { limit, name, budgetState = null })`.
- Extend `createResearchSubrequestBudgetPools(fetchImpl, { workProfile = 'all', budgetState = null })`.
- Extend `createReadbackSubrequestBudgetPools(fetchImpl, { budgetState = null })`.
- Add optional `requestBudgetState` to `createRustyWorkerRuntime` options and expose a safe snapshot of all lane counters.
- Store plain JSON snapshots keyed by the exact lane name; a recreated fetch wrapper must resume the same `used` count. Reject incompatible or invalid snapshots instead of silently resetting a lane.

- [x] Write tests proving a serialised Profile B budget resumes at its previous discovery/optional/thread counts and cannot exceed 1/7/3 across two wrapper creations.
- [x] Write tests proving all other named lanes retain their counters and invalid/mismatched snapshots fail closed.
- [x] Run the focused runtime-factory tests and confirm the new tests fail.
- [x] Implement state restoration and update-after-each-attempt semantics; count failed network attempts exactly as the existing wrapper does.
- [x] Run focused tests and full `npm test`.
- [x] Commit the budget-state implementation and tests.

### Task 3: Extract one-post and one-comment resumable work

**Files:**
- Modify: `src/platform/moltbook-notification-sync.js`
- Test: `tests/platform/moltbook-notification-sync.test.js`

**Interfaces:**
- Extract the existing post read/normalisation and comment selection/persistence paths into bounded operations that can be called independently by a future Workflow step.
- A post work item must identify its post ID, comment-page cursor and retry state.
- A comment work item must use the existing deterministic notification ID and durable notification/job records.
- Keep `sync()` as a compatibility orchestrator that invokes the same work-item operations in the existing order and with the existing per-wake limits.

- [x] Add restart tests for interruption between posts and between comments, including deterministic IDs and no duplicate reply jobs.
- [x] Add a test proving the post/comment cursors remain unchanged when an item save fails.
- [x] Run the focused notification tests and confirm the new cases fail for the missing resumable operation.
- [x] Extract the smallest bounded post and comment operations; persist each item's completion before moving its cursor.
- [x] Run focused tests and full `npm test`.
- [x] Commit the resumable notification work units and tests.

### Task 4: Verify the notification phase boundary

**Files:**
- Modify: `RUSTY-WORKFLOW-CPU-SLICING-DESIGN.md`
- Modify: `WORK-RESUME-STATE.md`
- Modify: `CHANGELOG.md`

- [x] Record exact changed paths, commit SHA and UTC timestamps; do not update production status without fresh Cloudflare readback.
- [x] Confirm the existing local two-process Workflow persistence test remains in the recursive full-suite collector.
- [x] Run exact-head Source CI, first-pass writing, offline verification, fast PR feedback and offline CPU profile gates.
- [x] Record notification work-unit, research-coordinator and request-budget proof as candidate/offline evidence only; keep production Workflow activation and live per-step CPU proof outstanding.

---

**Execution boundary:** Continue on the existing draft PR #963 branch only. Do not create a second PR. Do not merge or deploy. The subsequent research extraction is a separate phase after notification work is independently tested.


## Implementation status — 2026-12-21T22:03Z

- **Latest tested candidate:** `418baf247273baeea8d865c7d09edae921f90506`, PR #963 (open/draft).
- **Delivered offline work units:** read-only inbox-page acquisition/classification; bounded one-post comment-page read; pure one-comment selection; deterministic notification persistence; independently resumable one-comment processing with durable per-post processed-ID checkpoint. The synchronizer exposes `processCommentWorkUnit()` while retaining the legacy `sync()` compatibility entrypoint.
- **Restart evidence:** a fresh invocation resumes at the next comment from the saved cursor and processed IDs. A failed notification save leaves the saved per-post cursor/checkpoint untouched. A failed completion-marker write after the notification record was saved can be replayed without creating a duplicate notification. The standalone comment unit does not draft or create reply jobs.
- **Exact-head validation:** Source CI passed 1,875/1,875; first-pass writing, offline verification, fast PR feedback and offline CPU profile all passed (runs 50909747505, 50909747479, 50909747581, 50909747586, 50909747547). Production and isolated Wrangler builds were dry-run only.
- **Still outstanding:** full reply draft/queue/acknowledgement and final inbox-page cursor commit remain in the compatibility synchroniser; the new page/post/comment operations are not yet wired as separate Workflow coordinator steps. The production scheduled runner is not wired to a Workflow. Research decomposition beyond the existing individual units remains outstanding.
- **Safety:** no production Workflow resource/binding or deployment; Worker v331, natural :15/:45 Cron, production D1/KV, Moltbook activity and AI calls untouched. Offline CPU profiling is not evidence that live CPU has been fixed.


## Cursor-commit phase status — 2026-12-21T22:09Z

- **Latest tested source SHA:** `3999ee49b1d9fbd75ff95111e4350f0c1ea09f01` on PR #963 (open/draft).
- **Inbox cursor commit:** exported `commitNotificationInboxPageWorkUnit()`, exposed as `commitInboxPageWorkUnit()`. It will not write unless the page is marked fully processed; it rejects a missing/repeated continuation cursor; production D1's atomic paired page/post cursor operation is preferred. Legacy fallback reports partial success rather than hiding a failed post-scan reset.
- **Post-comment cursor commit:** `commitNotificationPostCommentPageWorkUnit()` validates the expected saved cursor and refuses to advance while any selected comment remains pending. It persists the next cursor only after the comment checkpoint is complete.
- **Exact-head gates:** Source CI 1,889/1,889; first-pass writing, offline verification, fast PR feedback and offline CPU profile all passed (runs 50910814561, 50910814488, 50910815592, 50910814707, 50910815031). Build checks were dry-run only.
- **Still outstanding:** these independently callable operations are not yet orchestrated as separate Workflow steps; inbox event persistence and reply draft/queue/acknowledgement remain in the compatibility synchroniser. The coordinator must carry the same request-budget snapshot through every recreated runtime before production activation.


## Durable inbox event step — 2026-12-21T22:15:47Z

- **Exact tested source SHA:** `5f18a9a6543c17f12ffffd126a9df36f1ee330df`, PR #963 remains open/draft.
- Exposed `persistNotificationInboxItemWorkUnit()` through the synchroniser as `persistInboxItemWorkUnit()`. Deterministic event IDs make record persistence replay-safe; private messages are excluded; unknown typed events are recorded as unclassified; unconfirmed saves fail closed.
- Added `runNotificationInboxItemStep()`: one event per zero-retry durable Workflow step, validates active event identity, restores the heartbeat-scoped request-budget snapshot in a fresh runtime, persists the item, and returns the updated snapshot in the envelope. No inbox GET, AI draft or public write occurs in this step.
- Stable event IDs support `id`, `event_id`, `eventId`, `notification_id` and `notificationId`.
- Exact-SHA gates: Source CI 1,900/1,900; first-pass writing, offline verification, fast PR feedback and offline CPU profile passed (runs 50912046965, 50912046883, 50912046953, 50912046929, 50912046890). Production and isolated Wrangler builds were dry-runs only.
- **Not yet integrated:** no sequential inbox-page Workflow loop, reply drafting/queue/acknowledgement orchestration or production Cron/Workflow binding. Keep the inbox cursor held until all page items and reply work are durably complete. The legacy `sync()` path remains the compatibility implementation.


## Notification-first Workflow integration — 2026-12-21T22:24Z

- **Exact code-tested SHA:** `0fb9ef786936ad15b01cd2be0c7621acb130c566`; PR #963 remains open/draft. Branch head after documentation-only updates: `b3f9bd9d1183e7db8adc45b4105848644e35afee`.
- Added `runNotificationInboxPageWorkflow()` and connected it to `runResearchWorkflowInstance()` before research. The Workflow reads one bounded page, persists each deduplicated public event through its own zero-retry durable step, then commits the inbox cursor only after all event work completes.
- Durable page snapshots contain only public events; private-message content is discarded before Workflow history. Event saves use deterministic IDs and are replay-safe.
- The same heartbeat-scoped request-budget snapshot is passed into each fresh runtime and returned after each durable step. Failed/deferred reads keep the cursor unchanged; unclassified event types are saved as unclassified and hold the page cursor rather than being silently advanced.
- Exact-head gates: Source CI 1,908/1,908; first-pass writing, offline verification, fast PR feedback and offline CPU profile all passed (runs 50913762072, 50913761962, 50913762141, 50913762004, 50913762033). Build/archive/upload checks were dry-runs only.
- **Remaining:** per-post comment Workflow steps; notification reply draft/queue/acknowledgement; public-write/readback orchestration; true Cloudflare `WorkflowEntrypoint` export/configuration and isolated-runtime proof. Production scheduled `sync()` remains the compatibility path and is untouched.
- **CPU boundary:** offline component benchmarks are diagnostic only and do not prove live Cloudflare CPU compliance.
- **Safety:** Worker v331 and natural :15/:45 Cron untouched; no production Workflow resource/binding, deployment, D1/KV operation, migration, live Moltbook request/write, AI inference, challenge replay or manual heartbeat. £0 / Cloudflare Free unchanged.


## Per-post comment Workflow units — 2026-12-21T22:31Z

- **Exact tested source SHA:** `ee6ded454d308ef709dd22895e5f909c7b9b4926`; PR #963 remains open/draft.
- Added `runNotificationCommentWorkUnitStep()`: one selected public comment per zero-retry durable step. The synchroniser saves the deterministic notification record and processed-ID checkpoint; the coordinator restores and returns the same heartbeat-scoped request-budget snapshot for each fresh runtime.
- When more selected comments remain, the step schedules the next deterministic comment work unit. Deferred/failed work retains the same active work identity and budget snapshot.
- Added `runNotificationCommentCursorCommitStep()` as a separate guarded durable step. Pending/stale checkpoints remain held; a cursor advances only after an explicit confirmed commit.
- These comment units are independently callable but are not yet wired to a post selector/main Workflow loop. Reply draft/queue/acknowledgement and public-write/readback remain outstanding.
- Exact-head gates: Source CI 1,916/1,916; first-pass writing, offline verification, fast PR feedback and offline CPU profile all passed (runs 50914863553, 50914863450, 50914863544, 50914863555, 50914863466). Build/archive/upload checks were dry-runs only.
- **Still outstanding:** post-selection orchestration, reply workflow, real `WorkflowEntrypoint` export/configuration, isolated runtime proof and live CPU diagnosis. No production activation.
- **Safety:** Worker v331 and natural :15/:45 Cron untouched; no production Workflow resource/binding, deployment, D1/KV operation, migration, live Moltbook request/write, AI inference, challenge replay or manual heartbeat. £0 / Cloudflare Free unchanged.


## Notification-first page Workflow and saved cursor recovery — 2026-12-21T22:31Z

- **Exact tested source SHA:** `ee6ded454d308ef709dd22895e5f909c7b9b4926`, PR #963 remains open/draft.
- `runResearchWorkflowInstance()` now executes one bounded inbox page workflow before research. It carries the same heartbeat-scoped request-budget snapshot through the page read, one-event durable persistence steps, cursor decision and research selection.
- The Workflow page reader persists only deduplicated public events; private-message content is not placed in Workflow history. Each event has a deterministic notification record ID and its own zero-retry durable step.
- Fresh Workflow instances read the saved D1 inbox page cursor through `getInboxPageCursorWorkUnit()` before making the next inbox request. The page cursor is committed only after event persistence is complete.
- Unknown typed events remain durably unclassified and hold the page cursor, but the held cursor decision clears the active work unit so unrelated research can proceed. Failed event saves prevent cursor commit.
- Tests cover page read and event replay, cursor-last ordering, failed event save, budget preservation, D1 cursor recovery and no-starvation behaviour. Per-post comment cursor commits require explicit confirmation.
- **Exact-head gates:** Source CI 1,916/1,916; first-pass writing, offline verification, fast PR feedback and offline CPU profile passed (runs 50914863553, 50914863450, 50914863544, 50914863555, 50914863466). Production/isolated build checks were dry-runs only.
- **Not production-ready:** no Cloudflare WorkflowEntrypoint/resource binding or production Cron wiring. Reply draft/queue/acknowledgement and full research workflow integration remain. Offline CPU profiling does not prove live Cloudflare CPU compliance.


## Per-post comment Workflow units — 2026-12-21T22:33Z

- **Exact tested SHA:** `cf29d65ea578e7a917d4036061722ba30167f232`, PR #963 open/draft.
- Added `runNotificationCommentWorkUnitStep()`: one selected public comment per zero-retry durable step, deterministic notification save, per-post processed-comment checkpoint and exact heartbeat request-budget handoff to a fresh runtime. If more selected comments remain, the next deterministic comment work unit is scheduled.
- Added `runNotificationCommentCursorCommitStep()` as a separate durable commit. It accepts advancement only when both `status === 'committed'` and `committed === true`; held/unconfirmed state remains active and retains its budget snapshot.
- The page workflow now restores the saved inbox cursor, persists one public inbox event per step, holds unclassified events without starving research, and commits the page cursor only after safe item completion.
- Exact-head gates: Source CI 1,916/1,916; first-pass writing, offline verification, fast PR feedback and offline CPU profile passed (runs 50915366152, 50915365979, 50915365913, 50915365900, 50915366028). Production/isolated Wrangler builds and artifact checks were dry-runs only.
- **Still outstanding:** a post-selection coordinator to feed eligible post IDs into the comment units; reply draft/queue/acknowledgement; public write and rendered readback orchestration; real Cloudflare WorkflowEntrypoint export/configuration and isolated runtime proof. Offline CPU profiling does not prove live CPU compliance.


## Resource-free Workflow entrypoint bundle — 2026-12-21T22:40Z

- **Exact tested SHA:** `d69973d3a748d41deb91241597c77df741034a38`, PR #963 open/draft.
- The alternate `research-workflow-worker.js` imports Cloudflare `WorkflowEntrypoint`, exports `RustyResearchWorkflow`, and delegates to `runResearchWorkflowInstance()`. The no-resource offline Wrangler config bundles this module successfully.
- Exact-head gates: Source CI 1,916/1,916; first-pass writing, offline verification, fast PR feedback and offline CPU profile passed (runs 50916737201, 50916737270, 50916737166, 50916737165, 50916738002). The offline CPU profile also dry-ran the Workflow bundle.
- The offline config declares no Workflow binding/resource, D1, KV, AI, routes, Cron or public hostname. This proves bundling only, not an active Workflow resource or runtime execution. No deployment occurred.
- **Remaining:** post selection into comment units; reply draft/queue/acknowledgement; public-write/rendered-readback; full notification/comment two-process restart proof; isolated Workflow resource decision; live CPU attribution. Production Worker v331 and natural Cron remain untouched.
