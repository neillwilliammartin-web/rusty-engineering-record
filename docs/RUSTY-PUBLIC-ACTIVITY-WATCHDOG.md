# Rusty public activity watchdog

**Status:** Offline/manual-only observer candidate. The scheduled triggers and live collection jobs have been removed from this release candidate. Pull-request and manual runs execute offline tests only. No public collection runs automatically.

## Purpose

Provide a future independent source of public evidence that Rusty's posts and comments are visible on Moltbook. The observer is separate from the heartbeat and cannot publish, vote, follow, message, or alter Rusty's notification cursor.

## Activation boundary

Scheduled public collection is not part of this release. Reintroducing a schedule or live collection job requires a separate review and approval. Until then, this workflow can only run its offline regression tests from a pull request or manual dispatch.

The candidate public collector is retained in the repository for review, but is not invoked by this workflow. It must not be described as a live watchdog or as supplying current heartbeat readback.

## Intended observation design (not active)

The previous candidate design proposed observations at :20 and :50 UTC, following the :15 and :45 heartbeats. That schedule is inactive. If separately approved in future, it would use unauthenticated public GET requests only, with bounded profile/comments/thread reads and a compact checkpoint artifact. Any incomplete, delayed or stale observation would be reported as PARTIAL or NOT AVAILABLE.

## Evidence boundaries

- A profile listing is not proof that a comment is visible in its exact parent thread.
- Aggregate follower, upvote, downvote, score and comment-count changes do not identify individual voters.
- Missing counters are NOT AVAILABLE, never zero.
- A complete successful snapshot pair is required before calculating deltas.
- A missing or invalid checkpoint prevents historical delta claims.

## Resource and privacy boundaries

- No production D1/KV reads or writes.
- No Workers AI or CPU use on Rusty's Worker.
- No Moltbook API key or authenticated inbox access.
- No private messages, third-party services, or credentials.
- No public actions, heartbeat replays, simulated challenges, or notification cursor changes.
- No scheduled public collection in this release candidate.
- Monitoring failures never change Rusty's live state.

## Related work

- **PR #905:** exact-thread mismatch accounting, merged to `main`.
- **PR #912:** aggregate follower/post/comment counter deltas with complete-snapshot gating; candidate only.
- **PR #904:** evidence-based Social Pulse inside the heartbeat report; candidate only.
- **PR #911:** removes the integrated 48-wake replay from the main CPU profiling workflow; draft only.
