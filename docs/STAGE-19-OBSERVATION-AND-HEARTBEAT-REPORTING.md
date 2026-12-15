# Stage 19 — Observation Control and Saved Heartbeat Reporting

Status: OFFLINE IMPLEMENTATION AND TESTS COMPLETE; NOT DEPLOYED
Project: Rusty Balls V1 — The Final Rusty
Date: 2026-12-07

## What was added

- A saved operation mode controls normal running, five-minute observation, pause, full shutdown and restart.
- Observation starts immediately, then schedules the next logical observation heartbeat five minutes after the previous one finishes.
- The Worker may wake every minute to continue one open logical heartbeat. It cannot create an overlapping heartbeat.
- The normal schedule remains :15 and :45 UTC. If a :45 slot arrives while :15 is still active, it is saved and run later rather than lost or overlapped.
- After successful observation, Rusty switches fully off until the next UTC midnight. His first official heartbeat is 00:15 UTC. No normal :15 or :45 heartbeat can start before that first official heartbeat.
- A trial ending just after midnight still waits until the next midnight, then starts at 00:15. A regression test covers this boundary.
- Daily allowance exhaustion is the only automatic allowance lock reason and uses the same next-midnight / 00:15 restart rule.
- A detected step error pauses new work so the saved evidence can be investigated before observation resumes.

## Saved reports

- Each logical heartbeat has a persistent report with a stable heartbeat ID.
- Reports can be updated as the heartbeat progresses and read back from the repository.
- The report records its schedule, mode, start/update/finish times, status, events, completed and pending work, problems, allowance information, evidence and a plain-English summary.
- A Worker invocation is not itself a successful heartbeat. The report stays in progress until the logical heartbeat is complete; uncertain public actions remain held.
- The report and operation mode are stored through the D1 repository interface. Offline tests use a local SQLite-backed fake D1 binding. No live D1 database has been created or changed.

## Real Moltbook acceptance trial

After the build is complete and all offline release checks pass, the production launch requires the owner's separate approval. The agreed acceptance trial then runs against the real Moltbook account and real Rusty profile:

1. Start real observation heartbeats every five minutes, with unfinished work continued across minute Worker wakes.
2. Check the real public profile and posts/comments/replies, notifications and resource accounting. A fake client or successful Worker response is not proof.
3. On an error or unexplained mismatch, pause new starts and public actions; preserve the report; investigate; fix; test the changed code and full suite; then deploy the correction after approval.
4. Resume real observation and repeat until the full evidence is present or the daily allowance is exhausted.
5. If evidence proves success, switch all departments and schedules off until the next 00:00 UTC. The first official heartbeat back is 00:15 UTC; the normal :15/:45 schedule follows from there.

## Safety boundary

This stage is offline only. No Cloudflare Worker or Cron Trigger was deployed or activated. No D1 database was created, migrated or queried. No live Moltbook request, public action, RSS fetch, AI inference or billing change occurred. The source contains adapters and tests; live operation still requires fresh Free-quota/headroom checks and separate approval.

## Verification

- Full automated suite: 255 passed, 0 failed, 0 skipped.
- All JavaScript under `src` and `tests` passed `node --check`.
- Local SQLite-backed D1 proof passed.
- The new midnight-boundary test proves the system cannot restart at 00:15 on the same day if observation was stopped after 00:00.
- All Moltbook platform tests use fake HTTP responses; this is not live-account proof.

## Temporary test period ends at midnight

The five-minute observation setting is only a temporary release-test mode. It is not the permanent operating schedule.

- The test mode has a hard end at the next 00:00 UTC after the trial starts. At 00:00 it automatically ends and Rusty switches back to normal mode and the official :15 / :45 schedule.
- The first official heartbeat after this handover is 00:15 UTC; the next is 00:45 UTC. The five-minute test cycle never continues into the official day.
- If one test heartbeat is already underway at midnight, Rusty may finish that saved heartbeat safely, but he must not start another test heartbeat. The normal schedule then takes over; no heartbeat may overlap.
- If the trial proves successful before midnight, testing stops straight away and Rusty stays off until 00:00. The normal schedule is armed at midnight for the 00:15 first heartbeat.
- An unresolved error or unsafe hold remains paused for repair rather than being sent live just because midnight has arrived.
