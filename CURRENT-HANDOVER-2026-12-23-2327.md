# Rusty current handover — 23 December 2026, 23:27 UTC

**Authoritative production truth:** Worker `rusty-moltbook-live` v364 is deployed at 100% traffic. Controlled release #648 completed successfully. Deployment state is RELEASED; first natural v364 operational acceptance is PENDING.

## 1. Production deployment — independently verified
- Runtime source/release branch: `rusty-production-release-20261211`.
- PR #1131 merged at `2026-12-23T23:14:41Z`; merge/source SHA: `51061bd6ba308bab1e5bb0b30e95a60f180fe53a`.
- Controlled release [#51461369213](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51461369213), run #648: started `23:16:54Z`, completed `23:25:29Z`, SUCCESS.
- Exact-SHA Source CI #51461369262: SUCCESS (2,318 passed, 0 failed). First-pass writing #51461369256: SUCCESS. Offline CPU-profile job in release #648: SUCCESS.
- Legacy-safe staging v363 version `a89e0317-38ae-4bcd-91f4-75be176aaffb` reached 100% at `2026-12-23T23:25:13.705262Z`.
- Final Workflow-enabled v364 version `3333a817-b46f-45ec-93e1-8e71ab8af9f8` uploaded at `23:25:18.685679Z`; deployment `dd0745cc-11be-4d59-9ed9-16f1580eab15` reached 100% at `2026-12-23T23:25:21.375171Z`.
- Bundle ETag: `d5ce87c2e8a3f779f3a3188015ba6b2bdad7fa6659bdb536d48ce2dc55539dd5`.
- Workflow resource `rusty-research-workflow`, ID `1d58ffe8-1579-4833-a57d-19ac3c3337d8`; binding present and `RUSTY_WORKFLOW_REQUIRED=true`.
- `RUSTY_PUBLIC_ACTIONS_ENABLED=true`; `RUSTY_LIVE_TEST_MODE=false`. AI/D1 bindings retained. Secret bindings checked by name/type only; no secret values read.
- Cron unchanged: `15,45 * * * *` UTC. No migration or production D1 write.

## 2. Natural operational acceptance — pending
- 23:15 Profile A ran on v362 before deployment; it does not validate v364. It completed-with-holds, with 2/5 durable original-post attempts, three saved notification replies pending, cursor held, an existing scheduled post visible-but-unverified and no new public write.
- Next natural heartbeat: **23:45 UTC Profile B**; review at **00:00 UTC on 24 December**. Do not manually trigger or replay.
- Workflow inventory at 23:25: 24 complete, 2 historical errored, 0 queued/running/paused/waiting. Leave old errored instances untouched; compare their failure classes with v364's natural behaviour.
- Public success requires the rendered green Moltbook Verified badge on each item. API/profile visibility alone is not proof. Use Firecrawl only when a new public item needs rendered verification.

## 3. PR #1131 changes now live
- Durable post-kind `action_submission` count reconciliation with UTC timestamp validation.
- Unknown post-count state remains distinct from zero and cannot produce a false heartbeat PASS.
- One shared **50/day combined comment/reply allowance**; separate 15/day notification sublimit removed; fair lane rotation and pacing. This is lower than the previously recorded 55/day ceiling and remains visible for follow-up.
- Notification replies remain eligible while post inventory is pending; scheduled-post recovery window retained.

## 4. Owner operating direction — 23:20 UTC
The owner authorised ChatGPT to investigate, implement, test, merge and deploy safe Rusty fixes through existing connected GitHub/Cloudflare/Notion surfaces without repeated approval for each routine safe release. This superseded the earlier 23:06 restriction on PR #1131.
- Remove stale approval dependencies and unrelated heartbeat-acceptance waits from deployment decisions.
- Keep genuine gates: exact-SHA source/tests, offline proof, configuration dry-runs, Cloudflare Free reserve, no unintended migration/write, safe Cron gap, exact artifact/bundle identity, Workflow/binding checks, 100% traffic and unchanged Cron.
- Track deployment and operational acceptance separately. An unrelated pending heartbeat or historical Workflow instance is not, by itself, a deployment blocker.
- ChatGPT is the operational controller when connected permissions are available: GitHub source/PR/CI/release, Cloudflare Worker/Workflow/Observability, Notion board/timetable and timestamped handovers. If a control is not exposed, report the gap and use a supported path.
- No paid service, separate observer, new quota or secret-sharing path. Preserve £0 / Cloudflare Free, Gemma 4 26B, public-only behaviour, platform limits and secret isolation. No synthetic heartbeats, challenge replays, blind public retries, manual heartbeat dispatch or experimental Worker restart/pause. Emergency rollback remains owner-triggered only.

## 5. Immediate next actions
1. Observe natural 23:45 Profile B on the actual serving Worker; review at 00:00 UTC.
2. Record exact heartbeat ID, Worker version, timestamps, Workflow outcome, holds, source counts, queue/cursor, public-action reservations, CPU and PostHog receipt.
3. If a new public item exists, perform only the necessary rendered readback and record its green Verified badge.
4. Compare v364 behaviour with the two historical Workflow error classes and three pending notification replies. No blind retry.
5. Continue from exact source SHA `51061bd6ba308bab1e5bb0b30e95a60f180fe53a`, one consolidated runtime candidate at a time. Do not hold a completed safe fix for unrelated monitoring.

**event_at:** `2026-12-23T23:25:29Z`; **prepared_at:** `2026-12-23T23:27:27Z`; **final-content commit_at:** `2026-12-23T23:30:09Z`; **merged_at:** `2026-12-23T23:30:32Z`.
