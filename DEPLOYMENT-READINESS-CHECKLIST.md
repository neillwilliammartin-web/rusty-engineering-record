# MASTER DEPLOYMENT READINESS — live progress dashboard

**Last reconciled:** 2027-01-02 01:47 UTC  
**Single candidate:** PR [#1675](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1675)  
**Branch:** `feat/d1-query-cost-observability-20261231`  
**Latest fully green exact code/test head:** `865a3d5aed03bb9f5fdf6578adff9dbd28e5269e`; **current PR head:** `865a3d5aed03bb9f5fdf6578adff9dbd28e5269e`.  
**Candidate state:** open, draft, unmerged, undeployed.  
**Overall production-release progress:** **39% — BLOCKED** (production blockers unchanged; offline CI does not substitute for production proof).

Percentages measure completion of each workstream's acceptance evidence, not code volume. A source implementation or fixture test cannot be counted as production integration. “100% source” or “100% offline” is distinct from production readiness.

## The 15 deployment jobs — live tracker

This is the single grouped job list requested by Neill. The detailed workstream table below remains the evidence ledger. Percentages are acceptance-evidence completion, not code volume. A job is marked complete only when its stated exit condition is evidenced. Offline/source completion never substitutes for production proof.

| # | Deployment job | Complete | Exit condition |
|---:|---|---:|---|
| 1 | Exact-head CI and reproducible candidate build | **100%** | All five required workflows passed on exact PR head `865a3d5aed03bb9f5fdf6578adff9dbd28e5269e`: Source CI `53231314859`, fast feedback `53231314776`, offline verification `53231314769`, first-pass writing `53231314761`, CPU profile `53231314824`. Full suite 3,306/3,306; reproducible build, exact prebuilt dry-run, proof/manifest and isolated D1/KV/DO-host dry-runs passed. |
| 2 | D1 stale-estimate admission and safe status-only reporting logic | **85%** | Finish edge-case/source audit; estimator metadata, 90/95-minute age bounds, x2 full-gap estimate and 75% ceilings remain fail-closed. |
| 3 | Natural stale-D1/status-only heartbeat proof | **0%** | A naturally scheduled production heartbeat proves stale/D1-denied status-only reporting with attributable Worker and Workflow evidence. No synthetic heartbeat. |
| 4 | Complete D1 snapshot and source-row classification | **65%** | All eight sections, counts, cursors, overflow sentinels and fingerprint are complete; every row has an explicit exact/lossless, unsupported or conflicting classification. |
| 5 | D1 runtime, notification, job and research projection parity | **65%** | Exact target mapping/readback for supported runtime types; unsupported heartbeat_report remains excluded until its dedicated store contract is proven. |
| 6 | Usage/community reservation history and operational lifecycle parity | **90% offline / 0% operational** | Preserve both history families exactly, then prove owner, chain, claim/settle/release and restart semantics in the target without turning history into authority. |
| 7 | One-generation snapshot → seed builder → DO import acknowledgement | **50% offline / 0% production** | Prove one fingerprinted generation end-to-end in fixtures; then repeat against the verified production D1 snapshot and authorised DO target with independent budget evidence. |
| 8 | Public-action inventory and uncertain-outcome reconciliation | **75%** | Resolve remaining uncertain/not-visible actions using GET/readback only; no POST replay. Preserve positive visibility and legacy evidence. |
| 9 | D1 authority fence, legacy Workflow bypass audit and started-send drain | **90% offline / 0% production** | Evidence-only fence blocks all five public-action kinds from starting after activation; actual-D1 tests cover marker-backed/unmarked starts, relabels, REPLACE/UPSERT aliases, rollback, prepared no-send evidence and action_outcome append-only provenance. All five exact-head workflows pass. Remaining: D1 billing attribution, deployed Worker/Workflow inventory, pre-fence started-send drain/quarantine and D1→DO target parity. |
| 10 | Atomic shared Activity-Control authority and live reservation/claim ports | **20%** | One atomic authority owns lease, profile/daily/heartbeat caps, pacing, resource reservations and submission claims; no legacy route can bypass it. |
| 11 | Complete D1-independent stale-D1 activity runtime | **20%** | Bounded discovery, notifications, thread reads, Gemma drafting, comments/replies, thread participation and posts all work with the same authority and lifecycle as the normal path. |
| 12 | Production AI reservation authority at every call site | **0%** | Durable independent AI reserve/settle is integrated into every provider call site; production grants remain closed until budget proof passes. |
| 13 | Provider request-level AI attribution and account-wide resource/billing proof | **20%** | Obtain independently verifiable provider request IDs and exact reservation joins; prove current D1, AI and all five DO dimensions within 75% ceilings; close remaining D1 trigger-cost attribution. |
| 14 | Final release governance and separately approved cutover | **20%** | Recheck Workflow drain, migration ledger, dependency policy and final exact-head CI; align audit docs; obtain separate explicit approval for merge, migration/fence, DO binding/seed, deployment and live validation. |
| 15 | Migration source lineage reconciliation | **100% offline / 0% production change** | Candidate source tree carries canonical production-applied migrations 0010–0013, with no duplicate IDs or alternate definitions; no migration is executed by this source-only correction. |

**Exact-head verification (00:57 UTC):** All five required workflows passed on `fb9f184ce166ac57bc934c9f3df0dafa5d559eff`: Source CI `53225937570`, fast PR feedback `53225937588`, offline verification `53225937618`, first-pass writing `53225937635`, offline CPU profile `53225937589`. Source CI passed the full offline suite, one-day AI workload replay, exact-SHA proof, reproducible production build, deployable-asset hash/archive, exact prebuilt upload dry-run, proof/manifest upload and isolated D1/KV/DO-host dry-runs. No production deployment occurred.

**Current focus:** Job 10 — build the cross-record atomic Activity-Control claim. The first reusable primitive is now in place: submission protocol read/apply functions can run inside an existing DO SQLite transaction; a crash-before-commit test proves prepared→started rolls back, and exact replay returns postAllowed=false. All five required workflows passed on exact head `865a3d5aed03bb9f5fdf6578adff9dbd28e5269e`; Source CI passed 3,306/3,306 tests, one-day AI replay, exact-SHA proof, reproducible production build and isolated D1/KV/DO-host dry-runs. Job 10 is **25%**; the combined transaction is not yet implemented. Next: bind action, job, intent, reservation and submission identities; atomically verify lease/caps, consume reservation, claim action and persist the one-way send permit. Keep the production Activity-Control binding absent and budget verifier closed. Job 9 remains **90% offline / 0% production**; Job 1 **100%**; Job 15 **100% offline / 0% production change**. Overall release remains **39% — BLOCKED**.

## All remaining work before deployment

| Workstream / acceptance requirement | Complete | Remaining / exit condition |
|---|---:|---|
| Exact-head CI and candidate build proof | **100%** | Exact PR head `865a3d5aed03bb9f5fdf6578adff9dbd28e5269e` passed all five workflows: Source CI `53231314859`, fast feedback `53231314776`, offline verification `53231314769`, first-pass writing `53231314761`, CPU profile `53231314824`. Full offline suite: 3,306 passed, 0 failed. Source CI also passed one-day AI replay, exact-SHA proof generation, reproducible production build, deployable-asset hash/archive, exact prebuilt upload dry-run, proof/manifest upload and isolated D1/KV/DO-host dry-runs. Artifact `rusty-production-candidate-865a3d5aed03bb9f5fdf6578adff9dbd28e5269e` retained. |
| D1 stale-estimate admission logic | **85%** | Candidate validates persisted estimator, 90-minute retrieval age / 95-minute reporting-window bound, full-gap x2 estimate and 75% working ceiling. Finish remaining edge-case/source audit; fail closed. Estimate-only data must never be called provider-verified. |
| Natural stale-D1 / status-only proof | **0%** | No synthetic heartbeat. Observe a naturally scheduled production heartbeat proving D1-denied/stale path persists and reports status-only correctly, with attributable Worker/Workflow evidence. |
| Full D1-independent public-activity runtime | **20%** | Implement and prove D1-free discovery, notification state, thread reads, drafting, comments/replies, thread participation and original posts. Normal and stale paths must share authority, caps, pacing and submission lifecycle. |
| D1 snapshot completeness and source classification | **65%** | All snapshot sections present and every row classified before writes. Exact/lossless mappings only; unsupported/lossy rows block. Research-family fixture projection exists; finish runtime, notification, job and action parity. No silent omission. |
| D1 research-record projection | **90% offline** | Research records, schedules, learning records, scan cursors and history generations have fixture transaction/readback/replay coverage. Remaining: production target parity, durable DO restart proof and reviewed import integration. |
| D1 usage/community reservation history | **100% fixture preservation; 0% operational parity** | Fixture importer preserves both source families atomically as inert history. Still prove owner/chain semantics and lifecycle compatibility for operational APIs; history must not become claimable or grant allowance. |
| D1 snapshot → seed → DO handoff | **50% offline / 0% production** | One snapshot generation is staged and reconstructed with per-page digests and the original fingerprint; the seed builder derives D1-owned counters/action inventory from that generation; all 48 heartbeat slots are covered and overflow rejected. Fixture Activity-Control import atomically writes the seed and fingerprint acknowledgement, then verifies exact fields and readback. Separate tests cover explicit-empty manifest review, crash before/after commit, restart/replay, fingerprint conflict and tamper. Still required: production D1 snapshot, actual public-profile readback, independent account-wide DO grant, production target/fence integration and exact production-side readback. |
| AI reservation historical mapping | **90% offline** | Read-only multi-day collection and mapping evaluators exist with identity, purpose, bucket, chain, timestamp and provider/model checks. Finish independent source completeness and production target integration; evaluator remains non-authorising. |
| Public-action inventory and outcome reconciliation | **75%** | 81 submission rows have linked intents/jobs/outcomes; three legacy thread actions have positive readbacks. Across 84 actions, 63 are positively visible and 21 remain not-visible/uncertain. Resolve only with GET/readback evidence; no POST replay or retry. |
| Submission protocol and repository fence tests | **90% offline** | Pure state machine, crash/replay tests, repository API regressions and actual-D1 tests against the evidence-only proposed SQL cover new submissions, prepared→started denial, alias conversion, immutable identity, matching outcome/readback, legacy sender starts and both community action kinds. Still required: complete migration trigger matrix, all write aliases/rollback/billing proof, deployed old-Workflow/Worker inventory, immutable snapshot/import acknowledgement, started-send drain/quarantine and production storage/restart parity. |
| Atomic shared Activity-Control authority | **20%** | Prove one atomic claim covering lease, daily/profile/shared caps, pacing, usage reservation and submission authority. No parallel legacy D1 route may bypass it. |
| D1 trigger billing attribution | **85%** | Blocked INSERT and one blocked DELETE individually measured 0/0; permitted evidence transitions 2 reads / 2 writes. Still identify provider attribution for blocked readback-saved→started UPDATE. Keep conservative bounds (state update 2/3; generic replace 2/11) until measured. |
| D1 account-wide activity usage / budget evidence | **20%** | Reconcile all Rusty D1 databases, external usage, local metering, pending/unknown reservations and full heartbeat envelope. Insights has no completeness watermark; label snapshots estimates and preserve 25% reserve. |
| AI daily hard invocation ceiling | **100% source** | Workload total and monotonic atomic counter are both 189/day. Keep invariant in every production call site and regression test. |
| AI one-day workload replay | **100% offline** | Exact-head Source CI passed the offline one-day AI workload replay. This does not prove live provider usage or live reservation authority. |
| Production AI reservation authority | **0%** | Replace live D1-backed AI reservation path with durable independent DO authority at every provider call site. Seed/grant stays closed until DO headroom and call-site coverage are proven. |
| Rusty-attributable provider usage proof | **20%** | 31 Dec account aggregate showed 100 calls / 607.20038557 Neurons, but request source is unknown and cannot be assigned to Rusty. Obtain independently verifiable request-level export with stable IDs, exact models, measured Neurons, complete UTC coverage/pagination, failed/zero-usage attempts and one-to-one invocation/reservation joins. No synthetic inference calls. |
| DO namespace/object inventory | **100%** | Nine Rusty-related namespaces and 129 objects inventoried. Protect all; no deletion. |
| DO current storage observation | **100% for storage dimension** | 47,702,016 bytes (~47.7 MB; ~0.95% of decimal 5 GB) observed across nine Rusty namespaces. |
| Account-wide DO quota/headroom proof | **35%** | Obtain complete current daily usage for all five dimensions: requests (100,000/day), GB-seconds (13,000/day), storage (5 GB), SQLite rows read (5 million/day), SQLite rows written (100,000/day). Prove projected use within 75% working ceilings, preserving 25% reserve. Missing telemetry is not zero. Do not enable/seed production DO yet. |
| Existing Workflow inventory / active drain | **100% operational drain** | Latest retained inventory showed no queued/running/paused instances. Preserve terminal history; do not restart, terminate or delete. Aggregate-vs-retained historical error-count gaps remain documented, not an active drain blocker. Recheck before cutover. |
| Existing migration ledger 0012/0013 | **100% verified** | Read-only live ledger verified both migrations applied. No migration was run. This does not implement the new production authority fence. |
| New production fence / cutover migration | **0%** | Design and review separate migration with atomic INSERT and UPDATE enforcement, immutable generation/fingerprint, no new preparations or starts after fence, and exact pre/post evidence. Fixture SQL is not a production migration. |
| Dependency/security audit | **100% current exact-head CI** | Current exact-head Source CI passed its dependency advisory stage. Repeat on final exact lockfile if dependencies change. |
| Release docs, audit trail and rollback plan | **80%** | Keep checklist, completion register, decision log and resume checkpoint aligned to exact SHA and UTC evidence. Manual emergency rollback only; no automatic rollback. Document exact deployment/verification/abort steps before approval. |
| Explicit production approvals | **0%** | Obtain fresh approval separately for PR merge, production migration/fence activation, DO binding/seed, Worker deployment and any live validation consuming production resources. None is implied by “continue” or CI passing. |

## Required cutover sequence

1. Finish exact D1 field/lifecycle/runtime parity and classify every snapshot row. Unsupported or lossy rows continue to block projection.
2. Finish the D1-independent Activity-Control runtime and shared atomic authority. Prove every public action uses the same reservation, lease, cap and submission rules.
3. Complete immutable snapshot → fixture import → exact readback → acknowledgement, including fingerprint conflict and crash recovery. Keep history rows inert.
4. Prove the production fence design offline: no new D1 preparations, no prepared→started transition after fence, all legacy Workflow entrypoints and retries denied, and already-started sends drained or quarantined.
5. Obtain current account-wide D1, AI and all-five-dimension DO budget evidence, preserving the 25% provider reserve. Do not infer headroom from missing telemetry.
6. Complete provider request-level attribution and production durable AI reservation call-site coverage. Keep AI grant closed until this passes.
7. Resolve remaining D1 trigger billing attribution and recheck active Workflow inventory, dependencies, migrations and final exact-head CI.
8. Update this checklist and all audit documents to the final candidate SHA. Obtain fresh explicit approval for each production action.
9. Only then perform the separately approved merge, migration/fence activation, DO binding/seed and Worker deployment in the reviewed order. No automatic rollback.

## Post-deployment validation — not pre-deployment blockers

- Validate CPU on real natural heartbeats; Cron acceptance is strictly below 11 ms. Old CPU records must not block deployment.
- Verify normal and status-only heartbeats, public activity and rendered readback through natural schedules only.
- Confirm Notion is the evidence source of truth and Canva dashboard reflects the same heartbeat evidence.
- Monitor resource usage against the 75% working ceilings and preserve the 25% reserve.

## Non-negotiable safety rules

No paid upgrades. No synthetic heartbeats, fake posts/comments, challenge replay, test inference calls, production D1/KV/DO/AI/Workflow writes, migrations, fence activation, Worker deployment or public Moltbook actions without fresh explicit authorisation. All Cloudflare resources/allowances remain Rusty-only; do not touch Barry Onions. No automatic rollback.

---

## 2027-01-01T20:25:36.672Z UTC — fixture assertion corrected; exact-head rerun required

- A fast-feedback run on 421fbd85 reported 3,194/3,195 passing. The one failure was a strict object-prototype mismatch in test assertions against Node SQLite rows, not a differing stored field value.
- Assertions now normalize SQLite rows; added cross-day single-snapshot and non-zero generation preservation tests.
- Current code head 4aa184b79b238217eb668c8864abc95364228ef2 has no fresh CI result yet. Source CI at 421fbd85 was cancelled before full-suite completion. Do not clear the research projection gate yet.
- D1 reservation history/runtime mappings, AI reservation authority and account-wide DO headroom remain blockers. No production integration or deployment.

---

## 2027-01-01T20:24:13.660Z UTC — exact target readback hardening; validation pending

- Research projection readback now matches rows by stable primary identity and verifies all fields. Existing non-zero history-generation rows now fail closed instead of being overwritten.
- Exact head 421fbd85db42200539f8b060482ef5376b217b0f: offline verification and first-pass writing passed; Source CI, fast PR feedback and offline CPU profile were still running at checkpoint.
- This is fixture-only proof. It does not clear D1 reservation/runtime mapping, AI authority or account-wide DO headroom blockers.

---

## 2027-01-01T20:22:31.618Z UTC — research mapping fixture added; exact-head validation pending

- Added fixture-only one-transaction projection and readback for research records, schedules, learning records, scan cursors and history generations.
- The fixture preserves source fields, verifies each stored row, and exercises pre-commit rollback plus post-commit replay. It cannot access production bindings and creates no action/AI authority.
- Prior head b1900452d1c36085d464c51390a785a3ea94cfa8 passed all five required workflows. New head 3fac6bb2446fdf9c061bb0701a7152428968cae7 is not yet validated. Reservation history and runtime-record projection remain blocked.

---

## 2027-01-01T16:00:29.932Z UTC — current Workflow retention and CI addendum

- Retained research Workflow list: **79 total = 52 complete + 27 errored**, zero active/queued. All 27 retained errored IDs have exact allowlist details.
- Resource aggregate remains 35 errored. The retained list decreased 28→27 as `rusty-online-20261229154500000` crossed the three-day Free retention boundary; aggregate remained 35. Eight errors are aggregate-only historical counts. This is now handled by the retention-aware verifier; no retained error is ignored.
- Verifier changes validate complete pagination and exact identity/error details; aggregate below retained list, unknown retained errors or incomplete pagination still fail closed.
- Six public-write/readback Workflow cases remain quarantined. Public visibility is publication PASS without a green Verified badge; recovery stays GET-only and never repeats POST.
- The 15:54 CPU-profile failure exposed six outdated badge expectations. Tests are corrected; current-head CPU profile and Source CI are still running.
- Dependency advisory triage: `npm audit --audit-level=high` reported zero vulnerabilities on the current lockfile; 100% triage.
- Durable Object storage: 47,702,016 bytes / 45.49 MiB (0.89% of 5 GiB); requests, GB-seconds and SQLite rows remain unmeasured for 9 Dec–1 Jan. DO headroom 35%, not a pass.
- Production release remains **39%**, blocked by natural status-only proof, full D1-independent public runtime, production AI reservation integration/provider proof, DO usage headroom, durable action_submission inventory/reconciliation, blocked-start trigger billing attribution and live migration ledger 0012/0013.

---

## Live Rusty D1 migration and action inventory — 2027-01-01T15:57:18.042Z UTC

Fresh read-only production evidence from only `rusty-balls-v1-live` (`7d3e71bd-77c5-4840-9e72-f38686a900b6`):

- Migration ledger IDs 1–13 are present. Migration 0012 (`0012_research_scan_cursors_and_generations.sql`) applied 2026-12-31 02:58:44; migration 0013 (`0013_rusty_terminal_job_updated_index.sql`) applied 2026-12-31 03:43:57. Required indexes are present. **Migration ledger gate 0% → 100%.** No migration run.
- Complete indexed all-state `action_submission` inventory: 81 rows (70 receipt-saved, 10 prepared, 1 readback-saved). Every row has its linked intent, job and outcome. **Inventory gate 0% → 100%.**
- 60 receipt-saved records are positively visible (21 posts, 39 notification replies). Public visibility counts as publication PASS; green Verified status remains separate and unconfirmed. Ten receipt-saved records are not visible and remain uncertain; ten prepared replies have no receipt but remain uncertain; one readback-saved reply is platform-rejected/not-visible. No uncertain action may be replayed.
- Three legacy thread actions missing an action_submission marker have positive visible action_outcome readbacks and completed jobs. They are not orphans and count as publication PASS.
- Six retained errored Workflows: 8/10 unique actions positively visible; two scheduled posts remain not visible/uncertain/held.
- Live D1 query metadata for the inventory and targeted checks: 1,174 rows read / 0 written. Candidate-test reads were separate; no Barry Onions or AI commercial-factory DB queried.

**Updated gates:** Terminal public-action reconciliation 70% → 85%; durable action_submission inventory 0% → 100%; live 0012/0013 migration-ledger verification 0% → 100%. This does not close natural stale/status-only proof, D1-independent public activity runtime, AI provider attribution, DO request/GB-second/SQLite-row headroom, or blocked-start trigger billing attribution.

Evidence: `docs/evidence/2027-01-01-workflow-ai-do-dependency-reconciliation.md`; PR audit #8284899483. No production mutation or public POST.
---

## Durable Object storage observation — 2027-01-01T15:48:30Z UTC

The earlier readiness table is updated by this addendum. Read-only account GraphQL now succeeds and `durableObjectsSqlStorageGroups` reports all nine inventoried Rusty namespaces on 1 January. Their daily maximum stored bytes total **47,702,016 bytes (45.49 MiB)**, approximately **0.89%** of the documented 5 GiB Free SQLite storage limit.

This closes the current SQL-storage observation gap only. Invocation/request and periodic datasets still return records only through 8 December; no current records exist from 9 December through 1 January for requests, duration/GB-seconds, SQLite rows read or written. Missing analytics is not zero usage or a billing completeness watermark.

**DO headroom progress: 25% → 35%** (current storage measured; other three daily dimensions still unproven). Do not enable the production DO binding or seed it. Preserve the 25% provider reserve.

---

## Current gate reconciliation — 2027-01-01T15:47:13.444Z UTC

**Single candidate:** PR #1675, branch `feat/d1-query-cost-observability-20261231`, observed head `235ea341b2dcd404a022f9f57def3642007ce39e`. **Release remains 39%, blocked, unmerged and undeployed.**

| Gate | Before | After | Current evidence / remaining proof |
|---|---:|---:|---|
| D1 stale-estimate admission | 20% | 85% | Natural-slot reservation now admits only a validated estimate with the exact reviewed estimator; stale use is explicit opt-in, bounded to 90 minutes, and reserves the full reporting gap at x2 of the larger historical/current rate. Existing 75% working ceilings retain the 25% provider reserve. Integration test covers reservation and step refresh; exact-head Source CI pending. |
| D1-independent stale public-activity runtime | 20% | 20% | DO prototype remains offline-only. It lacks a full D1-free runtime, notification/discovery seed, public-action submission lifecycle and shared live AI authority. |
| Natural status-only proof | 0% | 0% | 1 Jan natural Cron activity has no Workflow instances; Worker Logs show no explicit status-only/D1 event. Generic D1 upserts cannot identify their record type. |
| D1 trigger cost evidence | 50% | 85% | Exact fixture blocked INSERT and one blocked DELETE have individual 0/0 Insights evidence; another DELETE sample is grouped with cleanup and is not individual proof. Permitted evidence UPDATEs measure 2 reads / 2 writes each. Blocked readback-saved→started UPDATE attribution remains unknown. Candidate bounds are state-update 2/3 and generic replace 2/11. |
| AI invocation hard ceiling | 0% | 100% source | Current workload sum and monotonic atomic invocation counter are both 189/day; shared reservation attempt ceiling remains 1,000/day. |
| Production AI reservation integration | 0% | 0% | DO adapter and reservation primitives are offline-only; production allowance seed deliberately rejects until account-wide DO headroom is proven. Live runtime factory still uses the D1-backed AI repository. |
| Full AI workload / provider proof | 0% | 70% | Full 189-call workload and replay regressions exist; exact-head Source CI is pending. Account analytics observed 100 calls / 607.20038557 Neurons on 31 Dec, but requestSource is unknown and there is no Rusty/heartbeat/reservation attribution; no 1 Jan group was returned. This is not Rusty-only workload proof. |
| DO namespace/object inventory | 0% | 100% | Nine Rusty-related namespaces and 129 objects enumerated. No namespace is demonstrably unrelated; none deleted. |
| Account-wide DO headroom | 0% | 35% | Current analytics measures 47,702,016 bytes (47.7 MB, 0.95% of the 5 GB decimal Free SQLite storage limit) across nine Rusty namespaces. Current request, duration/GB-second and SQLite row metrics are absent; no completeness watermark. Retain the 25% reserve and keep overall headroom unproven. |
| Active Workflow drain | 0% | 100% | Latest retained list: 78 total (52 complete / 26 errored); resource summary: 52 complete / 35 errored. Nine aggregate-only terminal errors have no retained details; two expiry identities are known, seven remain unknown. Zero queued/running/paused. No restart, retry or termination required/performed. |
| Terminal public-action reconciliation | 0% | 75% | Complete all-state inventory now covers 81 action_submission rows; all have linked intent, job and outcome. Three legacy thread actions also have positive readback. Across 84 records, 63 are positively visible (75%); 21 remain not-visible or uncertain (10 receipt-saved not-visible, 10 prepared/no-receipt uncertain, 1 readback-saved rejected). No retries or replay. |
| Dependency advisory triage | 0% | 100% triage | `npm audit --audit-level=high` returned zero vulnerabilities. Current candidate and audited commit `db4c03d` have identical `package.json` and `package-lock.json` blobs; the Source CI run was cancelled only after the audit stage. Repeat after any dependency change. |
| Production migration ledger | 0% | 100% | Read-only live Rusty D1 ledger confirms migrations 0012 and 0013 applied; no migration was run by this work. |
| Exact-head CI | 80% | 20% | Newest documentation/evidence head `235ea341b2dcd404a022f9f57def3642007ce39e` has first-pass writing passed; fast feedback and offline verification are running, CPU profile is queued, and Source CI was cancelled before completion. Previous code head `5380f61c32954c1fb72028c4c68bae0a0429b013` passed four of five workflows, including 46 offline CPU profiles; its Source CI retry was interrupted. Reaccept all five on the newest exact head. |
| Production release | 39% | 39% | Still blocked by the evidence gates above. |

### Correct stale-D1 admission rule

The persisted Cloudflare D1 Insights snapshot has no completeness watermark. The candidate therefore keeps estimates explicitly estimated rather than calling them provider-verified. Fresh estimates can pass only when their persisted calculation validates; stale estimates additionally require the natural-slot opt-in and the 90-minute/95-minute window bound. The full reporting gap is estimated using the larger of the fixed post-release baseline and current-day average, multiplied by two. The reservation must still fit the complete account-wide estimate, pending reservations and full heartbeat envelope under the existing working ceilings. If it does not fit, work remains held and the funded status-only path is used.

### Remaining release blockers

1. Exact-head Source CI and fast-feedback completion after the latest source/test changes.
2. Natural production proof of the stale-estimate and status-only paths; no synthetic heartbeat or public action.
3. D1 public-action inventory/reconciliation: complete 81-row all-state submission inventory with linked intents/jobs/outcomes and three positive legacy thread readbacks. Keep 21 not-visible/uncertain records held for GET-only reconciliation; never replay or retry without durable proof.
4. D1-independent public-activity runtime, including notification/discovery state, submission receipts/readback and shared AI authority.
5. Durable Objects: current storage is 47,702,016 bytes / 47.7 MB (0.95% of 5 GB decimal). Current request, duration/GB-second and SQLite row metrics are missing; keep the 25% reserve and do not enable the production binding.
6. AI: account-level analytics observed 100 calls / 607.20038557 Neurons on 31 Dec, but source identity is unknown and cannot be attributed to Rusty. The 189-call workload replay and Rusty-attributable provider usage remain unproven; DO reservation adapter remains offline-only.
7. D1 trigger cost: exact blocked INSERT and one blocked DELETE have individual 0/0 evidence; permitted evidence transitions measure 2/2. The blocked readback-saved→started UPDATE still has no individual provider fingerprint; retain conservative bounds (state-update 2/3, generic replace 2/11).
8. Migrations: live ledger verification for 0012/0013 is complete. No migration is authorised by this checklist.

No live production D1 SQL, Worker/Workflow mutation, AI inference, public Moltbook write, migration, fence activation, Durable Object seed, deployment or Barry Onions operation was performed. No automatic rollback is enabled; manual emergency rollback only.

---

# Rusty production deployment readiness checklist

**Recorded:** 2027-01-01T16:47:00Z UTC  
**Single candidate:** PR [#1675](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1675)  
**Branch:** `feat/d1-query-cost-observability-20261231`  
**Reviewed head:** `235ea341b2dcd404a022f9f57def3642007ce39e`  
**Release status:** 39% — blocked; no merge or deployment approved.

This file restores the deployment checklist that was absent from the current candidate tree. Not every item is a reason to delay deployment: post-deploy natural CPU and heartbeat validation must remain post-deploy checks, not pre-deploy gates.

## Gate status

| Gate | Before | After | Decision / evidence |
|---|---:|---:|---|
| D1 stale-snapshot fallback wiring | 0% | 100% source; exact-head CI pending | Natural-slot reservation accepts a validated estimate only when its persisted estimator matches; stale use requires explicit opt-in, 90-minute retrieval-age / 95-minute window-age bounds, full-gap x2 estimate and existing 75% working ceilings. It remains explicitly estimated, not provider-verified. |
| D1 stale/status-only natural-path proof | 0% | 35% | Status-only Workflow/report-pool path exists in candidate; current production natural Cron events have not yet demonstrated the new candidate path. |
| D1 account-wide temporal completeness | 0% | 0% | Cloudflare Insights has no documented maximum reporting delay or completeness watermark. Snapshots remain estimates; never label them complete. |
| D1 per-query bounds / trigger billing | 50% | 85% | Exact blocked INSERT and DELETE each have observed 0/0; permitted evidence UPDATEs 2/2. Blocked readback-saved→started UPDATE fingerprint remains unavailable. |
| AI invocation hard ceiling | 0% | 100% source | `AI_DAILY_WORKLOAD` sums to 189 and `AI_DAILY_INVOCATION_LIMIT` is 189; monotonic counter increments atomically before provider invocation. |
| AI full one-day workload proof | 0% | 70% | Dedicated replay exists; Source CI now runs it. Exact-head result pending. Live provider Neuron usage remains separate. |
| Durable Object namespace/class inventory | 0% | 100% | Nine namespaces/classes inventoried; all are Rusty-related. No deletion is justified. |
| Durable Object account-wide headroom | 0% | 35% | Nine Rusty namespaces use 47,702,016 bytes / 47.7 MB, 0.95% of the 5 GB decimal Free SQLite storage allowance. Current requests, duration/GB-seconds and SQLite row usage remain unproven; retain the 25% reserve. |
| Old Workflow inventory / drain | 0% | 100% | Latest retained list: 78 (52 complete, 26 errored); summary: 52 complete, 35 errored, with nine aggregate-only terminal errors (two expiry identities known, seven unknown). Zero queued/running/paused; diagnostics Workflow has zero instances. No restart, retry or termination required/performed. |
| Dependency advisory triage | 0% | 100% triage | Exact lockfile has `undici@7.30.5` and `ws@8.23.4` overrides. Source CI `npm audit --audit-level=high` reported zero vulnerabilities on the same package/lockfile blobs; repeat on current head pending. |
| Production migration ledger | 0% | 100% | Read-only live Rusty D1 `d1_migrations` ledger confirms migrations 0012 and 0013 are applied. No migration was run in this work. |
| Account-wide production resource headroom | 0% | 20% | Live D1 usage visibility: 939 reads / 16 writes / 101 queries on 1 Jan through 15:52Z; DO SQL storage measured at 47.7 MB. D1 completeness, DO request/duration/row usage, Rusty-attributable AI use and Worker headroom remain unproven. |
| Exact-head required CI | 80% | 20% | Newest head `235ea341b2dcd404a022f9f57def3642007ce39e`: first-pass writing passed; fast feedback and offline verification are running, CPU profile queued, Source CI cancelled before completion. Four of five workflows passed on previous code head `5380f61c32954c1fb72028c4c68bae0a0429b013`; re-run all five on this newest head. |
| Production release | 39% | 39% | Blocked by the evidence gates above. |

## Required before merge / deployment

1. **Exact-head CI:** Source CI, fast PR feedback, offline verification regression, first-pass writing regression and offline CPU profile must finish on the final PR head. The new one-day AI replay must pass inside Source CI.
2. **Stale-D1 path:** prove exact 90-minute validated-estimate admission/denial through offline integration tests. Estimate-only snapshots must remain explicitly estimated, match the persisted x2 estimator, cover the full reporting gap and fit the complete account-wide reservation envelope under the 75% working ceilings. Malformed, regressed, over-age or over-budget snapshots remain held; status-only reporting must remain available when D1 work is denied.
3. **Production D1 activity lane:** obtain a complete current read-only account-wide usage snapshot and reconcile all Rusty databases, local metering, in-flight/unknown reservations and the 25% reserve. A provider watermark is not available, so any live estimate must remain explicitly estimated and conservatively bounded.
4. **AI:** prove the complete 189-call workload replay; wire every live provider call site to a durable reservation authority (currently not complete); obtain a current Rusty-attributable Workers AI Neuron usage view without making test inference calls.
5. **Durable Objects:** obtain authoritative current account usage for the Free 5 GB storage, 100,000 requests/day, 13,000 GB-s/day, 5 million rows-read/day and 100,000 rows-written/day limits. Namespace/object counts alone do not prove headroom. Do not delete any of the nine Rusty-related namespaces.
6. **Workflows:** no old active Workflow needs draining. Latest list is 52 complete / 27 errored; the summary is 52 complete / 35 errored, with eight terminal errors not returned by the current list. Both report zero queued/running. Preserve terminal history; do not restart, terminate or delete instances.
7. **D1 trigger cost:** retain direct observed evidence for blocked INSERT/DELETE and permitted evidence transitions; resolve the blocked readback-saved→started UPDATE provider attribution before claiming every trigger path has measured billing.
8. **Migrations:** live ledger verification for 0012/0013 is complete. Compare any future migration requirement separately; no migration is authorised by this checklist.
9. **Dependency check:** repeat `npm audit --audit-level=high` on the final exact lockfile and keep the patched overrides.
10. **Owner approval:** merge, schema migration, fence activation, Durable Object seed and Worker deployment are separate production actions; each requires the appropriate explicit approval and exact-source audit.

## Post-deployment checks (not pre-deployment blockers)

- Validate CPU using real deployed natural heartbeats; the Cron CPU acceptance threshold is strictly below 11 ms.
- Verify status-only and normal heartbeat reports in Worker Observability / Notion / Canva.
- Confirm public Moltbook activity only through natural scheduled activity and rendered readback. Never synthesize activity for tests.
- Continue repair-forward; automatic rollback remains disabled. Manual emergency rollback only.

## Safety boundary

No paid upgrade. No synthetic heartbeat, fake public activity, challenge replay, manual production Workflow dispatch, live AI inference, migration, fence activation, Durable Object seed, Worker deploy, or Barry Onions operation was performed as part of this checklist. All nine Durable Object namespaces are treated as Rusty-related and protected from deletion.



## 2027-01-01T16:18:55.469Z UTC — retained Workflow / DO evidence refresh

**Candidate:** PR #1675, code head `02abffea62fe7518602ad749631824ca51b98dea`, draft/unmerged/undeployed. **Production release: 39%.**

- Workflow resource aggregate: 35 errored / 52 complete; zero queued/running/paused/waiting/terminated/unknown/rollingBack. Full retained list: 78 = 52 complete / 26 errored. All 26 retained errors match the previously verified exact allowlist. Two older records expired under three-day Free retention (`rusty-online-20261229154500000`, `rusty-online-20261229161500000`); nine aggregate-only errors remain, seven with no retained identity. No active Workflow backlog exists. **Retained Workflow inventory/drain: 100%.**
- 13 public-write durable steps = 10 unique action IDs; 8 visible, 2 scheduled posts remain uncertain/not-visible. Three legacy thread actions are resolved by positive visible action_outcome and completed jobs despite no submission marker. **Public-action reconciliation: 85%.**
- D1 0012/0013 ledger and full 81-row all-state action_submission inventory verified read-only; all linked. **Migration-ledger readback: 100%; action_submission inventory: 100%.**
- DO namespace inventory: 9/9 SQLite-backed and Rusty-related. SQL storage 47,702,016 bytes = 0.95% of the 5 GB Free allowance (decimal GB). Request, duration/GB-seconds and SQLite rows read/written lack current analytics; **overall DO headroom remains 35%, not a pass**.
- Dependency triage: exact lockfile undici 7.30.5 / ws 8.23.4; prior npm audit high = 0 vulnerabilities. Latest exact-head CI still running.

| Gate | Before | After | Status |
|---|---:|---:|---|
| Retained Workflow inventory / drain | 0% | 100% | No active instances; 26 retained errors classified |
| Public-action reconciliation | 70% | 85% | Two scheduled posts still uncertain |
| Live D1 migration ledger | 0% | 100% | 0012/0013 verified |
| All-state action_submission inventory | 0% | 100% | 81 rows, all linked |
| Natural stale-D1 status-only proof | 0% | 0% | Outstanding |
| Production AI reservation integration | 0% | 0% | D1-backed live path; DO adapter offline-only |
| DO account-wide headroom | 25% | 35% | Storage measured; other daily dimensions missing |
| Dependency advisory triage | 0% | 100% | Prior exact-lockfile npm audit high = zero |
| Production release | 39% | 39% | Blocked |

No migration, live database mutation, DO/Workflow mutation, Worker deployment, public action, billing change or unrelated project operation.



## 2027-01-01T16:30:00Z UTC — AI provider usage observation

Cloudflare account Analytics reports 100 Workers AI invocations on 31 Dec: 60 Gemma 4 26B + 40 GLM 4.7 Flash; 607.2004 Neurons; 55,761 input tokens; 6,366 output tokens; 271,743 ms inference time. `requestSource` is unknown and `tag` empty for all groups; no 1 Jan group was returned. This is aggregate provider usage only, not per-heartbeat or per-reservation proof. No AI inference was issued.

- Account-level provider usage observation: **0% → 100%**.
- Production AI reservation integration / callsite attribution: **0% → 0%**; live runtime remains D1-backed and DO adapter offline-only.
- Full AI workload proof remains blocked; do not equate the 189-call source cap with actual provider consumption.


## 2027-01-01T17:32:00Z UTC — pure offline submission protocol and crash-injection checkpoint

- Added `src/activity-control/submission-protocol.js`: immutable owner identity; append-only transition history; durable `prepared → started` one-time send permit; bounded transport receipt; exact HTTP 200 readback; separate publication and green Verified metadata; fail-closed quarantine and no-resend semantics.
- Added `tests/unit/activity-control-submission-protocol.test.js` with a transactional fixture-storage adapter and injected before/after-commit crashes at claim, transport, readback and settlement boundaries. Exact-head CI has not yet been polled for this new head; do not claim tests pass until verified.
- The fixture is deterministic transactional key/value storage, **not yet the repository's SQLite-backed Durable Object fixture**. Cloudflare SQLite persistence/transaction behavior, cross-isolate concurrency and D1 import parity remain unproven.
- No production Worker/DO binding, D1 integration, public action, AI inference, live resource mutation, deployment or namespace operation. PR #1675 remains draft/open/unmerged/undeployed.
- Stale-D1 activity remains blocked: full D1-independent discovery, notification, drafting, comments, thread participation and posts are not implemented. AI reservation authority remains hard-closed/offline. Account-wide DO requests, GB-seconds and SQLite rows read/written still lack a current complete watermark; 25% provider reserve remains unproven.
- Evidence: `docs/evidence/2027-01-01-offline-submission-protocol.md`.
- Before → after: pure protocol 0%→implemented/CI pending; crash injection 0%→implemented/CI pending; SQLite fixture validation 0%→0%; D1 import parity 0%→0%; D1-independent runtime 20%→20%; production AI authority 0%→0%; account-wide DO headroom 35%→35% (unproven); release 39%→39%.


## 2027-01-01T18:02:27Z UTC — SQLite submission protocol validation update

- Exact tested code head: `63056b5684585989a2a6e812811cecad7c637b2b`. Fast PR feedback on that head passed **3,106/3,106** tests, zero failures, zero skips (run `53176962891`, job `164671701295`). The suite includes the pure reducer and SQLite-backed DO storage tests.
- The storage adapter now uses the actual repository DO pattern: `storage.sql.exec` plus synchronous `storage.transactionSync(() => ...)`, with a persisted `rusty_activity_submissions` table. It no longer assumes a transaction callback argument or Map-backed storage.
- The first Source CI attempt was cancelled; its job was restarted and remains in progress. Do not claim full Source CI/build proof until the restarted job completes on the current head.
- Protocol and SQLite fixture slice: implemented and exact-head fast suite passed. D1→DO import parity, shared atomic caps/lease claim, stale-D1 public runtime, production AI authority and account-wide DO headroom remain open. Production release remains 39%.
- No live Rusty resources, production binding, D1, AI, Workflow, KV, DO namespace, public Moltbook action or deployment were changed.


## 2027-01-01T18:12:00Z UTC — D1 parity and exact-head offline submission validation

- Exact tested source head before this documentation-only update: `e6a34eadaae9b61bf2dbb908ef58a09a6fbc0bce`. PR #1675 remains draft/open/unmerged/undeployed.
- Pure submission transition protocol and SQLite-backed isolated DO fixture are implemented. D1 parity now covers exact action kinds, null reservation for original posts, required reservation for comments/replies/thread actions, sanitised D1 receipt shape and transport vocabulary, and prepared pre-submit no-send completion tied to exact D1 outcome identity.
- Exact-head workflows all PASS: Source CI `53178519394`, fast PR feedback `53178519382`, offline verification `53178519385`, first-pass writing `53178519389`, offline CPU profile `53178519367`. Full offline suite: **3,109 passed / 0 failed / 0 cancelled / 0 skipped**. AI Neuron one-day offline replay, exact-SHA proof, reproducible production build, archive/hash, prebuilt upload dry-run and isolated D1/KV + DO host builds passed.
- Read-only Cloudflare GraphQL: 9 DO namespaces have 47,702,016 bytes current SQLite storage (~45.49 MiB; ~0.89% of 5 GB). Invocation and periodic metrics (requests, duration, CPU, rows read/written) return data only through 2026-12-08; no newer records through 2027-01-01. This is missing current daily evidence, not zero usage.
- Remaining blockers: complete D1→DO import/outcome reconciliation; atomic shared lease/action/reservation/submission authority; full D1-independent stale activity runtime; production AI reservation authority; complete account-wide DO request/duration/row headroom; fresh migration/fence and Workflow/dependency follow-ups. Offline AI ledger is tested (10,000 daily Neurons, 6,748 working, 189 invocations and bucket/parent limits) but production seed remains closed.
- No production Worker/DO binding, D1/KV/AI/Workflow mutation, namespace operation, public Moltbook action, deployment or paid resource was used.
- Evidence: `docs/evidence/2027-01-01-offline-submission-protocol.md`.
- Progress: submission protocol + SQLite fixture 0%→implemented/validated offline; D1 field/receipt parity partial; D1 import/shared claim authority still open; D1-independent runtime 20%; production AI authority 0%; DO storage 0.89% used but daily request/duration/row headroom unproven; production release remains 39%.


## 2027-01-01T18:20:00Z UTC — offline submission protocol gate closed

- PR #1675 exact head: `25aa81be24b4da562db2d5b2e86bac56fa0fa0a7`; draft/open/unmerged/undeployed. Exact-head Source CI, fast PR feedback, offline verification, first-pass writing and CPU profile all passed. Fast lane: 3,111 passed / 0 failed. Full Source CI passed the complete offline suite, one-day AI workload replay, exact-SHA acceptance proof, reproducible build/archive and isolated D1/KV + DO host builds.
- Pure submission reducer, SQLite-backed DO storage adapter, restart/crash injection and D1-compatible no-send evidence are implemented and validated offline. No production binding or integration is authorised by these results.
- **Closed for this slice:** pure transition protocol and SQLite fixture validation.
- **Still open:** D1→DO import completeness/outcome parity; single atomic claim combining lease, caps, pacing, reservation and submission authority; full D1-independent stale-D1 activity runtime and natural status-only proof; production AI reservation authority/provider attribution; current account-wide DO request, GB-seconds and SQLite rows-read/written watermark; 25% provider reserve proof.
- DO storage observation remains 47,702,016 bytes (~45.49 MiB; ~0.95% of decimal 5 GB). Requests, duration/GB-seconds and row metrics lack current records after 8 Dec; missing records are not zero usage or a completeness watermark. DO headroom remains unproven at 35%.
- Production release remains **39% and blocked**. No production Worker/DO binding, D1/KV/AI/Workflow mutation, namespace operation, public action, deployment, paid resource or unrelated project operation occurred.
- Evidence: `docs/evidence/2027-01-01-offline-submission-protocol.md`.


## 2027-01-01T19:47:50Z — durable research ledger storage slice added (offline validation pending)

**Before:** The Activity-Control SQLite store had no dedicated equivalents for D1 research schedules, learning records, scan cursors or history generations. Existing research-record notification storage could not preserve the separate D1 schemas, and there was no version/lease CAS API for imported scan cursors.

**Change:** Added `src/activity-control/research-ledger-store.js` with separate durable SQLite tables matching the D1 field sets for schedules, learning records, scan cursors and history generations. Added the corresponding Activity-Control RPC wrappers and `tests/worker/activity-control-research-ledger.test.js`. The store validates exact timestamps and JSON state, makes learning-record replay immutable/idempotent, uses version + lease compare-and-swap for cursor claims/checkpoints/completion, and requires an unchanged history generation before completing a scan. Research state is not tied to the UTC activity-day seed.

**Safety boundary:** This is storage/API groundwork only. No D1 snapshot projection, production binding, scan dispatch, public-action authority, AI reservation authority or live resource operation was added. Existing production budget-grant rejection remains unchanged. Exact-head CI is running; no pass is claimed yet.

**Code commits:** `4d5bbf8da3b760e8b22c942fc45ac7d4b7723eb3`, `2367d7cb8ea976aa1857706b35cc4a53f8bb71d4`, `36271049361758b1f988044de20937c17810c645`, `b173b48156fb74539dd09c0e506bda842d6ea3c6`.

No production D1/KV/DO/AI/Workflow operation, migration, deployment, heartbeat, public Moltbook action, paid resource or Barry Onions resource was used or changed.
## 2027-01-01T22:47:00Z UTC — snapshot-bound reservation seed builder checkpoint

- Job 7 remains **20%**: the first offline implementation slice now exists in src/activity-control/d1-activity-snapshot-seed.js. It re-verifies one complete fingerprinted D1 snapshot, then derives the community reservation seed and unresolved community/public-usage owner inventories from that snapshot only. It performs no second D1 repository reads.
- Added tests/unit/d1-activity-snapshot-seed.test.js for exact fingerprint binding, settled reservation derivation, tamper rejection and UTC-day validation.
- This does not yet build every seedDay input or perform DO import/acknowledgement. Authoritative post-count readback, heartbeat counts, action manifests, independent account-wide budget grant, atomic target import, fingerprint-bound acknowledgement, both-side readback and crash/restart proof remain open. The helper returns only reservation-derived seed evidence.
- Exact candidate code head: 4c36b99ecd7ac7a4307b4eb87221c5f8c281f593. Exact-head Source CI 53211522500, fast feedback 53211522535, offline verification 53211522565, offline CPU profile 53211522644 and first-pass writing 53211522654 were pending/in progress at checkpoint. Do not transfer prior-head results.
- The earlier lease-acquire cost bound is now 2 reads / 1 write, based on local Wrangler metadata. The two usage-meter fixtures now reserve the 2-read bound; the prepared→started fence assertion accepts either of the two observed fail-closed trigger messages because SQLite trigger ordering differs between adapters. No acceptance protection is weakened.
- No production integration, D1/KV/DO/AI/Workflow operation, migration, fence activation, Worker deployment, heartbeat or public action. No paid resource or Barry Onions resource used.

## 2027-01-01T23:02:00Z UTC — exact-head CI passes; snapshot-seed evidence updated

- Candidate exact code head: 15dbe668f43dd52adde9f66b49c3e0c4c4595186 (PR #1675, still draft/open/unmerged). All five required workflows passed on this exact SHA:
  - Rusty Source CI 53212337546 — passed, including full offline suite, complete one-day AI workload replay, reproducible production builds, deployable-asset archive/hash and exact prebuilt upload dry-run, plus isolated DO host build.
  - Fast PR feedback 53212337664 — passed.
  - Offline verification 53212337558 — passed.
  - Offline CPU profile 53212337583 — passed.
  - First-pass writing regression 53212337591 — passed.
- Job 1 moves to **100%**: its full acceptance condition is now evidenced on one exact candidate SHA. This is source/build proof only, not production deployment approval.
- Job 7 moves from **20% to 25%**: the snapshot-bound community reservation seed builder and tests are included in the passing exact-head CI. It re-verifies the complete snapshot and derives reservation/owner joins only from that generation. It still returns only the reservation-derived slice; it does not yet derive all seedDay inputs, atomically persist a DO acknowledgement, or prove durable DO restart/readback.
- The previous fixture regression was corrected by restoring a complete job→intent→submission→outcome owner lifecycle in the snapshot fixture; validation was not weakened.
- No production resources, migrations, fence activation, Worker deployment, live heartbeat, public Moltbook action or paid resource used. Barry Onions untouched.
## 2027-01-01T23:05:00Z UTC — public-action sender audit added; regression CI pending

- Added docs/evidence/2027-01-01-public-action-sender-fence-audit.md to the PR branch. It maps the legacy scheduled path and durable Workflow path into the shared submitPublicActionWorkUnit() gate, then the single identified MoltbookHeartbeatPlatform.submit() POST adapter.
- Confirmed the legacy scheduled fallback remains in source; production fencing must cover it even if Workflows are normally required. Notification inbox/draft code inspected here does not directly call platform.submit().
- Added an offline regression test proving that when the D1 handoff fence rejects savePublicActionPreparation(), the legacy shared sender does not call beginPublicActionSubmission(), platform.submit(), or receipt persistence. Job 9 remains 85% offline / 0% production until the new exact-head tests pass.
- New code test head 11fe0fb3fdca7eb8f7fbf988e55e7f5eab0bfd9f: writing regression 53212935768 and offline verification 53212935725 passed; offline CPU profile 53212935775 passed. Source CI 53212935723 and fast feedback 53212935707 were still running. PR branch then received documentation-only audit commit 706765c5a5b9eea71af17816ba092c5d227242a9; do not claim checks on that documentation head unless re-run.
- Audit scope remains source-level, not proof of every deployed old Worker/Workflow instance. Production config readback, full deployment inventory, production fence migration, trigger billing, started-send drain and final handoff order remain open.
- Housekeeping correction: evidence note was first created on the default branch because the branch argument was omitted; it was immediately deleted in commit f750ad8bcd7e6ab59403f32944fc16e0d0b3c93a. The note was then created on the intended PR branch in commit 706765c5a5b9eea71af17816ba092c5d227242a9. The default branch no longer contains that file; this did not alter production resources.
## 2027-01-01T23:08:00Z UTC — snapshot-derived heartbeat seed and both fence-path tests pass

- Exact PR candidate head: a6294bd393e1c5aabb8cd91570f163e4084e057b (open, draft, unmerged, undeployed). All five required workflows passed on this exact SHA: Source CI 53213593812; fast feedback 53213593784; offline verification 53213593754; first-pass writing 53213593832; offline CPU profile 53213593882.
- Job 7 advances 25%→30%. The verified-snapshot builder now also derives current-heartbeat comment/reply counts and last-public-action / last-post-attempt pacing timestamps from the same snapshot. Durable started markers provide a lower bound for pacing if the heartbeat summary is absent. New tests cover count aggregation, no-summary marker fallback, invalid heartbeat cap evidence and submissions after seed time. This is still only a partial seed envelope: public daily comment/reply total, verified post count, full seedDay args, DO atomic import acknowledgement and durable restart/readback remain open.
- Job 9 advances 85%→90% offline / remains 0% production. Added and passed a Workflow-path test proving a fenced preparation fails before a public-submit work unit exists; the legacy helper test proves the Cron fallback cannot call start-marker, POST or receipt after fenced preparation. Production migration and deployed-version/Workflow inventory remain open.
- Job 1 remains 100% on exact head a6294bd...; the exact-head five-workflow proof includes full offline suite, AI replay, reproducible build, deployable-asset manifest/archive and isolated DO host dry-run. No deployment occurred.
- No production D1/KV/DO/AI/Workflow operation, migration, fence activation, Worker deployment, heartbeat, public Moltbook action or paid resource. Barry Onions untouched.
## 2027-01-01T23:08:00Z UTC — heartbeat pacing fields derived from verified snapshot; exact-head CI green

- Candidate code head: `a6294bd393e1c5aabb8cd91570f163e4084e057b`. All five required workflows passed on this exact SHA: Source CI `53213593812`; fast PR feedback `53213593784`; offline verification `53213593754`; first-pass writing `53213593832`; offline CPU profile `53213593882`.
- Source CI passed the complete offline test suite and the established AI workload replay/build/asset-manifest/dry-run stages. No deployment occurred.
- `buildD1CommunitySeedFromVerifiedSnapshot()` now also returns `heartbeatCounts`, `lastPublicActionAt` and `lastPostAttemptAt`. It reads the persisted `heartbeat_state` row and all action-submission start markers from the same verified snapshot. A submission start marker covers the crash window where the send started but `completeHeartbeat` had not yet persisted its summary.
- Heartbeat cap extraction is deliberately bounded to the last persisted comment lane and matching discussion/notification counters. It does not claim to reconstruct a complete 48-slot historical count ledger. Full daily heartbeat-count parity remains to be proven before handoff.
- Added fixture tests for same-snapshot count/pacing derivation, submission-marker fallback, invalid cap evidence and a future-dated submission. No D1 reads were added after snapshot verification; no validation was relaxed.
- Job 7 moved **25% → 30%**. Remaining: complete action/manifest inventory and unresolved-state derivation; separate external verified public post-count evidence and account-wide budget grant; atomic DO seed + fingerprint acknowledgement; exact both-side readback; crash/replay/conflict/tamper/restart proof.
- Job 1 remains **100%** for the tested code SHA. PR #1675 remains open/draft/unmerged/undeployed. The candidate code head is the exact SHA above; documentation-only commits after it do not alter the tested code.
- Overall production-release progress remains **39% — BLOCKED**. No natural stale-D1 heartbeat proof, production fence, D1-independent runtime, live AI reservation authority, provider request-level attribution, full D1/DO headroom or separate production approvals were cleared.
- No production D1/KV/DO/AI/Workflow operation, migration, fence activation, Worker deployment, heartbeat or public Moltbook action. No paid resource or Barry Onions resource used or changed.
## 2027-01-01T23:26:00Z UTC — snapshot seed count/action inventory and public post-count proof contract validated

- Exact tested code SHA: `bb7391930d4e55ebb721cc5f16b2eb7b8cfec873`. All five required workflows passed on this exact SHA: Source CI `53215741196`; fast PR feedback `53215741109`; offline verification `53215741128`; first-pass writing `53215741188`; offline CPU profile `53215741140`.
- Source CI passed 3,268 tests with 0 failures, including the full D1 snapshot-seed suite, one-day AI replay, repeatable production build, deployable asset archive/manifest, exact prebuilt upload dry-run and isolated D1/KV/DO-host dry-runs.
- `deriveSharedCommentReplyBudgetCounts()` now reproduces the D1 shared comment/reply ledger rule from the same verified snapshot: settled rows contribute actual usage, pending/unknown contribute their estimate, and released rows are excluded. The source-ready gate remains closed if pending or uncertain usage remains.
- `derivePublicActionInventory()` now counts pending and unknown action states from the pinned snapshot. A started/receipt-saved send or uncertain readback remains unknown and blocks readiness. Positive public visibility requires the existing public-readback visibility evidence; no green badge is required. The explicitly supported legacy completed-thread case is preserved.
- The seed builder no longer treats `postCountByUtcDate` as public posts. That D1 field counts started submission markers only and is exposed separately as `d1SubmittedPostAttempts`. `dailyCounts.postsCommitted` is accepted only from a separate complete, paginated, exact-profile public feed readback for Rusty, with unique post IDs and UTC-day filtering.
- Added tests for settled/pending/unknown/released budget totals; exact public-profile post-count proof, pagination and duplicate/count mismatch rejection; legacy visible-thread evidence; and started actions blocking seed readiness.
- Job 7 moved **35% → 40%**. Remaining: prove full daily heartbeat-count parity (current D1 singleton only supplies the latest persisted comment lane/counters); supply/review an action manifest batch or explicitly prove the inventory empty; obtain the real public profile readback; obtain independent account-wide DO budget grant; atomically import seed and acknowledge the exact fingerprint; compare both sides; prove crash, replay, conflict, tamper and durable restart behavior.
- `seedArguments.manifests` remains deliberately empty and `manifestImportStatus` remains withheld. `sourceReady` means the D1-owned source evidence is complete, not that the DO seed is authorised or imported. Required external inputs still include the reviewed manifest batch/explicit-empty inventory and independent DO budget grant; the public-profile readback is also required when absent.
- Overall production-release progress remains **39% — BLOCKED**. PR #1675 remains draft/open/unmerged/undeployed. No production D1/KV/DO/AI/Workflow operation, migration, fence activation, Worker deployment, heartbeat or public Moltbook action occurred. No paid resource or Barry Onions resource was used.


## 2027-01-01T23:54:00Z UTC — Job 7 fixture handoff completed end-to-end; exact-head CI green

- Candidate code SHA: `6f5dbc988250daf9aa0b122173ab8f98689f74e9`. All five required workflows passed on this exact SHA: Source CI `53218917936`; fast PR feedback `53218917891`; offline verification `53218917919`; first-pass writing `53218917896`; offline CPU profile `53218918004`.
- Source CI passed `3,291` offline tests with `0` failures, the one-day AI workload replay, exact-commit proof generation, reproducible production build, deployable-asset hash/archive, exact prebuilt upload dry-run, proof and manifest upload, and isolated D1/KV/DO-host dry-runs. These were repository/fixture operations only; no production deployment or live Cloudflare resource operation occurred.
- Added full 48-slot heartbeat reconstruction coverage from started submission markers; a 49th distinct slot is rejected. Existing same-snapshot heartbeat summary and durable-marker fallback remain covered.
- Added an end-to-end fixture test: stage one verified eight-section snapshot; append and verify every page; reconstruct the exact fingerprint; build the D1-owned seed; require fingerprint-bound explicit-empty manifest review and a separate fixture budget grant; atomically seed the fixture Activity-Control store; read back the exact fingerprint, section counts and daily counters; recreate the state machine and verify durable acknowledgement.
- The fixture handoff coordinator and state-machine tests cover pre-commit rollback, post-commit crash recovery, restart, exact idempotent replay, same-day fingerprint conflict, stored-field tampering, and immutable snapshot acknowledgement.
- Job 7 moves from **40% offline to 50% offline / 0% production**. The offline end-to-end path is now proven. Remaining: production D1 snapshot/readback, real public-profile feed evidence, independently verified account-wide DO grant, production fence/target integration, and exact production-side readback/restart parity.
- Job 1 is **100%** on the exact SHA above. Overall production-release progress remains **39% — BLOCKED**; fixture success does not clear production gates.
- PR #1675 remains open/draft/unmerged/undeployed. No production D1/KV/DO/AI/Workflow operation, migration, fence activation, Worker deployment, heartbeat or public Moltbook action occurred. No paid resource or Barry Onions resource was used or changed.


## 2027-01-02T00:11:00Z UTC — Job 9 community sender moved behind durable submission markers; validation pending

- Current candidate code head: `4c146926cc64e1a338b262ffb0b692a10950223a`. Last fully green exact code head remains `6f5dbc988250daf9aa0b122173ab8f98689f74e9`.
- The follow-agent/thread-participation executor now requires preparation, atomic start, receipt save and definitive readback completion markers before reporting a completed action. The prepared marker is bound to the community reservation key; it is written while the job is queued, then the job is moved to running, then start is claimed. The network adapter is called only after a `started` result.
- The D1 repository permits preparation from queued or running state, while `beginPublicActionSubmission` remains running-only. The local fixture's legacy-job trigger now permits a running transition only if an action_submission marker already exists for that job; the one-way marker fence still blocks prepared→started after activation.
- Unit, application and D1 fence tests were updated. These changes are **not yet validated**: no workflow run or combined commit status was returned for current candidate SHA `4c146926...`. Job 9 remains 65% offline / 0% production. Job 1 is 90% until exact-head CI/build proof is restored.
- Audit details: `docs/evidence/2027-01-02-community-action-submission-marker-integration.md`.
- PR #1675 remains open/draft/unmerged/undeployed. No live Cloudflare resource, production migration/fence, Worker deployment, heartbeat, public Moltbook action or paid resource was used. No Barry Onions resource was touched.


## 2027-01-02T00:21:00Z UTC — retry identity and community D1 start cost bound added; latest candidate awaits CI

- Latest candidate code SHA: `47157fed0a541f30c43ee0ee47f5ee53ab2bb8f8`. Last fully green code SHA remains `6f5dbc988250daf9aa0b122173ab8f98689f74e9`.
- Previous exact candidate `b14e1be1365c97b7346f429ce76285d38ce3980a`: offline CPU profile failed one test (154/155 passed), a readback-only recovery fixture without a stored community intent pointer. The implementation now falls back to the existing legacy intent ID during readback-only recovery. Fast feedback is still running on that previous head; Source CI was cancelled as the branch advanced.
- Added per-attempt community intent identity. Attempt 1 and a confirmed no-send retry use distinct action-intent IDs and idempotency keys; the job stores the current intent ID, reservation key and attempt number. Earlier marker/receipt/outcome history is not overwritten. Readback-only recovery loads the stored attempt intent rather than creating a fresh one.
- Added a D1 runtime regression for a confirmed no-send followed by a retry, asserting distinct attempt keys and separate readback-saved markers.
- The D1 community start SQL uses query ID `heartbeat-public-action-community-submission-start-write`; it previously had no explicit cost-policy entry and therefore threw before authorising POST. Added a reviewed provisional bound of **4 rows read / 2 rows written**, matching its bounded owner/outcome/reservation guards and submission-row/state-index update. Exact-head Source CI and local metering proof remain required.
- No percentage increase: Job 9 remains **65% offline / 0% production**; Job 1 remains **90%** until all five required workflows and build proof pass on the current exact SHA. Overall production release remains **39% — BLOCKED**.
- No live production resources or public actions used; PR #1675 remains draft/open/unmerged/undeployed.


## 2027-01-02T00:23:00Z UTC — prior test failures diagnosed and corrected; current candidate awaits rerun

- Current candidate code SHA: `b4d18454816bcd39b1d0a748758e8fd6ffacba06`. Last fully green exact code SHA remains `6f5dbc988250daf9aa0b122173ab8f98689f74e9`.
- Previous exact candidate `b14e1be...` fast feedback completed with **3,282/3,297 passing (15 failing)**. Failures traced to missing durable-marker test doubles, missing community reservation binding in older fixtures, the unapproved D1 query ID for community start, a readback-only legacy intent fallback, and the old badge gate incorrectly converting visible publication into uncertain status.
- Previous CPU profile completed with **154/155 passing**; the remaining readback-only recovery failure is fixed by loading the legacy intent ID when no per-attempt pointer exists.
- Corrections in current candidate: complete marker test doubles; reservation-bound D1 fixtures; explicit 4-read/2-write community start query bound; unique action-intent IDs/idempotency keys for each community attempt; legacy readback-only fallback; public visibility PASS independent of green badge; D1 runtime retry regression for distinct attempt identities.
- Full Source CI on previous candidate was cancelled during branch advancement, not a test failure. No workflows have yet returned for current candidate `b4d1845...`. Job 9 stays **65% offline / 0% production**; Job 1 stays **90%** pending all five workflows on current exact code SHA.
- No production resource, migration, fence activation, Worker deployment, heartbeat, public action or paid resource used. PR #1675 remains draft/open/unmerged/undeployed.


## 2027-01-02T00:26:00Z UTC — current candidate exact-head validation running

- Current candidate code SHA: `6800158d07557ccce90cf8c74f97a31321094ab3`. Last fully green exact code SHA remains `6f5dbc988250daf9aa0b122173ab8f98689f74e9`.
- Exact-head first-pass writing `53222721539` and offline verification `53222721602` passed. Source CI `53222721531`, fast feedback `53222721530` and isolated CPU profile `53222721526` are in progress.
- The previous CPU profile failure was the legacy readback-only recovery expecting the original action-intent ID; current candidate preserves the original ID for old held jobs without a per-attempt pointer. The new D1 retry test, per-attempt intent identity, explicit community-start query bound and public-visibility PASS rule are included in this candidate.
- Job 9 remains **65% offline / 0% production** until exact-head acceptance evidence passes. Job 1 remains **90%**. Overall production release remains **39% — BLOCKED**.
- PR #1675 remains open/draft/unmerged/undeployed. No production resource, migration, fence activation, Worker deployment, heartbeat, public action or paid resource was used.


## 2027-01-02T00:50:00Z UTC — follow-agent D1 fence test and audit correction

- Latest PR head at checkpoint: `65723a7a8e34bd3b76d417781c8fda7a8d575734`; candidate remains open/draft/unmerged/undeployed.
- Added actual-D1 fixture regression for `follow-agent` to complement the existing actual-D1 `thread-participation` regression. The test proves the active one-way fence blocks preparation before any external submit call. It is offline fixture evidence only and awaits exact-head CI.
- Corrected the opening conclusion in `docs/evidence/2027-01-02-legacy-public-action-send-path-audit.md`: the previously suspected unmarked D1 community POST path was superseded by durable prepared/started markers. The separate DO/Activity-Control adapter still fails closed pending atomic claim integration.
- Job 9 remains **65% offline / 0% production**; no percentage increased before the new regression passes exact-head CI. Job 1 remains 90%; overall release remains 39% blocked.
- Next: validate the new follow-agent regression and full Source CI on the final exact PR head; then continue all-entrypoint audit, production fence migration design and pre-fence started-send reconciliation.
- No production D1/KV/DO/AI/Workflow operation, migration, fence activation, deployment, heartbeat, public Moltbook action or Barry Onions resource was used.


## 2027-01-02T00:57:00Z UTC — exact PR head fully green; Job 1 closed

- Exact PR head `fb9f184ce166ac57bc934c9f3df0dafa5d559eff` passed all five required workflows: Source CI `53225937570`; fast PR feedback `53225937588`; offline verification `53225937618`; first-pass writing `53225937635`; offline CPU profile `53225937589`.
- Source CI passed the full offline test suite, complete one-day AI Neuron workload replay, exact-commit offline proof, reproducible production build, deployable-asset hash/archive, exact prebuilt upload dry-run, proof/manifest upload and isolated D1/KV/DO-host build/dry-runs. No production deployment occurred.
- Job 1 advances **90% → 100%**. Job 9 remains **70% offline / 0% production**; its actual-D1 `follow-agent` and `thread-participation` fence regressions are now validated. Overall production-release progress remains **39% — BLOCKED** because production fence/cutover, D1→DO parity, live resource evidence and explicit approvals remain open.
- PR #1675 remains open/draft/unmerged/undeployed. No live Rusty resources or public Moltbook actions were changed; Barry Onions remains untouched.


## 2027-01-02T00:59:00Z UTC — migration source lineage reconciliation (Job 15)

- The recorded production ledger has migrations 1–13 applied, but candidate branch files 0010/0011 differed from canonical `main` definitions. This mismatch would make the source history misleading and could cause future migration numbering collisions.
- Restored exact canonical `main` versions of migrations 0010, 0011, 0012 and 0013 into the candidate branch. Existing 0001–0009 files are preserved. No migration was executed; this is source-history alignment only.
- Job 15 is **100% offline / 0% production change** once the four file contents are verified against `main`. The next new migration must be numbered after 0013; the public-action authority-fence migration remains a separate Job 9 task and is not created/applied here.
- Previous candidate `fb9f184ce166ac57bc934c9f3df0dafa5d559eff` passed all five workflows: Source CI `53225937570`, fast feedback `53225937588`, offline verification `53225937618`, first-pass writing `53225937635`, CPU profile `53225937589`. Source CI passed 3,299/3,299 tests, one-day AI replay, exact-SHA proof, reproducible build and isolated dry-runs; artifact retained.
- Migration-source alignment changes the candidate head; Job 1 returns to **90%** until all five workflows pass on the new exact head. Job 9 remains 70% offline / 0% production; overall release remains 39% blocked.
- No production D1/KV/DO/AI/Workflow operation, migration, fence activation, binding, seed, deployment, heartbeat, public action or Barry Onions resource was used.


## 2027-01-02T01:02:00Z UTC — migration lineage reconciled; exact-head CI green

- Canonical migration files `0010`–`0013` in the candidate match their `main` blobs byte-for-byte. The PR compare confirms no changes to prior migration source files 0001–0009 in this alignment. No SQL was executed and no production ledger was changed.
- Exact PR head `5d838a48bcf8eb74bdeb7098d56d95d6b0664fd5` passed all five workflows: Source CI `53226443294`; fast feedback `53226443236`; offline verification `53226443275`; first-pass writing `53226443304`; offline CPU profile `53226443260`.
- Source CI passed 3,299 offline tests (0 failures), one-day AI replay, exact-SHA proof, reproducible production build, deployable-asset hash/archive, exact prebuilt upload dry-run, proof/manifest upload and isolated D1/KV/DO-host dry-runs.
- Job 15 is **100% offline / 0% production change**. Job 1 is **100%** on this exact head. Job 9 remains **70% offline / 0% production**. Overall production release remains **39% — BLOCKED** because production fence/cutover, runtime parity, provider/resource proof and approvals remain open.
- PR remains draft/open/unmerged/undeployed. No production resources, migration, binding, Worker deployment, heartbeat or public Moltbook action was used; Barry Onions untouched.


## 2027-01-02T01:03:00Z UTC — production fence review spec completed offline

- Added `docs/evidence/2027-01-02-proposed-production-fence-migration-review.md` as a design-only specification, not a production migration. It defines the one-way fence semantics, blocked transitions, permitted GET-only terminal updates, cutover preconditions, required offline test matrix and explicit non-goals.
- Source-level Worker/Workflow entrypoint map is recorded in `docs/evidence/2027-01-02-legacy-public-action-send-path-audit.md`. The deployed Worker-version/configuration and existing Workflow instance inventory remains unverified and requires separate read-only production authorisation.
- Job 9 advances **70% → 75% offline / remains 0% production**. No migration file was created or applied. Job 15 remains **100% offline / 0% production change**; Job 1 remains **100%** on exact code head `5d838a48bcf8eb74bdeb7098d56d95d6b0664fd5`. Overall production release remains **39% — BLOCKED**.
- PR #1675 remains draft/open/unmerged/undeployed. No production resources or public actions were touched.


## 2027-01-02T01:10:00Z UTC — proposed fence SQL review tightened; exact-head CI reopened

- The proposed one-way fence SQL remains evidence-only at `docs/evidence/proposed-0014_public_action_authority_fence.sql`, outside `migrations/`. The temporary `migrations/0014...` file was removed before completion; no production migration file remains and no SQL was executed.
- Offline D1 tests now apply the evidence-only draft. New coverage includes started submission inserts, record_type conversion into action_submission, immutable owner/identity fields, matching action_outcome before readback-saved, receipt object/timestamp requirements, no-send prepared closure, and legacy community start denial.
- Review found an important unresolved bypass dependency: the legacy-community trigger currently permits a running job when a linked prepared marker exists, because current repository ordering requires job-running before prepared→started. Older deployed code that creates a prepared marker but skips beginPublicActionSubmission could still be unsafe. Drain all such versions/instances or redesign the ordering before activation. Job 9 remains **75% offline / 0% production**.
- Previous exact head `5d838a48bcf8eb74bdeb7098d56d95d6b0664fd5` passed all five workflows. Intermediate head `805d974f6fcb2855034c378f0695d6eff9532fdb` passed fast feedback `53226970474`, offline verification `53226970533`, first-pass writing `53226970459` and CPU profile `53226970515`; Source CI `53226970523` was cancelled. Current head `9669d0836a519185802824af4322e243790f2400` has no exact-head run set yet, so Job 1 is **90%**.
- Overall production release remains **39% — BLOCKED**. PR #1675 remains draft/open/unmerged/undeployed. No production D1/KV/DO/AI/Workflow resource, migration, fence activation, binding, seed, Worker deployment, heartbeat, public action, paid resource or Barry Onions resource was changed.


## 2027-01-02T01:12:00Z UTC — migration lineage duplicates retired; regression guard added

- Confirmed the candidate had duplicate 0010/0011 migration IDs. Removed the branch-local `0010_pending_action_submissions_index.sql` and `0011_recoverable_held_jobs_due_index.sql` from active `migrations/`; retained their names, purpose and replacement mapping in `docs/evidence/2027-01-02-retired-duplicate-migration-candidates.md`.
- Updated `tests/helpers/d1.js` to apply canonical migrations 0010–0013. Verified candidate/main blob SHAs match exactly: 0010 `dccb85ea0dc0a33b87e2302dfb4c29a990b40a3f`, 0011 `ab8188ff7a1c94e1c1c042e5da0444473d2d923a`, 0012 `70b27786d4cef55c77d436bf4f7a4347fba162c9`, 0013 `510d0639d306983a2a4daec706bfd81016bb4161`.
- Added `tests/persistence/migration-source-lineage.test.js` to prevent duplicate IDs, retired helper paths and an unapproved 0014 migration from returning. Job 15 remains **100% offline / 0% production change**.
- Latest current PR head: `5c198f98c29fa1c46fdecebdaa124f3a59175b15`. Current-head workflows have not yet been returned. Job 1 remains **90%**; Job 9 **75% offline / 0% production**; overall release **39% — BLOCKED**.
- No live D1 query, production migration, fence activation, binding, seed, Worker deployment, heartbeat, public action or Barry Onions resource was used or changed.


## 2027-01-02T01:16:00Z UTC — generic D1 public-action fence draft

- Proposed SQL now blocks new D1 job starts for all five public-action kinds, regardless of submission-marker presence; it also blocks inserting an already-running public-action job. Both old and new kind values are checked on updates. Same-state progress on pre-fence running jobs remains allowed for drain evidence only.
- Community executor catches the fence error, persists a held state and returns zero public writes. Actual-D1 regressions cover marker-backed community start, missing-marker post/comment/reply starts, reservation-key stripping, reason spoofing, running inserts and GET-only terminal recovery.
- This resolves the prepared-marker bypass in the draft, but the latest source/test changes still need exact-head CI. Job 9 remains **75% offline / 0% production**. Job 15 remains **100% offline / 0% production change**. Job 1 remains **90%**. Overall release remains **39% — BLOCKED**.
- The draft remains under `docs/evidence/`, not `migrations/`. No production migration, fence activation, D1 query/write, Worker deployment, heartbeat or public action was performed.


## 2027-01-02T01:18:00Z UTC — public-action relabel bypass closed in proposed fence

- The proposed fence update trigger now blocks an already-running non-public job from being relabelled into any of the five public-action kinds while remaining running. The old/new kind check is null-safe. An actual-D1 regression covers `discovery`→`post` relabelling after activation.
- The fence also blocks all new public-action job starts/inserts regardless of marker presence. Same-state progress on pre-fence running jobs is still permitted for drain evidence; all active instances and started sends must be drained/quarantined before activation.
- `executeCommunityActionJob` catches the fence error, saves a held job and returns zero public writes. The latest source/test changes still await exact-head CI. Job 9 remains **75% offline / 0% production**; Job 15 **100% offline / 0% production change**; Job 1 **90%**. Overall release **39% — BLOCKED**.
- PR remains draft/open/unmerged/undeployed. The fence SQL remains evidence-only under `docs/evidence/`; no live D1 or public action occurred.


## 2027-01-02T01:19:00Z UTC — current head checkpoint after public-action fence refinements

- Current PR #1675 head: `fcc1c52b72cf9d2dd9bbb7ac538c577f6b754d91`. No workflow runs have been returned for this exact head. The latest fully green exact head remains `5d838a48bcf8eb74bdeb7098d56d95d6b0664fd5`; current code/test changes remain unvalidated by the complete five-workflow set.
- Job 9 remains **75% offline / 0% production**. Proposed fence now blocks all five public-action job kinds from entering running, rejects running-job relabel into a public-action kind, and has actual-D1 coverage for marker-backed and unmarked legacy paths. Exact-head CI remains the next acceptance gate.
- Job 15 remains **100% offline / 0% production change**. Canonical 0010–0013 source matches `main`; duplicate IDs retired; helper applies canonical migrations; lineage regression test is included.
- Job 1 remains **90%**; overall production release remains **39% — BLOCKED**. No production migration, live D1 operation, fence activation, Worker deployment, heartbeat, public action or Barry Onions resource was used or changed.


## 2027-01-02T01:26:00Z UTC — exact-head validation complete and fence regression corrected

- Current PR #1675 exact head: `28ad177b2eab3e2b5be49eb46b5c9b4ae839c927`. PR remains open, draft, unmerged and undeployed.
- All five required workflows passed on that exact SHA:
  - Source CI `53228992403`
  - Fast PR feedback `53228992368`
  - Offline verification `53228992369`
  - First-pass writing `53228992388`
  - Offline CPU profile `53228992411`
- Source CI full offline suite: **3,302 passed, 0 failed**. It also passed the one-day AI workload replay, exact-SHA proof generation, reproducible production build, deployable-asset hash/archive, exact prebuilt upload dry-run, proof/manifest upload, and isolated D1/KV/DO-host dry-runs. Retained artifact: `rusty-production-candidate-28ad177b2eab3e2b5be49eb46b5c9b4ae839c927` (3,164,826 bytes; expiry 2027-02-01 01:25 UTC).
- The fast lane first exposed three fence-related test failures. The executor's fence matcher was broadened to recognise both submission-insert and public-job-start fence errors; denied preparation now returns held / `public-action-authority-fenced` / zero public writes. The repository test now expects the generic fence to reject queued→running before a new marker can be prepared. The application expectation was updated to the explicit fence reason. All three regressions now pass in the 3,302-test exact-head suite.
- Job 1 advances **90% → 100%**. Job 9 advances **75% → 80% offline / remains 0% production**. Job 15 remains **100% offline / 0% production change**. Overall production release remains **39% — BLOCKED** because live snapshot, resource headroom, deployed Worker/Workflow inventory, started-send drain, production fence, target parity and explicit approvals remain outstanding.
- No production D1/KV/DO/AI/Workflow operation, migration, fence activation, binding, seed, Worker deployment, heartbeat, public Moltbook action, paid resource or Barry Onions resource was used or changed.


## 2027-01-02T01:31:00Z UTC — fence regression test fixture ordering correction

- Exact current candidate `fabe92d24cfa6f9c6bd3ab15ba388d8c11487000` Source CI completed with 3,303/3,304 tests passing. The one failure was in `tests/persistence/d1-public-action-authority-fence.test.js`: the accepted-outcome prepared marker was inserted after the fence activation, correctly rejected by the new submission-insert trigger before the intended no-send transition assertion could run.
- Correct the fixture order by inserting the prepared marker and its accepted transport outcome before fence activation, then retain the post-activation assertion that a prepared marker with accepted transport outcome cannot be closed as a no-send readback. This is a test setup correction, not a relaxation of the fence.
- Current-head fast feedback `53229519424` is still running; Source CI `53229519317` failed due to this one test setup error; offline verification `53229519295`, CPU profile `53229519287` and first-pass writing `53229519284` passed. Job 1 remains **90%** until all five workflows pass on the corrected exact SHA. Job 9 remains **80% offline / 0% production**; Job 15 **100% offline / 0% production change**; overall release **39% — BLOCKED**.
- No production D1/KV/DO/AI/Workflow operation, migration, fence activation, binding, seed, deployment, heartbeat, public action or Barry Onions resource was used.


## 2027-01-02T01:34:00Z UTC — fence alias/rollback and no-send evidence validated

- Current PR #1675 head: `2b1f9d6f52a6708194aa913dd403071aac74a872`. PR remains open/draft/unmerged/undeployed.
- All five required workflows passed on this exact SHA: Source CI `53229885725`, fast feedback `53229885747`, offline verification `53229885768`, first-pass writing `53229885780`, CPU profile `53229885826`.
- Source CI full offline suite: **3,304 passed, 0 failed**. One-day AI workload replay, exact-SHA proof, reproducible production build, deployable-asset hash/archive, exact prebuilt upload dry-run, proof/manifest upload and isolated D1/KV/DO-host dry-runs passed. Artifact `rusty-production-candidate-2b1f9d6f52a6708194aa913dd403071aac74a872` retained (3,164,825 bytes; expiry 2027-02-01 01:33:46 UTC).
- Added and passed offline SQL tests for `INSERT OR REPLACE` of prepared submissions, queued→running public-job UPSERT, already-running public-job REPLACE, fence singleton REPLACE/UPSERT and schema/trigger transaction rollback after a forced CHECK failure. The draft also now rejects prepared→readback closure unless the linked durable outcome explicitly says `not-sent` or `disabled`; accepted/ambiguous transport outcomes cannot be disguised as no-send.
- Job 1 remains **100%**. Job 9 advances **80% → 85% offline / 0% production**. Job 15 remains **100% offline / 0% production change**. Overall release remains **39% — BLOCKED**.
- Remaining Job 9 offline proof: protect action_outcome provenance/append-only history and finish D1 billing attribution for the trigger matrix. Production blockers remain deployed Worker/Workflow inventory, pre-fence started-send drain/quarantine, immutable snapshot/import acknowledgement, D1→DO target parity and separate approvals.
- No production D1/KV/DO/AI/Workflow operation, migration, fence activation, binding, seed, Worker deployment, heartbeat, public Moltbook action, paid resource or Barry Onions resource was used or changed.


## 2027-01-02T01:39:00Z UTC — action_outcome provenance and exact-head validation passed

- Current PR #1675 exact head: `1931b07f6af6c0b4a4cc918316023ef38eb10c16`. PR remains open/draft/unmerged/undeployed.
- All five required workflows passed on this exact SHA: Source CI `53230407635`, fast feedback `53230407611`, offline verification `53230407627`, first-pass writing `53230407640`, CPU profile `53230407598`.
- Source CI full suite: **3,305 passed, 0 failed**. One-day AI workload replay, exact-SHA proof, reproducible production build, deployable-asset hash/archive, exact prebuilt upload dry-run, proof/manifest upload and isolated D1/KV/DO-host dry-runs passed. Artifact `rusty-production-candidate-1931b07f6af6c0b4a4cc918316023ef38eb10c16` retained (3,164,829 bytes; expiry 2027-02-01 01:38:20 UTC).
- The proposed fence now protects `action_outcome` provenance: new outcome inserts require a matching pre-fence submission marker; prepared markers accept only explicit `not-sent` / `disabled` and `not-visible` evidence; existing outcomes can only append exactly one history entry while preserving all previous entries and matching the top-level record; deletion and replacement are blocked. Offline tests cover valid append, top-level rewrite, prior-history tampering, delete, replacement and orphan insertion.
- Job 1 remains **100%**. Job 9 advances **85% → 90% offline / 0% production**. Job 15 remains **100% offline / 0% production change**. Overall production release remains **39% — BLOCKED**.
- Remaining Job 9 work: D1 provider billing attribution. Production cutover still requires deployed Worker/Workflow inventory, pre-fence started-send drain/quarantine, immutable production snapshot/import acknowledgement and D1→DO parity. Legacy outcome rows without append-only history must be classified and drained/quarantined before activation.
- No production D1/KV/DO/AI/Workflow operation, migration, fence activation, binding, seed, Worker deployment, heartbeat, public Moltbook action, paid resource or Barry Onions resource was used or changed.


## 2027-01-02T01:40:00Z UTC — dashboard pointer reconciled after evidence update

- The current PR head is `fd5171f4e8211252130f4eac42b1dfedbe027064`, a documentation-only follow-up to exact code/test head `1931b07f6af6c0b4a4cc918316023ef38eb10c16`.
- All five workflows remain green on the unchanged code/test head `1931b07f6af6c0b4a4cc918316023ef38eb10c16`: Source CI `53230407635`, fast feedback `53230407611`, offline verification `53230407627`, first-pass writing `53230407640`, CPU profile `53230407598`. Full suite 3,305/3,305.
- Job 1 remains 100%; Job 9 90% offline / 0% production; Job 15 100% offline / 0% production change; overall production release remains 39% blocked.


## 2027-01-02T01:42:00Z UTC — Job 10 Activity-Control atomicity audit

- Source audit confirms the current RustyActivityControlStateMachine.claimAction() is internally transactional for heartbeat-lease ownership, seeded day/budget grant, daily caps, per-heartbeat cap, profile pacing, shared public-action spacing and action start. For thread actions it also transitions the linked community reservation to started and verifies budget parity inside that same transaction.
- The surrounding port is not yet one atomic authority: reserveCommunityAction() is a separate transaction and does not itself require a heartbeat lease; submissionProtocol.prepare() and .apply() each open their own transaction; the wrapper exposes claimAction, prepareSubmission and applySubmission separately. claimAction() does not transition the submission protocol to started in the same transaction. The thread-specific reservation linkage does not yet prove ordinary-comment and notification-reply reservation ownership is consumed atomically.
- Production config wrangler.production-live.jsonc has D1, AI and Workflow bindings but no Activity-Control Durable Object binding. src/activity-control/index.js exports a plain class whose default fetch returns 404; src/worker/index.js exports only the retired RustyCoordination class (410). runtime-factory.js has no Activity-Control port binding. This is deliberate while budget/headroom proof is incomplete.
- The DO seed gate is permanently closed in production: RustyActivityControl passes verifyBudgetGrant: () => false; seedDay() therefore rejects with account-wide-durable-object-budget-unverified. No seed, namespace binding or live DO call can occur through the current production Worker.
- Job 10 remains 20%. The next source implementation is a single transaction covering lease check, action claim, community reservation start, submission prepared→started transition and send-permit persistence, with exact owner identity binding and crash/replay tests. Keep the production binding absent and verifier closed until the account-wide resource proof and explicit approval.


## 2027-01-02T01:47:00Z UTC — transaction-internal submission primitive validated

- Current PR #1675 exact head: `865a3d5aed03bb9f5fdf6578adff9dbd28e5269e`; PR remains open/draft/unmerged/undeployed.
- All five required workflows passed on this exact SHA: Source CI `53231314859`, fast feedback `53231314776`, offline verification `53231314769`, first-pass writing `53231314761`, CPU profile `53231314824`.
- Source CI full suite: **3,306 passed, 0 failed**. One-day AI workload replay, exact-SHA proof, reproducible production build, deployable-asset hash/archive, exact prebuilt upload dry-run, proof/manifest upload and isolated D1/KV/DO-host dry-runs passed. Artifact `rusty-production-candidate-865a3d5aed03bb9f5fdf6578adff9dbd28e5269e` retained (3,164,828 bytes; expiry 2027-02-01 01:46:48 UTC).
- New submission protocol primitives `readSubmissionInTransaction` and `applySubmissionInTransaction` are now used by the public store methods. DO-SQLite test invokes the apply primitive inside an outer transaction, injects a pre-commit crash and confirms the submission remains prepared; a successful outer transaction starts it; exact replay returns `postAllowed=false`.
- Job 10 advances **20% → 25%**. This is a tested building block only; the atomic transaction spanning lease, action claim, community/public-action reservation and submission send permit is still absent. Job 9 remains **90% offline / 0% production**; Job 1 **100%**; Job 15 **100% offline / 0% production change**. Overall release remains **39% — BLOCKED**.
- No production D1/KV/DO/AI/Workflow operation, migration, binding, seed, Worker deployment, heartbeat, public action, paid resource or Barry Onions resource was used or changed.
