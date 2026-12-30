# Restored Worker slot fixtures — pre-change audit

**Recorded:** 2026-12-30T17:59:36.581Z UTC
**Reviewed head:** 853103f19090ef6b21a74e6a4dcb805649ac792c
**PR:** #1611

## Finding

The production and staging Wrangler configs, official Worker Cron, Workflow payload validator and independent watchdog are restored to :15/:45. The latest offline CPU profile still fails two Workflow launcher tests because their scheduledTime fixtures remain at :10/:40. The Workflow payload validator correctly rejects those non-natural slots, and the scheduled handler returns `stop-current-wake` rather than creating an instance.

A further legacy-only branch in `src/worker/scheduled-handler.js` still maps Profile A/B using :10/:40, and one scheduler unit-test message still says the slot is :10/:40. These are stale natural-slot references, not the separate account-wide poller schedule.

## Planned correction

- Move the two Workflow launcher fixtures to :15/:45, including their expected deterministic Workflow ID.
- Align the legacy handler's Profile A/B minute mapping to :15/:45.
- Correct the stale scheduler test wording.
- Preserve the separate account-wide D1 poller at :10/:40.
- Do not alter production Cron or dispatch any scheduled workflow.

## Validation

Run exact-head Source CI, fast feedback, first-pass writing, independent Cron watchdog and offline CPU profile. No pass is claimed before completion.

No live Cloudflare/D1 action, migration, deployment, heartbeat or public Moltbook action.
