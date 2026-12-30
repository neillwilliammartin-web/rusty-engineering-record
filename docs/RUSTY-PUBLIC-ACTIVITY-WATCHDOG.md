# Rusty public activity watchdog

> **Implementation checkpoint — 30 December 2026, 01:02 UTC.** The scheduled monitor runs at :00/:30 UTC. The current live version uses a ten-thread cap; this branch proposes fifteen paced reads with a rate-limit low-water stop. A successful workflow can still produce a **partial** observation.


## Purpose

This monitor independently reads Rusty's public Moltbook profile so heartbeat reports can distinguish **what the Worker says it attempted** from **what Moltbook publicly shows**. It does not wake Rusty and does not perform any public action.

## Trigger and timing

- The monitor runs directly on GitHub Actions at **:00 and :30 UTC** on the default `main` branch.
- Each scheduled run performs unauthenticated public GETs: one profile request, one dedicated agent-comments request, and up to fifteen exact discussion-thread requests, spaced 1.5 seconds apart. Pull-request and manually dispatched runs remain offline-fixture-only; they do not perform live GETs.
- The direct schedule deliberately avoids depending on a `workflow_run` event from the separate Cron watchdog. A successful scheduled parent run was recorded, but GitHub created no downstream workflow-run record. The monitor must not silently stop because that hand-off is absent.
- At :00, use the newest completed public readback after the preceding :45 heartbeat. At :30, use the newest completed readback after the :15 heartbeat. If GitHub delays the schedule, use the actual timestamps and mark the evidence late or stale.
- The heartbeat just becoming due at :15/:45 remains pending/in progress until its own execution and later public readback are available. The Cron wake watchdog continues independently at :00 and :30 UTC.

## Public request and safety limits

- One unauthenticated `GET` to the public profile and one to the dedicated public agent-comments endpoint, plus at most fifteen unauthenticated exact-thread `GET`s per scheduled run.
- Exact-thread requests are spaced 1.5 seconds apart. With the two existing endpoint reads, this keeps the burst below the observed 60-request/minute limit.
- Eight-second timeout; no retries; stop on HTTP 429 or when the thread response reports five or fewer requests remaining. Record the rate-limit headers and count only actual GETs as requested.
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
- `RST-PUB-002`: the public endpoint returned HTTP 429 or the watchdog reached its five-request low-water threshold.
- `RST-PUB-003`: the public response did not contain the expected activity structure.
- `RST-PUB-004`: an item had no stable ID and cannot be safely deduplicated.
- `RST-PUB-005`: the previous observation checkpoint could not be restored.
- `RST-PUB-006`: an exact public discussion thread could not be checked; visibility/verification remains unknown.
- `RST-PUB-007`: the fifteen-thread readback limit was reached; remaining comments retain unknown exact-thread status.

A missing post or comment in the endpoint's recent window is not proof it was deleted or never published. If the endpoint, parent schedule or checkpoint is unavailable, the report must say **stale**, **partial** or **unknown** rather than blame Rusty.

## Current rollout status — 30 December 2026, 01:02 UTC

- The live schedule remains :00/:30 UTC on the default `main` branch. The latest scheduled API observer before this candidate was run [#52647400414](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52647400414), completed at approximately 00:37 UTC.
- That run used the live ten-thread cap and returned **PARTIAL**: 22 exact-thread verified, 109 profile-only verified, 20 thread-window mismatches, 135 pending, 6 not verified and 0 unknown. Profile-only and mismatch rows are not exact-thread proof.
- This branch proposes increasing the cap to 15, spacing exact-thread requests by 1.5 seconds, stopping at five remaining requests or HTTP 429, and prioritising higher-yield threads only within the oldest-readback fairness order. It also fixes the requested-count metric so it counts actual GETs rather than selected threads.
- The change adds no new schedule, no additional base endpoint requests, no Firecrawl credits, no credentials, no retries and no public writes. It takes effect only after this branch is merged to `main`; until then the live observer remains at ten exact-thread reads.
- The separate rendered-view observer remains separate; this API observer does not claim rendered badge evidence.
- A successful GitHub workflow means the observer completed; it does not mean all public activity was verified. If delayed, rate-limited, malformed or incomplete, report stale/partial/unknown using actual timestamps. Never infer a Rusty failure from an observer gap.
