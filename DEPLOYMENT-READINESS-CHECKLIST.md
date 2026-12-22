# Rusty deployment-readiness checklist

**Last updated:** 2026-12-22T02:01:16.601Z  
**Active candidate:** [PR #963](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/963)  
**Branch:** `candidate/rusty-cpu-20261221` → `rusty-production-release-20261211`  
**Current exact head:** `977d20c2499f4f21415b0e957a4e4dba9897ca74`

> **Resume phrase:** “continue with the checklist”. After a disconnect, read the mandatory Rusty instructions and current release-branch records, then this checklist and the top of `WORK-RESUME-STATE.md`. Continue inside this single candidate. Do not open parallel repair PRs or start another workspace.

## Owner release authorisation

The owner authorises deployment **when safe and ready**. This supersedes the temporary no-deployment hold. It does not waive any test, safety, resource, exact-SHA, artifact, provenance, migration, Free-reserve, branch-head or independent live-readback gate. It is not permission to deploy now, bypass the controlled workflow, spend money, run production migrations, create remote test resources or experiment against production.

## Current verified position

- PR #963 is open, draft, unmerged and mergeable; it remains the only active engineering candidate.
- **Five required candidate workflows passed on exact executable-source SHA `15ed341a52a06475e5866e3ffc9fd5dc4ec649c9`:** Source CI `50954500921`, first-pass writing `50954500889`, offline verification `50954500892`, fast PR feedback `50954500967`, and offline CPU profile `50954501071`.
- Source CI passed **2,029/2,029 tests**, exact-SHA offline acceptance proof, production and isolated Wrangler dry-runs, byte-for-byte reproducible build, deployable-asset hashes and immutable candidate artifact.
- **Immutable candidate artifact:** GitHub artifact `17503578547`; ZIP SHA-256 `67959a2d94282e5beb54aeaa910a3d9a7729b47feec79a26030521d98ac681bd`; bundle TAR SHA-256 `b407cf0369736931c7155e864015936e2f13bdcb239fc6024874cda5fbb3cf88`; deployable `index.js` SHA-256 `d43d48cc4855adb78e2e68e393961bc2da34a1fcd8ffc24cb7f409c567d57185`; source map SHA-256 `0ffcef6fc420b93d1e31909bc5db77e1f4f895c718c133ffc83fede44413c94d`. Embedded proof confirms zero Workers AI calls, Cloudflare API calls, remote Worker deployments, remote D1/KV operations, public writes or external fetches.
- The public-action path now persists a prepared marker after the exact intent, running job and usage reservation are saved; D1 uses a compare-and-swap `prepared → started` claim with owner-job, outcome and reservation checks. Only the successful claimant can POST. Existing started/receipt-saved markers remain GET-only; orphaned running intents without a marker are deferred to a separate durable GET-only Workflow step and their exact pending usage reservation is conservatively retained/settled, including across UTC midnight. D1 and in-memory adapters have matching contracts and crash/replay/concurrency tests.
- The coordinator resumes a prepared marker after a lost Workflow checkpoint, reloads the exact saved intent/reservation and carries only bounded IDs/status in Workflow state. Deadline/no-send outcomes close a prepared marker without a POST.
- **Matched offline benchmarks:** writing scorer baseline 0.0825 ms/call versus candidate 0.0292 ms/call (**64.7% lower**, exact output equality); modern London-time conversion baseline 19.197 ms versus candidate 7.462 ms per 1,825 conversions (**61.1% lower**, exact result equality). The offline profile contains 37 Node/V8 test areas; none of these measurements proves Cloudflare CPU compliance.
- **Live CPU is still a release blocker.** A 48-hour Observability calculation over 100 sampled scheduled invocations returned p95/max CPU `1,113 ms`, average `669.8 ms`, and p95 wall time `145,971 ms`. Eight `RST-RUN-001` failures were returned for 21 December. One exact trace (`rusty-online-20261221191500000`) measured 829 ms CPU, 84,739 ms wall time and 404 spans; the trace did not expose the underlying caught exception, so the logical root cause remains unclassified. Offline Node/V8 profiles do not prove Cloudflare CPU compliance.
- Read-only production Worker settings confirm there is no Workflow binding and no `FIRECRAWL_API_KEY` secret binding. The production entrypoint remains `src/worker/index.js`; the Workflow worker remains an isolated alternate entrypoint. Automatic Firecrawl capture/reservation is not integrated; existing persistence validates supplied rendered captures only. No Firecrawl credit was used.
- The current controlled release workflow's resource reserve check is D1-specific, not a complete account-wide Cloudflare Free usage check. Production Workflow resource/binding, Firecrawl key/capture integration and full Free reserve proof remain outstanding.
- **No production deployment, Workflow resource/binding, secret change, migration, public write or Firecrawl credit use occurred.** £0 / Cloudflare Free and Gemma 4 26B constraints remain intact.

## 1. Finish public-action safety extraction

- [x] Integrate the prepared action hand-off into the durable Workflow coordinator as a bounded, zero-retry step.
- [x] Persist/validate the exact action intent, existing usage reservation and running-job state before the hand-off completes.
- [x] Implement an atomic prepared-to-started submission claim. Only the unique successful claimant may POST.
- [x] Submission reloads the exact saved intent and reservation. Workflow state carries IDs/status only — never draft text, comment text, credentials or raw platform bodies.
- [x] Any existing started/uncertain marker takes GET-only recovery; never blindly repeat an external POST.
- [x] Add crash/replay/concurrency coverage: before prepared marker; after prepared marker/before claim; after claim/before POST; accepted POST/before receipt; receipt/before outcome; terminal outcome/before job/marker cleanup; concurrent claimants.
- [x] Keep D1 and in-memory repository semantics identical; prove existing schema supports the state without a migration.

## 2. Complete public readback and rendered verification

- [x] Connect submission, API readback, rendered evidence and notification acknowledgement as separate durable phases.
- [ ] Integrate an authorised Firecrawl capture source with pre-capture reservation, duplicate/uncertain-capture protection and monthly accounting.
- [ ] Stay within Firecrawl's 1,000 free credits/month; no new secret, observer job or paid service without separate explicit approval.
- [x] Require exact post/parent/reply correlation and green rendered `Verified` badge before acknowledging a reply as verified.
- [x] Distinguish visible-but-unverified from verified; never resend a visible or uncertain public action.

## 3. Complete real Workflow slicing and CPU evidence

- [ ] Decompose remaining monolithic heartbeat/research/public-action work into bounded, deterministic, resumable Workflow steps.
- [x] Preserve active lease, request-budget snapshots, daily counters, deadlines, cursor semantics and all existing public-action safeguards.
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
- [x] Confirm full offline suite (2,027/2,027), local two-process Wrangler restart test, exact-SHA acceptance proof, reproducible production build, immutable artifact/checksum and writing/verification/CPU regressions.
- [ ] Confirm release workflow files and documentation match executable reality. Remote isolated-runtime workflow is disabled and must not be represented as passed.
- [x] Refresh the deployment checklist and handover with exact evidence/timestamps; completion register/status still need final reconciliation before release.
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
