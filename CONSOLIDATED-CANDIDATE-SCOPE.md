# Rusty single consolidated production candidate

**Working branch:** `candidate/rusty-all-outstanding-20261229`  
**Base:** production release branch commit `27b6c142fed9e8e662781d62333149c465d780e8`  
**Recorded:** 2026-12-29T23:56:53Z UTC  
**Status:** scope and incident evidence recorded; implementation, exact-head validation, merge and deployment are still pending.

## Owner's instruction

Build one candidate containing the safe, code-addressable work for every outstanding programme issue. Do not open parallel candidate PRs or deploy partial fixes. Keep one candidate branch and one eventual PR to the controlled production release branch. Do not close an issue merely because code is merged: its natural-production acceptance remains open until the required evidence exists.

## Required workstreams

### 1. Daily Cloudflare Free resource protection — critical release blocker

- Incorporate PR #1587 Phase 1 D1 metering already present in the base.
- Design and implement the strongest safe daily D1 governor that can be proven without a production D1 migration, an extra D1 query per SQL statement, or a guessed D1 Insights reporting-delay bound.
- Include account-wide D1 Insights reconciliation as billing-matched evidence, but never treat the requested `query_window.to` as an ingestion-complete watermark.
- Preserve the full 5,000,000-read / 100,000-write account limits and existing 3,750,000-read / 75,000-write working ceilings (1,250,000 reads / 25,000 writes remain Rusty's own protected headroom).
- Count both known databases and fail closed if account coverage, delayed-tail exposure, query metadata or daily usage is unknown.
- Prove pacing over 48 natural slots, A/B shared allocation, concurrency/overlap, durable replay, partial failure, unknown metadata and UTC rollover.
- Do not bypass the current release D1 reserve check. The live 29 December result is 6,389,923 reads and 1,917 writes; this date is already over the hard read limit and the working ceiling.

### 2. Free-tier CPU and natural heartbeat reliability — issue #677

- Audit the exact current scheduled Worker and Workflow paths, then make only evidence-supported CPU changes.
- Preserve the owner-approved measured CPU rule: strictly below 11 ms passes; 11.000 ms or higher fails. Keep the configured Worker CPU override safeguard at 10 ms.
- Preserve :15/:45 UTC natural schedule and no automatic rollback.
- Provide exact-source tests, offline CPU profiles and release proofs. Live CPU acceptance must come from genuine natural heartbeats after deployment; offline profiling is not production proof.

### 3. Error classification and whole-system improvement register — issue #481

- Complete source-emitter-to-catalogue mapping for the audited runtime failure paths.
- Keep normal skips, policy holds, resource exhaustion, uncertain public actions and genuine failures distinct.
- Use stable safe codes, including an explicit unknown code when evidence is insufficient. Never store raw prompts, drafts, credentials, tokens or unsafe provider bodies.
- Ensure durable records and operator reports preserve heartbeat, event, profile/lane and safe upstream context.
- Add mapping coverage tests so a new genuine failure cannot ship without a code, plain-English description and behaviour test.
- Maintain the subsystem register with evidence date, status, fix, tests, live acceptance and next action.

### 4. Exact public activity evidence — issue #679

- Reconcile public posts/comments/replies against exact content IDs, parent threads, timestamps and rendered green Verified evidence.
- Keep profile-only badges, thread mismatches, partial reads, stale observations and unknowns separate from verified results.
- Preserve GET-only observation; never trigger a post, comment, reply, challenge or replay to test visibility.
- Reuse the existing approved observer path and existing free resources. Do not reactivate a disabled schedule, add a new live collector, or increase Firecrawl use without a separately justified and approved change.
- Keep every uncertain public write quarantined and non-retryable until exact public readback resolves it.

### 5. Social Pulse reporting — issue #901

- Add a clear Social Pulse section to the existing heartbeat report using notification details and public snapshots already collected.
- Show verified events, aggregate-only counters, unavailable fields and inferred context separately.
- Compare only complete successful snapshot pairs; missing data is NOT AVAILABLE, never zero.
- Do not infer voter/follower identities, poll the inbox twice, advance a partial notification cursor, add AI inference, or add D1/KV work for reporting.
- Keep private messages excluded and report unanswered public conversation opportunities only when evidence supports them.

### 6. Programme coordination and reporting — issue #903

- Consolidate the five workstreams above into this one candidate and one exact release record.
- Update the completion register, source-of-truth Notion board and operator-facing plain-English report.
- Keep live acceptance separate from code completion and do not claim 99% first-pass SLOs mature before 100 eligible natural outcomes per department.

## Hard constraints

- £0; Cloudflare Free only; Gemma 4 26B remains Rusty's brain.
- No Barry Onions changes, no Floot Rusty work, no model/secret/plan changes.
- No D1/KV production writes, schema migrations, Worker/Workflow control-plane changes, manual heartbeat, synthetic heartbeat, challenge replay, fake public interaction, restart, pause or automatic rollback.
- Engineering, tests, CPU profiles, builds and deployment preparation use GitHub/local resources only.
- Preserve public-only behaviour, 50 published comments/replies per day across both profiles, max 3 combined comment actions/heartbeat, protected discovery, exact identity checks and green Verified acceptance.
- Preserve the current release workflow's no-migration gate; a migration cannot be smuggled into this candidate.
- Deploy only through the protected owner-merged release workflow. No upload, traffic shift or bypass outside that process.

## Single-candidate acceptance

1. All source changes and regression tests are in this branch and one PR only.
2. Exact-head full source CI, first-pass writing, offline verification, CPU profile, exact-SHA proof, reproducible production build/archive and isolated build/runtime dry-runs pass.
3. D1 account-wide reserve, delayed-tail handling, CPU, Cron-idle, Workflow inventory and every existing safety gate pass; unknown evidence remains a hard hold.
4. The controlled release deploys exactly the merged candidate with no unrelated traffic, binding, Cron, model, secret or migration change.
5. Post-deploy acceptance uses only genuine natural heartbeats and approved read-only public evidence. Code deployment alone does not close CPU, public-visibility or live SLO acceptance.

## Current blockers and facts

- 47 retained errored Workflow instances were found: 39 on 29 December from 04:45 through 23:45 across both profiles on Workflow version `33ca2c2e`, plus eight older, distinct historical incidents.
- The inspected 29 December failures identify daily D1 rows-read exhaustion. Account-wide D1 Insights confirms 6,389,923 reads / 1,917 writes in the full 29 December UTC window, with usage recorded against the live Rusty D1 database.
- The release workflow stopped before upload/deployment at its errored Workflow-instance check. The existing production Worker remains active; no candidate version was uploaded and no traffic was shifted.
- Phase 1 D1 metering is merged in source but not deployed. Phase 2 account-wide governor is not yet implemented; its delayed-tail policy must be proven rather than guessed.
- The other four open programme issues have live acceptance requirements that cannot be honestly declared complete from offline CI alone.

**No deployment is authorised by this scope document.** The branch is a working candidate until every code and release gate passes; any unresolved evidence gap remains a visible hold.
