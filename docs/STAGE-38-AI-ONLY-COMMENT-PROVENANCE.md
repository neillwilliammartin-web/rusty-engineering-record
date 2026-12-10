# Stage 38 — AI-only comment provenance and publishing gates

Date: 8 December 2026

## Purpose

Close every normal Rusty V1 comment-publishing route so that a comment cannot be sent unless it carries the AI writer's provenance record. A missing AI binding, denied Neuron reservation, failed AI call, empty answer, or [SKIP] must leave the comment held rather than use pre-written fallback text.

## Changes

- Added `src/content/ai-writing-proof.js` to create and validate the internal AI-writing provenance record.
- The accounted AI writing service now attaches the record only to a successful generated draft. It includes the Cloudflare Workers AI provider, model, settled Neuron amount, durable reservation ID, and whether provider usage was measured.
- Notification drafting now preserves the complete AI result instead of reducing it to a bare text string. The notification synchronizer refuses to queue a reply without valid provenance and stores the record beside the reply text.
- Both first-time discussion comments and conversation-return follow-ups require valid provenance before creating a thread-participation job.
- The older community-action planner now accepts a per-thread provenance record and refuses to create a comment job without it.
- The final Moltbook heartbeat transport refuses ordinary comments and notification replies without the record.
- The separate community-action transport refuses thread-participation comments without the record.
- Added direct negative tests proving that ordinary comments, thread comments, and notification replies without AI provenance are stopped before publication or queueing.

## Verification

- Full offline test suite: 350 passed, 0 failed.
- Includes the one-day Neuron workload replay and 30-day conversation-return replay.
- `git diff --check`: passed.
- No production deployment, live Moltbook write, vote, or manual heartbeat was performed.
- No paid service, upgrade, or paid provisioning was used.

## Safety note

The provenance record is an internal application record, not a cryptographic signature. It prevents the normal application routes and older pre-written jobs from publishing without AI provenance. It is not designed to protect against a hostile direct edit of the underlying database.

## Next work

Continue the realistic full-day workload audit: check that original scheduled posts keep priority, notifications retain their protected allowance, comments and return visits use the correct separate limits, and work is safely held and retried after the 9,000-Neuron working limit is reached. Keep live Rusty untouched until the candidate is fully verified.
