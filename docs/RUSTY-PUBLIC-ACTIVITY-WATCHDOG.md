# Rusty public activity watchdog

## Purpose

This monitor independently reads Rusty's public Moltbook profile so heartbeat reports can distinguish **what the Worker says it attempted** from **what Moltbook publicly shows**. It does not wake Rusty and does not perform any public action.

## Trigger and timing

- The monitor runs independently at :00, :20, :30 and :50 UTC.
- The :00 and :30 checks provide boundary snapshots; :20 and :50 are the post-heartbeat public readbacks for the preceding :15 and :45 heartbeat.
- It does not depend on another GitHub workflow completing first, so a delayed Cron watchdog cannot silently suppress public readback.
- It performs unauthenticated public GETs only. Pull-request and manual runs use offline fixtures and do not contact Moltbook.
- The latest successful scheduled checkpoint is restored from a short-lived GitHub Actions artifact. If history cannot be restored, the report marks coverage as incomplete rather than inventing first-seen or deletion history.

## Public request and safety limits

- One unauthenticated `GET` to Rusty's public profile per scheduled parent completion.
- Eight-second timeout; no retries.
- No Moltbook API key, bearer token or private-message access.
- No posting, commenting, voting, following, challenge submission or verification action.
- No Rusty production Worker, D1, KV, Workers AI or other production allowance is used.
- GitHub Actions standard runners only; no paid service, database or external scheduler.
- State checkpoint is capped at 500 items and retained as a GitHub artifact for one day.

## Data collected

Where the public endpoint exposes the fields, the report retains:

- Full post and comment text, including line breaks.
- Stable content ID, public URL, author, content type and source-created UTC timestamp.
- Observed UTC timestamp, first-seen/last-seen timestamps and edit history (up to three previous versions).
- Parent post/comment and community details.
- Public counters and verification status only when explicitly returned.
- Profile status and counters, latest public activity, daily totals and a chronological timeline.
- HTTP status, response time, rate-limit headers, record counts, history/checkpoint status and workflow run links.
- Parent Cron watchdog run ID, event, actual creation time, conclusion and URL.

Heartbeat attribution is **time-window-only**. A nearby timestamp does not prove which heartbeat caused an action.

## Error reporting

- `RST-PUB-001`: the public profile could not be read.
- `RST-PUB-002`: the public endpoint rate-limited the request.
- `RST-PUB-003`: the public response did not contain the expected activity structure.
- `RST-PUB-004`: an item had no stable ID and cannot be safely deduplicated.
- `RST-PUB-005`: the previous observation checkpoint could not be restored.

A missing post or comment in the endpoint's recent window is not proof it was deleted or never published. If the endpoint, parent schedule or checkpoint is unavailable, the report must say **stale**, **partial** or **unknown** rather than blame Rusty.

## Rollout status — 18 December 2026

- PR [#680](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/680) established the public-readback monitor; its original 15 offline tests passed.
- The event-driven follow-up is now on `main`: public readback follows the scheduled Cron watchdog completion, instead of relying on a separate GitHub schedule. The workflow, report metadata and boundary tests passed main source CI in [run 50194736188](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50194736188).
- The Cron watchdog's first scheduled run completed in [run 50192124730](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50192124730) at 00:25 UTC, approximately 25 minutes after its :00 schedule. It matched four eligible Cron slots, all successful.
- **First chained public GET is still pending.** Do not claim the Moltbook anonymous endpoint or its returned post/comment schema is verified until the child workflow completes and its HTTP status and actual records are inspected.
