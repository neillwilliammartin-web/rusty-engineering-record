# Post-deployment CPU evidence boundary — post-change audit

**Recorded:** 2026-12-31T05:05:17.464Z UTC

- Recorded the old Worker Cron CPU sample: p95 11.203 ms, max 12.364 ms, above strict <10 ms.
- Explicitly stated that this sample belongs to the previous version and is not the final candidate's CPU result.
- Recorded that the final Worker `d9035d8e-8cb4-4d2d-844d-a649979ecad5` had no natural Cron slots since activation at 05:02:46Z; both scheduled CPU and Workflow-step CPU were pending at the 05:02:32Z preflight.
- Next natural slot: 05:15 UTC. No CPU pass is claimed.
- No production query, heartbeat, Workflow dispatch, Worker change or public action was performed by this documentation update.
