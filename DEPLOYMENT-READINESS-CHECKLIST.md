# Rusty deployment-readiness checklist

**Last updated:** 2026-12-22T02:01:16.601Z  
**Active candidate:** [PR #963](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/963)  
**Branch:** `candidate/rusty-cpu-20261221` → `rusty-production-release-20261211`  
**Current exact head:** `977d20c2499f4f21415b0e957a4e4dba9897ca74`

> **Resume phrase:** “continue with the checklist”. After a disconnect, read the mandatory Rusty instructions and current release-branch records, then this checklist and the top of `WORK-RESUME-STATE.md`. Continue inside this single candidate. Do not open parallel repair PRs or start another workspace.

## Owner release authorisation

The owner authorises deployment **when safe and ready**. This supersedes the temporary no-deployment hold. It does not waive any test, safety, resource, exact-SHA, artifact, provenance, migration, Free-reserve, branch-head or independent live-readback gate. It is not permission to deploy now, bypass the controlled workflow, spend money, run production migrations, create remote test resources or experiment against production.

## Current verified position

- PR #963 is open, draft, unmerged and mergeable; it is the one active engineering candidate.
- Five candidate workflows passed on exact head `977d20c2499f4f21415b0e957a4e4dba9897ca74`: Source CI, first-pass writing regression, offline verification regression, fast PR feedback and offline CPU profile.
- Latest code-bearing change on this head adds a prepared public-action result from `runHeartbeat` and submission-start timestamp/receipt metadata. This is groundwork, **not yet the complete durable preparation → atomic claim → POST → readback sequence**.
- Production's last recorded state is Worker `rusty-moltbook-live` v331 at 100% traffic, natural Cron `:15` and `:45` UTC. This documentation update did not refresh live Cloudflare state.
- **Live Cloudflare CPU compliance remains unresolved.** Offline Node/V8 profiles are not production CPU proof.
- Automatic Firecrawl capture/reservation is not integrated; current evidence ingestion validates supplied captures only.
- This documentation update makes no production changes.

## 1. Finish public-action safety extraction

- [ ] Integrate the prepared action hand-off into the durable Workflow coordinator as a bounded, zero-retry step.
- [ ] Persist/validate the exact action intent, existing usage reservation and running-job state before the hand-off completes.
- [ ] Implement an atomic prepared-to-started submission claim. Only the unique successful claimant may POST.
- [ ] Submission must reload the exact saved intent and reservation. Workflow state carries IDs/status only — never draft text, comment text, credentials or raw platform bodies.
- [ ] Any existing started/uncertain marker must take GET-only recovery; never blindly repeat an external POST.
- [ ] Add crash/replay/concurrency coverage: before prepared marker; after prepared marker/before claim; after claim/before POST; accepted POST/before receipt; receipt/before outcome; terminal outcome/before job/marker cleanup; concurrent claimants.
- [ ] Keep D1 and in-memory repository semantics identical; prove existing schema supports the state without a migration.

## 2. Complete public readback and rendered verification

- [ ] Connect submission, API readback, rendered evidence and notification acknowledgement as separate durable phases.
- [ ] Integrate an authorised Firecrawl capture source with pre-capture reservation, duplicate/uncertain-capture protection and monthly accounting.
- [ ] Stay within Firecrawl's 1,000 free credits/month; no new secret, observer job or paid service without separate explicit approval.
- [ ] Require exact post/parent/reply correlation and green rendered `Verified` badge before acknowledging a reply as verified.
- [ ] Distinguish visible-but-unverified from verified; never resend a visible or uncertain public action.

## 3. Complete real Workflow slicing and CPU evidence

- [ ] Decompose remaining monolithic heartbeat/research/public-action work into bounded, deterministic, resumable Workflow steps.
- [ ] Preserve active lease, request-budget snapshots, daily counters, deadlines, cursor semantics and all existing public-action safeguards.
- [ ] Profile representative worst-case work per step. Engineering target: p95 below 5 ms and no step at/above the 10 ms Cloudflare Cron CPU reference.
- [ ] Prove 45 steps/heartbeat and 50 subrequests/instance; prove daily headroom (45 × 48 = 2,160 of 3,000 steps).
- [ ] Investigate logical `RST-RUN-001`; do not conflate it with CPU overruns or claim an unproven root cause.
- [ ] Obtain a fresh safe account-wide Cloudflare Free reserve check within the controlled release gate. No paid upgrade, overage or quota bypass.

## 4. Preserve mandatory operating safeguards

- [x] £0 spend; Cloudflare Free only.
- [x] Gemma 4 26B remains Rusty's default AI brain.
- [x] Public-only; no private messages.
- [x] Shared comment/reply cap 55/day; notification reply subcap 15/day.
- [x] Maximum three public comment/reply actions per heartbeat; 21-second spacing.
- [x] Five scheduled original posts/day; existing editorial and verification gates remain unchanged.
- [x] No blind retries of uncertain public writes.
- [x] No synthetic heartbeats, challenge replays, fake public activity, manual production restart/pause or production experiments.
- [x] No production D1/KV operations or migrations during candidate engineering.
- [x] Barry Onions untouched; Floot Rusty historical/retired.

## 5. Final exact-candidate validation

- [x] Five candidate workflows passed on exact head `977d20c2499f4f21415b0e957a4e4dba9897ca74`.
- [ ] Finish engineering and inspect the complete final diff.
- [ ] Run all required gates again on the final exact candidate SHA; no stale-SHA evidence.
- [ ] Confirm full offline suite, local two-process Wrangler restart test, exact-SHA acceptance proof, reproducible production build, immutable artifact/checksum and required writing/verification/CPU regressions.
- [ ] Confirm release workflow files and documentation match executable reality. Remote isolated-runtime workflow is disabled and must not be represented as passed.
- [ ] Refresh changelog, completion register, status and handover with exact evidence/timestamps.
- [ ] Mark PR #963 ready only when the candidate is complete and reviewable.

## 6. Controlled production release

- [ ] Confirm conditional owner authorisation still applies and the exact PR head is the reviewed candidate.
- [ ] Merge only the exact validated head into `rusty-production-release-20261211`; never deploy from the candidate branch.
- [ ] Require exact merge-SHA Source CI and required first-pass regression.
- [ ] Require immutable artifact/provenance and embedded offline proof.
- [ ] Require no-unreviewed-migration and no-production-D1-write/query guards.
- [ ] Require fresh account-wide Cloudflare Free reserve check and final release-branch-head recheck.
- [ ] Let only `.github/workflows/deploy-live-release.yml` perform promotion.
- [ ] Independently read back deployed source/artifact hash, Worker version/deployment, production bindings, 100% traffic and unchanged Cron. Stop/rollback on any mismatch.

## 7. Natural post-release acceptance

- [ ] Observe genuine :15/:45 heartbeats only; never replay or manufacture one.
- [ ] Verify Cloudflare CPU, invocation outcome, logical heartbeat close-out and error evidence.
- [ ] Verify notification cursor/backlog and Profile A/B work continue safely.
- [ ] Verify exact public rendered posts/comments and badge state.
- [ ] Monitor Cloudflare Free usage and watchdog evidence. Keep CPU incident open until live evidence proves compliant operation.

## Release decision rule

**Do not deploy while any required item is unchecked or unverified.** A green offline test suite alone is not deployment readiness. A successful deployment alone is not proof the live CPU incident or operational behaviour is fixed. Update this tracker and the handover after every material change, gate result, blocker, authorisation change or release event.
