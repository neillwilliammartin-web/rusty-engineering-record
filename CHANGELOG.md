## RUSTY-20261228-006 — 2026-12-28T08:29:51Z — replace unsafe Observability fallback with exact adaptive-Cron evidence

- **Candidate:** `fix/adaptive-cron-recovery-20261228-r1`, based on release head `2d06280af777e8a7300ea04a16ba10a169019123`.
- **Latest gate:** controlled release #751 failed closed after the nested `source.heartbeatId` Observability query still read 2,518,873 rows / 36,884,348 bytes, exceeding the unchanged 1,250,000-row ceiling. No upload or staging occurred.
- **Prior audited evidence:** the 01:32 UTC engineering audit records the exact Workflow instance for `2026-12-27T07:45:00Z` (complete, successful, exact scheduledAt, started at 07:45:49.948Z) and a one-minute exact-script `workersInvocationsAdaptive` query for 07:45–07:46. It returned one `eventType=cron` group with requests=1, errors=0 and `cpuTimeP95=cpuTimeP999=4,576µs`; a separate high-CPU RPC group was explicitly excluded.
- **Decision:** remove the automatic Workers Observability fallback entirely. After the three bounded exact-minute `workersInvocationsScheduled` reads return no row, perform one narrow one-minute GraphQL `workersInvocationsAdaptive` query for the exact Worker and scheduled minute, joined to the exact Workflow instance. Require exactly one Cron group, status success, one request, zero errors, timestamp inside the minute, and p95/p999 equal and below 10,000µs. RPC groups do not count. Fail closed on missing/multiple/ambiguous evidence.
- **Query discipline:** all three scheduled retries remain exact-minute (no 48-hour widening); adaptive fallback is one query, no retries. GraphQL uses the existing Account Analytics read token; exact Workflow REST GET uses the deployment token. No Observability query, keys/values discovery, permission change or token-scope change.
- **Unchanged gates:** 96/96 natural Cron completeness; below-10ms CPU; Cloudflare Free/D1 reserve; one exact Workflow instance; no D1/KV writes or migrations; no synthetic heartbeat; no public Moltbook action; no manual dispatch/direct upload; no automatic rollback.
- **Validation:** offline tests pending for valid Cron recovery, RPC-only rejection, missing/mismatched Workflow, multiple Cron groups, non-success status, request/error counts and CPU at/above 10ms. No release marker exists for this candidate.

## RUSTY-20261228-005 — 2026-12-28T08:18:35Z — restore exact nested source.heartbeatId filter

- **Candidate:** `fix/nested-observability-heartbeat-filter-20261228-r1`, based on release head `582ae26ca92cd1fb42b6261f61d5cf6684038916`.
- **Evidence:** earlier audited fix at commit `843d03963944ae2bacb043eb1fb1d5df2eaf92d3` explicitly establishes that the structured Workflow-start event's heartbeat identifier is exposed to Workers Observability as `source.heartbeatId`, not root-level `heartbeatId`. Its exact-slot implementation and regression asserted this nested path.
- **Correction:** replace the ineffective root-level custom-field filters with the previously validated `source.heartbeatId` filter only, retaining exact Worker service and scheduled-origin metadata. The helper still requires exact Workflow identity/timing and correlated start + successful CPU rows.
- **Unchanged query safeguards:** one-second interval, dry-run, 10-row limit, one query per release, 1,250,000-row / 50,000,000-byte ceilings. No retries, wider time range, extra custom filters or limit increase.
- **Validation:** regression now asserts the exact nested key and rejects both root-level `heartbeatId` and `$metadata.message`. Exact-head Source CI, first-pass writing, fast feedback and offline CPU profile are pending. No release marker exists for this candidate.
- **Prohibition:** do not repeat the earlier out-of-runbook Observability keys/values discovery; no token scope changes. Do not rerun release #750's query.

## RUSTY-20261228-004 — 2026-12-28T08:17:53Z — restore the validated nested Observability heartbeat filter

- **Release:** controlled release run #750, merge commit `582ae26ca92cd1fb42b6261f61d5cf6684038916`.
- **Gate outcome:** 96/96 natural Cron history remained incomplete at 47/48. The exact Workflow instance check passed, but the single dry-run Observability query read `2,529,817 rows` and `53,693,882 bytes`, exceeding both unchanged ceilings (1,250,000 rows / 50,000,000 bytes). The release stopped before Worker upload or staging.
- **Root cause:** the latest query used root-level custom fields (`heartbeatId`, `event`, etc.). The earlier 01:20 UTC audit and validated commit `843d03963944ae2bacb043eb1fb1d5df2eaf92d3` establish that Cloudflare exposes the structured event field as `source.heartbeatId`; the root field does not address it. The two oversized queries are not evidence that the correct nested filter is too expensive.
- **Repair:** restore the known validated `source.heartbeatId` filter alongside exact Worker service and scheduled origin. Keep the exact Workflow-instance identity/timing gate, one-second window, dry-run, 10-row limit, one query per release and existing row/byte ceilings. Do not add extra root-level structured filters.
- **Prohibited diagnostics:** do not call Observability keys/values discovery endpoints or change token scopes. The earlier diagnostic note records that such discovery was used despite the runbook prohibition; do not repeat it. No further Observability query is authorised until the nested filter regression passes offline and a new controlled release is owner-merged.
- **Production:** no Worker upload, staging, Workflow/Cron mutation, D1/KV write or migration, or public Moltbook action occurred. Production remains unchanged.

## RUSTY-20261228-003 — 2026-12-28T08:09:14Z — narrow exact-slot recovery to structured Workflow identity

- **Candidate:** `fix/heartbeat-filter-observability-20261228-r1`, based on release commit `a26347c45a048b5c306725c05effb4061d410f9f`.
- **Change:** keep the exact Workflow-instance GET and all identity/timing checks. Replace the invocation-level `$metadata.message` Cron filter with exact structured custom-log fields emitted by the existing scheduled handler: `event=rusty-workflow-instance-started`, `heartbeatId=<exact deterministic ID>`, `workflowInstanceId=<same ID>`, `workflowName=rusty-research-workflow`, and `cron=15,45 * * * *`, while retaining exact Worker service and scheduled origin.
- **Reason:** Cloudflare's Workers Logs documentation confirms structured JSON fields are indexed and may be filtered as keys. The previous filter still read 2,262,541 rows because it selected by invocation message rather than the unique structured Workflow-start event.
- **Unchanged limits:** one exact-slot dry-run query per release; one-second Workflow-start window; 10-row response limit; 1,250,000-row and 50,000,000-byte ceilings. Do not retry the same query or increase the limits.
- **Validation:** regression asserts all seven exact filters and explicitly rejects the invocation-level message filter. Exact-head Source CI, first-pass writing and fast feedback are pending. No deployment has been triggered.

## RUSTY-20261228-002 — 2026-12-28T08:08:36Z — exact-slot Observability recovery exceeded row-read ceiling

- **Release:** controlled release run #749, merge commit `a26347c45a048b5c306725c05effb4061d410f9f`.
- **Gate outcome:** 96/96 scheduled Cron verification remained incomplete at 47/48. The exact Workflow instance lookup for `2026-12-27T07:45:00Z` passed its identity and timing checks. Its one dry-run Observability query returned `rows_read=2,262,541` and `bytes_read=38,744,439`; the existing 1,250,000-row limit was exceeded while the 50,000,000-byte limit was not. The release stopped before candidate upload or staging.
- **No workaround:** do not increase either ceiling, repeat the same query, or broaden the search. No production Worker, Workflow, Cron, D1/KV or public Moltbook state changed.
- **Evidence-led next repair:** source `src/worker/scheduled-handler.js` emits a structured `logger.info` object with `event`, `heartbeatId`, `workflowInstanceId`, `workflowName` and `cron`. Cloudflare's Workers Logs docs state that structured JSON fields are indexed and can be filtered as keys. The current query filters `$metadata.message` (the invocation message) rather than the structured heartbeat event, so the next candidate will replace that filter with exact structured-event fields for the verified heartbeat. Keep the same one-second interval, dry-run mode, one-query-per-release budget, 10-row response limit and 1,250,000-row / 50,000,000-byte ceilings.
- **Credentials:** do not use the Observability `keys` or `values` discovery endpoints; their published API permission requires Observability Write. No token scope changes are authorised. GraphQL remains on the Account Analytics token; REST reads remain on the deployment token.
- **Validation:** this is an incident record and repair plan only. New exact-head regression tests and CI are pending. No retry of the failed production gate is authorised until the structured filter is validated offline and merged through the normal controlled path.

## RUSTY-20261228-001 — 2026-12-28T07:57:41Z — add exact, bounded recovery for the missing natural Cron CPU record

- **Incident:** controlled release run #748 failed closed at 47/48 natural scheduled Cron records. Three bounded GraphQL lookups for 2026-12-27 07:45 UTC returned no exact Rusty row. The run log confirms no Workers Observability query was attempted.
- **Change:** candidate branch `fix/exact-cron-observability-recovery-20261228-r1`, based directly on release head `87d4ee87332bdffbd5383fefd9f7d768b49b04a7`. After the three existing GraphQL attempts, allow at most one exact-slot recovery per release. First GET the exact Workflow instance and require matching heartbeat ID, scheduledAt and start time within its scheduled minute. Only then issue one dry-run Workers Observability invocation query, limited to 10 rows and the one-second interval ending at the Workflow start, filtered by exact Worker service, scheduled origin and `15,45 * * * *` Cron.
- **Credential boundary:** GraphQL continues to use `CLOUDFLARE_ACCOUNT_ANALYTICS_TOKEN`; exact Workflow and Observability REST reads use the existing `CLOUDFLARE_API_TOKEN`. No credential values are logged or stored.
- **Safeguards retained:** 96/96 natural slots; below-10-ms CPU requirement; current-production activation boundary; three GraphQL attempts/20-second spacing; one Observability recovery per release; existing 1,250,000-row and 50,000,000-byte ceilings; no broad log scan, D1/KV write, migration, Worker upload or public Moltbook action.
- **Validation:** regression tests added for exact Workflow identity, bounded query shape, credential separation and over-budget rejection. Exact-head CI is pending; this is not deployed and no production state changed.

## RUSTY-20261227-027 — 2026-12-27T03:08:13Z — record the 01:15 malformed Moltbook challenge quarantine

- **Public evidence:** naturally published comment `381acc2a-459a-4446-bbcc-9b54d219af28` is visible on its source post, but the rendered page has no green `Verified` badge. Cloudflare records the transport as accepted, readback as `visible-unverified`, and the action outcome as uncertain.
- **Challenge evidence:** the captured challenge supplied a speed magnitude expressed in metres and a force in newtons, then asked for impulse without a time value. Four independent/repair parses failed the local operation-evidence checks. The final learning record classifies it as `challenge-solution-failed-local-checks`; `answerSubmissionAttempted=false`.
- **Decision:** treat this as an unanswerable/ambiguous platform challenge, not a successful verification. Do not submit an answer, replay the challenge, repost the comment, or mark it PASS. Preserve the existing uncertain/readback-only state.
- **Safety:** investigation used read-only D1 queries and one rendered public-page check. No D1 writes, public POST, challenge answer submission, synthetic heartbeat, or deployment.
## RUSTY-20261227-026 — 2026-12-27T03:03:39Z — consolidated candidate released to production

- **Release:** PR #1456 merged as `1f1061d656f4a5cfc387ca26c67801ae04670972`; controlled production release run #52047585029 completed successfully.
- **Production:** Worker version `c5d5c7d6-9fa9-41e0-83ee-5f0ff3289fb2`, deployment `00cd539c-c560-4281-9111-255d7ae17fbe`, 100% traffic, bundle SHA-256 `651d2258d60cec7b5278e230aaddc6b8cea468d63a0c08c16baab5f0d84e54cc`.
- **Safety evidence:** exact-source CI, first-pass writing, offline verification, fast feedback, CPU profile, account-wide D1 trust and Cloudflare Free reserve all passed. No production D1 migration/write. Existing Cron remains `15,45 * * * *`; Workflow binding and public-action settings verified; live-test mode remains off.
- **Operational status:** RELEASED; post-release operational validation remains pending the next natural heartbeat(s). No synthetic heartbeat, manual trigger, challenge replay, public POST or automatic rollback was used.
- **Superseded candidates:** PRs #1452, #1454 and #1455 closed as superseded by #1456. Exact source-head archive refs created under `archive/recycle-bin/2026-12/`; original refs remain intact and no branch was deleted.
## RUSTY-20261227-025 — 2026-12-27T02:56:58Z — enable the intended public-submit paths in unit fixtures

- **CI finding:** the Profile B and Workflow handoff tests used the harness default that deliberately refuses intent persistence, so they stopped before reaching the public-submit/readback behaviour they were meant to exercise.
- **Decision:** enable successful intent persistence only in those two tests. The stale-discussion expiry test now explicitly omits source creation time so it exercises the durable candidate-record fallback.
- **Safety:** test-only corrections; production intent persistence, freshness gates, profile rules and badge verification are unchanged. No public activity, D1 writes, or deployment.
## RUSTY-20261227-026 — 2026-12-27T02:56:10Z — bound stale-discussion expiry checks once per heartbeat

- **CI finding:** the stale-job expiry sweep can run after more than one durable queue refresh in a heartbeat. A candidate whose expiry update is not reflected in the refreshed in-memory queue could have its source record read repeatedly in the same wake.
- **Decision:** track candidate IDs already checked during this heartbeat and cap the number checked, not just the number successfully expired. A failed/uncertain expiry update is left for the next natural wake rather than retried repeatedly.
- **Safety:** the bulk intent check remains mandatory before expiry; any candidate with a saved public intent is preserved for readback recovery. No D1 writes, public activity, or deployment.
## RUSTY-20261227-026 — 2026-12-27T02:56:00Z — make stale-job refresh fixture reflect durable retirement

- **CI finding:** the stale-discussion expiry test's fake `listDueJobs` returned the same queued job on every refresh, even after the test storage had durably saved it as failed. The heartbeat correctly reloaded the stale fake row and repeated the candidate-record read.
- **Decision:** make the fake due-job list stateful and remove the job from subsequent refreshes once the durable update marks it failed. Keep the production expiry logic and readback protections unchanged.
- **Safety:** test-only correction to model the real durable queue; no production changes, D1 writes, public activity, or deployment.
## RUSTY-20261227-026 — 2026-12-27T02:56:30Z — make stale-job fixture reflect durable state transition

- **CI finding:** the stale-discussion test now reaches the intended expiry path, but its `listDueJobs` stub kept returning the same job after the test had durably failed it. The second legitimate refresh therefore inspected the same candidate again.
- **Decision:** make the test's durable due-job view stop returning the job after its first refresh, matching the saved `failed` state and preserving the one-pass cleanup assertion.
- **Safety:** test-only fixture correction; no production cleanup limits or retry rules changed.
## RUSTY-20261227-025 — 2026-12-27T02:54:20Z — make stale-job test exercise durable candidate fallback

- **CI finding:** the stale-job fixture already carried a source timestamp, so expecting a D1 candidate-record lookup was inconsistent with the production fast path.
- **Decision:** explicitly clear the fixture timestamp so this test proves the fallback candidate lookup and stale expiry path; the separate payload-timestamp path remains covered elsewhere.
- **Safety:** test-only correction; expiry still requires proof that no public-action intent exists. No D1 writes, public activity, or deployment.
## RUSTY-20261227-009 — 2026-12-27T02:52:00Z — correct stale-source test fixtures and pause saved inbox retries under a full reply queue

- **CI evidence:** the full suite showed several test adapters returning incomplete shared-budget snapshots (omitting pending/uncertain counters), and helper factories were silently adding fresh source timestamps to tests intended to exercise missing/stale evidence. A Profile B fixture also reused a timestamp from an earlier test date. The queue-pressure test confirms saved-only notification-post reads should pause when the reply queue is full; the independent public-action readback lane remains separate.
- **Decision:** complete the test snapshots; use the domain job factory for intentionally missing/stale source evidence; derive test source timestamps from the scheduled wake; suppress only saved-notification retry reads when drafting is paused by backlog, while preserving current-page, home-activity and durable comment-page retries.
- **Safety:** no production D1 writes, no public action, no challenge replay, no synthetic heartbeat or deployment.
## RUSTY-20261227-025 — 2026-12-27T02:54:20Z — make stale heartbeat fixture immutable and evidence-free

- **CI finding:** the stale-discussion regression now reached its intended path but the test attempted to mutate a frozen domain job to remove its synthetic source timestamp.
- **Decision:** construct that fixture with `sourceCreatedAt: null` from the outset, preserving the immutable job contract and exercising the persisted-candidate lookup as intended.
- **Safety:** test-only correction; production freshness enforcement remains unchanged. No D1 writes, public activity, or deployment.
## RUSTY-20261227-025 — 2026-12-27T02:55:20Z — correct two stale discussion fixture assumptions

- **CI finding:** one stale-discussion test still used the old `listOpenJobs` path while the engine now refreshes via `listDueJobs`; a separate Workflow handoff fixture lacked the source thread creation timestamp required by the new freshness gate.
- **Decision:** make the stale-job test return its candidate from `listDueJobs`, and give the handoff test explicit source creation evidence within its 72-hour window.
- **Safety:** test-only changes; production stale-source checks, public-write caps, and readback-only handling remain unchanged. No D1 writes, public activity, or deployment.
## RUSTY-20261227-024 — 2026-12-27T02:52:00Z — correct heartbeat test source-age fixtures

- **CI finding:** the shared heartbeat test-job helper stamped every discussion with the current test time even when a deliberately old scheduled source time was supplied. A direct submission-time handoff fixture also omitted the source timestamp required by the production gate.
- **Decision:** derive fixture source time from the supplied source/scheduled time and give the direct handoff case an explicit recent source timestamp.
- **Safety:** test-only corrections; stale discussions still expire before submission and unknown-age discussions still fail closed. No D1 writes, public activity, or deployment.
## RUSTY-20261227-024 — 2026-12-27T02:53:10Z — repair freshness and shared-budget test fixtures without weakening guards

- **CI finding:** multiple community-action tests failed before reaching their intended submission/readback assertions. Their test storage adapters omitted the required zero-valued pending/uncertain counters, so the real shared 50/day budget reader correctly failed closed. Two freshness tests also accidentally received synthetic source timestamps from their common fixture helper, while the heartbeat handoff fixture omitted source creation evidence entirely.
- **Decision:** correct only the test fixtures: provide complete zero-valued shared-budget snapshots; make the application-test helper distinguish an explicitly absent source timestamp from an omitted fixture field; ensure the stale-candidate case actually exercises persisted-record fallback; keep the missing-evidence case genuinely missing; and use the test heartbeat's actual scheduled time for generated source timestamps.
- **Safety:** do not relax production freshness checks, queue caps, badge verification, or budget fail-closed behaviour. No production changes, D1 writes, public activity, or deployment.
## RUSTY-20261227-023 — 2026-12-27T02:50:30Z — align action fixtures with fail-closed budget and freshness contracts

- **CI finding:** several action tests were stopping before the public-action/readback path because their fake budget snapshots omitted pending/uncertain counts. The application test wrapper also silently filled an explicitly missing source timestamp, invalidating its negative freshness case.
- **Decision:** make budget fixtures complete, preserve explicitly supplied null freshness evidence, and set stale source evidence explicitly so tests exercise the intended checks.
- **Safety:** test-only fixture corrections; production freshness and badge verification rules remain unchanged. No D1 writes, public activity, or deployment.
## RUSTY-20261227-023 — 2026-12-27T02:52:00Z — retain bounded saved-reply replay policy under full queue

- **Review correction:** the full-queue regression distinguishes new inbox scanning from repeated saved-only reply-post reads. New/current inbox pages must still be read and durably saved while drafting is paused; replaying saved-only reply posts is deliberately deferred until the outstanding reply queue has room, preventing repeated reads from crowding out other work.
- **Decision:** restore the saved-only retry filter. The queue remains bounded; the first scan is unaffected; saved notifications remain durable and are replayed after queue capacity becomes available.
- **Safety:** no public POST, D1 write, challenge replay or deployment.
## RUSTY-20261227-022 — 2026-12-27T02:48:00Z — record natural Profile B RSS and recovery evidence

- **Natural heartbeat:** `rusty-online-20261227024500000` completed successfully at 02:47:23Z on the existing production Worker version, with 29 successful Workflow steps and no Workflow error.
- **Discovery:** all seven protected discovery requests completed; all three fresh discussion-thread reads were used; the optional research lane was used once.
- **RSS resolution:** the previously deferred `federal-reserve-press` feed completed. `sec-press-releases` was then selected and correctly deferred when the protected/optional request lanes were exhausted. Read-only D1 evidence confirms the durable Profile B cursor now points to `sec-press-releases`, with `federal-reserve-press` as the last completed feed. The earlier work-unit/cursor discrepancy did not recur; no RSS code patch is justified by this run.
- **Notifications:** five inbox records were processed and the page cursor committed. Both reply-selection steps returned empty. One linked reply remains safely held: `notification-reply:a7bf4c66-2f43-46bd-a87f-769ced9cc918`, reason `public-readback-recovery-exhausted`; its notification remains pending and unacknowledged. It must stay GET-only and must not be reposted.
- **Publishing/recovery:** the public-action step performed stale-run recovery for the failed 01:45 run, confirmed no in-flight public action, and released the stale lease. It made no public write. The heartbeat therefore completed-with-holds; queue publication is still awaiting the next natural wake.
- **Verification:** no new public comment was published, so no new green Moltbook Verified badge could be established. The earlier 01:15 visible-unverified comment remains not PASS.
- **Safety:** all D1 checks in this review were read-only. No manual D1 write, public POST, challenge replay, heartbeat trigger, lease edit, Worker restart or deployment.
## RUSTY-20261227-023 — 2026-12-27T02:50:20Z — align full-queue notification replay test with bounded-read policy

- **CI finding:** the notification backlog regression failed because it expected one comment readback during the second sync, but the current implementation deliberately defers saved-reply post reads while the reply queue is full unless the post is on the current inbox page, explicitly prioritised by /home, or already has a durable retry checkpoint.
- **Decision:** preserve that bounded-read policy and change the stale assertion to expect zero post reads in this specific saved-only/full-queue case. The test still proves the inbox page is scanned and saved on the first sync, the two pending notification records are loaded on the second, no new drafts are made while full, and both are drafted once the two existing jobs are durably completed.
- **Safety:** test-only correction; no reduction in queue safeguards, no public activity, no D1 writes, and no deployment.
## RUSTY-20261227-021 — 2026-12-27T02:47:00Z — keep inbox readback active under reply-queue pressure

- **CI finding:** the full-queue path correctly paused new AI drafts, but it also removed saved pending-notification posts from the bounded scan list. That contradicted the intended separation between inbox coverage and drafting capacity, and prevented readback/reconciliation of saved replies while the queue was full.
- **Decision:** remove only the scan-suppression filter. Queue capacity still sets the draft budget to zero; saved notification posts continue through bounded reads and durable reconciliation, with no new AI drafts.
- **Safety:** no public submission or challenge replay; no production D1 mutation or deployment.
## RUSTY-20261227-008 — 2026-12-27T02:48:00Z — preserve bounded readback while reply drafting is paused

- **Reassessment:** the first queue-pressure patch suppressed reads of saved notification posts when the drafting queue was full. The focused regression test confirms that one bounded readback of durable pending notification work must still run while new AI drafts remain paused; this is needed to reconcile already-saved work safely.
- **Decision:** remove the read suppression. Keep the queue-depth fail-closed rule for new drafts, but continue bounded readback/reconciliation of saved notifications and independent home/comment-page retries.
- **Safety:** no public write, challenge replay, D1 production mutation, synthetic heartbeat or deployment.
## RUSTY-20261227-022 — 2026-12-27T02:45:20Z — make pending-notification replay fixtures durable

- **CI finding:** the queue-full replay regression supplied inbox objects without stable event IDs, explicit comment types or source timestamps. Those are required to model durable, replayable comment notifications, so the fixture did not represent the real inbox contract.
- **Decision:** give both test notifications stable IDs, explicit `comment` types and valid source timestamps. Keep the queue-full assertions: inbox scanning and pending replay continue, but new drafting remains paused.
- **Safety:** test fixture only; no change to live queue policy, public activity, D1 data, or deployment.
## RUSTY-20261227-022 — 2026-12-27T02:46:10Z — assert notification replay drafts after queue drain

- **CI finding:** once the test explicitly freed both queue slots, the correct behaviour is to draft and save both pending replies. The prior assertions still expected zero draft attempts and zero created jobs, contradicting the scenario's stated purpose.
- **Decision:** assert two draft attempts and two durable reply jobs after the queue is drained; keep the first two full-queue wakes at zero drafts.
- **Safety:** test-only correction; queue caps and production behaviour unchanged. No D1 writes, public activity, or deployment.
## RUSTY-20261227-021 — 2026-12-27T02:45:10Z — make notification replay test release queue capacity explicitly

- **CI finding:** the backlog regression test expected two new drafts while both of its configured pending-reply slots were still occupied. The implementation correctly kept drafting paused; the fixture never modelled either queued job finishing.
- **Decision:** mark the two fixture jobs completed before the third sync, then assert the saved notification records replay into drafts once capacity is genuinely available. Keep the full-queue assertions unchanged for the first two syncs.
- **Safety:** test-only correction; no change to queue limits, production state, D1, public activity, or deployment.
## RUSTY-20261227-022 — 2026-12-27T02:45:10Z — correct queue-drain regression fixture

- **CI finding:** the final notification queue test expected two new drafts on its third pass while still leaving both existing queue jobs queued/deferred. That contradicts the new rule that no further drafts are created while the bounded queue is full.
- **Decision:** mark the two existing fixture jobs completed before the third sync, then verify the saved notifications can be drafted into the newly available capacity. Production queue limits and fail-closed behaviour are unchanged.
- **Safety:** test-only change; no production D1 writes, public actions, challenge replay, synthetic heartbeat or deployment.
## RUSTY-20261227-007 — 2026-12-27T02:44:00Z — repair freshness metadata, notification queue gating and combined budget lookup

- **CI evidence:** full offline tests showed the new freshness gate safely holding legacy fixtures without source timestamps; the conversation follow-up creator also omitted the source thread timestamp, which would hold legitimate follow-ups. Notification retry selection continued re-reading saved notifications while the reply queue was full. The combined D1 budget snapshot path was rejected by an obsolete storage-method precondition.
- **Decision:** propagate source creation time for conversation replies; give test jobs explicit recent source timestamps; suppress saved-notification retry reads while drafting is paused by a full/unverifiable queue; let the combined budget snapshot satisfy the community-budget read contract. Correct stale fixture expectations only where they contradict the intended bounded queue (2 pending slots) or call the obsolete repository method.
- **Safety:** no relaxation of source-age checks, no public POST/retry, no D1 production write, no synthetic heartbeat or deployment.
## RUSTY-20261227-020 — 2026-12-27T02:42:00Z — correct missing source-age evidence in offline fixtures

- **CI finding:** the final public freshness gate correctly held discussion jobs whose fixtures omitted the source thread's creation timestamp. The affected tests were still modelling pre-freshness jobs and did not exercise the new durable evidence contract.
- **Decision:** add explicit, independent `sourceCreatedAt` values to the relevant discussion-job fixtures in application, heartbeat, and D1 runtime tests. Production code continues to fail closed when both the job and durable candidate record lack source-age evidence.
- **Safety:** test-only changes; no synthetic production activity, public POST, challenge replay, D1 write, or deployment.
## RUSTY-20261227-021 — 2026-12-27T02:42:20Z — align notification queue tests with the durable queue contract

- **CI finding:** three notification-sync assertions were stale after the bounded queue implementation switched its authoritative depth read to `listOutstandingJobs`, capped new drafts by the smaller pending-queue limit, and continued bounded readback of saved pending notifications while drafting was paused.
- **Decision:** make the queue-failure test fail the actual authoritative lookup, expect the configured two-job per-sync cap, and assert that pending replay may perform one bounded read while no new reply draft is created.
- **Safety:** no production policy relaxation. Queue inspection still fails closed; draft allowance remains zero on an unreadable queue; readback does not publish or draft. No D1 writes or public actions.
## RUSTY-20261227-020 — 2026-12-27T02:40:30Z — correct three heartbeat-reporting regression expectations

- **CI finding:** the isolated reporting suite exposed three failures: platform-access 403s are intentionally warnings (so the historical error count is 2, not 3); heartbeat reports expose error counts under `counts.errors` rather than an `errors` array; and the last attempted public-action job ID was not recovered from the Workflow's durable action-history envelope when no separate event row existed.
- **Decision:** align the first two assertions with the established report contract, and derive the last attempted job ID from durable public-action history as a fallback after checking exact public-action events.
- **Safety:** this preserves the existing severity policy and does not promote warnings to errors, lower verification requirements, or treat visible-unverified actions as confirmed. No production changes, D1 writes, public activity, or deployment.
## RUSTY-20261227-006 — 2026-12-27T02:42:00Z — correct heartbeat report output and regression assertion

- **CI evidence:** the consolidated candidate's offline CPU-profile workflow found three heartbeat-reporting test failures. Two are clear report-contract defects: the test reads a non-existent top-level `errors` field instead of `counts.errors`; and the implementation computes a corrected public-action summary but returns the original summary, leaving a stale held-job pointer visible.
- **Decision:** correct the assertion to the established report shape and return the already-computed corrected summary. Preserve all public verification rules and error classification pending separate diagnosis of the remaining historical-error count assertion.
- **Safety:** source/test-only changes; no production writes, public actions, synthetic heartbeat, Worker operation or deployment.
## RUSTY-20261227-019 — 2026-12-27T02:40:15Z — add end-to-end coverage for bounded notification batch path

- **Test gap:** the D1 repository regression proved atomic batch writes, while the notification synchronizer's three-record bounded batch path did not yet have a direct integration test.
- **Decision:** add a focused sync test proving three stale records use one bulk job lookup and one atomic expiry batch, with a visible-unverified reply job left held/readback-only and no drafting.
- **Safety:** test-only change; no production D1 writes, public actions, challenge replay, synthetic heartbeat or deployment.
## RUSTY-20261227-018 — 2026-12-27T02:39:00Z — complete post-activation natural Cron evidence in reserve fixture

- **CI finding:** the exact 01:45 incident was now correctly before the candidate activation boundary, but the analytics fixture ended at 02:05 UTC and therefore contained no natural Cron invocation after the 01:50 candidate activation.
- **Decision:** extend the evidence window to 02:35 UTC and include the natural 02:15 slot. The 01:45 incident remains pre-activation; the 02:15 invocation provides the required post-activation Cron evidence. Keep all 48 scheduled CPU samples and the exact Workflow step evidence.
- **Safety:** test-only fixture correction; no live heartbeat, production change, D1 write, public action or deployment.
## RUSTY-20261227-017 — 2026-12-27T02:37:45Z — consolidate recovery fixes on current production-release base

- **Rebase decision:** create one candidate from current release commit `3301087f6e33e978420aa1ad979e3556ffef8459`, carrying the queue-depth, source-freshness, notification cap, bounded expiry, reporting-history, shared-budget and continuation safeguards from the earlier consolidated branch.
- **D1 incident integration:** preserve PR #1453's atomic D1 notification-expiry batch and readback-only job exclusions; adapt its use to the candidate's stricter maximum of three expiry records per sync/selection step. Add the D1 repository regression proving a 149-record batch is atomic and preserves a visible-unverified reply job.
- **D1 error classification:** include PR #1454's exact per-Worker-invocation query-limit classifier. This remains distinct from daily row-read/write allowances and routes the known query ceiling through existing fail-closed resource handling.
- **Release evidence:** include PR #1455's exact historical 01:45 Workflow failure entry and verifier tests. The allowlist remains bound to exact version, profile, schedule, timestamps, count, error text and both failed step names; unknown or changed failures still stop release.
- **Scope:** this is source/test consolidation only. No direct production D1 write/migration, public POST, challenge replay, synthetic heartbeat, manual trigger, Worker restart, plan upgrade or deployment. Operational proof still requires natural heartbeats and a rendered green Moltbook Verified badge.
## RUSTY-20261227-006 — 2026-12-27T02:25:00Z — fix heartbeat report summary declaration order

- **CI finding on consolidated queue candidate:** `buildHeartbeatReport` references `reportWorkflowSummary` while constructing the proof object, but the `const` was declared later. JavaScript throws a temporal-dead-zone ReferenceError, cascading into many otherwise unrelated report, notification, and Workflow tests.
- **Decision:** move the derived summary/history declaration above proof construction without changing its contents or the report schema.
- **Safety:** no production changes, no public activity, no D1 writes, no deployment.
## RUSTY-20261227-015 — 2026-12-27T01:41:00Z — preserve v457 continuation carry

- Preserve the deployed continuation profile-check summary across every durable public-action continuation.
- Keep the exact scheduled wake slot key from the current release so same-wake continuations reuse the profile check and later wakes refresh it.
- Do not replace the existing workflow-instance continuation state with an older branch version.

## RUSTY-20261227-016 — 2026-12-27T01:42:00Z — count reserved comment capacity once

- Pending and uncertain reservations are already included in each durable ledger's committed total.
- Keep reserved amounts visible as diagnostics, but subtract the committed total only once when calculating remaining shared capacity.
- Queue-depth planning continues to subtract jobs that have not yet consumed a reservation.

## RUSTY-20261227-014 — 2026-12-27T01:40:00Z — bounded queue recovery and source-freshness safeguards

- Bound notification expiry to three records per sync/selection step; leave remaining expired inbox records for later natural heartbeats and keep them out of reply drafting.
- Count queued and uncertain comment/reply work before creating more drafts, and cap notification reply queue depth.
- Expire unsubmitted discussion jobs only when durable source-created timestamps prove they are beyond the 72-hour discovery window.
- Fail closed before public submission when source freshness evidence is unavailable; never substitute the job's creation timestamp for the source thread timestamp.
- Preserve visible-unverified actions for GET-only readback and never replay uncertain public submissions.
- No D1 schema migration or direct production D1 mutation.

## RUSTY-20261227-011 — 2026-12-27T01:35:00Z — key profile-check reuse to exact scheduled wake

- Pass the durable Workflow scheduled slot into each public-action continuation.
- Persist that slot on profile-check summaries so same-wake continuations reuse a successful check while a later scheduled wake requires fresh evidence.
- Preserve the existing per-wake request budget; no additional profile request is introduced.
- No D1 writes, public action replay, challenge replay, synthetic heartbeat, or manual trigger.

## RUSTY-20261227-004 — 2026-12-27T01:24:50Z — preserve all public-action evidence and restore notification sub-cap

- **Evidence:** Natural Profile A heartbeat `rusty-online-20261227011500000` completed at 01:18:00Z. It safely read back the earlier notification reply, then published one new Profile A thread-participation comment (job/action `thread-46cff3f6-148e-4657-b754-c84b7bbdac32`, remote comment `381acc2a-459a-4446-bbcc-9b54d219af28`). The comment is visible-unverified; challenge solving failed local checks after four attempts; the rendered green badge was not confirmed. No retry or challenge replay.
- **Reporting defect:** D1 action outcome and Workflow evidence show one public write, but the saved heartbeat report reports zero public actions attempted/visible/not-verified and empty action evidence arrays. The Workflow result already carries `publicActionEvidenceHistory`; `research-workflow-instance.js` currently builds report events from only the final `publicActionEvidence` plus recovery evidence, dropping earlier action outcomes when a later continuation is held. Fix the report event to include the full deduplicated action history plus distinct recovery evidence. Add an exact multi-action regression asserting both actions appear and report counts reflect them once.
- **Notification limit:** Latest user instruction is a separate 15/day notification-reply cap inside the shared 50/day total, with unused shared capacity still available to ordinary/community comments. Current `COMMENT_POLICY.NOTIFICATION_PER_DAY=50` and the "no separate publishing sub-cap" comment contradict that. Restore 15; `runtime-factory.js` already derives the D1 notificationReplies ledger limit from this constant, and `heartbeat-engine.js` already has fail-closed per-lane hold handling. Replace tests that deliberately removed the former sub-cap with tests proving the 16th notification reply is held while ordinary comments can still use remaining shared capacity.
- **Verification diagnostics:** The adapter currently persists only challenge reason and attempt count. Add a bounded allowlisted-style array of sanitized local-check failure codes to the public submission receipt (never challenge text, answer, raw model output, or API secret) so a future natural challenge failure can be diagnosed without replaying it.
- **Scope:** Focused source/tests only. No production D1 writes/migrations, no changes to existing held jobs, no public POST, no challenge replay, no synthetic heartbeat, no manual trigger/restart, no cap increase, no paid services, and no model change.
- **Release order:** PR #1443 is already merged and its controlled release #52037535132 is in progress. Do not merge/promote this candidate until that release has completed and the deployed version has been independently verified.

- **Implementation:** PR #1445 merged as `33f5efb27132e0e12398b6c49c9f7a605f16e5a9`. Report event generation now uses full deduplicated action history; `COMMENT_POLICY.NOTIFICATION_PER_DAY` is 15 and production notification ledger derives its daily limit from that constant; safe submission receipts retain up to eight sanitized local-check failure codes only.
- **Validation:** exact source CI passed 2,471/2,471 tests (0 failures); fast PR feedback, first-pass writing regression, offline CPU profile, merge-commit Source CI, release artifact reproducibility, Cloudflare Free reserve, D1 no-write and legacy Cron CPU gates passed.
- **Final release:** controlled release run #52038488574 succeeded at 2026-12-27T01:34:08Z. Worker v459 is live at 100%; version `ad17592f-fb70-4820-8c32-6ee567b5ca70`; deployment `976f72cf-0c3d-40ea-85de-6ba8c4b150dc`; bundle archive SHA-256 `ec7ba0e6c641482e10b2546ff329714db1d2b819bb98234e97ee4c2e40580925`; deployed index.js SHA-256 `16fc09b8d2bd4fb45a1ddd1e8fcad94c4032e77d675c365b40f127e27af3d694`. Cron `15,45 * * * *` unchanged; Workflow binding enabled; live-test mode false; no production D1 write/migration. Operational acceptance remains pending the 01:45 natural Profile B heartbeat.
 
## RUSTY-20261227-002 — 2026-12-27T01:20:31Z — reuse profile-check evidence across public-action continuations

- **Evidence:** Natural Profile A heartbeat `rusty-online-20261227011500000` completed with holds. The initial readback-only public-action step returned no reusable profile summary. The first post-research public-action continuation successfully checked the profile and returned an available summary. The later same-heartbeat continuation was still passed `initialPublicActionOutcome.profileCheckSummary` (null) instead of the refreshed summary; it repeated `GET /api/v1/agents/profile` and hit `WORKER_SUBREQUEST_BUDGET_EXHAUSTED`. The job itself remained held for missing/invalid editorial review; no second public write occurred.
- **Decision:** Carry the most recent `profileCheckSummary` forward after each continuation and pass that exact result into the next continuation. Preserve the existing per-wake cache and request limits; do not add budget, retries or requests. A valid summary (including an unavailable result) is reused only within the same wake slot.
- **Scope:** Workflow-instance orchestration and offline regression tests only. No production D1 changes, no public action or challenge replay, no manual heartbeat, no Worker restart, no cap changes, and no paid services.
- **Validation plan:** exact-head instance/coordinator tests, full Source CI, fast feedback, first-pass writing and isolated CPU profile; merge and deploy only through the controlled release workflow if all gates pass.
- **Final release:** PR #1443 merged as `01fbfa3fc048552ac9cc93ced71c58d97cbee7fb`; controlled release run #52037535132 succeeded at 2026-12-27T01:24:54Z. Worker v457 (`a6cedfaa-a291-40b3-98e3-bed0a1455756`) is live at 100%; deployment `c8e5d6a9-ebed-4e91-beb9-b4fde0d3a454`; bundle SHA-256 `a2060b42d98b193bb40d81a6dd785d413b45f4abfa3ead373f109bc39326bb15`. Cron `15,45 * * * *` unchanged; existing Workflow resource reused and binding enabled. Source CI passed 2,469/2,469 tests; fast feedback, first-pass writing, isolated CPU profile and Cloudflare Free/D1 reserve gates passed. No production D1 write or migration. Operational validation pending the 01:45 natural Profile B heartbeat.

## RUSTY-20261227-003 — 2026-12-27T00:59:00Z — preserve existing discovery-scan semantics

- **Evidence:** Follow-up CI on the corrected test exposed that the pre-existing budget-held Profile B discovery-search case returns `completed` for its durable source-step checkpoint while deliberately leaving the overall discovery scan unfinalised. The RSS fix must not change that established contract.
- **Decision:** Restore that discovery test's original `completed` expectation and retain its existing assertions that no later work starts and the scan is not finalised. The new `deferred` status applies only when an RSS feed has been budget-deferred. RSS-specific regression coverage remains separate.
- **Validation:** Re-run exact-head CI; no merge/deploy until all required checks pass.

## RUSTY-20261227-002 — 2026-12-27T00:58:00Z — correct regression expectation after first CI run

- **Evidence:** First exact-commit CI run on candidate #1441 passed 187/188 coordinator tests. The sole failure was an existing Profile B budget-held discovery test that still expected the generic `completed` outcome after the coordinator began returning the new explicit `deferred` outcome. Its existing assertions already confirmed no next work unit and no discovery finalisation.
- **Decision:** Update only that stale status assertion to `deferred`; retain all behavioural assertions. This is a test expectation correction, not a production behaviour change.
- **Next validation:** Re-run exact-head targeted tests and all CI checks. No deployment unless every required gate passes.

## RUSTY-20261227-001 — 2026-12-27T00:56:00Z — stop research after a budget-deferred RSS feed

- **Evidence:** Natural Profile B heartbeat `rusty-online-20261227004500000` completed its Bank of England feed unit, then correctly deferred Federal Reserve because the protected discovery (7/7), thread-read (3/3), and optional (1/1) budgets were exhausted. The durable feed cursor remained at Federal Reserve. However, the research unit checkpoint marked the deferred feed as completed; after notification work, the same heartbeat's final research loop selected SEC and emitted `rss-work-unit-cursor-mismatch`. No Federal Reserve or SEC feed request was made in the deferred continuation.
- **Decision:** Preserve the durable cursor and the completed step checkpoint, but expose a distinct `deferred` outcome for a budget-deferred RSS feed only. Profile B must stop its research phase for that wake after the deferred feed, continue independent notification processing, and skip the later same-wake research continuation. The existing discovery-scan deferral status and behaviour remain unchanged. The next natural heartbeat starts with a fresh envelope and retries the cursor's same feed.
- **Scope:** source and offline regression tests only. No production D1 writes/migrations, no feed cursor mutation, no added requests, no budget/cap changes, no public activity, no synthetic heartbeat, no challenge replay, and no Worker/Workflow restart.
- **Validation refinement:** the first exact-commit full-suite run caught two regression-fixture/propagation issues: the instance fixture now derives the deferred feed ID from the selected durable work unit, and the research loop preserves the distinct `deferred` outcome instead of overwriting it with generic `complete` merely because its checkpoint envelope has no active unit. The existing discovery deferral remains unchanged.
- **Validation plan:** exact-commit targeted research-coordinator and Workflow-instance tests, then full Source CI and the existing controlled release gates. Release only through the established workflow if every gate passes.
- **Release status at decision time:** Worker v453 remains live at 100%; no candidate code has been merged or deployed.
- **Final release:** PR #1441 merged as `fc5bcd5c9fefda55cd96e1f1d65f33697f432231`; controlled release run #52035160104 succeeded at 2026-12-27T01:03:03Z. Worker v455 (`88939618-362e-4d36-917c-218e575643a7`) is live at 100%; deployment `e8160769-ee09-48f8-a57c-8186c5822605`; bundle SHA-256 `992aa09a4f0c3417aab2ddcfc111476aefa0fd1c8018335b057bde2b3414ee07`. Cron `15,45 * * * *` and Workflow binding verified unchanged/enabled; live-test mode remains false. Source CI passed 2,469/2,469 tests; fast feedback, first-pass writing, offline CPU profile and Cloudflare Free/D1 reserve gates passed. No production D1 write or migration. Operational validation remains pending until natural heartbeat and rendered badge evidence.

## 2026-12-23 — consolidated reliability candidate (PR #1050, not yet deployed)

- Repair-forward release policy: automatic Worker rollback and Workflow termination/deletion removed from the live release workflow; emergency rollback retained only in a separate owner-triggered manual workflow with exact-version confirmation.
- Profile B protected discovery and fresh-thread reads run before notification inbox processing; notification and post-queue work are bounded and cursors remain durable.
- Completed prioritised notification retries return to the correct page phase before reply acknowledgement.
- Comment generation cools down repeated binary-answer, agreement-first, concession-first, analogy-led and joke mechanisms; community selection rotates against recent visible comment history.
- Scheduled post drafting retains held slots and performs bounded recovery after technical or editorial rejection, using Gemma 4 26B and the existing daily cap.
- Bounded exact editorial-review and London-local time caches target measured offline CPU hotspots.
- **Candidate only:** final exact-SHA tests, resource gates and deployment checks pending; no production deployment from this entry.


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
