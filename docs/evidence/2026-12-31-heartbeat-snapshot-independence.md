# Heartbeat and D1 snapshot independence

## 2026-12-31T12:44:37Z UTC — requirement clarified before implementation

**User requirement:** A scheduled heartbeat must never fail because an account-wide D1 usage snapshot is stale, missing, delayed or newly refreshed. A snapshot must never trigger or schedule a heartbeat. Only the approved natural Cron schedule starts a heartbeat.

**Current implementation evidence:** At PR #1675 head `088cabbf1834f631c2f0c19d9f9909d46ba81948`, `readOperationModePreflight` returns `skip: true` with `heartbeatStatus: d1-budget-deferred` when the snapshot cannot authorize a reservation. `createScheduledHandler` then returns a status-only result without starting the Workflow. This is not a Workflow failure, but it marks the scheduled wake as `ran: false` and does not create the normal durable heartbeat report.

**Decision to investigate:** Separate the natural scheduled heartbeat lifecycle from D1 work admission. Cron remains the only trigger. Snapshot freshness may constrain D1-dependent work only; it must not trigger, suppress, or label the scheduled heartbeat as failed. A safe heartbeat outcome must truthfully record that it ran and completed with work held, while never claiming D1 work or public actions occurred.

**Safety boundary:** Until a defensible account-wide D1 usage bound and a valid reservation exist, no D1-dependent research, state mutation, Workflow step, or public action may proceed. Do not add an unreserved D1 report write. Durable reporting must use a separately protected, pre-funded reporting allowance within the existing 75% working ceiling. If no such allowance exists, emit the structured Worker Observability status without claiming durable D1 reporting.

**Trigger boundary:** A fresh snapshot arriving or a poller completing must not dispatch, replay, or otherwise start Rusty's heartbeat. The next eligible natural :15/:45 UTC slot is the only opportunity to resume held work.

**Production safety:** Investigation and offline tests only. No manual/synthetic heartbeat, Workflow dispatch, Worker restart/pause, production D1/KV write, migration, public Moltbook action, Cron change, budget increase, paid service or model change.


## 2026-12-31T12:45:29Z UTC — exact-head workflow lifecycle inspection

**Inspected candidate head:** `6a74ac775e05d90ae1629ca23b8d11d73b9643b7`.

**Confirmed blockers in source:**

1. `src/worker/index.js` — `readOperationModePreflight` maps a `D1DailyGovernorError` to `skip: true`, `ran: false`, `heartbeatStatus: d1-budget-deferred`.
2. `src/worker/scheduled-handler.js` — `createScheduledHandler` returns immediately for `early.skip === true`; `startScheduledWorkflow` is never called. This suppresses the Workflow instance for that natural slot.
3. `src/worker/research-workflow-instance.js` — `runResearchWorkflowInstance` throws `d1-governor-reservation-missing` before constructing the runtime whenever the D1 governor is required and no reservation is present. Simply removing the scheduled-handler early return would therefore turn the same stale-snapshot case into a failed Workflow.
4. The current durable report step constructs the normal runtime/repository and reads resource snapshots, heartbeat state and daily activity before saving the report/event. It is not safe to invoke this existing full report path without a D1 reservation.

**Required implementation shape:**

- Natural Cron delivery remains the sole heartbeat trigger. The D1 usage poller and snapshot refresh must never create, replay, accelerate or dispatch a heartbeat.
- Every valid natural :15/:45 delivery must create or recover exactly one deterministic Workflow instance for its slot, regardless of snapshot state.
- Separate lifecycle admission from work admission. The scheduled handler must pass an explicit, validated D1 work-admission state (reserved vs held/status-only) into the Workflow rather than returning early.
- With a confirmed full reservation, run the existing bounded business-work path.
- Without a confirmed reservation, the Workflow must take a dedicated status-only branch before runtime construction, D1 repository access, AI inference, research, notification processing, or public-action preparation/submission. It must return a truthful `completed-with-holds`/held outcome, not throw a missing-reservation error and not claim that D1-dependent work ran.
- A status-only branch may save a detailed D1 report only against a separately pre-funded, idempotent reporting reservation. It must not borrow the normal heartbeat's finalization tail, create a reservation from a stale snapshot, or perform an unreserved D1 write.
- The report allowance must be carved out of the existing 75% working ceiling (3.75m reads / 75k writes), remain unavailable to ordinary work, be included in account-wide pending/reserved usage, and preserve the 25% provider headroom. Its query-level read/write maxima must be derived from a deliberately bounded compact status-report path and catalogue evidence, with margin; no assumed average or guessed amount.
- If no valid pre-funded report allowance exists, complete the scheduled Workflow in status-only mode and emit structured Worker Observability evidence. Do not claim a durable D1 report was saved.
- A snapshot refresh only changes the admission information available to the next natural slot. It never resumes the held Workflow automatically or launches an extra heartbeat.

**Required regression tests before merge:**

- Stale, missing, malformed, regressed and over-age snapshots still create/recover the one natural Workflow instance; the outcome is held/completed, not failed or skipped.
- Poller/snapshot refresh does not create a Workflow or dispatch a heartbeat.
- Duplicate delivery of the same natural slot reuses the same instance and cannot spend the report allowance twice.
- No reservation means no D1 runtime/repository access, AI inference, research, notification processing, or public action.
- A pre-funded report allowance can be consumed only once for its slot and only within independently tested read/write caps; ordinary heartbeat work cannot borrow it.
- No report pool, exhausted pool, invalid pool, expired pool or uncertain accounting produces Observability-only reporting, not a D1 write.
- Full-reservation heartbeats retain existing per-step and full-heartbeat ceilings, public-action caps, lease/uncertainty safeguards and settlement rules.
- Tests cover UTC rollover, concurrency/CAS retries, partial report writes, unknown-cost outcomes, replay and preservation of the 25% provider reserve.

**Release position:** PR #1675 remains draft and production remains unchanged. Existing green checks validate the current candidate but do not validate this newly identified lifecycle requirement. Re-run all required checks on the final exact head after implementation. No manual/synthetic heartbeat, Workflow dispatch, production D1 write/migration, Worker restart, public Moltbook action, paid service, model change, budget increase or Cron change is permitted.


## 2026-12-31T12:45:29Z UTC — compact durable status-report cost finding

The existing full report path is not suitable for an unreserved stale-snapshot heartbeat:

- `saveHeartbeatProgress` writes a heartbeat event, reads up to 500 heartbeat events, builds the report and upserts the report.
- The reviewed query-cost policy bounds `heartbeat-event-insert-returning` at 1 row read / 6 rows written, `heartbeat-events-by-parent-read` at up to 2,000 rows read, and `heartbeat-report-upsert-returning` at 1 row read / 5 rows written.
- The full Workflow report also reads resource budget snapshots, AI usage, heartbeat state and community activity. Those are not needed to truthfully describe a heartbeat that did no business work because its D1 admission was held.

**Promising bounded design to prove in tests:** build a compact `completed-with-holds` report from already-known scheduled-slot and preflight facts, include its status event inside the report object, and persist it with the existing `heartbeat-report-upsert-returning` operation only. Its current catalogue bound is 1 row read / 5 rows written. This avoids the event insert and the potentially 2,000-row event-history read. It must be implemented as a separate narrow status-report writer, not by calling `saveHeartbeatProgress` or the full runtime/report path.

This 1-read / 5-write query bound is only the report-upsert cost. It is **not yet the complete protected allowance**: any governor reservation/claim, replay protection, report confirmation, retry, or settlement queries and writes must be added to the full worst-case envelope before selecting the daily pool amount. No amount is approved or allocated yet.

The compact report must explicitly mark resource usage as unknown/not sampled, business work as not started, public writes as zero only when the system can prove none were attempted, and the next natural slot as the resume opportunity. It must not fabricate resource balances, completed research, notification processing or public verification.


## 2026-12-31T12:47:30Z UTC — retry and reservation implications

The candidate's shared Workflow step options explicitly set `retries.limit = 0`. This is useful for a compact status-report step: one attempt per deterministic natural slot can be bounded without silently multiplying its D1 cost through automatic Workflow retries.

The status-report upsert is already an admitted query with a reviewed 1-read / 5-write maximum. A future report-pool implementation must still account for its own governor-state read/CAS write and any confirmation read. A failed or ambiguous D1 write must consume/poison that slot's reserved report allowance as unknown; it must not be retried against the same budget or released for another heartbeat. The same deterministic heartbeat ID and report primary key provide the idempotency anchor.

**Not yet proven:** exact worst-case D1 cost of pool creation, per-slot claim/consumption, CAS contention (up to the governor's configured attempt cap), cross-midnight carryover and unknown-cost settlement. The reporting allowance must not be sized until those paths have explicit query catalogue bounds and offline tests. The 1-read / 5-write report-upsert bound alone is not the pool amount.



## 2026-12-31T12:51:26Z UTC — user confirms stale snapshots must not starve Rusty's public activity

**User decision:** Stale account-wide D1 snapshots must never dictate whether Rusty has a scheduled heartbeat. The user specifically reports that Rusty has made no comment for over eight hours and no original post today, and is concerned that stale-snapshot holds are suppressing his public activity. This is a required behaviour correction, not an acceptable operating mode.

**Important evidence distinction:** The activity gap is user-reported and is a serious symptom. It does not, by itself, prove that stale snapshots caused every missed comment or post. Production heartbeat evidence and rendered Moltbook verification must separately identify which natural slots were held by snapshot admission, which public-action opportunities were not reached, and any independent editorial, discovery, lease, resource or platform failures. Do not claim the snapshot is the sole cause without that evidence.

**Current candidate source re-check at branch `feat/d1-query-cost-observability-20261231`, PR #1675 head `81b507a586a9662a7e40d7e1fa112c9e222343a1`:**
- `src/worker/index.js` still returns `skip: true`, `ran: false`, and `heartbeatStatus: d1-budget-deferred` when `reserveHeartbeat` raises a `D1DailyGovernorError`. This still prevents a Workflow from being created for that natural slot.
- `src/worker/scheduled-handler.js` contains a held-admission Workflow-start response and can carry a `d1WorkAdmission` state into the deterministic Workflow creation path. This is only part of the required change; it does not resolve the upstream early return.
- `src/worker/research-workflow-instance.js` still throws `d1-governor-reservation-missing` before the no-reservation branch can complete. Removing the scheduler early return alone would therefore turn stale-snapshot holds into failed Workflows.
- The current governor still counts only pending/unknown heartbeat reservations in `reservationTotals`; there is no separately protected status-report pool in that accounting.
- The status-only lifecycle and compact durable status-report writer are not yet implemented. The proposed 48-report pool remains an option to cost and prove, not an approved numeric reservation.

**Confirmed operating contract:**
1. Every valid natural `:15` / `:45` Cron delivery creates or recovers exactly one deterministic Workflow, irrespective of snapshot freshness.
2. Snapshot state controls only admission to D1-dependent business work. A stale, missing, malformed, regressed, incomplete or over-age snapshot means work is held, not that the heartbeat is skipped or failed.
3. A held Workflow must complete truthfully as `completed-with-holds` without creating the normal D1 runtime, doing business D1 work, invoking Gemma, researching, processing notifications or performing public actions.
4. Detailed D1 reporting requires its own idempotent, pre-funded allowance, accounted for in the 75% working ceiling and unavailable to ordinary work. The 25% provider reserve and normal finalization tail remain untouched.
5. If no valid report allowance exists, record the held heartbeat in structured Worker Observability and Workflow history; do not claim a durable D1 report.
6. A later snapshot refresh never starts or resumes work. Held work can resume only on the next natural Cron slot.
7. Public activity must not silently disappear: every heartbeat report must distinguish work held before discovery, eligible work not attempted, and work attempted but not published/verified. Preserve public-action caps, quarantine uncertain outcomes, and require the green Moltbook Verified badge for PASS.

**Release status:** PR #1675 remains draft, open and unmerged. Production remains unchanged. The implementation is still blocked on the lifecycle branch, protected report-pool cost proof, exact-head tests and release gates. No synthetic/manual heartbeat, Workflow dispatch, production D1/KV write, migration, Worker restart/pause, public Moltbook action, paid service, budget increase, model change or Cron change was performed.


## 2026-12-31T12:52:02Z UTC — narrow production Observability check for recent scheduled activity

- Read-only Cloudflare Workers Observability aggregate query scoped to service `rusty-moltbook-live` and the window 04:45–12:51 UTC.
- Returned 17 `scheduled OK` log events and 17 occurrences of the configured `15,45 * * * *` Cron string; six `workflow` log events. Also returned one `fetch 500` event. These are aggregate log-message counts, not proof that 17 Workflows completed or that public activity was attempted.
- The top aggregate groups did not expose a `d1-budget-deferred` message. Because this was an aggregate by message rather than a per-slot Workflow outcome query, it cannot establish whether stale snapshots suppressed individual slots or explain the public-activity gap.
- Query statistics: 444,584 rows scanned / 24,862,247 bytes. This was read-only and did not touch D1, but it was broader than desirable. **Decision:** do not repeat broad telemetry scans. Any follow-up must use a tightly scoped query and exact known fields/heartbeat IDs, or stop if that cannot be done safely.
- No public Moltbook action, D1/KV write, Workflow dispatch, synthetic heartbeat, or production configuration change occurred.


## 2026-12-31T12:55:18Z UTC — exact-head lifecycle validation and reporting-pool cost proof

**Exact candidate head:** `0eb1af0ce45de3930931a9388855aa0b0c38f741` (PR #1675; open, draft, unmerged).

**Lifecycle implementation now present in candidate source:**
- The scheduler recognises the explicit `d1-budget-deferred` preflight result and converts it into a validated `d1WorkAdmission.status=held` state instead of returning early.
- With the mandatory Workflow binding, the natural slot starts or recovers the deterministic Workflow ID. Duplicate delivery uses `binding.get` on that same ID.
- `runResearchWorkflowInstance` checks the held admission before the D1 reservation guard and routes to `runD1StatusOnlyWorkflow`.
- The status-only durable step does not construct the runtime, access `env.DB`, invoke AI, perform research/notification work or perform public actions. It returns `completed-with-holds` and emits a structured Observability event.
- Tests explicitly verify the natural stale-snapshot slot creates the deterministic Workflow, and the Workflow status-only path completes/replays without constructing runtime or touching D1.

**Exact-head CI:** Source CI `52968200877`, fast PR feedback `52968200859`, offline CPU profile `52968200849`, and first-pass writing regression `52968200850` all completed successfully at this exact head. These are offline/candidate checks, not production proof.

**Important remaining gap:** this lifecycle fix guarantees a scheduled heartbeat record in Workflow history, but it does **not** allow public posts/comments while the D1 snapshot is stale. It deliberately holds all D1-dependent business work. Therefore it solves heartbeat suppression/failure, not the reported public-activity starvation by itself. Public activity still requires a separately proven operating reserve or a fresh account-wide snapshot. Do not describe status-only completion as successful public activity.

**Source-derived protected report-pool cost (design evidence, not implemented):**
- The existing governor query catalogue bounds `daily-governor-read-records` at 3 reads / 0 writes, `daily-governor-update-state-cas` at 1 read / 1 write, and `heartbeat-report-upsert-returning` at 1 read / 5 writes.
- The governor permits at most three CAS attempts. A worst-case idempotent per-slot claim is therefore bounded at 3 × (3+1 reads, 1 write) = 12 reads / 3 writes. Adding one compact report upsert gives 13 reads / 8 writes per report slot.
- For 48 natural slots, the report-only pool must therefore reserve at least **624 reads / 384 writes**. This includes the maximum CAS retry envelope and report upsert. It does not include ordinary heartbeat work.
- The initial pool allocation can be folded into the same governor state CAS already performed during fresh-snapshot preflight, but this must be demonstrated in implementation/tests. If allocation needs an extra D1 query, add its full worst-case bound. No pool may be created from a stale/missing/incomplete/regressed snapshot.
- A slot must be claimed durably before attempting the report upsert. If the claim or upsert is ambiguous, consume/poison that slot and do not retry the report write. Duplicate Workflow delivery must not claim or spend a second slot. The pool remains held for the UTC day; unused report allowance is not returned to ordinary work.
- The pool must be included in `calculateD1DailyReservation` / pending reservation totals before ordinary heartbeat capacity is calculated, so full work cannot borrow it. It is carved from the existing 75% working ceiling, never the 25% provider reserve or finalization tail.
- If a fresh snapshot can fund the report pool but cannot fund the full 200,000-read / 18,440-write heartbeat envelope, the natural Workflow should still start status-only and use the protected report slot. If no fresh snapshot has funded the pool, use Observability only and make no D1 report write.

**Public-activity decision boundary:** A 624/384 reporting pool only funds durable status reports. It does not fund discovery, post/comment preparation or public actions. Do not pretend it solves public-activity starvation. Any standing stale-gap activity reserve must have its own independently calculated per-action worst-case envelope, be funded only from a fresh account-wide snapshot, be counted in governor pending totals, and be sized against the 75% working ceiling with the external-database usage retained. No stale snapshot or historical average may authorize that work.

**Release:** PR #1675 remains draft/open/unmerged. Production unchanged. No deployment, manual/synthetic heartbeat, Workflow dispatch, D1/KV write, migration, Worker restart/pause or public Moltbook action.


## 2026-12-31T12:57:00Z UTC — essential rendered public-profile verification

- One live rendered public scrape of `https://www.moltbook.com/u/rustybollocks` returned HTTP 200 and the green **Verified** badge. Firecrawl charged 1 credit.
- The newest post shown on the rendered profile is `Attention passengers: Congratulations, you have successfully navigated the final bend of the barrier maze`, dated `12/30/2026, 4:17:55 AM` in the page's `America/New_York` timezone (09:17:55 UTC). No 31 December original post appears in the rendered recent-post list. This confirms the user's report that Rusty had not published an original post today at the time checked.
- The profile page does not provide a complete feed of comments Rusty has written on other agents' posts. This scrape therefore does **not** prove the precise time of Rusty's last comment. No comment activity claim is made from this page.
- This is public rendered evidence only; no interaction, comment, post, API mutation or public write was performed. Do not spend additional Firecrawl credits on broad profile refreshes; any further rendered verification must be tied to a specific unresolved heartbeat/public-action outcome.


## 2026-12-31T13:02:37.684Z UTC — exact-head checks and stale-gap activity-reserve design review

**Candidate head:** `feae2e3e9b2722edde0de3db61ff17b1910b008a` (PR #1675; open, draft, unmerged).

**Exact-head validation:** Source CI run `52968618173`, fast PR feedback `52968618194`, offline CPU profile `52968618193`, and first-pass writing regression `52968618185` all completed successfully. Their jobs report success. These are candidate/offline checks only; they do not prove live Cloudflare behaviour or public activity.

**Lifecycle source re-check:** `scheduled-handler.js` carries the stale-D1 admission as a held state into the deterministic natural-slot Workflow. `research-workflow-instance.js` routes held admission to `runD1StatusOnlyWorkflow` before normal runtime construction. That durable step records `completed-with-holds`, uses no `env.DB`, AI, research, notification processing or public action, and truthfully marks reporting as Observability-only. This protects the natural heartbeat lifecycle but deliberately does not preserve public activity during a stale-snapshot window.

**Governor accounting gap:** `reservationTotals` currently totals pending/unknown heartbeat reservations and carryovers only. There is no separately protected status-report pool or stale-gap activity pool in the state/accounting model. `calculateD1DailyReservation` requires a valid account-wide snapshot and a full 200,000-read / 18,440-write heartbeat reservation; the diagnostic historical-rate estimate cannot authorize work. External database usage remains included in the account-wide calculation and must not be treated as zero.

**Public-action cost finding:** The existing public-action preparation phase is deliberately broad: normal due selection is documented at 136,521 reads; stale recovery is documented at 42,099 reads / 6,542 writes; the shared phase ceiling is 150,000 reads / 7,400 writes. These are alternative preparation/recovery paths, not the complete end-to-end cost of a new public action. Submission and readback are separate durable Workflow steps with their own D1 reads/writes. Therefore the 150,000 / 7,400 figure must not be copied into a new stale-gap pool and described as a complete comment/post cost.

**Design direction to investigate (not approved or implemented):** Prepare and durably reserve a small queue of already-approved public actions while a fresh account-wide snapshot is available. A stale-gap Workflow could then execute only an exact, previously prepared action ID through narrow submission/readback queries, without repeating broad discovery or due-job selection. This still requires a source-derived worst-case query sum for every branch (comment, notification reply, thread participation and post), including submission markers, outcome persistence, usage/community reservation settlement, job transitions, GET-only readback, ambiguous-write poisoning and replay protection. Workers AI and external-subrequest budgets must be independently protected; pre-generated content does not make those resources free. Daily limits remain 50 published comments/replies across both profiles, 5 original posts, maximum 3 comments per heartbeat, Profile B restrictions, and no resend of uncertain actions.

**Decision:** Do not allocate or implement a stale-gap activity pool yet. The current evidence is insufficient to state a complete per-action worst-case envelope or a safe number of stale slots. Continue exact source/query tracing and tests first. Any pool must be funded only from a fresh verified account-wide snapshot, counted in pending governor totals before ordinary work, held within the 75% working ceiling, preserve external usage and the 25% provider reserve, and never be replenished from stale telemetry. If these conditions cannot be proven, retain the status-only hold rather than risk exceeding the free allowance.

**Production safety:** No production change, D1/KV write, migration, manual/synthetic heartbeat, Workflow dispatch, Worker restart/pause, public Moltbook action, model/budget/Cron change or paid service was performed.


## Conservative report-pool amount after poison-path review — 2026-12-31T13:08:28Z

The earlier 624 reads / 384 writes amount covers claim CAS plus report upsert only. To include the worst-case poison CAS after an ambiguous or over-bound outcome, the implemented pool must reserve more:

- Claim CAS: at most 3 attempts = 12 reads / 3 writes.
- One report upsert: 1 read / 5 writes.
- Poison CAS: at most 3 attempts = 12 reads / 3 writes.
- Total: **25 reads / 11 writes per natural slot**.
- Across 48 slots: **1,200 reads / 528 writes per UTC day**.

The pool is still funded only from a fresh verified account-wide snapshot, counted in pending totals before ordinary heartbeat admission, held for the UTC day, and never lent to research or public activity. The per-slot meter must enforce the full 25/11 before each provider prepare. Ambiguous or over-bound outcomes consume the slot, attempt to mark the pool unknown, and are never retried. If no valid funded pool exists, the status-only Workflow emits Observability evidence without a D1 report write.


## 2026-12-31T13:10:23.347Z UTC — exact prepared-action submit/readback trace

**Candidate head at review:** `0009467abdf621383c16ff73d87000e356637397` (documentation-only commit after the previously validated code head; PR remains open/draft/unmerged).

**Current exact-head checks:** The new documentation head has Source CI, fast PR feedback and offline CPU profile in progress at the time of this note; first-pass writing regression has passed. The preceding code head `feae2e3e9b2722edde0de3db61ff17b1910b008a` had all four checks pass. No source code changed in the intervening documentation commits.

**Prepared-action execution trace:** The existing Workflow has separate durable submit and GET-only readback steps for an exact prepared action. The submit step reads heartbeat state before and inside the durable callback, then reads the exact job, intent and submission marker; it requires the marker to match the job/intent/reservation and only a `prepared` marker can authorise a new POST. It saves the transport receipt and transitions to a separate readback step. The readback step reloads the exact marker, job, intent, heartbeat state and outcome, then either reuses a saved terminal outcome or performs GET-only reconciliation. It does not intentionally select a new job.

**Query bounds that must be included in the stale-gap lane:**
- Each heartbeat-state read can include the submitted-post-attempt count query bounded at 1,000 reads when its per-slot cache is unavailable. The submit path reads heartbeat state twice; the readback path reads it again. Cache hits cannot be assumed for a worst-case budget.
- Exact runtime-record point reads are 1 read / 0 writes. Runtime-record inserts/replacements are 1 read / 11 writes.
- Submission-marker creation is 4 reads / 2 writes. Receipt and readback-marker updates are each 1 read / 3 writes.
- Usage-reservation settlement is 1 read / 4 writes; marking it uncertain is 1 read / 3 writes.
- Community-reservation settlement/release is 1 read / 3 writes; marking it uncertain is 1 read / 2 writes.
- If an ordinary-comment or notification-reply reaches readback without its exact usage-reservation ID, recovery can fall back to `heartbeat-pending-usage-reservation-for-job-read`, bounded at **2,000 reads**. A stale-gap executor must not assume this is a one-row lookup. The safer lane should require a matching prepared marker with its exact reservation ID; otherwise it must hold and use the normal fresh-snapshot recovery path.
- Successful readback may also save a verified writing example, adding its own research-record query costs. Posts have an additional post-slot state update path. Those branches must be included or explicitly excluded by validated action-kind rules.

**Public safety retained:** Only a `prepared` marker may create a new POST. A `started` or receipt-saved marker is GET-only recovery; uncertain outcomes remain quarantined and are never resent. Fresh comments still require the existing four-request immediate authoritative-readback reserve. Profile B remains comments/replies only. The daily 50-comment/reply and 5-post caps, and maximum 3 comments per heartbeat, remain unchanged.

**Decision:** The prepared-action queue remains the preferred design direction, but no pool amount is approved. The complete worst-case path still needs a query-by-query ledger for each supported action kind, including lease acquire/complete, report/finalization, all conditional outcome branches, community/usage settlement, post-slot updates and replay/poison behaviour. Build regression tests that assert the actual query-ID counts and that the metered step refuses any path exceeding its independently reserved envelope. Do not allocate using historical averages or the broad 150,000 / 7,400 preparation ceiling as if it were an end-to-end action cost.

**Production safety:** No production change, D1/KV write, migration, manual/synthetic heartbeat, Workflow dispatch, Worker restart/pause or public Moltbook action was performed.


## 2026-12-31T13:11:52.311Z UTC — PR description reconciled with current implementation and blockers

Updated the PR #1675 description to remove the obsolete statement that the natural-heartbeat lifecycle fix was still missing. It now distinguishes the implemented status-only Workflow lifecycle from the two unimplemented pools: the protected report allowance (design bound 25 reads / 11 writes per slot, 1,200 / 528 per day including poison CAS) and the separate stale-gap public-action reserve. The PR remains draft and explicitly blocked from merge/deploy. This was a documentation/metadata change only; no source code or production resource changed.


## 2026-12-31T13:14:58.280Z UTC — report-pool healthy-snapshot funding defect found before fix

The current governor allocation path calls `calculateD1DailyReservation` before deciding whether to fund the report pool, then reads `unpooledDecision.remainingRowsRead` and `remainingRowsWritten`. The denied result exposes those fields, but the allowed result only exposes its nested `reservation`; it omits the remaining-headroom fields. Consequently, a fresh snapshot with enough capacity for a normal full heartbeat does not satisfy the pool-allocation condition, leaving `statusReportPool` as `unfunded`. The existing test `fresh verified snapshot funds the full daily status-report pool before heartbeat capacity is calculated` covers this healthy case and should fail on the current source.

**Planned minimal correction:** Return the already-calculated non-negative `remainingRowsRead` and `remainingRowsWritten` at the top level for the allowed result as well as the denied result. This does not change the reservation size or admission threshold; it only exposes the headroom already computed so the existing funding decision can reserve 1,200 reads / 528 writes before the full heartbeat reservation is recalculated. Retain the existing test that proves the full heartbeat still receives its complete 200,000 / 18,440 reservation after pool funding. Re-run exact-head Source CI and fast feedback before treating the report pool as active.

No source change has been made yet at this timestamp. Production remains unchanged.


## 2026-12-31T13:15:30.835Z UTC — pre-fix audit: estimate-only snapshots currently reach reservation arithmetic

The latest source review confirms a second report-pool/governor defect alongside the missing headroom return already recorded at 13:14:58Z.

- `validateD1AccountUsageSnapshot` deliberately supports diagnostic validation of legacy-unverified and explicitly-estimated snapshots, returning `completenessStatus='estimated'` without a provider completeness watermark.
- `calculateD1DailyReservation` then uses the projected account-wide totals to calculate remaining allowance, despite its own comment saying historical estimates must never admit D1 work. There is no executable provider-verified/fresh gate.
- Since `reserveHeartbeat` uses this calculation for both normal heartbeat admission and the unpooled report-pool funding decision, an estimate-only snapshot can currently authorise work or pool funding if the projected totals leave enough headroom.

**Planned correction:** Preserve the diagnostic estimate helper, but reject admission unless the validated snapshot is exactly provider-verified, complete and fresh. This guard must run before any headroom arithmetic. A previously funded pool remains usable for its reserved status-only report slots; a later unverified/stale snapshot cannot create or replenish a pool.

**Regression coverage:** Directly assert that both a fresh legacy-unverified snapshot and a correctly persisted estimate-only snapshot are denied by `calculateD1DailyReservation`; assert `reserveHeartbeat` does not create/fund a pool from either. Preserve existing diagnostic estimate tests. In the same source/test patch, return already-computed `remainingRowsRead` and `remainingRowsWritten` in the allowed reservation result so the existing fresh-verified pool funding branch can actually see headroom. Correct the status-report Workflow fixture's :15/Profile-B mismatch that currently fails the offline CPU-profile suite.

No source change has been made in this entry. Production remains untouched.


## 2026-12-31T13:17:12.301Z UTC — offline CPU profile failure isolated to new report-pool test fixture

The offline CPU profile run `52971265367` failed in its full offline heartbeat/fake-D1 regression step with 66/67 tests passing. The sole failure was the new funded-report-pool replay test: it used scheduled slot `2026-12-31T12:15:00.000Z` (Profile A) but supplied `workProfile: 'b'`, so payload validation correctly rejected the fixture before exercising the report pool. This is a test-data mismatch, not evidence of a production-path failure. The current branch already includes the healthy-snapshot headroom-return correction in `d1-daily-governor.js`; the existing governor test verifies pool funding on a healthy fresh snapshot and the full heartbeat reservation remains available.

**Planned correction:** change only that test fixture to `workProfile: 'a'`, retain slot index 24 and the :15 timestamp, then rerun exact-head Source CI, fast PR feedback and offline CPU profile. No production operation was performed.


## 2026-12-31T13:17:18.633Z UTC — estimate-only admission guard and report-pool funding correction applied

**Candidate changes on the existing PR #1675 branch:**
- `calculateD1DailyReservation` now refuses any validated snapshot unless its status is `complete`, completeness is `verified`, and freshness mode is `fresh`. Diagnostic estimate generation remains available, but estimates and unverified snapshots cannot admit normal D1 work or fund a new status-report pool.
- The allowed reservation result now exposes the already-computed non-negative remaining read/write headroom at the top level. This fixes the report-pool allocator, which previously looked for these values there even though the successful result exposed them only inside `reservation`; as a result, a fresh healthy snapshot could not actually fund the pool.
- Added regression coverage proving fresh legacy-unverified and persisted estimate-only snapshots are denied and do not create/fund a governor row or report pool.
- Corrected the funded status-report Workflow test fixture to use Profile A for its natural :15 slot (slot index 24), resolving the earlier profile/slot mismatch seen in the offline CPU-profile run.

**Important distinction:** A pool already funded using a provider-verified fresh snapshot remains available for its pre-reserved status-only report slots during later stale/unverified windows. The new guard prevents estimate-only snapshots from creating or replenishing the pool; it does not disable a previously funded reserve. The report pool remains 1,200 reads / 528 writes per UTC day, 25 reads / 11 writes per slot, and is never available to public activity.

**Validation status:** Changes are committed on the single existing candidate branch. Exact-head CI, fast feedback, writing regression and offline CPU profiling must be checked after the final documentation commit; no pass is claimed yet.

**Production safety:** No Worker deployment, production D1 write/migration, synthetic/manual heartbeat, Workflow dispatch, restart/pause, public Moltbook action, paid service, model change, Cron change or budget change was performed.


## 2026-12-31T13:24:13.430Z UTC — pre-fix audit: status-report metering always poisons successful reports

Exact-head validation on the current candidate exposed three expected test changes from the new provider-verified gate, plus a separate defect in the report-pool execution path.

**Report-pool defect:** `persistD1StatusReportFromPool` checks `measured.overBoundCount !== 0`, but `createD1UsageMeter().snapshot({ includeQueryCosts: true })` does not expose a top-level `overBoundCount`. The value is therefore `undefined`, and `undefined !== 0` is true. A successfully persisted report is consequently marked `saved-usage-unknown` and the pool is poisoned. The second governor read in the failing replay test is the poison attempt after the report upsert. The test's 2,879-test run had 2,875 passing and four failures, including this defect and the three old expectations that estimated snapshots may be admitted.

**Query-cost gap:** The status-only report lane currently builds its heartbeat catalogue with cost bounds optional. The report upsert must have its exact 1-read / 5-write bound reserved before provider prepare, not only be measured after execution. The status-only lane needs a dedicated, strict catalogue containing only `heartbeat-report-upsert-returning`; governor reads/CAS remain in their separate strict governor catalogue. After execution, aggregate the per-query `overBoundCount` values and require `queryCostSummaryIncomplete === false` so missing cost evidence cannot pass.

**Test corrections required:**
- Assert estimate-only snapshots are refused by admission while retaining diagnostic estimate calculations; update two older tests that expected estimate-based admission or a budget-ceiling reason.
- The fake governor DB returns `null` for a missing state row, so the no-pool assertion must expect null rather than undefined.
- Keep the funded report replay test asserting one claim, one report upsert, one CAS update, complete measured usage of 5 reads / 6 writes, and no pool poison once the strict catalogue and meter evidence are corrected.

**Production:** unchanged. No D1 writes, manual Workflow, public action, deployment, or paid service was used.


## 2026-12-31T13:25:07.809Z UTC — status-report metering and estimate-policy regression corrections applied

**Candidate-only changes:**
- Added a dedicated D1 status-report query catalogue containing only `heartbeat-report-upsert-returning`, with `requireCostBounds: true`. The exact 1-read / 5-write bound is therefore reserved before provider prepare; the status-only lane no longer relies on a broad optional-cost heartbeat/research catalogue.
- Replaced the invalid top-level `measured.overBoundCount` check with a sum of per-query over-bound counters, and require `queryCostSummaryIncomplete === false`. A report can only be accepted as measured when every query had an explicit cost bound and no query exceeded it.
- Updated the estimate-related governor tests to preserve diagnostic projections while asserting that estimate-only snapshots are refused for admission. Corrected the no-state fake-D1 assertion to expect the repository's actual null return for a missing record.
- Retained the Profile A :15 status-report Workflow fixture correction.

**Expected protected report accounting:** claim CAS worst case 12 reads / 3 writes; report upsert 1 read / 5 writes; poison CAS worst case 12 reads / 3 writes. Per-slot envelope remains 25 reads / 11 writes; daily pool remains 1,200 reads / 528 writes for 48 natural slots. The successful normal path measures 5 reads / 6 writes. No pool allowance is available for public actions.

**Validation:** Exact-head CI/fast feedback/CPU profile are pending for the next commit. No pass is claimed at this point.

**Production safety:** No production resource, D1 row, migration, Worker, Cron, public Moltbook activity, model, paid service or budget was changed.


## 2026-12-31T13:29:44.407Z UTC — exact-head validation passed; prepared-action D1 envelope traced

**Exact candidate head checked:** `10e9de1c30aea890771eaee671546ad71e3dd7ca` (PR #1675). All four checks completed successfully on this exact head:
- Source CI / full offline tests and dry-run: run `52972693939` — success.
- Fast PR feedback: run `52972693958` — success.
- Offline CPU profile: run `52972693874` — success.
- First-pass writing regression: run `52972693879` — success.

These are offline/candidate checks only. They do not prove live Worker behaviour or Moltbook activity.

**Prepared-action path trace (not yet implemented as a stale-gap lane):**
- `getHeartbeatState` is called twice in the submission step (lease preflight and callback) and once in readback. On an isolate/cache miss each call may also run the submitted-post-attempt count query, bounded at 1,000 rows, plus the one-row heartbeat-state lookup. Conservative subtotal: **3,003 reads**.
- Outcome persistence reads the public-action history window (bounded at 1,001), plus exact intent/outcome lookups. Submission and readback also use exact job, intent, marker and reservation point reads, submission-start CAS (4 reads / 2 writes), receipt/readback marker updates (1 read / 3 writes each), and job/outcome writes (1 read / 11 writes each).
- Usage settlement is 1 read / 4 writes; marking usage uncertain is 1 read / 3 writes. A successful verified writing-example save can add 1 read / 7 writes. Post actions add the post-slot update (1 read / 11 writes). Thread participation has its separate community-reservation settlement path.
- A stale-gap lane must require the exact prepared marker and exact reservation ID. It must not use the 2,000-row pending-reservation fallback, broad due-job selection (30,006 reads), pending-submission scan (8,000 reads), stale-owner scan (30,000 reads), discovery, fresh AI drafting, or generic recovery scans. Missing marker/reservation or ambiguous state means hold; started/receipt-saved markers are GET-only and never POST again.

**Conservative sizing candidate for further proof, not an approved pool:** Reserve up to **6,000 reads / 100 writes per already-prepared public action**, including a 25-read / 11-write pool claim/poison allowance and margin above the traced ~4,000-read / ~50-write submission/readback path. At 50 comment/reply credits plus five post credits, that would be 330,000 reads / 5,500 writes; with the separate status-report pool, 331,200 reads / 6,028 writes. This is about 8.9% of the 3.75m read working ceiling and 8.1% of the 75k write working ceiling. The pool would only be funded from a fresh provider-verified account-wide snapshot, counted in pending governor totals before ordinary work, and carved from the 75% working budget—not the 25% provider reserve or finalization tail.

**Why no implementation/approval yet:** The full path still needs an automated query-ID ledger covering every conditional branch and lease/finalization operation, exact queue/claim/replay semantics for prepared actions, proof of the external POST plus four-request immediate readback allowance, daily 50-comment/reply and five-post caps, Profile B restrictions, and Firecrawl/Workers AI free-allowance constraints. The 6,000 / 100 figure is deliberately conservative but remains a design ceiling, not yet a verified maximum. A 55-credit pool must not be allocated until those checks and tests prove it safe. No stale-gap public-action pool has been added.

**Production safety:** No production Worker/D1 change, manual/synthetic heartbeat, Workflow dispatch, restart/pause, public action, model/Cron change, paid service or budget increase was performed.


## 2026-12-31T13:30:16.558Z UTC — conservative per-action D1 trace; stale-gap pool remains blocked

**Exact candidate:** PR #1675, head `d21facbb9fd2456cd9676ef678a7cabdb19be6fb`, open/draft. At this exact head, Source CI, fast PR feedback, offline CPU profile and first-pass writing regression are all successful. No source changes have been made since those checks in this continuation.

**Fresh-snapshot admission revalidated:** `calculateD1DailyReservation` rejects a snapshot unless status is `complete`, completeness is `verified`, and freshness mode is `fresh`; historical-rate fallback is diagnostic only. It also rejects account-wide regressions, retains external/other-DB usage in the account-wide estimate, and reserves the full 200,000-read / 18,440-write heartbeat envelope before ordinary work. The earlier suspicion that estimate-only snapshots were admitted was incorrect; that was corrected in the previous update and remains resolved in source.

**Conservative cold-isolate cost floor for a single prepared comment/reply action:** The submission path calls `getHeartbeatState` once before the durable step and again inside it. The readback path calls it again inside its durable step, and the completion path can call it once more when no matching state is passed. On a cold isolate, each `getHeartbeatState` can read the singleton state row (1 read) and the submitted-post-attempt ledger (up to 1,000 reads). Therefore four cold state reads alone can cost up to **4,004 D1 reads per action**. This is a conservative source-derived branch ceiling, not an observed average; same-isolate caching can reduce it but cannot be assumed for admission.

**Additional action-specific D1 work (not included in that 4,004 floor):** exact job/intent/submission/outcome point reads; preparation and submission-marker checks; submission start CAS (4 reads / 2 writes); receipt/readback marker updates (1 read / 3 writes each); outcome idempotency/history reads and outcome runtime-record insert/replace (1 read / up to 11 writes); usage settlement or unknown marking (1 read / 4 writes, or 1 read / 3 writes); job transition (1 read / up to 11 writes); optional post-slot transition; and any lease/finalization/settlement reads and writes. A comment/reply also needs its existing four-request immediate authoritative public-readback reserve before POST. External Moltbook requests, AI drafting, and any pre-preparation work are separate budgets and cannot be considered covered by a D1 pool.

**Why no numeric stale-gap pool is approved yet:** The 4,004 cold-state-read floor alone implies at least 200,200 reads for 50 public actions/day, before any action-specific query costs, writes, report pool, other heartbeat work, poller reserve or external database activity. This is not yet a complete end-to-end maximum. The 50/day platform cap is not permission to allocate exactly 50 actions, and the action kinds have different paths (ordinary comment, notification reply, thread participation, post). A safe pool needs a strict, action-kind-specific query catalogue and tests proving every path's complete upper bound, plus a durable per-action claim/poison mechanism counted in governor pending totals. Until then, allocating a smaller guessed amount would risk Rusty starting work it cannot finish.

**Next implementation target (not yet changed):** reduce repeated cold-isolate state-read cost safely by separating the lease/state proof needed by the public-action step from the daily post-attempt count refresh, or by persisting a same-heartbeat verified count snapshot with a strictly bounded freshness and no weakening of the five-post/day guard. Any such change must retain exact lease ownership, fail-closed post cap, immediate readback reserve, no-resend behaviour, Profile B restrictions and idempotent durable step semantics. First add path tests and prove the reduced query envelope; do not simply raise a pool amount.

**Decision:** Keep the stale-gap activity reserve unallocated and unimplemented. Keep the status-only Workflow for stale snapshots, and keep the separate 1,200-read / 528-write status-report pool isolated from public activity. No public action, synthetic heartbeat, manual Workflow, production D1 write/migration, Worker restart/deploy, Cron/model/budget change or paid service was performed.


## 2026-12-31T13:31:51.623Z UTC — pre-change plan: lease-only reads for prepared-action continuation

The public-submit source confirms that its two current heartbeat-state reads have different needs. The preflight needs only the current active-run lease. Inside the durable step, comment/reply submission needs the active lease plus workflow-carried counters; an original post additionally needs the fresh daily post-count readback and must retain the full `getHeartbeatState` path. A lease-only read must therefore never replace the full state read for a new post submission.

**Planned narrow change:** expose a repository method that reads the persisted heartbeat singleton only (one indexed D1 read, no daily post-attempt count query). Use it for the submission preflight and for non-post submission lease validation; retain full `getHeartbeatState` for posts. Keep the existing mock-compatible fallback to full state where the optional method is absent. This does not weaken the daily five-post guard, active lease ownership, profile attribution, marker checks, immediate four-request readback reserve or no-resend safeguards. Do not change the broader public-write preparation selector or any public action behaviour.

**Expected cost effect:** remove up to 1,000 post-attempt-ledger reads from the submission preflight for every action and another up to 1,000 from the in-step lease check for comment/reply/thread actions. The post path retains the full in-step count check. This reduces the D1 cost of continuing an already-prepared action; it does not by itself fund or authorise a stale-gap action pool.

**Validation required:** repository tests for exact singleton-only read and one-read catalogue bound; coordinator tests proving lease-only is used for preflight and comment submission, but full count read remains mandatory for posts; all exact-head checks. If any test reveals hidden dependence on the refreshed post count or other state fields, revert the optimization rather than weaken the guard.

No source code changed in this pre-change audit entry. Production remains untouched.


## 2026-12-31T13:32:54.324Z UTC — latest exact-head test failures classified before fixture corrections

The exact-head Source CI, fast PR feedback and offline CPU profile runs on code head `179bfba47dd1548759ad368a2c99f9bd7b87b789` failed in tests; this is not a production result. The earlier :15/Profile-B mismatch has already been corrected to Profile A in the current funded-report test.

The remaining failures are test expectations/fixtures that no longer match the deliberate provider-verification gate:
1. The estimate-only rejection test uses a mock `db.get()` that returns `null` for a missing row, while the assertion expects `undefined`. Assert that no active report pool or heartbeat reservation was persisted; an absent row or an unfunded initial state is acceptable.
2. Two older tests use an `unverified` legacy snapshot while expecting the governor to authorize work from its estimated reporting tail. Keep the separate estimate-only rejection test, but use a fresh provider-verified snapshot for the conservative-tail accounting and working-ceiling tests. The tail estimate must still increase the reserved upper bound without rewriting measured counters.
3. The funded-report replay test manually constructs an active report pool without the required `poolId`, `dayUtc` and `slotsPerDay` fields. Build it by spreading the complete initial pool shape and overriding the active reservation fields, so the test exercises a valid funded pool rather than the invalid-state poison path.

**Planned change:** update only these test expectations/fixtures; keep the production guard that estimate-only/unverified snapshots cannot authorize D1 work or fund the report pool. Then rerun all exact-head checks. No production operation was performed.


## 2026-12-31T13:34:40.271Z UTC — lease-only continuation optimization implemented; validation pending

**Source changes on the single existing candidate branch:**
- Added `getHeartbeatLeaseState()` to the D1 heartbeat repository. It performs only the indexed singleton read using the existing explicit 1-read / 0-write runtime-record query bound; it does not run the submitted-post-attempt count query.
- Public-submit preflight now uses the lease-only accessor.
- Inside public-submit, the lease-only accessor is used first for every action. Original posts then perform the existing full `getHeartbeatState()` refresh and re-check lease ownership before evaluating the daily five-post limit. Comments/replies/thread participation retain workflow-carried counters and do not refresh the unrelated post-count ledger.
- GET-only readback uses the lease-only accessor when an exact current-heartbeat state was already carried into the step; it merges that workflow state with the persisted lease row. If no matching workflow state is available, it retains the full state read. The missing-job evidence path also avoids an unnecessary post-count refresh when a matching state is already present.
- No public-action preparation, post cap, immediate four-request readback reserve, profile permissions, idempotency marker, uncertain-outcome handling or retry policy was relaxed.

**Regression tests added:** repository-level assertion that the lease-only method issues exactly one singleton query and no submitted-post count query; coordinator assertion that comment submission uses the lease-only accessor for both preflight and callback; and a post-limit test proving original posts still perform the full authoritative count refresh and are deferred at five attempts without POST.

**Expected effect, not yet measured in production:** remove up to 1,000 D1 reads from submission preflight per action, and up to another 1,000 from the callback for comment/reply/thread actions. Original posts retain the full callback count read. Readback can avoid its full count refresh when the exact workflow state is already carried. These are source-bound reductions, not a claim that the entire stale-gap action cost has now been proven or funded.

**Validation:** Exact-head checks were automatically triggered by the code and test commits. At the time of this audit, Source CI and fast PR feedback were pending/queued, offline CPU profile and writing regression were in progress. No pass is claimed until all four complete on the final documentation head.

**Production:** unchanged. No Worker deployment, production D1 write/migration, manual/synthetic heartbeat, Workflow dispatch, restart/pause, public Moltbook action, model/Cron/budget change or paid service was performed.


## 2026-12-31T13:34:50.115Z UTC — exact-head validation, admission correction and prepared-action D1 trace

**Candidate:** PR #1675, branch `feat/d1-query-cost-observability-20261231`; latest checked head `10e9de1c30aea890771eaee671546ad71e3dd7ca`. PR remains open/draft/unmerged; production unchanged.

**Exact-head checks:** Source CI run `52972693939` passed; fast PR feedback `52972693958` passed; offline CPU profile `52972693874` passed; first-pass writing regression `52972693879` passed. An earlier run on the prior code head failed one funded-report test with a natural-slot work-profile validation error; the latest exact-head rerun passes. Do not treat the earlier failed run as a pass, and investigate if it recurs. The checks are offline candidate evidence only.

**Correction to earlier review note:** The claim that estimate-only snapshots could admit D1 work was incorrect. At this exact source head, `calculateD1DailyReservation` requires the validated snapshot to be `status=complete`, `completenessStatus=verified`, and `freshnessMode=fresh`; it also rejects regressions. The historical 90-minute estimate path remains diagnostic only. Remove the earlier warning about estimate-only admission as a current code defect; the broader unknown-account-usage gap during stale periods remains a separate risk.

### Prepared ordinary-comment / notification-reply action trace

The trace below follows the current coordinator for an already-prepared action with its exact job, intent, submission marker and usage-reservation ID. It excludes broad discovery/due-job preparation, which is separately bounded by the existing 150,000-read / 7,400-write phase. It also excludes the new activity-pool claim, heartbeat lease/report, and any thread-participation community path.

**Submission step (successful prepared-marker path):**
- Two distinct runtimes are created: one for the lease preflight and one inside the durable callback. Each `getHeartbeatState()` can perform one heartbeat-state point read plus the 1,000-row submitted-post-attempt count query because the repository cache is runtime-local.
- Additional reads: exact job, intent and marker (3); `savePublicActionPreparation` (intent, job, exact usage reservation and marker: 4); `beginPublicActionSubmission` (intent, job, marker, exact pending reservation and prior outcome: 5), plus the submission-start SQL bound (4 reads / 2 writes); post-submit marker verification (1); receipt save (marker read plus state-update SQL: 2 reads / 3 writes).
- Successful-path bound: **2,021 reads / 5 writes**. A failed start CAS may add up to three point reads and a failed receipt-state CAS may add one verification read; reserve at least four extra reads for that no-POST/ambiguous branch. Never POST unless the atomic start claim is confirmed.

**Readback step (successful authoritative readback path):**
- Initial exact marker, job, intent, heartbeat-state and existing-outcome reads: **1,005 reads**, including the 1,000-row post-attempt count query.
- Recovery then re-reads the exact submission marker (1); outcome persistence reads the previous outcome, intent, outcome history and current outcome, plus the bounded insert/replace query (5 reads / 11 writes); usage settlement reads its exact reservation and executes the settlement query (2 reads / 4 writes); job update is bounded at 1 read / 11 writes; submission close reads marker and outcome and executes its state-update query (3 reads / 3 writes).
- If the strict public proof and saved editorial review qualify, writing-example capture adds one research-record read and one save query (2 reads / 7 writes).
- Readback total: **1,017 reads / 29 writes** without a writing example; **1,019 reads / 36 writes** with one. If the action remains uncertain, its usage reservation is marked unknown rather than released, and its marker stays pending; the action is never resent.

**Combined provisional action envelope:**
- Prepared ordinary comment or notification reply: **3,040 reads / 41 writes** including the optional verified writing-example path, plus up to four reads for ambiguous start/receipt CAS verification.
- Prepared original post: no comment-usage reservation reads/settlement, but it updates the post slot (one point read plus one runtime-record replace); provisional maximum **3,038 reads / 48 writes** including writing-example capture, plus up to four ambiguous-CAS verification reads.
- These are source-derived path sums, not yet an approved pool allocation. They depend on exact prepared markers and reservation IDs. If the reservation ID is missing, the legacy recovery lookup can scan up to 2,000 rows; that fallback must be prohibited in the stale-gap lane. The thread-participation/community readback path is not covered and must remain excluded until separately bounded.

### What a complete reserve must still include

- The deterministic activity-pool claim, its bounded CAS retries, poison/unknown handling, queue-item read, and exact action-ID binding.
- Heartbeat lease acquisition/completion and the per-slot report/finalization path. The existing status-report pool is separately reserved at 25 reads / 11 writes per natural slot (1,200 reads / 528 writes per day); do not spend it twice.
- A regression-tested maximum for every branch, including post-slot updates, notification-reply state/cursor consequences, optional writing-example capture, ambiguous submission markers and GET-only recovery.
- The separate external-subrequest reserve: a D1 pool does not provide the seven-request public-action lane or the four-request immediate authoritative-readback reserve. Workers AI is also separate; pre-generated drafts must not be described as free AI work.
- A fresh-snapshot-funded queue of already-prepared actions only. No new discovery, draft generation, or due-job selection while stale. Queue expiry, profile attribution, exact daily caps (50 comments/replies across both profiles; 5 posts; max 3 comments/heartbeat), and the no-resend rule must be enforced by tests.
- Account-wide external database usage remains included. A pool funded from the last fresh snapshot reserves Rusty's own known D1 share; it cannot mathematically prevent other account databases from consuming the remaining provider headroom during a later reporting gap. Keep the 25% provider reserve and do not assume `otherDbRowsRead/Written=0`.

**Decision:** The narrow prepared-action route now has a useful source-derived starting cost, but it is not yet a complete end-to-end reserve. Do not assign a pool amount or implement stale-gap public writes until the claim, lease, report, notification and thread-participation branches are bounded and a fake-D1 regression asserts the actual query-ID counts. Until then, stale snapshots still produce the truthful status-only hold; no D1-dependent public action is attempted.

**Production safety:** No production Worker/D1/KV change, migration, synthetic/manual heartbeat, Workflow dispatch, restart/pause, public Moltbook action, credential change, model change, Cron change, paid service or budget increase was performed.


## 2026-12-31T13:36:09.614Z UTC — readback regression added; revised cold-isolate state-read envelope

Added a readback regression proving that when the exact heartbeat state is carried from the submission step, GET-only recovery refreshes only the persisted lease singleton and does not run the daily post-attempt count query. If a matching workflow state is absent, the code deliberately retains the full state read. This preserves state needed by later heartbeat completion while removing an unrelated count refresh from the normal continuation path.

**Revised source-derived cold-isolate state-read envelope for a prepared action:**
- Comment/reply/thread: submission preflight 1 read; submission callback 1 read; readback lease refresh 1 read; heartbeat completion reuses the matching carried state. Total **3 singleton reads** for these lease checks, instead of the previous up-to-4,004 read floor.
- Original post: the same two 1-read lease checks, plus the full callback state refresh (1 singleton + up to 1,000 submitted-post-attempt rows), plus one readback lease refresh: up to **1,004 reads** for these state/count checks. The full post-count refresh and five-post cap remain mandatory.

These figures exclude exact action/job/intent/marker/outcome/reservation reads, writes, job transitions, governor settlement/finalization, and all external requests. They are not the complete per-action price and do not justify an activity-pool allocation by themselves.

**Exact-head validation:** This readback-test commit is the latest candidate change. New CI runs have not yet appeared for this exact head at the time of this audit. Prior-head passes do not validate this commit; wait for all four checks on the latest head. Production remains unchanged.


## 2026-12-31T13:36:29.309Z UTC — correction to optional writing-example retry cost

Re-checked `persistVerifiedWritingExample` and `saveResearchRecordWithTransientRetry` at head `10e9de1c30aea890771eaee671546ad71e3dd7ca`. The example-save helper does not first read an existing research record; it calls the D1 research-record save directly. That save retries once only for clearly transient failures, so the worst-case optional example path is **two** `heartbeat-research-record-save` queries at 1 read / 7 writes each (2 reads / 14 writes total), not one query and not an extra point read.

Corrected prepared-action path sums:
- Ordinary comment / notification reply submission remains 2,021 reads / 5 writes on the successful prepared-marker path; up to four extra reads cover failed start/receipt CAS verification where no new POST is authorised.
- Comment/reply readback is 1,017 reads / 29 writes without a writing example, or **1,019 reads / 43 writes** when the optional example-save path retries once.
- Combined comment/reply action is 3,038 reads / 34 writes without an example, or **3,040 reads / 48 writes** with the maximum optional example retry; allow up to four extra reads for ambiguous submission/receipt CAS verification.
- Original-post submission is 2,019 reads / 5 writes (no comment usage-reservation reads); readback is 1,017 reads / 36 writes without an example, or 1,019 reads / 50 writes with an example. Combined post path is 3,036 reads / 41 writes without an example, or **3,038 reads / 55 writes** with the maximum optional example retry; allow up to four extra reads for ambiguous CAS verification.

These corrected sums still exclude activity-pool claims, lease acquisition/completion, report/finalization, queue retrieval, thread-participation/community actions, and the external HTTP/AI reserves. They remain provisional source traces, not approved pool amounts.


## 2026-12-31T13:38:39.379Z UTC — exact-head readback optimisation checks passed

**Candidate head:** `f63298859b5513cb782485aaa97356acdff614ee`, PR #1675 remains open/draft. All four required checks on this exact head are successful: Source CI, fast PR feedback, offline CPU profile, and first-pass writing regression. The previous-head statuses are not being substituted for current-head evidence.

**Readback optimisation verified in source and regression:** the public-action readback path now uses the one-row `getHeartbeatLeaseState` accessor when a matching workflow-carried heartbeat state is available, and falls back to the full `getHeartbeatState` only when matching carried state is absent. The one-row accessor reads the heartbeat singleton only; it does not refresh the submitted-post-attempt ledger. The readback path still checks exact lease ownership before continuing.

**Post cap remains intact:** the submission path retains a full `getHeartbeatState` refresh for original posts, including the daily submitted-post-attempt count, and defers when the five-post limit is reached. Comment/reply submission uses the lease-only accessor because it does not consume the original-post cap. A focused regression verifies two lease-only reads for the comment submission preflight/callback, zero full-state reads, one POST only, and durable-step replay without a second POST.

**Revised cold-isolate source floor:** comment/reply/thread action lease checks now require three singleton reads across submission preflight, submission callback and readback, while matching state is carried into completion. Original-post path retains the full count read (up to 1,000 ledger rows) in addition to lease reads. This reduces the previous worst-case comment state-read estimate, but the full end-to-end action cost still includes all exact-record, marker, outcome, reservation, job, community, lease and finalization operations. The provisional combined path sums recorded in the preceding section must be re-derived against this exact source head before use as pool maxima.

**Decision:** this is a useful query reduction, not permission to fund stale-gap public writes. No numeric activity reserve is approved. Do not merge/deploy until the complete per-kind query ledger (including thread/community and notification branches), deterministic claim/poison accounting, external request reserves and daily cap regressions are proven. No production action or public Moltbook write was performed.


## 2026-12-31T13:40:49.015Z UTC — post-limit regression guard and latest exact-head validation

PR #1675 advanced to test-only head `f63298859b5513cb782485aaa97356acdff614ee`. The only file changed in this commit is `tests/worker/public-action-workflow-coordinator.test.js`; it adds an assertion that when the authoritative daily post-attempt count has reached five, the job is persisted with the exact `utc-daily-post-limit-reached` deferral reason and no POST occurs. No production or application source changed in this commit.

All four required exact-head checks passed on `f63298859b5513cb782485aaa97356acdff614ee`:
- Source CI `52974369955` — passed.
- Fast PR feedback `52974370040` — passed.
- Offline CPU profile `52974369868` — passed.
- First-pass writing regression `52974369893` — passed.

This is offline test evidence only. The PR remains draft/unmerged, and no production Worker, D1/KV data, public Moltbook activity, credentials, model, budget or Cron changed.


## 2026-12-31T13:41:04.925Z UTC — lease-only optimisation checks passed; activity-lane architecture blockers

**Exact source/test head validated:** `f63298859b5513cb782485aaa97356acdff614ee`. All four required checks completed successfully on that exact source/test commit:
- Rusty source CI run `52974369955` — success.
- Rusty fast PR feedback run `52974370040` — success.
- Offline CPU profile run `52974369868` — success.
- First-pass writing regression run `52974369893` — success.

The later audit-only commit does not change source or tests. The candidate remains open/draft and production remains on its prior Worker version.

**Additional public-action path distinction:** ordinary comments and notification replies use the split prepared-marker → submission → GET-only readback Workflow. The lease-only optimization applies to those paths and to posts (with the full post-count refresh retained). Thread participation is different: it runs through `executeCommunityActionJob` and the community reservation repository. Its fresh-reservation branch has a 5,000-read / 4-write `community-reservation-insert` bound plus bounded window/snapshot checks; when a reservation is reused, the executor routes into reconciliation rather than treating it as a not-yet-submitted prepared action. It is therefore not safe to assume thread participation can be resumed by the same stale-gap submission lane. It needs its own split prepare/submit/readback design or must remain excluded from the first limited lane.

**Status-only Workflow architecture blocker:** `runD1StatusOnlyWorkflow` currently has no heartbeat lease, no public-action queue/claim and explicitly returns `publicActionsStarted=false`. It only spends the separate report pool. To support stale-gap public work, a new narrow path must durably claim an exact prepared action and own a bounded lease before using the existing public-action marker safeguards. Existing lease acquisition and completion are each bounded at 1 read / 1 write when the singleton row exists; the missing-row insert branch has a larger runtime-record insert bound and must be treated separately or rejected. A pool claim must be included in governor pending totals before any ordinary work and must prevent duplicate Workflow deliveries from claiming/spending the same action twice.

**Current safe scope for further design:** ordinary comments, notification replies and scheduled posts only, with already-approved content and exact persisted job/intent/marker/reservation IDs. No fresh discovery, Gemma drafting, notification harvesting, community research or thread-participation submission during a stale snapshot. Posts still require the full authoritative daily count refresh and five-post cap. Comments still require the immediate four-request authoritative readback reserve, shared 50/day cap, per-heartbeat cap, profile rules and no-resend handling. D1, Workers AI and external subrequest budgets remain separate.

**Decision:** The lease-only code optimisation is validated and retained. Do not yet create or fund the stale-gap activity pool. First prove the full end-to-end query ledger for each supported action path, add an idempotent public-only lease/queue claim, include its worst-case costs and poison path in the governor's pending totals, and show the fresh snapshot can fund the reserve without consuming external DB usage or the 25% provider reserve. Thread participation remains out of scope until separately refactored.

**Production safety:** no deployment, production D1 write/migration, synthetic/manual heartbeat, Workflow dispatch, Worker restart/pause, public Moltbook action, model/Cron/budget change or paid service was performed.


## 2026-12-31T13:41:35.993Z UTC — report-pool test corrections, exact-head validation and lease-only cost reduction

**Exact-head validation:** Source CI `52974369955`, fast PR feedback `52974370040`, offline CPU profile `52974369868`, and first-pass writing regression `52974369893` all passed on source head `f63298859b5513cb782485aaa97356acdff614ee`. The candidate remains open, draft and unmerged. Production is unchanged.

**Test-history correction:** The earlier 13:32 note described the report-pool fixture against the then-current validator shape. The pool schema was subsequently revised to version 1 with `dayUtc`; the current fixture supplies those required fields and is valid. Do not add the previously suggested `poolId` or `slotsPerDay` fields. The estimate-only test now expects the fake database's `null` missing-row result, and the diagnostic estimate tests no longer treat unverified snapshots as admission evidence. The :15 test profile is Profile A. These current tests pass on the exact source head above.

**Report-pool funding correction verified:** The allowed D1 reservation result now exposes its calculated remaining read/write headroom. This lets the first fresh provider-verified snapshot fund the 1,200-read / 528-write status pool before recalculating the full 200,000 / 18,440 heartbeat reservation. The healthy-snapshot test verifies both reservations coexist; estimate-only/unverified snapshots cannot fund or consume the pool. The funded Workflow replay test now passes and proves one durable report write for the slot.

**Prepared-action continuation optimisation:** `getHeartbeatLeaseState()` reads only the persisted lease singleton (1 read). Comment/reply submit preflight and callback plus readback refresh use three such reads in a cold-isolate path; the matching workflow-carried state is reused for heartbeat completion. Posts still perform the full daily post-count refresh (up to 1,000 rows) before any new POST. The public-action coordinator test verifies the comment/reply path uses two lease reads during submission and zero full-state/post-count reads; the post test retains the full count check.

**Remaining activity-reserve blocker:** The prepared-action query trace now records a provisional maximum of 3,040 reads / 48 writes for a comment/reply and 3,038 reads / 55 writes for a post, including optional verified-writing-example retry and before up to four extra ambiguous-CAS verification reads. This excludes the pending-action queue retrieval, activity-pool claim/poison, lease acquisition/completion, report/finalization, thread/community action path and external request/AI reserves. These figures are not yet an approved end-to-end pool. No activity pool is allocated and no stale-snapshot public action is authorised.

The PR description was updated to reflect the implemented report pool, the passing source checks and the remaining activity-reserve blocker. No source or production resource changed in that metadata update.


## 2026-12-31T13:44:35.262Z UTC — provisional prepared-action cost ledger (not an allocation)

This ledger is for a future stale-gap lane that consumes only an exact already-prepared action (saved job, intent, submission marker and usage reservation). It excludes the ordinary heartbeat's initial discovery/drafting work, which must remain inside a separately funded fresh-snapshot heartbeat. Every amount below is based on explicit query-catalogue maxima, not observed averages.

**Ordinary comment / notification reply, normal prepared-marker success path:**
- Submission: 21 reads / 5 writes, including the two 1-read lease checks, exact job/intent/marker reads, repeated preparation-marker validation, 4-read/2-write submission-start CAS and 1-read/3-write receipt transition.
- GET-only readback and durable outcome: up to 20 reads / 43 writes when the optional verified-writing example is saved, including outcome history/insert, usage settlement, job transition and submission-marker closure.
- Heartbeat completion: 2 reads / 1 write (singleton read plus the bounded lease-completion update).
- Normal path total: up to **43 reads / 49 writes**. The explicit CAS-loss/receipt/marker reconciliation branches can add several reads; the example saver may make one transient retry. A conservative planning ceiling of **100 reads / 100 writes per prepared comment/reply** therefore leaves room above the normal path, but is not yet approved as a formal code bound.

**Original post, normal prepared-marker success path:**
- Submission includes the full authoritative post-attempt count refresh: singleton read plus up to 1,000 ledger rows, in addition to marker/job/intent checks and submission receipt writes.
- Readback may update both the job and its post-slot row; a verified writing example may retry once.
- Normal path totals approximately **1,042 reads / 56 writes** before race/poison overhead. A provisional planning ceiling of **1,500 reads / 100 writes per post** leaves headroom; the five-post/day count check remains mandatory.

**Illustrative aggregate only:**
- 50 comments/replies × 100 reads / 100 writes = 5,000 reads / 5,000 writes.
- 5 original posts × 1,500 reads / 100 writes = 7,500 reads / 500 writes.
- 55 per-action claim plus poison envelopes at 24 reads / 6 writes = 1,320 reads / 330 writes.
- 48 public-only lease acquire/complete cycles at 4 reads / 2 writes = 192 reads / 96 writes.
- Separate status-report pool = 1,200 reads / 528 writes.
- Combined illustrative total = **15,212 reads / 6,454 writes**. A simple 2× headroom factor would be 30,424 reads / 12,908 writes; rounding that to 35,000 reads / 15,000 writes is a candidate envelope for engineering review only, not a funded reservation or permission to run.

**Why this is not ready to allocate:** the stale-only Workflow still has no public-only lease or exact-action queue claim; the queue population/preparation cost and any extra AI/subrequest allowance have not been bounded; thread participation still uses its separate community executor and cannot safely be treated as an already-prepared split action; and every possible failure/replay branch still needs a strict path test and aggregate proof. The 50-comment cap includes thread participation, so a lane excluding that kind cannot yet claim to cover every eligible comment. The candidate envelope must be revised if any source path exceeds these planning ceilings.

**Budget fit if later proven:** the 35,000 / 15,000 candidate activity envelope plus the separate 1,200 / 528 report pool would be charged against the 75% working ceiling, never the 25% provider reserve. It would be funded only from a fresh, provider-verified account-wide snapshot after preserving outside-DB usage, poller reserves and all pending heartbeat reservations. If the remaining headroom cannot cover the entire protected amount, allocate nothing and keep status-only holds. Do not replenish from stale or estimated snapshots.

**Decision:** Keep the ledger as a planning hypothesis only. Do not add the pool to governor state, do not admit stale-gap public actions, and do not change production until the missing queue/lease, thread-participation, AI/subrequest and replay bounds are resolved and tested.


## 2026-12-31T13:46:19.652Z UTC — correction: reconcile optimized path sums with prior source ledger

The 13:44 provisional ledger above used a fresh hand-count of the coordinator methods and did not carry forward the earlier full query-catalogue trace. It understated the prior action-path totals before the lease-only change. The earlier source trace at 13:36:29 recorded the complete pre-optimization sums, including the 1,000-row daily post-attempt read and the optional writing-example retry. The lease-only changes must be applied as exact deltas to those totals.

**Corrected prepared-action sums at source/test head `f63298859b5513cb782485aaa97356acdff614ee`:**
- Ordinary comment / notification reply: prior submission 2,021 reads / 5 writes becomes 21 reads / 5 writes after replacing both full state reads with one-read lease reads. Prior readback 1,019 reads / 43 writes becomes 19 reads / 43 writes after replacing its full state read with the lease-only read. Combined: **40 reads / 48 writes**, plus up to four reads for ambiguous start/receipt CAS verification.
- Original post: prior submission 2,019 reads / 5 writes becomes 1,019 reads / 5 writes because preflight is lease-only but the in-step full 1,000-row count refresh remains mandatory. Prior readback 1,019 reads / 50 writes becomes 19 reads / 50 writes because the matching workflow-carried state is merged with a one-read lease refresh. Combined: **1,038 reads / 55 writes**, plus up to four reads for ambiguous CAS verification.
- These action sums exclude the public-only lease acquire/complete cycle, activity-pool claim/poison, queue retrieval, status-report/finalization, thread/community path and external HTTP/AI allowance. The separate 4 reads / 2 writes per-slot lease cycle in the illustrative aggregate remains separate.

The conservative planning ceilings of 100 reads / 100 writes per supported comment/reply and 1,500 reads / 100 writes per post still exceed these corrected path sums. The illustrative 35,000-read / 15,000-write candidate envelope remains a planning hypothesis only; no activity pool has been allocated. The earlier 13:44 normal-path subtotals should not be used; this correction supersedes them.

**Safety:** no source code or production resource changed during this correction. PR remains draft and unmerged.


## 2026-12-31T13:49:04.350Z UTC — notification reply acknowledgement cost and safe deferral

Traced `runNotificationReplyAcknowledgementStep` separately from the public reply submission/readback path. The reply itself is already counted in the prepared comment/reply action envelope; acknowledgement is a later local D1 step and does not create another public write.

**Acknowledgement query ceiling:** `selectReplyAcknowledgementWorkUnit` reads up to 500 pending notification/job rows (catalogue bound 1,000 reads), then looks up public-action states in chunks of 90 job IDs. The public-action-state query is bounded at 360 reads per chunk; 500 candidate IDs require up to six chunks (2,160 reads). The selected exact reply is then rechecked by `acknowledgeReplyWorkUnit`: notification point read (1), job point read (1), one exact-ID public-action-state chunk (360), followed by the repository acknowledgement's notification read (1), job read (1), and acknowledgement CAS (1 read / 3 writes). This gives a conservative one-step ceiling of approximately **3,525 reads / 3 writes** if all 500 notifications are candidates. A single-candidate step is lower, but admission must not assume that.

**Safe stale-lane handling:** do not run the broad acknowledgement selector while the account-wide snapshot is stale. A successfully submitted notification reply has its exact completed job and saved public outcome; `pendingNotificationsNeedingRecovery` only returns unlinked jobs or held/deferred retryable jobs, not completed jobs. Therefore deferring acknowledgement does not redraft or resubmit that completed reply. The next fresh-snapshot heartbeat can run the normal acknowledgement step, which still requires the exact green-Verified rendered evidence before marking the notification acknowledged. If the stale-only lane cannot preserve the completed job/outcome, it must not send the reply.

**Cost-ledger correction:** the current prepared ordinary-comment/notification-reply public action remains 40 reads / 48 writes (plus up to four ambiguous-CAS verification reads) after lease-only optimisation. The optional broad acknowledgement step is not included; it is intentionally deferred and separately bounded. The planning ceiling of 100 reads / 100 writes therefore applies only to the prepared action submission/readback path, not the later notification acknowledgement step.

**Decision:** no acknowledgement selector or notification cursor work is included in the stale-gap public-action lane. Keep it pending until a fresh snapshot. This avoids adding an unbounded/broad queue scan to the stale lane and does not compromise no-resend safety for a completed reply.


## 2026-12-31T13:50:28.186Z UTC — stale-gap funding remains non-guaranteed against account-wide external usage

Re-read the original D1 cost-contract and Workflow action-envelope evidence before deciding whether the illustrative 35,000-read / 15,000-write activity reserve can be allocated. The fresh provider snapshot is account-wide and includes usage from other databases, but Cloudflare publishes no maximum Insights reporting delay or completeness watermark. The existing 25% provider reserve remains protected; it is not available to cover an activity pool.

An internal D1 governor reservation only prevents Rusty's own code from borrowing that allowance. It cannot physically reserve Cloudflare quota against another database consuming rows after the last fresh snapshot. A stale-gap pool funded from a fresh snapshot therefore protects the known Rusty workload but cannot guarantee that unseen account-wide usage will not consume the same provider headroom before the next snapshot. Historical maxima and a 2× gap estimate are useful diagnostics, not a mathematical upper bound.

**Decision:** Do not allocate the illustrative activity pool yet. The exact-action D1 cost reductions are useful, but the provider-side account-wide gap remains unbounded. Keep external/other-DB usage nonzero unless the snapshot proves otherwise; preserve the 25% reserve; never use stale or estimated snapshots to top up a pool. A stale status-only Workflow remains the safe behaviour when no fresh provider snapshot is available. This is a release gate, not a reason to change the model, budget or Cron.

The notification acknowledgement step is separately bounded at up to 3,525 D1 reads / 3 writes and remains deferred during stale snapshots; completed reply jobs are not returned to the draft/reply selector. Thread participation remains excluded from the split prepared-action lane.

No source or production resource changed in this decision record. PR #1675 remains open/draft and unmerged.


## 2026-12-31T13:52:29.570Z UTC — existing Durable Object namespace is not attached to live Worker

Read-only Cloudflare account inspection found an existing SQLite Durable Object namespace named `rustybollocks-moltbook-agent_RustyCoordination`, class `RustyCoordination`, attached to script `rustybollocks-moltbook-agent`. That script's live settings are tagged `retired-not-live` and explicitly identify it as a retired diagnostic/candidate Worker with public actions disabled.

The actual production Worker script `rusty-moltbook-live` was inspected read-only. Its current binding list contains AI, D1, the Moltbook identity/settings, secrets, and the research Workflow binding; it contains **no Durable Object binding**. The existing retired namespace therefore cannot be assumed to coordinate production Rusty, and must not be repurposed or written to as part of this investigation.

A Durable Object-backed exact-action manifest/claim could be evaluated as a future design only after reviewing the class implementation, its storage schema, Cloudflare Free request/storage limits, and a complete release plan. Introducing a new binding/class would require a separately tested code change and deployment; none was made here.

No Durable Object instance was queried or modified. No Worker binding, version, deployment, D1/KV data, Cron schedule, secret, public action or production resource was changed.


## 2026-12-31T13:52:55.228Z UTC — Durable Object Free-plan allowance checked

Cloudflare's current Durable Objects pricing documentation was checked before considering any Durable Object-backed activity manifest. SQLite-backed Durable Objects are available on Workers Free, but have their own account-level daily storage ceilings: **5 million rows read/day and 100,000 rows written/day**, with 5 GB total stored data. Exceeding a Free limit can cause further operations to fail; if the account exceeds its daily SQLite row-read or row-write limit, SQLite Durable Objects cannot start until the 00:00 UTC reset. These are additional failure conditions, not a guaranteed escape from stale account-wide D1 admission.

The existing namespace is SQLite-backed, but belongs to the retired `rustybollocks-moltbook-agent` script and is not bound to production `rusty-moltbook-live`. A new DO-backed manifest would therefore need an explicit, reviewed class/binding design and its own daily allowance accounting, plus tests for object-start failure, duplicate delivery, ambiguous writes and claim poisoning. It must not be treated as a free, unlimited or already-live resource.

Reference checked: Cloudflare Durable Objects Pricing, https://developers.cloudflare.com/durable-objects/platform/pricing/ (Workers Free SQLite limits and failure behaviour). No Durable Object instance was queried or modified; no production resource changed.


## 2026-12-31T13:54:34.353Z UTC — corrected prepared-action cost trace and stale-gap lane constraints

**Exact-head validation:** PR #1675 head `f6c7d40773bfc209689a46e9ccf6ebab098f3d4a` passed all four checks: source CI `52974628428`, fast PR feedback `52974628335`, offline CPU profile `52974628336`, and first-pass writing regression `52974628344`. All were successful on this exact head. Candidate-only evidence; no live production proof.

**Correction to the earlier read estimate:** The prior 2,021-read submission / 1,017-read readback figures are not the right baseline for the latest source path. The coordinator now uses the one-row `getHeartbeatLeaseState` read for both submission lease checks and for readback when the matching heartbeat state is carried forward. It does not run the 1,000-row submitted-post-attempt count query for ordinary comments/replies in that case. Public-outcome history is stored inside the exact outcome runtime record; `recordPublicOutcome` reads that record by key and does not call the separate 1,001-row intent-history scan. The 1,000-row post-attempt query is still required once for original-post submission. If matching heartbeat state is absent, readback can fall back to full state; a stale-gap lane must carry the exact state or budget that fallback. The 2,000-row pending-usage-by-job fallback must not be used: ordinary/notification comments require the exact reservation ID from the prepared marker.

**Generic prepared actions:** `heartbeat-pending-public-action-submissions-read` is bounded at 8,000 reads and returns prepared, started and receipt-saved public-action markers with their job/intent/outcome context. Its current validated result limit is 50; a complete 50-comment/reply plus five-post queue would need a safe limit of 55 (the SQL candidate window and 8,000-read bound remain unchanged). The normal `runPublicActionSubmissionStep` is not suitable to call from a stale-only Workflow: it invokes the normal heartbeat runner and general job selection. A separate narrow step is required to consume exact prepared markers only, without discovery, research, fresh AI drafting or generic due-job scans.

**Thread participation is a separate, more expensive branch:** The community executor can need the shared comment/reply budget snapshot (6,000 reads), community shared-usage aggregate (4,000 reads), and community reservation insert (5,000 reads / 4 writes), in addition to action/job reads and settlement. The existing broad due-job selectors are bounded at 30,006 reads and must not be used by a stale-only lane. Thread participation needs a dedicated bounded selector (target ceiling 5,001 reads) or must remain excluded from stale-gap execution. Reusing an existing pending community reservation is GET/readback-only; it must never be mistaken for permission to submit a second comment.

**Notification replies:** The public reply uses its own submission/readback path; after a verified result, notification acknowledgement should use the exact notification ID and reply-job ID. Do not run the broad pending-notification scans (500/1,000-row windows) from the stale-only lane. The acknowledgement write is bounded separately and must remain part of the per-action envelope.

**External and AI constraints:** The platform readback clients use direct Moltbook API/HTML fetches; they do not consume Firecrawl credits. The stale-only lane must not invoke Gemma or any other Workers AI call, including challenge solving. It may use only a fully prepared saved intent; if challenge evidence is missing or a new challenge would require AI, quarantine/hold rather than solve or replay it. Preserve the existing four-request immediate authoritative-readback reserve before any POST, plus the existing public-action request lane; no research/optional capacity may be borrowed. A POST with uncertain readback remains quarantined and is never resent.

**Sizing candidates only — no pool approved:**
- Ordinary comment, notification reply and post: 12,000 reads / 200 writes per prepared action is a conservative candidate envelope covering the 8,000-read pending-submission selection plus the narrow action path, lease/marker transitions and pool claim/poison margin. A post still uses its one 1,000-row daily attempt-count read.
- Thread participation: 25,000 reads / 300 writes per action is a candidate only if the dedicated 5,001-read thread selector is implemented and the shared/community budget and reservation queries above are the only budget checks used. Do not use the 30,006-read general due-job scan.
- The maximum reserve depends on the number and type of eligible prepared actions. If all 50 comments were thread actions and all five posts were generic actions, the conservative ceiling would be 1.31m reads / 16,000 writes, plus the separate status-report pool (1,200 reads / 528 writes). If all 55 were generic actions, it would be 660,000 reads / 11,000 writes, plus the report pool. This is 17.6–35% of the 3.75m read working ceiling and must be funded only from fresh provider-verified headroom, counted in governor pending totals, and never taken from the 25% provider reserve or finalization tail. Partial credits are acceptable only when each credit is funded at its full per-kind ceiling.

**Decision:** Do not implement or allocate the stale-gap activity pool yet. The remaining work is a strict query allowlist, direct prepared-action-only Workflow steps for generic and notification actions, a bounded thread selector/community path, exact notification acknowledgement, daily-cap/three-comments-per-heartbeat tests, and proof that the external readback budget remains intact. The report pool remains separate and cannot fund public actions. PR #1675 stays draft/open/unmerged; production remains unchanged.

**Production safety:** No production Worker/D1 write or migration, manual/synthetic heartbeat, Workflow dispatch, restart/pause, public Moltbook action, model change, Cron change, Firecrawl spend, paid service or budget increase was performed.


## 2026-12-31T13:55:23.244Z UTC — thread-participation D1 lower-bound trace

A separate source trace was made for `executeCommunityActionJob` on a new `thread-participation` job with its source timestamp already embedded, no existing community reservation key, no previous intent history, a successful community-reservation insert, and an authoritative visible readback. This is not the ordinary prepared-marker path.

The bounded query maxima on this path include:
- Shared comment/reply budget: 6,000-row combined shared/joined snapshot, 3,000-row parent budget snapshot, and 1,001-row daily usage-window validation = 10,001 reads.
- Community reservation: exact idempotency lookup, 51-row community reservation window, the community repository's separate 1,001-row daily usage-window validation, and the 5,000-read / 4-write reservation insert = 6,053 reads / 4 writes.
- Intent save for a new job: job, existing-intent and idempotency point reads; 1,001-row intent-history scan; insert and post-insert confirmation read = 1,006 reads / 11 writes when there is no previous intent history. If previous attempts exist, the history loop may add up to 1,000 outcome point reads; such jobs should not enter the fresh-action queue.
- Three durable job transitions: 3 reads / 33 writes. Outcome persistence: 4 reads / 11 writes. Community settlement: 2 reads / 3 writes. Up to three optional research-record saves (conversation, creative-use and author-following evidence): 3 reads / 21 writes.

This gives a partial source-derived success-path sum of **17,072 reads / 83 writes** before any optional source-candidate lookup, activity-pool claim, lease/report/finalization, request-budget accounting, or job-adapter overhead. If the reservation insert returns no row and no idempotent winner exists, the documented diagnostic fallback can add up to 4,056 reads (1 exact-key reread + 55-row community snapshot + 4,000-row shared-usage aggregate) and must not authorise a POST. Prior-intent history can add up to 1,000 further outcome reads. These failure branches are no-POST/hold paths, not permission to retry.

**Impact on the planning envelope:** the illustrative 35,000-read / 15,000-write activity reserve does not cover the full 50-comment allowance if thread participation is included as a supported stale-gap action. Even one successful thread-participation path consumes a material part of that read envelope; a reservation fallback or previous-intent history can exceed it. The 100-read / 100-write comment planning ceiling applies only to the supported ordinary-comment/notification-reply prepared-marker path, not thread participation.

**Decision:** do not route thread participation through the stale-gap lane under the current 35,000 / 15,000 hypothesis. Either build and test a separate thread/community pool with its own explicit daily cap and worst-case reservation, or keep thread participation fresh-snapshot-only and state clearly that the stale lane covers only ordinary comments/replies and posts. The overall 50-comment daily cap must still be shared across all paths; no path may bypass its authoritative ledger. This is a lower-bound trace, not a complete tested envelope or pool allocation.


## 2026-12-31T14:03:44.872Z UTC — include the preflight ceiling in the protected status allowance

A final cost check found that `D1_DAILY_GOVERNOR_LIMITS.preflightRowsReadReserve` is 200 reads and `preflightRowsWrittenReserve` is 12 writes per natural slot. `validatePreflightD1Reservation` requires these amounts inside a full heartbeat reservation, but a stale-snapshot slot performs this preflight before the held/status-only Workflow and has no full heartbeat reservation. The existing status pool (25 reads / 11 writes per slot) covered claim, report upsert and poison only; it did not reserve the separate preflight ceiling. This was a conservative-accounting gap.

**Correction planned in this candidate:** reserve the preflight ceiling and report path together: 225 reads / 23 writes per slot, across 48 natural slots = **10,800 reads / 1,104 writes per UTC day**. Keep the report-operation meter itself at 25 reads / 11 writes and the preflight meter at 200 / 12; the larger pool total is their combined allowance, not permission for either meter to spend the other's budget. The full pool is funded only from a fresh provider-verified snapshot, counted in governor pending totals, and remains unavailable to research or public actions.

This is still within the 75% working ceiling and does not use the 25% provider reserve or finalization tail. It is deliberately conservative: the preflight may use less than its ceiling, but the pool must not assume that. No production resource or configuration changed.


## 2026-12-31T14:12:49.894Z UTC — account D1 inventory, exact billing usage and prepared-action reserve design

**Account inventory (read-only):** 10 D1 databases are present. D1 Insights `List D1 Databases by Usage` returned only `rusty-balls-v1-live` over 2026-12-24 00:00Z through 2026-12-31 14:00Z; the other nine databases had no usage returned in that window. This includes the separate Barry Onions databases, which were not queried or changed. This supports Neill's clarification that Rusty is the only active workload using the free D1 allowance in the observed period; it does not guarantee that no other database can be used in future.

**Exact daily account usage (database-usage endpoint, the same usage data used for D1 billing):**
- 2026-12-24: 2,981,447 rows read / 17,365 written.
- 2026-12-25: 3,290,115 / 20,617.
- 2026-12-26: 5,085,773 / 20,407 — above the 5,000,000 provider read allowance.
- 2026-12-27: 4,229,048 / 16,354 — above the 3,750,000 working ceiling.
- 2026-12-28: 1,558,023 / 16,842.
- 2026-12-29: 6,389,923 / 1,917 — above the provider read allowance.
- 2026-12-30: 3,752,184 / 24,183 — slightly above the working read ceiling.
- 2026-12-31 00:00–14:00Z: 511,270 / 16,170 (partial day).

These are exact database-usage totals, not query samples. They show that the historic read spikes came from the live Rusty database itself. The governor must therefore fund any stale-gap reserve only from a fresh provider-verified snapshot, preserve the 25% provider reserve, and decline the pool on high-usage days. The current partial-day usage is low, but it is not a promise about the rest of the day.

**Top-query caveat:** Cloudflare documents the Top D1 Queries endpoint as sampled/estimated per-statement data; its query-level `rows_read` can differ from the exact database-usage total. The 2026-12-29 stale `action_owners` query sample (~12,018,040 rows across 32 executions) is a diagnostic signal only, not a billable total. The exact 2026-12-29 database total remains 6,389,923 reads. The candidate has replaced the old broad stale-owner query with an indexed/materialized, limited query and a 30,000-row read bound; no production replay or synthetic heartbeat was used to verify it.

**Prepared-action D1 cost after lease-only optimisation:** ordinary comment/notification-reply submit+readback is traced at 40 reads / 48 writes, plus up to four reads for ambiguous-CAS verification. Original-post submit+readback is traced at 1,038 reads / 55 writes, plus up to four ambiguous-CAS reads; the post path still performs its authoritative daily post-count refresh. These are source-derived path totals, not a full stale-gap pool price.

**Proposed stale-gap route (not implemented):** store only exact already-prepared action IDs and their job/intent/submission/reservation references in the existing D1 daily-governor JSON state. The natural preflight already reads that state, so this avoids the 8,000-row pending-submission scan and 30,000-row stale-owner scan. Registration, claim, removal and post-slot claim must be idempotent CAS operations, with ambiguous writes quarantined. The stale lane may submit/read back only already-prepared ordinary comments/replies and posts; no discovery, Gemma, notification acknowledgement, thread-participation scan, or broad recovery scan. It must use the existing heartbeat lease and retain the no-resend rule. A conservative 6,000-read / 100-write per prepared action (55 credits = 330,000 / 5,500) is a sizing proposal, not yet an implemented or approved pool; manifest/lease overhead must be included or separately reserved before approval. The five-post cap must remain backed by an atomic daily slot claim plus the existing authoritative count refresh.

**External request constraint:** the current immediate authoritative-readback lane is seven requests, while each fresh comment requires four and a post paired with a comment consumes the remaining three. To reach 50 comments over 48 natural slots, two extra comments must be scheduled on Profile A slots and borrow one otherwise-optional Profile A research request each; Profile B's protected discovery allowance must never be borrowed. Five posts can pair with one comment on five other Profile A slots. This borrowing mechanism is only a design proposal; no lane limit has been changed.

**Protected report allowance correction:** the report pool now reserves the full preflight ceiling (200 reads / 12 writes) plus the report claim/upsert/poison path (25 / 11) per slot: 225 reads / 23 writes × 48 = **10,800 reads / 1,104 writes per day**. The report-operation meter remains 25 / 11 and the preflight meter remains 200 / 12; the combined total is reserved in the governor. This change is in the candidate and its fast feedback, CPU profile and writing regression have passed; full source CI must pass on the final exact head.

No production deployment, D1 write, migration, Worker restart, manual heartbeat, public Moltbook action or Barry Onions change occurred during this investigation.
