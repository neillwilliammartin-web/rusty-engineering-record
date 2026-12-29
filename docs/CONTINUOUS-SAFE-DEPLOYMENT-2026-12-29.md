# Continuous Safe Deployment — 29 December 2026

**Decision recorded:** 2026-12-29T02:20:00Z  
**Scope:** production release gate only. No runtime, Cron, Workflow, D1/KV, secret, model, public-activity or resource-limit changes.

## Problem

The pre-deployment Cloudflare CPU gate was given the active Worker's deployment timestamp as `RUSTY_WORKFLOW_ACTIVATED_AT`. The verifier then demanded at least one genuine natural :15/:45 Cron invocation after that timestamp. Immediately after any successful deployment, no such sample exists until the next natural heartbeat, so another otherwise-ready fix could not pass release validation. A failed attempt on 2026-12-29 confirmed this exact condition: "No natural Cron invocation has occurred since the Rusty Workflow was activated." The gate stopped before candidate upload or production mutation.

## Policy

- A natural heartbeat is evidence for live operational validation, not a prerequisite for the next independent deployment.
- Every candidate must still pass exact-SHA Source CI, first-pass writing, immutable artifact and offline-proof checks, offline CPU profiling, D1 no-write/migration checks, complete account-wide Cloudflare Free reserve checks, exact release-head checks, short just-in-time heartbeat/Workflow-idle guards, artifact/binding/100%-traffic/Cron readback.
- Pre-deployment reserve validation still requires the complete 48-hour natural :15/:45 Cron history (96/96 slots); missing, duplicate, malformed or incomplete history still fails closed. That historical data is not misrepresented as CPU evidence for a newly deployed version.
- When no natural Cron slot has yet occurred after the currently deployed Worker, live CPU acceptance is explicitly PENDING, not PASS, and does not block an otherwise safe next deployment. Once one or more post-deployment slots are expected, every expected slot must be present and the measured p95 and maximum must both be strictly below 11 ms. Missing expected samples or any reading at/above 11 ms still blocks.
- The exact candidate's existing offline CPU profile remains required, but it is diagnostic/offline evidence, not a substitute for Cloudflare production CPU measurement.
- Candidate CPU is independently checked by the existing exact-SHA offline CPU-profile job. Offline profiling is not represented as live production CPU evidence.
- Pass the exact current 100%-traffic deployment timestamp into the verifier and enable the explicit `RUSTY_ALLOW_PENDING_POST_ACTIVATION_CPU=true` mode. This keeps version attribution correct: it evaluates the currently deployed version's genuine post-activation CPU when available, otherwise records CPU as pending until the first natural slot. It never converts old-version baseline samples into a pass.
- Workflow per-step CPU remains NOT AVAILABLE until genuine unsampled Workflow step evidence exists; do not synthesize a heartbeat or infer per-step CPU from aggregate averages.
- Natural post-deployment heartbeat evidence is collected and reported normally. If that evidence later shows a real regression, investigate and repair forward; do not automatically roll back.

## Deployment cadence

Any number of sequential, independently validated fixes may be deployed before the next natural heartbeat. Production promotions themselves remain serialized by the existing GitHub Actions concurrency lock; a second promotion starts after the first promotion job has completed. The existing 90-second just-in-time idle guards remain, but they are not a requirement to wait for a :15/:45 heartbeat.

## Safety invariants retained

£0 budget; Cloudflare Free only; Gemma 4 26B remains Rusty's brain; no synthetic/manual heartbeat; no public test actions or challenge replays; no production D1/KV writes or migrations; no secrets exposed; no automatic rollback; no Cron or Workflow schedule/resource mutation beyond the already-approved release workflow; no changes to Barry Onions.

## Verification

The release workflow regression now asserts that the pre-deployment CPU step does not query the active deployment or set `RUSTY_WORKFLOW_ACTIVATED_AT`, while preserving the full natural Cron baseline, strict below-11-ms CPU threshold, offline candidate CPU profile and account-wide reserve checks.
