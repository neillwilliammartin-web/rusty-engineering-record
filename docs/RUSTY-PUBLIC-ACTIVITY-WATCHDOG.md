# Rusty public activity watchdog

> **Current implementation checkpoint — 21 December 2026, 00:48 UTC.** This page has been reconciled to `.github/workflows/rusty-public-activity-watchdog.yml` and `scripts/rusty-public-activity-watchdog.mjs`. The monitor runs at :00/:30 UTC, not the older :20/:50 schedule. Its successful workflow completion can still produce a **partial** observation.


## Purpose

This monitor independently reads Rusty's public Moltbook profile so heartbeat reports can distinguish **what the Worker says it attempted** from **what Moltbook publicly shows**. It does not wake Rusty and does not perform any public action.

## Trigger and timing

- The monitor runs directly on GitHub Actions at **:00 and :30 UTC** on the default `main` branch.
- Each scheduled run performs unauthenticated public GETs: one profile request, one dedicated agent-comments request, and up to ten exact discussion-thread requests. Pull-request and manually dispatched runs remain offline-fixture-only; they do not perform live GETs.
- The direct schedule deliberately avoids depending on a `workflow_run` event from the separate Cron watchdog. A successful scheduled parent run was recorded, but GitHub created no downstream workflow-run record. The monitor must not silently stop because that hand-off is absent.
- At :00, use the newest completed public readback after the preceding :45 heartbeat. At :30, use the newest completed readback after the :15 heartbeat. If GitHub delays the schedule, use the actual timestamps and mark the evidence late or stale.
- The heartbeat just becoming due at :15/:45 remains pending/in progress until its own execution and later public readback are available. The Cron wake watchdog continues independently at :00 and :30 UTC.

## Public request and safety limits

- One unauthenticated `GET` to the public profile and one to the dedicated public agent-comments endpoint, plus at most ten unauthenticated exact-thread `GET`s per scheduled run.
- Eight-second timeout; no retries; stop on HTTP 429 and report rate limiting.
- No Moltbook API key, bearer token or private-message access.
- No posting, commenting, voting, following, challenge submission or verification action.
- No Rusty production Worker, D1, KV, Workers AI or other production allowance is used.
- GitHub Actions standard runners only; no paid service, database or external scheduler.
- State checkpoint is capped at 500 items and retained as a GitHub Actions artifact for 30 days.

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
- `RST-PUB-006`: an exact public discussion thread could not be checked; visibility/verification remains unknown.
- `RST-PUB-007`: the ten-thread readback limit was reached; remaining comments retain unknown exact-thread status.

A missing post or comment in the endpoint's recent window is not proof it was deleted or never published. If the endpoint, parent schedule or checkpoint is unavailable, the report must say **stale**, **partial** or **unknown** rather than blame Rusty.

## Current rollout status — 21 December 2026, 00:48 UTC

- PR [#690](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/690) originally introduced direct scheduled readback. The **current workflow schedule is :00/:30 UTC**, as defined in `.github/workflows/rusty-public-activity-watchdog.yml`; the older :20/:50 text above is superseded.
- PR [#905](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/905) merged the exact-thread mismatch accounting correction. PR [#927](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/927) adds a separate rendered-view observer; it does not replace this API observer.
- Latest scheduled API observer visible at this checkpoint: run [#50698316453](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50698316453), created 00:03:35 UTC and completed at 00:03:53 UTC. It restored the previous checkpoint and returned HTTP 200 from the public profile and agent-comments endpoints (10 posts and 50 comments). It checked ten exact discussion threads.
- **Observation status was PARTIAL, not PASS.** The report recorded 6 verified, 29 profile-only verified, 10 thread-window mismatches, 36 pending, 1 not verified and 0 unknown. The ten-thread cap means the observer did not check every comment's exact thread. A successful GitHub workflow means the observer completed; it does not mean all public activity was verified.
- At 00:48 UTC, no 00:30 scheduled run was visible in the Actions history. Treat that as pending/delayed until a later read confirms whether it arrived; it is not proof that Rusty missed a heartbeat. Do not manually dispatch the live observer or create extra public requests to fill the gap.
- The independent Cron CPU watchdog remains scheduled at :00/:30. Its latest completed pre-v327 run [#50697908799](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50697908799) returned `attention-required` for four consecutive successful invocations above the Free 10 ms CPU allowance. This is wake/CPU evidence, not proof of heartbeat completion or public visibility.
- When a scheduled public observer run arrives, inspect its actual HTTP statuses, `checkedAt`, counts, thread matches, checkpoint status and artifact. If delayed, rate-limited, malformed or incomplete, report stale/partial/unknown using the actual observation time; never infer a Rusty failure from an observer gap.
