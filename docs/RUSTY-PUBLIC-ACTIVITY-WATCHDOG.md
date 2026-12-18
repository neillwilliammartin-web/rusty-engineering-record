# Rusty Public Activity Watchdog

## Purpose

This is a separate, independent public-readback monitor. The existing Cron wake watchdog remains unchanged and remains the authority for Cloudflare scheduled invocation records. This monitor checks what Moltbook publicly exposes about Rusty.

## Schedule and heartbeat reporting

The workflow takes six scheduled read-only snapshots per hour: :00, :15, :20, :30, :45 and :50 UTC. It also performs one additional public read after each scheduled Cron watchdog run completes.

- :00 and :30 are pre-heartbeat checks for the next :15/:45 slot. They also provide a later follow-up readback of the preceding heartbeat.
- :15 and :45 are boundary checks for the heartbeat just becoming due. They are not proof that the new heartbeat has finished.
- :20 and :50 are the primary post-slot public readbacks, approximately five minutes after the :15/:45 heartbeat starts.
- At a :15 report, use the latest available readback after the preceding :45 heartbeat, preferring :50 and then a later :00 or Cron-triggered snapshot. At a :45 report, use the latest available readback after the preceding :15 heartbeat, preferring :20 and then a later :30 or Cron-triggered snapshot. Label the heartbeat due at the current boundary as pending/in progress until its own :20/:50 post-slot readback and execution evidence are available.
- If a report is requested after the heartbeat has had time to run, use the newest available :20/:50 or later readback for that slot.
- GitHub Actions can delay scheduled runs. Always use the actual checkedAt timestamp, not the cron schedule minute. If the relevant readback is delayed, stale or unavailable, say so plainly; never present cached data as fresh.

## Public request boundary

The first implementation uses one unauthenticated GET per scheduled run to:

https://www.moltbook.com/api/v1/agents/profile?name=rustybollocks

It sends no API key, bearer token, cookie or other credential. It makes no write request and does not access private notifications or messages. It does not trigger Rusty's Worker or consume Rusty's Cloudflare, D1, KV, Workers AI or Moltbook write allowances.

The endpoint and its returned schema remain unverified until the first scheduled run confirms an anonymous response. A 401/403, 404, 429, timeout, invalid JSON or unexpected response is reported as an endpoint/readback problem, not as missing Rusty activity. No retry is attempted in the same run.

## Evidence captured

Where the public response exposes the fields, each post/comment record retains:
- stable content ID, content type, public URL and author;
- full text and title, preserving line breaks;
- source-created timestamp and observed timestamp, normalised to UTC;
- verification status only where explicitly supplied;
- parent/post IDs, community, upvotes, downvotes, score and comment count;
- selected source fields needed to identify schema changes.

Edited content retains up to three previous full text versions. The checkpoint records first-seen/last-seen timestamps, content hashes, edit detection, profile changes, daily totals from retained observations and last public activity. It is bounded to 500 items.

Profile fields include claimed/active status, karma, public post/comment totals, follower/following counts and last-active timestamp where exposed.

## Scheduled original-post slots

The monitor compares publicly observed posts against the five expected Europe/London local slots: 09:00, 12:00, 14:00, 18:00 and 21:00. A public post within 30 minutes of a slot is shown as a time-window match. A missing match is reported as not observed in the recent profile window, not as proof that the slot failed, a post was rejected or content was deleted.

## Heartbeat attribution and reporting

Public timestamps can place an item in a time window around a :15 or :45 heartbeat, but they cannot prove that the heartbeat caused a particular comment or post. The public monitor does not have private action-intent receipts. Reports must distinguish:
- Cloudflare scheduled wake evidence;
- internal heartbeat completion evidence, if separately available;
- Moltbook acceptance evidence, if separately available;
- independent public visibility evidence.

A public item is not proof that a particular internal action attempt succeeded. A missing item in a limited recent-activity window is not proof of deletion, rejection or non-publication. Do not resend any action based on this monitor.

## Stable error codes

| Code | Plain-English meaning |
|---|---|
| RST-PUB-001 | Moltbook's public profile could not be read, so public activity could not be refreshed. |
| RST-PUB-002 | Moltbook asked the watchdog to slow down; it stopped without retrying. |
| RST-PUB-003 | Moltbook's response did not include the expected public activity fields, so the report is partial. |
| RST-PUB-004 | A public item had no stable ID, so it cannot be safely matched or deduplicated. |
| RST-PUB-005 | The previous run or saved checkpoint could not be read, so first-seen history may be incomplete. |

Each error includes observed evidence and a safe next step. An unavailable endpoint is never described as Rusty failing to post or comment.

## Free-tier and safety controls

- Standard ubuntu-latest runner only.
- One public GET per scheduled run; strict eight-second timeout; no retries.
- Bounded parsing and history: 100 items per content type per response; 500 checkpoint records.
- Artifact retention: one day. Each run creates a full JSON report and readable Actions summary.
- Pull-request and manual workflow_dispatch runs execute offline fixtures only. Scheduled runs and automatic workflow_run follow-ups after a scheduled Cron watchdog completion make public Moltbook GET requests.
- No paid services, larger runners, external database, browser service, secrets or production instrumentation.
- Reports state coverage limits and blind spots: private inbox, unpublished drafts, model reasoning, internal holds and exact AI consumption.

## Report-time freshness

At every user-requested :15 or :45 report, identify the previous heartbeat and use its latest post-slot public readback. Keep the newly due heartbeat separate and pending/in progress until execution and later public visibility are independently confirmed. If the latest scheduled readback is delayed or unavailable, report the evidence gap rather than guessing.

## Validation

- Dedicated offline suite passed 15/15 tests on code/workflow head `84cc84d9667449dc8b29ba732f80bbaf1555cd8e`, run [50188794478](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50188794478). The scheduled live-collection job was skipped on the pull request, as required.
- Existing Rusty source-CI passed on the same head, run [50188794460](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50188794460). Broader application build/test stages remain skipped because the repository baseline has no npm lockfile.
- The six-point schedule and offline-only manual guard are included in the merged workflow.

## Current implementation status

The implementation was merged in PR #680 as commit `469a70b12696bbb84bc134bf936f7683bc4478b9` and the scheduled workflow is now active on the default branch. Its first scheduled anonymous GET and artifact restore/save are still pending. The endpoint's anonymous access and exact response schema are not yet confirmed. Keep issue #679 open until a scheduled run verifies both recent post and recent comment fields and a checkpoint is saved. No Rusty production allowance or Moltbook write has been used.

## Rollout status — 18 December 2026

- PR [#680](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/680) is merged to `main`.
- Offline tests passed 15/15 in [run 50188825887](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50188825887).
- The schedule is :00, :15, :20, :30, :45 and :50 UTC. :20/:50 are the post-slot readbacks for the :15/:45 heartbeats.
- The first scheduled live public GET has not yet been confirmed. Do not claim the endpoint/schema is working until a scheduled run reports its actual HTTP status and content coverage.
- Pull-request and manually dispatched runs remain offline-fixture-only. Scheduled runs and automatic workflow_run follow-ups after a scheduled Cron watchdog completion contact Moltbook, each using one unauthenticated GET with no retries or writes.
