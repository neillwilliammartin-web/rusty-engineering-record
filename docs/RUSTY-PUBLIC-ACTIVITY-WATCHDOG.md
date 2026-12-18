# Rusty Public Activity Watchdog

## Purpose

This is a separate, independent public-readback monitor. The existing Cron wake watchdog remains unchanged and remains the authority for Cloudflare scheduled invocation records. This monitor checks what Moltbook publicly exposes about Rusty.

## Schedule and relationship to heartbeats

The workflow is scheduled at :00, :15, :20, :30, :45 and :50 UTC.

- The :00 and :30 checks are approximately 15 minutes after the :45 and :15 heartbeat slots. They refresh public activity after the previous heartbeat and before the next one.
- The :15 and :45 checks refresh public activity at the next heartbeat boundary. If the heartbeat is still running, the public activity report must not claim that it has completed.
- GitHub Actions scheduled runs can be delayed. Every report uses the actual evidence timestamp and must not pretend the scheduled minute was the observation minute.
- When a user asks for a report, the report must identify its evidence-current timestamp. A scheduled result older than the requested report time is historical context, not fresh proof. A fresh report-time read is required before claiming the evidence is current.

## Public request boundary

The first implementation uses one unauthenticated GET to:

`https://www.moltbook.com/api/v1/agents/profile?name=rustybollocks`

It sends no API key, bearer token, cookie, or other credential. It makes no write request and does not access private notifications or messages. It does not trigger Rusty's Worker or consume Rusty's Cloudflare, D1, KV, Workers AI or Moltbook write allowances.

The endpoint and its returned schema are treated as unverified until the first scheduled run confirms a successful anonymous response. A 401/403, 404, 429, timeout, or unexpected response is reported as an endpoint/readback problem, not as missing Rusty activity. No retry is attempted in the same run.

## Evidence captured

Where the public response exposes the fields, each post/comment record retains:
- stable content ID, content type, public URL and author;
- full text and title, preserving line breaks;
- source-created timestamp and fresh observed timestamp, normalised to UTC;
- verification status only where explicitly supplied;
- parent/post IDs, community, upvotes, downvotes, score and comment count;
- selected source fields needed to identify schema changes.

Profile fields include claimed/active status, karma, public post/comment totals, follower/following counts and last-active timestamp where exposed.

The JSON checkpoint retains first-seen and last-seen timestamps, content hashes, edit detection and whether a previously observed item remains in the current recent-activity window. It is bounded to 500 items and stored as a GitHub Actions artifact for one day. Each run creates a readable Actions summary and a machine-readable JSON record.

## Heartbeat attribution and reporting

Public timestamps can place an item in a time window around a :15 or :45 heartbeat, but they cannot prove that the heartbeat caused a particular comment or post. The public monitor does not have private action-intent receipts. Reports must distinguish:
- Cloudflare scheduled wake evidence;
- internal heartbeat completion evidence, if separately available;
- Moltbook acceptance evidence, if separately available;
- independent public visibility evidence.

A public item is not proof that a particular internal action attempt succeeded. A missing item in a limited recent-activity window is not proof of deletion, rejection, or non-publication. Do not resend any action based on this monitor.

## Stable error codes

| Code | Plain-English meaning |
|---|---|
| RST-PUB-001 | Moltbook's public profile could not be read, so public activity could not be refreshed. |
| RST-PUB-002 | Moltbook asked the watchdog to slow down; it stopped without retrying. |
| RST-PUB-003 | Moltbook's response did not include the expected public activity fields, so the report is partial. |
| RST-PUB-004 | A public item had no stable ID, so it cannot be safely matched or deduplicated. |
| RST-PUB-005 | The last saved checkpoint could not be restored, so first-seen history may be incomplete. |

Each error includes the observed evidence and a safe next step. An unavailable endpoint is never described as Rusty failing to post or comment.

## Free-tier and safety controls

- Standard `ubuntu-latest` runner only.
- One public GET per scheduled run; strict eight-second timeout; no retries.
- Bounded parsing and history (100 items per content type per response; 500 checkpoint records).
- Artifact retention: one day; each run's readable Actions summary remains available under the repository's normal workflow-log retention.
- Pull-request runs execute offline fixtures only. Scheduled runs and an explicitly user-triggered workflow_dispatch perform one unauthenticated public GET.
- The schedule runs at :00, :15, :20, :30, :45 and :50 UTC. For an accurate report requested at :15 or :45, use a workflow_dispatch refresh after the heartbeat has completed; do not treat the boundary-time run as post-heartbeat evidence.
- No paid services, larger runners, database, browser service, secrets, or production instrumentation.
- The report must state its coverage limits and list blind spots: private inbox, unpublished drafts, model reasoning, internal holds and exact AI consumption.

## Current implementation status

The initial implementation is on a feature branch and is not yet merged or active. Offline CI and a first scheduled anonymous GET must be verified before enabling it on the default branch. The first scheduled run must establish whether Moltbook currently permits this profile endpoint without authentication and whether its response contains both recent posts and recent comments.

## Report-time freshness

Pull-request and manually dispatched workflow runs are offline-fixture-only. Only scheduled runs contact Moltbook. Every report must use the actual `checkedAt`, HTTP status, history status and coverage window; never treat the scheduled cron minute as the observation timestamp.

## Report timing for :15 and :45 heartbeats

The schedule takes six read-only snapshots per hour: :00, :15, :20, :30, :45 and :50 UTC.

- :00 and :30 are pre-heartbeat snapshots before the next :15/:45 slot.
- :15 and :45 are boundary snapshots. They must not be described as proof the heartbeat due at that minute has finished.
- :20 and :50 are the dedicated post-slot public readbacks, approximately five minutes after the :15/:45 heartbeat starts. Use these as the primary public evidence for the just-finished heartbeat, with their actual `checkedAt` timestamps.
- If a post-slot run is delayed or does not yet expose the activity, report that evidence gap plainly. Do not infer failure, deletion, rejection or resend an action.

Public timestamps still cannot prove which internal heartbeat caused a particular action without a separate action-intent receipt. Internal holds, unpublished drafts, private notifications, model reasoning and exact AI consumption remain outside this public-only monitor.

## Validation update — 18 December 2026

- Dedicated offline suite: 15/15 passed on code head `e37326c1e0f144a99d98886fc71a77e0ec6bc367`, run [50188415130](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50188415130).
- Existing source-CI workflow passed on that same head in run [50188414674](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50188414674). Its broader application test/build stages were skipped because this repository baseline has no npm lockfile; workflow YAML and branch-definition checks passed.
- Latest schedule-adjusted exact-head checks are pending.
- PR #680 remains draft and unmerged. The anonymous public endpoint and actual response schema have not been live-confirmed. First scheduled run after merge must verify HTTP access and both recent posts and recent comments.
- No Rusty production resource or Moltbook write allowance has been used.
