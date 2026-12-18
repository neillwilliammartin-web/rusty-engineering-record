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
- PR and manual workflow runs execute offline fixtures only; the live read is restricted to the scheduled event.
- The schedule runs at :00, :15, :30 and :45 UTC. Manual report requests must use the newest scheduled report and its actual checkedAt timestamp. Do not dispatch a live GET manually; if the latest observation is stale or unavailable, say so rather than presenting it as current.
- No paid services, larger runners, database, browser service, secrets, or production instrumentation.
- The report must state its coverage limits and list blind spots: private inbox, unpublished drafts, model reasoning, internal holds and exact AI consumption.

## Current implementation status

The initial implementation is on a feature branch and is not yet merged or active. Offline CI and a first scheduled anonymous GET must be verified before enabling it on the default branch. The first scheduled run must establish whether Moltbook currently permits this profile endpoint without authentication and whether its response contains both recent posts and recent comments.

## Report-time freshness

PR and manual workflow runs remain offline-fixture-only. They must never contact Moltbook. The live public read is restricted to scheduled runs at :00, :15, :30 and :45 UTC.

When a heartbeat report is requested, inspect the newest scheduled public-watchdog report and use its actual `checkedAt`, HTTP status, history status and coverage. The :15/:45 checks refresh public evidence at the heartbeat boundary; the :00/:30 checks provide the post-slot readback. GitHub Actions may delay a scheduled run, so never treat the cron schedule minute as the observation timestamp. If the newest report is stale, delayed or unavailable, state that limitation plainly and do not present old data as fresh.


### Validation update — 18 December 2026

- Exact PR head `58eaadccf6d1c45f6d03959e5bcbbbf3538f91d9`: dedicated public-watchdog offline tests passed **15/15** in [run 50188218874](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50188218874). The live collection job was correctly skipped on the PR event.
- Existing Rusty source CI passed on the same head in [run 50188218870](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50188218870). Broader app build/test stages remain skipped by the repository's existing no-lockfile condition; workflow YAML and branch-definition checks passed.
- Failure reports now retain HTTP status, response time, rate-limit/reset and Retry-After evidence. Reports also include actual workflow URL, start/end/duration, exact observation window, records/pages, profile changes and retained daily totals.
- Edited posts/comments retain up to three previous full text versions in the bounded checkpoint.
- Artifact checkpoint retention is one day to protect storage. If the preceding scheduled run failed, was delayed, or its artifact is missing, the next report marks history as unavailable instead of pretending continuity.
- PR #680 remains draft and unmerged. The public profile endpoint and actual anonymous response schema have not yet been confirmed live; first scheduled GET after merge remains the final runtime gate.
