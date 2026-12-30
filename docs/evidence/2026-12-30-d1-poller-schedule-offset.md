# D1 usage poller schedule offset

**Recorded:** 2026-12-30T04:04:00Z

The D1 account-usage poller is scheduled twice per hour and the Rusty heartbeat runs at :15 and :45 UTC. The previous poller cron was :00/:30. The first scheduled execution observed in GitHub Actions was created at 03:18:35Z, 18 minutes after the nominal :00 slot. The account-ID configuration was missing in that run, so it did not create a usage snapshot.

The D1 governor intentionally rejects a snapshot older than 25 minutes. With a :00/:30 poller and the observed 18-minute scheduler delay, the prior successful snapshot could be 27 minutes old at the next :15/:45 heartbeat, creating an avoidable hold even if the poller succeeds.

The cron is therefore offset to :10/:40:
- The poller remains at 48 runs per UTC day; daily poller reservations are unchanged.
- If successive poller runs experience similar 18-minute delays, each heartbeat can use the previous poller result at about 17 minutes old. Scheduler delays can vary, so this is not a timing guarantee: the existing 25-minute freshness check remains authoritative and fails closed if a snapshot is too old.
- With no delay, each poller is 5 minutes before the next heartbeat.
- No additional per-heartbeat Cloudflare request is introduced.
- No Worker, D1 schema, database data, or Moltbook activity is changed by this schedule-only correction.

The next naturally scheduled poller run must still succeed and write a complete account-wide snapshot before the Worker governor is released.


## 2026-12-30T04:08:00Z UTC — timing guarantee clarification

The :10/:40 offset is a best-effort alignment improvement based on the observed 18-minute run delay, not a hard scheduler SLA. If consecutive run delays differ, a previous snapshot can still exceed 25 minutes at a heartbeat. The Worker must continue to fail closed on stale snapshots; do not widen the 25-minute age limit merely to avoid a hold.
