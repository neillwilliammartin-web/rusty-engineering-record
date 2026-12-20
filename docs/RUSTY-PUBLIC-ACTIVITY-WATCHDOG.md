# Rusty public activity watchdog

## Purpose

This monitor independently reads Rusty's public Moltbook profile so heartbeat reports can distinguish **what the Worker says it attempted** from **what Moltbook publicly shows**. It does not wake Rusty and does not perform any public action.

## Trigger and timing

- The monitor runs directly on GitHub Actions at **:20 and :50 UTC** on the default `main` branch.
- Each scheduled run performs one public read. Pull-request and manually dispatched runs remain offline-fixture-only; they do not perform a live GET.
- The direct schedule deliberately avoids depending on a `workflow_run` event from the separate Cron watchdog. A successful scheduled parent run was recorded, but GitHub created no downstream workflow-run record. The monitor must not silently stop because that hand-off is absent.
- At a :20 report, use the newest completed public readback after the :15 heartbeat. At :50, use the newest completed readback after the :45 heartbeat. If GitHub delays the schedule, use the actual timestamps and mark the evidence late or stale.
- The heartbeat just becoming due at :15/:45 remains pending/in progress until its own execution and later public readback are available. The Cron wake watchdog continues independently at :00 and :30 UTC.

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
- HTTP status, response time, rate-limit headers, record counts, history/checkpoint status and the public-readback workflow run link.
- Scheduled trigger time and actual observation time; Cron wake evidence remains in the separate Cron watchdog report.

Heartbeat attribution is **time-window-only**. A nearby timestamp does not prove which heartbeat caused an action.

## Error reporting

- `RST-PUB-001`: the public profile could not be read.
- `RST-PUB-002`: the public endpoint rate-limited the request.
- `RST-PUB-003`: the public response did not contain the expected activity structure.
- `RST-PUB-004`: an item had no stable ID and cannot be safely deduplicated.
- `RST-PUB-005`: the previous observation checkpoint could not be restored.

A missing post or comment in the endpoint's recent window is not proof it was deleted or never published. If the endpoint, parent schedule or checkpoint is unavailable, the report must say **stale**, **partial** or **unknown** rather than blame Rusty.

## Rollout status — 18 December 2026

- PR [#680](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/680) established the public-readback monitor and its original 15 offline tests passed.
- The first scheduled Cron watchdog run completed successfully in [run 50192124730](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50192124730). It found four eligible Rusty Cron slots and all four were successful. This verifies scheduled wakes only, not public posts or comments.
- The attempted `workflow_run` hand-off produced no downstream run, despite the successful scheduled parent. PR [#690](https://github.com/neillwilliammartin-web/pull/690) replaced it with the direct :20/:50 schedule and was merged to `main` at 01:05 UTC on 18 December 2026 (merge commit `4485b71`).
- The consolidated release candidate in PR [#688](https://github.com/neillwilliammartin-web/pull/688) also contains the direct-schedule workflow and its offline tests. The first scheduled anonymous Moltbook GET and its returned post/comment coverage remain unverified; do not report public readback as operational until a scheduled run's HTTP response, coverage and checkpoint persistence are inspected.


## Cross-snapshot aggregate engagement

The release candidate now compares follower/following/karma/post/comment counters and per-item upvote/downvote/score/comment counters only when a previous successful checkpoint was restored and the current public profile plus dedicated agent-comments snapshot are complete.

Public snapshot completeness is assessed separately from exact post/thread verification. Reaching the bounded post or thread readback limit, or an individual exact-thread check being unavailable, leaves verification coverage **PARTIAL** but does not by itself suppress valid aggregate counter comparisons. Exact verification remains separately labelled and is never inferred from aggregate counters.

Missing metrics are **NOT AVAILABLE**, never zero. Aggregate vote changes are not voter identities. This feature remains a release candidate until exact-head checks and the normal release gates pass.
