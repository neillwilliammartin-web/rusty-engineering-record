# Heartbeat and D1 snapshot independence

## 2026-12-31T12:44:37Z UTC — requirement clarified before implementation

**User requirement:** A scheduled heartbeat must never fail because an account-wide D1 usage snapshot is stale, missing, delayed or newly refreshed. A snapshot must never trigger or schedule a heartbeat. Only the approved natural Cron schedule starts a heartbeat.

**Current implementation evidence:** At PR #1675 head `088cabbf1834f631c2f0c19d9f9909d46ba81948`, `readOperationModePreflight` returns `skip: true` with `heartbeatStatus: d1-budget-deferred` when the snapshot cannot authorize a reservation. `createScheduledHandler` then returns a status-only result without starting the Workflow. This is not a Workflow failure, but it marks the scheduled wake as `ran: false` and does not create the normal durable heartbeat report.

**Decision to investigate:** Separate the natural scheduled heartbeat lifecycle from D1 work admission. Cron remains the only trigger. Snapshot freshness may constrain D1-dependent work only; it must not trigger, suppress, or label the scheduled heartbeat as failed. A safe heartbeat outcome must truthfully record that it ran and completed with work held, while never claiming D1 work or public actions occurred.

**Safety boundary:** Until a defensible account-wide D1 usage bound and a valid reservation exist, no D1-dependent research, state mutation, Workflow step, or public action may proceed. Do not add an unreserved D1 report write. Durable reporting must use a separately protected, pre-funded reporting allowance within the existing 75% working ceiling. If no such allowance exists, emit the structured Worker Observability status without claiming durable D1 reporting.

**Trigger boundary:** A fresh snapshot arriving or a poller completing must not dispatch, replay, or otherwise start Rusty's heartbeat. The next eligible natural :15/:45 UTC slot is the only opportunity to resume held work.

**Production safety:** Investigation and offline tests only. No manual/synthetic heartbeat, Workflow dispatch, Worker restart/pause, production D1/KV write, migration, public Moltbook action, Cron change, budget increase, paid service or model change.
