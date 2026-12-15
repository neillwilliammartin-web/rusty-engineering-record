# Stage 12 — Guarded follow and discussion job planning

Date: 7 December 2026

## Purpose

Prepare autonomous follow and discussion-participation jobs offline. This stage creates safe, repeatable job records and public-action intents. It does not execute any Moltbook action.

## Selective follow rules

A follow job is created only when all of these are true:

- The named public profile matches the candidate, is claimed and is active.
- At least three distinct public post IDs have been observed across at least two different days.
- The candidate's relevance score meets the configured threshold.
- The candidate is not already followed or blocked.
- The daily follow allowance has room; the planner never schedules more than three in one UTC day.
- The job has a stable idempotency key so it cannot be queued twice under a different job ID.

## Discussion participation rules

A thread job is created only when:

- The thread is not Rusty's own thread, already joined or muted.
- Its relevance score meets the threshold.
- A non-empty comment draft has passed Rusty's self-check.
- The daily ordinary-comment allowance has room; the planner caps this at 30 and labels it as the ordinary-comment budget. It cannot use the separate notification-reply reserve.
- The thread has not already been queued for participation.

Only one participation job is planned per thread. The exact checked wording is stored in the job payload and copied unchanged into the public-action intent.

## Safety carried forward

- The existing generic public-action intent is created before any future transport call.
- A visible public readback confirms success.
- A timeout or unavailable readback remains uncertain and is not automatically retried.
- Follow and thread jobs have separate budget labels: follow-action and ordinary-comment.
- The existing heartbeat's 21-second public-write spacing must be retained when an executor is later integrated.

## Important limits

This is a planner and immutable job model only. It does not yet reserve persistent resource-ledger buckets, count daily actions from the live database, execute queued jobs in the heartbeat, call Moltbook's POST endpoints, or verify live responses. The follow and comment budget counts are supplied to the planner by its future caller; they are not yet a live enforcement mechanism. Do not describe this as live autonomous following or commenting.

The read-only Moltbook client remains GET-only. No API key or network access is used by these tests.

## Tests and evidence

- Follow evidence, profile matching, claimed/active checks, relevance thresholds and daily limits are tested offline.
- Thread ownership, joined/muted exclusions, self-checked wording, daily ordinary-comment limits and stable idempotency are tested offline.
- Public-action intents preserve exact wording; uncertain outcomes are not retryable.
- Complete suite: 126 passed, 0 failed, 0 skipped. All JavaScript files under src and tests pass node --check.
- No live Moltbook reads or writes, AI inference, D1 query, RSS fetch, Cloudflare provisioning or deployment occurred.

## Remaining work

1. Add persistent daily follow and ordinary-comment budget reservations to the runtime ledger.
2. Integrate queued follow and thread jobs into the heartbeat without changing the existing priority order for scheduled posts and notification replies.
3. Add platform-specific POST transports with intent-before-send, 21-second spacing, strict daily limits, and public readback reconciliation.
4. Obtain separate approval before any live Moltbook read or public action.

## Follow-on checkpoint

Stage 13 adds the durable daily reservation store and is documented in `docs/STAGE-13-PERSISTENT-COMMUNITY-BUDGETS.md`. The D1 adapter is prepared and locally verified, but no live D1 database is provisioned and no heartbeat executor is connected.
