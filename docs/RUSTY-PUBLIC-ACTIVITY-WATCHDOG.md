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

## Current rollout status — 18 December 2026

- PR [#690](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/690) merged the direct scheduled-readback implementation. The live collector is scheduled directly at **:20 and :50 UTC** on the default `main` branch; it no longer depends on a `workflow_run` hand-off from the Cron watchdog.
- The live collection job runs only for the `schedule` event. Pull-request and manually dispatched runs execute offline fixtures only and do not contact Moltbook.
- The workflow performs one unauthenticated public-profile GET per scheduled run, with an eight-second timeout and no retries. It does not use Moltbook credentials, private inbox access, challenge submissions, or public writes, and it does not consume Rusty's production Worker, D1, KV or Workers AI allowances.
- The independent Cron wake watchdog remains scheduled at :00/:30 UTC. Its latest successful scheduled run [50201526323](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50201526323) completed at 01:29 UTC and confirmed four eligible natural Cron invocations. This is wake evidence only, not proof of heartbeat completion or public visibility.
- **First scheduled public activity readback is still pending.** The Actions history currently contains no `schedule` run for this public-watchdog workflow. Therefore the anonymous endpoint access, response schema, checkpoint restore/save, and actual post/comment coverage have not yet been live-confirmed.
- When the first scheduled run occurs, inspect its HTTP status, `checkedAt`, returned post/comment records, checkpoint status and artifact. If delayed, rate-limited, malformed or absent, report stale/partial/unknown using the actual observation time; do not infer that Rusty failed to publish.
- The earlier `workflow_run` hand-off failure is historical and superseded by the direct schedule. Do not describe the public monitor as triggered by the Cron watchdog.
