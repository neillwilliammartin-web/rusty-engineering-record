# D1 workflow action-cost envelopes and full-reservation admission

**Recorded:** 2026-12-31T10:25:04Z UTC  
**Combined candidate:** `feat/d1-query-cost-observability-20261231` / PR #1675  
**Base release commit:** `0321f9409484816a26a87e89d6c9eb95ece80007`  
**Production:** unchanged. No Worker deployment, D1/KV write, migration, Workflow dispatch, manual/synthetic heartbeat or public Moltbook action.

## Cost evidence rules

The current exact D1 catalogue contains 128 fixed query IDs plus 12 generated reservation-insert variants (140 entries). Each query reserves its reviewed worst-case rows read and written before provider prepare. Provider metadata is checked after execution; missing metadata or a bound violation fails closed. Write bounds include index and trigger work.

Historical account-level readings calibrate the unobserved account-wide tail and reveal regressions. They are not per-action prices. The retired broad stale-owner query's sampled estimate of 12,018,040 rows across 32 executions is not the provider billing total and is not a current per-action cost. The retired Wrangler observation document is a retired configuration record, not a valid source of current per-action readings.

## Historical readings retained

- 2026-12-29 account-level D1 Insights: 6,389,923 rows read / 1,917 written for the day.
- Four consecutive 30-minute windows: 1,549,324; 1,610,648; 1,527,643; and 1,523,572 reads, associated with the retired broad recovery query.
- After the query/index correction on 2026-12-30: 43,319 reads in 00:45–01:00 and 51,347 in 01:15–01:20; 18,676 writes through 19:51.
- The 23:38:44 account snapshot was 3,652,747 reads / 21,437 writes. Its conservative x2 reporting tail added 616,164 reads / 942 writes, projecting 4,268,911 / 22,379. The read estimate exceeded the 3.75m working ceiling, so D1 work remained held.
- No reliable retired-version per-action billing series was found. Do not fabricate one or replace source-derived query bounds with historical averages.

## Source-derived action-path envelopes

### Startup / post-slot reconciliation

- Recoverable held jobs 8,000 reads; post-slot windows 2,000 reads each; jobs-by-IDs 90 reads; up to 50 point intent reads.
- Conservative total 12,140 reads and 176 writes (16 worst-case runtime-record inserts across the five slot/job reconciliations plus one recovered held post).
- Startup budget: 25,000 reads / 400 writes.

### Public-action preparation — due selection

The regression test deliberately sums a broad set of potentially relevant query maxima: candidate-window guard 5,001; fresh due jobs 30,006; recovery due jobs 30,006; pending submissions 8,000; submitted-post count 1,000; shared comment budget 6,000; community reservation insert 5,000; community reservation window 51; daily usage window 1,001; public-action state lookup 360; jobs by IDs 90; public-action history 4,000; recent public comments 4,000; open jobs 30,006; budget snapshots 4,000; AI usage report 4,000; community shared-usage aggregate 4,000.

**Combined deliberately conservative sum: 136,521 reads.** Public-action preparation receives a 150,000-read ceiling, leaving 13,479 rows of headroom.

### Public-action preparation — stale recovery

- Stale running jobs 2,001; usage reservations 4,002; community reservations 4,002; stale action-intent owners 30,000; jobs by IDs 90; community reconciliation readback 2,000.
- Combined 42,099 reads, including the two bounded intent/outcome lookup pairs for the two actions recovered per pass.
- Stale recovery is capped at two action recoveries, two pre-publication posts and 100 usage-reservation settlements per pass. Its write envelope is 6,000 community reconciliation + two actions at (4 runtime-record replacements × 11 + event 6 + research record 7 + community settle 3) + two pre-publication job updates × 11 + 100 usage settlements × 4 = **6,542 writes**.
- Public-action preparation write ceiling: 7,400, leaving 858 rows of headroom for stale recovery.

Stale recovery returns before ordinary due-job selection; these are separate alternative paths, each covered by the phase ceiling.

**Write-envelope cross-check:** all 128 fixed query bounds excluding the two path-isolated bulk operations (community reconciliation and finalization cleanup) sum to 788 writes. The 12 generated reservation variants add at most 60, for a deliberately broad 848-row ordinary-write envelope. The 7,400-write public-action ceiling therefore covers both the 6,542-row bounded stale-recovery path (858 rows of headroom) and the 848-row broad ordinary-write bound (6,552 rows of headroom). This does not lower any per-query bound.

### Finalization and ordinary work

- Research source cleanup: 2,000 reads / 10,000 writes, inside finalization's 9,900-read / 10,623-write envelope.
- Ordinary research/notification work remains at 15,000 reads / 800 writes. It is not silently enlarged by the public-action allowance.
- Settlement remains 100 reads / 5 writes.

## Revised phase budgets

| Phase | Reads | Writes |
|---|---:|---:|
| Preflight | 200 | 12 |
| Initialization | 25,000 | 400 |
| Ordinary research / notification work | 15,000 | 800 |
| Public-action preparation | 150,000 | 7,400 |
| Finalization | 9,900 | 10,623 |
| Settlement | 100 | 5 |
| **Maximum documented sequence** | **185,200** | **18,440** |

The 185,200 figure is the protected envelope for preflight + startup + one maximum public-action-preparation step + finalization + settlement. It is **not** a promise that every ordinary research/notification work unit can also run at its own maximum in the same heartbeat. Ordinary work units are admitted one at a time against the actual cumulative rows already used, their own 15,000/800 bound, and the remaining finalization/settlement reserve. If the next complete unit does not fit, it is deferred before execution and its durable cursor remains available for a later natural heartbeat; it is not started with an under-sized reservation. Initialization reserves the largest possible next work phase plus finalization/settlement. The 200,000-read / 18,440-write heartbeat cap remains the hard upper bound.


## Multi-step completion guarantee — 2026-12-31T10:26:47Z

The workflow may contain multiple research, notification and public-action units. Their per-unit ceilings are not all added together as if every unit must run at its maximum in one heartbeat: the number of units is controlled by the durable step ceiling, and actual D1 usage is accumulated after each step. Before each next step, the governor checks the newest valid account-wide snapshot, actual rows already used in this heartbeat, the next step's complete class-specific worst-case bound, and the protected finalization/settlement tail. If any part does not fit, that next step is held before its callback; already checkpointed work remains resumable on a later natural heartbeat. This is a safe deferral, not a claim that all queued jobs finish in one heartbeat.

A single heartbeat cannot guarantee an unlimited number of maximum-cost work units under a fixed 200,000-row cap. The guarantee is instead: **no D1-dependent unit starts unless its own reviewed worst-case bound and the required completion tail fit inside the remaining reservation.** Per-query actuals help identify overly broad bounds for future reviewed changes, but they never lower those bounds automatically.

## Full reservation

The governor no longer starts a heartbeat with a partial reservation above a small minimum. It requires the full 200,000-read / 18,440-write heartbeat burst before D1-dependent Workflow work begins. If either dimension cannot be reserved, preflight denies D1 work; the current status-only path logs and returns a structured status without launching a Workflow, D1-dependent work or a public action. It does not persist a durable heartbeat report. It never claims unfinished research/public activity succeeded.

Unused reservation is released at normal settlement. The 75% working ceilings, 25% Free reserve, daily caps, per-query bounds and account-wide database accounting are unchanged.

## Separate resources

This change is about D1 rows read/written. Workers AI reservations and protected external-subrequest lanes remain separate hard limits. D1 headroom does not create AI or HTTP capacity. Per-query instrumentation in PR #1675 will provide measured actual query costs as evidence, but those actuals will not automatically lower static worst-case reservations.

## Validation / release

Tests cover startup and public-action path sums, phase classification, full-reservation refusal, and finalization/settlement arithmetic. Final code/test head `3a4bbcc6b616da9a6f9e9b4bbb2c2a1df24756d0` passed Source CI run `52949597912` (2,865/2,865 full offline tests, 199/199 targeted regressions, 11/11 release fixtures, reproducible build and isolated runtime checks), offline CPU profile `52949597894`, first-pass writing `52949597844`, and fast PR feedback `52949597799`. PR #1675 remains draft and no production deployment occurred. No production operation or deployment occurred. £0 / Cloudflare Free / Gemma 4 26B / Cron / public caps / 25% reserve remain unchanged; Barry Onions untouched.


## 2026-12-31T10:40:40Z UTC — final bounded stale-recovery cost envelope

The initial path sums are tightened to match the final recovery implementation:

- Startup: 12,140 reads / 176 writes. The write upper bound allows up to three runtime-record writes per each of five daily slots plus one held-post recovery job update (16 × 11 rows written).
- Stale recovery: 42,099 reads / 6,542 writes. The read sum includes up to two pre-publication post intent/outcome lookup pairs. The write sum includes 6,000 community reconciliation writes, two action-reconciliation envelopes (four runtime-record replacements, one event insert, one research-record save and one community settlement per action), two pre-publication job updates, and at most 100 usage settlements × 4 writes.
- Recovery limits: max 2 public action readbacks, max 2 pre-publication post cleanups, and max 100 total usage settlements per pass. If more work remains, it stays pending and the stale lease remains held; the next natural heartbeat resumes the next batch. No competing heartbeat or public write is started.

The 150,000-read / 7,400-write public-action preparation ceiling still covers the conservative path sums (13,479 read rows and 858 write rows of headroom). Startup remains 25,000 / 400. Ordinary research/notification remains 15,000 / 800. Finalization and settlement remain 9,900 / 10,623 and 100 / 5. The maximum documented sequence remains 185,200 reads / 18,440 writes, within the 200,000 / 18,440 heartbeat cap.

## Final exact-head validation — 2026-12-31T10:40:40Z

Candidate code/test head `3a4bbcc6b616da9a6f9e9b4bbb2c2a1df24756d0` passed:
- Source CI `52949597912`: 2,865/2,865 offline tests, exact-SHA proof, reproducible production build/archive, dry-run artifact upload and isolated build/runtime checks.
- Fast feedback `52949597799`: 2,721/2,721 selected tests across 142 files and actionlint.
- Offline CPU profile `52949597894`.
- First-pass writing regression `52949597844`.

PR #1675 remains draft and unmerged. No production deployment or runtime operation occurred.


## Release-blocking review — 2026-12-31T11:04:51Z

The 90-minute stale-snapshot fallback currently extends the reporting tail using an empirical 2× rate estimate. This is deliberately conservative against the selected recent baseline, but it is not a mathematical upper bound for unknown account-wide D1 activity during the gap. The maximum snapshot age is not a maximum possible usage rate. All measured other-database usage remains included; it must never be assumed zero. Do not release the fallback as a guarantee against underestimation until a defensible account-wide gap bound is established.

The preflight `statusOnly` result is returned and logged without starting a Workflow; it is not a durable heartbeat report. Separately, a next-step D1 budget denial still enters the generic Workflow failure path rather than a completed-with-holds path. These are release blockers, not passing behaviours.

The source-derived per-query and phase envelopes remain candidate-only and passed exact-head offline CI. PR #1675 remains draft and unmerged. No production deployment or runtime operation occurred.


## 2026-12-31T12:16:00Z UTC — stale-snapshot admission decision and resumable-hold investigation

Re-opened the current PR #1675 source, cost contract, action-envelope evidence, and related tests before further changes.

### Evidence-based decision

The 90-minute stale fallback extends the unobserved account-wide reporting gap using the larger of a historical baseline and the current-day average, multiplied by two. That is a useful diagnostic estimate, but it is not a hard upper bound: Cloudflare publishes no maximum Insights reporting delay or maximum short-window D1 usage rate. The fallback age limit bounds elapsed time, not how many rows may have been consumed during that time.

The 140-entry query catalogue and source-derived action envelopes do provide reviewed worst-case costs for Rusty's own known query paths. They do not bound D1 activity in every other database in the Cloudflare account during an unobserved interval. The account-wide `otherDbRowsRead` and `otherDbRowsWritten` values remain mandatory inputs; they are never assumed to be zero. Historical and retired query samples must not be treated as a complete per-action billing ledger.

**Decision:** a stale snapshot must not authorize a new D1 reservation or a new D1-dependent Workflow step. Keep the extended estimate available for diagnostics and comparison only. When the snapshot is stale, reject D1 admission and use the existing truthful status-only path. This is deliberately stricter than the 2× heuristic and avoids presenting an estimate as a guarantee. A later natural heartbeat can resume when a fresh account-wide snapshot is available. No D1 work, public action or unreserved report write is permitted during the stale hold.

### Resumable budget-hold path

The existing report-status logic already recognises `completed-with-holds`, and the Workflow has explicit finalization and settlement reserves. However, a D1 step-budget denial currently escapes the business coordinator, enters the generic failure-report route, then rethrows. The next implementation must catch only the four explicit next-step budget-exhaustion codes, and only when the denial happened before the guarded step callback began. It must preserve the latest completed durable envelope and public-write evidence, report pending/uncertain public actions without claiming zero writes, use only the already-reserved finalization/settlement allowance, and leave any unverified public action held for ordinary recovery. Unknown-usage, malformed-snapshot, reservation, metadata and settlement errors remain fail-closed errors, not resumable budget holds.

The report and settlement operations must themselves be proven to fit the protected tails. If the fresh account-wide check or usage metadata prevents that proof, do not force a report or release the reservation; retain the existing fail-closed recovery behaviour.

### Status-only reporting

The current preflight status-only path does not start a Workflow and does not persist a D1 heartbeat report. Do not add an unreserved D1 write to make it look durable. Any future durable status report must have its own explicit, pre-reserved cost within the existing working ceiling; otherwise the truthful result is a structured Worker Observability event and no D1 work.

No source code was changed by this decision record. PR #1675 remains draft. Production Worker, D1 data, KV, migrations, schedules, public activity and secrets remain untouched.


## Implementation checkpoint — 2026-12-31T12:38:31Z UTC

### Stale snapshot admission

Implemented:
- `calculateD1DailyReservation` no longer accepts a stale-fallback override.
- `reserveHeartbeat` validates the newest snapshot as fresh before writing a reservation.
- `readLatestSnapshot` rejects stale snapshots before another D1-dependent Workflow step.
- Finalization and settlement skip a later Insights refresh and consume only the separately reserved finalization/settlement tail. They do not start new business work.
- The 90-minute historical-rate projection remains available only through the explicit diagnostic validator option; no production admission call site enables it.
- Tests prove a stale snapshot creates no pending reservation and cannot authorize a subsequent metered Workflow step.

### Resumable D1 holds

Implemented:
- The metered Workflow wrapper can observe the result of completed durable steps, including replayed results, without rerunning the callback.
- Only the four explicit next-step read/write budget exhaustion codes, plus a stale snapshot detected before a business step, are marked as pre-execution holds.
- The hold route uses a distinct durable finalization step name and the protected finalization/settlement reserves.
- A held result is reported as `completed-with-holds`, retains the last completed envelope and pending work, and records the exact budget reason.
- Public-write counts are preserved from the durable envelope. Unknown counts remain null rather than being silently converted to zero.
- If no public write has occurred and no public completion is pending, the heartbeat is safely completed as partial and its lease is released so the next natural slot can resume.
- If any public write or completion/readback remains uncertain, the lease is preserved and no completion is claimed. Existing public-action recovery remains responsible for reconciliation.

### Exact-head validation

At candidate head `6e5a381a050660c015b2b6cf723f57b93bce3048`:
- Full offline source suite: 2,868 passed, 0 failed.
- Targeted research/editorial regressions: 199 passed, 0 failed.
- Offline CPU profile: passed.
- Fast PR feedback: passed.
- First-pass writing regression: passed.

These are offline repository checks. They do not prove Cloudflare Insights reporting completeness or live production behaviour.

### Remaining release gate

The preflight stale-snapshot path still intentionally returns a structured status-only result through Worker Observability; it does not persist a D1 heartbeat report because there is no safe D1 reservation. Do not add an unreserved D1 write. A durable status-only record would require a separately accounted and pre-reserved budget within the existing 75% working ceiling.

PR #1675 remains draft. No production deployment, live heartbeat, manual Workflow dispatch, D1/KV write, migration, public Moltbook action, secret change, model switch, budget change, or Cron change occurred.


## Status-only Observability record — 2026-12-31T12:41:28Z UTC

The preflight status-only path now explicitly identifies its record as `cloudflare-worker-observability`. For a stale account-wide snapshot it also records `resumeCondition=fresh-account-wide-d1-snapshot`, `workflowD1WorkStarted=false`, `publicActionsStarted=false`, and `publicWrites=0` in the returned result and the existing structured Worker log event. The normal content-free PostHog reporting hook remains the only additional reporting request; no retry or D1 write is added.

This is intentionally an Observability-only status record, not a D1 heartbeat report. A D1 report without a confirmed reservation would violate the admission contract. The natural schedule remains unchanged; a later natural slot can resume when a fresh account-wide snapshot is available.

### Latest exact-head validation

Candidate code/test head `537a5d61bcb48fe6ff4874f55d5216a01fdbbd03` passed all four required PR checks:
- Source CI `52966211605`: 2,869/2,869 full offline tests; 199/199 targeted research/editorial regressions; production build reproducibility, release fixtures and isolated build/runtime checks passed.
- Offline CPU profile `52966211661`: passed.
- Fast PR feedback `52966211543`: passed.
- First-pass writing regression `52966211554`: passed.

No production operation or deployment occurred. PR #1675 remains draft pending the documentation checkpoint and controlled-release review.


## 2026-12-31T13:46:53.022Z UTC — exact stale-gap discovery and thread reservation costs

Re-read the current candidate source and query-cost catalogue before recording this addition. No source code or production resource changed.

### Pending-action discovery and exact identity

- The existing `listPendingPublicActionSubmissions(50)` uses `heartbeat-pending-public-action-submissions-read`, capped at **8,000 D1 reads**. Its SQL materialises up to 2,000 pending submission records and joins each to intent, job and outcome records.
- The status-only Workflow has no durable exact-action manifest from a previous heartbeat. If the stale-gap lane reuses this broad selector, it must reserve the full 8,000-read ceiling for each invocation. That cost is not in the provisional 35,000 / 15,000 activity envelope.
- The current submission step also re-reads the exact job and intent and verifies the exact submission marker and reservation. A replacement lane must retain those identity checks, use a bounded exact-ID lookup, and claim a single prepared action atomically. A broad selector or an in-memory list is not an acceptable substitute.

### Original post cap

- The current post submission path refreshes the authoritative submitted-attempt count using `heartbeat-submitted-post-attempt-count-read` (up to **1,000 reads**). The exact corrected normal prepared-action path is **1,038 reads / 55 writes**, plus up to four reads for ambiguous CAS verification.
- A prepared marker does not itself reserve one of the five daily post attempts. The stale-gap path must either carry a separately confirmed atomic post-slot reservation created while the snapshot is fresh, or leave posts held. It must not skip the daily count check.

### Thread-participation community reservation

For the `ordinary_comment` community bucket, source-derived reservation admission costs are:
- First idempotency lookup: 1 read.
- Daily community reservation window: 51 reads.
- Shared daily usage-reservation history window: 1,001 reads.
- Reservation insert: 5,000 reads / 4 writes.

Normal reservation success therefore costs **6,053 reads / 4 writes**.

If the insert returns no row and the follow-up idempotency lookup finds no winner, the refusal path can additionally spend:
- Second idempotency lookup: 1 read.
- Community budget snapshot: 55 reads.
- Shared comment/reply usage aggregate: 4,000 reads.

The conservative refusal-path subtotal is therefore **10,109 reads / 4 writes**. This is only the reservation-admission subpath; it excludes job/intent preparation, lease, action submission/outcome persistence, GET readback, finalization and external request allowance. A stale-gap thread action must consume a previously confirmed exact community reservation and still needs a full end-to-end cost bound. Do not substitute the ordinary comment/reply path estimate.

### Release decision

The provisional activity envelope remains unapproved and unfunded. The current implementation still lacks a durable exact-action manifest, a public-only lease, an atomic five-post reservation and a complete thread-participation/replay envelope. Keep stale-gap public actions disabled and retain status-only Workflow/Observability behaviour. No merge, deployment, production D1/KV operation, manual Workflow dispatch, synthetic heartbeat or public Moltbook action.


## 2026-12-31T13:52:49.466Z UTC — investigate a separate Free Durable Object control plane

This is a design investigation only. Read the live Worker settings, account Durable Object namespace list, account-wide Durable Object GraphQL metrics, and Cloudflare's current Free pricing and storage/retry documentation. No Cloudflare resource was created, changed, deleted or deployed.

### Current live architecture and existing namespaces

- The live `rusty-moltbook-live` Worker currently has D1, Workers AI and the Research Workflow binding, but **no Durable Object binding**.
- The account has nine existing SQLite-backed Durable Object namespaces. One older Rusty namespace, `RustyCoordination`, belongs to the separate `rustybollocks-moltbook-agent` script, not the current live Worker. Its stored data remains. Do not reuse, migrate, inspect through live object calls, or delete it as part of this candidate.
- The other existing namespaces include lab/test resources. They are not changed by this investigation.

### Free allowance and observed account usage

Cloudflare's current Workers Free limits for SQLite-backed Durable Objects are:
- 100,000 requests/day.
- 13,000 GB-seconds/day.
- 5,000,000 SQLite rows read/day.
- 100,000 SQLite rows written/day.
- 5 GB stored data total.

These are separate from D1 allowances, but they are still account-wide. Exceeding a Free limit can make further operations fail; exceeding the daily SQLite row limits can prevent SQLite-backed Durable Objects in the account from starting until the 00:00 UTC reset. Therefore a Durable Object is not an unlimited escape hatch.

Read-only account metrics for 1–31 December returned Durable Object activity only for 1–8 December. The observed account-wide daily peaks in that period were:
- 730,462 rows read.
- 33,834 rows written.
- 41,470 requests.
- 834.39 GB-seconds.

No invocation/periodic usage groups were returned for 9–31 December. These historical peaks are evidence of headroom, not a guaranteed upper bound for future activity by other namespaces.

As an illustrative ceiling only, a new Rusty lane limited to 50,000 rows read, 10,000 rows written, 1,000 requests and 100 GB-seconds/day would remain below 75% of each Free limit even if the historical peak for each dimension occurred on the same day. This leaves the requested 25% provider reserve and additional headroom. The ceiling must be validated against actual per-operation row counts and cannot be treated as permission to exceed account-wide limits.

### Why this could solve the D1 snapshot blocker

SQLite-backed Durable Objects provide strongly consistent, per-object storage and serialized coordination. A single object keyed to the Rusty agent identity (not a global object shared by unrelated agents) could coordinate both profiles' shared limits and store:
- exact prepared public actions and their immutable payloads;
- daily 50-comment/reply and five-post counters;
- the three-comment-per-heartbeat limit and global public-write spacing;
- one-shot action claims, lease ownership, receipts, readback and uncertain outcomes;
- a durable reconciliation queue for D1 when a fresh account-wide snapshot returns.

The Worker would claim and persist `started` in the object before sending a Moltbook POST. The POST and GET readback would remain in the Worker, outside the Durable Object. A lost/ambiguous claim response must be resolved by reading the same action ID; never POST on an ambiguous claim. Do not mark state-changing RPC methods `retryable()` unless they are proven idempotent. A started action is GET-only and is never resent.

### Important scope limitation

A prepared-action-only queue would be a partial fix: it can publish only work already staged before the D1 snapshot became stale. It cannot create new discussions, drafts, notification replies or original posts when that queue is empty.

To meet the actual requirement that stale D1 snapshots do not block public activity, all public-action paths must use the same Durable Object control plane for discovery limits, AI/resource reservations (if inference is allowed during stale periods), shared caps, claims, readback and outcomes. Alternatively, a prepared-action buffer must be proven large enough for the maximum intended stale period. D1 remains the research/reporting store and is reconciled only when its governor admits work. No D1 write is allowed from the stale path.

### Implementation gates

Before adding a class or binding:
1. Trace all public comment, notification-reply, thread-participation and original-post paths, including both profiles and every recovery/uncertainty branch.
2. Define whether the stale lane uses only pre-prepared actions or can perform discovery and Gemma 4 26B inference; if inference is allowed, move its AI budget reservation into the same durable control plane and preserve the model.
3. Seed the new control plane from authoritative current-day D1 counts while D1 is fresh; if the seed is missing, incomplete or ambiguous, fail closed.
4. Route normal and stale submissions through the same atomic claim, so they cannot race or double-publish.
5. Set strict local DO ceilings below the account-wide Free limits, instrument actual `rowsRead`/`rowsWritten` and requests, preserve at least 25% reserve, and make quota exhaustion return a held heartbeat rather than a failed heartbeat.
6. Add local SQLite Durable Object tests for persistence across restart, duplicate delivery, ambiguous RPC response, concurrent claims, day rollover, both profiles, the 50/5 caps, and GET-only recovery. Do not run synthetic production heartbeats or public tests.
7. Add only a new SQLite-backed class/binding to the current live Worker after the design and offline tests pass. This is a Durable Object class migration, **not a D1 migration**. Use the controlled release workflow; do not deploy directly.

### Decision

A separate Free Durable Object control plane is the leading alternative to an unbounded D1 stale-gap reserve, but it is **not yet implemented or approved for production**. The account-wide DO quota also needs a hard local ceiling and reserve; historical usage does not guarantee future availability. Keep PR #1675 open/draft and unmerged. Do not allocate the D1 activity pool, reuse the old Rusty namespace, create a new namespace, change bindings, or deploy until the full design and tests are proven.


## 2026-12-31T13:54:48.307Z UTC — source trace shows why a binding-only Durable Object change is insufficient

Re-read `src/worker/runtime-factory.js`, `src/persistence/d1-heartbeat-runtime.js`, `src/application/community-action-executor.js`, and `src/application/community-action-planner.js` at the current candidate head.

- `createRustyWorkerRuntime` rejects startup unless `env.DB.prepare` exists. It builds all the bounded Moltbook clients, public action clients, notification synchronizer and the research/runtime composition in one D1-backed factory.
- `createD1HeartbeatRuntime` constructs the D1 heartbeat repository, research repository and community-action budget repository. Public-action jobs, intents, outcomes, reservations, shared comment/reply counters, profile pacing and recovery all use that repository.
- The Workers AI writing service is created with `repository: runtime.repository`; AI usage reservation and settlement therefore also depend on D1.
- Notification reply discovery and drafting use the D1-backed runtime repository. Community thread selection and reservation use the D1 community budget repository.
- Public-action execution itself requires saved intent, job and outcome methods, community reservations, lease/profile state and readback recovery. Simply adding a Durable Object binding while leaving these paths on D1 would not make stale-snapshot public work independent.

### Required architecture correction

A real stale-D1 activity path needs a D1-independent activity runtime/control plane, not just a new binding or a prepared-action queue. The new Rusty SQLite Durable Object must become the shared source of truth for both profiles' public-action state and caps, exact-once claims/leases/receipts, community reservations, notification/action queues, and AI usage reservations. The Worker can still use the existing Moltbook clients and Gemma 4 26B, but its public-path runtime must not require `env.DB` or call the D1 repository when D1 admission is stale.

Normal and stale paths must converge on the same DO-backed claim and counters before any public POST, so concurrent heartbeats cannot double-publish. D1 should be a downstream reporting/research mirror when its snapshot is fresh; stale D1 must not block the independently funded public path. If the DO or its local Free allowance is unavailable, hold without sending.

This is a substantial source/runtime change. No code, class, binding, namespace, production resource or public action was changed by this source trace. PR #1675 remains draft and unmerged.


## Exact-head test-clock correction — 2027-01-01T00:07:00Z

The first exact-head Source CI and offline CPU-profile runs on `4723bfa7b585d3dd1d68e0bb61ac98f459bc4367` exposed the same failing status-report test. Its fixture was pinned to 2026-12-31 and its report-pool expiry to 2027-01-01T00:00:00Z, while the test executed after that UTC boundary. The production expiry guard correctly rejected the expired pool; the fixture incorrectly expected a report write.

Candidate-only correction: pass the existing Workflow `nowProvider` into the status-only report path and use it consistently for expiry validation and the report-pool claim timestamp. The regression fixture pins that clock to its scheduled 2026-12-31 slot. This makes the test deterministic without weakening expiry enforcement or changing production clock behaviour (the default remains `Date.now`). No D1 provider, Worker, Workflow, AI, Moltbook, namespace or production configuration was touched.

**Validation:** correction commits are `4c1d0a8ea11ab2fc922797b8bab8160bdae98017` (clock injection) and `33a164c2baf1f9073727b063d770d9d076c1d718` (fixture). Exact-head CI must pass on the resulting head before this is considered resolved.
