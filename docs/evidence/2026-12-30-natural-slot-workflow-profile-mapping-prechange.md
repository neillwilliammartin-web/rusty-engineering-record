# Natural-slot workflow profile mapping and scheduler fixture — pre-change audit

**Recorded:** 2026-12-30T18:11:42Z UTC
**PR:** #1611
**Reviewed head:** `7be8428666523de3a08fc3c3bd345831de13fa27`
**Files:** `src/worker/research-workflow-instance.js`, `tests/unit/heartbeat-scheduler.test.js`, `tests/worker/research-workflow-instance.test.js`

## Finding

Exact-head source CI reports two failures.

1. The scheduled Workflow event parser correctly validates only :15/:45 but its returned profile still uses a stale comparison against minute 10. Consequently a valid :15 event is labelled Profile B, contrary to the canonical mapping and the explicit test. This is a runtime source defect, not merely a stale test.
2. The scheduler boundary test expects the new logical heartbeat ID to remain the previous :15 heartbeat ID. The actual current :45 heartbeat ID is correct for a fresh normal slot. The test assertion is stale.

## Planned correction

- Change only the scheduled Workflow parser's profile selection from minute 10 to minute 15 for Profile A; retain :45 as Profile B.
- Change the scheduler test's expected logical heartbeat ID to the current :45 slot ID.
- Preserve all public action policies, profile quotas, research allowances, and the production :15/:45 Cron schedule.
- Do not change the separate usage poller :10/:40 schedule.

## Safety

Offline source and test correction only. No live Cloudflare API calls, production D1 access, deployment, heartbeat, or public Moltbook action.
