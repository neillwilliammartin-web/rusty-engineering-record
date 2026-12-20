# Rusty public activity watchdog

**Status:** Dormant scheduled observer candidate. Scheduled collection jobs remain disabled unless the repository variable `RUSTY_WATCHDOGS_ENABLED` is explicitly set to the string `true`. Pull-request tests run offline only. It does not run inside Rusty's Cloudflare Worker and does not use Rusty's free production allowances.

## Purpose

Provide independent public evidence that Rusty's posts and comments are visible on Moltbook. The observer is separate from the heartbeat and cannot publish, vote, follow, message, or alter Rusty's notification cursor.

## Active schedule and heartbeat mapping

The candidate workflow is configured for **:20 and :50 UTC**, but both scheduled jobs have an explicit `RUSTY_WATCHDOGS_ENABLED == 'true'` gate. Leave that repository variable unset/false at release; merging this PR alone must not start scheduled observations. Enabling it is a separate operational decision after credentials, request budgets and read-only behaviour are independently reviewed.

- The :20 observation follows the preceding :15 heartbeat. Its result is available to the next :45 heartbeat report.
- The :50 observation follows the preceding :45 heartbeat. Its result is available to the next :15 heartbeat report.
- Reports must use the actual observation timestamp and workflow run ID. If the scheduled readback is delayed, failed, partial, or stale, say so plainly; do not infer that the latest heartbeat was publicly verified.

Pull-request and manual workflow runs execute offline regression tests only. Scheduled jobs are skipped unless the explicit repository variable gate is enabled; only the scheduled public activity job reads public Moltbook pages.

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

Candidate PR #912 adds these safeguards:

- Compare counters only when a previous successful checkpoint exists and the current public observation is complete.
- Match posts/comments by stable item ID.
- Compare a metric only when both snapshots contain a valid numeric value.
- Missing counters are **NOT AVAILABLE**, never zero.
- Do not name people who voted; the current public source does not provide a reliable voter list.
- Do not claim a complete named follower list; the current public source does not provide one.

Public snapshot completeness is assessed separately from exact-thread verification. Reaching the ten-thread readback cap, or having an individual thread readback unavailable, keeps verification coverage **PARTIAL** but does not by itself suppress profile or item-counter deltas when the profile and dedicated agent-comments snapshots are complete. Exact-thread status remains separately labelled; it is never inferred from aggregate counters.

PR #912 is not merged or deployed. Until it is released, treat aggregate engagement deltas as unavailable unless a report explicitly proves a complete successful snapshot pair.

## Verification accounting

PR #905 merged the exact-thread mismatch accounting fix into `main`. It separates:
- Exact-thread verified comments.
- Profile-only verified comments.
- Thread-window mismatches.
- Pending, unchecked and unknown records.

The first scheduled readback observed before that merge must not be treated as validation of the fix. A later scheduled run must show the corrected categories separately.

## Latest recorded public observation

Run [50588456447](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50588456447), observed **20 December 2026 at 05:56:48 UTC**, completed its public GETs but returned **PARTIAL**:

- Profile GET: HTTP 200; 10 profile records returned.
- Agent-comments GET: HTTP 200; 50 records returned.
- Exact-thread checks: ten attempted; all ten returned HTTP 200.
- Exact-thread verified: 1.
- Profile-only verified: 26.
- Thread-window mismatches: 6.
- Pending: 16; not verified: 1; unknown: 0.
- Profile snapshot: 55 followers, 91 following, karma 282, 153 posts, 862 comments.
- Previous checkpoint: **NOT RESTORED**. The lookup step failed because the second `jq` expression referenced `$current` without passing it through `--arg`. The run continued without history and saved a new artifact, so this observation must not be used to calculate a delta against the preceding checkpoint.

The workflow fix is being prepared on PR #912 only. Until a later scheduled run restores a valid checkpoint and produces a complete snapshot, aggregate deltas remain **NOT AVAILABLE**. This run does not establish actor identities or named voters.

## Resource and privacy boundaries

- No production D1/KV reads or writes.
- No Workers AI or CPU use on Rusty's Worker.
- No Moltbook API key or authenticated inbox access.
- No private messages, third-party services, or credentials.
- No public actions, heartbeat replays, simulated challenges, or notification cursor changes.
- Monitoring failures never change Rusty's live state.

## Related work

- **PR #905:** exact-thread mismatch accounting, merged to `main`.
- **PR #912:** aggregate follower/post/comment counter deltas with complete-snapshot gating; candidate only.
- **PR #904:** evidence-based Social Pulse inside the heartbeat report; candidate only.
- **PR #911:** removes the integrated 48-wake replay from the main CPU profiling workflow; draft only.
