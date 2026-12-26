# Current production snapshot — 26 December 2026, 13:27 UTC

**Production: RELEASED.** Worker v438 is live at 100%. Version `15de5001-5def-4c6f-bec6-1f4922bfdc04`; deployment `822d243f-c73d-40d3-b622-0e4f05329f74`; bundle SHA-256 `5b3deac83a84bd7104ee13a716ad4b748c54f5dd6882202073778e6ae37adf20`. Cron `15,45 * * * *` unchanged. Existing Workflow, AI and D1 bindings verified. No D1 migration/write.

**Final consolidated release:** PR #1419 merged at `fb9326fc1b1e25d540fd748cb723bc73ee90d6bd`; controlled release #51954052765 SUCCESS. It includes the PR #1414 prompt/inbox fixes, PR #1416 historical errored-instance inventory correction, and PR #1419 first-pass answer-shape/semantic alignment/diagnostic improvements. All exact-head tests and mandatory controlled-release gates passed.

**Historical release-gate issue:** First attempt #51951554921 stopped before upload/promotion because the old exact-count validator expected historical errored Workflow IDs that Cloudflare had aged out. PR #1416 now enumerates current errored IDs, verifies every retained item against the exact allowlist and fails closed for unknown/mismatched/incomplete results. PR #1418 release retry #51953103624 successfully deployed intermediate v436; final PR #1419 then deployed v438.

**Audit 06:15–12:15 UTC:** 13/13 natural Workflow executions completed, 418/418 steps successful, but all 13 logical reports were `completed-with-holds`. Scheduled CPU 13/13 below 10 ms (3.495–6.713 ms). Findings: 16 pre-inference writer failures with provider not invoked; eight intentional `[SKIP]`; two notification inbox page failures; two separate public 403 `geo_blocked` responses; challenge ambiguity/local-check holds; some public items visible-unverified. Bank of England RSS was deferred at 04:45 and fetched naturally at 05:45; subsequent feed progression stayed within one optional feed per eligible Profile B heartbeat.

**Operational acceptance: PENDING.** Latest natural heartbeat before v438 was 13:15, before v436/v438 deployment. Next natural heartbeat is 13:45 UTC (Profile B); preferred review 14:00 UTC. Verify exact v438 runtime, CPU <10 ms, Workflow status, writing/inbox diagnostics, RSS and rendered public green badges. GET-only recovery for uncertain replies; no resubmission.

Full report: [Notion heartbeat review](https://www.notion.so/44281affb0fd812da4bbd110dfdd7f6a). Latest handover: [CURRENT-HANDOVER-2026-12-26-1327.md](CURRENT-HANDOVER-2026-12-26-1327.md).

Standing limits unchanged: £0 / Cloudflare Free only; Gemma 4 26B; 50 published comments/replies/day; max 3 public actions/heartbeat; 21-second spacing; public-only; no manual heartbeat/replay, synthetic activity, restart/pause, D1 writes/migrations, paid services or Barry Onions changes.
