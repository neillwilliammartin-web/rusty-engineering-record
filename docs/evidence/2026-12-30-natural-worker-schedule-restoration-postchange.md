# Natural Worker schedule restoration — post-change evidence

**Recorded:** 2026-12-30T18:03:25.007Z UTC
**PR:** #1611
**Candidate head reviewed:** 0b08d87f9e774781258deb184a1853853bf33282
**Status:** candidate-only source/config/test alignment; exact-head validation pending.

## Final schedule

- Natural Worker and durable Workflow: `15,45 * * * *` UTC.
- Profile A: :15; Profile B: :45.
- Independent account-wide D1 Insights poller: `10,40 * * * *` UTC, five minutes before the Worker.
- Public activity observation: separate :00/:30 reporting cadence only where its independent observer is enabled; the candidate's public activity watchdog remains offline/manual-only.

## Candidate components restored to :15/:45

- `wrangler.production-live.jsonc` and `wrangler.production-stage.jsonc`.
- `src/worker/scheduled-handler.js` and `src/worker/research-workflow-instance.js`, including minute validation and profile mapping.
- `src/application/operation-mode.js`, `src/application/heartbeat-engine.js` and `src/application/heartbeat-scheduler.js`.
- `src/persistence/d1-daily-governor.js` and `src/persistence/d1-heartbeat-repository.js`.
- `src/domain/profile-comment-pacing.js`.
- Independent Cron and Social Pulse watchdog Cron filters.
- Controlled release assertions/quiet-window calculations, manual rollback checks and Source CI config assertions.
- Schedule-specific watchdog, release, Worker, Workflow, D1 governor/runtime, heartbeat, operation-mode, profile pacing and community-action test fixtures.

The poller workflow and its natural :10/:40 schedule were not changed. Its usage timestamps remain separate from Worker heartbeat slot identities.

## Safety and validation boundary

No live Cloudflare schedule read or mutation, production D1 query/migration, Worker deployment, Workflow dispatch, poller dispatch, synthetic heartbeat, challenge replay or public Moltbook action was performed.

The previous exact-head failures showed the research-record upsert test was supplying non-canonical timestamps. The injected clock and both record `createdAt` fixtures have been canonicalised while retaining the strict production validator. Exact-head Source CI, fast feedback, first-pass writing, independent Cron watchdog and offline CPU profile must complete before any pass is claimed. This candidate remains draft and undeployed.
