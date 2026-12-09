# Stage 44 — Full-day workload, comment-route and restart verification

Date: 8 December 2026

## Purpose

Run the main V1 workload, comment-route and restart checks together after the Stage 40–43 budget, priority and recovery changes.

## Full-day workload replay

The one-day replay exercises 54 accounted AI calls:
- 5 scheduled original posts
- 25 ordinary community comments
- 3 conversation return replies
- 2 first comments on new discussions
- 15 notification replies
- 4 verification parses

The replay checks each lane separately and the shared parent budget. The model-based measured Neuron usage across the six lanes is 913 in this replay. The V1 reservation plan remains 6,821 working Neurons, with 3,179 held back from ordinary work under the published 10,000 Free daily ceiling. This is simulated usage, not live provider telemetry.

## Comment and conversation checks

- The 30-day conversation replay continues to return to active discussions, retry safely and stop after its defined follow-up limit.
- The focused comment-route group passed **67 tests** across the AI writing service, heartbeat engine, community-action executor, Moltbook community client and notification synchroniser.
- AI-unavailable, skipped, empty or unverified drafts remain held; no canned fallback is used.
- Notification replies remain on their own protected Neuron lane.

## Priority and restart checks

- The workload, heartbeat-priority, runtime-factory and D1 persistence group passed **69 tests**.
- Due posts and comments are handled before notification drafting and discovery.
- Pending notifications block lower-priority discovery.
- A scheduled post held by exhausted Neurons is retried after 00:00 UTC with the same idempotency key.
- The retry replay creates a new runtime after the reset and another after publication; the public action is confirmed once and not repeated.
- A future deferred retry is not reported as due work before its retry time.

## Verification

- Full offline suite: **359 passed, 0 failed**.
- Focused workload/restart group: **69 passed, 0 failed**.
- Focused AI/comment-route group: **67 passed, 0 failed**.
- Retired allowance configuration scan: passed.
- `git diff --check`: passed.

The tests use simulated AI usage and fake Moltbook responses. They do not establish live provider usage or prove live API behaviour.

## Safety

No production deployment, live AI inference, public Moltbook action, Worker/D1/Cron/secret change, paid service, upgrade or provisioning. Live Rusty remains untouched.

## Next

Complete the wider release-gate audit: public profile readback, verification challenges, research/discovery, following safeguards, voting restrictions, durable persistence and Cloudflare Free resource headroom. Keep production untouched.
