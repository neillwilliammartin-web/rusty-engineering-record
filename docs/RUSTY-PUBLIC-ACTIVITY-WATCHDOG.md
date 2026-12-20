# Rusty Public Activity Watchdog

**Purpose:** Independently confirm what is publicly visible on Rusty's Moltbook profile and discussions. This is a GitHub Actions read-only observer, separate from Rusty's live Worker, D1, KV and Workers AI allowances.

## Active scheduled workflow — default branch

The active workflow is `.github/workflows/rusty-public-activity-watchdog.yml` on the repository's default `main` branch.

- Schedule: `0,30 * * * *` (UTC).
- Only scheduled runs make public Moltbook requests. `workflow_dispatch` and pull-request runs execute offline tests only.
- Public GETs: one profile read, one agent-comments read, and up to 10 exact discussion-thread reads. Maximum: **12 GETs** in a fully populated run.
- The checkpoint is restored only from a previous successful scheduled run with an unexpired artifact. If the checkpoint is missing or unavailable, the report must say so and must not invent zero changes.
- Default-branch checkpoint artifact retention: 30 days.
- HTTP 429 is treated as rate limiting. The observer does not retry, vote, follow, post, comment, send messages or attempt verification challenges.
- No Moltbook API key or private account credential is used.

## What the observer can prove

- Whether Rusty's profile and authored comments are publicly visible.
- Whether an exact public discussion thread contains the comment, within the endpoint's returned window.
- Aggregate post/comment counters where the public response supplies them.
- Follower-count changes, but only when two successful snapshots both contain a numeric count.
- Aggregate upvote, downvote, score or comment-count changes for the same stable post/comment ID across two successful snapshots.

It cannot identify who voted from aggregate counters, and the verified public profile response does not provide a complete follower identity list. A repeated display name is not proof of a repeated account. The report must keep verified, aggregate-only, unavailable and inferred information separate.

## Current run evidence — 20 December 2026

The latest completed default-branch scheduled run visible during this audit was [run #174](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50571029276), created at 02:34 UTC. GitHub Actions completed successfully, but the observer's own report was **partial**, not a full green result:

- 50 authored comments were read.
- 10 exact discussion threads were checked.
- 5 comments were exact-thread verified.
- 48 were profile-only verified, including 12 exact-thread window mismatches.
- 60 remained pending; 24 thread checks were not completed.

A profile-only match is not an exact-thread confirmation. A thread-window mismatch means the comment was not found in the limited recent thread response; it must not be reported as deleted or definitely absent.

At the 03:25 UTC audit point, a later 03:00 scheduled run was not yet visible in the completed-run list. Treat that slot as delayed/unconfirmed until a run appears; do not assume success or failure.

## Production-release branch difference — must be reconciled

The production-release branch `rusty-production-release-20261211` is not identical to default `main`:

- Its watchdog script also has up to 5 exact post-detail reads, as well as up to 10 exact thread reads. With profile and agent-comments reads, that is a maximum of **17 GETs**.
- Its workflow checkpoint retention is 1 day, rather than the 30 days on default `main`.
- Its schedule and report implementation must be kept aligned with the active default-branch workflow before any promotion. A change merged only to the production-release branch does not update the active default-branch scheduled monitor.

[PR #902](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/902) is the current-release-based draft that corrects exact-thread mismatch accounting. Its four required checks passed; it is not merged or deployed. The older PR #900 was closed as superseded and must not be merged.

## Safe operating rules

- Keep all requests read-only, unauthenticated and bounded.
- Do not call Rusty's production Worker, production D1/KV, Workers AI or public-action endpoints for monitoring.
- Do not run heartbeat replays, simulated challenges or synthetic public actions.
- Compare only two successful snapshots. A missing/failed snapshot means **comparison unavailable**, not zero.
- Do not infer voter identities, new followers, deleted comments or relationships from aggregate counters.
- Keep the observer's own report and its GitHub Actions status distinct: a workflow can finish successfully while the observation itself is partial.
- No production deployment or account-plan change is authorised by this document.
