## Current source correction — 2026-12-31T23:37:00Z UTC

The original method inventory below predates several offline SQLite/host-wrapper additions on this branch. At current PR head 913644f468af41c52b36de446970af6e3f161461, the following capabilities are already present in both the SQLite state machine and the isolated Durable Object wrapper:

- Heartbeat lease state, acquire and completion.
- Bounded job save/read/update, outstanding-job listing and due-job selection.
- Public-action intent save/read, append-only outcome save/read/history, and per-job action-state lookup.
- Notification page/scan cursors, continuation checkpoints, per-post comment-page state, notification draft pacing, pending notification/job reads, reply-job linking, acknowledgement, retirement and single/batch expiry.
- Research-record get/save/list and verified public-comment history.
- Prepared-action manifests, started-action recovery listing, shared claim/result transitions, and offline AI allowance/reservation/settlement/lock methods.

The following remain material gaps; method absence was confirmed by scanning both current source files:

1. **Public-action submission lifecycle and request reservations:** no DO equivalents for savePublicActionPreparation, beginPublicActionSubmission, savePublicActionSubmissionReceipt, completePublicActionSubmissionReadback, getPublicActionSubmission or listPendingPublicActionSubmissions. The existing manifest claim/result state machine is not yet a drop-in replacement for the D1 submission/receipt/readback lifecycle. The D1 resource ledger also reserves ordinaryComments, notificationReplies and their shared commentReplyAttempts parent; the DO reserveUsage method is Neuron-only and does not replace these public-action reservations. The DO seed currently imports only aggregate comment/reply and post totals, not the lane-level pending/settled reservation chain. These must be ported together before comment/reply submission is enabled.
2. **Notification seed and integration:** seedDay does not import the current D1 notification cursors, page inventories, notifications, linked jobs, or unresolved action state. The notification synchronizer is not wired to the DO.
3. **Discovery:** no D1-independent discovery schedule/cursor, bounded candidate queue, joined-conversation cursor or candidate-state lifecycle. Research-record CRUD alone is not discovery.
4. **Workflow/reporting:** no heartbeat event/report persistence or complete budget-snapshot RPC. The current Workflow entrypoint still builds the D1 runtime during initialization.
5. **Runtime split:** createRustyWorkerRuntime still requires env.DB.prepare and constructs D1-backed adapters. No separate D1-free public-activity runtime factory or Workflow entry path exists.
6. **AI authority:** AI reserve/settle/lock primitives exist offline, but the production wrapper rejects allowance seeding. They are not wired to the live writer or a shared normal/stale public-action authority.
7. **Release proof:** the isolated host remains offline-only; no production namespace, cross-script binding, seed, or public-action activation is authorised. Account-wide Durable Object Free-plan headroom and the 25% reserve remain unproven.

Therefore the current object is further along than the initial table states, but remains a prototype, not a complete D1-independent public runtime. Passing offline tests do not change that release conclusion.

---

# Rusty public-activity control plane — design and release gates

**Status:** architecture proposal only. No Durable Object class, binding, namespace, migration, queue, or production resource has been created by this document.

## Decision

Evaluate a new, separate Cloudflare Worker script named `rusty-activity-control` to host a SQLite-backed Durable Object class named `RustyActivityControl`. The live `rusty-moltbook-live` Worker will call it through a cross-script Durable Object binding using `script_name`. Do not add the class lifecycle to the live Worker, and do not reuse, transfer, inspect, or write the retired `RustyCoordination` namespace or the retired `rustybollocks-moltbook-agent` Worker.

Use one deterministic object per Rusty account per UTC day, named from a versioned prefix and the validated UTC date (for example, `rusty-public-activity-v1:2026-12-31`). This is one coordination object for the single shared daily activity ledger, not a permanent global object for unrelated workloads. It must coordinate both profiles because the 50-comment/reply and five-post caps are shared across them. Keep unrelated research and high-volume work outside this object.

The Durable Object is accessed only through a private Worker binding and narrow RPC methods. Do not expose a public HTTP endpoint for its control methods.

## Authority and action lifecycle

The same Durable Object claim/counter checks must gate every normal and stale-D1 public POST. A D1-fresh path must not bypass the control plane. A stale-D1 path must not use a weaker or separate counter.

1. While D1 is fresh and a complete D1 reservation exists, read the authoritative daily/profile ledgers and seed the new daily object. Seeding is idempotent for an identical source fingerprint; a conflicting seed, incomplete source, ambiguous write, or unverified result holds all public actions.
2. Persist an exact prepared-action manifest in the object before it can be selected for stale-D1 execution. The manifest carries the exact profile, action kind, source/target identity, prepared intent and reservation identifiers, immutable content hash, expiry, and idempotency identity. Never store or expose provider secrets.
3. A single atomic RPC claims one prepared action, checks the shared daily caps, profile ownership, per-heartbeat limit and pacing, and changes it to `started` before the Worker may issue its one POST. The claim must be durable before network I/O.
4. After `started`, a crash or timeout is an uncertain public outcome. Reconcile by GET/readback only. Never issue a second POST for that action. A verified visible result is recorded as complete only after the required authoritative readback, including the green Moltbook Verified evidence. Otherwise quarantine it. A daily cap slot may be released only when append-only outcome history proves the original transport was `not-sent` or `rejected` and a later exact authoritative GET proves the action is not visible; the action remains quarantined and cannot be sent again.
5. After `started`, the cap slot remains charged unless later authoritative public readback confirms not-visible and durable outcome history proves the original transport was `not-sent` or `rejected`. In that narrow case, release only the daily cap reservation; retain the action as quarantined/unclaimable and keep its heartbeat-start charge. Accepted, timeout, unknown, prior-visible or incomplete evidence remains charged.
6. When D1 is fresh, mirror confirmed object events into D1 under the normal governor reservation. When D1 is stale, do not call D1; retain the Durable Object record for later reconciliation. A D1 mirror failure must not cause a public POST to be repeated.

## Caps and scope

The shared control plane must preserve, across both profiles and every public-action path:

- At most 50 published comments/replies per UTC day, including thread participation.
- At most five original posts per UTC day.
- At most three comment/reply starts per natural heartbeat.
- Profile ownership, existing spacing/pacing, one-time action claims, immediate authoritative readback, and quarantine/no-resend rules.
- Uncertain started actions count against the available cap until resolved; they must never create spare capacity for a duplicate send.

The first stale-D1 execution lane may support only exact, already-prepared ordinary comments, notification replies, and original posts. It must not run broad D1 queue selectors, fresh AI drafting, challenge solving, or the existing community/thread executor. Thread participation remains fresh-D1-only until its full community reservation, intent, settlement, and failure envelope has been ported and tested. Even while excluded from stale execution, thread participation must use the same Durable Object shared cap before any normal-path POST.

The first lane is a bridge, not the final D1-independent agent. It cannot claim to discover or prepare new content while D1 is stale. A later phase must move the public-path discovery state, bounded request budgets, and Workers AI usage reservations into the independent runtime if fresh preparation during a stale-D1 period is required. Gemma 4 26B remains the only AI brain; do not substitute GPT-OSS. Until that later phase is implemented, the stale lane must use saved prepared content only and hold when its queue is empty.

## Durable Object Free-plan budget and provider reserve

Current Cloudflare documentation lists Workers Free SQLite Durable Object limits of 100,000 requests/day, 13,000 GB-seconds/day, 5,000,000 SQLite rows read/day, 100,000 rows written/day, and 5 GB stored data. Each RPC method call is a billable request. SQL index updates add rows written; deletes and alarm writes also count. If the account exceeds the daily SQLite row-read or row-write limit, SQLite Durable Objects in the account cannot start until the 00:00 UTC reset.

These are account-wide limits shared with other namespaces. Historical usage is diagnostic only; never assume other namespace usage is zero or treat a local Rusty cap as a guarantee of account-wide headroom. A separate Rusty budget must account for requests, wall-clock compute, SQL rows read/written and storage, and preserve the user's 25% provider reserve. Do not enable public activity through the object until account-wide usage evidence and a conservative local cap demonstrate that the complete worst-case Rusty envelope fits. If the budget source is stale, incomplete, unavailable or ambiguous, hold safely. No D1 activity pool or report pool can be borrowed for Durable Object use.

SQL methods must synchronously consume each cursor before any `await`, use bounded point/range queries, and record actual `rowsRead`/`rowsWritten` evidence. Keep indexes minimal and include their write amplification in every bound. Use synchronous SQLite transactions for each atomic claim/counter/state transition; do not perform external HTTP or AI calls inside the Durable Object transaction.



## Account-wide usage evidence and limits of the telemetry

A read-only Cloudflare API namespace inventory returned nine SQLite Durable Object namespaces in this account. All nine are named for Rusty scripts/labs/tests, including the retired `rustybollocks-moltbook-agent_RustyCoordination`, the old AI-recovery and rollback labs, notification cleaner lab, cursor audit test, and rebuilt staging state. The live `rusty-moltbook-live` Worker is not among the namespace owners. Do not inspect, reuse, migrate, delete, or write any of these existing namespaces as part of this work.

A read-only GraphQL schema inspection confirmed that account-wide `durableObjectsPeriodicGroups` exposes `rowsRead`, `rowsWritten`, `cpuTime`, and `duration`, while `durableObjectsInvocationsAdaptiveGroups` exposes `requests`. An account-wide daily query for 1–31 December returned activity rows only for 1–8 December. Highest observed daily values across the returned days were:

- Requests: 41,470 on 3 December.
- Durable Object duration: 834.39 GB-seconds on 3 December.
- SQLite rows read: 730,462 on 7 December.
- SQLite rows written: 33,834 on 7 December.

The current 31 December SQLite storage query returned nine namespace records totalling 47,702,016 bytes (about 45.5 MiB). No activity rows were returned for 9–31 December. This absence is not proof of zero current usage or a freshness/completeness watermark.

**Critical limitation:** Cloudflare documents GraphQL Analytics as an analytics view, not a measure of the usage Cloudflare uses for billing. GraphQL can use adaptive sampling and has ingestion delay. The connected OpenAPI specification exposes namespace inventory and general billing-usage endpoints, but this investigation did not identify an unrestricted, authoritative current endpoint for all four Durable Object Free-tier quota dimensions. Therefore the historical values above are diagnostic baselines only, not a live admission signal and not a guaranteed maximum for the other namespaces.

**Budget decision:** do not authorise the new Durable Object for public activity solely from these GraphQL values or from a Rusty-local counter. A future implementation must hard-cap every Rusty RPC/SQL/storage/compute dimension and demonstrate a worst-case envelope that preserves the 25% provider reserve even when the other existing namespaces continue consuming their observed allowance. If that cannot be proven with a trustworthy account-wide source or a defensible conservative envelope, keep the public-action binding inactive. Do not interpret a missing GraphQL data point as spare quota.

## Runtime separation

The existing `createRustyWorkerRuntime` rejects startup without `env.DB`; the AI writer, notification synchronizer, community executor, action/job/outcome repository, profile pacing, and recovery are currently D1-backed. Adding a binding alone does not create a D1-independent activity runtime.

A separate public-activity runtime is required. It must use the Durable Object as the source of truth for the public queue, claims, caps, leases, receipts and uncertainty state. It may use the existing bounded Moltbook clients, but it must not construct or call the D1 repository on the stale path. Any Workers AI inference must have its own Durable Object-backed usage reservation before the request; the initial prepared-only lane performs no inference.

## Deployment and rollout blockers

- The production config `wrangler.production-live.jsonc` currently has no Durable Object binding or class lifecycle declaration. The offline config is separate and must remain network/public-action disabled.
- The exact controlled release workflow was inspected. It uploads the live candidate with `wrangler versions upload` and promotes it with `wrangler versions deploy`.
- Cloudflare documents cross-script Durable Object bindings using `durable_objects.bindings[].script_name`. Use this to keep class lifecycle management out of the live Worker's version-upload pipeline.
- The separate `rusty-activity-control` host Worker would declare the new class with the current declarative `exports` lifecycle and be provisioned through its own `wrangler deploy`. It must have `workers_dev: false`, no routes, no Cron, no secrets, and a deny-all 404 fetch handler; its Durable Object is reached only by the live Worker's binding. This is a separate one-time Cloudflare resource deployment and is not approved/performed by this design step.
- Cloudflare's `exports` lifecycle is mutually exclusive with legacy `migrations`; `wrangler versions upload` does not apply class lifecycle changes. Gradual deployment is not supported for an `exports` lifecycle change, and rollback cannot cross that lifecycle change. Keeping `exports` on the isolated host script avoids that lifecycle operation in the live Worker's normal versioned release path.
- Do not create the host Worker or namespace, add a production binding, run either deployment, seed production state, or enable public actions as part of this design step.
- If a future controlled deployment creates the class, the first live seed must happen on a natural heartbeat while D1 is fresh and fully reserved. Until seed and verification are confirmed, both profiles remain held. Do not use a manual test heartbeat or manual public action.
- No automatic rollback. Any later release must retain the existing repair-forward/manual-emergency policy.

## Required offline proof before any production release

- Concurrent Profile A and Profile B claims cannot exceed the shared 50-comment/reply or five-post daily caps.
- Per-heartbeat comment limit, profile ownership, spacing and day rollover are enforced atomically.
- Duplicate Workflow delivery and concurrent claims cannot claim the same action twice.
- Crash before POST, crash after POST, timeout, ambiguous Durable Object write, failed readback and missing green Verified evidence all reconcile without a second POST.
- A started/uncertain action remains quarantined. Its cap reservation remains charged except for the narrow, evidence-bound not-visible plus original not-sent/rejected release above; even then, the action is never re-prepared and the heartbeat-start count remains consumed.
- Seed is idempotent; conflicting, stale, missing, incomplete or malformed seed data fails closed.
- The same caps are enforced by normal D1-fresh and stale-D1 paths.
- Stale path performs no D1 calls, no broad D1 selectors, no Workers AI call in phase one, and no public POST without an exact prepared manifest and funded request/readback allowance.
- DO request, compute, row-read, row-write and storage limits are measured per method and have a tested daily ceiling with the 25% account reserve preserved.
- Object-start failure, quota exhaustion, restart/replay, SQL rollback, schema migration and UTC midnight transitions are covered.
- The exact final source/config head passes Source CI, fast PR feedback, offline CPU profile and first-pass writing regression. Any new DO-specific runtime integration check must also pass on that exact head.

## Current release position

PR #1675 remains draft and unmerged. This document is design evidence only. The D1 status-report pool funds reports, not public activity. The illustrative D1 activity pool remains unapproved. No source runtime, production configuration, Cloudflare resource, D1/KV data, Cron, secret, model, public activity or budget was changed.


## 2026-12-31T14:02:20.995Z UTC — full stale-independent lane is the acceptance target

The prepared-action-only bridge described above is not sufficient as the final fix for the user's requirement. If the prepared queue is empty, stale D1 still prevents new public activity. It also leaves thread participation unavailable. Do not describe that bridge as having solved the stale-snapshot blocker or deploy it as the final activity fix.

### Full public lane scope

The production acceptance target is a D1-independent public activity runtime using the same daily object for both normal D1-fresh and stale-D1 heartbeats. Every natural Cron still starts a fresh per-heartbeat Workflow; no old heartbeat Workflow is resumed.

The object must own and enforce:
- Public discovery allowances and per-profile source counters, including the protected requests and the maximum three fresh discussion-thread reads per heartbeat.
- Notification cursors, notification reply claims and outcomes.
- Ordinary comments, thread participation, notification replies and original posts.
- The shared 50-comment/reply daily cap across both profiles, five-post cap, three-comment/reply starts per heartbeat, pacing and profile ownership.
- AI Neuron reservations, settlement and unknown-outcome charging for all Rusty inference, so normal and stale paths cannot spend separate copies of the same free allowance.
- One-shot POST claims, receipts, immediate GET readback, uncertain quarantine and D1 reconciliation records.

The Worker performs Moltbook and Workers AI network calls outside the Durable Object transaction. The object performs only short, synchronous, bounded state and budget operations. A stale-D1 Workflow must not construct the D1 runtime or call any D1 repository method.

Thread participation must be ported to this control plane before claiming full 50/day coverage. Its current D1 path has a partial success-path envelope of 17,072 reads / 83 writes before additional checks; it cannot be left as an ordinary-comment path or quietly excluded from the shared 50 cap.

### Exact AI workload correction

Source review of `src/worker/runtime-factory.js`, `src/content/ai-writing-service.js`, and `src/domain/comment-policy.js` found a mismatch:
- The current AI workload reserves 18 ordinary community comments + 2 follow-ups + 10 initial discussion comments + 15 notification replies = **45 comment/reply first drafts**. The shared public cap is **50**.
- The five-post workload is separate and already reserves five original posts.
- The existing neuron estimator uses the selected Gemma 4 26B / GLM 4.7 Flash model rates, 1.1 input-token padding and a 15% per-call margin.
- The current calculated AI working allocation is **6,418 neurons**, leaving **3,582** of the 10,000 daily free allowance.
- Increasing ordinary community comment first drafts from 18 to 23, and their repair allowance from 18 to 23, adds **330 neurons** (five 37-neuron first drafts plus five 29-neuron repairs).
- The corrected proposed workload is **6,748 working neurons**, leaving **3,252 neurons (32.52%)** as emergency/provider headroom. It covers 35 ordinary/joined comments plus 15 notification replies, five original posts, existing challenge checks, critiques and research calls.

This is a source-derived budget calculation, not yet a code change or a live reservation. Before implementation, add a regression test that the configured workload covers 50 comment/reply first drafts plus five posts, retains at least 25% of the 10,000-neuron daily free allowance, and keeps Gemma 4 26B as the writing model. The DO must be the single reservation authority for both normal and stale public-lane inference; D1 must not maintain a second spendable copy of those public AI reservations.

### First-seed and steady-state behaviour

The first production seed is a one-time migration gate: while D1 is fresh and a complete D1 reservation exists, import the exact current-day profile/comment/post/AI usage and pending public-action state into the new daily object. Store a deterministic source fingerprint. Identical re-seeds are idempotent; conflicting, incomplete, stale or ambiguous seed results hold public actions. Do not publish until the seed is confirmed.

After that seed, the Durable Object is the authority for public-action and AI budgets. A stale D1 snapshot may hold D1 research/reporting, but it must not prevent new public discovery, Gemma drafting, notifications, thread participation, comments or posts while the Durable Object's own strict Free-plan reserve remains available. If the Durable Object quota or its own budget is exhausted, complete the heartbeat with an explicit public-lane hold; never fail the heartbeat or bypass the caps.

### Release position

The isolated host Worker/cross-script binding remains the only acceptable route to introduce the class without bypassing the live Worker's versioned release pipeline. This full-lane scope supersedes the prepared-only bridge as the final acceptance target. No source runtime, production config, Cloudflare resource, D1/KV data, deployment, public action or budget changed in this documentation update.


## Source integration seams and implementation order

The source trace at PR head `7946acddf812c66a764b622af7e69f217a05b4e0` identifies these concrete seams. This is a dependency map, not evidence that the new runtime already exists.

1. **Split runtime construction first.** `src/worker/runtime-factory.js:createRustyWorkerRuntime` currently rejects any environment without `env.DB.prepare`, then constructs D1-backed heartbeat runtime, research sources, notification clients, challenge-learning storage, writing-history readers and public-action adapters. Do not weaken that guard globally. Add a separately named public-activity runtime factory with an explicit dependency contract and no D1 object in its arguments or closure. The normal D1 runtime may compose or mirror to it, but stale-path imports/calls must not reach D1.
2. **Replace the public state authority, not only the submission marker.** `src/persistence/d1-heartbeat-runtime.js:createD1HeartbeatRuntime` creates three independent D1-backed stores: heartbeat repository, research repository and community-action budget repository. The full lane must port the public-facing subset of these responsibilities to the DO: action manifests and queue, profile/day caps, per-heartbeat limits, notification cursor/claims, community reservations, public-action receipts/outcomes, exact-once leases and AI reservations. Research records that are not needed to prepare public work can remain D1-backed and held while stale.
3. **Remove the AI writer's hidden D1 dependency.** `src/worker/runtime-factory.js` passes `runtime.repository` into both `createAccountedAiRunner` and `createAccountedAiWritingService`. `src/content/ai-writing-service.js` requires `reserveUsage` and `settleUsage` and also reads/writes quota-lock and writing-history state. Introduce a narrow accounting/history port for the independent public lane. Its Neuron reservation, settlement and unknown-outcome charging must be atomic in the same DO authority as public caps. Preserve the existing model assignment exactly: Gemma 4 26B for scheduled posts, comments, repairs and notification replies. Do not allow a second D1 reservation to spend the same public AI allocation.
4. **Split Workflow entry without weakening existing normal-path gates.** `src/worker/research-workflow-instance.js:runResearchWorkflowWork` constructs the D1 runtime during its durable `initialize` step and checks a large D1 repository capability set before public-action work. The full lane needs a distinct public-lane initialization result that records the DO seed/version and bounded request snapshot, then passes only that validated DO state into public-work steps. D1 research can remain separately admitted. No stale path may instantiate the existing D1 runtime and hope later code avoids its methods.
5. **Converge all senders on one claim.** `src/worker/public-action-workflow-coordinator.js` currently builds the D1 runtime through `runtimeFor`, and its action selection/submission/readback functions use D1 job, intent, submission, outcome, lease and usage-reservation methods. Replace this with a port whose final `claimAndStart` operation is an atomic DO transition. Every post/comment/reply/thread POST must be impossible before that transition succeeds. Normal and stale paths must call the same operation; no legacy direct-submit bypass may remain.
6. **Port thread participation as its own action class.** The current community executor and reservation repository have separate daily accounting and uncertain settlement. Do not map thread participation to ordinary comments by name only. Carry its full community reservation identity, intent, action receipt, outcome and settlement into the shared 50/day DO cap. Until that port is complete, the full-lane acceptance test cannot pass.
7. **Keep external I/O outside the object.** DO methods reserve budgets and atomically change state only. The Worker performs Moltbook reads/posts and Workers AI calls outside the transaction. It must claim a one-shot allowance before each request and settle measured or conservative estimated cost afterwards. A lost/ambiguous response consumes or poisons that reservation; never retry a possibly-sent POST or AI request without an explicit safe policy.

### Exact D1 repository method inventory

The source trace at the current PR head confirms the following D1-facing method groups. A new public-lane runtime must depend on explicit ports for these responsibilities; it must not call the existing repository behind a stale-D1 branch.

| Existing component | D1 repository methods currently used | Current DO host coverage |
| --- | --- | --- |
| Public-action coordinator | `getHeartbeatState`, `getHeartbeatLeaseState`, `listPendingPublicActionSubmissions`, `listDueJobs`, `listPublicActionStatesForJobs`, `getJob`, `getPublicActionIntent`, `getPublicActionSubmission`, `getPublicOutcome`, `updateJob`, `completePublicActionSubmissionReadback` | Seeded and runtime-prepared action manifests, bounded profile-filtered prepared-action listing, bounded started-action recovery listing, `claimAction`/`recordActionResult`, and read-only `listOutstandingJobs`/`listPublicActionStatesForJobs` exist. No heartbeat lease, pending-submission scan, public-action intent/submission/outcome write API or readback-completion port. |
| Notification synchronizer | `acknowledgeNotification`, `expireNotification(s)`, `getNotification`, `getNotificationsByIds`, `getNotificationPageCursor`, `setNotificationPageCursor`, `getNotificationScanCursor`, `setNotificationScanCursor`, `getNotificationCommentPageState(s)`, `setNotificationCommentPageState`, `setNotificationContinuationCheckpoint`, `listPendingNotificationCommentPageStates`, `listPendingNotifications`, `listPendingNotificationsWithJobs`, `listJobsByIds`, `listOutstandingJobs`, `saveNotification`, `saveJob`, `updateJob`, `linkNotificationReplyJob`, `retireNotification`, `listPublicActionStatesForJobs`, `getBudgetSnapshot`, `listResearchRecords` | Cursor/scan and per-post comment-page state, bounded pending notification records, reply-job save/read/update/link, pending-with-job lookup, acknowledgement, retirement, single/batch expiry, and bounded outstanding-job/action-state reads exist. Missing notification draft pacing, initial D1 notification-state seed import, full action-intent/submission/outcome writes, and synchronizer/runtime integration. |
| Research/discovery coordinator | `getSchedule`, `setSchedule`, `scanNextDiscussionCandidateWorkUnit`, `getNextDiscussionCandidateWorkUnit`, `listDiscussionCandidateWorkUnits`, `scanJoinedConversationWorkUnit`, `getNextJoinedConversationWorkUnit`, `listDueJoinedConversations`, `getResearchRecord`, `saveResearchRecord`, `createResearchRecordIfAbsent`, `listResearchRecords`, `listRecentPublicComments` | Only bounded verified public-comment history is exposed. No discovery cursor, candidate queue, joined-conversation cursor or research-record store. |
| Workflow reporting/admission | `getBudgetSnapshots`, `getAiUsageReport`, `getCommunityActionBudgetSnapshot`, `recordHeartbeatEvent`, `listHeartbeatEvents`, `saveHeartbeatReport`, `getHeartbeatState` | Action state and AI quota lock are available; no heartbeat report/event or aggregate budget snapshot RPC. |
| Runtime context/history | `getBudgetSnapshot`, `getCommunityActionBudgetSnapshot`, `listOpenJobs`, `listOutstandingJobs`, `saveJob`, `listPostDraftHistory`, `listPublicActionHistory`, `listRecentPublicComments`, `listResearchRecords` | Only verified public-comment history is available; no job queue, post history, public-action history, research context or general budget snapshots. |

The current DO RPC surface is therefore an **offline action/AI/notification state prototype**, not a replacement repository. It now supports bounded action preparation/recovery, shared action claims/results, AI reservation/settlement/lock/history, notification cursor/page state, pending notification records, reply-job lifecycle, and bounded outstanding-job/action-state reads. Important gaps remain: `seedDay` does not import the existing D1 notification cursors/records/jobs, notification draft pacing is absent, action-intent/submission/outcome writes and heartbeat leases are absent, and neither the notification synchronizer nor a complete D1-independent public runtime is wired to this store. The production host still rejects AI allowance seeding and the public-action budget grant. Do not claim stale-D1 activity until the initial state import, full repository ports, shared normal/stale runtime authority, account-wide DO resource headroom and end-to-end offline workload are proven.

### Suggested narrow RPC contract

Keep each method bounded and combine state changes to avoid excess DO request count:

- `seedDay(snapshot, fingerprint)`: idempotently seed counters, pending actions and AI/request allowance; reject conflicting fingerprints.
- `getPublicWorkBatch(profile, heartbeatId, limits)`: return only a bounded, already-persisted work manifest and current version/counter snapshot; no implicit claim.
- `reserveAndStartAction(actionId, profile, heartbeatId, actionKind, expectedVersion)`: one atomic transaction that verifies manifest, owner, expiry, daily caps, per-heartbeat cap, pacing and budget, then records `started` and returns a single-use claim token.
- `recordActionResult(claimToken, transport, receipt, readback)`: idempotently store a confirmed result or quarantine; never return a started action to a sendable state.
- `reserveAiBatch(reservations)` / `settleAiBatch(results)`: atomic bounded batches for Gemma requests, with per-purpose and daily Neuron ceilings; unknown provider outcomes are charged at the pre-call estimate.
- `reserveRequestBatch(lane, count)` / `settleRequestBatch(results)`: enforce Moltbook read/write lane ceilings before network I/O; each request's ambiguous outcome is charged.
- `listStartedActions(dayUtc, profile, limit)`: return only already-started actions and their persisted claim tokens for bounded GET-only recovery; never re-open a send claim.
- `getDayStatus()`: return bounded, content-free counters for monitoring and later D1 mirror.

Do not implement this API literally without measuring per-method SQL rows and request/compute costs. A call may combine related operations only if the transaction remains short and bounded. Never pass API keys, prompt contents or other secrets into object names, logs, workflow params or status responses.

### Build order

A. Add the isolated host Worker and pure SQLite state-machine tests with no production binding or deploy. B. Prove caps, seed conflicts, replay, concurrency, crash/uncertainty, UTC rollover and DO quota exhaustion in offline tests. C. Build the D1-independent public runtime and port the AI accounting/notification/community/action ports. D. Add cross-script binding to the live config only after host and runtime tests pass; first live seed only on a natural fresh-D1 heartbeat. E. Switch both normal and stale paths to the same DO authority, then prove stale-D1 activity from natural production evidence. Until E, do not claim stale snapshots no longer block public activity.

The source trace confirms this is a multi-port runtime refactor, not a small binding patch. The current PR's four green checks do not exercise any of these new paths.


## Exact Workers AI accounting adapter contract

### Deterministic inference reservation identity

- Every writing draft must receive a stable `reservationScopeId` from the durable Workflow heartbeat plus the exact persisted task identity. Scheduled posts use the post job ID and persisted draft generation; discussion comments use the source post ID; conversation returns use the conversation/thread and exact reply-to comment IDs; notification replies use the deterministic reply job ID and persisted draft-attempt generation; private recommendations use the persisted recommendation ID.
- The writer derives the reservation ID from purpose, scope and bounded repair-attempt number. The independent writing critic derives a separate ID from the same scope. Recursive repairs retain the scope but increment the attempt number, so Workflow replay repeats the same reservation while a legitimate later task generation gets a distinct ID.
- A missing or malformed scope is a pre-inference failure in the independent runtime. Prompt text, timestamps, random UUIDs and a heartbeat-only shared ID are not acceptable substitutes. Exact duplicate reservations remain held; they must never authorise a second inference. This prevents duplicate spend but does not recover a lost model response, which remains a safely held workflow outcome.

The existing `createAccountedAiWritingService` and `createAccountedAiRunner` need more than generic reserve/settle calls. The writer's exact repository surface is:

- `reserveUsage(bucket, estimatedNeurons, reservationId, at)`
- `settleUsage(reservationId, actualNeurons, { usageSource })`
- `getAiQuotaLock(dayUtc)`
- `saveAiQuotaLock({ dayUtc, lockedAt, resetAt, reason, model })`
- `listRecentPublicComments(limit)` (bounded writing-history input needed to preserve current variation behaviour)

The public-lane adapter must implement this interface without accepting or capturing a D1 repository. Missing or unavailable Durable Object methods must fail closed before any AI request; no silent D1 fallback.

### Reservation and settlement rules

1. Map every existing Neuron bucket and purpose to a pre-approved daily allowance. Preserve the existing model-specific conservative estimate; the adapter must not lower it.
2. `reserveUsage` is an atomic DO operation. Reject unknown buckets, invalid/fractional/negative estimates, exhausted bucket or daily totals, stale seeds, expired grants, and duplicate IDs with conflicting content. An identical duplicate is idempotent.
3. Persist reservation ID, bucket, estimate, purpose/job reference and creation time before Workers AI is called. Return the existing writer-compatible pending reservation shape only after durable confirmation.
4. `settleUsage` is idempotent. Record measured usage when valid; otherwise charge the pre-call estimate. Timeout, lost response or ambiguous provider outcome consumes the estimate and cannot release capacity. Actual usage above estimate consumes additional allowance or locks further AI work; never round it down.
5. Provider daily-quota responses write a monotonic account-day lock in the same authority. It clears only at UTC rollover after a new verified seed. Failure to persist the lock after a provider response fails closed.
6. `listRecentPublicComments` reads only a bounded set of verified, rendered comment receipts from the DO ledger and returns only the writer's minimal expected fields. Held, quarantined and unverified drafts never enter history.
7. Normal and stale-D1 AI calls use the same adapter and ledger. No separate stale allowance or unreserved provider call.

### Required adapter tests

- Existing writer and verification runner work with the adapter and no D1 repository.
- Parallel reservations cannot exceed per-bucket or 10,000-Neuron daily allowance; the independent 189-call ceiling remains enforced.
- Ambiguous outcomes consume estimates; duplicate settlement does not double-charge; measured overage is not discarded.
- Quota locks survive replay and clear only with verified UTC-day rollover.
- History is bounded and includes verified public comments only.
- Missing RPC, malformed response, expired seed or stale grant prevents `ai.run`.

Implement and test the SQLite reservation transitions before connecting the adapter to any Workflow. Do not pass the existing D1 repository into the public lane.

---

## Account-wide SQLite usage: source found, freshness still unproven

A read-only GraphQL schema and settings inspection on 2026-12-31 found that the account-level `durableObjectsPeriodicGroups` dataset exposes `sum_rowsRead` and `sum_rowsWritten`, alongside CPU and duration. The published Durable Objects metrics example does not list those fields, but the live schema does. The account settings report the dataset as enabled, with a 10,000-row page limit, a 32-day maximum query window and 90-day query retention. These retention/query limits are not a freshness guarantee.

Grouping by date across the account reproduced the previously recorded daily figures exactly:

| UTC date | SQLite rows read | SQLite rows written |
| --- | ---: | ---: |
| 2 Dec | 232,684 | 6,599 |
| 3 Dec | 555,456 | 14,054 |
| 4 Dec | 366,704 | 4,746 |
| 5 Dec | 408,406 | 7,841 |
| 6 Dec | 441,005 | 9,347 |
| 7 Dec | 730,462 | 33,834 |
| 8 Dec | 8 | 0 |

The corresponding account-wide invocation dataset returned 41,470 requests on 3 December and only 6 on 8 December. Both datasets returned no activity rows for 9–31 December. The last observed 15-minute activity is therefore in the 8 December data. An empty later result cannot distinguish genuinely zero activity from delayed, missing or incomplete ingestion, and Cloudflare's documented `notOlderThan` value is a query-retention boundary, not a publication watermark.

The restricted Billable Usage v2 API describes one account-level record per billable metric per day, including usage within free-tier allowances. The connected credential's read-only GET returned HTTP 403. Cloudflare's Billing Permissions documentation says billing API tokens require Account → Billing → Read (or Billing Edit). The v1 alpha info endpoint also returned HTTP 403; the v1 usage endpoint itself was not called. A credential with Billing Read is therefore the next evidence path to test, but the v2 endpoint's freshness/completeness and exact Durable Objects metric coverage still need verification before it can become an admission signal.

**Decision:** the account-wide SQLite row metrics are now a proven historical source, correcting the earlier assumption that no such GraphQL fields existed. They are not yet a safe live admission signal. Keep the production budget verifier closed until a fresh, complete account-wide signal or an explicitly defensible worst-case bound is available for every existing namespace, and the full Rusty envelope preserves the 25% provider reserve. Never interpret missing points as zero.

## Offline prototype checkpoint — 2026-12-31

The repository now contains an offline-only `RustyActivityControlStateMachine` and an isolated Durable Object export. Its current tested responsibilities are:

- One-time action claims with no second send permit after a claim has started.
- Shared 50 comment/reply/thread cap across profiles A and B, five original posts per UTC day, and no more than three comment/reply starts per heartbeat.
- Preservation of the existing 21-second shared public-write gap, 30-minute original-post cooldown, and the existing :15/:45 shared comment pacing policy.
- Mandatory seed of D1's committed comment/reply count, daily post attempt count with verified readback status, current heartbeat attempt counts, last public write time and last post attempt time. Seeding refuses pending/unknown public actions or community reservations.
- Strict terminal proof binding visible rendered-profile readback, green Verified badge, profile, action kind, target, content hash, outcome reference, HTTP 200 and a readback timestamp at or after the persisted claim start and no later than the result-recording time. Pre-claim, future, missing or malformed timestamps quarantine the action. Uncertain outcomes remain quarantined and consume their slot.

The class's production budget verifier remains hard-locked to `false`; the offline tests inject a verifier only into the pure state machine. The prototype now also contains a SQLite AI allowance/reservation/settlement ledger and a D1-free AI writer/verification adapter. Offline integration tests run the accounted writer and verification runner through the adapter without a D1 repository, and prove exact replay is held before a second inference. The host AI allowance-seed RPC still rejects every seed until account-wide usage and the 25% reserve are proven. This adapter is not wired into the live Worker runtime. The prototype does not yet implement a complete account-wide DO quota ledger or a D1-independent notification/research/public-action runtime. Do not bind or deploy it until those are proven, the DO Free allowance has a reliable current usage source with the required 25% reserve, and full offline replay/concurrency tests pass.


### Community/thread participation remains held

The offline control-plane prototype deliberately rejects `kind=thread` manifests with `thread-community-reservation-port-required`. A thread action must carry a previously committed, exact community reservation and have that reservation claimed atomically in the same control plane; a generic comment/reply claim is not sufficient. Until that reservation state, its daily shared-usage accounting, and its replay/poison path are ported and tested, thread-participation work remains on the existing D1-controlled path and is not admitted by the stale-D1 activity lane. Its committed usage is still included in the D1 shared comment/reply seed count.

## Alternative under investigation: one daily Workflow as the activity coordinator

Cloudflare's published Workflows documentation suggests a possible alternative to a new SQLite Durable Object: a single deterministic Workflow instance per UTC day could receive all 48 natural :15/:45 heartbeat events using `sendEvent` and repeated `step.waitForEvent` calls. Cloudflare documents that events can be buffered after instance creation even before the matching `waitForEvent` is reached. The same instance could serialise public-action claims and keep its shared daily counters in its durable Workflow step results, avoiding a new SQLite namespace and its account-wide row-read/write quota.

**This is a research candidate, not an approved replacement.** The documented Workers Free limits are:

- 3,000 Workflow steps/day account-wide; retaining 25% means Rusty's planned maximum is 2,250 steps/day across existing and new Workflows.
- 1,024 steps per Workflow instance.
- 100 concurrent Workflow instances/account and 100,000 executions/day, with the 100,000 request allowance shared with Workers.
- 10 ms CPU per invocation, 100 MB persisted state per instance, 1 GB-month storage and three-day default/maximum instance retention on Free.

An initial lower-bound sketch of 48 event waits plus four durable steps for each of 50 comments/replies and five posts is about 268 steps, before retries, discovery, notification, AI, community reservation, monitoring and existing research Workflows. It is below the per-instance 1,024 limit in isolation, but it cannot be accepted until the whole-account 2,250-step working ceiling and request/CPU headroom are proven. Earlier 49-step Workflow failure reservations are not a measured daily usage forecast and must not be treated as one.

### Two-shard Workflow capacity caveat — 2026-12-31 14:53 UTC

Cloudflare's Workflows API documentation confirms a Workflow can access configured bindings through `this.env`, and a created instance can receive buffered events before it reaches the matching `step.waitForEvent`. This supports the mechanics of creating a second shard and sending a handoff, but it does not prove the full coordinator's failure recovery or state-integrity design.

The 40-step-per-heartbeat cap in the offline calculator is **not yet proven sufficient for the complete Rusty workload**. The existing `src/worker/workflow-envelope.js` allows up to 48 work steps (50 total Workflow steps). The proposed two-shard calculator deliberately caps each heartbeat at 40: that is only one step above the largest observed count (39) across the 15 current-day instances, and eight below the existing work-step ceiling. The observed sample is partial-day and includes seven errored instances; it is not a worst-case proof.

The calculator verifies only arithmetic and a four-step minimum completion reserve. It does not yet simulate the full 50 comment/reply plus five post schedule, three-per-heartbeat pacing, notification processing, discovery, AI reservations, retries/recovery, and exact handoff/finalisation steps. Therefore **do not treat the 1,974-step two-shard model as proof that Rusty can complete all intended daily work**. If the full current 48-step work envelope were needed in all 48 slots, even the simple 48 × 48 + 48 wait + 6 shard-overhead model would be 2,358 steps, above the 2,250 working ceiling. The implementation must prove a lower per-slot maximum without silently dropping required work, or choose another architecture.

The production Workflow remains unchanged. This is a release blocker for the alternative, not an invitation to raise the daily budget or consume the 25% provider reserve.

### Measured Workflow step evidence — 2026-12-31 14:42 UTC

The earlier 268-step sketch is only a theoretical lower bound and must not be used as the coordinator budget. A read-only inventory of the actual account Workflow definitions found the live `rusty-research-workflow` and one deleted retired diagnostics definition with no instances. The 31 December instance listing returned 15 live Workflow instances through 14:38 UTC with exact `step_count` values: **387 steps total**, eight complete and seven errored, individual counts from 4 to 39. No later instance was returned in that query. This is partial-day observed usage, not a maximum or a complete account-wide daily forecast.

The ten instances through 04:45 used 343 steps (34.3 average); the five later instances used 44. A naive one-instance-per-day coordinator carrying that observed average across all 48 natural slots would need approximately **1,646 steps**, exceeding Cloudflare Free's 1,024-step per-instance limit before adding any new coordinator work. The one-daily-instance proposal is therefore not viable at the current observed Workflow footprint. Do not simply substitute the 268-step lower-bound sketch or the old 49-step failure reservation.

A split coordinator (for example, two UTC half-day instances) is not automatically safe: it must carry the same daily cap ledger across the boundary without stale-D1 dependence, and both halves must preserve exact-once public POST/readback boundaries through instance failure. No cross-instance shared authority or recovery mechanism has been proven. It remains a research question, not an approved design. The account-wide 2,250-step working ceiling also remains subject to other Workflow use and must be measured over a complete day.

Important design constraints:

1. `sendEvent` is one-way; it does not return the coordinator's completed action result to the sending heartbeat. The daily coordinator would need to own the public activity itself, or a separately proven result channel would be required.
2. A single daily instance is a single point of failure. A terminal failure or lost instance cannot be repaired from stale D1 without another authoritative persisted copy. The design needs a replay-safe recovery story that never resets caps or replays a possibly-sent public POST.
3. Event buffering is documented only for an already-created instance. First-slot creation races, duplicate and out-of-order events, a late :45 event, UTC rollover and a missed event need explicit tests.
4. Normal and stale-D1 public activity must both pass through the same daily coordinator. Leaving normal public writes in the existing D1 runtime would create two independent cap authorities and permit double publication.
5. Every public POST and AI request still needs an individual durable reservation/receipt boundary. A single large step around multiple actions is not acceptable because a step retry could resend a previously accepted POST.
6. The coordinator still needs the exact D1 seed: committed and pending shared comment/reply counts, post attempts, heartbeat counters, pacing timestamps and unresolved action reconciliation. Thread participation needs its own community reservation port.
7. Workers AI's 10,000 Neurons/day allowance is account-wide and independent of Workflow steps. The coordinator needs an AI budget reserve and must not infer that the full allowance is available.

**Next safe proof:** build a local/offline daily-Workflow simulator or isolated Workflow prototype only. Test one instance receiving all 48 natural slots; duplicate/out-of-order/buffered events; retry after failure between send and receipt; cap and pacing continuity; UTC rollover; one-shot AI and Moltbook reservations; and exact per-step count. Compare its worst-case account-wide step use with the 2,250-step working ceiling, including existing research Workflows. No production binding, Workflow instance, namespace, Cron change or public action is authorised by this research note.

### Cloudflare references checked 2026-12-31 UTC

- Events and parameters: https://developers.cloudflare.com/workflows/build/events-and-parameters/ — `sendEvent`, repeated `waitForEvent`, and buffering before the matching wait.
- Workflow limits: https://developers.cloudflare.com/workflows/reference/limits/ — Free step, state, concurrency and execution limits.
- Workflow pricing: https://developers.cloudflare.com/workflows/reference/pricing/ — Free daily step, shared request, CPU and storage allowances.
- Workflow metrics: https://developers.cloudflare.com/workflows/observability/metrics-analytics/ — `workflowsAdaptiveGroups` exposes step count and invocation metrics; exact account-wide daily usage still needs a permitted query path and freshness assessment.


### Measured Workflow step usage (read-only account evidence, 31 December 14:38 UTC)

The Cloudflare Workers API was used to list every Workflow definition and the active `rusty-research-workflow` instances created on 31 December up to 14:38 UTC. The account returned two definitions: the live `rusty-research-workflow`, and a deleted retired diagnostics Workflow with no instances. No other active Workflow definition was listed.

Fifteen `rusty-research-workflow` instances were returned. A separate read-only `simple=true` instance detail request returned an exact `step_count` for each. Combined usage was **387 steps** across those 15 instances; eight were complete and seven errored; individual counts ranged from 4 to 39. The ten instances created through 04:45 UTC consumed 343 steps (average 34.3); five later instances consumed 44 steps. No further instance appeared in the list through 14:38 UTC.

This is stronger than inferring usage from GraphQL event rows and corrects the old assumption that 49 steps were the measured per-heartbeat count: 49 was the conservative failure reservation, while the exact observed per-instance maximum in this sample was 39. It is still only a partial-day observation, not a full-day maximum or a guarantee about future usage.

**Implication for the daily Workflow alternative:** a naive port of the existing ~34-step full heartbeat into one daily instance would be about 1,646 steps for 48 slots, above the Free per-instance limit of 1,024. The coordinator must be deliberately leaner than the current per-heartbeat workflow, while keeping each public POST and its readback on separate replay-safe durable boundaries. The earlier 268-step figure remains only a lower-bound sketch, not a complete envelope. The account-wide 2,250-step working ceiling is not yet proven for the full lane.


### Two-shard refinement: 00:00–11:59 and 12:00–23:59

The exact step counts make a more concrete Workflow-only layout possible: **two sequential 12-hour coordinator instances per UTC day**, each responsible for 24 natural heartbeat slots. The morning instance receives the 00:15 heartbeat as its initial event and waits for the remaining 23. At 11:45 it creates the afternoon instance with a complete handoff snapshot. The afternoon instance then waits for all 24 events from 12:15 through 23:45. At 23:45 it creates the next day's morning instance with rollover state (unresolved public actions and the last public-write/post-attempt timestamps); UTC daily counters reset only after the next instance validates the day boundary.

With a **hard maximum of 40 durable steps per heartbeat** (one above the observed 39-step maximum), plus 24 event waits per shard and three bounded shard-level steps (seed/handoff, AI budget reservation/settlement and rollover/finalisation), the planning envelope is:

| Budget | Steps |
| --- | ---: |
| Heartbeat work: 48 × 40 | 1,920 |
| Event waits: 2 × 24 | 48 |
| Shard-level seed, AI budget and handoff/finalisation reserve | 6 |
| **Total planning envelope** | **1,974** |
| Workers Free daily steps | 3,000 |
| 25% provider reserve | 750 |
| **Rusty working ceiling** | **2,250** |
| **Remaining headroom under the working ceiling** | **276** |

Per shard: 24 × 40 + 24 waits + 3 overhead = **987**, below the 1,024-step per-instance limit by 37. This is materially more concrete than the earlier 268-step sketch and fits the published Free limits on paper.

**Not yet proven:** 40 steps/heartbeat is based on the observed maximum of 39, not a guaranteed worst-case. The full 50 comments/replies plus five posts, 3-per-heartbeat limit, notification ingestion, three fresh thread reads, discovery, first-pass Gemma 4 26B drafting, AI reserve/settlement, exact-once POST and immediate rendered readback must all fit within that cap. The 1,974 envelope also assumes the 40-step cap is enforced and no additional account Workflow consumes Rusty's 276-step headroom. If a heartbeat cannot fit its remaining work, it must stop before starting an action without enough steps left for receipt/readback, preserve the work in the handoff state and continue at the next natural event; it must never exceed the instance or daily cap.

Replay safety requirements for the handoff:

- Each event carries exact `heartbeatId`, `scheduledAt`, profile and a deterministic event fingerprint. Duplicate events are acknowledged but never processed twice.
- Handoff uses a deterministic ID and includes committed, reserved, uncertain and verified action records, both profile counters, 50/day and five-post counters, current heartbeat counts, pacing timestamps, community reservation state and AI allowance state.
- The next shard cannot publish until it has validated the exact prior-shard handoff. Missing, conflicting, late, incomplete or malformed handoff means hold; never seed empty counters.
- Public POST steps must have retries explicitly disabled. A failed/ambiguous POST step proceeds only to readback/quarantine, never another POST. Readback GET steps may retry within a bounded step allowance.
- The next day's first shard carries unresolved actions and last-write timestamps from the previous day, but resets only UTC daily counters. If previous-shard rollover is missing, no public activity is permitted until a fresh D1 seed proves the state.

This is now the leading offline architecture candidate because it avoids adding a new Durable Object namespace and its account-wide SQLite row quota. It is **not approved for deployment** until the simulator, exact Workflows retry semantics, event delivery/replay tests and worst-case AI/public step budget all pass. The Durable Object prototype remains a fallback design only while its account-wide quota headroom is unproven.


### Superseding refinement: three eight-hour shards

The two-shard/40-step model above is superseded by the current offline calculator. Three sequential coordinator instances per UTC day each handle 16 natural heartbeat slots: 00:15–07:45, 08:15–15:45 and 16:15–23:45. Each shard hands its complete state to the next; the final shard hands unresolved state and cross-midnight pacing timestamps to the next day's first shard.

The existing `src/worker/workflow-envelope.js` permits up to **50 total durable steps per heartbeat** (48 work steps plus two overhead). A naive 48-step work allowance would consume 2,352 steps/day before the additional event waits and handoffs, exceeding the 2,250 working ceiling. The new offline target therefore caps **all per-heartbeat durable work at 44 steps**, six below the existing 50-step envelope. This is five above the observed maximum of 39, but the observed sample is not a guaranteed worst case. Safe read-only notification and discussion-candidate work will need batching to prove this reduction without dropping intended work.

| Budget | Steps |
| --- | ---: |
| Heartbeat work: 48 × 44 | 2,112 |
| Event waits: 3 × 16 | 48 |
| Seed, AI budget, handoff and finalisation reserve: 3 × 4 | 12 |
| **Total planning envelope** | **2,172** |
| Workers Free daily steps | 3,000 |
| 25% provider reserve | 750 |
| **Rusty working ceiling** | **2,250** |
| **Remaining working headroom** | **78** |

Per shard: 16 × 44 + 16 waits + 4 overhead = **724**, below the 1,024-step instance limit by **300**. The pure calculator in `src/activity-control/daily-workflow-budget.js` enforces these numerical limits and rejects any heartbeat over 44, any instance over 1,024 or any daily plan over 2,250. It also requires four durable steps to remain before a public action can begin (claim, POST, readback and terminal verification).

**This is still a planning guard, not an end-to-end proof.** The full 50 comment/reply plus five post workload, notifications, three fresh thread reads, discovery, 189 AI invocations, 6,748-Neuron reserve, community reservations, immediate rendered readback, handoff and rollover must all fit the 44-step cap. The calculator does not yet simulate or execute those operations. If a heartbeat would exceed 44, the workflow must batch safe reads or carry the remaining work forward; it must not start a public action unless all four completion steps remain. The existing per-heartbeat 50-step envelope is not changed in production.

### Full 48-slot public-write step measurement — 2026-12-31 22:35 UTC

The offline 48-slot public-write regression reports the measured durable-step count for every natural slot. It completed the fixture of **50 comments/replies plus five original posts** across all 48 slots:

| Measure | Observed | Proposed ceiling |
| --- | ---: | ---: |
| Maximum steps in one heartbeat | **28** | 44 |
| Daily steps including one extra per-slot overhead | **1,068** | 2,250 |
| Completed comments/replies | **50** | 50 |
| Completed original posts | **5** | 5 |

**Important limitation:** the 35 ordinary-comment jobs in this fixture are seeded with prewritten payload text; only the 15 notification replies use the AI draft path, alongside scheduled-post drafts, bounded post repairs and critics. It does not run 50 fresh AI comment/reply first drafts plus their possible repairs, and it does not exercise the full 189-invocation AI workload. Therefore the 28-step maximum and 1,068 daily total are evidence for this tested public-write schedule only. They are **not** proof that the complete AI workload fits the 44-step heartbeat target.

The fixture also does not yet cover every protected research/discovery lane, all thread/community reservation states, every bounded repair/failure/recovery combination, event duplication/reordering, cross-shard handoff failure, or UTC rollover. The existing source still creates one Workflow per heartbeat; no three-shard event-wait/event-send coordinator has been implemented.

The measured one-per-heartbeat public-write fixture uses 1,068 steps/day and reaches 28 steps at its busiest slot. That is below the proposed 2,250 daily working ceiling and 44-step per-heartbeat planning cap for this fixture. The three-shard proposal estimates 2,172 steps/day and adds 48 event waits, handoff, deduplication and rollover complexity. There is no evidence that three-shard coordination is required for this **tested public-write fixture**; the full AI workload still needs measurement before choosing the architecture.

**Next proof:** extend the offline workload model to include the full AI first-draft/repair/verification/research envelope and the omitted community/thread lanes, then compare one-per-heartbeat and three-shard models against the same complete workload, with one authority for action caps, AI reservations and exact-once public POST/readback. Keep the 44-step and 2,250-step ceilings as hard planning limits; if the full scenario exceeds either, carry safe work forward or redesign the schedule rather than increasing the allowance. Production Workflow, Cron, D1, Durable Object bindings and public activity remain unchanged.


### Exact D1 thread/community reservation port contract — 2026-12-31

The D1 source of truth is migration `0002_community_action_budgets.sql` and `createD1CommunityActionBudgetRepository`:

| Field | D1 contract |
|---|---|
| Identity | `idempotency_key` primary key |
| Day and class | `day_utc`, `bucket`, `action_type` |
| Amount | Always exactly one |
| States | `pending`, `uncertain`, `settled`, `released` |
| Timestamps | `created_at`, `updated_at`, `settled_at` |
| Mapping | `thread-participation` → `ordinary_comment`; `follow-agent` → `follow` |

The 50/day shared comment/reply calculation combines D1 usage reservations whose chain includes `commentReplyAttempts` with community reservations in `ordinary_comment`. Pending, uncertain and settled community reservations all consume one unit; released reservations do not. The community INSERT is conditional and atomic, after bounded MAX+1 history checks. A reused key must match the original action type/day; a released key cannot be reused for a later attempt.

For thread participation the stable key is:

```text
<job.idempotencyKey>:community:<UTC-day>:<attempt>
```

The D1 community table has no owner-job column. The DO seed adapter must resolve the exact owner through the persisted job's idempotency key, then confirm the action intent ID, kind, source and reservation key. It must not accept a caller-supplied owner association without verifying that chain.

**Seed accounting rule:** the verified D1 shared committed count includes pending community reservations. If the DO imports pending reservations attached to prepared thread manifests, subtract those exact pending units from the DO's base seeded count and persist them in the DO reservation table. Before claim, each imported pending reservation counts against the shared 50/day cap. The atomic thread claim changes that reservation from pending to started while changing the manifest from prepared to started; the action count then replaces the pending-reservation count, so the total does not jump or fall. Any pending reservation without exactly one matching prepared manifest, any duplicate key/owner, any uncertain reservation, or any follow reservation that the lane cannot execute must fail the seed closed. Settled community reservations remain represented in the verified base daily count and need not be imported as actionable reservations.

**Lifecycle parity:**

1. Reserve exactly one unit with an idempotency key and UTC day; enforce the community bucket and shared 50/day cap in the same durable transaction.
2. Claim the exact pending reservation atomically with the action manifest, profile, heartbeat count and shared pacing check. No public POST is possible without this claim.
3. A confirmed rendered public result settles the reservation.
4. Release is allowed only when authoritative public readback confirms not-visible **and** the original transport is proven not-sent or rejected. A merely absent item after accepted, timeout or unknown transport remains uncertain and charged.
5. Recovery of a reused/uncertain reservation is GET-only. It must never re-enter the POST path.

The offline SQLite prototype now implements the first runtime slice of this contract. Seed-time thread manifests remain rejected because pending D1 reservations are not imported at seed. After the day is seeded, `prepareAction` accepts a thread manifest only when the exact pending community reservation, owner job, saved intent, reservation key, day, source and profile all match. `claimAction` revalidates that chain inside its SQLite transaction, checks the shared cap, heartbeat limit, profile opportunity and shared pacing, then atomically changes both the manifest and its community reservation from prepared/pending to started. The shared 50/day snapshot moves the unit from the pending-reservation count to the started-action count without changing the total. `recordActionResult` settles the started reservation only when the exact rendered proof includes the green Verified badge; every incomplete or uncertain result quarantines the action and changes the reservation to uncertain, still charged. A later GET-only reconciliation can set the additive `slot_released` marker only when append-only `action_outcome` history proves the original transport was `not-sent` or `rejected` and an exact authoritative rendered-post-page HTTP 200 proof confirms not-visible. Prior-visible evidence, accepted/timeout/unknown transport, or any identity/source/hash/time mismatch remains charged. The action stays quarantined and cannot be re-prepared; the heartbeat-start count remains consumed. Stale-run inspection includes started reservations.

This remains an isolated offline prototype, not a working production action lane. It still does not import verified pending D1 community reservations with their prepared manifests; it does not integrate the D1 `ordinaryComments`/`notificationReplies` usage-reservation chain; and `community-action-executor.js`/the public-action Workflow coordinator are not routed through this Durable Object claim/result lifecycle. The full D1-independent discovery, notification, Gemma drafting, comment, thread and original-post runtime is not implemented, and account-wide Cloudflare Free Durable Object headroom remains unproven. Exact-head offline validation on candidate `39b7146fa11f291d7017f121246472de2a787406` passed 3,031/3,031 tests, fast feedback, first-pass writing, offline verification and CPU profiling; all Wrangler checks were dry-runs only. No live namespace, binding, budget grant, Worker route, public activity or deployment has been enabled. This section records code/test scope, not release approval.


### Integration audit — 2027-01-01T00:45:00Z UTC

**Hard blocker confirmed:** the atomic Durable Object claim is implemented in the isolated state machine, including exact owner-linked thread-reservation validation, but it is not connected to the public POST path. At this revision, neither `src/worker/runtime-factory.js` nor `src/worker/public-action-workflow-coordinator.js` references the Activity-Control binding or `claimAction`. The existing `executeCommunityActionJob` reserves through its current storage adapter and then calls `communityActions.submit(intent)` directly. Therefore the new claim/counter state machine does not yet gate normal-path public submissions, and cannot be treated as a deployed shared authority.

Do not create or bind a production namespace, deploy, or enable a public action on the assumption that the claim path is active. Before any such activation, port the complete reservation and intent lifecycle, create an immutable content-hashed manifest, atomically prepare/claim before network I/O, record exact transport/readback proof and reservation settlement, and test the normal and stale-D1 paths end to end. The isolated wrapper continues to reject production budget grants; this integration gap is a release hold, not permission to bypass the gate.


## 2027-01-01T01:14:05Z — Current per-heartbeat admission clarification

The earlier three-shard / 44-step calculator discussion above describes an offline architecture option only. It is not the current live research Workflow admission limit, and it does not mean the live Worker has a 44-step cap.

The current source path has a separate, stricter metered durable-step guard:

- `src/worker/d1-metered-workflow-step.js` assigns one ordinal to each unique durable `step.do` or `step.sleep` identity and calls the pre-execution guard before the business callback.
- `src/worker/research-workflow-instance.js` supplies the guard, which uses `canAdmitHeartbeatWorkflowStep`.
- `src/worker/workflow-step-admission.js` caps unique durable identities at 45 per natural heartbeat. Its role-specific rules protect the public submission/readback, report/failure-report and settlement slots. The 42 value is the normal envelope/work allocation; the extra three identities are reserved for the bounded report/failure/settlement paths.
- `src/worker/workflow-envelope.js` still validates up to 50 total / 48 work steps as a broad serialization and replay-compatibility bound. That wider schema limit is not the live admission allowance.
- `src/worker/research-workflow-entrypoint.js` adds one separate PostHog summary durable step per heartbeat. The 48-slot entrypoint harness now executes and counts those steps, including a status-only and a failed instance.

The resulting Rusty accounting ceiling is 48 × (45 metered heartbeat durable identities + 1 PostHog summary) = **2,208 steps/day**. The Rusty working ceiling remains 2,250, leaving 42 steps of additional headroom. This is an upper-bound accounting proof for the existing natural-slot entrypoint, not proof that the complete intended AI/public workload fits the per-heartbeat allowance or that other account Workflows cannot consume the account's remaining capacity.

The 44-step calculator in `src/activity-control/daily-workflow-budget.js` remains an offline three-shard planning model. It is not wired into the live entrypoint and does not enforce the current Worker admission path. The three-shard architecture remains unselected. Do not conflate its 44-step planning input with the live 45-identity admission guard.

Evidence at PR #1675 head `cdeae3a1454f1e8977044695873165c4fbc9ecc4`: full Source CI, fast PR feedback, offline verification, first-pass writing and offline CPU-profile checks all passed. The tests prove the report-persistence late-failure path, settlement identity replay, actual PostHog step accounting and the 48-slot worst-case admission arithmetic. They do not prove the stale-D1 public-action/AI runtime or account-wide Durable Object headroom. No production changes, merge or deployment.


## 2027-01-01T03:15:00Z UTC — unresolved community reservation owner inventory progress

The D1-to-DO seed work now has a read-only owner-bound inventory for pending and uncertain community reservations:

- `src/persistence/d1-heartbeat-repository.js` exposes the existing bounded unresolved-reservation candidate query, which joins the reservation idempotency-key prefix to its owner job ID/state.
- `src/activity-control/d1-community-seed-adapter.js` validates each unresolved row against exactly one candidate and the bounded owner-job lookup. It checks the exact idempotency-key prefix, owner job ID/state/timestamps, action kind, source ID, owner profile and budget class. Orphans, duplicates, mismatches and overflow are reported as blocked/unavailable/overflow.
- The adapter returns separate pending/uncertain owner inventories for diagnostics. It does **not** import those rows into the Durable Object, claim or settle them, or infer that a pending reservation is safe to POST.
- `RustyActivityControlStateMachine.seedDay()` continues to reject pending/uncertain reservations. Action-intent, submission, receipt and readback state are still not imported; the full public-action submission lifecycle remains a release blocker.

The exact code candidate `89e186328b2e68ff8101ce5af6e77a3aed7c3fba` passed all five PR workflows (full offline suite, offline CPU profile, fast PR feedback, offline verification and first-pass writing). The subsequent change to this document and the decision log is documentation-only. No live D1, KV, Durable Object, Worker, AI or Moltbook activity occurred. PR #1675 remains draft and unmerged; no production deployment is authorised.

### Next control-plane increment

Build a bounded D1 inventory that attaches each owner job to its latest public-action intent, submission state, transport receipt and outcome/readback evidence. Preserve `prepared` separately from `started`, `receipt-saved`, `readback-saved` and uncertain states. Only after that evidence is complete should a separate offline DO seed/import operation be designed. Any `started`, accepted, timeout or unknown transport must remain GET-only/quarantined; never convert it back into a claimable prepared action.


## 2027-01-01T04:34:00Z UTC — D1 reservation owner inventory now includes submission lifecycle

The read-only owner inventory has been extended beyond reservation → job identity to include the latest saved public-action lifecycle:

- The existing bounded `listPublicActionStatesForJobs` query now left-joins the `action_submission` record for each job's latest `action_intent`. It returns the submission payload and D1 record metadata in the same bounded query.
- The seed adapter validates exact intent/job/action/source/profile identity; submission action/job/idempotency identity; D1 record ID, parent, idempotency key, state and timestamps; the allowed `prepared`, `started`, `receipt-saved` and `readback-saved` states; transport receipt consistency; and outcome/readback consistency.
- Missing lifecycle rows, invalid or duplicate state records, malformed receipts, mismatched outcome data and terminal readback markers without a matching durable outcome block the inventory.
- Offline fixtures cover prepared actions, uncertain receipt-saved actions, missing lifecycle evidence, and terminal submission without its outcome. The D1 repository regression confirms the submission row is joined by the same bounded query.

Exact code head `e7c5744310e7c7785782486b989957771cd1b7d1` passed all five PR workflows at 04:33Z: full offline suite and reproducible isolated dry-runs, offline CPU profile, fast PR feedback, offline verification and first-pass writing.

**This is still inventory, not import or authority.** No unresolved reservation or submission state has been copied into the Durable Object; no action has been claimed, settled, released or submitted. `seedDay()` continues to reject pending/uncertain reservations. The next increment is to design and test an explicit offline import representation with immutable submission history and a fail-closed claim rule. Any started, accepted, rejected, timeout or unknown transport remains non-resubmittable and requires GET-only verification/quarantine. No live bindings, production wiring, live D1/KV/DO/Worker/AI/Moltbook activity, merge or deployment.


## 2027-01-01T04:42:00Z UTC — compact public outcome history available to offline recovery inventory

The bounded D1 owner-state read now retains the append-only outcome history needed by the existing DO recovery verifier:

- The same bounded action-state query returns a compact projection of each history entry: action ID, idempotency key, optional kind, transport outcome, resolution, reservation-release marker, recorded timestamp and sequence. It is capped at 21 projected entries; the validator accepts at most 20 and treats the extra sentinel as overflow.
- The adapter requires a complete ordered history whenever a latest outcome exists, validates exact action/idempotency identity and a continuous sequence starting at one, and confirms the final entry matches the latest outcome. It rejects missing, reordered, oversized or contradictory history. A reservation-release marker must describe a non-retryable not-visible result after a not-sent or rejected transport.
- Missing optional `kind` remains absent in the projected history, matching the DO recovery contract rather than converting it to `null`.

Exact code head `bf85b7ab793c35addde2a1d43fa3929f59389372` passed all five PR workflows at 04:41Z, including full offline tests, isolated dry-runs, CPU profile and verification regressions.

**Still no import or claim.** The DO does not yet receive this history. The next design must also solve cross-store fencing: simply copying a D1 `prepared` action into the DO while the D1 Workflow could still resume would create two possible send authorities. A safe handoff must prove the D1 owner is fenced before the DO may expose any imported action as claimable. Until then, pending/uncertain D1 reservations remain rejected by `seedDay()`, and started/accepted/timeout/unknown actions remain GET-only/quarantined. No live bindings, production wiring, live D1/KV/DO/Worker/AI/Moltbook activity, merge or deployment.


## 2027-01-01T04:46:00Z UTC — production action-authority integration is still absent

A source/configuration review after the read-only inventory work confirms that the current production path is not yet controlled by Activity-Control:

- `wrangler.production-live.jsonc` has the existing Workflow, D1 and Workers AI bindings, but no Activity-Control Durable Object namespace binding.
- `src/worker/public-action-workflow-coordinator.js` does not invoke the Activity-Control `claimAction()`. The current path submits through the D1-backed `submitPublicActionWorkUnit()` flow.
- The isolated DO `claimAction()` records the caller-supplied heartbeat ID but does not independently verify that the same heartbeat owns a current, unexpired DO lease.

### Required integration sequence before any release

1. Add a DO-owned heartbeat lease/fencing record and require `claimAction()` to validate the exact current run ID and unexpired lease. A caller-supplied heartbeat ID alone is not proof of ownership.
2. Wire the production Worker runtime to the DO namespace, initially behind closed public-action gates and isolated tests only.
3. Route every public POST through the DO claim. No fallback to the D1-only submit path if the DO is unavailable, unbound, stale or rejects the claim.
4. Persist the transport receipt and append-only outcome/readback history in the same authoritative DO state before considering a claim resolved. Recovery remains GET-only.
5. Prove the cutover cannot be bypassed by an old D1-only Workflow instance that resumes on its previous code path. Do not copy a D1 `prepared` action into a claimable DO state until this fencing/cutover proof exists.
6. Only after these gates are proven offline should production binding/configuration and measured account-wide DO capacity be reconsidered.

Exact head `acbfaf0999b4ae83a42e7436f56e2f7795378704` passed all five workflows. This review produced no production wiring or configuration changes. The DO budget verifier remains closed; no production namespace binding, live D1/KV/DO/Worker/AI/Moltbook activity, merge or deployment.


## 2027-01-01T04:47:00Z UTC — D1-to-DO ownership transfer: required fencing and drain protocol

The current D1 lifecycle has two different write windows:

1. Preparation reads the owning job, intent and usage reservation, then inserts an action-submission marker in state prepared.
2. A later Workflow step re-reads the lease/job/intent/marker, atomically changes prepared → started using a SQL compare-and-set, and then performs the external POST in the same durable Workflow callback.

A prepared marker is therefore not proof that its old Workflow can no longer submit. A Workflow can resume a previously prepared durable step. The heartbeat lease check is useful for normal ownership but is not a permanent migration fence. Checking a fence only before the SQL operation would also leave a race.

**Required handoff protocol (not implemented):**

- While D1 is still writable, create a durable one-way public-action authority fence for the day/generation. It must be stored separately from mutable heartbeat-state fields so normal heartbeat updates cannot erase it.
- Enforce the fence atomically in both the prepared-marker INSERT and the prepared → started compare-and-set UPDATE. The check must be part of the same D1 statement/transaction that performs each transition. A preflight read is insufficient.
- Establish a drain barrier for every already-started submission. A started marker means the POST may already be in flight. It must have a durable receipt/readback, or the originating Workflow/send must be conclusively finished before the handoff proceeds. Unresolved accepted, timeout, unknown or interrupted sends remain quarantined and GET-only; they are never converted back to prepared.
- After the fence and drain, read one bounded, immutable D1 snapshot containing reservations, exact owner jobs, intents, submission markers and ordered outcome history. Bind the snapshot to a deterministic generation and fingerprint.
- Import that snapshot into the DO in a staged, nonclaimable state. Retry of the same generation/fingerprint is idempotent; any changed or incomplete snapshot conflicts and remains held. The DO must acknowledge exact imported counts and fingerprint before any action can become claimable.
- Keep the D1 fence permanent after successful handoff. If the D1 fence cannot be committed because D1 is already exhausted/unavailable, or if the Workflow drain cannot be proved, do not activate the DO action lane. A safe hold is preferable to two possible send authorities.
- Only after exact import verification may prepared actions be considered for DO claim, and then only if the account-wide DO capacity/budget grant is independently proven. Started/receipt-saved/unknown actions remain GET-only/quarantined. Existing shared caps, profile ownership, spacing, verification and no-resend rules remain in force.

This design has an important availability consequence: the handoff cannot safely be improvised after D1 has already exhausted its write allowance. The D1 fence and import reserve must be planned and funded in the bounded D1 daily budget before the stale-D1 condition. No live D1/DO state, binding, Worker, AI or Moltbook activity is authorised by this design note.


## 2027-01-01T04:57:00Z UTC — isolated DO claims now require an owned active heartbeat lease

The isolated SQLite state machine now closes the caller-supplied-heartbeat-ID gap:

- Inside the same synchronous transaction as the action claim, `claimAction()` reads the stored `heartbeat_state.activeRun`. The supplied heartbeat ID must match its exact run ID; `startedAt` must be valid and no later than claim time; `leaseExpiresAt` must be valid and strictly later than claim time.
- Missing, mismatched or expired DO leases fail with `heartbeat-lease-not-owned-or-expired` before action status, counters, pacing or reservation state can mutate.
- Preparation remains possible without a live lease because it cannot submit. Recording a result and GET-only recovery remain possible after lease expiry; the new lease rule applies only to a new public-action claim.
- Offline tests cover absent lease, wrong owner, expired lease, same-heartbeat claims, natural lease completion between heartbeat groups and the 50-comment cap across natural heartbeats.

Exact code head `07475cf2d066fa7a7b8986891a2ee27b626de745` passed all five workflows. Source CI passed 3,068/3,068 tests, production build/reproducibility and artifact checks, plus all isolated Wrangler dry-runs. CPU profile, fast feedback, offline verification and first-pass writing passed.

**This does not yet fence the production D1 workflow.** The production Worker still has no DO binding, and its public-action coordinator still submits through the D1 path without calling this claim. The new guard becomes a real cross-store fence only after every public POST is forced through the DO lease and claim, with no D1 fallback, and old D1-only Workflow instances are proven unable to bypass the new authority. No live binding, production wiring, D1/KV/DO/Worker/AI/Moltbook activity, public action, merge or deployment.


## 2027-01-01T09:06:00Z UTC — read-only public-comment usage reservation inventory

The D1 seed adapter now exposes a bounded inventory of unresolved public-comment usage reservations, in addition to the earlier community-action reservation inventory.

- The existing stale-usage candidate query includes the exact `chain_json` in its result projection and is exposed through `listUnresolvedPublicActionUsageReservationOwnerCandidates()`. It retains the 2,001-row sentinel; more than 2,000 unresolved usage candidates or owner jobs causes a fail-closed overflow.
- The adapter recognises only `ordinaryComments` and `notificationReplies`. It validates the exact resource chain, reservation ID, positive estimate, null actual, pending/unknown state, canonical creation/update timestamps and day, exact owner job and timestamps, explicit Profile A/B job ownership, intent identity, submission identity and exact `usageReservationId`, and bounded ordered outcome history. Duplicate reservations for one job, missing owner/action evidence, mismatched identity, malformed chain or contradictory timestamps block the inventory.
- Notification synchronisation now persists the originating work profile on accepted reply jobs and draft-failure markers. The runtime passes the exact profile into the synchronizer; no profile is inferred from the intent or notification contents.
- Offline tests cover both public-comment usage buckets, a cross-midnight unknown reservation, a Profile B notification-reply owner and an exact reservation-ID mismatch. Exact head `6fe0d94085cf045e44e1111d0efe34c58b3f9371` passed all five PR workflows, including 3,069/3,069 Source CI tests and all isolated build/runtime dry-runs.

**Boundary:** this inventory is read-only evidence. It does not stage or import reservation rows into DO, create DO actions, make work claimable, settle or release D1 usage, or authorise public POSTs. Started/accepted/timeout/unknown outcomes remain GET-only and unresolved work remains held. The production D1 authority fence, old-Workflow send drain, immutable fingerprinted snapshot import, DO claim enforcement, Workers AI reservation authority, account-wide DO headroom and live binding are still mandatory before any cutover.


## 2027-01-01T09:13:00Z UTC — unresolved public usage reservations block day seeding

The DO day-seed API now explicitly requires:

- `publicActionUsageReservationOwnerInventoryStatus: "complete"`
- `pendingPublicActionUsageReservationOwners: []`
- `unknownPublicActionUsageReservationOwners: []`

Missing, unavailable, blocked or overflowed inventory, or either non-empty owner list, rejects the seed with `unresolved-public-action-usage-reservations-at-seed` before budget-grant verification or any seed transaction. This closes the omission path where a caller could supply zero community reservation counts while silently leaving pending/unknown `ordinaryComments` or `notificationReplies` usage reservations unaccounted for.

The offline regression covers omitted, blocked, pending, unknown and complete-empty inventory. Exact code head `fc69e7012f6233dcfd4bc9fca27b0907b440b815` passed all five PR workflows, including 3,070/3,070 Source CI tests and all isolated build/runtime checks.

This gate does not itself import any D1 record or make an action claimable. Production budget-grant verification remains closed; no live D1/DO binding or cutover is enabled.


The seed contract also requires `publicActionUsageReservationOwnerInventoryIssues: []`. A caller cannot label an inventory `complete` while omitting or retaining contradictory issues. The status, pending list, unknown list and issue list must all be present, and all three lists must be empty. This is checked before budget-grant verification and before the seed transaction. Exact head `5020f7e69e9fe1e7c64e350f6ff60e640e9c9ad1` passed all five workflows, including 3,071/3,071 Source CI tests.
