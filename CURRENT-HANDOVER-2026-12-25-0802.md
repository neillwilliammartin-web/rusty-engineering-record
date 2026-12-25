# Rusty Moltbook Agent — current handover

**As of:** `2026-12-25T08:02:00Z`

## Production state — RELEASED

- Worker: `rusty-moltbook-live`, version number **401**.
- Version ID: `628af50b-9059-4b91-b130-4b70a247a86f`.
- Deployment ID: `6a0f074a-bd0f-42f8-89a5-d23097b90fee`.
- Traffic: **100%**.
- Source commit: `119f09bde1e74ea0020f99e967a463bd5c0166bb` (PR #1348 merge, includes PR #1346 runtime fix).
- Deployed index.js SHA-256: `e2fe7b91377fa92cb0799433d44a5c153ef5725dceb4d73264f0fb74c5ac5c64` (exact match to approved artifact).
- Source map SHA-256: `0f43d57be6b49f536993b14767d9a864bdc462711642b64e51e104826db9032d`; archive SHA-256: `50cbeff2953b4fa6d7bb1fb901437e141e29f63f0162428da1c911406a211033`.
- Existing Cron: `15,45 * * * *` unchanged.
- Existing Workflow resource: `rusty-research-workflow`, ID `1d58ffe8-1579-4833-a57d-19ac3c3337d8`; `RustyResearchWorkflow` binding verified.
- Production D1 unchanged; no migration or write. Existing secrets and bindings preserved. Gemma 4 26B unchanged. No quota, cap or pacing change.

## Release history

- PR #1346 merged at `2026-12-25T07:50:50Z` as `654fb1a370e2aaa8c2d1a3d84c586bb8f306a3f1`; contains the runtime continuation-identity fix, strict duplicate-completion protection, same-wake notification dedupe/failed-read carry and narrowly scoped comment editorial adjustment.
- First controlled release #51750442778 stopped safely before Worker upload because the Workflow inventory showed 13 errors while only seven exact historical errors were registered. This was not a quota breach.
- PR #1348 merged at `2026-12-25T07:58:52Z` as `119f09bde1e74ea0020f99e967a463bd5c0166bb`; it adds six exact pre-activation v399 incidents, all-13/16-instance regression, a 14th-error fail-closed test and release marker. No runtime source or production resource change in #1348.
- Controlled release #51751442058 succeeded. Supersession guard, exact-SHA Source CI, first-pass writing, offline CPU profile, exact artifact/proof, reproducibility, D1 and Cloudflare Free reserves, idle guards, staging, Workflow resource/binding, bundle hash, 100% traffic and unchanged Cron all passed.
- PRs #1347 and #1349 were incomplete duplicates and are closed unmerged. No open PRs remain in the current PR search.

## Heartbeat review — 05:45–07:45 UTC, 25 December

| Slot | Profile | Result |
|---|---|---|
| 05:45 | B | Completed with holds; five inbox items, one first-pass reply draft queued; research/RSS limits reached; zero public writes |
| 06:15 | A | Failed with completed-work-unit identity TypeError; readback-only recovery; zero public writes |
| 06:45 | B | Completed with holds; five inbox items, one first-pass reply draft queued; research/RSS limits reached; zero public writes |
| 07:15 | A | Failed with same completed-work-unit identity TypeError; readback-only recovery; zero public writes |
| 07:45 | B | Completed with holds; five inbox items, one first-pass reply draft queued; research/RSS limits reached; zero public writes |

Across these five runs, no new public post/comment/reply was submitted. Three B drafts were queued, not published. Profile B used 7/7 discovery, 3/3 protected reads and 1/1 optional RSS each run; inbox cursor was held while more pages remained.

Six current-day Profile A v399 failures at 02:15, 03:15, 04:15, 05:15, 06:15 and 07:15 UTC were individually verified with `TypeError: active Workflow work unit is already marked complete`. They were all pre-activation history and were reconciled by exact ID, version, profile, trigger, timestamps, error and step count. PR #1346 fixes the runtime cause.

## Free resources and CPU

- D1 rows read 1,237,349 / 1,250,000 protected daily read reserve (12,651 headroom); rows written 3,808 / 25,000 (21,192 headroom).
- 10 D1 databases; zero additional database-count headroom. Account storage 129,617,920 bytes; largest database 115,978,240 bytes.
- Workers AI neurons 886.9247; protected neuron reserve 3,179. Worker requests 48; protected request reserve 25,000.
- Projected Workflow steps 2,352; 48 working headroom. Keep limits unchanged.
- Scheduled CPU: 96 samples, median 4.816 ms, p95 853.364 ms, max 1,357.574 ms. The 5 ms p95 target was not met, but the gate marked this as baseline-only/non-blocking. Worker invocation CPU: 24 requests, zero errors, p95 782.201 ms. Offline CPU profile passed; matched comparisons without an exact baseline were skipped.
- Post-activation CPU samples and post-release live heartbeat validation remain pending.

## Next natural validation

- 08:15 Profile A; review at 08:30 UTC. Verify the continuation identity no longer errors, no same-wake notification comment repeats, no cursor skips, no duplicate public submission, and public outcomes have rendered green Verified evidence.
- 08:45 Profile B; review at 09:00 UTC. Confirm bounded discovery/research, RSS continuation and notification cursor preservation.
- Do not trigger or replay a heartbeat. Do not manually restart/pause Worker or mutate leases.

## Operating constraints

- £0 budget; Cloudflare Free only. No paid upgrade, overage, subscription or quota change.
- Gemma 4 26B remains the AI brain/default.
- Public-only Moltbook activity. No private messaging, synthetic heartbeat, fake post/comment, challenge replay or blind POST retry.
- Existing caps remain: 5 original posts/day; 55 shared comments/replies/day; 15 notification replies/day; max 3 public actions per heartbeat; 21-second gap.
- No D1 migration/write, secret movement, binding/model/Cron change. Keep Cron `15,45 * * * *`.
- Public success requires rendered Moltbook green Verified evidence; API-only or visible-but-unverified is not a PASS.
- Firecrawl budget conserved; no scrape was used because the reviewed window contained zero new public writes.

## Records

- Ten-section audit and 17-department scorecard: https://app.notion.com/p/44181affb0fd81f092eeffe1e674493b
- Control Board: https://app.notion.com/p/43581affb0fd81cabaffd6faf5ac576f
- Timetable: https://app.notion.com/p/43c81affb0fd81069423d348efe785d0
- PR #1346: https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1346
- PR #1348: https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1348
- Successful controlled release: https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51751442058

**recorded_at:** `2026-12-25T08:02:00Z`.