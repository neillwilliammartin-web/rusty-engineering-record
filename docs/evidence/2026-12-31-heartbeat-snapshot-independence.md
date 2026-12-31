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
