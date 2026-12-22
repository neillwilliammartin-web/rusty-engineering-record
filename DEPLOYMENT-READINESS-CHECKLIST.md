# Rusty deployment-readiness checklist

**Last updated:** 2026-12-22T03:52:30Z
**Active candidate:** [PR #963](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/963)  
**Branch:** `candidate/rusty-cpu-20261221` → `rusty-production-release-20261211`  
**Latest validated code-bearing SHA:** `afdb30088d7a54e51932877c6f3b49c2238aebdb`

> **Resume phrase:** “continue with the checklist”. After a disconnect, read the mandatory Rusty instructions and current release-branch records, then this checklist and the top of `WORK-RESUME-STATE.md`. Continue inside this single candidate. Do not open parallel repair PRs or start another workspace.

## Owner release authorisation

The owner authorises deployment **when safe and ready**. This supersedes the temporary no-deployment hold. It does not waive any test, safety, resource, exact-SHA, artifact, provenance, migration, Free-reserve, branch-head or independent live-readback gate. It is not permission to deploy now, bypass the controlled workflow, spend money, run production migrations, create remote test resources or experiment against production.

## Current verified position

- PR #963 is open, draft, unmerged and mergeable; it remains the only active engineering candidate.
- **Five required candidate workflows passed on exact executable-source SHA `afdb30088d7a54e51932877c6f3b49c2238aebdb`:** Source CI `50966784807`, first-pass writing `50966784710`, offline verification `50966784826`, fast PR feedback `50966784822`, and offline CPU profile `50966784726`.
- Source CI passed **2,083/2,083 tests**, exact-SHA offline acceptance proof, production and isolated Wrangler dry-runs, byte-for-byte reproducible build, deployable-asset hashes and immutable candidate artifact.
- **Immutable candidate artifact:** GitHub artifact `17508407625`; ZIP SHA-256 `ee6ec62e267a7ef3585d520bcd7ea9667f6369a527f2f9d819e2795ebb784cd9`; bundle TAR SHA-256 `4be35e671911d2069ee59b3a5402782b546edd810fc7f72a3198838c9ef48fe0`. The embedded offline proof recorded zero Workers AI calls, Cloudflare API calls, remote Worker deployments, remote D1/KV operations, public writes or external fetches.
- The durable public-action path now persists the exact intent, existing usage reservation and running-job state before the prepared marker; D1 uses a compare-and-swap `prepared → started` claim with owner-job, outcome and reservation checks. Only the unique successful claimant may POST. Started/receipt-saved markers remain GET-only; orphaned running intents without a marker are deferred to a separate durable GET-only Workflow step. Crash/replay/concurrency coverage passed.
- **Latest isolated CPU benchmarks:** writing scorer baseline 0.0705 ms/call versus candidate 0.0233 ms/call (**67.0% lower**, exact output equality); modern London-time conversion baseline 15.474 ms versus candidate 6.372 ms per 1,825 conversions (**58.8% lower**, exact result equality). The 37-unit Node/V8 profile is offline evidence only.
- **A live Cron CPU release gate is now integrated** into the controlled release reserve verifier. It reads 48 hours of `workersInvocationsScheduled` samples and fails closed unless p95 is below 5 ms and every sample is below the 10 ms Free Cron ceiling. The live Cloudflare GraphQL query was validated and returned 96 samples, all with the expected Cron and successful invocation status.
- **Current live CPU snapshot (2026-12-22T03:45Z query):** 96 natural Cron invocations; median **649.495 ms**, average **696.874 ms**, p95 **1,194.984 ms**, maximum **2,041.38 ms**; all 96 exceed 10 ms. This fails both CPU release thresholds by a wide margin. Offline optimisation does not override this live blocker.
- **Account-wide Free reserve snapshot:** Workers AI **378.6848 neurons** and Worker requests **14** at 03:18Z. The 03:07Z D1 snapshot showed 10 databases (the account limit), 104,939,520 bytes total storage, largest database 91,299,840 bytes, 120,256 rows read and 2,823 rows written. Workflow inventory showed one deleted Workflow with zero instances; planned capacity remains 2,160 of 3,000 steps/day and 49 of 50 subrequests/instance. Do not create another D1 database.
- Cloudflare's `usage_model=standard` label is **Free for this account**, as explicitly confirmed by the owner. The verifier accepts `standard` and legacy `bundled`, while rejecting `unbound`, `paid` and unknown values. This clarification does not waive any Free quota or CPU limit; never ask the owner to clarify it again.
- **Logical `RST-RUN-001` remains unresolved.** The 21 December 19:15 heartbeat `rusty-online-20261221191500000` returned `unclassified-runtime-error`; its trace had 404 spans, 84,739 ms wall time and 829.328 ms CPU, but no exception span or usable source frame. Do not conflate this with CPU overrun or claim a root cause.
- Read-only production settings still show no production Workflow binding and no `FIRECRAWL_API_KEY` secret binding. Automatic Firecrawl capture/reservation is not integrated; supplied rendered-evidence validation is not a capture. Last recorded Firecrawl balance was 707/1,000 credits; no credits were spent.
- The controlled release workflow now has an **account-wide** reserve verifier covering Workers AI, Worker requests, D1 inventory/storage/rows, Workflow inventory/step headroom and 48-hour scheduled CPU history; it is no longer D1-only. The reserve check is implemented, but the current live CPU measurements fail it.
- **No production deployment, Workflow resource/binding, secret change, migration, public write or Firecrawl credit use occurred.** £0 / Cloudflare Free and Gemma 4 26B constraints remain intact.


### Exact code-bearing candidate checkpoint — 2026-12-22T03:52Z

All five required workflows passed on `afdb30088d7a54e51932877c6f3b49c2238aebdb`: Source CI `50966784807` (2,083/2,083), writing `50966784710`, offline verification `50966784826`, fast feedback `50966784822`, and offline CPU profile `50966784726`. Immutable artifact `17508407625` has ZIP SHA-256 `ee6ec62e267a7ef3585d520bcd7ea9667f6369a527f2f9d819e2795ebb784cd9`; deployable bundle TAR SHA-256 is `4be35e671911d2069ee59b3a5402782b546edd810fc7f72a3198838c9ef48fe0`. The account-wide reserve verifier now accounts for ten-minute analytics ingestion delay and exact natural Cron slots; it remains fail-closed. The fresh 48-hour live CPU sample remains 96 invocations, median 649.495 ms, average 696.874 ms, p95 1,194.984 ms and max 2,041.38 ms. The release remains NOT READY: CPU limit is exceeded, RST-RUN-001 root cause is unresolved, automatic Firecrawl capture/reservation is not integrated or approved, production Workflow activation is not approved, and post-deploy natural/rendered acceptance is outstanding. Keep PR #963 draft/unmerged; no production changes or Firecrawl credits used.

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
- [x] Add fail-closed budget enforcement and tests for 45 steps/heartbeat, 50 subrequests/instance and 2,160/3,000 planned Workflow steps/day (840 planned headroom); production Workflow activation/runtime proof remains separate.
- [ ] Investigate logical `RST-RUN-001`; do not conflate it with CPU overruns or claim an unproven root cause.
- [x] Integrate the account-wide Free reserve verifier into the controlled release workflow (AI, Worker requests, D1, Workflow inventory/steps and 48-hour Cron CPU). The owner-confirmed `standard=Free` label is accepted.
- [ ] Pass the live CPU gate: latest 48-hour p95 is 1,194.984 ms and max 2,041.38 ms; required p95 is below 5 ms and max below 10 ms. No paid upgrade, overage or quota bypass.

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

- [x] Five candidate workflows passed on exact code-bearing SHA `8ba47fde9fb0f53827dca7e3385a83f8bc3a6bde` (Source CI `50962013134`; first-pass `50962013109`; offline verification `50962013098`; fast feedback `50962013100`; CPU profile `50962013085`).
- [ ] Finish engineering and inspect the complete final diff.
- [x] Run all five required gates again on exact code-bearing candidate SHA `afdb30088d7a54e51932877c6f3b49c2238aebdb`; no stale-SHA evidence.
- [x] Confirm full offline suite (2,083/2,083), exact-SHA acceptance proof, reproducible production build, immutable artifact `17508407625` / ZIP SHA-256 `ee6ec62e267a7ef3585d520bcd7ea9667f6369a527f2f9d819e2795ebb784cd9`, bundle TAR SHA-256 `4be35e671911d2069ee59b3a5402782b546edd810fc7f72a3198838c9ef48fe0`, and writing/verification/CPU regressions. The separate local two-process Wrangler restart proof remains recorded against its earlier tested checkpoint, not newly claimed for this SHA.
- [x] Confirm the controlled release workflow's account-wide Free reserve verifier and exact-source dry-run build path; the isolated-runtime workflow remains disabled and is not represented as passed. Firecrawl capture and production Workflow activation remain separate blockers.
- [x] Refresh the deployment checklist, handover, completion register, current status, branch status and changelog with exact evidence/timestamps; repeat reconciliation after any further code change.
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
