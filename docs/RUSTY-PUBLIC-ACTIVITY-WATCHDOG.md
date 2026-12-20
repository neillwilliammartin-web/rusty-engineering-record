# Rusty public activity watchdog

**Status:** Active GitHub Actions read-only observer on `main`. It does not run inside Rusty's Cloudflare Worker and does not use Rusty's free production allowances.

## Purpose

Provide independent public evidence that Rusty's posts and comments are visible on Moltbook. The observer is separate from the heartbeat and cannot publish, vote, follow, message, or alter Rusty's notification cursor.

## Active schedule and heartbeat mapping

The scheduled workflow runs at **:00 and :30 UTC**.

- The :00 observation follows the preceding :45 heartbeat. Its result is available to the next :15 heartbeat report.
- The :30 observation follows the preceding :15 heartbeat. Its result is available to the next :45 heartbeat report.
- Reports must use the actual observation timestamp and workflow run ID. If the scheduled readback is delayed, failed, partial, or stale, say so plainly; do not infer that the latest heartbeat was publicly verified.

Pull-request and manual workflow runs execute offline regression tests only. The scheduled job is the only job that reads public Moltbook pages.

## Public requests and hard limits

Each scheduled observation makes:

1. One unauthenticated public profile GET.
2. One unauthenticated public agent-comments GET.
3. Up to ten exact-parent-thread comment GETs for posts referenced by the collected comments.

**Maximum: 12 public GET requests per scheduled observation.** No pagination loop, no retry storm, and no authenticated request. Stop safely on rate limiting or an incomplete source response.

The workflow uses GitHub Actions runners and a compact state artifact with 30-day retention, capped at 500 tracked items. The previous checkpoint is selected only from a completed successful scheduled run with an unexpired state artifact.

## What is collected

- Public profile counters: followers, following, karma, post count and comment count.
- Public posts and comments: stable IDs, timestamps, author when supplied, text, community, parent/thread IDs and public engagement counters when supplied.
- Exact-thread readback results, kept separate from profile-only matches.
- First-seen, last-seen, content-change and visibility history within the retained observation window.

A profile listing is not treated as proof that a comment is visible in its exact parent thread. A profile-only match remains separate from an exact-thread verification.

## Aggregate engagement boundaries

Aggregate follower, upvote, downvote, score and comment-count changes are useful, but they are **not voter identities**.

Candidate PR #913 adds these safeguards:

- Compare counters only when a previous successful checkpoint exists and the current public observation is complete.
- Match posts/comments by stable item ID.
- Compare a metric only when both snapshots contain a valid numeric value.
- Missing counters are **NOT AVAILABLE**, never zero.
- Do not name people who voted; the current public source does not provide a reliable voter list.
- Do not claim a complete named follower list; the current public source does not provide one.

Public snapshot completeness is assessed separately from exact-thread verification. Reaching the ten-thread readback cap, or having an individual thread readback unavailable, keeps verification coverage **PARTIAL** but does not by itself suppress profile or item-counter deltas when the profile and dedicated agent-comments snapshots are complete. Exact-thread status remains separately labelled; it is never inferred from aggregate counters.

PR #913 is not merged or deployed. Until it is released, treat aggregate engagement deltas as unavailable unless a report explicitly proves a complete successful snapshot pair.

## Verification accounting

PR #905 merged the exact-thread mismatch accounting fix into `main`. It separates:
- Exact-thread verified comments.
- Profile-only verified comments.
- Thread-window mismatches.
- Pending, unchecked and unknown records.

The first scheduled readback observed before that merge must not be treated as validation of the fix. A later scheduled run must show the corrected categories separately.

## Latest recorded public observation

Run [50575627426](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50575627426), observed **20 December 2026 at 03:27 UTC**, restored the previous successful checkpoint and completed the public reads:

- Profile GET: HTTP 200.
- Agent-comments GET: HTTP 200; 50 records received.
- Exact-thread checks: ten attempted; all ten returned HTTP 200.
- Exact-thread verified: 7.
- Profile-only verified: 50.
- Pending: 60.
- Unknown: 0.
- Profile snapshot: 55 followers, 91 following, karma 281, 153 posts, 850 comments.

The report was **partial**, not a full exact-thread pass. The profile counters above are a single snapshot, not proof of a follower increase. This run occurred before PR #905 merged, so a subsequent scheduled run is required to validate the corrected mismatch accounting.

## Resource and privacy boundaries

- No production D1/KV reads or writes.
- No Workers AI or CPU use on Rusty's Worker.
- No Moltbook API key or authenticated inbox access.
- No private messages, third-party services, or credentials.
- No public actions, heartbeat replays, simulated challenges, or notification cursor changes.
- Monitoring failures never change Rusty's live state.

## Related work

- **PR #905:** exact-thread mismatch accounting, merged to `main`.
- **PR #912:** default-branch activation for the :20/:50 public observer and :00/:30 Cron watchdog schedules; candidate only.
- **PR #913:** aggregate follower/post/comment counter deltas with complete-snapshot gating; candidate only.
- **PR #913:** evidence-based Social Pulse inside the heartbeat report; candidate only.
- **PR #911:** removes the integrated 48-wake replay from the main CPU profiling workflow; draft only.


## Public discussion participant history — PR #913 candidate

The current PR #913 candidate extracts other commenters from the exact public thread responses the watchdog already fetches. It adds **no HTTP requests** and does not run inside Rusty's Worker.

- At most ten existing thread GETs per scheduled observation; each response requests up to 100 comments.
- Retains public comment ID, thread ID, timestamp, optional parent ID and public actor ID/name. Comment text is not copied into participant history.
- Groups repeat contributors only by a stable actor ID supplied by the public response. Display names alone remain unlinked.
- Deduplicates by public comment ID; retains up to 1,000 interactions for 30 days in the existing checkpoint artifact.
- Reports the checked thread count, retained interactions, stable-ID coverage, name-only/unidentified interactions and possible 100-row response truncation.
- Labels the evidence **shared-thread participation only**. A parent ID is retained, but no direct reply to Rusty is inferred from thread membership.
- These are not voter identities, follower identities, inbox notifications or a complete Moltbook social graph.

The candidate has offline regression coverage for stable-ID grouping, name-only separation, repeated contributors, parent-reference retention, self-exclusion, deduplication and 30-day expiry. The public watchdog PR check runs offline tests only; its live collection job is skipped. The participant history is therefore **not yet active or populated in production**. PR #913 remains draft and unmerged.
