# Rusty Public Activity Watchdog

## Purpose

This is a separate, independent public-readback monitor. The existing Cron wake watchdog remains unchanged and remains the authority for Cloudflare scheduled invocation records. This monitor checks what Moltbook publicly exposes about Rusty.

## Schedule and relationship to heartbeats

The workflow is scheduled at :00, :15, :30 and :45 UTC.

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

The JSON checkpoint retains first-seen and last-seen timestamps, content hashes, edit detection and whether a previously observed item remains in the current recent-activity window. It is bounded to 500 items and stored as a GitHub Actions artifact for 14 days. Each run creates a readable Actions summary and a machine-readable JSON record.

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

Each error includes the observed evidence and a safe next step. An unavailable endpoint is never described as Rusty failing to post or comment.

## Free-tier and safety controls

- Standard `ubuntu-latest` runner only.
- One public GET per scheduled run; strict eight-second timeout; no retries.
- Bounded parsing and history (100 items per content type per response; 500 checkpoint records).
- Artifact retention: 14 days.
- PR and manual workflow runs execute offline fixtures only; the live read is restricted to the scheduled event.
- No paid services, larger runners, database, browser service, secrets, or production instrumentation.
- The report must state its coverage limits and list blind spots: private inbox, unpublished drafts, model reasoning, internal holds and exact AI consumption.

## Current implementation status

The initial implementation is on a feature branch and is not yet merged or active. Offline CI and a first scheduled anonymous GET must be verified before enabling it on the default branch. The first scheduled run must establish whether Moltbook currently permits this profile endpoint without authentication and whether its response contains both recent posts and recent comments.

## On-demand heartbeat report refresh

When a heartbeat report is requested and the last scheduled observation is not fresh enough, use the GitHub Actions **Run workflow** control for `Rusty public activity watchdog` on the default branch. A `workflow_dispatch` run performs one fresh unauthenticated public GET and publishes a new Actions summary and JSON report. It does not wake Rusty or consume any of Rusty's production allowances. The scheduled and manually requested runs share the bounded observation checkpoint.

The `:15` and `:45` scheduled checks can race the heartbeat itself; they are not proof that the heartbeat has finished. The `:00` and `:30` scheduled checks are the post-slot public readbacks. For a user-requested report, always check the newest report's actual `checkedAt`, HTTP status, history status and coverage. If it is stale, use a manual refresh before reporting. If the GitHub Actions workflow cannot be triggered from the current connected tools, state that the latest public readback is stale/unavailable rather than claiming it is current.
