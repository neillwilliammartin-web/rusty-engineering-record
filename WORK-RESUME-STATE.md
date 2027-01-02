## 2027-01-01T22:34:00Z UTC — master deployment checklist and percentages established

- User requested a complete list of remaining deployment work with completion percentages and ongoing maintenance.
- Master source of truth: `DEPLOYMENT-READINESS-CHECKLIST.md`, top section “MASTER DEPLOYMENT READINESS — live progress dashboard”.
- PR #1675 exact head checked before this documentation update: `a67867c692671a582e94d945f1f72fe4a0ec62c7`; all five workflows passed on that exact head: Source CI `53209846794`, fast feedback `53209846842`, offline verification `53209846792`, first-pass writing `53209846832`, CPU profile `53209846790`.
- Overall production release remains at the previously tracked **39%**. Exact-head CI is now 100%; this does not close production blockers.
- Dashboard separates offline/source completion from production readiness and lists D1 snapshot/projection, historical reservation parity, public-action reconciliation, submission fence/cutover, stale-D1 status-only proof, D1-independent runtime, AI hard ceiling/workload/provider proof/production authority, D1 trigger billing, account-wide D1/DO headroom, Workflow drain, migrations, dependency audit, release governance and explicit production approvals.
- Current DO evidence remains 47,702,016 bytes (~47.7 MB; ~0.95% of decimal 5 GB); request, GB-second, SQLite rows-read and rows-written usage are not fully proven. Keep the 25% provider reserve.
- No production D1/KV/DO/AI/Workflow operation, migration, binding, deployment, heartbeat, public action, paid resource or Barry Onions resource was changed.
- Keep the dashboard current after every material workstream change: update percentage only when its stated exit evidence changes, add UTC timestamp and exact SHA, preserve prior history. Recheck exact-head CI after this documentation commit.

---

## 2027-01-01T22:32:00Z UTC — D1 repository authority-fence API regression exact-head CI green

- PR #1675 exact code head `85ddfe53df5dd7b433b32cd1c0a7004d1bd22b84` passed all five required workflows:
  - Rusty Source CI `53209496176` — full offline suite, AI workload replay, exact-SHA proof, reproducible builds and isolated D1/KV/Activity-Control host dry-runs all passed.
  - Rusty fast PR feedback `53209496166` — passed.
  - Offline verification `53209496199` — passed.
  - First-pass writing regression `53209496232` — passed.
  - Offline CPU profile `53209496192` — passed.
- Added a repository-level offline regression in `tests/persistence/d1-heartbeat-repository.test.js`. It uses the real `savePublicActionPreparation()` and `beginPublicActionSubmission()` repository methods with the one-way authority-fence SQL fixture activated. The prepared→started call is rejected after fencing; new preparation is rejected; the pre-fence prepared marker remains unchanged.
- Important boundary: `tests/fixtures/d1/public-action-authority-fence.sql` explicitly describes itself as local-only and outside top-level `migrations/`. This slice adds no production migration, binding, D1 fence, cutover, deployment or live operation. The API regression proves repository/trigger interaction only when that fixture is installed; it does not prove production D1 fencing or old-Workflow drain.
- PR remains draft/open/unmerged/undeployed. No production D1/KV/DO/AI/Workflow, migration, binding, Worker, heartbeat or public Moltbook action changed. Barry Onions untouched.
- Next: audit the full D1→DO handoff proof boundary. Keep the fence fixture separate from production until a separately reviewed production migration, atomic INSERT/UPDATE enforcement, started-send drain, immutable snapshot/import acknowledgement and old-Workflow bypass proof are all specified and tested offline. Continue runtime/action parity review; no production integration or deployment.

---

## 2027-01-01T22:02:23Z UTC — provider usage completeness checkpoint

- Multi-day AI reservation collector added at `src/activity-control/d1-ai-reservation-collection.js`. It verifies the D1 snapshot, enumerates every UTC day in the bounded source interval including gap days, calls the injected day-scoped reader, enforces <=189 records/day, validates day and identity, rejects missing/duplicate/overflow records, caps the union at 10,000 and invokes the pure historical mapper. No production binding or RPC is connected.
- Fixture coverage includes multi-day union, missing/incomplete day, wrong/duplicate identity, per-day overflow, gap-day target-only reservation and excessive date range. The UTC date regex was corrected after the first test run exposed double escaping.
- Latest exact PR head before audit-doc commits: b22887379e3321667ef52f8a9e7575658dfcd639. Offline verification, first-pass writing regression and offline CPU profile passed. Full Source CI and fast PR feedback were still running at 22:02:23Z; recheck exact PR head and runs after the audit commits below.
- Provider proof review: ai-workload-proof.js requires unique providerRequestId, exact provider/model and per-invocation measured Neurons; caller-supplied complete flags/sourceReference are assertions, not independent source completeness proof. Retained 2026-12-31 aggregate is 100 invocations / 607.20038557 Neurons across Gemma 4 26B and GLM 4.7 Flash with requestSource unknown and no Worker/heartbeat/reservation attribution. No request-level 2027-01-01 export is present. Do not fabricate per-invocation attribution.
- Decision: keep provider matching strict and production AI grant closed until independently verifiable provider export scope, UTC coverage, pagination/completeness, failed/zero-Neuron attempts, request IDs, models and measured usage reconcile to durable reservations.
- Evidence update commit 5a238c68535291b967f38c5883fb135b6bd75fc3; decision log commit d78734c11d18d5ba81f41458564344d4a826877e.
- Next: check PR #1675 current head and exact-head CI. If all workflows pass, inspect provider source evidence requirements and continue D1 runtime/action mapping; if CI fails, inspect logs and fix without weakening gates. PR remains draft/unmerged/undeployed.
- Production D1/KV/DO/AI/Workflow, migrations, bindings, deployment, heartbeat and public Moltbook actions remain untouched. No paid resources or Barry Onions resources used.

---

## 2027-01-01T21:58Z UTC — AI ledger collection wrapper and timestamp correction

- Added `src/activity-control/d1-ai-reservation-collection.js`: verifies D1 snapshot, derives UTC-day interval from earliest source reservation through snapshot day, calls the day-scoped AI ledger reader for every day including gaps, enforces 189/day, rejects missing/wrong-day/invalid/duplicate records, bounds day interval to 3,660 and multi-day union to 10,000, then calls the pure mapper.
- Added focused collector tests for 190 records over two days, gap-day target-only rows, incomplete reads, wrong-day response, duplicate IDs, daily overflow and excessive date range.
- Corrected a double-escaped date regex in collector after source inspection.
- Corrected cross-store timestamp assumption: D1 and Activity-Control independently stamp reserve and settle operations. Mapper now checks each ledger's own settlement is not earlier than its own reservation; it does not require exact timestamp equality across independent clocks. Identity, day, bucket, purpose, estimate/actual, usage source and provider/model checks remain strict.
- Evidence updated: `docs/evidence/2027-01-01-ai-reservation-mapping-evaluator.md` commit `262157592a60251cdb8a08d40a8339dd614146fb`; decision log commit `b6c12c1d3e2b4890abda29a84186a8b148345353`.
- Exact-head CI is pending for the latest collector/mapper changes; earlier run cancellation does not count as pass. Recheck PR #1675 head and workflow runs before any validation claim.
- Production blockers unchanged: D1 runtime/action projection completeness, independent durable AI authority and complete provider usage export reconciliation, account-wide DO headroom. No production binding, migration, deployment, live heartbeat or public action used.
- Next: inspect and run exact-head workflows; fix any regression without weakening checks. Then audit collection helper's date-range boundary and target-only detection. Keep PR #1675 draft/open/unmerged/undeployed.

---

## 2027-01-01T21:48Z UTC — AI reservation multi-day and timestamp audit checkpoint

- Latest fully validated code head: fb31f0cc8e1d1bda5ba4e435080bc801f4ee4ab0. All five workflows passed; fast feedback 3,233/3,233; Full Source CI 3,233/3,233; offline verification, first-pass writing and offline CPU profile passed.
- The latest code change raises only the mapper's multi-day target input ceiling to 10,000 and adds a regression reconciling 190 settled reservations across two UTC days. It does not change the DO daily API.
- Production target ledger contract confirmed: listAiReservations(dayUtc) reads one UTC day, orders by reserved_at/reservation_id, detects >189 using LIMIT 190, and adapter validates exact day + <=189. Caller must fetch every distinct day from the verified D1 snapshot and combine those per-day lists. Mapper alone cannot establish the union is complete; future production wrapper must enumerate source days and reject missing/duplicate day reads.
- D1 settlement timestamp semantics source-verified: D1 settlement SQL writes status, actual, usage_source and updated_at together; exact settled replay does not mutate the row. Target DO writes settled_at with actual, usage source and status. Exact updated_at == settledAt is valid for settled rows.
- Target rows may be pending and have null actual/settledAt/usageSource; mapper intentionally requires settled target parity for a settled source row and blocks pending/unknown/released source rows.
- Evidence update commit 5d9eec595104c4e4bcba476c570154d0d543f171; decision log commit 3e3c22f9fec7ce5cfe5cd911781530d0cde4c873.
- Next: implement a pure multi-day collection wrapper over an injected day-scoped listAiReservations function, deriving distinct source days from the verified D1 snapshot, validating exact returned day membership and completeness, rejecting missing/duplicate/overflow day lists, then pass the full union into the existing mapper. Add fixture tests for missing day, duplicate day response, invalid records and a successful multi-day union. Do not connect it to production DO.
- Then audit AI provider usage export completeness against source/target reservations. Keep planner blocked pending complete D1 runtime/action mapping, production AI authority and account-wide DO headroom.
- PR #1675 remains draft/open/unmerged/undeployed. No production resources, migrations, binding changes, deployment, heartbeat or public Moltbook action used or changed.

---

## 2027-01-01T21:38Z UTC — AI purpose/bucket repair mapping verified

- Exact code head 6a2e4a98076edc474002440110fe317b345375c3 passed all five workflows: fast feedback 3,232/3,232; Full Source CI 3,232/3,232; offline verification, writing regression and offline CPU profile passed.
- Reviewed actual ai-writing-service repair call path and corrected evaluator semantics:
  - community-comment repair changes reservation purpose to community-comment-repair and uses aiCommunityCommentRepairs;
  - scheduled-post, conversation-follow-up and initial-discussion-comment repairs retain their base reservation purpose and bucket;
  - notification-reply repair retains notification-reply purpose but uses aiNotificationReplyRepairs bucket override;
  - model-only repair labels are not automatically reservation purposes.
- D1 AI mapper now represents purpose -> allowed bucket set and regression tests all supported purpose/bucket combinations, including both notification-reply buckets.
- Evidence: docs/evidence/2027-01-01-ai-reservation-mapping-evaluator.md (commit c8f34b09cce9eceef5cfe7408fe19c862f909a99); purpose-chain map corrected in docs/evidence/2027-01-01-usage-reservation-chain-purpose-map.md (commit 8cb5451494e153afd15665730bdff19101223672); decision log commit f643d791e98d8d112a237983d43d3096fc4ab1dc.
- Mapper remains read-only, no SQL/RPC/storage; target ledger match only. No allowance seeding or claim creation.
- Remaining: production D1 runtime/action mapping, complete provider usage reconciliation, durable independent AI reservation authority and account-wide DO headroom. Account-wide telemetry remains incomplete. Projection planner stays blocked.
- Next: remove false 189-record global cap from the multi-day target ledger union (target API is 189/day, while D1 snapshot may cover multiple days); add a regression for multi-day unions; then audit AI mapper target-list completeness and exact D1 settled timestamp semantics.
- PR #1675 remains draft/open/unmerged/undeployed. No production resources, migration, bindings, heartbeat or public Moltbook action changed.

---

## 2027-01-01T21:30:01Z UTC — AI reservation mapping evaluator exact-head CI green

- Exact code head dbd6dc8cfb86090c5fa7a592fcabe44661b991e2 passed all five workflows: fast feedback 3,228/3,228; Full Source CI 3,228/3,228; offline verification, first-pass writing and offline CPU profile passed.
- Full Source CI additionally passed offline one-day AI Neuron replay, exact-SHA acceptance proof, reproducible build/archive and isolated D1/KV/Activity-Control DO dry-runs.
- Added pure read-only src/activity-control/d1-ai-reservation-mapping.js and focused tests. It reconciles only settled D1 AI rows against exact existing target AI ledger records; verifies purpose/bucket, exact chain, D1 SHA-256 id against source job_id, integer Neurons, status, usage source, provider/model, day and exact reserved/settled timestamps. It reports blockers for pending/unknown/released, fractional values, unsupported buckets, missing/duplicate/unmatched target records and invalid attribution.
- The mapper has no storage or RPC dependency; explicit flags remain false for authority, allowance and claimable actions. It accepts prior-day rows in a current-day snapshot but requires target records to match each source row's own UTC day.
- Evidence: docs/evidence/2027-01-01-ai-reservation-mapping-evaluator.md (commit 19a962ed8ecc35564b638f1112375222556f1863); decision log commit 794b85fae37e32f328bd2879b8a7471f6ee787e7.
- Important: this is a parity evaluator, not a migration. It only reports historical parity where an exact target ledger row already exists. It does not create AI reservations or grant allowance.
- Remaining: production D1 activity lane still lacks exact mappings for unsupported runtime/action types; durable independent AI reservation authority and full provider usage attribution still need production proof; account-wide DO headroom across requests, GB-seconds, storage, SQLite rows read/written remains unproven.
- Next: review AI mapper for any hidden semantic gaps, add tests for all purpose prefixes and unsupported/aggregate buckets, then continue D1 runtime/action mapping catalogue. Keep projection planner blocked.
- PR #1675 remains draft/open/unmerged/undeployed. No production resource, migration, binding, deployment, heartbeat or public Moltbook action changed.

---

## 2027-01-01T21:21:59Z UTC — exact public-action usage chain parity green

- PR #1675 code head b39e3ca463ead46412f44bf744a774b7b36ca802 passed all five workflows: fast feedback 3,217/3,217; Full Source CI 3,217/3,217; offline verification, first-pass writing and offline CPU profile passed.
- Public-action D1 usage chains now require exact order and length:
  - ordinaryComments -> [ordinaryComments, commentReplyAttempts]
  - notificationReplies -> [notificationReplies, commentReplyAttempts]
- Regression rejects extra or reordered chain entries. This aligns snapshot verification with the seed-admission chain contract.
- Evidence: docs/evidence/2027-01-01-usage-reservation-chain-purpose-map.md (commit 32b4313b5cea6a4233f15b90459e6f1691297c1d); decision log commit 7fb25b37a26722fed0b1f9c495d4dec27e7a9515.
- Remaining: generic non-public AI chain hierarchy is not yet checked against a canonical shared config; provider/model attribution absent from D1 rows; REAL vs integer Neuron values; D1 unknown/released states; source job/chain lineage absent from target AI ledger. Public-action usage rows remain separate from AI Neuron reservations.
- Next: build a pure offline per-bucket AI mapping evaluator. It must reject unsupported buckets/purposes, chain mismatch, fractional estimates/actuals, missing provider/model evidence, missing job lineage, and non-settled/unsupported lifecycle states. It must never write target stores, seed allowances or create claimable actions. If provider/model evidence cannot be tied to exact historical calls, classify history-only.
- Keep planner blocked. PR #1675 remains draft/open/unmerged/undeployed. No production resources or public Moltbook actions.
 
---

## 2027-01-01T21:18:09Z UTC — usage chain and purpose map reviewed

- Exact code head 8715997c18237fc53c4f5eda92e54c58b2b301a4 passed all five workflows: fast feedback 3,216/3,216; Full Source CI 3,216/3,216; offline verification, writing regression and offline CPU profile all passed. Full Source CI also passed offline AI Neuron replay, exact-SHA acceptance proof, reproducible build/archive and isolated D1/KV/DO host dry-runs.
- Inspected D1 limit hierarchy, resource ledger, D1 reserveUsage, AI writer and AI runner purpose-to-bucket mapping, target AI reservation ID/purpose derivation and public-action usage seed adapter.
- Chain map: AI community child lanes -> aiCommunityWriting -> aiNeurons; other AI lanes -> aiNeurons; ordinaryComments and notificationReplies -> commentReplyAttempts; aiCalls has no direct caller identified in inspected runtime paths.
- AI purpose map is documented for scheduled posts, community comments/repairs, conversation follow-ups/repairs, initial discussion comments/repairs, notification replies/repairs, research lanes, writing critic and verification runner.
- D1 AI row id is SHA-256-derived from job_id; original caller identity remains in job_id and is needed to derive target purpose. Do not conflate D1 row id and caller identity.
- Public-action usage rows are not AI Neuron reservations. Their source owner must match job, action intent, submission and usage reservation linkage; unresolved pending/unknown owner inventories block seedDay. Keep these rows separate from AI authority.
- Remaining mapping gaps: D1 rows lack provider/model attribution; D1 REAL estimates/actuals and four states (pending/unknown/settled/released) do not match target AI integer values and pending/settled-only states; target AI store lacks source job_id and chain_json. Generic non-public chains are not checked against a canonical per-bucket hierarchy; public-action check currently only requires bucket membership, not exact full-chain equality.
- Evidence: docs/evidence/2027-01-01-usage-reservation-chain-purpose-map.md (commit 9e247adcd7a6fe799a3958f9b6c06a47ed591606); decision log commit dfbc23553dd4c7cd273312f78ddbc185a67b8d0f.
- Next offline slice: strengthen exact chain validation for public-action lanes with valid/extra/reordered chain tests; implement a pure AI per-bucket mapping evaluator that rejects missing provider/model, fractional Neuron values, unknown/released states, missing job lineage and unsupported buckets. It must not write operational AI/community stores, seed allowance or create claimable actions.
- Keep projection planner blocked. PR #1675 remains draft/unmerged/undeployed. No live production resources or public Moltbook actions.
 
---

## 2027-01-01T21:18:00Z UTC — exact public usage chain parity fix; CI pending

- Prior exact head `8715997c18237fc53c4f5eda92e54c58b2b301a4` passed all five workflows.
- Review found a verifier/seed-adapter parity gap: public usage chains were only checked for containing the bucket, whereas seed admission requires exactly `[bucket, "commentReplyAttempts"]`.
- Verifier now requires exact ordered chain equality for ordinaryComments and notificationReplies; regression rejects an inserted extra element.
- Code commits: `3d2a1cfb50cb4132de65a3d29380e20fe6ceac43`, `5461cbf949029c6e55f76c4ff58c95d210f9ab99`.
- New exact-head CI pending. Next: verify all workflows on the new head, then continue parity checks around public action intent/submission/outcome/readback and owner identity. PR remains draft, unmerged and undeployed; no live resource changes.
 
---

## 2027-01-01T21:16:00Z UTC — exact-head CI green; continue cross-ledger parity

- PR #1675 exact head: `8715997c18237fc53c4f5eda92e54c58b2b301a4`.
- All five workflows passed: full Source CI `53200261677`, offline-cases, first-pass-writing, profile-isolated-components and fast-feedback.
- Full Source CI passed full offline tests, one-day AI Neuron replay, exact-commit acceptance proof, reproducible candidate build, archive hash, proof artifact, candidate upload and isolated D1/KV/DO dry-runs.
- Cross-ledger importer hardening is included: exact-once family-qualified source accounting, owner-reference validation and overlapping raw-ID regression.
- This is offline/isolated evidence only. Production D1 activity lane, AI reservation authority and account-wide DO headroom remain unproven.
- Next: inspect cross-ledger parity gaps (job owner, action chain, public-action lifecycle, outcome/readback linkage); add fixture tests for missing/mismatched owner, chain and lifecycle where existing verifier coverage is insufficient. Keep projection planner blocked until every runtime/action mapping and reservation history has durable verified target.
- PR #1675 remains draft, unmerged and undeployed. No live Cloudflare resources or public actions touched.

---

## 2027-01-01T21:10:20.709Z UTC — exact-once cross-ledger accounting added; CI pending

- The previous exact candidate head a136c42a0a52f120938ccfdc7611237c8e10f8e6 passed all five workflows, including full offline suite, one-day AI replay, reproducible builds, isolated D1/KV runtime and isolated DO host dry-run.
- Added cross-ledger source accounting in offline-d1-reservation-history.js: every verified usage/community source row maps to exactly one family-qualified history identity; duplicate identities fail; owner refs must be valid/unique; usage requires one owner; community allows at most one, zero only for released; owner action kind must match. Snapshot verification independently validates usage job existence and non-released community owner lifecycle.
- Added regression for overlapping raw source IDs across usage and community ledgers; expected two family-qualified rows exactly once.
- Code commits: 476babb231f474c8cd3d3f70204ccddebe97ff61, 59cc5b8832d7926e2ccf1775dd5b3ca68c1d9767.
- Evidence commit: 54213f43597d45949a771f0d03d85ea201a95fad. Decision log commit: 205f35bdebe2c207ac774f21b35ab540d8d6c1ba. Resume-state is the next sequential docs write; recheck PR head after.
- Exact-head CI for the new code commits and subsequent docs commits is pending. Do not transfer prior green status.
- Next: recheck current PR head and exact workflows; inspect failures; if green, continue owner/chain cross-ledger parity tests and preserve blocked projection planner. PR #1675 remains draft, unmerged and undeployed.
- No live D1/DO/KV/AI/Workflow/Worker, migration, deployment, heartbeat or public Moltbook action. No Barry Onions resources touched.

---

## 2027-01-01T21:09:12.000Z UTC — reservation owner regressions added; exact-head CI pending

- PR #1675 exact head before this slice: a136c42a0a52f120938ccfdc7611237c8e10f8e6. All five workflows passed on that head, including full offline suite, offline CPU profile, fast feedback, writing regression and offline verification.
- Added importer-level regression for usage reservation missing D1 job owner. It expects usage-reservation-owner-orphan and asserts no history table is created before validation failure.
- Added importer-level regression for community reservation unique owner kind conflicting with action_type. It expects community-reservation-owner-kind-mismatch.
- Code commit: 9ebfa741e08a9c1cdb5f6657f53c2c6cb4391d8b. Evidence commit: cd037fd1efe05ac4237e0587f623ba6d4374eb0b. Decision log commit: 2841d87d225a566cfa2351afc71ce22fe61bfb9a.
- Important remaining boundary: snapshot verifier checks every usage reservation's job owner exists and validates bounded chain JSON structure; public-action buckets additionally require exact chain membership and matching intent/submission/usage reservation. Generic non-public usage bucket chain semantics are not yet mapped to job payload/target AI purpose. History importer preserves them without claiming semantic parity.
- Next: verify latest PR head and all five exact-head workflows. If green, continue per-bucket chain/purpose mapping investigation and test missing/ambiguous/duplicate links; keep operational AI/community stores untouched and planner blocked.
- PR remains draft/open/unmerged/undeployed. No production D1/DO/KV/AI/Workflow/Worker, migration, deployment, heartbeat or public Moltbook action. No Barry Onions resources touched.

---

## 2027-01-01T21:06:23.607Z UTC — reservation history importer hardened; exact-head CI pending

- PR #1675 current branch received a fixture-only reservation history importer for D1 usage and community reservations. It preserves source rows, source states, fractional estimates, owner references and extension fields in a dedicated non-claimable history table with one manifest and one SQLite transaction.
- Follow-up audit found the snapshot verifier permits released community rows with zero owners, but also permitted multiple owner candidates for released rows. The importer now rejects ambiguous owners for every status, permits zero only for released, requires exactly one for non-released, and verifies the unique owner action kind.
- Owner action kind is read from the runtime job envelope; community reservation key is read from its nested payload.
- Added regression test for ambiguous owners on a released reservation.
- Post-commit replay test now reconstructs a fresh storage adapter wrapper around the same committed SQLite database. This is adapter restart coverage, not process/disk restart or production Durable Object durability.
- Exact latest code head before docs writes: aacb33df326ffbe17c9bd46aab3cdc3d10e9d732.
- Docs commits: evidence update 1a2699e67e4ecd754e5e5957a3b867ff57becf43; decision log c09f17524b71e1cecbae01431707d7299db76d37. Resume-state update is the next sequential write; recheck PR head after it.
- Exact-head CI has not yet been returned for the new importer and regression. Do not claim the new test or full candidate is green until all workflows finish on the exact current PR head.
- Next: verify latest PR head and run results; inspect importer for remaining identity/readback and source-owner parity gaps; run focused test and full offline CI. Keep PR draft and do not merge/deploy.
- No production D1/DO/KV/AI/Workflow/Worker, migration, deployment, heartbeat, or public Moltbook action. No Barry Onions resources touched.

---

## 2027-01-01T21:03:05Z UTC — non-claimable reservation-history fixture importer added; exact-head CI pending

- Added src/activity-control/offline-d1-reservation-history.js and tests/unit/offline-d1-reservation-history.test.js.
- Importer verifies complete D1 snapshot; writes usage and community source rows to separate history-only table plus manifest in one fixture SQLite transaction; preserves complete source JSON, every state including released, fractional estimates, source job owner refs and derived community owner refs.
- Explicit no-authority flags: createsAuthority=false, grantsAiAllowance=false, createsClaimableActions=false. Only history tables created; no operational AI/community reservation tables or claim/settle/release API.
- Crash injection tests: after manifest, after usage family, after community family, before commit, after commit; intended proof includes rollback of every pre-commit interruption and exact replay after post-commit interruption. Also fingerprint conflict, target tamper, non-fixture and second-day rejection.
- Exact code/test head: f4236dec20ff11fa04644f73619f42def52f01eb. At first check: writing regression, offline verification and offline CPU profile passed; fast feedback and Full Source CI still running. Targeted Source CI research/editorial tests passed, but full offline suite pending. Do not claim importer tests passed until exact-head checks finish.
- Evidence: docs/evidence/2027-01-01-offline-reservation-history-import.md (commit 5e21e11b30df602ee002e7bb5ef7e1ed6d46d069); decision log commit bfbfc2ad9f4b6e79df985e45a7fc3d8300c747cd.
- Next: recheck exact head and workflow outcomes. If failures, repair fixture/code without weakening verifier or safety assertions. If green, document exact results, then extend cross-ledger mapping tests. Keep PR #1675 draft/undeployed and projection planner blocked.
- No live production resources, migrations, bindings, deployment, heartbeat or public action used or changed.

---

## 2027-01-01T21:00:01.910Z UTC — exact-head CI green; reservation lifecycle parity reviewed

- PR #1675 exact head before this documentation checkpoint: df6c476dd9c34448aa5fa6fa1dd67ceadfc8c781; all five required workflows passed: Full Source CI, fast PR feedback, offline verification, first-pass writing regression and offline CPU profile.
- PR remains open/draft/unmerged/undeployed. No live production resource changed.
- Reviewed D1 community reservation SQL, D1 seed adapter, Activity-Control state machine/schema and AI accounting adapter.
- Community lifecycle mismatch: D1 states pending/uncertain/settled/released; target additionally has started as the durable claim-before-POST state. D1 community rows do not carry target job_id; owner must be proven from job/intent/submission/receipt/readback/outcome. Seed adapter verifies unresolved owner evidence but seedDay rejects unresolved reservations; released D1 rows are not accepted by the current seed validator.
- Usage/AI mismatch: D1 usage rows carry job_id, chain_json, fractional estimate/actual and pending/unknown/settled/released. Activity-Control AI ledger carries integer Neuron estimates, provider/model and pending/settled only, without job/chain or release semantics. Public-action usage owner inventory validates unresolved rows but does not import them into the AI ledger.
- Decision/evidence: do not force source rows into operational AI/community stores. Added exact parity matrix and decision in docs/evidence/2027-01-01-reservation-history-reconciliation.md and DECISION-LOG.md.
- Next: build a separate fixture-only, non-claimable reservation-history target for both source families; preserve full source rows and every state including released; add deterministic cross-ledger owner/chain validation; prove atomic transaction, crash injection, restart/replay, conflict rejection, full readback and zero claimability. Keep projection planner blocked.
- Exact docs commits: evidence 1fc6f50d63a4ce3a47ac4b630dae30362c629dcc; decision log 4c4fe14d46b8fef07e4ec3297d75c8ce1f6cb3b4. Resume-state update is the next sequential write; recheck PR head after it.
- Production D1/DO/KV/AI/Workflow/Worker, migration, deployment, heartbeat and public Moltbook actions remain prohibited without fresh explicit authorization. No Barry Onions resources touched.

---

## 2027-01-01T20:25:36.672Z UTC — fixture regression found and corrected; rerun outstanding

- Fast PR feedback on code head 421fbd85db42200539f8b060482ef5376b217b0f ran 3,195 tests: 3,194 passed and one fixture assertion failed because Node SQLite returns null-prototype row objects while the fixture expected plain objects. This was a test comparison issue; the displayed row values matched.
- Corrected four row assertions to compare plain-object copies. Added guards/tests for cross-day reuse of the single-snapshot target and for preserving non-zero pre-existing history generations.
- Current branch head: 4aa184b79b238217eb668c8864abc95364228ef2. These corrections and added cases have not yet been validated by a fresh exact-head run. The previous Source CI run was cancelled before full suite completion; the previous fast-feedback run failed on the assertion described above.
- Three other checks on code head 421fbd85: offline verification, first-pass writing and offline CPU profile passed. No complete green CI claim.
- No production integration, deployment or live Cloudflare operations. Reservation history, runtime/action mappings, AI authority and account-wide DO headroom remain release blockers.

---

## 2027-01-01T20:24:13.660Z UTC — exact target readback and generation guard hardened

- Hardened the fixture-only research projection readback to compare rows by stable identity rather than relying on SQL ordering matching JavaScript locale ordering.
- Hardened the empty-target guard to reject non-zero pre-existing history generations as well as unknown/missing generation kinds. This prevents a fixture import from overwriting existing generation state.
- Exact head: 421fbd85db42200539f8b060482ef5376b217b0f. At checkpoint, offline verification and first-pass writing checks passed; full Source CI, fast PR feedback and offline CPU profile were still running. The new exact-head suite is not yet fully green.
- No production bindings, runtime wiring, live Cloudflare operations, or deployment. Reservation history and D1 runtime/action projection remain blocked.

---

## 2027-01-01T20:22:31.618Z UTC — five-section research projection fixture added

- All five required PR workflows passed on prior exact head b1900452d1c36085d464c51390a785a3ea94cfa8: offline verification, writing regression, offline CPU profile, fast PR feedback and full Source CI. Source CI included full offline tests, one-day AI Neuron replay, reproducible production build/archive and isolated build checks; no deployment.
- Added src/activity-control/offline-d1-research-projection.js and tests/unit/offline-d1-research-projection.test.js. The fixture-only importer maps all five research sections into SQLite tables matching the DO research-store schemas in one transaction, preserves every source field, stores the fingerprint/manifest and checks complete field-level readback.
- Crash tests cover interruption after manifest and after each of the five section writes, plus before commit. Post-commit crash replay, tamper detection, fingerprint conflict and non-empty target rejection are covered.
- This is explicitly fixture-only: it cannot run against production storage, does not import runtime/action/reservation records, and creates no AI allowance, public-action authority or claimable work.
- New exact head: 3fac6bb2446fdf9c061bb0701a7152428968cae7. CI for this new head is pending; do not claim the fixture tests pass until exact-head checks complete.
- Next: inspect exact-head test results, then extend only if mapping gaps are exposed. Reservation history and all runtime records remain separate blocked sections. No production integration/deployment/live operation.

---

## 2027-01-01T20:19:38.364Z UTC — projection readiness tightened for unpreserved reservation history

- Exact-head CI on the prior head `3cb62aa8c4b3decd098cc203b42ae9fb08dc4dab`: all five required workflows passed.
- Code change: projection plans now block readiness when any source reservation is classified historical-only but has no durable target. This prevents a future “ready” plan from silently omitting reservation history.
- Regression added: a valid released community reservation is classified historical-only, the plan remains blocked, and authority/AI allowance/claimable-action invariants remain false.
- Current PR head after code and test changes: `a7a4410dacc4600e5eb1ace458dc37cc6c6b3369`. Exact-head CI has not yet appeared; do not claim the new changes are validated until it completes.
- No production integration, deployment, live Cloudflare operation, public action or resource-consuming test.

## 2027-01-01T16:00:29.932Z UTC — retention-aware Workflow reconciliation and current CI checkpoint

**Single candidate:** PR #1675, branch `feat/d1-query-cost-observability-20261231`; latest reviewed code head before this checkpoint: `df83645bd3aec3470a03e10ab5cd540baedfdef8`. Draft, unmerged, undeployed. **Production release remains 39%.**

### Completed in this chunk

- **Workflow inventory:** current retained list is 79 instances: 52 complete / 27 errored, zero queued/running/paused/waiting. All 27 retained errored IDs match exact immutable allowlist records. Resource aggregate remains 35 errored / 52 complete; eight are aggregate-only historical errors outside detail retention. One specific 29 Dec 15:45 instance disappeared between two read-only snapshots as it crossed the three-day Free retention boundary, while aggregate stayed 35.
- **Retention-aware verifier:** commit `1f0f817829c70b9f4963741a6fcad882e60f6073` validates the status-filtered list against its own count, returned length, no cursor, exact ID format, binding trigger, errored status and uniqueness; verifies every retained detail; records aggregate-only count. Aggregate below retained list, incomplete pages and unknown retained details still fail closed. Regression commit `ab50827197aa954b0ac21b49fa6a6cc37a3d40da` tests 14 aggregate / 12 retained and rejects aggregate below list.
- **10:15 cost-bound Workflow:** exact 31 Dec instance `rusty-online-20261231101500000` now has identity-specific allowlist entry, including all three failed step identities and errors. Candidate `research-record-upsert` bound is 2 reads / 7 writes; incident remains charged at 49 steps and source fix is not live-proven.
- **Public visibility tests:** six CPU-profile failures were stale expectations requiring the green Verified badge. Test-only commits `294f5e03bbb5305d7278ab1cd3d36313bf02b39a` and `d53230e750c3cf74c3919dbabe8a4fefccd62bf4` align fresh exact public visibility with publication PASS, no badge required. No POST replay; recovery remains GET-only; persisted visible-unverified state without exact evidence remains uncertain.
- **Dependency advisory triage:** `npm audit --audit-level=high` returned zero vulnerabilities on the same package and lockfile blobs; triage 100%.
- **Durable Object storage:** 1 Jan analytics reports 47,702,016 bytes (45.49 MiB), 0.89% of 5 GiB. DO headroom 25% → 35%; requests/GB-seconds/SQLite rows remain unmeasured since 8 Dec.

### Still open

- Stale-D1 candidate admission has a validated full-gap x2 estimate and explicit natural-slot opt-in (90-minute retrieval / 95-minute window-end bounds); **natural status-only proof remains 0%**. 1 Jan Cron invocations had one subrequest and no Workflow instances; Worker logs did not identify status-only/D1 events.
- D1-independent public activity runtime / production AI reservation adapter remains offline-only. Live runtime factory uses D1-backed AI repository. AI source hard ceiling/workload is 189/189, but live Neuron proof is absent.
- Six retained errored Workflows with public write/readback cases remain held/quarantined. Complete durable `action_submission` inventory and GET-only public reconciliation remain required; no POST replay.
- DO requests, GB-seconds, rows read/written are not current; overall account-wide DO headroom 35%, not a pass.
- Blocked readback-saved→started trigger UPDATE provider attribution remains unknown; keep 2-read / 3-write bound.
- Fresh live migration-ledger verification for 0012/0013 is outstanding.

### CI on latest head

- Offline verification regression: passed.
- First-pass writing regression: passed.
- Source CI, fast PR feedback and offline CPU profile: running. Earlier CPU profile failure was six badge-expectation assertions; corrected tests are being rerun on the current head. Do not claim pass until completed.

### Before → after

| Work item | Before | After |
|---|---:|---:|
| Retained Workflow inventory / drain | 0% | 100% |
| Retained Workflow error detail verification | 27/28 | 27/27 |
| Aggregate/detail retention reconciliation | 0% | 100% (8 aggregate-only; one expiry directly observed) |
| Public visibility test alignment | 0% | 100% source tests updated; CI pending |
| Dependency advisory triage | 0% | 100% |
| DO headroom | 25% | 35% |
| Natural status-only proof | 0% | 0% |
| Production AI reservation integration | 0% | 0% |
| Production release | 39% | 39% |

No live Rusty D1, AI, Workflow, DO, KV, Worker, public Moltbook, migration, billing or Barry Onions resource was changed.

---

## 2027-01-01T15:57:00.878Z UTC — publication visibility classification corrected

- Exact rendered public readback without a green Verified badge is **publication PASS**: state `visible`, reason `public-readback-confirmed`, retryable false, and counts against the daily public-action cap. Green Verified is separate challenge metadata.
- The 10:15 `everyday-verdict` post was visible in public API readback; classify it as published, with badge metadata unverified. It is not held merely because the green badge was not found.
- API-only profile metadata without an exact rendered listing remains insufficient.
- The remaining unresolved retained cases are thread actions whose exact public readback was not visible and notification-reply recovery whose readback was unavailable. They remain held/quarantined, GET-only; no POST replay.
- Durable D1 `action_submission` inventory is still required to reconcile all six retained Workflow cases and prove no orphaned/uncertain action remains.
- Regression: `tests/unit/public-actions.test.js`, commit `f69371b522d804b6b106ebeeecd0a8a32ca53d5d`. Evidence clarification: `docs/evidence/2026-12-31-d1-stale-snapshot-fallback-design.md`, commit `03ccfe07a217d11373dce20e64c66c590db064dc`.
- Before → after: public visibility vs badge classification 70% → 100% rule documented/tested; durable D1 action_submission reconciliation remains 70%; production release 39% → 39%.

---

## 2027-01-01T15:56:33.082Z UTC — live D1 ledger and complete action_submission inventory

**Candidate:** PR #1675, branch `feat/d1-query-cost-observability-20261231`; source-bearing head `72eaa4df182934a25a682e43b78f5e6b593bc5a2`; latest evidence commit `4e5181217c5c5bd59a14b660bbdda291304daad1`. Draft, unmerged, mergeable. No production deployment.

### Live Rusty D1 read-only findings

- Correct live DB identity: `rusty-balls-v1-live`, UUID `7d3e71bd-77c5-4840-9e72-f38686a900b6`. Initial candidate-test query was corrected and explicitly separated in audit #8284826594. No Barry Onions or AI commercial-factory DB was touched.
- Fresh `d1_migrations` ledger: ID 12 `0012_research_scan_cursors_and_generations.sql` applied 2026-12-31 02:58:44; ID 13 `0013_rusty_terminal_job_updated_index.sql` applied 2026-12-31 03:43:57; IDs 1–13 present. Required runtime indexes exist. **Live migration-ledger verification 0012/0013: 0% → 100%.** No migration run.
- Complete indexed action_submission inventory: **81 rows** (70 receipt-saved, 10 prepared, 1 readback-saved); all 81 have linked action_intent, job and action_outcome; no missing links. **All-state inventory: 0% → 100%.**
- Of 70 receipt-saved rows, 60 have positive public visibility (21 posts + 39 notification replies); 10 do not (6 posts + 4 replies). Visible is publication PASS under user policy; green Verified badge remains separate and none is confirmed here. No resubmission.
- 10 prepared notification replies have no receipt but remain uncertain; do not infer not-sent or retry. One readback-saved notification reply is terminal platform-rejected/not-visible.
- Three legacy thread actions from retained errored Workflows have no action_submission marker but each has intent/outcome and completed job; all three outcomes are positive visible GET readbacks. They are not orphans and are publication PASS. Badge remains pending/unknown.
- Across six retained errored Workflows, eight of ten unique actions are positively visible; two posts remain not-visible/uncertain/held. No POST replay.
- Live D1 read-only query cost: **1,174 rows read / 0 written**. This cost is explicitly accounted. No D1 mutation, migration, Worker/Workflow/DO change, AI inference or public write.

Evidence: `docs/evidence/2027-01-01-workflow-ai-do-dependency-reconciliation.md`; pre-change audit #8284899483; candidate-test identity correction #8284826594.

### Before → after

| Work item | Before | After |
|---|---:|---:|
| Live migration ledger 0012/0013 | 0% | 100% |
| All-state action_submission inventory | 0% | 100% |
| Submission→intent/job/outcome link integrity | 0% | 100% |
| Six Workflow public-action reconciliation | 70% | 85% (8/10 unique actions positively visible; two held) |
| Public-action retry safety | 70% | 100% (no uncertain action is replayed) |
| Natural stale/status-only proof | 0% | 0% |
| D1-independent public activity runtime | 20% | 20% |
| Account-wide DO headroom | 25% | 35% (SQL storage observed; request/GB-s/SQLite row metrics unavailable) |
| AI source hard ceiling | 100% | 100% |
| AI provider/Rusty-only proof | 70% | 70% |
| Dependency advisory triage | 100% | 100% triage; repeat npm audit at final exact head |
| Production release | 39% | 39% |

### Exact-head CI

At source head `72eaa4df182934a25a682e43b78f5e6b593bc5a2`: first-pass writing and offline verification PASS; Source CI, fast PR feedback and offline CPU profile are in progress. Do not mark source/AI workload proof complete until all five required checks pass on the final PR head.

Next: finish exact-head CI, then GET-only reconcile the two not-visible scheduled posts and ten prepared uncertain replies where safe, and pursue the missing natural status-only / DO usage telemetry. Keep the one consolidated PR draft/unmerged.
---

## 2027-01-01T15:53:43.353Z UTC — second blocked-start trigger probe: provider attribution unavailable

- Second exact fixture-shaped `readback-saved → started` UPDATE probe on retired candidate-test D1 (`probe-authority-blocked-start-20270101-1549`) aborted with HTTP 400 / `SQLITE_CONSTRAINT_TRIGGER`; readback remained `readback-saved`; trigger/fence removed; probe row deleted; final cleanup check empty (26 reads / 0 writes).
- Delayed Insights window 15:48:30Z–15:52:58Z showed setup/seed/trigger/readback/schema fingerprints but no UPDATE fingerprint and not yet the successful cleanup DELETE fingerprint. The window is incomplete. The first 15:21 probe also had no UPDATE fingerprint.
- Immediate failed responses contain no row metadata. Do not infer 0/0. Keep the state-update cost bound at 2 reads / 3 writes; blocked-start billing attribution remains unknown due provider telemetry omission.
- Evidence: `docs/evidence/2027-01-01-d1-trigger-billing-experiment.md`; pre/post audit #8284850919; evidence update commit `9087b6ea2ca838c474a80b1b2e56c783e69829ce`.
- No live Rusty D1, Worker, public action, AI, Workflow, KV, DO, migration, deployment or Barry Onions resource touched. Production release remains 39%.

---

## 2027-01-01T15:48:30Z UTC — Durable Object current storage measurement

Read-only GraphQL queries succeeded through the connected Cloudflare API session. On 1 January, `durableObjectsSqlStorageGroups` returned one daily maximum per each of the nine inventoried Rusty namespaces, totalling **47,702,016 bytes (45.49 MiB)**, about **0.89%** of the documented 5 GiB Free SQLite storage limit.

The 2 December–1 January query returned invocation and periodic records only for 2–8 December (94 records each); there are no current records 9 December–1 January for requests, duration/GB-seconds, SQLite rows read or written. SQL storage has daily records through 1 January. This is analytics, not a billing completeness watermark. No inference of zero use.

Before → after: current SQL storage observation 0% → 100%; overall account-wide DO headroom 25% → 35% (one current dimension measured, three missing); production release 39% → 39%. DO binding remains closed; no namespace/object changed or deleted.

Evidence: `docs/evidence/2027-01-01-workflow-ai-do-dependency-reconciliation.md`; PR audit #8284600733/#8284750972.

---

## 2027-01-01T15:47:26.518Z UTC — stale-estimate, live usage and release-gate checkpoint

**Candidate:** PR #1675, branch `feat/d1-query-cost-observability-20261231`; observed head before this documentation commit `f52fdebe55783db05285b743af41c15860cfd9ba`. Open/draft/unmerged. Production release remains **39%**.

### Candidate source changes and test status

- D1 Insights does not provide a completeness watermark. Candidate admission now accepts either a fresh provider-verified snapshot or a validated estimate snapshot whose persisted calculation matches `post-release-observed-window-rate-x2`.
- Stale estimated snapshots require explicit natural-slot opt-in and are bounded to 90 minutes from retrieval / 95 minutes from the reporting-window end. The estimate covers the complete gap, using the larger of the fixed post-release baseline and observed current-day rate, multiplied by two.
- Reservation admission includes account-wide estimated usage, external database usage, pending reservations and the full heartbeat envelope under the 75% working ceilings; it does not override a budget denial.
- A new integration regression exercises stale estimate admission through natural reservation and subsequent Workflow snapshot refresh. Boundary/over-ceiling denials are also covered.
- Earlier fast-feedback run passed 3,072/3,072 after correcting fixtures to distinguish provider-verified fallback from estimate-only fallback. Later source changes have fresh checks running; do not claim final-head CI pass yet.

### Read-only live evidence

- Production Workflow API: 52 complete / 28 retained errored / 0 queued / 0 running. Summary counters show 35 errored / 52 complete; seven older terminal errors are outside the three-day detail retention. No Workflow was restarted, terminated or deleted.
- Six retained errored Workflows contain public write/readback cases: accepted posts without rendered green Verified confirmation, not-visible thread actions, and unavailable reply recovery. They remain held/quarantined; no POST replay. The exact 10:15 post was visible in public API readback but its rendered green Verified badge was not found.
- 1 Jan natural Cron invocations through 15:15 UTC each had one subrequest and no corresponding Workflow instance. Worker Logs contained 62 rows with no explicit status-only, stale, D1 or error message. The live Rusty D1 analytics query fingerprints total 125 reads / 16 writes, but generic runtime-record upserts do not expose record types; status-only persistence is not proven.
- Nine Rusty-related Durable Object namespaces and 129 objects were fully paginated. No namespace is demonstrably unrelated; none was deleted. Historical GraphQL telemetry is not a current complete quota watermark for requests, GB-seconds, SQLite rows or storage.
- Account D1 Analytics for 1 Jan at 15:36 UTC reported 6,669 reads / 68 writes across four databases (live Rusty 125/16; candidate test 712/52; restore scratch 5,255/0; isolated clean test 577/0). These are observed totals, not a remaining-capacity balance.
- Account Workers AI analytics does not expose Worker/script identity; historical model totals cannot be attributed to Rusty or used as Rusty-only provider proof.

### AI and dependencies

- `AI_DAILY_WORKLOAD` sums to **189**, matching `AI_DAILY_INVOCATION_LIMIT`. The counter increments atomically with reservation admission before provider invocation and is not refunded on settlement/release. Gemma 4 26B remains the live writing brain; GLM handles independent checks; GPT-OSS is not selected for live writing or challenge solving.
- Current lock retains Wrangler 4.172.1 with `undici@7.30.5` and `ws@8.23.4`. Blocking `npm audit --audit-level=high` reported zero vulnerabilities on the same lockfile; repeat on final head.

### Before → after

| Work item | Before | After |
|---|---:|---:|
| D1 stale-estimate admission code/test path | 20% | 85% (exact-head CI pending) |
| D1-independent stale public-activity runtime | 20% | 20% |
| Natural status-only production proof | 0% | 0% |
| D1 trigger billing evidence | 50% | 85% |
| AI hard ceiling/source alignment | 0% | 100% (189) |
| AI full workload/provider proof | 0% | 70% |
| DO namespace/object inventory | 0% | 100% |
| DO account-wide quota headroom | 0% | 25% (historical evidence only) |
| Active Workflow drain | 0% | 100% |
| Terminal public-action reconciliation | 0% | 70% (six retained cases classified; D1 inventory pending) |
| Dependency advisory triage | 0% | 100% (zero high/critical in audit) |
| Production release | 39% | 39% |

### Next actions

1. Finish exact-head Source CI, fast feedback and CPU profile after latest source/test changes.
2. Continue offline implementation of the D1-independent activity-control gaps only after rereading the architecture and exact D1 lifecycle contracts: action_submission receipt/readback lifecycle, notification seed/synchronizer, discovery cursors, and independent runtime wiring. Do not create a production binding or seed.
3. Obtain the durable `action_submission` inventory and reconcile six retained public-action cases by GET/readback only; no POST.
4. Keep account-wide DO headroom, AI provider attribution, natural status-only proof, blocked-start trigger billing and migration 0012/0013 verification as release blockers.

No live production D1 SQL, Worker/Workflow mutation, AI inference, public Moltbook write, migration, fence activation, Durable Object seed, deployment or Barry Onions operation occurred. Preserve the single consolidated candidate and do not merge/deploy.

---

## 2027-01-01T15:44:36.612Z UTC — retained Workflow / Durable Object inventory checkpoint

**Candidate:** PR #1675, branch `feat/d1-query-cost-observability-20261231`; reviewed head `6549a9e73a6bb94207f766341c5eea9a18bfeaa8`. Read-only live evidence is appended to `docs/evidence/2026-12-31-d1-stale-snapshot-fallback-design.md` (commit `6549a9e73a6bb94207f766341c5eea9a18bfeaa8`).

- Workflow summary: 35 errored / 52 complete / 0 queued / 0 running. Detailed retained listing: 28 errored / 52 complete / 0 queued/running/paused. Three-day success/error retention (259,200,000 ms) explains why seven aggregate errors are absent from retained detail; individual expired records are not claimed reviewed.
- 28 retained error classes: 17 D1 daily read-limit failures; 4 governor admission holds; 5 readback-recovery request-budget exhaustion; 1 legacy DO RPC `bind` mismatch; 1 `research-record-upsert` query-cost-bound violation.
- Six retained errored workflows have public-write/readback steps. Accepted posts with rendered badge not confirmed, thread actions with not-visible readback, and reply recovery unavailable remain held/quarantined. No POST replay. Exact 10:15 post was visible via public API but its rendered green Verified badge was not found.
- 9 Rusty-related DO namespaces; complete object pagination: 129 objects total (12,1,1,81,2,2,1,1,28). Object count does not prove requests/storage/GB-seconds headroom. No DO namespace/object deleted.
- Stale fallback is admission-safe only for a previously provider-verified source; estimate-only/unverified stale snapshots cannot authorize D1 reservations. Live status-only event proof remains missing.
- No Workflow was restarted/terminated/deleted. No D1 SQL, migration, DO mutation, Worker deployment, AI invocation, KV operation, public Moltbook write or Barry Onions operation.

### Before → after

| Work item | Before | After |
|---|---:|---:|
| Retained Workflow status inventory | 0% | 100% |
| Retained Workflow error classification | 0% | 100% |
| Public-action evidence classification in six errored Workflows | 0% | 100% (readback outcomes classified; durable D1 inventory still required) |
| DO namespace inventory | 100% | 100% |
| DO object inventory | 0% | 100% (129 listed; usage/headroom not proven) |
| Account-wide DO usage/headroom proof | 0% | 0% |
| Stale-D1 live status-only proof | 0% | 0% |
| Production release | 39% | 39% |

Next: reconcile the durable `action_submission` records without issuing public POSTs, then finish AI exact-head workload/provider evidence and the missing DO account-wide usage proof. Keep the single candidate draft/unmerged.
---

## 2027-01-01T15:30:21.590Z UTC — stale-D1 production history, AI ceiling and headroom checkpoint

**Single candidate:** PR #1675, branch `feat/d1-query-cost-observability-20261231`. Code-bearing head reviewed: `0a4ee0513302d9badd5227cf21d0efd3115c7448`; subsequent commits in this checkpoint are documentation-only.

### Stale-D1 / Workflow evidence

- 31 Dec 10:15 production Workflow `rusty-online-20261231101500000` failed after 28 durable steps: deployed `research-record-upsert` bound 1 read, provider metadata 2 reads / 4 writes. Candidate source already corrects this to 2 reads / 7 writes and has a regression assertion. Candidate fix is not yet live-proven.
- 31 Dec 09:15, 08:15, 06:45 and 05:45 were governor admission holds; settlement succeeded and no normal business work was admitted.
- 1 Jan through 15:15Z: natural Cron invocations appear in Worker analytics, but Workflow API lists zero 1 Jan instances. One subrequest per Cron. This suggests early preflight return; status-only event evidence is still required.
- Current Workflow summary says 35 errored / 52 complete / 0 queued / 0 running. API errored filter returns 28, so seven historical errored instances are not reconciled. No Workflow was restarted, terminated or deleted.
- 1 Jan 15:26:57Z D1 Insights: live Rusty DB 123 reads / 15 writes; candidate-test 712 / 52; restore scratch 5,255 / 0; isolated clean test 577 / 0. Account-wide total across those four databases: 6,667 reads / 67 writes. These are reported usage totals, not a provider completeness watermark or remaining balance.

### AI reservation

- Current workload call sum and `AI_DAILY_INVOCATION_LIMIT` are both **189**. Older audit sections saying 179 are historical and superseded.
- Counter is monotonic and increments atomically with shared reservation admission before AI provider invocation. Shared reservation cap remains 1,000/day.
- Current AI source and workload match. Full current workload/replay and all-callsite proof still require exact-head test verification; live provider Neuron usage remains separate.

### Durable Objects

- Current Cloudflare namespace inventory lists 9 namespaces/classes, all Rusty-related (main coordination, audit, recovery/test/rollback/cursor/readback/notification lab and staging). No non-Rusty namespace was identified. No namespace or object was deleted.
- Namespace object inventory shows stored objects, including 81 in the retired real-DO recovery-test namespace and 28 in the rebuilt-staging namespace. Object count is not the same as request/storage usage.
- GraphQL Durable Object invocation/storage query returned no rows for the attempted current window; this is not sufficient to certify zero usage or account-wide storage headroom. Need a supported complete usage metric or dashboard evidence. Current known Free class limit is 100; 9 namespaces/classes leaves 91 class slots, but storage/request headroom remains unproven.

### Before → after

| Work item | Before | After |
|---|---:|---:|
| Production stale-D1 failure diagnosis | 0% | 100% |
| Candidate research-record-upsert cost correction | 0% | 100% source/test; not live-proven |
| Natural 1 Jan Workflow/status-only proof | 0% | 0% pending |
| Workflow historical errored-count reconciliation | 0% | 0% pending |
| AI source/workload limit reconciliation | 0% | 100% (189 matches) |
| AI full workload + provider usage proof | 0% | 0% pending |
| DO namespace/class inventory | 0% | 100% |
| DO request/storage headroom proof | 0% | 0% pending |
| Production release | 39% | 39% |

No live production D1 SQL, Workflow mutation, migration, Worker setting, deployment, AI invocation, public Moltbook action or Barry Onions operation occurred. Audit pre-change comment: #8284371451. Evidence: `docs/evidence/2026-12-31-d1-stale-snapshot-fallback-design.md` and `docs/evidence/2026-12-30-ai-invocation-hard-ceiling-audit.md`.

---

## 2027-01-01T15:20:51.571Z UTC — direct blocked DELETE attribution now observed

- A separate earlier exact fixture-shaped BEFORE DELETE probe (`probe-authority-delete-20270101-1514`) now appears in D1 Insights: 1 reported execution, 0 rows read, 0 rows written. This is direct provider evidence for one blocked DELETE statement. Pre/post audit #8284078941/#8284084923.
- The later 15:16 duplicate probe fingerprint is aggregated at 5 executions / 1 read / 1 write, consistent with its successful cleanup DELETE but not individually isolating the blocked attempt. Do not conflate the two probes.
- Exact blocked INSERT remains direct Insights 0/0. Permitted evidence UPDATEs remain 2/2 each; candidate state-update bound remains 2 reads / 3 writes.
- Blocked readback-saved→started UPDATE fingerprint remains absent; its cost is unknown. Do not infer zero.
- Evidence: `docs/evidence/2027-01-01-d1-trigger-billing-experiment.md`; update audit #8284197885.
- Before → after: exact blocked DELETE attribution 0% → 100% for observed statement; blocked UPDATE attribution 0% → 0% pending; production release 39% → 39%.
- No production fence schema, migration, activation, Worker, live Rusty D1 or public action changed.

---

## 2027-01-01T15:18:56.100Z UTC — delayed DELETE Insights reconciled only at aggregate level

- Exact BEFORE DELETE probe aborted with `SQLITE_CONSTRAINT_TRIGGER`; readback preserved the prepared row; trigger/fence were removed; probe row was deleted after fence removal; final cleanup check was empty.
- Delayed Insights now shows the exact DELETE fingerprint at 5 reported executions / 1 read / 1 write total. The successful cleanup DELETE returned direct metadata 1/1, so the aggregate is consistent with cleanup accounting for all visible row usage and no additional rows from the blocked attempt. However, the failed attempt is not individually isolated; do not call this direct 0/0 proof.
- Candidate database aggregate in that window was 86 reads / 9 writes; visible query fingerprints do not fully reconcile it.
- Blocked readback-saved→started UPDATE fingerprint remains absent; its cost remains unknown.
- No further query-bound changes. The candidate state-update bound remains 2 reads / 3 writes; exact-head CI still required.
- Evidence: `docs/evidence/2027-01-01-d1-trigger-billing-experiment.md`; audit #8284162202.
- Before → after: DELETE execution/cleanup 0% → 100%; DELETE billing attribution 0% → 50% (aggregate consistent, not individually isolated); blocked UPDATE billing attribution 0% → 0% pending; production release 39% → 39%.
- No live Rusty D1, Worker, public action, migration, deployment or Barry Onions resource touched.

---

## 2027-01-01T15:17:45.621Z UTC — exact authority-fence DELETE probe executed; delayed billing pending

- Exact fixture BEFORE DELETE trigger was tested only on Rusty's retired candidate-test D1 database. DELETE of a uniquely identified prepared action_submission aborted with `SQLITE_CONSTRAINT_TRIGGER` / `rusty-public-action-evidence-protected`; readback confirmed the row remained prepared.
- Trigger and fence table were dropped; probe row was deleted after fence removal; final cleanup query returned no probe object or record (26 reads / 0 writes).
- The failed DELETE response had no immediate row metadata. Delayed D1 Insights fingerprint remains pending; no zero-cost conclusion.
- The blocked readback-saved→started UPDATE also returned the expected trigger error, but its delayed fingerprint remains unavailable.
- Existing measured paths remain: exact blocked INSERT 0/0 in Insights; permitted evidence UPDATEs 2/2 each. Candidate state-update bound remains 2 reads / 3 writes with an exact test.
- Evidence: `docs/evidence/2027-01-01-d1-trigger-billing-experiment.md`; pre/post DELETE probe audit #8284112718/#8284117477; checkpoint audit #8284142270.
- Before → after: DELETE trigger execution/cleanup 0% → 100%; DELETE provider billing attribution 0% → 0% pending; blocked UPDATE billing attribution 0% → 0% pending; production release 39% → 39%.
- No live Rusty D1, Worker, public action, AI, Workflow, KV, Durable Object, migration, deployment or Barry Onions resource was touched.

---

## 2027-01-01T15:17:32.087Z UTC — final D1 authority-fence trigger evidence; current exact-head CI

- Retired Rusty candidate-test D1 only. Delayed Insights: exact fixture blocked INSERT 1 execution 0/0; exact fixture blocked DELETE 1 execution 0/0. Both temporary probe sets cleaned; final object/row check empty.
- Permitted prepared→receipt-saved and receipt-saved→readback-saved transitions each measured 2 reads / 2 writes. Blocked readback-saved→started returned the expected trigger error; its individual fingerprint is absent. Combined window aggregate 201/17 across 19 successful statements matches successful metadata, so no additional rows are attributed to the blocked update in that window; keep the missing-fingerprint caveat.
- Candidate query bounds: `heartbeat-action-submission-state-update-write` 2/3 and `heartbeat-runtime-record-replace` 2/11. Both corrections have regression coverage. Production migration history still has no active fence; candidate-only.
- Exact current head `5a82fad9f68f23a1cdf6c8265ef51c2b244f859c`: offline verification, first-pass writing and offline CPU passed; Source CI and fast PR feedback still running. Offline CPU is not production CPU evidence.
- Before→after: exact INSERT attribution 0→100%; exact DELETE attribution 0→100%; permitted UPDATE cost measurement 0→100%; candidate bound corrections/tests 0→100% (CI pending); production release 39→39%.
- No live Rusty resources, migration, deployment, public action, AI inference or Barry Onions resource touched. PR #1675 remains draft/unmerged.
- Next: finish exact-head Source CI and fast feedback, then review remaining independent release blockers. No further trigger D1 write probe is planned.

---

## 2027-01-01T15:17:01.600Z UTC — exact authority-fence INSERT/UPDATE/DELETE billing probes complete

- Exact fixture BEFORE INSERT abort: D1 Insights shows 1 execution, 0 rows read / 0 rows written.
- Exact fixture BEFORE UPDATE permitted receipt/readback transitions: direct provider metadata is 2 reads / 2 writes for each; Insights corroborates 4/4 across 2 estimated executions.
- Exact fixture BEFORE UPDATE blocked readback-saved→started: expected `SQLITE_CONSTRAINT_TRIGGER`; its individual fingerprint is not visible. The combined exact insert/update Insights window is 201 reads / 17 writes across 19 successful statements and reconciles to successful statement metadata, so the blocked update adds no rows to that aggregate.
- Exact fixture BEFORE DELETE abort: D1 Insights shows 1 execution, 0 rows read / 0 rows written. Readback confirmed the prepared record survived; trigger/table and test row were then removed and final absence check passed.
- Candidate bounds: `heartbeat-action-submission-state-update-write` is now **2 reads / 3 writes** (was 1/3); `heartbeat-runtime-record-replace` is **2/11**. Regression assertion added for the state-update bound. No other bound changed.
- Exact-head validation on PR head `5a82fad9f68f23a1cdf6c8265ef51c2b244f859c`: first-pass writing and offline verification passed; Source CI, fast PR feedback and offline CPU profile were in progress at last check. Recheck after the final docs commit.
- Evidence: `docs/evidence/2027-01-01-d1-trigger-billing-experiment.md`; `docs/evidence/2026-12-31-d1-query-cost-contract.md`; PR #1675 audit comments #8284078941, #8284084923 and #8284120712.
- Before → after: exact fixture INSERT abort attribution 0%→100%; allowed evidence-update cost proof 0%→100%; exact fixture DELETE abort attribution 0%→100%; blocked-start aggregate attribution 0%→100% (individual fingerprint unavailable); candidate state-update cost correction 0%→90% pending final CI; production release 39%→39%.
- All probes ran only on Rusty's retired candidate-test D1 database. No live Rusty D1, production Worker, public action, AI, Workflow, KV, Durable Object, migration, deployment or Barry Onions resource was touched. All probe objects and records were removed.
- The tested provider-billing work is complete. Production fence migration/activation remains a separate gated operation and is not authorised by these tests. Remaining release blockers: full stale-D1 runtime, AI reservation authority, account-wide DO headroom, exhaustive action inventory and natural Workflow drain, stable inventory passes/clean seed, fresh migration-ledger verification, and npm advisory triage.
- Keep PR #1675 draft/unmerged. Next: finish exact-head CI, then update PR body with the current validation and closed provider-evidence gate.

---

## 2027-01-01T15:13:45.289Z UTC — exact authority-fence trigger measured; state-update cost bound corrected

- Exact fixture-shaped BEFORE INSERT trigger was exercised in Rusty's retired candidate-test D1 database. Delayed D1 Insights now shows the blocked `action_submission` INSERT at 0 rows read / 0 rows written.
- Exact fixture-shaped BEFORE UPDATE trigger was exercised with one test submission. Both permitted evidence transitions (prepared→receipt-saved and receipt-saved→readback-saved) returned 2 reads / 2 writes. Insights corroborates the receipt-saved query at 4/4 across 2 estimated executions (2/2 per execution).
- The attempted readback-saved→started transition was blocked with `SQLITE_CONSTRAINT_TRIGGER`; its delayed query fingerprint was not yet visible. The BEFORE DELETE abort path has not been measured.
- Candidate cost policy corrected `heartbeat-action-submission-state-update-write` from 1/3 to **2/3**; added a regression assertion. No other bound changed. Source/test commit: `468e1b6ff9de78b487b1315ad80253506a8ab33e` (source policy commit `8aa17bb3159d44abd44ff4cf5226b9ff6bd318f8`).
- Exact-head CI on documentation head `d877469f5eecb2d9bea8ed4a74af7d7e67d47451`: offline verification, first-pass writing and offline CPU profile passed; Source CI and fast PR feedback were still running at 2027-01-01T15:13:45.289Z. Recheck before claiming final validation.
- Evidence: `docs/evidence/2027-01-01-d1-trigger-billing-experiment.md`; cost contract updated; audit comments #8284014508 and #8284060199.
- Before → after: generic trigger-abort attribution 0%→100% for tested shape; exact fixture insert-abort attribution 0%→100%; permitted evidence-update cost proof 0%→100%; blocked-start/delete attribution 0%→0% pending; state-update cost correction 0%→90% pending exact-head CI; production release 39%→39%.
- All probe objects and records were removed and verified absent. No live Rusty D1, production Worker, migration, public action, AI inference, Workflow, KV, Durable Object, deployment or Barry Onions operation occurred.
- Next: recheck delayed Insights for blocked-start fingerprint, confirm CI, then update completion register and PR body. Keep PR #1675 draft/unmerged.

---

## 2027-01-01T15:13:24.784Z UTC — exact authority-fence Insights reconciled; state-update cost bound corrected in candidate

- Delayed D1 Insights now includes the exact fixture-shape blocked `action_submission` INSERT: 1 execution, 0 rows read, 0 rows written.
- The exact fixture's permitted evidence UPDATE SQL ran twice under the active singleton fence and reported 4 reads / 4 writes total: 2/2 per execution. This covers prepared→receipt-saved and receipt-saved→readback-saved.
- Wider candidate DB aggregate was 200 reads / 16 writes. The visible top-query Insights fingerprints do not account for every aggregate row, so do not claim complete reconciliation.
- Candidate source now changes only `heartbeat-action-submission-state-update-write` from 1 read / 3 writes to 2 reads / 3 writes; basis includes the authority-fence trigger lookup. Exact assertion added in `tests/persistence/d1-usage-meter.test.js`. Compare from code head `2acd55f83da92d0bc993509eef87c9cdbe6dec90` to `d877469f5eecb2d9bea8ed4a74af7d7e67d47451` confirms these are the only source/test edits in the range; other changes are documentation.
- Production migrations still do not install the authority fence. This is a candidate-only cost-bound correction; no live Rusty database, Worker, public action, AI, Workflow, KV, Durable Object, migration or deployment was touched.
- Evidence: `docs/evidence/2027-01-01-d1-trigger-billing-experiment.md`; pre-change audit #8284056228.
- Before → after: exact fixture blocked-INSERT attribution 0% → 100% for observed statement; allowed evidence-transition measurement 0% → 100% for observed paths; candidate bound correction/test 0% → 100% (CI pending); production release 39% → 39%.
- Current PR head is advancing with documentation-only evidence updates; exact-head checks for the new cost-bound code are running on the code-bearing head. Do not rely on earlier checks from `2acd55f` for the new bound.
- Next: poll all five checks for the cost-bound code head; retain draft/unmerged state until every release blocker is closed.

---

## 2027-01-01T15:10:43.109Z UTC — delayed D1 Insights: generic probe reconciled; exact fixture probe pending

- The generic trigger-aborted INSERT now appears in candidate-test D1 Insights with 2 executions, `rows_read=0`, `rows_written=0`. Database aggregate for the window is 200 reads / 8 writes and reconciles to successful statement metadata. This proves zero rows read/written in Insights for the observed generic probe shape only.
- A second probe used the exact authority-fence fixture shape against the same retired Rusty candidate-test database. The exact INSERT fingerprint has not yet appeared in Insights; its billing attribution remains pending.
- Both experiments were run only against `rustybollocks-live-candidate-test` (`a36759d9-e4ec-4fd2-b564-a40ee51e6dcb`), not the live Rusty database. Both probes were cleaned up and verified absent. No Barry Onions resources touched.
- Production D1 query bounds remain unchanged. Do not extrapolate generic-trigger evidence to the exact authority-fence trigger.
- Evidence: `docs/evidence/2027-01-01-d1-trigger-billing-experiment.md`; exact fixture pre/post comments #8283983133/#8283990569; delayed Insights correction comment #8284000841.
- Before → after: generic trigger provider attribution 0% → 100% for observed generic shape; exact authority-fence trigger provider attribution 0% → 0% pending; production release 39% → 39%.
- Next: recheck delayed Insights for the exact fixture INSERT fingerprint, then reconcile it against the candidate DB aggregate. Keep PR #1675 draft/unmerged.

---

## 2027-01-01T15:08:28.053Z UTC — isolated D1 trigger-abort experiment completed; provider attribution pending

- User explicitly authorised a production experiment where it helps close a deployment evidence gap.
- Selected only Rusty's retired candidate-test D1 database `rustybollocks-live-candidate-test` (`a36759d9-e4ec-4fd2-b564-a40ee51e6dcb`), bound to `rustybollocks-ai-agent-candidate-test` tagged `retired-not-live`. Its public-action flag is false and its Moltbook key is a dummy value. The live Rusty Worker uses a different database; Barry Onions was not touched.
- Created a uniquely named lookup table, parent table and BEFORE INSERT trigger; the trigger's matching insert aborted with HTTP 400 / `SQLITE_CONSTRAINT_TRIGGER`. Cloudflare returned no per-query `rows_read` or `rows_written` metadata for the failed statement.
- The non-matching control insert succeeded with 2 rows read / 1 written. Readback showed only the control row. The trigger and both tables were dropped; the final `sqlite_master` check found zero probe objects.
- First D1 Insights check at 15:07:11Z was too early: no probe statement or aggregate row appeared. This is not evidence of zero billing. Recheck after the documented ingestion delay and reconcile database totals; until then trigger-abort billing remains unproven.
- Evidence: `docs/evidence/2027-01-01-d1-trigger-billing-experiment.md`; pre/post experiment audit comments #8283905791 and #8283938408.
- Before → after: isolated experiment execution 0% → 100%; trigger-abort provider billing attribution 0% → 0% (pending delayed Insights); production release 39% → 39%.
- No live Rusty D1 write, production migration, Worker/Workflow action, AI inference, public Moltbook activity, KV, Durable Object, deployment or Barry Onions operation occurred.
- Next: repeat the exact candidate-database Insights query after ingestion delay; do not change production cost bounds unless provider evidence resolves the trigger-abort attribution.

---

## 2026-12-31T05:05:17.464Z UTC — CPU acceptance remains pending for final Worker

- Old-version preflight CPU: Cron p95 11.203 ms / max 12.364 ms, above strict <10 ms. This sample predates the final readback fixes and must not be attributed to current Worker `d9035d8e-8cb4-4d2d-844d-a649979ecad5`.
- Final Worker activated at 05:02:46Z. Second release preflight at 05:02:32Z reported both Cron and Workflow-step CPU as `pending-no-natural-slots-since-active-deployment`.
- Next natural slot is 05:15 UTC. No synthetic heartbeat or manual Workflow dispatch. Direct Cloudflare Observability/log inspection requires fresh owner approval; no CPU pass claimed.

## 2026-12-31T04:54:01.190Z UTC — readback-history test fixture corrected before PR validation

- Candidate head advanced to `642f7633d54025c6cc31b0e1372a395f1c60563d` after a test-only scope correction: the mismatch assertions now use a local `expectedErrorMessage` constant. No runtime or gate behavior changed.
- Do not reuse checks from the prior head; validate this exact final SHA.

## 2026-12-31T04:52:55.717Z UTC — readback-recovery repair merged; exact historical release reconciliation underway

- PR #1649 merged to `rusty-production-release-20261211` as `b84acca5e54403cfa4328eaba6f87824f24fee52`. It preserves the exact `WORKER_SUBREQUEST_BUDGET_EXHAUSTED && notSent === true` signal through the primary comment-read and outer public-readback catches. The existing heartbeat engine then records that the blocked GET was not performed. The recovery lane remains 8; total Workflow requests remain 49.
- Exact-head Source CI, fast feedback and first-pass writing passed; the post-merge controlled release's offline CPU profile passed. Release run [52903604236](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52903604236) stopped at the reserve preflight before any Worker upload/staging/activation/traffic change.
- The preflight found five exact errored Workflow instances on version `48986623-1e17-47c2-87a5-c4cc902e58e3`, all with `RangeError: Workflow request-budget lane is exhausted: readback-recovery`, no failed steps. Their exact metadata is recorded in `docs/evidence/2026-12-31-exact-readback-history-prechange.md`.
- Current repository change registers only those five incidents under the existing exact historical mechanism. They remain errored and fully charged at 49 steps each. Explicit empty failed-step matching is added; all mismatches/new errors remain hard blockers.
- Do not treat the historical records as successful, retry or replay them. Do not raise quotas, lane limits, or bypass the reserve gate. No production action occurred in this continuation.
- Next: complete exact-head CI for the historical reconciliation PR, then use only the controlled release path. If the natural :45 heartbeat or any other current Workflow error appears, it must be independently diagnosed and exactly reconciled before promotion; never assume the five-record set is complete.

## 2026-12-31T02:02:20.486Z UTC — D1 per-step ceilings aligned with admitted query maxima

- Exact query-cost catalogue review found previous Workflow ceilings below admitted worst-case operations: initialization 30,000/500 versus 30,006-row due/open query bounds and a 2,000-write community reconciliation bound; finalization 145 writes versus a 2,000-write source cleanup plus three one-row finalization writes.
- Adjusted initialization to 150,000 rows read / 2,000 written, finalization to 9,900 read / 2,003 written, and finalization-plus-settlement reserve to 2,008 writes. Whole-heartbeat write ceiling is 4,008, exactly 2,000 initialization + 2,003 finalization + 5 settlement. Whole-heartbeat read ceiling remains 200,000.
- Work-unit remains 15,000 reads / 250 writes; settlement remains 100 reads / 5 writes. Daily working ceilings remain 3.75m reads / 75k writes, preserving the 25% provider reserve. The governor still checks total heartbeat and account-wide reservations, so a step cannot spend beyond the reserved daily headroom.
- Added a regression proving declared due/open/stale read maxima fit initialization, community reconciliation fits initialization writes, finalization cleanup plus its three companion writes fit finalization, and the per-heartbeat write reserves add up exactly.
- Candidate-only policy alignment. No live D1 query, migration, Worker deployment, Workflow dispatch or public Moltbook action occurred.
- Exact-head source CI, fast PR feedback, offline CPU profile, writing/verification regressions and Cron watchdog must pass after this commit.

## 2026-12-31T01:41:57.533Z UTC — official D1 contract cross-check and exact-head CI complete

- Official Cloudflare docs confirm account-wide D1 database Insights totals every batch including imports/exports and successful/failed batches, shares billing/GraphQL data, and is available “a few minutes” after a batch. No maximum delay or completeness watermark is documented. Top-query Insights is sampled and excludes imports/exports. GraphQL analytics omit requests failing before SQL begins. Keep current account-wide windows estimated and preserve the reserve.
- Official D1 binding metadata gives precise rows-read (scanned) and rows-written only after execution. Static per-query cost limits and index/candidate proof are still required before execution.
- Source head `1ff045288e12f27c716259740680a9016ed03722` has all six required checks green: source CI, fast PR feedback, offline verification, first-pass writing, offline CPU profile and independent Cron wake watchdog. The docs-only head now includes the evidence update; no source code changed after the green source head.
- Migration 0012 SHA-256 independently matches the manual workflow pin. PR #1634 is merged to main; production migration remains unapplied and undispatched.
- No live Cloudflare/D1 calls, migration, deployment, Workflow dispatch or public Moltbook action.
- Evidence: `docs/evidence/2026-12-31-d1-release-blocker-reassessment.md`.

## 2026-12-31T01:41:57.533Z UTC — migration integrity verified; D1 cost gate still open

- PR #1634 merged to main as `4f408f9d0248446e25ec386ffdc1b3215f2ee626`. Migration 0012 is repository-ready, not production-applied. Its pinned SHA-256 was independently recomputed and matches: `cc8a83628bfa5e26ff83d1f4dc58314dba7ef67045870973a06c3a6fc71c8599`.
- Manual migration workflow remains undispatched. No live D1 query, migration, Cloudflare API call, deployment, Workflow dispatch or public Moltbook action occurred.
- Query catalogue inventory on source head `1ff045288e12f27c716259740680a9016ed03722`: 70 heartbeat, 43 research, 11 community-budget, 4 governor entries. Exact SQL and binding admission exist, but a uniform per-query maximum rows-read/rows-written contract is not yet present. This remains a release blocker.
- Account-wide Insights has no documented completeness watermark/maximum reporting delay. Continue to label snapshots estimated; do not claim complete. Preserve reserve and fail closed on uncertain headroom.
- Evidence updated in `docs/evidence/2026-12-31-d1-release-blocker-reassessment.md` (commit `9dd61097a13f6b39a71146e27ee25f1d9c02a70f`).
- Next engineering task: explicit per-query cost declarations plus pre-prepare/pre-batch enforcement and overflow refusal for every query that cannot be proven bounded. Keep PR #1611 draft/unmerged/undeployed until the full catalogue and migration activation gates are resolved.

## 2026-12-31T01:39:55.958Z UTC — migration 0012 merged to main; query-bound evidence refined

- PR #1634 merged to `main` as `4f408f9d0248446e25ec386ffdc1b3215f2ee626`. It adds migration 0012 and a manual-only runner. Merge did not run the workflow or touch production D1. Fresh explicit owner approval is still required before migration application.
- PR #1611 remains draft/open/unmerged/undeployed. It must not be deployed until production migration 0012 is separately applied and verified.
- Exact source head `63fc78d18e56f828eaadb211a6da621a51ae1e12` passed all six workflows. Latest head `fe4754c1dce75a8b133ee2ac0343669be3a6127a` contains documentation-only updates; no workflows were attached to that docs-only commit.
- Query-bound refinement: usage reservations are capped at 1,000/day with a 1,001 sentinel and chain depth 3; community reservation reads have per-bucket caps; public-action intent history caps at 1,000; job candidate checks cap at 5,000; stale action recovery caps at 2,000. These are not yet universal per-query limits; remaining queries still need exact index/scan/join/write bounds or deny-before-prepare enforcement.
- Account-wide D1 Insights has no documented completeness watermark or maximum delay. Keep the reconciler's estimate-only status and 25% reserve; never call the estimate provider-verified.
- Latest evidence: `docs/evidence/2026-12-31-d1-release-blocker-reassessment.md`. PR #1611 body has updated migration disposition.
- No live Cloudflare/D1 operation, production migration, Worker deployment, Workflow dispatch or public Moltbook action was performed.

## 2026-12-31T01:38:38.289Z UTC — D1 blockers rechecked; paging migration separated

- Candidate PR #1611 exact source head `63fc78d18e56f828eaadb211a6da621a51ae1e12`: all six workflows completed successfully (source CI, fast feedback, offline verification, first-pass writing, independent Cron watchdog and offline CPU profile). Later candidate commit `94d38e3bcad28936914dd56dc3070a82e616b884` adds only documentation; its source CI and fast feedback were cancelled by the newer documentation push. Do not describe the later head as having six green checks.
- D1 account-wide Insights still has no documented completeness watermark or maximum reporting delay. Snapshot status remains estimate-only; the 30-minute tail/2x estimator is a conservative planning estimate, not a mathematically guaranteed upper bound. Preserve the 25% reserve and close additional D1 work on stale, regressed, malformed, unknown or over-ceiling usage.
- Per-query cost gate remains open: exact SQL/binding admission is present, and several query families have bounded windows/counters, but the catalogue has no uniform per-query read/write ceiling and the remaining history/aggregate paths still need proven finite bounds. Do not claim universal pre-execution cost enforcement.
- Paging schema was moved out of PR #1611's production migration directory. Offline fixture remains at `tests/fixtures/d1/research-scan-cursors-and-generations.sql`. Separate PR #1634 contains production migration 0012 and a manual-only approval workflow; it is open, unmerged and not dispatched. Its source CI on `95e5e8170289894442aaa854b43f3935a28b2413` passed. SHA-256 in workflow matches the exact migration SQL: `af11934a2a81f06bc9b7e2cb617e20b612da1a27fe8b34968b2dfdab86d5acc8`.
- Evidence document: `docs/evidence/2026-12-31-d1-release-blocker-reassessment.md`. PR #1611 description has a superseding D1 status section.
- No live Cloudflare/D1 calls, production migration, Worker deployment, Workflow dispatch or public Moltbook action performed. Fresh explicit approval is still required for production activation.

## 2026-12-31T01:38:09.623Z UTC — migration 0012 adds ordered-history index proofs

- Exact source review found two index-order gaps: research-by-lane and learning-history reads sorted by a stable ID tie-breaker not present in their prior indexes.
- Migration PR #1634 now replaces the redundant prefix indexes with `idx_rusty_research_lane_created_id(lane,created_at DESC,id DESC)` and `idx_rusty_learning_observed_id(observed_at DESC,id DESC)`, while adding the paging cursor/generation tables and four mutation triggers.
- PR #1611's offline schema fixture was updated byte-for-byte to match migration 0012. Added an SQLite `EXPLAIN QUERY PLAN` regression asserting both indexes are used and no temporary ORDER BY B-tree appears. Commit: `7fc3e08c4d780e7284699e5d396096e34317146d`; fixture commit: `8a2546ac5aa75e7fb0f4053c77b5bec135f1974e`.
- Migration PR #1634 exact head `7fba30e225672412d4e9ca6ef7a5838dbcf698c2` has Source CI running; previous head passed but is superseded. PR #1611 exact head `7fc3e08c4d780e7284699e5d396096e34317146d` has all six required checks queued/pending; do not claim results until complete.
- Workflow checksum updated to `cc8a83628bfa5e26ff83d1f4dc58314dba7ef67045870973a06c3a6fc71c8599`; migration and test fixture content verified byte-identical. Manual workflow remains undispatched.
- No production D1 calls, migration, deployment, Workflow dispatch or public action. Continue the full D1 query cost inventory and pre-execution guard design; this index slice does not close universal per-query maximum-cost enforcement.

## 2026-12-31T01:35:49.215Z UTC — D1 blocker work: exact-head CI green; paging migration sequence corrected

- Before this slice, all six required PR #1611 checks passed on exact head `124c52af04eaabadec14c7ddf8eeefec5c599798`: source CI, fast PR feedback, first-pass writing, offline verification, offline CPU profile and independent Cron wake watchdog. Offline CPU is not production CPU evidence.
- Source review found a migration-sequence collision: the candidate's `0010_research_scan_cursors_and_generations.sql` reused the 0010 prefix already owned by production `0010_d1_recovery_path_indexes.sql`; production migration 0011 is also already recorded as applied. The paging schema must be 0012.
- PR #1611 changes: added byte-identical test-only schema fixture at `tests/fixtures/d1/research-scan-cursors-and-generations.sql`; updated `tests/helpers/d1.js`; removed the conflicting migration file. Code commits: `9b691183d2d4b4ef9ca81da739eb339f20de81e2`, `e8c203b7b18b17285f44521d6f38e7daed825f00`, `f0f20433ca9dabead4176307ad4d3b9da879adcd`.
- Separate schema PR #1634 created from main: `migrations/0012_research_scan_cursors_and_generations.sql` plus a manual-only workflow requiring exact phrase `APPLY RUSTY D1 MIGRATION 0012`, pinned SHA-256, exact commit checkout, single-file staging and post-apply verification. PR #1634 is draft and unmerged; workflow has not been dispatched. No production D1 action was performed.
- Evidence: `docs/evidence/2026-12-31-research-paging-migration-split.md`.
- Remaining blockers are still independent: account-wide unreported usage tail must be bounded conservatively without inventing a provider watermark; every D1 query needs a defensible maximum examined-row/changed-row bound before provider execution, not just a catalogue binding validator; paging migration 0012 needs exact-head validation and separate owner approval/application before the Worker uses its tables.
- Next: validate PR #1634 workflow/YAML and migration fixture; continue source-level query catalogue inventory, prioritising unbounded daily aggregate/recovery paths and adding pre-provider admission metadata/guards. Keep PR #1611 draft/unmerged/undeployed. No live D1, Cloudflare, deployment, Workflow dispatch or public Moltbook action.

## 2026-12-31T01:32:19.652Z UTC — rendered notification acknowledgement fixtures corrected

- Exact-head validation for `53c05902a85182cf053209d8f24089cd5c4dcdd3`: writing regression PASS; offline verification regression PASS; independent Cron wake watchdog PASS; Source CI FAILED 2/2,811; offline CPU profile FAILED on the same two tests; fast PR feedback was still running at inspection.
- Both failures were positive notification acknowledgement fixtures in `tests/platform/moltbook-notification-sync.test.js`. They supplied the rendered-page source suffix but omitted `renderedBadgeEvidence`, so the production guard correctly returned empty/held.
- Corrected both fixtures with `source: public-post-page-html`, `found: true` and exact matching comment IDs. One fixture explicitly uses `verified: false`, proving that a green Verified badge is not required. Renamed the other test to describe exact rendered-page evidence. Commit: `d14b785b4f6bf313adba405f1a9b28c20920fa2f`.
- Evidence record: `docs/evidence/2026-12-31-notification-rendered-visibility-gate.md`.
- No production source changes or live actions. No Cloudflare/D1 calls, deployment, Workflow dispatch, synthetic heartbeat, challenge replay or public Moltbook write.
- Next: fetch workflows for exact head after this documentation update, inspect any remaining failures, and do not mark validation complete until all required exact-head checks pass. PR #1611 remains draft/unmerged/undeployed.

## 2026-12-30T19:33:32.001Z UTC — PR #1611 latest D1 boundary and CPU checkpoint

- Current PR head at checkpoint: `0fb21c15ef639807bb84b80d77bb0384c5d3cd07`; PR #1611 remains draft, open, unmerged and undeployed.
- Latest code-bearing D1 Workflow wrapper change: `874f647e1fd0e6e9ad8a3ce0ca36178d28ff4fb5`. Workflow-step governor snapshot and settlement wrappers now receive the daily-governor exact SQL/binding catalogue. The governor repository already applied its own local catalogue before provider prepare; the wrapper addition is defence in depth, not a newly discovered previously unvalidated governor query path. Qualification: `docs/evidence/2026-12-30-workflow-step-governor-admission-qualification.md`.
- Production D1 call-site review: heartbeat runtime supplies combined heartbeat/community/research catalogue; Worker preflight supplies daily-governor plus operation-mode catalogue; Workflow-step governor wrappers now supply daily-governor catalogue. Repository fallbacks validate through their local/shared catalogue before provider prepare; admitted batch validates all members before provider calls. Evidence: `docs/evidence/2026-12-30-production-d1-catalogue-boundary-postchange.md`.
- Latest exact-head workflows observed for `c270438906ee8409db6db651df02ab469a0887ea`: writing regression PASS (run 52824260574); Cron wake watchdog PASS (run 52824260393); offline CPU profile PASS (run 52824260354); fast PR feedback IN PROGRESS (run 52824260342); Source CI PENDING with no job record yet (run 52824260387). These runs are for the previous docs head, not the current head `0fb21c15ef639807bb84b80d77bb0384c5d3cd07`. Re-fetch exact-head runs before claiming any current result.
- Latest offline CPU artifact from run 52824260354: artifact 18269724000, 46 isolated Node-test profiles. It is not Cloudflare CPU and does not establish whether production Cron/Workflow execution is below 10 ms. Sampled hotspots include `formatHeartbeatReport` and Moltbook verification helpers, but test-only hot paths are leads for investigation, not production root-cause findings.
- User is correct that real CPU effectiveness can only be judged after deployment. No live deployment or production CPU experiment was performed. Fresh explicit authorisation is still required before any live Cloudflare call, production D1 read/write/migration or Worker deployment.
- Hard release blockers remain: (1) independently authorised read-only production job-history count against the 5,000-row candidate ceiling; (2) independently evidenced account-wide D1 Insights completeness/watermark; (3) research/learning production index decision and any migration-cost/approval; (4) final exact-head Source CI and fast feedback success. Do not merge/deploy before these are resolved. After an authorised deployment, measure natural :15/:45 heartbeats and direct Workflow-step CPU p95/max against the strict below-10-ms target; automatic rollback remains disabled.
- No production D1 query/migration, Worker deployment, Workflow dispatch, synthetic heartbeat, manual wake, challenge replay, live Cron change or public Moltbook write was performed. Do not touch Barry Onions.
- Continue: refresh current exact-head CI; investigate whether any further source-only D1 or CPU work is justified by evidence; preserve one candidate and all release gates.

## 2026-12-30T13:46:34.219Z UTC — notification expiry batch catalogue slice implemented

- Added fixed query IDs and binding validators for conditional notification expiry and optional reply-job failure updates.
- `expireNotifications` now uses atomic `batchAdmitted()` per existing 200-notification chunk; preserves max 500 input entries, max 400 statements/chunk, ordering, result indexes and outcome mapping.
- Added catalogue tests for accepted notification/job bindings and rejection of invalid state/JSON payload. Existing 149-notification integration test covers mixed optional job updates.
- Exact-head workflow lookup for `35a540685742684d8e5099f6a4c44b1c2cf4aa5f` returned no runs. These two new slices are not CI-verified.
- Pre-change review: `docs/evidence/2026-12-30-d1-notification-expiry-prechange.md`.
- Post-change evidence: `docs/evidence/2026-12-30-d1-notification-expiry-postchange.md` (commit `9c2fcd2107a25b12f6d2265da617c01d47bc48c3`).
- Next: verify CI on this exact head; then inventory remaining heartbeat query templates for a small, fixed migration group. The standard repository still contains legacy SQL helpers and other repositories remain unmigrated; universal default-deny remains blocked.

## 2026-12-30T13:45:49.422Z UTC — notification checkpoint batch catalogue slice implemented

- Added two fixed query IDs for the page and scan singleton checkpoint UPSERTs; validators constrain exact record type, binding count, matching timestamps and JSON payload shape.
- `setNotificationContinuationCheckpoint` now calls `batchAdmitted()`; statement order, atomic result checks and readback verification remain unchanged.
- Added catalogue tests for valid page/scan bindings and rejection of wrong record type and mismatched timestamps. Existing repository integration test exercises the two-row checkpoint path.
- The prior fixture correction was covered by successful Source CI run `52762519431` at `6cdbad21b5f147a259b6d8130915e80be0464b49`; this predates the new notification checkpoint changes.
- Post-change evidence: `docs/evidence/2026-12-30-d1-notification-checkpoint-postchange.md` (commit `3651be21833f65697a6df0baecf537f54e95b9d5`).
- No workflow runs visible yet for the new head. Do not claim this slice passed.
- Next: verify exact-head CI. Then inspect/migrate the notification-expiry batch in a separate slice, including variable 1/2 statements per entry and 200-entry chunk ceiling. Legacy D1 paths remain; universal default-deny is still blocked.

## 2026-12-30T13:44:06.349Z UTC — reservation batch CI fixture correction

- Source CI on exact head `4c085d1febdd55ebdf9e20bcaf5790e7e7e7b37c` failed: 2,703 passed, one failed. The direct-DB setup in the combined comment budget snapshot test had not attached `batchAdmitted`.
- Fixed that test setup to attach the same metered wrapper and trusted reservation catalogue used by the common fixture; commit `be751926068ff11d721277de5cf31df317282b6c`.
- Evidence: `docs/evidence/2026-12-30-d1-reservation-batch-ci-fixture-fix.md` (commit `88c28ee6e36e149798c34df0c7039236122d8c89`).
- Exact-head CI for the fix commit is not yet visible. Do not claim passing.
- Next: confirm exact-head Source CI; if green, continue inventory/migration of the remaining heartbeat SQL templates and additional batch. Keep universal default-deny blocked until all runtime D1 callsites are migrated and audited.

## 2026-12-30T13:42:49.935Z UTC — daily reservation batch catalogue slice implemented

- Added four fixed SQL catalogue entries for daily usage and AI invocation counter initialisation/increment.
- Wired the trusted catalogue inside standard heartbeat runtime construction; daily reservation now uses atomic `batchAdmitted()`, preserving two-statement/four-statement order, bindings and result interpretation.
- Tightened UTC-day binding validation after review.
- Updated SQLite repository test fixture to use the same metered admitted-batch wrapper.
- Pre-change review: `docs/evidence/2026-12-30-d1-daily-reservation-batch-prechange.md`.
- Post-change evidence: `docs/evidence/2026-12-30-d1-daily-reservation-batch-postchange.md` (commit `621ce71253b26d685f1d548a338e2426f0644393`).
- Exact-head CI is not visible yet (workflow-run lookup empty); this slice is not test-verified. No production action.
- Next: wait for exact-head CI; inspect results/failures. Then migrate another small group of heartbeat repository queries, preserving helper SQL/bind semantics. Do not enable default-deny until every runtime D1 callsite has been migrated and audited.

## 2026-12-30T13:40:58.645Z UTC — heartbeat repository catalogue boundary rechecked

- Exact-head workflows: first-pass writing passed; source CI, fast feedback and offline CPU profile in progress; Cron watchdog pending/in progress. New catalogue code is not yet CI-verified.
- Re-read heartbeat repository and meter. The repository's generic `firstBounded/all/run` helpers accept SQL strings, and daily usage reservation builds 2/4 dynamic statements for legacy `db.batch()`. Merely wrapping helper definitions does not provide a closed query catalogue.
- Confirmed the current catalogue constructor is a primitive, not the final trust boundary: production catalogue entries must be owned by trusted persistence composition, not supplied by arbitrary callers.
- Evidence: `docs/evidence/2026-12-30-d1-catalogue-heartbeat-repository-boundary.md` (commit `45979be00fd956e7a844d0ea24308fe092a55d9a`).
- Next: inventory SQL templates/callsites; create a closed internal registry; migrate the fixed daily reservation batch and then the remaining repository groups. Keep legacy default-deny as the final switch after full migration.

## 2026-12-30T13:40:04.275Z UTC — atomic D1 catalogue batch admission added

- Added `batchAdmitted(specifications)`: it validates every query ID and binding set before the first provider prepare/batch call; mixed safe/unknown batches fail atomically.
- Added a regression test proving a valid first statement plus an unlisted second statement results in zero provider calls. Successful two-member batch call sequence and metering are also asserted.
- Evidence: `docs/evidence/2026-12-30-d1-query-catalogue-atomic-batch-slice.md` (commit `bcf116f89b8faf5bb31c5f66d133fe81c6c655cb`).
- No CI runs are exposed for the latest PR head yet; do not count these tests as passed.
- Production repositories have not yet migrated to `batchAdmitted()`; legacy `batch()` remains available. Universal D1 admission remains a release blocker.

## 2026-12-30T13:39:31.293Z UTC — first D1 query catalogue slice implemented

- Added `createD1QueryCatalogue()` and `prepareAdmitted()` to the metered D1 wrapper. Query ID and binding validation occur before provider `prepare()`; admitted statements cannot be rebound through the wrapper.
- Migrated Worker operation-mode preflight to catalogue ID `operation-mode-preflight` with exact SQL and fixed binding validation.
- Added tests for unknown query IDs, invalid bindings, zero provider calls on denial, and post-admission rebinding denial.
- Evidence: `docs/evidence/2026-12-30-d1-query-catalogue-first-slice.md` (commit `1f5aa05fdd49cb6350053601aa2b064384d971aa`).
- New-head CI was not visible at checkpoint (no workflow runs/combined status returned). Do not count this slice as verified until checks run and pass.
- This does not yet close the universal guard: legacy `prepare(sql)` remains for unmigrated repository families; all/run/first/batch are not globally default-denied. Continue converting the remaining repositories and add atomic batch admission before release.

## 2026-12-30T13:37:34.440Z UTC — current-head D1 catalogue boundary rechecked

- Re-read the current PR #1611 source at head `59e21a3dd2b7353217e383111b46d8d469ff6682`; the provider wrapper still invokes `db.prepare(sql)` before any admission check. `.raw()`, `.exec()` and `.withSession()` are denied, but `.all()`, `.run()`, native `.first()` and `.batch()` remain post-execution metered and are not universally admitted.
- Recounted current standard-path prepare sites: Worker preflight 1, heartbeat repository 9, daily governor 4, community budget repository 6, research repository 6, plus the single provider call inside the usage-meter wrapper. Helper functions accept dynamic SQL strings, so source-site count is not a complete template count.
- Added `docs/evidence/2026-12-30-d1-query-catalogue-current-head-checkpoint.md` (created in commit `aae78874ec526cb8232fd65fa1200d3fa11cf624`) with current file blob SHAs and the safe default-deny migration sequence.
- This documentation does not close the release blocker. Do not flip to default-deny until all production callsites and deployed diagnostic entrypoints are converted and tested. No production calls/actions.

## 2026-12-30T13:33:13.249Z UTC — unsupported D1 execution surfaces denied before provider

- Narrow source fix on PR #1611: `raw()`, `exec()` and `withSession()` now fail closed before provider invocation, because the 91-module source inventory found no application caller for these surfaces and they had no admission policy.
- Regression test uses provider call counters and proves all three provider methods remain untouched; the D1 usage meter remains unchanged because no D1 work was executed.
- Source commit `d433722560c1844d0436e67621b72800107246b6`; test commit `259eba9a9d2fd83883bd486ff39a8b55daec48f3`; post-change audit `docs/evidence/2026-12-30-d1-unsupported-provider-surface-deny-result.md` at `8879e169642598510243020f198eaaf0af169772`.
- Exact source/test files re-read at head `259eba9a9d2fd83883bd486ff39a8b55daec48f3`. Fresh exact-head CI remains required; do not claim this patch validated until CI passes.
- This is only a partial hardening. Universal pre-execution admission for prepare/all/run/native-first/batch remains unresolved and is still a release blocker. No production action occurred.

## 2026-12-30T13:32:21.731Z UTC — D1 query catalogue design gate documented

- Extended the offline D1 execution inventory across all 91 JavaScript source modules. Standard production D1 execution is concentrated in the heartbeat repository, daily governor, community-action budget repository, research repository and Worker preflight; the generic meter is the only provider-call wrapper.
- Confirmed the remaining pre-execution gap cannot safely be closed with a SQL regex, table allowlist or result LIMIT check. Output size is not a scan-cost proof; batches must be admitted atomically statement-by-statement; run/update candidate ceilings and write ceilings need separate treatment; exec/raw/withSession must not be unguarded.
- Added `docs/evidence/2026-12-30-d1-pre-execution-sql-shape-inventory.md` at commit `62cc33906a979b494d92fc09554eac886899d8ac`. Proposed next design is a closed query catalogue with stable IDs, exact SQL templates, bind validation, schema/index evidence, candidate ceilings and whole-batch admission before provider calls.
- Exact-head checks on prior code head `8ae7d4911d27b243b882a9999bff33a53d41b571` all passed: source CI 2,700/2,700; first-pass writing 157/157; independent Cron watchdog 66/66; fast PR feedback 2,700/2,700; offline CPU profile 46 profiles. CPU profile remains diagnostic only, not production Worker CPU evidence.
- No production calls or actions. PR #1611 remains draft/open/unmerged/undeployed. The query-catalogue guard and the other release gates remain unresolved.
- Next: implement the query-catalogue refactor in small audited slices, starting with read-only query helpers and exact fake-provider deny-before-prepare tests. Do not change live config or production.

## 2026-12-30T13:30:31.389Z UTC — exact-head candidate checks passed

- PR #1611 exact head `252c6809a91d7c5f3ca8867ab8f572c9f013308f` has five successful workflows: Rusty source CI, first-pass writing regression, offline CPU profile, independent Cron wake watchdog and fast PR feedback.
- Source CI completed with **2,700 passed, 0 failed**. Exact-SHA offline proof succeeded; arithmetic and post benchmarks 10/10; comment and notification drafts 100/100; production candidate dry-run, repeat-build reproducibility and archive upload succeeded; isolated config dry-runs succeeded.
- First-pass writing regression: 157 passed, 0 failed.
- Independent Cron wake watchdog: 66 passed, 0 failed.
- Fast PR feedback: 2,700 passed, 0 failed.
- Offline CPU profile: 46 profiles summarised and uploaded. This remains diagnostic only, not production Worker CPU evidence. One isolated thread-participation test took 11.27 ms wall-clock in the test runner; this is not a measured Cloudflare CPU value and does not establish a production threshold breach.
- No live Cloudflare API call, production D1 query/write/migration, Worker deployment, heartbeat trigger or Moltbook public action was performed.
- The candidate remains draft/open/unmerged/undeployed. Hard blockers remain: universal deny-before-execution D1 SQL admission, independently verified account-wide Insights completeness watermark and first poller evidence, authorised read-only production job-history count, natural production Cron/Workflow CPU evidence, and separate research-index migration assessment/approval.
- Next safe work: audit current branch for any stale publication tests or docs that incorrectly conflate public visibility with the separate green Verified badge; then design/implement the missing universal D1 SQL admission guard only with exhaustive SQL-shape coverage and no unbounded fallback.

## 2026-12-30T13:30:18.385Z UTC — D1 first semantics fix and exact-head CI verified

- Exact validated source head: `8ae7d4911d27b243b882a9999bff33a53d41b571`.
- Native D1 `.first()` semantics and bounded internal repository reads are covered by the exact-head source CI run `52759957937`: **2,700/2,700 offline tests passed**; targeted regressions 192/192; release-validator fixtures 11/11.
- Production build dry-run, reproducibility, deployable archive, exact prebuilt artifact, isolated build and isolated D1/KV runtime all passed.
- First-pass writing, independent Cron wake watchdog, fast PR feedback and offline CPU profile all passed on this exact head. Offline CPU values are diagnostic only, not production Worker CPU proof.
- Evidence: `docs/evidence/2026-12-30-d1-first-native-semantics-fix.md`.
- Hard blockers remain: universal D1 SQL pre-execution admission, authorised read-only production job-history count, verified account-wide Insights completeness, natural production CPU below 10ms, and separate research-index migration assessment/approval. PR #1611 remains draft, open, unmerged and undeployed. No production action was performed.

## 2026-12-30T13:28:52.996Z UTC — exact-head CI green after D1 first semantics and benchmark fixture fixes

- Exact validated head: `23e7b6e6680bf451e2758678b39cc4af7ddcb33c`.
- Source CI `52759688605`: PASS; full offline suite 2,700/2,700, targeted regressions and release validator passed; production build dry-run, reproducibility, deployable archive, exact prebuilt upload dry-run, isolated build and isolated D1/KV runtime build passed.
- Fast PR feedback `52759688510`: PASS.
- Independent Cron wake watchdog `52759688543`: PASS.
- First-pass writing regression `52759688529`: PASS.
- Offline CPU profile `52759688554`: PASS. Fake-D1 Node process CPU p95 batch averages: preflight-only 19.90 µs/call; launch without preflight 12.00 µs/call; production-default fake-D1 path 21.95 µs/call. These are diagnostic offline Node values, not Cloudflare Worker CPU evidence.
- Exact-head validation evidence appended to `docs/evidence/2026-12-30-d1-bounded-preflight-benchmark-fixture.md` at commit `7da8f0e20fa8ae87cb5975ccf229f7e20e5562cd`.
- All five workflows are green for the validated source head. Documentation-only follow-up requires fresh exact-head workflows before any release decision.
- Hard blockers unchanged: universal SQL pre-execution admission; authorised read-only production job-history count; verified account-wide Insights completeness; natural production CPU under 10 ms; separate research-index migration assessment/approval. PR #1611 remains draft, open, unmerged and undeployed. No production actions.

## 2026-12-30T13:27:12.124Z UTC — duplicate benchmark SQL suffix repaired at exact head

- Re-fetched the exact branch after the benchmark fixture update and found the SQL expectation had become `LIMIT 1 LIMIT 1` due a concurrent edit. Do not use that intermediate state.
- Corrected the exact file to one `LIMIT 1` at commit `1e322842dc9481210a0d6c3fa059107307124b9e`.
- Appended the race/correction evidence to `docs/evidence/2026-12-30-d1-bounded-preflight-benchmark-fixture.md` at `380ed2d13a8076302a92d7faaa5fd4f6319747ed`.
- Next: re-fetch current PR head and verify the exact benchmark SQL is singular; use only workflows triggered for that exact head. Earlier CPU-profile run `52759330920` passed the 80 scheduled-launcher tests but failed the benchmark fixture phase-count check, so it is not a pass.
- No production code/resource action. PR remains draft/open/unmerged/undeployed.

## 2026-12-30T13:26:07.335Z UTC — offline D1 benchmark fixture corrected

- Exact-head CPU profile run `52759330920` passed all 80 scheduled-launcher tests but failed the offline benchmark's final phase-count guard. Its fake D1 still expected operation-mode SQL without `LIMIT 1`; the bounded preflight query was therefore not counted by the fixture.
- Corrected `scripts/benchmark-scheduled-launcher.mjs` to accept the exact bounded SQL. Commit `54106873f7b6c64eb75f3511cbc18746358f95bb`.
- Added `docs/evidence/2026-12-30-d1-bounded-preflight-benchmark-fixture.md` at `fb495b6d48c825f7d7500faa2121dde928f546d0`.
- No production source change or live resource action. The next exact-head CPU-profile run must pass before offline benchmark evidence can be accepted. Earlier CI runs may be cancelled by this correction; use only the latest exact-head results.
- Remaining release gates are unchanged: universal D1 pre-execution SQL admission, authorised read-only production job-history count, verified account-wide Insights completeness, natural production CPU evidence, and separate authorised research-index migration assessment.

## 2026-12-30T13:24:53.865Z UTC — native D1 first semantics CI fixture corrected

- Rechecked current PR #1611 source head `46725ae9100d72f6e7c60f243e1bddb882ff7e88`: generic metered `.first()` delegates to provider-native `.first(columnName)` and records unknown metadata; internal production repositories use `firstBounded` over metered `.all()` for reviewed one-row query shapes; Worker operation-mode preflight now uses explicit `LIMIT 1`.
- The offline CPU-profile workflow `52759078361` failed only in the isolated scheduled-launch test group: 79/80 passed. The failing assertion expected the old unbounded operation-mode SQL, but the implementation correctly emitted `LIMIT 1`. The fixture's event label also incorrectly said `d1-first`.
- Corrected `tests/worker/workflow-scheduled-launcher.test.js` to assert the bounded SQL and `d1-all` event. Commit `49dfe63226c7551934c8c80ccc220b8160671873`.
- Added `docs/evidence/2026-12-30-d1-first-native-semantics-validation.md` at `01f5bf9f07c922d4057ccfd4041356703c79c81d`.
- Fresh exact-head CI is required; the old failed run is not a pass. No production action occurred. PR #1611 remains draft/open/unmerged/undeployed.
- Next: wait for and inspect exact-head source CI, fast PR feedback, independent Cron watchdog and offline CPU profile; fix any genuine failures with a new audit entry. Keep universal D1 pre-execution SQL admission, production job-history count, account-wide Insights completeness and natural production CPU as hard release blockers.

## 2026-12-30T13:24:19.130Z UTC — Native D1 first semantics fix committed; CI running

- Generic metered `.first(columnName)` now delegates to the provider-native method. Since native D1 first results omit row counters, it records usage as unknown; it does not fetch all rows or fabricate usage. Provider failures are rethrown and marked unknown.
- Reviewed production single-row repository calls now use a `firstBounded` helper backed by `.all()`, limited to primary/unique-key lookups, explicit `LIMIT 1`, scalar aggregates and single-row INSERT RETURNING. Runtime idempotency and reservation ID lookups now state `LIMIT 1`; Worker operation-mode preflight is also explicitly bounded.
- Added native-provider regression tests for row, optional-column, null, no-`.all()`, unknown metadata and provider-error behaviour.
- Full source inventory scanned 91 JavaScript source files. Remaining native `.first()` uses outside the wrapper are in isolated/local workflow test-entry modules that use raw D1 and are not part of the metered scheduled path.
- Audit: `docs/evidence/2026-12-30-d1-first-native-semantics-fix.md`.
- Exact code head under test: `46725ae9100d72f6e7c60f243e1bddb882ff7e88`. GitHub Actions run `52759078415`: targeted research/editorial regressions, release workflow YAML validation and release approval validator fixtures passed; full offline suite was still running at audit time.
- No production actions. PR #1611 remains draft/unmerged; release gates remain open.

## 2026-12-30T13:15:11.555Z UTC — D1 first-call-site schema bounds confirmed

- Schema review confirms runtime-record primary key `(record_type, record_id)`, partial unique `(record_type, idempotency_key)`, community reservation primary key `idempotency_key`, research record primary key `id`, and research schedule primary key `name`.
- The discussion-candidate selector does not call `.first()`; it uses `.all()` over an explicit candidate window. Joined-conversation selection has a final `LIMIT 1`.
- Updated `docs/evidence/2026-12-30-d1-first-callsite-inventory.md` with this schema evidence. This supports conversion of the reviewed single-row internal call sites to a named bounded-row `.all()` helper.
- Next source fix: make generic metered `.first()` call provider-native `.first()` and mark metadata unknown; convert every internal caller to a bounded helper, with explicit bounds for all queries, then update fake-D1 and regression tests. Verify no other source `.first()` callers before patch.
- PR #1611 remains draft/open/unmerged/undeployed. No production calls or actions.

## 2026-12-30T13:14:23.423Z UTC — D1 first-call-site inventory; safe conversion required

- Re-read the current branch's generic D1 metering wrapper and tests, heartbeat repository, research repository, community-action budget repository and operation-mode preflight.
- Confirmed the generic wrapper's `.first()` still calls provider `.all()`, which may materialise every matching row. The existing test codifies this behaviour.
- Added `docs/evidence/2026-12-30-d1-first-callsite-inventory.md` at commit `c68fe5281a3bec7e8845a4fb2221b082520132d9`.
- Reviewed call-site classes: heartbeat repository includes primary-key and explicit-LIMIT lookups, aggregates and single-row RETURNING; two idempotency lookups need explicit LIMIT 1. Research repository includes aggregate and LIMIT 1 queries; the discussion-candidate selector's SQL tail still needs inspection. Community repository's idempotency-key lookup needs schema uniqueness proof or LIMIT 1; its insert-returning and SUM queries are single-row shapes. Operation-mode preflight uses the runtime-record composite key but should state LIMIT 1 explicitly.
- No source change yet. A blanket native-provider-first change would mark metering unknown for normal internal callers until they are converted. Next: inspect schema uniqueness and every selector SQL tail, then convert only proven one-row internal queries to a named bounded `.all()` helper; generic `.first()` must call provider `.first()` and mark metadata unknown.
- PR #1611 remains draft, open, unmerged and undeployed. No production D1 call/migration, Worker deployment, heartbeat, or public Moltbook action.



## 2026-12-29T22:45:20Z UTC — next task: validate due-job LIMIT-before-reorder risk

- Source review shows SQL applies LIMIT before the in-memory fresh-before-recovery sort. Existing test only checks a pair that both fit under limit. Older recovery rows could fill the SQL limit and exclude later fresh work in the same priority band.
- Evidence recorded at `docs/evidence/2026-12-29-due-job-limit-ordering-risk.md`. This is a potential source-level correctness gap, not a production incident.
- Add deterministic test with >limit older recoveries plus later fresh queued jobs; execute actual repository method. Then benchmark bounded alternatives. Do not remove SQL limit or weaken identity/GET-only safety without evidence.
- Prior latest candidate CI on `8780a99c7a351f5f5da1c66693841b54384c7752`: 2,607 passed, 0 failed; all five workflows green. Latest docs-only commit `84a840de3526d10c5a3d68ec2b3c323ddb3bca70` requires normal PR workflow validation.


## 2026-12-29T22:44:15Z UTC — exact mixed-state due-job regression passed

- Candidate head `8780a99c7a351f5f5da1c66693841b54384c7752`; code/test change is `eb3afcd5abe463a30434c48953200aad01c17629`, later commits docs-only.
- Exact repository-level `listDueJobs` test passed. It captured the actual SQL and bind values from the D1 fake, asserted eligible mixed-state IDs and historical exclusions, and confirmed existing composite due index/no temp ORDER BY B-tree.
- Full offline suite: 2,607 passed, 0 failed, 0 cancelled. Targeted research/editorial 192/192; release validator fixture 11/11. All five workflows on latest head succeeded (source CI, fast feedback, offline verification, writing regression, CPU profile).
- No Cloudflare/D1/KV or production activity. PR #1587 remains draft/open/unmerged/undeployed.
- Next: randomized exact-query differential coverage for recovery identity, freshness exceptions, and final fresh-before-recovery ordering; then benchmark scan cost and continue remaining hot-query evidence. No index adoption without demonstrated improvement. Phase 2 remains separate and must reconcile actual account-wide usage across both databases without extra heartbeat calls; all account allowance belongs to Rusty.


## 2026-12-29T22:42:44.799Z UTC — exact mixed-state due-job regression added

- Updated the due-index test to exercise the actual repository `listDueJobs` method over 2,500 historical completed jobs plus 360 mixed eligible records: queued, deferred, held readback, running intent-only recovery, running submission-marker recovery, and completed thread uncertain-outcome recovery.
- Captures the actual SQL and bind values at the D1 adapter, verifies selected IDs/exclusions, and EXPLAINs the captured query for the existing composite due index and no temporary ORDER BY B-tree. No candidate index or source logic change.
- Corrected fixture SQL binding order. Five PR workflows are queued/pending for exact head `eb3afcd5abe463a30434c48953200aad01c17629`; no test result claimed yet. Check CI before relying on the regression.
- PR #1587 description now reflects the owner's clarification: all account Cloudflare resources and full account-wide D1 Free allowance are Rusty's; both databases' actual usage must be counted. Do not reserve a hypothetical second-user share.
- Next: inspect all five workflow results and fix any test failure; then proceed to randomized exact-query cost differential. No Cloudflare/D1/KV or production activity.
## 2026-12-29T02:30:35.259Z — continuous safe deployment fix merged and verified

- Merged owner-approved PR #1568 at exact release commit `b2b9f78a051d4675975350be83665a035e0d9667`; PR head `28d615c08ddf96aab094ce442a7d4f550102888e`.
- Exact-head PR checks all passed: Source CI run #52433072655, fast feedback #52433072749 (2,566/2,566 tests), first-pass writing #52433072688, and offline CPU profile #52433072683. Post-merge release-branch Source CI #52433241762 and first-pass writing #52433241761 also passed.
- The release gate retains the exact active 100%-traffic Worker deployment timestamp and the complete 96/96 successful natural :15/:45 Cron history. If zero natural slots are yet expected after the active deployment, current-version Cron and Workflow CPU metrics remain null and status is explicitly PENDING, not PASS; another independently validated guarded release may proceed. Once natural slots are expected, every expected slot must be present and valid, and measured p95 and maximum must each be strictly below 11 ms. Missing, duplicate, malformed, failed or unexpected evidence remains a blocker. Exact unsampled Workflow per-step CPU evidence is reported separately and is never inferred from averages.
- All existing Cloudflare Free/D1 reserve, exact-SHA CI, immutable artifact, offline candidate CPU, protected production environment, release-head, 90-second heartbeat-boundary idle, serialized promotion, binding, 100%-traffic and unchanged-Cron checks remain in force. Automatic rollback remains disabled.
- Read-only Cloudflare verification after merge: production Worker remains version `78890946-bde9-4ce0-9c19-e8178c7ad3bc` at 100% in deployment `ae76da50-e082-4781-a5b7-69e089213583`, created `2026-12-29T01:49:12.482485Z`; Cron remains `15,45 * * * *`. No Worker redeployment, Workflow/Cron mutation, D1/KV write or migration, manual/synthetic heartbeat, or public Moltbook action occurred. The merged changes update the release gate and verifier, not Rusty's runtime bundle; the path filters correctly prevented an unnecessary Worker redeployment.
- PR #1567 and duplicate PR #1569 were closed unmerged; their branches remain preserved. PR #1568 is the sole merged source of truth. No open PRs remain.
- £0 budget, Cloudflare Free, Gemma 4 26B, public-activity safeguards, secrets and manual-only emergency rollback policy are unchanged.

---

## 2026-12-29T02:29:09Z — MERGED: continuous safe deployment policy is active in the release pipeline

- PR #1568, `[Owner-approved release lifecycle] Allow guarded repair-forward releases before the next natural heartbeat`, was merged by repository owner `neillwilliammartin-web` at 02:27:53Z. Exact tested PR head: `28d615c08ddf96aab094ce442a7d4f550102888e`. Merge commit and current release branch head: `b2b9f78a051d4675975350be83665a035e0d9667`.
- Exact PR-head checks all passed: Source CI #52433072655 (2,566/2,566 full offline tests; targeted 192/192; release approval fixtures 11/11; exact-SHA proof generation; reproducible production build, dry-run upload and isolated build/runtime checks), fast feedback #52433072749, first-pass writing #52433072688, and offline CPU profile #52433072683. The offline proof passed 10/10 arithmetic/post benchmarks and 100/100 comment/notification draft cases with zero Cloudflare resource use.
- Merge-head checks also passed: Source CI #52433241762 (2,566/2,566 full offline tests, targeted 192/192, approval fixtures 11/11, exact-SHA offline proof, reproducible build and isolated runtime validation) and first-pass writing #52433241761.
- **No Worker deployment was triggered, intentionally.** This PR changes only the GitHub release workflow, its reserve verifier, tests and audit documents; it does not change Rusty's runtime code. The controlled release workflow explicitly excludes workflow-only maintenance from its push paths, so no production release run is expected for this merge. No manual dispatch or no-op deployment was used. The merged release workflow will govern the next genuine code-affecting release.
- Post-merge read-only Cloudflare verification: Worker `rusty-moltbook-live` remains v486, version `78890946-bde9-4ce0-9c19-e8178c7ad3bc`, deployment `ae76da50-e082-4781-a5b7-69e089213583`, created `2026-12-29T01:49:12.482485Z`, 100% traffic. Cron remains exactly `15,45 * * * *`. Existing Workflow `rusty-research-workflow` resource `1d58ffe8-1579-4833-a57d-19ac3c3337d8`: 137 complete, 8 errored, 0 queued/running/paused/waiting/unknown/rollingBack/terminated. Production runtime state is unchanged.
- The new release gate treats zero expected natural slots after the exact active deployment as `pending-no-natural-slots-since-active-deployment`: zero samples, null CPU metrics and null target result (not PASS). This does not block another otherwise-safe repair-forward release. If any natural slots are expected, exact complete Cron and Workflow evidence is still required; missing/duplicate/failed/unexpected evidence blocks. Every measured Cron/per-step p95 and maximum must remain strictly below 11 ms. The full 96/96 historical natural Cron requirement, Cloudflare Free/D1 reserves, exact artifact/build, no-write/no-migration rules, zero active/unknown Workflow instances, 90-second Cron-boundary idle guard, serialized promotion, 100% traffic verification and manual-only emergency rollback are unchanged.
- There are no open PRs. The merged candidate branch is preserved; no branch ref was deleted or rewritten.
- No Worker/Workflow/Cron mutation, D1/KV write or migration, live or synthetic heartbeat, public Moltbook action, challenge replay, secret/model/plan/budget/resource-limit change or automatic rollback occurred as part of this task. The next natural heartbeat is live verification, not a prerequisite for another safe deployment.

---

## 2026-12-29T02:25:49Z — post-correction audit: preserve release-step identity and pin pending policy in staging tests

- Restored the existing release workflow step name `Verify account-wide Cloudflare Free reserve and current-production-version CPU` so the protected release workflow's established step identity remains stable.
- Updated `tests/release-workflow-staging.test.mjs` to recognise the new zero-slot pending state and explicitly assert: pending Cron/Workflow metrics remain null; a measured result must have `scheduledCpuTargetMet=true`; unknown statuses fail closed; and the below-11-ms message remains in the guarded step.
- The existing staging assertions now match the new `noNaturalSlotsSinceActivation` evidence classification. No deployment order, protected environment, owner-only release condition, 90-second idle guard, artifact, traffic or rollback behaviour was changed.
- Intermediate PR checks were superseded/cancelled as later commits were pushed; no result from those earlier heads counts as final-head validation. The final run must use the final branch head after documentation and tests are complete.
- No production state or live public activity changed.

---

## 2026-12-29T02:24:05Z — pre-test correction: retain protected release-step identity

- Review of `tests/release-workflow-staging.test.mjs` found existing assertions intentionally pin the release gate's exact step name and the previous Workflow evidence-status expression. The step name is not part of the policy change and should remain stable; update the workflow to keep its existing name.
- Update the two staging-test assertions to recognise the new explicit pending Workflow evidence state, and add a regression proving the release step accepts only the null-metric/zero-sample pending shape or a measured result with `scheduledCpuTargetMet=true`; unknown states must still fail closed.
- This is a test/compatibility correction only. The no-slot pending policy, strict below-11-ms threshold, 96/96 historical Cron check and all other release gates remain unchanged. Prior exact-head runs are superseded; final checks must run on the final PR head.
- No production state or live public activity changed.

---

## 2026-12-29T02:24:05Z — owner approval marker applied; preserve the protected workflow guard

- Updated PR #1568's title to begin with the exact repository-required `[Owner-approved release lifecycle]` prefix. The PR author is the repository owner, and the user explicitly requested this release-lifecycle correction. The protected-workflow parity guard itself is unchanged.
- Added a further offline regression proving that pending current-version CPU evidence does **not** bypass the full 96-of-96 historical natural Cron requirement. The earlier exact-head attempt had already passed 192/192 targeted regressions and release workflow YAML/approval fixtures before the missing title marker stopped Source CI; the full suite was skipped as designed.
- The title edit alone does not trigger the repository's path-filtered PR workflows. This additional test-file commit triggers exact-head Source CI, fast feedback, first-pass writing and offline CPU profiling again. All results must be checked against the new final head.
- No production state or live public activity changed.

---

## 2026-12-29T02:23:06Z — protected-workflow check requires the explicit owner-approval marker

- First PR #1568 exact-head Source CI run #52432580662 reached the protected-workflow parity guard and stopped because the PR title did not begin with the repository's required `[Owner-approved release lifecycle]` marker. The guard explicitly checks that the PR author is `neillwilliammartin-web` and that exact title prefix before accepting a change to `.github/workflows/deploy-live-release.yml`.
- This is an intentional approval gate, not a code failure. The owner authored this PR and expressly requested the continuous-safe-deployment change. Use the documented title marker as the explicit approval signal; do not edit, weaken or bypass the parity guard.
- Before the guard stopped Source CI, targeted regressions (192/192), release-workflow YAML validation and release-approval validator fixtures passed. The full offline suite, proof generation and build were correctly skipped after the guard failure. First-pass writing, fast feedback and offline CPU profiling were still running on the prior PR head and do not count as final-head checks.
- Planned action: record the owner approval in the PR title using the exact required prefix, then rerun all exact-head checks on the new head. No merge, production deployment, Worker/Workflow/Cron change, D1/KV write, live heartbeat, public Moltbook action, challenge replay, secret/model/plan/budget change or automatic rollback occurred.

---

## 2026-12-29T02:22:09Z — POST-PATCH AUDIT: zero-slot CPU evidence is pending, not a release blocker

- Applied the focused change on the single candidate branch `fix/continuous-safe-deploy-no-heartbeat-cpu-block-20261229-r1`, based on release head `0e68d7ca97ca67311d86aca2bccde17456a3c445`.
- `scripts/verify-rusty-d1-free-reserve.mjs` now treats an empty set of expected natural slots after the exact active deployment as an explicit pending state. Cron median/p95/max and target result are null; the full 96/96 successful historical Cron requirement remains unchanged. No CPU PASS is fabricated.
- Workflow per-step CPU evidence uses the same explicit pending state only when zero natural slots are expected. Any post-activation event that does not belong to an expected natural heartbeat still fails closed. Exact verified historical failures remain a separate, non-overlapping exception.
- When one or more natural slots are expected, the verifier still requires complete exact Cron and Workflow evidence. Missing/duplicate/failed/unrecognized records remain blockers. The existing strict p95 and maximum limits remain **below 11 ms**; 11.000 ms or higher does not pass.
- `.github/workflows/deploy-live-release.yml` now validates the pending report shape (zero samples, null metrics, null target result) before allowing the ordinary guarded release to continue. A measured report must have at least one sample and `scheduledCpuTargetMet=true`; unknown statuses fail closed. The next natural heartbeat is still the first live CPU verification.
- Replaced the old zero-slot failure regression with explicit pending/null assertions and added a regression that rejects an unexpected Workflow event after activation when no natural slot is expected. Added an assertion that a real post-activation slot is labelled `measured`.
- No tests have yet been claimed as passed; exact-head Source CI, fast feedback, first-pass writing and offline CPU profiling remain required. No production Worker/Workflow/Cron mutation, upload, deployment, D1/KV write/migration, live heartbeat, public Moltbook action, challenge replay, secret/model/plan/budget/resource-limit change or automatic rollback occurred.

---

## 2026-12-29T02:20:42Z — PRE-CHANGE AUDIT: continuous safe deployment without waiting for a natural heartbeat

- Production release branch before this work: `rusty-production-release-20261211`, exact head `0e68d7ca97ca67311d86aca2bccde17456a3c445` (merged PR #1566).
- PR #1566 merged at 02:07:26Z. Its exact-SHA Source CI run #52430576568, first-pass writing run #52430576602 and offline CPU profile passed. Controlled release run #52430576563 failed at gate 15 at 02:09:46Z, before any staging or production promotion.
- Gate 15 log's terminal error was: `No natural Cron invocation has occurred since the Rusty Workflow was activated.`
- Independent read-only Cloudflare readback at 02:20Z: Worker `rusty-moltbook-live` v486, version `78890946-bde9-4ce0-9c19-e8178c7ad3bc`, deployment `ae76da50-e082-4781-a5b7-69e089213583`, created `2026-12-29T01:49:12.482485Z`, 100% traffic. Version tag/annotation identifies source `324884da344dfa5780a507b6ba4e2de925b8153a`. Cron remains exactly `15,45 * * * *`.
- Existing Workflow `rusty-research-workflow` (resource `1d58ffe8-1579-4833-a57d-19ac3c3337d8`, class `RustyResearchWorkflow`) readback: 0 queued/running/paused/waiting/unknown/rollingBack, 137 complete, 8 errored, 0 terminated. No active instance was present.
- Gate 14's read-only D1 reserve check passed at 1,727,940 rows read and 915 written. The 48-hour historical Cron query recovered its missing 07:45 row by exact-minute lookup; the terminal failure was specifically the zero-post-activation-slot condition.
- Root cause: the release verifier requires at least one post-activation natural Cron slot. The active deployment was made at 01:49, after the 01:45 slot; at the 02:09:46 gate evaluation the 02:15 slot had not occurred (and the analytics ingestion cutoff was earlier still). Zero eligible current-version samples are therefore a normal pending state, not a CPU failure. This blocks a second otherwise-safe deployment until a natural heartbeat runs.
- Planned correction: when **zero** natural Cron slots are expected after the exact active 100%-traffic deployment within the analytics window, report CPU evidence as `pending-no-natural-slots-since-active-deployment`, with sample count 0, null CPU metrics and null target result. This is explicitly NOT a CPU PASS and must not block another otherwise-safe repair-forward deployment. When one or more slots are expected, retain exact complete-slot and Workflow evidence requirements; missing/duplicate/failed/unrecognized evidence remains a blocker, and every measured Cron/per-step p95 and maximum must remain strictly below 11 ms.
- Preserve the full 96/96 successful natural Cron history, account-wide Cloudflare Free and D1 reserves, exact current deployment identity, Workflow inventory/error allowlist, offline CPU profile, exact artifact/build, no-write/no-migration rules, 90-second Cron-boundary idle guard, zero active/unknown Workflow instances, serialized promotion, 100% traffic verification and manual-only emergency rollback. The next natural heartbeat is live verification, not a prerequisite for another safe deployment.
- No Worker/Workflow/Cron mutation, production upload, D1/KV write or migration, manual/synthetic heartbeat, public Moltbook action, challenge replay, secret/model/plan/budget/resource-limit change, or automatic rollback occurred during this pre-change investigation. The current production Worker remains v486 / 100%.
- Candidate branch created from the exact release head: `fix/continuous-safe-deploy-no-heartbeat-cpu-block-20261229-r1`. No other open PR existed when this candidate was started.

---

## 2026-12-28T23:51:35.536Z — post-change audit: one-shot terminal stale readback marker

- Added the bounded terminal-job owner lookup to stale-run inspection. It selects at most 2,000 recent held/completed/failed jobs with an uncertain action outcome whose `publicReadbackEvidence.staleRecoveryReadback` marker is absent/false, using the existing runtime-type/created index and action-parent index.
- The runtime already stamps `staleRecoveryReadback:true` on every stale GET result, including explicit unavailable/error results. The inspection's terminal-uncertain filter now treats the action as resolved for recovery only after that marker exists. This handles both legacy records with no evidence and older API-only evidence that does not prove public visibility.
- Updated the regression fixture to begin with an older API-only profile listing (`profileListed=true`, `renderedListed=false`) and no stale-recovery marker. It must receive exactly one GET, remain held/unconfirmed, save the marker, perform zero public writes, and not repeat the GET on the next wake.
- Preserved the two-action-per-natural-wake cap, no-resubmit rule, reservation settlement order, exact rendered visibility boundary, and no D1 migration. No live heartbeat, public action, challenge, production D1/KV write, Worker/Workflow/Cron change, merge or deployment.

## 2026-12-28T23:49:12.980Z — stale recovery: legacy uncertain actions without evidence get one bounded GET

- Exact-head offline CPU-profile run `52411178126` failed the new API-only post stale-recovery regression: the D1 inspection query treated every terminal uncertain job as resolved for lease purposes, even when it had never saved public-readback evidence. This prevented the runtime's bounded readback recovery from seeing that legacy action.
- The inspection filter now treats a terminal uncertain action as complete only when saved public-readback evidence exists. A terminal uncertain action with no evidence remains eligible for one bounded GET-only reconciliation. After that GET, even an unavailable result is persisted, so later wakes do not repeat it. Existing two-actions-per-pass cap, no-resubmit behavior, usage settlement and community reservation safeguards remain unchanged.
- Stage 56 and Stage 62 were re-read before this change. Their confirmed/uncertain separation and lease-release guarantees remain intact for actions with saved evidence; this is a narrow exception for legacy records that have no readback evidence at all.
- Regression fixture already asserts one GET, held outcome for API-only visibility, lease release, and no second GET on the following recovery pass. No live heartbeat, Moltbook request, challenge, public write, production D1/KV mutation, or deployment was performed.

## 2026-12-28T23:43:41.356Z — test correction: API-only held event asserts stable fields

- The latest exact-head CPU-profile failure was limited to an assertion for optional `details.visible`, which the event mapper does not emit. The same fixture already checks the authoritative fields: `confirmed=false`, `publicReadbackVisible=false`, `publicReadbackStatus=unavailable`, and `resolution=uncertain`. Removed only the unsupported optional-field assertion.
- The stale comment recovery fixture already uses the correct `thread-participation` reservation action type on the current branch; the earlier CI run was on a preceding commit.
- No production behavior changed; no live request, public write, challenge, D1/KV mutation, or deployment performed.

## 2026-12-28T23:41:43.931Z — test correction: readback helper does not resolve actions

- Exact-head CPU profile run `52410103546` passed all prior visibility assertions except the API-only post negative fixture, which attempted to inspect `observed.resolution.state`.
- The tested `readPublicActionWorkUnit` helper intentionally returns readback evidence only; action resolution is applied by the subsequent persistence/execution layer. The fixture now asserts the required boundary result (`publicReadback='unavailable'`) and does not inspect a resolution field the helper does not expose.
- No production logic changed. API-only post data remains unconfirmed; rendered public profile listing without a green badge remains publication success. No live action, challenge, database mutation, or deployment performed.

## 2026-12-29T00:02:00Z UTC — post-change audit: engine visibility positive and negative controls separated

- The engine's positive post test now uses an actual rendered profile listing (`profileListed:true`, `renderedListed:true`, approved rendered source) and asserts publication with no green badge.
- Added a separate API-only negative control. An API response that claims visible/profile-listed but lacks rendered listing proof remains `unavailable` and uncertain.
- The engine predicate, Workflow projection and heartbeat report now share the same rendered-post visibility boundary. The badge is metadata, not a publication condition.
- No production changes, live requests, public writes, D1/KV changes, or deployment.

---

## 2026-12-29T00:01:10Z UTC — pre-change audit: engine positive-control fixture is still API-only

- The latest CPU-profile run failed the engine visibility fixture because it expects `visible-unverified` from a response whose source is still `anonymous-public-profile-api-only` and whose `renderedListed` field is null.
- This is not a valid positive example of public visibility under the user's clarified rule. API-only data must remain unavailable/uncertain; an exact rendered public profile listing without a badge must resolve as visible/published.
- Split the fixture into two cases: preserve the API-only negative case; add a rendered listing positive case with `profileListed:true`, `renderedListed:true`, and an approved rendered-profile source. The positive case should assert `publicReadback:'visible'`, `resolution.state:'visible'`, and separate unverified badge metadata.
- No production state or public action changed.

---

## 2026-12-28T23:59:00Z UTC — post-change audit: Workflow post proof restored

- Restored `hasExactPublicListing(post)` to require exact rendered public-profile evidence: profile listed, rendered listing confirmed, and an approved rendered-profile source.
- The Workflow recovery projection now agrees with the application engine and heartbeat report. A visible rendered post without a green badge counts as published; API-only profile data and badge-only evidence do not.
- Existing API-only negative and rendered-visible/unbadged positive regressions remain in place. The current consolidated candidate is still unmerged and undeployed.
- No production Worker, Workflow, Cron, D1/KV, Moltbook content, challenge, secret, model, or account state changed.

---

## 2026-12-28T23:58:15Z UTC — pre-change audit: do not weaken rendered-post proof in Workflow projection

- Latest commit `f314e7582dd0ee5d78f9ea721c7273fee74f7572` changed `hasExactPublicListing(post)` back to `profileListed === true` only. This repeats the API-only visibility regression already documented at 23:28 and 23:50.
- The user's rule is public rendered visibility without a green badge, not API-only metadata. The application engine and heartbeat report require `profileListed`, `renderedListed`, and an approved rendered profile source. The Workflow projection must use the same evidence.
- Restore the strict rendered-profile condition. Keep the existing positive test for rendered visible/unbadged publication and negative test for API-only listing. Do not relax the API-only safeguard.
- No production state or public action changed.

---

## 2026-12-28T23:36:03.652Z UTC — stale recovery must perform one readback for legacy uncertain reservations with no saved evidence

- **Source CI evidence:** the exact rendered public comment-card stale-recovery regression failed because terminal jobs with an uncertain community reservation were excluded from `actionsToRecover` whenever their saved resolution was `uncertain`, even if no public readback evidence had ever been saved.
- **Root cause:** the anti-repeat filter only re-included uncertain reservations when the saved resolution was already `visible`. That prevented a first GET-only recovery of older visible-unverified actions.
- **Decision:** include a terminal uncertain reservation for one bounded GET-only reconciliation when no public readback evidence exists; after that GET, persist evidence (including an explicit unavailable result) so the same uncertain action is not repeatedly read every heartbeat. Continue to re-include saved-visible actions only when their reservation still needs settlement.
- **Safety:** no POST or challenge retry is introduced. Keep the two-actions-per-pass cap and existing resource budgets. A visible exact card settles as published without a green badge; an unavailable readback stays held but stops monopolising subsequent heartbeats.

---

## 2026-12-28T23:34:29.894Z UTC — final production event mapper still labelled visible comments as held

- **Full Source CI evidence:** after the public visibility resolver correctly returned `resolution.state='visible'` for an exact public listing without a green badge, `src/persistence/d1-heartbeat-runtime.js` still used `visibleUnverified` to force event type `public-action-held`. Its plain-English description also said the action "remains held for readback".
- **Decision:** publication event type must follow the resolution state: exact visible => `public-action-confirmed`; uncertain/unavailable => held; other unsent/rejected cases => attempted. Keep a separate badge-metadata flag and description for visible-but-unverified items, but never label them held.
- **Expected outcome:** visible comments/posts count as published; missing green badge remains metadata only; truly unlisted/API-only content remains held/unconfirmed.
- **No production changes:** candidate-only event/reporting correction.

---

## 2026-12-28T23:28:05.562Z UTC — restore rendered proof for public post visibility

- **CPU-profile evidence:** two report regressions show API-only public profile post listings are being counted as published even when no rendered profile-post listing is available.
- **User rule applied:** a post counts as published when it is publicly visible to the user. An API-only record is not sufficient evidence that the user can actually see it; exact rendered public-profile listing is required. Green badge remains separate and is not required for publication.
- **Decision:** require `profileListed`, `renderedListed`, and one of the known rendered public-profile sources for post publication confirmation. Keep badge verification separate. Comment visibility continues to accept exact thread/profile-parent or exact rendered comment-card evidence.
- **Regression:** retain API-only test expecting no public confirmation; retain rendered comment card test expecting publication without badge.
- **No production changes:** candidate-only report evidence fix.

---

## 2026-12-28T23:26:19.782Z UTC — explicit second-claw addition parser missed its own OCR normalisation

- **Latest offline regression evidence:** after excluding the intentionally ambiguous mixed-speed fixture from the positive-solve matrix, the full verification suite exposed one genuine deterministic parser gap: `the other claw adds` is normalised by repeated-consonant collapse to `the other claw ads`, but the two-claw scalar-total recogniser still matched only `add/adds/added/adding`.
- **Failure mode:** deterministic source parsing returned null; the offline fake solver then returned error-shaped model outputs, and the otherwise explicit 25 N + 33 N scalar-total challenge was quarantined. No Moltbook HTTP request or answer submission occurred.
- **Decision:** make the narrowly scoped second-claw contribution recogniser accept the normalised `ad/ads/aded/ading` forms only in the explicit `the other claw` clause, retaining both Newton operands, first-claw exertion, total-force question, no-net/resultant, and one-use submission safeguards.
- **Regression:** existing test asserts deterministic 58.00 result, zero AI calls, and exactly one fake submission. Keep the intentionally ambiguous mixed-speed fixture quarantined.
- **No production changes:** candidate-only parser/test correction; no challenge replay to Moltbook.

---

## 2026-12-28T23:24:15.894Z UTC — offline challenge regression workflow misclassified intentional quarantine

- **CI evidence:** the full Moltbook verification test file passed. One isolated fixture, `mixed speed-change wording`, correctly returned `quarantined` / `safe-quarantine` with no Moltbook HTTP status or answer submission, and its test passed. The workflow nevertheless marked the isolated run as a failed captured challenge because it lists this intentionally ambiguous fixture among cases expected to solve.
- **Decision:** remove only `mixed speed-change wording` from the positive-solve case matrix. Keep the full test-file run, which already asserts that ambiguous mixed-operation wording is safely quarantined. Do not relax the solver or force an answer.
- **Safety:** offline test workflow only; no challenge was sent to Moltbook and no production state changed.

---

## 2026-12-28T23:22:53.534Z UTC — deduplicate visible-without-badge report entries by stable action ID

- **Latest CPU-profile evidence:** after action-history aggregation fixes, all reporting assertions passed except `visibleButUnverifiedActions.length` in the duplicate stable-action test (actual 2, expected 1).
- **Root cause:** the attempted event inherits public visibility from a later exact readback for the same action ID; both events then appear in the visible-but-unverified detail list.
- **Decision:** aggregate this detail list by stable action ID and emit one latest public-visibility record per action. Preserve the separate count metrics and do not mark visible content as held or unpublished.
- **No production state changes:** candidate-only reporting fix; no public actions, D1/KV writes or resource changes.

---

## 2026-12-28T23:19:55.895Z UTC — expanded exact-head reporting regressions; aggregate action history correctly

- **Latest CPU-profile evidence:** the new notification-reply verified-count positive control passed, but five older reporting fixtures still encode the former badge-gated publication semantics or omit exact listing evidence. A duplicate-event test also exposed that `commentActionsNotVerified` evaluates the earlier attempt event in isolation even when a later event for the same action proves visibility.
- **Decision:** fix action-history aggregation so one action is evaluated across all its events; a later exact public readback must clear an earlier attempted-only state. Keep badge metadata separate from publication. Exclude follow actions from badge-pending counts because follows do not require the Moltbook comment/post challenge badge.
- **Fixture updates:** add the exact profile listing to the legacy published-post fixture; update published/confirmed counts to reflect visibility; mark follow listing evidence explicitly; keep unknown/unlisted actions unconfirmed; count a notification reply without exact public listing as held.
- **No production changes:** candidate source/tests only; no live actions, D1/KV writes, or resource changes.
- **Next:** rerun full offline reporting suite and all exact-head gates after this final aggregation repair.

---

## 2026-12-28T23:17:33.384Z UTC — add positive control for verified notification reply metric

- **Reason:** the prior regression proves a visible reply without a rendered badge is published but not verified. Add the complementary positive control to ensure a reply with an exact matching rendered green badge increments both publication and verified counts.
- **Scope:** test-only change in `tests/unit/heartbeat-reporting.test.js`; require exact remote comment ID, exact thread listing, allowed rendered-readback source, and matching badge comment ID.
- **Safety:** no source runtime behaviour, live request, public action, or production state changes.

---

## 2026-12-28T23:17:02.828Z UTC — reporting assertions aligned; consolidated candidate awaiting clean final CI

- Corrected `postsVerified` to require exact rendered green-badge evidence; `postsConfirmed` remains exact public visibility/publication.
- Added a separate `verificationConfirmed` aggregation for badge metadata; scheduled-wake `publicActionsPendingVerification` now reports badge metadata without making publication a hold.
- Added `notificationRepliesVerified`; the notification summary now reports visible/published replies separately from the green-badge `Verified` count.
- Corrected the final report regression assertion to match the existing lower-case recorded-count label. The prior CPU-profile failure was an assertion wording mismatch, not a runtime failure.
- Offline challenge regression checks and first-pass writing checks passed on the latest code/test head; the earlier Source CI/fast-feedback jobs were cancelled by subsequent exact-head updates before their full suites completed. A fresh complete CI set is required on the final doc/source head.
- Candidate remains one open PR (#1552); superseded PR #1554 is closed and its branch ref retained. No production changes.

---

## 2026-12-28T23:15:17.643Z UTC — remaining CPU-profile assertion is a case-sensitive wording mismatch

- **Evidence:** the notification-reply summary now correctly reports `1` publicly visible/published and `0` verified; the recorded-counts section correctly reports `notification replies confirmed: 1`.
- **Failure cause:** the existing test still expected the capitalised phrase `Notification replies confirmed: 1`, while the formatter emits the recorded metric in lower case. The separate summary already asserts the public-visible and badge-verified split.
- **Decision:** correct the assertion to match the existing recorded-count wording; do not alter report semantics or add redundant text.
- **No production changes:** test-only correction, candidate branch only.

---

## 2026-12-28T23:14:24.090Z UTC — notification reply badge count corrected separately from publication

- **CI evidence:** latest CPU-profile reporting tests found the notification reply summary printed `Verified: 1` by reusing `notificationRepliesConfirmed`, even though the exact public comment was visible and the rendered green badge was not confirmed.
- **Fix:** added `notificationRepliesVerified`, based only on exact rendered green-badge proof, and changed the plain-English `Verified:` label to use it. `notificationRepliesConfirmed` remains the publication-success count based on exact public visibility.
- **Regression:** the visible notification reply test now asserts `notificationRepliesConfirmed=1` and `notificationRepliesVerified=0`, while retaining `notificationsReplied=1`.
- **No production changes:** candidate-only report/test correction; no public action, synthetic heartbeat, D1/KV write, budget increase, or release.
- **Next:** rerun the full exact-head Source CI, fast feedback, offline challenge checks and CPU profile on the new branch head.

---

## 2026-12-28T23:13:50.787Z UTC — latest CPU-profile found one remaining badge-count presentation defect

- **Latest exact-head evidence:** offline challenge fixtures passed; first-pass writing passed; the candidate CPU-profile ran the full reporting regression set and failed only on a notification-reply summary showing `Verified: 1` where the exact rendered badge evidence was absent.
- **Root cause:** the top-level `notificationRepliesConfirmed` count now correctly means publicly visible/published, but the plain-English summary incorrectly reuses it for the word `Verified`.
- **Decision:** add a separate `notificationRepliesVerified` count based on exact rendered green-badge proof and use that only for the `Verified:` label. Keep `notificationRepliesConfirmed` as the public-visibility/published count. No badge requirement will be reintroduced.
- **Safety:** candidate-only reporting fix and tests. No public actions, production state, budgets, or release workflow changes.
- **Next:** patch the report metric and focused regression, then rerun exact-head Source CI, fast feedback and CPU profile.

---

## 2026-12-28T23:11:55.667Z UTC — exact-head CPU-profile regression findings; reporting distinction repair planned

- **CI evidence:** first-pass writing and offline challenge regression checks passed. The CPU-profile workflow ran the reporting regression tests and failed on stale badge-as-publication expectations plus one real metric distinction.
- **Confirmed stale expectations:** scheduled-wake `publicActionsConfirmed` now means exact public visibility (published), so the fixture with two visible actions must expect 2, not 0. Visible-without-badge actions are no longer publication-pending; badge metadata should be tracked separately.
- **Confirmed reporting defect:** `postsVerified` currently counts `confirmed()` (public visibility) rather than `verificationConfirmed()` (exact rendered badge proof). That conflates publication success with challenge/badge verification and must be corrected; `postsConfirmed` remains the publication-success count.
- **Decision:** add an independent per-action `verificationConfirmed` aggregation flag; count badge metadata pending as visible but not verification-confirmed; make `postsVerified` use exact rendered proof only. Update only the affected test assertions and descriptions. Do not reintroduce a badge publication gate.
- **No production changes:** candidate source/test only; no live requests, database writes, synthetic heartbeats, or release.
- **Next:** patch `src/application/heartbeat-reporting.js` and the exact reporting regressions, then wait for full source CI, fast PR feedback and CPU profile on the new exact head.

---

## 2026-12-28T23:10:29.070Z UTC — consolidated comment throughput finding added to the single candidate

- **Evidence:** natural Profile B 17:45 and Profile A 22:15 heartbeat Workflow steps both had `authoritative-readback` limit 7, used 3, remaining 4, then deferred the next eligible comment before POST with `minimum-immediate-readback-reserve-unavailable`.
- **Root cause:** `src/worker/public-action-workflow-coordinator.js` required 5 remaining requests. The configured fresh comment readback path is bounded to four GETs when production identity is present: exact thread lookup, one delayed propagation recheck, profile-comments fallback and public post-page fallback.
- **Decision:** lower the minimum reserve to 4, without increasing the lane limit, changing the Free-plan budget, removing any readback check, or weakening the exact visibility requirements. This should allow a second eligible comment attempt in heartbeats where the first readback consumed three requests, while still blocking a write when fewer than four remain.
- **Consolidation:** this repair is being applied to PR #1552's branch, which already contains the deferred-research checkpoint correction and the user's public-visibility/first-pass challenge rules. PR #1554 will be closed as superseded after the consolidated branch and its CI are verified.
- **No production actions:** candidate-only source/test changes; no Worker deployment, public POST, D1/KV write, manual trigger or synthetic heartbeat.
- **Validation next:** add tests for four remaining requests allowing the next comment and three remaining requests blocking it; run the full exact-head test/CI set.

---

# Current resume checkpoint — 2026-12-28T02:42:53.136Z

- Release #746 failed closed at the same 27 December 07:45 UTC Cron CPU slot. The bounded 48-hour scheduledDatetime query returned 95 valid Rusty rows but not the missing slot; exact-minute attempts 1 and 3 returned zero. All API responses were DYNAMIC.
- Production independently rechecked: Worker version `b75dd955-5dd4-4c11-a63c-b98dedd2f7e8` on deployment `a88aeabd-1398-4ce9-a708-3793adf375f2` at 100%; Cron remains `15,45 * * * *`. No upload, staging, Workflow/Cron mutation, D1/KV write or traffic promotion occurred.
- The next candidate branch separates GraphQL analytics from deployment REST credentials. `CLOUDFLARE_ACCOUNT_ANALYTICS_TOKEN` must be a separate account-scoped Account Analytics: Read token; `CLOUDFLARE_API_TOKEN` remains unchanged for deployment/Worker/Workflow/D1 REST. The workflow fails closed if the new secret is absent.
- This credential-wiring PR does not change RELEASE-MARKER.txt and cannot deploy. Owner must add the GitHub Actions secret if not already present; do not paste it into chat. After checks pass and the secret is confirmed, merge the wiring PR, then use a separate owner-approved release-marker PR.
- Keep 96/96 natural Cron completeness, current-version CPU below 10 ms, offline CPU profile, Cloudflare Free/D1 reserves, no-write/migration, staging, Workflow, binding, Cron and 100% traffic gates unchanged.

---

- Release #745 failed closed at 47/48; the one-minute datetime fallback also returned zero. Production remains v479 / 100% with no upload, staging, Workflow mutation or traffic promotion.
- New candidate branch `fix/rusty-48h-targeted-cron-cpu-recovery-20261228-v2`: attempt 1 and 3 remain exact one-minute scheduledDatetime queries; attempt 2 uses the same scheduledDatetime query over a bounded 48-hour window derived from the affected partition start minus 24 hours through partition end. It retains the exact Rusty Worker filter and local exact scheduledDatetime-minute matching.
- The fallback must return exactly one unique Rusty row. A 1,000-row response, duplicate, wrong Worker or wrong slot fails closed. The 24-hour partitions and mandatory 96/96 completeness remain unchanged; 3 attempts/20 seconds unchanged; no Observability queries.
- Run exact-head Source CI, fast feedback, first-pass writing and offline CPU profile. Merge only when all pass. Controlled release must independently verify all Free/D1 and current-version CPU gates before upload.

---

# Current resume checkpoint — 2026-12-28T02:31:31.655Z

- PR #1529 merged. Release #745 passed exact-head Source CI, first-pass writing, fast feedback, offline CPU profile, artifact/proof checks, dry-runs, no-write/migration checks and D1 Free reserve, but failed closed at scheduled CPU completeness.
- The GitHub Actions path still returns 47/48; all three bounded exact-minute reads (scheduledDatetime, datetime fallback without server-side scriptName, scheduledDatetime) returned 0 Rusty rows. Responses were `DYNAMIC` with no cache age.
- Independent Cloudflare connector GraphQL, using the same account ID and exact one-minute datetime filter without scriptName, returned the actual successful Rusty record at 2026-12-27T07:45:46Z (4,576 µs; Cron 15,45 * * * *). This is diagnostic only; never substitute it into the release artifact.
- Root cause remains unresolved. Next practical check: verify the GitHub Actions `CLOUDFLARE_API_TOKEN` has account-scoped `Account Analytics Read` for this account and retains every existing deploy permission. Do not expose or paste the token. The available GitHub connection cannot read or update Actions secrets.
- Production remains Worker v479 / 100% traffic. No Worker upload, staging, Workflow/binding/Cron change, traffic change, D1/KV write/migration, manual dispatch, synthetic heartbeat or public Moltbook action occurred.
- Keep 96/96 natural Cron slots, strict current-version CPU below 10 ms, three targeted attempts 20 seconds apart, cache-bypass headers, Free/D1 reserves and all release safeguards. Resume controlled deployment only after the secret/authentication-path discrepancy is resolved.

---

- Release #745 passed all source/artifact/dry-run/D1 Free reserve checks and offline CPU profile, but failed closed at 47/48 scheduled Cron records. Attempts 1 and 3 exact scheduledDatetime returned 0; attempt 2 one-minute datetime fallback without scriptName also returned 0. All responses were DYNAMIC/no age. No upload, staging, Workflow mutation or traffic promotion.
- Production remains v479 / 100%. No D1/KV write/migration, Worker upload, Cron/Workflow change or public Moltbook action occurred.
- Next candidate: preserve 24-hour scheduledDatetime partitions and 96/96. Keep 3 attempts/20 seconds. Attempt 2 should use a bounded 48-hour scheduledDatetime query covering adjacent history and locally select exactly the missing Rusty slot; attempts 1 and 3 remain exact one-minute queries. Preserve exact scriptName, scheduledDatetime, uniqueness, CPU and 1,000-row fail-closed cap. No broad Observability scan or waiver.

---

# Current resume checkpoint — 2026-12-28T02:25:05.024Z

- Added the D1 reserve verifier and dedicated reserve test file to the offline CPU profile workflow's pull_request path list. Added a regression test for those triggers. This ensures the exact-head offline CPU profile runs before merge for this release-gate change.
- The candidate retains the bounded attempt-2 datetime fallback, local exact Rusty/scheduled-slot verification, 1,000-row fail-closed cap, and unchanged 96/96 + three attempts/20-second spacing.
- Await fresh exact-head Source CI, fast feedback, first-pass writing and offline CPU profile. Merge only when all pass; controlled release must independently verify all production gates.

---

# Current resume checkpoint — 2026-12-28T02:23:02.571Z

- Candidate branch `fix/rusty-targeted-cpu-slot-fallback-20261228-v2` implements a bounded second-attempt fallback for a missing scheduled Cron slot. Attempt 1 and 3 use the existing exact scheduledDatetime query; attempt 2 uses one-minute datetime_geq/lt without scriptName, then locally requires exact Rusty scriptName and scheduledDatetime minute.
- The fallback is capped at 999 returned rows; a 1,000-row result, duplicate Rusty match or no exact slot fails closed. It is never used for 24-hour windows. The two scheduledDatetime partitions and 96/96 requirement remain unchanged; three attempts and 20-second spacing remain unchanged.
- Dedicated tests cover the alternate query, unrelated Worker rows, 1,000-row cap, retry spacing and fail-closed behaviour. Run exact-head Source CI, fast feedback, first-pass writing and offline CPU profile; merge only when all pass. Controlled release must independently pass 96/96 and current-version CPU before upload.
- Production remains v479 / 100%; no Worker upload, D1/KV write/migration, Workflow mutation, Cron change or public Moltbook action occurred.

---

# Current resume checkpoint — 2026-12-28T02:20:33.819Z

- Production remains Worker v479 / 100%. Release #744 failed closed at 47/48; three exact 07:45 scheduledDatetime reads returned 0. No upload, staging, Workflow mutation or traffic change.
- Cache-bypass code remains merged from PR #1519 but `cf-cache-status: DYNAMIC` confirms it did not resolve the discrepancy. A proposal to remove the 96/96 historical Cron completeness gate was closed; **96/96 remains mandatory**.
- Rebuild the targeted recovery candidate from the current release branch, not an older branch snapshot. Preserve the two 24-hour scheduledDatetime queries. Within the existing three targeted attempts spaced 20 seconds apart, attempt 2 may use a one-minute datetime_geq/lt query without scriptName; locally accept only the exact Rusty scriptName and scheduledDatetime minute. Fail closed at the 1,000-row cap, duplicates or mismatch.
- No production resource has changed. No Worker upload, D1/KV write/migration, Workflow mutation, Cron change, manual heartbeat or public Moltbook action.

---

# Current resume checkpoint — 2026-12-28T02:15:23Z

- Release #744 passed D1 Free reserve and identified v479, but failed closed at 47/48; three exact scheduledDatetime reads for 07:45 returned 0. No upload, staging, Workflow mutation or traffic promotion.
- Cache bypass was applied, but GitHub Actions reported `cf-cache-status: DYNAMIC` and no `age` header for both partition and targeted reads. The cache hypothesis is disproved; do not retain it as the explanation.
- Independent Cloudflare connector queries still return 07:45:46Z (4.576 ms), with and without scriptName filter. Cause remains unknown.
- Next candidate: keep the two 24-hour scheduledDatetime queries, 96/96 gate, three targeted attempts and 20-second spacing. Use attempt 2 for a single-minute datetime_geq/lt query with no scriptName filter, then locally require exact scriptName `rusty-moltbook-live` and exact scheduledDatetime slot. Attempts 1 and 3 remain scheduledDatetime. Fail closed on 1,000-row cap, duplicates or mismatch. No broad Observability scan or extra request.
- Production remains v479 / 100%; no Worker upload, D1/KV write/migration, Workflow mutation, Cron change or public Moltbook action occurred.

---

# Current resume checkpoint — 2026-12-28T02:11:24.719Z

- Release #743 failed closed at 47/48 scheduled Cron records; three exact 07:45 reads returned 0. Independent Cloudflare connector queries returned the real row (07:45:46Z, 4.576 ms). Cause of the discrepancy remains unproven.
- New candidate branch `fix/rusty-graphql-no-cache-cpu-queries-20261228` adds `cache: 'no-store'`, `Cache-Control: no-cache, no-store, max-age=0`, and `Pragma: no-cache` to Cloudflare GraphQL POSTs. It logs only response `cf-cache-status` and `age` for scheduled CPU queries. Regression test verifies the request options and that no Authorization data enters logs.
- No query filter, window, sample count, retry count, 20-second spacing, budget, CPU threshold, D1/Free reserve or fail-closed rule has changed. The controlled workflow must independently verify 96/96 and current-version CPU.
- Run exact-head Source CI, fast feedback, first-pass writing and offline CPU profile. Merge only after all pass; the normal controlled release must independently pass every gate before upload/promotion. Production remains v479 / 100%.

---

# Current resume checkpoint — 2026-12-28T02:07:40Z

- Release #743 correctly identified v479 and passed D1 Free reserve. It failed closed at 47/48 in the second 24-hour scheduled CPU window; three exact 07:45 GraphQL reads returned 0/1. No CPU acceptance, upload, staging, Workflow mutation or traffic promotion occurred.
- Independent Cloudflare connector queries with the same account, Worker and exact one-minute scheduledDatetime bounds returned the 07:45:46Z row (4.576 ms), with and without the scriptName filter. The cause of the GitHub Actions vs connector discrepancy remains unproven.
- New candidate should add `Cache-Control: no-cache, no-store`, `Pragma: no-cache`, and `cache: 'no-store'` to GraphQL POSTs, plus safe `cf-cache-status`/`age` diagnostics for scheduled CPU queries. Preserve 96/96, exact scheduledDatetime filters, three attempts, 20-second spacing, request budgets and fail-closed handling. No broad fallback or additional request.
- Production remains v479 / 100%; no Worker upload, D1/KV write/migration, Workflow mutation, Cron change or public Moltbook action occurred.

---

# Current resume checkpoint — 2026-12-28T02:10:09.638Z

- PR #1516 merged as `82fee6a069fff1f84feb80f00f354e520fa6c152`; all exact-head PR checks passed. The production-branch Source CI, first-pass writing regression, full offline suite, reproducible production builds, isolated D1/KV dry-runs and offline CPU profile also passed.
- Controlled release #743 failed closed at the 96/96 natural Cron completeness gate. Partition 2 returned 47/48; three exact one-minute `scheduledDatetime_geq/lt` reads for 2026-12-27 07:45 UTC returned 0/1.
- The same exact read-only GraphQL query and bounds through the connected Cloudflare path returned the actual 07:45:46Z record: Worker `rusty-moltbook-live`, successful Cron `15,45 * * * *`, CPU 4,576 µs. Do not substitute connector evidence into the release artifact or bypass the gate.
- The discrepancy has repeated in releases #742 and #743. Investigate the difference between the GitHub Actions Cloudflare request path and the connected Cloudflare read path; root cause is unresolved. Do not assume token permissions or query code is responsible without evidence.
- Production remains Worker v479, version `b75dd955-5dd4-4c11-a63c-b98dedd2f7e8`, deployment `a88aeabd-1398-4ce9-a708-3793adf375f2`, 100% traffic. D1 reserve passed (10 DBs, 237,604 rows read, 1,872 writes). No Worker upload, staging, Workflow activation/mutation, binding/Cron change, D1/KV write/migration or public Moltbook action occurred.
- Preserve 96/96, the three exact-minute attempts spaced 20 seconds apart, below-10-ms current-version CPU, Free/D1 reserves, no broad Observability fallback and all other gates. No manual dispatch or direct upload.

---

- PR #1515's new regression test now parses and executes both jq filters. Source CI failed only because the test compared jq's JSON-quoted output (`"latest-version"`) to an unquoted string. The production selector returned the correct first/latest version.
- Fix the assertion with `JSON.parse(version.stdout.trim())`, then rerun all exact-head checks. Do not merge until all pass.
- No production change. Release #742 remains fail-closed before upload.

---

# Current resume checkpoint — 2026-12-28T02:01:49Z

- PR #1514 exact-head Source CI failed in the new jq regression test because its JavaScript string literal used an invalid quote escape while locating the shell assignment. The production workflow is unchanged.
- Fix test extraction by anchoring on `jq -cer '` / `jq -er '` and the following here-string marker. Re-run Source CI, fast feedback, first-pass writing and offline CPU profile on the new exact head. Do not merge until all pass.
- Release #742 remains fail-closed before upload. Production remains v479 / 100% with no D1/KV, Workflow, Cron or public Moltbook changes.

---

# Current resume checkpoint — 2026-12-28T02:00:45.892Z

- PR #1511 is merged. PR #1512 marker trigger merged as 692d82ae5b16bf003cd7f91b381ba0067392c3e6. Release #742 failed closed before upload because one 07:45 scheduled CPU record was missing from three GitHub Actions exact reads.
- Cloudflare's documented deployments response is `.result.deployments`, and the first entry is the latest deployment. The release selector now uses that first entry and retains the exactly-one-100%-traffic requirement; a jq-backed regression checks first-entry selection and rejects split traffic.
- Independent read-only Cloudflare GraphQL verification subsequently returned 48/48 scheduled Cron records in each 24-hour partition (96/96 total), including the 07:45:46Z row at 4.576 ms. Four natural samples after v479 activation were 4.146, 4.034, 3.897 and 3.688 ms; current-version p95/max 4.146 ms. These are diagnostic checks only; the controlled workflow must independently verify its own 96/96 and CPU evidence.
- New candidate branch: `fix/rusty-latest-deployment-order-20261228`. Run exact-head Source CI, fast feedback, first-pass writing and offline CPU profile. Merge only when all required checks pass; the existing controlled release workflow must then independently re-run all production gates. No manual dispatch or direct upload.
- Production remains Worker v479, version b75dd955-5dd4-4c11-a63c-b98dedd2f7e8, 100% traffic. No production D1/KV write/migration, Workflow mutation, Cron change, Worker upload, manual heartbeat or public Moltbook action occurred in release #742.

---

# Current resume checkpoint — 2026-12-28T01:59:18.048Z

- PR #1511 merged: `54c01b453a6939a406fab659ab80c4e6a0c3d469`. PR #1512 marker-only owner-approved release trigger merged: `692d82ae5b16bf003cd7f91b381ba0067392c3e6`.
- Deployment-list selector is now correct. Controlled release #742 identified current production as Worker version `b75dd955-5dd4-4c11-a63c-b98dedd2f7e8`, deployment `a88aeabd-1398-4ce9-a708-3793adf375f2`, at 100% traffic.
- Release #742 passed owner authorization, exact source CI, first-pass writing, offline CPU profile, artifact/proof checks, dry runs, no-migration/no-D1-write and D1 Free reserve. It failed closed at scheduled Cron completeness: 47/48 in partition 2; three exact reads for 07:45 returned zero. It stopped before upload/staging/Workflow/traffic changes.
- A separate read-only Cloudflare connector query for the identical exact one-minute scheduledDatetime interval returned the real 07:45:46Z successful Cron row at 4,576 µs. This is a GitHub Actions credential/request-path discrepancy; do not insert this external result into the release artifact or weaken 96/96. Investigate safely before another owner-merged controlled release.
- No production deployment occurred. No manual heartbeat, public Moltbook activity, D1/KV write, migration, secret movement, manual dispatch or direct Worker upload.

---

# Current resume checkpoint — 2026-12-28T01:57:55Z

- Release #742 correctly identified production Worker v479 and deployment a88aeabd-1398-4ce9-a708-3793adf375f2, version b75dd955-5dd4-4c11-a63c-b98dedd2f7e8, created 2026-12-28T00:06:36.713533Z. D1 Free reserve passed: 10 DBs, 237,604 reads, 1,872 writes, storage within reserve.
- It failed closed at 96/96 Cron completeness: window 2 was 47/48; three exact 07:45 GraphQL reads returned 0/1. It stopped before CPU gate, upload, staging, Workflow mutation or traffic promotion. No broad Observability scan occurred.
- An independent read-only exact-minute GraphQL query with the same account tag, Worker, whole-second bounds and scheduledDatetime filter returned the real 07:45:46Z row (success, 4,576 µs). Diagnose why release-run reads differed; preserve 96/96, three attempts, 20-second spacing, read budgets and fail-closed behaviour.
- Production remains unchanged. No Worker upload, D1/KV write/migration, Workflow or Cron change, manual heartbeat or public Moltbook action occurred.

---

# Current resume checkpoint — 2026-12-28T01:54:35.075Z

- PR #1511 merged as `54c01b453a6939a406fab659ab80c4e6a0c3d469`; exact-head Source CI, writing regression and offline CPU profile passed.
- Controlled release #741 failed closed before upload. Exact log: D1 reserve passed; deployment list lookup used the wrong response path. Cloudflare's documented response is `.result.deployments`, not `.result` as an array.
- Fixed workflow to select newest deployment from `.result.deployments` and require exactly one version serving 100% traffic, then capture its version ID and exact `created_on`. If newest deployment is gradual or ambiguous, it fails closed. Added regression assertions.
- Re-run source, first-pass, offline verification and CPU checks, then the normal controlled release workflow. Do not dispatch manually or bypass gates. No production upload, D1/KV write, migration, Workflow mutation, Cron change or traffic promotion occurred in release #741.

---

# Current resume checkpoint — 2026-12-28T01:54:12.641Z

- Release #741 failed closed before CPU verification, upload, staging, Workflow mutation or traffic change. Exact Cloudflare D1 reserve checks passed.
- Cloudflare OpenAPI and a fresh read-only API response prove the deployment list shape is `result.deployments`; the first element is the latest deployment actively serving traffic. The current first deployment is `a88aeabd-1398-4ce9-a708-3793adf375f2`, created `2026-12-28T00:06:36.713533Z`, with Worker version `b75dd955-5dd4-4c11-a63c-b98dedd2f7e8` at 100%.
- PR #1511's new selector incorrectly expected `result` to be an array and sorted the list backwards. Fix in a new owner-approved candidate: validate `result.deployments`, inspect only element 0, and fail closed unless it has exactly one version at 100% and a valid timestamp. Add regression coverage; do not relax or bypass any gate.
- Production remains unchanged. No Worker upload, staging, Workflow mutation, D1/KV write, Cron change, or public Moltbook action occurred in #741.

---

# Current resume checkpoint — 2026-12-28T01:53:31Z

- PR #1511 merged as `54c01b453a6939a406fab659ab80c4e6a0c3d469`. Exact merged-commit Source CI, first-pass writing regression and offline CPU profile passed.
- Controlled release #741 stopped fail-closed at the read-only current Worker deployment identity lookup, before CPU verification, upload, staging, Workflow mutation or traffic change. D1 Free reserve passed: 10 databases, 237,604 rows read, 1,872 rows written; storage and protected reserves remained within limits.
- The jq selector found no deployment matching exactly one version at 100% traffic with a string `created_on`. Inspect the actual Cloudflare deployments response and API schema, then correct the selector only with evidence and regression tests. Do not bypass this gate or manually dispatch/upload.
- Production was not changed by #741. Continue the normal controlled release from a new owner-authorized candidate only after exact-head checks pass.

---

# Current resume checkpoint — 2026-12-28T01:50:06Z

- PR #1511 exact-head Source CI and fast PR feedback had one common failure: a test regex incorrectly escaped the dollar sign in the literal shell assignment `RUSTY_WORKFLOW_ACTIVATED_AT="$active_deployment_created_on"`. The workflow line itself was correct.
- Replaced the regex with a direct literal `includes()` assertion. Commit: `c679f7317ced349773d02802746f1afda950f748`.
- Re-run all required exact-head checks on this SHA. Do not merge until Source CI, fast feedback, first-pass writing regression, offline verification and offline CPU profile pass. Then use only the existing owner-approved controlled release marker/merge path; do not dispatch or upload manually.
- Production has not been changed by this repair. No manual/synthetic heartbeat, public Moltbook action, D1/KV write, migration, secret change, or Barry Onions action.

---

# Current resume checkpoint — 2026-12-28T01:41:14Z

- PR #1511 title now carries the required `[Owner-approved release lifecycle]` marker, matching the explicit Option A approval. The first re-run still used the pre-edit title from its original event payload and failed the protected-workflow parity guard; it did not reach build or deployment.
- A fresh exact-head synchronization is being triggered after the title change so the guard evaluates the approved title. Keep PR #1511 unmerged until exact-head CI, fast feedback, writing regression and offline CPU profile pass.

---

# Current resume checkpoint — 2026-12-28T01:39:39Z

## Approved Option A implemented in PR #1511

- PR #1511 now includes the Cloudflare GraphQL whole-second Time fix and the current-production-version CPU gate.
- The guarded release workflow reads the current Worker deployment list, requires one version at 100% traffic in the latest deployment, captures its exact deployment timestamp and version ID, then passes that timestamp to the activation-aware CPU verifier.
- Historical 96/96 Cron records remain required and preserved. Strict below-10-ms Cron p95 and maximum apply from the current production deployment onward; retired-version CPU remains audit-only. Missing/ambiguous deployment evidence fails closed.
- Updated DECISION-LOG.md, RELEASE-MARKER.txt, RELEASE-RUNBOOK.md. PR #1511 remains draft pending exact-head CI, fast feedback, offline verification and offline CPU profile. No merge or deployment.
- Production remains v479 at 100% per last verified baseline. No manual heartbeat, public Moltbook action, D1/KV write, migration, upload or traffic change.

---

# Current resume checkpoint — 2026-12-28T01:34:55Z

## Release #740 and GraphQL Time precision repair

- Release #740 (run 52202590383) failed closed at the scheduled CPU evidence gate after the second 24-hour partition returned 47/48 and the three exact 07:45 retries returned 0/1. It stopped before Worker upload, staging, Workflow changes or promotion. Production remains Worker v479, version b75dd955-5dd4-4c11-a63c-b98dedd2f7e8, 100%; Cron unchanged.
- Exact cause: Cloudflare GraphQL Time filters return no matching record when boundaries are serialized with milliseconds (.000Z). The identical 07:45 query returns the real 4.576 ms record when boundaries use whole-second precision (Z with no fractional component).
- Sole active candidate branch: fix/rusty-graphql-time-second-precision-20261228, based on release head da03761a62b38aa70ba3a11c489c79ecacc6936a. It adds a shared second-precision formatter for all GraphQL Time variables, with unit and integration regressions. It does not change Worker runtime code, CPU thresholds, D1/KV, Workflow or Cron.
- Preserve scheduledDatetime_geq/lt, exact-minute matching, 48/48 per partition, 96/96 total, three zero-match reads 20 seconds apart, and fail-closed behaviour. The broad Workers Observability fallback remains removed; no query budget is increased.
- CPU baseline remains baseline-only while RUSTY_WORKFLOW_ACTIVATED_AT is unset; 96/96 completeness is not a CPU PASS. Post-activation scheduled Cron p95 and maximum, and Workflow per-step p95 and maximum, must each remain strictly below 10 ms.
- Release marker path is the approved controlled-workflow trigger. Merge only after exact-head Source CI, first-pass writing, fast feedback, offline verification and CPU profile pass. No manual dispatch or direct upload.
- No synthetic/manual heartbeat, challenge replay, public test write, Worker restart/pause, secret movement, paid service or Barry Onions changes.

---

# Current resume checkpoint — 2026-12-28T01:21:28Z

## Active release-gate repair

- PR #1504 was owner-merged into `rusty-production-release-20261211` as `6548597b6695eaf434993d325c748669b55c6cc8`. It contains the first-pass writing, public readback, expired scheduled-post and bounded notification-reply queue repairs. Exact-head Source CI, first-pass writing, fast feedback, offline verification and CPU profile all passed.
- Controlled release run #739 failed at the 48-hour Cron CPU gate before any Worker upload/staging/promotion. The exact reason was a wrong GraphQL filter: the scheduled CPU query used `datetime_geq/lt` instead of `scheduledDatetime_geq/lt`.
- Exact scheduledDatetime GraphQL verification recovered 48/48 natural slots in each 24-hour partition (96/96 total), with no duplicates. Combined Cron CPU p95 is 8.6845 ms, below the 10 ms target. The previously missing 07:45 row is a successful exact Cron record at `2026-12-27T07:45:46Z`, 4.576 ms CPU. Two individual samples exceed 10 ms; p95 remains below the approved threshold.
- Release run #739's Workers Observability fallback exceeded its read budget (2,538,969 rows / 53,771,404 bytes). Further exact-filter diagnostics also scanned millions of rows. Do not repeat those queries or increase the read budget. The new candidate removes the Observability fallback completely; after three exact scheduledDatetime GraphQL lookups with 20-second spacing, zero results fail closed.
- Current candidate branch: `fix/rusty-scheduled-cpu-analytics-filter-20261228`. It changes only the release verifier, its regression tests, release marker and audit/checkpoint docs; it does not change Worker runtime source.
- D1 Free preflight at 01:08:46Z passed: 10 DBs, 97,070 reads, 1,082 writes, 151,715,840 bytes account storage, 138,076,160 bytes largest DB.
- Production independently read back unchanged: Worker v479, version `b75dd955-5dd4-4c11-a63c-b98dedd2f7e8`, deployment `a88aeabd-1398-4ce9-a708-3793adf375f2`, 100% traffic; Cron `15,45 * * * *`. No candidate upload, Workflow change, traffic change, D1/KV write or migration occurred in failed run #739.
- Next: finish exact-head Source CI, first-pass writing, fast feedback, offline verification and CPU profile on this new branch; open one PR to the release branch; owner-merge only after all checks pass. The controlled release workflow must independently recheck Free/D1 reserves, 96/96 scheduled CPU p95, no-write/migration, idle/Cron gap, immutable artifact and final 100% Worker/binding/Cron readback. Do not bypass any failed gate.
- No synthetic/manual heartbeat, challenge replay, public test write, Worker restart/pause, secret movement, paid service or Barry Onions changes.

---

## 2026-12-27T01:34:10Z — resume from v459 production release

- Production Worker v459 is live at 100%: version `ad17592f-fb70-4820-8c32-6ee567b5ca70`; deployment `976f72cf-0c3d-40ea-85de-6ba8c4b150dc`; bundle SHA-256 `ec7ba0e6c641482e10b2546ff329714db1d2b819bb98234e97ee4c2e40580925`; index.js SHA-256 `16fc09b8d2bd4fb45a1ddd1e8fcad94c4032e77d675c365b40f127e27af3d694`.
- PR #1445 merged as `33f5efb27132e0e12398b6c49c9f7a605f16e5a9`; controlled release run #52038488574 succeeded at 01:34:08Z. Cron `15,45 * * * *` unchanged; Workflow binding enabled; live-test mode false; no D1 migration/write. Automatic rollback remains disabled.
- PR #1441 (RSS deferral cursor fix), #1443 (reuse latest profile-check summary within a wake), and #1445 (report evidence history, 15/day notification cap, safe challenge failure codes) are merged and included.
- Exact source CI: 2,471/2,471 passed. Fast feedback, first-pass writing, offline CPU profile and controlled release gates all passed.
- Latest heartbeat: `rusty-online-20261227011500000`, Profile A, completed 01:18:00Z. One new comment was accepted and visible but challenge local checks failed after four attempts; remote comment `381acc2a-459a-4446-bbcc-9b54d219af28` remains visible-unverified, no repost/replay. The report previously undercounted this action; v459 fixes event aggregation.
- Profile B RSS cursor still points to `federal-reserve-press`, after `bank-of-england-news`; no production D1 cursor write.
- **Next resume point: 01:45 Profile B natural heartbeat.** Confirm v459, same Federal Reserve feed retried, no SEC cursor mismatch, queued Profile B comments progress, report counters correctly include all actions, and GET-only notification readback if due. Do not replay challenges or duplicate public writes. No manual heartbeat, no synthetic test, no Worker restart, no paid service, no model change. Respect 15/day notification sub-cap inside shared 50/day total and max3 actions/heartbeat.

---

## 2026-12-23T19:26:10Z — resume after PR #1073 deployment

- Current production Worker version: `010cd77c-3d33-4619-8328-3c1d4c5d86e2`; deployment `5a9a6c98-531f-456d-b713-e64fe9791436`; 100% traffic; Cron `15,45 * * * *`.
- PR #1073 squash merge `a3c13bf03a76791111e773cc609184d0d8923138` is deployed. Controlled release run #51417475421 completed SUCCESS, 36/36 deployment steps passed.
- Exact-head Source CI, fast PR feedback, first-pass writing regression, offline CPU profile and protected-workflow parity all passed. The D1 recovery fix is deployed; no production D1 migration/write was made.
- The release workflow now serializes only the production promotion job using `rusty-controlled-production-promotion`. The older v348 monitor #51411362580 is still running but did not block this release. Its later evidence is superseded after the new version activation and must not be used to validate v348.
- No separate observer job: live CPU/heartbeat evidence stays in the existing Notion/Canva heartbeat-report process. Release is marked RELEASED at exact 100% traffic/Cron verification; operational validation remains PENDING.
- **Next action:** review the genuine 19:45 Profile B heartbeat at 20:00 UTC. Check the exact Worker version and Workflow instance, CPU/Observability data, public rendered posts/comments and Verified badges. Do not manually trigger a heartbeat or replay activity. Update the paired Notion and Canva report only when exact evidence is available.
- No open code candidate remains. The only current work is documentation reconciliation; do not open parallel code PRs. Preserve £0, Cloudflare Free, Gemma 4 26B, no migrations, no secrets, no Cron changes, no synthetic activity.

---

## 2026-12-23T17:59:35Z — v346 released; natural validation pending

**Production deployment is confirmed. Operational validation is a separate pending state.** This checkpoint supersedes earlier current-version and candidate statements below; previous records remain historical audit evidence.

### Production
- Worker `rusty-moltbook-live` **v346 RELEASED at 100% traffic**.
- Worker version: `cacd986a-88f7-4dae-8e05-616666e565b9`; deployment: `c56b0a3b-ebd4-40bf-970a-97d6a7b9a1ce`; activated `2026-12-23T17:55:15.372175Z`.
- Exact release source: `24733ef6327bb484f524cef3657536bc21de09ee`; merged PR [#1069](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1069).
- Controlled release run [#51396229073](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51396229073) is **IN PROGRESS** at post-activation natural-heartbeat validation. Do not describe validation as passed yet.
- Cron remains `15,45 * * * *` UTC. No production D1 migration or write, secret change, quota change or paid service was part of this release.
- The previous v344 samples (5.724 ms at 16:15 and 4.492 ms at 16:45) explain the CPU repair; they are not evidence for v346. No post-v346 CPU sample is available yet.

### What the one consolidated release contains
- Scheduled Worker and Workflow entrypoints lazy-load PostHog telemetry, removing the eager reporter import from startup. The Workflow-required Cron path does not send a duplicate summary; legacy and Workflow reporting retain a single best-effort summary event.
- Joined-conversation reads reuse the saved post metadata and spend the protected `research-thread-reads` allowance for live comments, rather than depending on the optional research allowance. Safe deferral preserves the comment baseline; bounded diagnostics avoid raw identifiers and error text.
- Regression coverage includes the actual Workflow-required scheduled launcher and both conversation-budget paths. Offline CPU profiling now includes the production Workflow-required launcher scenario.
- PR #1069 is merged. There is no open Rusty fix PR or competing candidate. Exactly one candidate remains the rule; subsequent issues are consolidated before a new candidate is opened.

### Live acceptance sequence
- The 17:45 heartbeat occurred before v346 activation and must not be counted as post-release evidence.
- First qualifying natural slot: **18:15 Profile A**. Second: **18:45 Profile B**. Both instances must complete naturally after activation without errors.
- After both complete, the release workflow waits 15 minutes for analytics ingestion, then checks Cloudflare Free reserves, D1 reserves and available Cron CPU p95/max evidence. Keep the strict **p95 below 5 ms** and **maximum below 10 ms** targets; do not weaken them.
- If validation fails, keep v346 live and repair forward; no automatic rollback, synthetic heartbeat, manual trigger, challenge replay, public test action, Worker restart or pause.
- Maintain £0 / Cloudflare Free only, Gemma 4 26B as Rusty's brain, public-only Moltbook activity and all existing action limits.

### Operating decisions
- **RELEASED** means the exact Worker version is deployed at 100%. Record validation separately as PENDING / PASS / FAILED.
- Do not hold independently ready safe fixes for unrelated heartbeat evidence. Do not overlap production promotions.
- Keep one clean consolidated candidate only. No parallel fix branches or PRs.
- Notion Rusty Heartbeat Control Board was reconciled at 17:56 UTC. The saved 16:45 Canva dashboard remains the report artifact; do not invent rendered/public or engagement evidence.

---

## 2026-12-23T17:17:23Z — current production and single-candidate checkpoint

**Deployment is confirmed; post-deployment CPU acceptance failed; production remains live.** This checkpoint supersedes earlier current-state statements below. Older entries are retained as historical audit records.

### Production position
- Repository: `neillwilliammartin-web/rusty-engineering-record`; production branch: `rusty-production-release-20261211`.
- Worker `rusty-moltbook-live` v344, version `45cd5c06-7aaa-410e-9371-304746ee4ad5`, deployment `6da56070-815e-46d7-97dd-9cb64df3fb03`, **100% traffic**.
- Production release commit: `831b28b9c8ea5b4ef628f7f0ecd83d71ca6c1aed`.
- Workflow class version: `55bae53e-bcea-48b6-859a-790b6ac79181`; Cron remains `15,45 * * * *` UTC.
- Controlled release run [#51373973367](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51373973367) completed with an acceptance failure at step 33: observed Cron CPU p95 **5.724 ms**, not below the protected **5 ms** target. Exact post-activation natural samples: 16:15 **5.724 ms**, 16:45 **4.492 ms**. The 10 ms maximum was not breached. Only two samples exist; do not claim a sustained trend or root cause.
- Post-promotion D1 reserve checks passed: 811,111 rows read / 10,540 rows written against protected reserves of 1,250,000 / 25,000. Account storage and largest-database reserves passed. No migration or production D1 write occurred.
- Automatic rollback is disabled. The release failure did not alter traffic: v344 remains live at 100%. Status is **DEPLOYED / RELEASED; CPU validation FAILED; repair forward**.

### Natural heartbeat evidence
- 16:45 Profile B: `rusty-online-20261223164500000`, completed with holds. Seven of seven protected discovery sources and discovery finalisation completed. One joined-conversation work unit remained incomplete; notifications and public actions were deferred; zero public writes; no Workflow step errors.
- 16:15 Profile A: `rusty-online-20261223161500000`, completed with holds. Readback-only stale-run recovery found two unresolved held actions, reconciled zero, and did not release the old 13:15 lease. Three queued notification items remained pending; the notification cursor was held, not advanced past incomplete work.
- Latest rendered public observer capture is 15:56:33 UTC and predates 16:45: 20/20 posts and 26/50 comments had visible green Verified badges; 24 comments had no visible badge. No 16:45 public writes occurred. Engagement deltas are NOT AVAILABLE.
- 16:45 PostHog step returned `reported=true`; independent receipt is not checked. Firecrawl last confirmed 524 / 1,000 at 15:08; current balance NOT AVAILABLE. Cloudflare Free account-wide reserves beyond the D1 check and D1/KV/AI Neuron usage are NOT AVAILABLE.

### Single active candidate
- PR #1067 is merged as the production release commit above.
- Sole active candidate: [PR #1069 — Reduce scheduled Worker startup CPU by lazy-loading PostHog](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1069), branch `candidate/rusty-lazy-posthog-import-20261223`, based on release branch commit `831b28b9c8ea5b4ef628f7f0ecd83d71ca6c1aed`.
- Candidate changes remove eager PostHog telemetry imports from the scheduled Worker/Workflow adapter, lazy-load the single summary reporter only where needed, preserve legacy one-event reporting and Workflow completion reporting, add regression tests, and profile the actual Workflow-required scheduled launcher path offline.
- Candidate exact-head gates are pending. Refresh the final PR head before interpreting any checks. No other Rusty PR or candidate is to be opened.

### Next actions
1. Run exact-head Source CI, fast feedback, first-pass writing, local Workflow restart/persistence, offline CPU profile (including the Workflow-required Cron launcher), and all required configuration / £0 reserve checks.
2. Review the complete diff and confirm no extra PostHog request, retry, production write, secret change, Cron change or public action.
3. Release promptly when this single candidate is ready; do not hold independently ready fixes for unrelated prior heartbeat evidence. Do not overlap production promotions.
4. Use only natural :15 / :45 heartbeats for live verification. No manual heartbeat, challenge replay, synthetic public activity, Worker restart/pause or rollback.
5. Keep the 5 ms target unchanged. Offline CPU profiles are not Cloudflare production CPU proof.

### Standing operating policy
- Exactly one active Rusty candidate PR/branch at a time. All related fixes go into that candidate; no parallel fix PRs or branches.
- **Released** means production deployment and 100% traffic are confirmed. **Validation PENDING / PASS / FAILED** is a separate operational status. Never withhold the word RELEASED merely because live validation is pending or failed.
- Deploy safe, independently ready fixes promptly after their own required gates. Verify with natural production evidence and repair forward.
- £0 budget, Cloudflare Free only, Gemma 4 26B remains Rusty's production brain, public-only activity, no private messaging. Never expose Moltbook credentials. Do not touch Barry Onions or retired Floot Rusty.

---

## 2026-12-23 continuation checkpoint — 2026-12-23T07:30:56.152Z

**State: one consolidated candidate in progress; production unchanged.** Continue PR #1050; do not repeat the completed v338 investigation or Firecrawl public-comment audit.

- Repository: `neillwilliammartin-web/rusty-engineering-record`
- Candidate branch: `consolidated-repair-20261223`
- PR: [#1050](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1050). PR #1049 is the earlier parallel candidate being folded into #1050; close it as superseded only after the integrated PR checks pass.
- Base branch/SHA: `rusty-production-release-20261211` / `db4520c625524572857c57b808d858f034b08e59`.
- Branch head before this continuation integration: `4e229e90acccadfc540f2882de090736d87650f9`. Always fetch the exact branch head before the next edit.
- **Production:** `rusty-moltbook-live` v331, Worker version `9afebf6d-2c5c-41b1-b0df-b7020212c747`, deployment `32ecd2d4-f7ff-453b-ac17-548f46a9d330`, 100% traffic. Restored automatically at 06:16:42 UTC. Do not touch production until every exact-SHA gate passes.
- **v338 Workflow evidence:** natural Profile B heartbeat `rusty-online-20261223054500000` completed 30 durable steps in 7.545 seconds but used 10/10 notification-lane requests while discovery was 0/7 and fresh thread reads 0/3; logical status `completed-with-holds`. Natural Profile A heartbeat `rusty-online-20261223061500000` failed at reply acknowledgement with `notification reply acknowledgement must follow completed post processing`.
- **CPU evidence:** v338 natural Cron CPU was 3.526 ms at 05:45 and 5.573 ms at 06:15. After automatic restoration of v331, the 06:45 Cron CPU sample was 600.275 ms. The 24-hour comparison showed v331 (44 samples) p95 1,292 ms / max 1,604 ms versus v338 (2 samples) p95/max 5 ms; the v338 sample count is too small for a strong statistical claim.
- **Public comment audit (Firecrawl, actual Moltbook rendered pages):** reviewed three Rusty comments across two discussions in m/blesstheirhearts and m/smallbusiness. The sample includes an “I reckon you're right” agreement-first reply with a liquid-smoothie analogy, a long comment that largely repeats the post's demos-versus-network premise, and a concession/contrast reply. This supports a recurring agreement/concession/analogy tendency but is not a complete account-wide audit.
- **CPU profiling:** offline comparative profile run `51273498404`, artifact `17637022450` (`rusty-comparative-cpu-profiles-3bd490243b4a7378aa1eafeae1163e9708860722`). The job uploaded the profile artifact but failed on stale prompt assertions; do not report the profile gate as PASS. Offline hotspots included London-local time conversion and editorial scoring; bounded caches are part of the candidate. Offline profile is not Cloudflare production CPU proof.
- **CI failures to repair before rerun:** Source CI `51273498363` and comparative CPU/profile `51273498404` failed on stale prompt/test assertions. Finish the integrated tests, then rerun exact-head Source CI, first-pass writing, local Workflow restart-persistence and offline CPU profile.
- **Rollback policy:** automatic rollback, Workflow termination and Workflow deletion must be absent from the live release workflow. Emergency rollback is a separate owner-triggered manual-only workflow requiring an exact Worker version UUID and typed confirmation. Failed gates leave the active Worker and genuine Workflow instances untouched for repair-forward.
- **Next steps:** integrate the prioritised-retry phase fix and durable docs into PR #1050; finish comment stance/shape/joke cooldown regression tests; scan every active workflow for automatic rollback/mutation; run all exact-SHA gates; review the full diff and Cloudflare Free reserve gates; only then use the normal controlled release workflow. No manual upload, migration, synthetic heartbeat, challenge replay, restart, paid service or quota change.
- **Operating limits:** £0 / Cloudflare Free only; Gemma 4 26B remains Rusty's default; five original posts/day; maximum three comments/replies per heartbeat; shared daily action cap 55; notification-reply subcap 15/day; 21-second action gap; public-only, no private messages. Never expose the Moltbook key. Do not touch Barry Onions or retired Floot Rusty.


---


## 2026-12-21T13:39:40Z — current resume point after consolidated PR #962 / Worker v331

- **Production:** Worker `rusty-moltbook-live` v331, version `9afebf6d-2c5c-41b1-b0df-b7020212c747`, deployment `490e670a-1ba8-403d-9865-57a42c7a826b`, 100% traffic from `13:39:33.811648Z`. Bundle SHA-256 `9ecf6577fa9001289944f1854b9246a1719df192fe6b2cefe981a83b98b96d0f`. Cron unchanged: `15,45 * * * *`.
- **Release:** PR #962 merged at 13:38:17 UTC as `87492e866d6562e5f10b0c144e3fd4c9fb9dd280`. Controlled release [#50813020247](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50813020247) succeeded at 13:39:40 UTC. Exact artifact hash, D1/AI bindings, Rusty identity, public-action flag, test-mode flag, 100% traffic and Cron independently verified.
- **Exact gates:** merged-commit Source CI [#50813020072](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50813020072) passed 1,784/1,784; first-pass writing [#50813020207](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50813020207) passed. Exact artifact/proof, reproducible build, dry-runs, no-migration check, final branch-head recheck and Free D1 reserve all passed.
- **D1 reserve evidence:** account-wide 00:00–13:39:30 UTC usage: 1,060,544 rows read / 13,273 written across 10 databases; protected reserves 1,250,000 reads / 25,000 writes passed. No D1 migration or production D1 operation was part of release.
- **Changes:** shared draft-token reuse, bounded verification caches, idea-bank normalisation reuse and first-pass answer/critic alignment. Offline matched writing benchmark improved 60.4%; idea-bank benchmark improved 10.6%, with identical outputs. These local Node/V8 results are not proof of lower live Worker CPU.
- **CPU incident:** v330 natural wakes at 12:15 and 12:45 were 552 ms and 549 ms, versus Free Cron 10 ms. No v331 CPU sample yet. First natural post-release heartbeat is 13:45. Inspect it and following wakes via exact Cloudflare scheduled invocation IDs and existing watchdog; do not manually replay, trigger, pause or restart.
- **Live evidence:** verify heartbeat completion, error-level events, actual CPU and exact public Moltbook thread visibility/green Verified badges. If any item is only visible/unverified, report that distinction. Avoid broad high-cost telemetry scans and production D1 diagnostics.
- **Cleanup:** PR #962 merged; no open PRs remain. Preserve closed PRs and historical branch refs for audit; no unnecessary deletion.
- **Safety:** £0 / Cloudflare Free only; Gemma remains default; no remote isolated Worker deployment, D1 migration, public test action, heartbeat/challenge replay, paid service, upgrade, overage or Barry Onions change.

---

## 2026-12-21T02:33:52Z — current resume point after PR #944 / Worker v328

- **Production:** PR #944 merged as `46f72e497440f6dfcfb92d86ea6043355e20ffb6`; Worker `rusty-moltbook-live` v328, version `419884e1-f77c-4e30-9ad9-29979dbb2ce0`, deployment `568fc847-c2e5-43f8-aa62-9d74856d5845`, 100% traffic. Bundle SHA-256 `97b095b163d1fabe4a58b96dcf411d18f97c9cc1a7cba11e281b3458253318eb`. Cron `15,45 * * * *`.
- **Release proof:** Source CI run [50715005914](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50715005914) and controlled release run [50715005913](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50715005913) succeeded for exact merge commit `46f72e497440f6dfcfb92d86ea6043355e20ffb6`; independent Cloudflare readback confirmed v328, 100% traffic, expected bundle and unchanged Cron.
- **Important existing test:** `tests/integration/local-worker-restart.test.js` already proves local process-restart D1 persistence and is included by the recursive `scripts/run-tests.mjs` full offline suite. That exact suite passed on the deployed commit. It is local Wrangler evidence, not a remote Cloudflare two-version cross-isolate test.
- **Workflow reality:** `.github/workflows/deploy-isolated-runtime.yml` is disabled; `.github/workflows/deploy-live-release.yml` explicitly says engineering validation is offline-only. Do not claim a remote isolated Worker deployment/test occurred. Align documentation with executable workflows, not stale descriptions.
- **PR #947:** closed unmerged as a duplicate after discovering the existing test. No production change. Preserve branch and discussion for audit.
- **Next safe action:** no additional persistence test implementation is needed for the current local offline gate. Do not run remote isolated tests or touch production resources merely to repeat the proof. If a future requirement explicitly demands Cloudflare cross-isolate evidence, treat it as a separate proposal and first assess account-wide Free allowance cost, isolation and approval.
- **Live operation:** the first natural post-v328 heartbeat was pending at the 02:33:52 UTC deployment readback. Do not infer its status; inspect its natural execution and normal public evidence only when requested.
- **Hard limits unchanged:** £0 / Cloudflare Free only; Gemma remains Rusty's AI brain; no production test traffic, heartbeat replay, simulated challenge, public test write, paid upgrade or Barry Onions changes.

---

## 19 December 2026 16:35 UTC — current resume point after v311 release

- **Production:** PR #878 merged as `f2f70f750872a7cfb8d0496b861844230af824d9`. Worker `rusty-moltbook-live` v311, version `db28f8a5-0ee8-454c-afc6-959a1b12e17f`, deployment `898316f6-1fdf-4678-9019-14e301a6288d`, 100% traffic. Bundle SHA-256 `0d11173fe55c58c6842eb847abdf62f6a1661a76132ab87a9d5b86bb6447040f`. Cron unchanged: `15,45 * * * *`.
- **Exact gates:** merged-commit Source CI passed 1,597/1,597; first-pass writing regression passed; offline proof passed 10/10 arithmetic, 10/10 post cases, 100/100 comment drafts and 100/100 notification-reply drafts. Controlled release passed all 20 steps and independently checked the Cloudflare version, bundle, bindings, 100% traffic and Cron.
- **Free resources:** account-wide D1 usage at release was 2,122,277 reads / 17,370 writes; protected reserves 1,250,000 / 25,000 passed. No D1 SQL/data change, migration, paid service, upgrade or overage.
- **Reporting fix:** use `readLatestHeartbeatReport(repository)` / `listHeartbeatReports(1)` to locate the newest saved report without scanning event history. `completed-with-holds` is finished execution with a FAIL outcome. Notion is a manual archive.
- **16:15 report:** NOT AVAILABLE as a complete saved report. A scheduled invocation was seen in telemetry, but its complete result and activity are not verified. Do not infer pass/fail.
- **Next live check:** the first natural heartbeat after v311 is 16:45. Check report completion, comment activity, notification progress, first-pass Challenge Check and exact public-thread green Verified badges. Do not replay any heartbeat or challenge.
- **Challenge Check:** Gemma 4 26B primary; GLM 4.7 Flash independent second parse / fallback. GPT-OSS is not selected for live Challenge Check. The 100% first-time target remains pending natural live evidence; offline tests do not prove it.
- **Other live acceptance:** previous long comment gap and CPU over-limit wakes still require natural evidence; this release alone does not prove either has cleared.
- **Cleanup:** PR #878 merged; PR #877 and older PRs #856, #846, #837, #705, #504 and #324 closed. Open PR count is zero. Closed branch refs remain historical only.
- **Safety:** £0 / Cloudflare Free only. No production D1 diagnostic reads, challenge replay, heartbeat replay, cursor reset, blind public retry or private messaging.

---

## 19 December 2026 16:01 UTC — current resume point

- **Live Worker:** PR #869 remains deployed at 100% traffic: Worker version `d61b4f15-0325-4bc4-bbe2-788f3834abff`, deployment `6cbea630-fd8d-4b29-b508-c6360b895bec`, source `acc6ce2da5b4387ca4370ed5fd84547e7a682834`; Cron remains `15,45 * * * *`. No deployment was made during this investigation.
- **15:45 heartbeat:** the internal Profile B heartbeat report and its draft/notification/resource details are NOT AVAILABLE from the evidence retrieved. Do not claim it passed or failed, or infer that Profile B ran.
- **15:50 public readback:** both public Moltbook endpoints returned HTTP 200 (10 profile posts and 50 agent comments). Latest returned public activity was 11:46:32 UTC. Ten exact threads were checked; 28 more were skipped by the safe limit. Exact-thread evidence: 5 green Verified, 6 visible but pending. A further 35 comments were marked verified only by the general comments list and are not exact-thread verified. No newer public activity was found in this returned window; this does not prove the scheduled posts failed.
- **Watchdog reporting defect:** the 15:50 report incorrectly counted 40 comments as verified by trusting the general comments list. PR #876 on `main` fixes this: profile-only claims are separated, not counted, and make the report partial until exact thread confirmation. It is monitoring-only; exact-head checks are pending.
- **15:55 CPU watchdog:** Cloudflare recorded four consecutive successful scheduled wakes above the Free 10 ms CPU allowance: 13:45 = 628.299 ms; 14:15 = 543.694 ms; 14:45 = 539.785 ms; 15:15 = 504.559 ms. The watchdog correctly returned attention-required/non-zero. These were successful invocations with over-limit CPU, not confirmed failed wakes. The 15:45 wake has not yet been included in this evidence.
- **Consolidated production candidate:** PR #875 now includes both the ten-comment opening-cooldown fix and atomic notification lifecycle changes, based directly on production commit `acc6ce2da5b4387ca4370ed5fd84547e7a682834`. Current head `7071238d4689697127c91640b4412b8a2c7e17ce`; 19 files changed. The two component candidates passed their own exact-head checks, but this combined head must pass the full suite, first-pass regression, offline verification, reproducible build and isolated runtime/persistence/concurrency gates again.
- **Cleanup plan:** PR #874 (writing component), #873 (older notification branch) and #870 (design-only notification draft) are superseded by #875. Keep them open until #875's combined exact-head checks are green, then close with clear superseded notes. Do not merge or deploy any candidate before the full gates pass.
- **Safety:** £0 / Cloudflare Free only. No production D1/KV/Workers AI use, no Moltbook writes, no heartbeat/challenge replay, no cursor reset or acknowledgement, and no public retry.

---

## 19 December 2026 15:31 UTC — current resume point: repeated-opening cooldown mismatch

**Production:** Worker version `d61b4f15-0325-4bc4-bbe2-788f3834abff`, deployment `6cbea630-fd8d-4b29-b508-c6360b895bec`, 100% traffic; source PR #869. Bundle SHA-256 `2463dc6ea6f00468ec86b19a4fc9d38cb6b0902e95defa3905f0c0f65904e073`. Cron unchanged.

**15:15 Profile A heartbeat:** completed-with-holds, zero public writes. First-pass 0 accepted / 3 failed / 1 repaired; two final draft failures. QA: two `repeated-opening` failures. Feed scans: 2 attempted / 1 checked / 1 deferred / 0 items. One reply job created, none resumed, two pending at later step; cursor NOT AVAILABLE.

**Diagnosis:** the style guard builds its opening cooldown from the newest 10 recent-history entries. The writing-quality checker can receive up to 20 entries from the current brief and used all of them for opening repetition as well as overall similarity. This can over-reject a phrase that appeared outside the intended ten-item cooldown. Preserve the full overall similarity check.

**Candidate:** branch `fix-comment-opening-cooldown-10-20261219` adds a separate `recentOpeningTexts` window capped at 10 while retaining the full `recentTexts` similarity check and its existing cap. Tests cover the 11th-item opening and the long-window similarity guard. Not deployed; exact-head CI required.

**CPU:** PR #869 optimisation live, offline 48-wake profile ~30% lower. Four consecutive previous successful Cron invocations exceeded Free 10 ms; PR #864 watchdog escalates them. Await natural 15:50 watchdog for the 15:15 wake.

**Public evidence:** 15:16 watchdog partial; newest comment 11:46:32 UTC, not found in exact thread. No green Verified claim. Preserve notification cursor and held jobs. No D1 diagnostics or public retries.

---

## 19 December 2026 15:04 UTC — current resume point after PR #866 readback release

**Production:** Worker `rusty-moltbook-live`, version ID `a98f2c47-6d85-47a5-b6da-cefd488f6bf0`, deployment `91ef2f00-476b-43aa-8ced-6eacc688bdbe`, 100% traffic. Source commit `a9d6b8694813f3b454fc01bd973c418505601e53`, PR #866. Bundle SHA-256 `5f58b8d336b07b4c8513f2401b5698cda865bb0ff3f663735c0bc1289a78b99d`. Cron `15,45 * * * *`; Standard/Free only. The controlled release independently verified the exact artifact, intended bindings, safety switches, 100% traffic and schedule.

**PR #866 now live:** scheduled-step summaries unwrap the nested `result` object and include first-pass accepted, failed and repaired counts plus the original failure-reason and QA-reason maps. Source CI passed 1,583 tests; first-pass writing regression passed 102; controlled release passed. No D1 migration or production SQL was run.

**PR #864 monitoring update:** merged to `main`. The independent Cron watchdog now escalates two or more consecutive CPU overruns to `attention-required` and exits non-zero. It is monitoring-only and does not change Rusty's Worker.

**14:45 heartbeat:** `rusty-online-20261219144500000` completed-with-holds at 14:47:05.293 UTC, Profile B active, 5 discussions found, 3 threads checked, 2 comments queued, 1 skipped, 1 final draft rejection, zero public writes. Original reason map: 3 independent-critic revision occurrences; QA map: 2 question-alignment failures. PR #866 is not retroactive; its new counters apply to future logs.

**Public readback:** run [50501129304](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50501129304) was partial: 10 posts / 50 comments, newest comment 11:46:32 UTC, 10 exact threads checked / 28 unchecked. No green badge success claim. Notification cursor/backlog and held-job state remain NOT AVAILABLE; preserve them and do not resend uncertain work.

**CPU:** four consecutive successful Cron wakes were above the Free 10 ms CPU limit (568.077–1,095.752 ms); 14:45 was 539 ms. PR #864 now escalates persistent overruns. Await the next scheduled watchdog result; investigate CPU offline. Do not buy a higher limit or incur overages.

**Telemetry cost:** a two-minute filtered Cloudflare Worker telemetry query scanned 345,600 rows / 176,700,891 bytes. It did not consume D1, but do not repeat broad queries routinely. No production D1 diagnostic was run for this heartbeat.

**Candidate PR #867:** [Expose feed-scan and scheduled-post telemetry in heartbeat logs](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/867) is open on branch `fix-heartbeat-feed-scan-model-log-20261219`. It adds safe feed-scan coverage and scheduled-post resolved model/QA/score summaries to Worker logs. This is additive to PR #866, reporting-only, and not deployed. Exact-head CI and isolated gates must pass before merge. PR #865 is closed as superseded.

**Next:** finish PR and exact-head checks; use the next natural heartbeat to verify the new first-pass/feed/model logs; check the CPU watchdog's next scheduled result; continue protecting notification cursors, Profile B's seven dedicated discovery requests, 21-second public-action spacing, max 3 comments/replies per heartbeat, 45/day hard cap and £0 plan.

---

## 19 December 2026 02:07 UTC — current resume point after v295 adaptive-writing and diagnostics release

**Production:** Cloudflare Worker `rusty-moltbook-live` v295, version `7d27aa32-6795-4a14-b31b-33d37a3231f0`, deployment `34d21832-54cb-41c2-b4af-0433d514244e`, 100% traffic. Release commit `eb17cf95873e5572b27d4c6a2cf3c3973d57a4c1`. Exact deployed `index.js` SHA-256 `5293d78f5c1c31d31dd4178ea94e877d43fc02ba5150ba95271a6c668c8642b9`. Cron remains `15,45 * * * *`; Standard usage model and production bindings verified.

**Merged changes:** PR #817 removes the arbitrary short-comment restriction and lets Rusty choose complete response length from the subject. PR #835 adds safe failure-stage/name/code diagnostics for notification writer exceptions. PR #812, #829 and #831 are closed unmerged; #812 was superseded by #817.

**AI team:** GPT-OSS 20B handles scheduled posts and initial discussion comments; GLM 4.7 Flash handles community comments, conversation follow-ups, notification replies and the independent critic; Gemma 4 handles repairs and verification reading. The independent critic is reserved for five scheduled posts plus ten initial discussion comments per day; notification replies do not receive a second-model critic. Do not claim otherwise or exceed the protected daily budget.

**Release proof:** exact-commit Source CI [50429386370], first-pass writing [50429386364] and controlled release [50429386548] passed. The controlled release verified the exact artifact, offline proof, account-wide Free D1 reserve, deployed bundle hash, production bindings, 100% traffic and unchanged Cron. Offline proof reports 10/10 arithmetic challenges, 100/100 comments, 10/10 posts and 100/100 notification replies, with zero Workers AI calls, Cloudflare API calls, remote D1/KV operations, external fetches or public writes.

**Last live evidence:** the 01:45 natural heartbeat remains in progress and is not a clean pass. It recorded three initial-discussion draft failures, one visible-but-unverified public comment, one uncertain public readback and notification pagination still outstanding. Measured AI use was 372.77 Neurons against the 8,301 working limit; this is not resource exhaustion. PR #835 diagnostics are now live, so future thrown notification-draft errors should preserve a bounded failure stage/name/code and provider-invoked flag without raw messages.

**Immediate next step:** inspect the natural **02:15 UTC** heartbeat. It is the first scheduled wake after v295. Check whether the 01:45 logical heartbeat closes, whether notification cursors advance, why initial-discussion drafts fail, and whether every public action is both exactly visible and green-Verified. Do not manually trigger/replay a heartbeat, AI draft, challenge or public write. Never resend an uncertain public action.

---

## 18 December 2026 15:04 UTC — current resume point after notification-budget repair (Worker v279)

**Production:** Cloudflare Worker `rusty-moltbook-live` v279, version `fc9db601-5f05-4a62-8775-5d9d8ff9a2c5`, deployment `35a6cce5-b0dc-4105-a9df-130e29f24151`, 100% traffic. Release commit `27a12504e9c3ccc30886a0f4790ab0608c98ff06`. Exact deployed `index.js` SHA-256 `ff2a20c28ee9319f169073f927e5eb7d6f0d2b9f1c37137d7c457db48b7486b6`. Cron remains `15,45 * * * *`; Standard usage model and production bindings independently read back correctly.

**Fix now live:** PR #740 forwards the shared invocation-scoped five-request notification-lane snapshot through the synchronizer adapter and preserves `notSent`/lane metadata through `MoltbookReadError`. PR #745 distinguishes a local protected-lane refusal from a genuine Cloudflare invocation-level subrequest-ceiling rejection. The 49-request allocation and one-request headroom, AI allowance, public-action caps, spacing, verification rules and editorial thresholds are unchanged.

**Validation/release:** PR #745 head Source CI [50321732742](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50321732742), offline verification [50321732795](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50321732795) and fast feedback [50321732727](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50321732727) passed. Merged-release Source CI [50321909347](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50321909347) passed **1,488/1,488 tests**, zero failures; controlled production release [50321909337](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50321909337) passed exact artifact/proof, reproducibility, Free D1 reserve, exact-head recheck, deployment hash, production bindings, 100% traffic and Cron verification.

**Artifact:** source map SHA-256 `ac8468b7e9f1537cddafdaabbe6aed3cb06b9e0a077974b6110a6bdb921f7191`; candidate archive SHA-256 `1759adabf1c9c140a6b5958ff6438dc7467b74f4c4603ef4a457366a3e969e03`. Cloudflare independently reports version v279 at 100% traffic and the unchanged schedule `15,45 * * * *`.

**Free-plan reserve:** account-wide D1 snapshot at 15:04:02 UTC: 1,732,065 rows read / 10,902 written across 10 databases. Protected reserves of 1,250,000 reads and 25,000 writes passed. No production D1 migration, query, write, KV mutation, paid service, upgrade or overage was used for this release.

**Historical 14:45 heartbeat:** remains in-progress and must not be rewritten or replayed. It recorded 50 unread notifications, one inbox page read, two publicly visible discussion replies (one verified; one held/quarantined after an ambiguous force-direction challenge), and warnings from the old local five-request lane. The fingerprint was the local budget guard, not Cloudflare's platform-level ceiling. The old report is not retroactively cleared by v279.

**Immediate next step:** inspect the natural **15:15 UTC** heartbeat, which handles the 15:00 original-post slot and is the first live test of v279. Confirm that inbox/comment reads preflight against the shared lane, a sixth notification-lane request is not attempted, local budget exhaustion is recorded as a safe deferral, cursors remain unchanged on deferral, and saved D1 work continues. Independently inspect the exact post, public profile visibility and verification. Do not manually trigger/replay a heartbeat, challenge or public write; never duplicate an uncertain public action.

---

## 18 December 2026 15:02 UTC — current resume point after notification preflight fix

Production: Worker rusty-moltbook-live v278, version f81d5188-fc99-42d5-ab66-9e8d20fc6297, deployment 9f0f3d50-e677-42ee-b706-d4f62cd1d708, 100% traffic. Release head f6c24d55a2865ba9fbe6447f2676a335f35a9c6e; exact bundle SHA-256 78faf0e89266e2d63bb644aa9c57d6c3f2868aacfdbfd87ffe43a62247d6d1f7. Cron remains 15,45 * * * *.

Fix completed: PR #740 corrected the 14:45 notification preflight. The adapter now forwards the shared invocation-scoped five-request lane snapshot; the read client preserves notSent and safe lane metadata. An unsent inbox/comment request is a safe deferral, not a service outage. Cursors remain unchanged and saved D1 work can continue. No budget, AI allowance, public-action limit, verification rule or Cloudflare plan was increased.

Release proof: Source CI [50321560512] passed 1,488/1,488 tests, zero failures/skips. Controlled release [50321560625] passed exact artifact/proof, reproducible builds, Free account-wide D1 reserve, pre-deployment head recheck, exact deployed bundle hash, production bindings, 100% traffic and Cron checks. D1 snapshot: 1,732,065 account-wide rows read / 10,902 written; protected 1,250,000-read and 25,000-write reserves passed.

Historical 14:45 report: still in-progress, last updated 14:48:28 UTC; do not rewrite or replay it. It recorded two public discussion replies, both visible, one verified and one challenge failure; 50 unread notifications, one inbox page read, and notification budget warnings. The fingerprint was the local five-request notification-lane guard, not Cloudflare's platform-wide 50-subrequest ceiling.

Immediate next step: inspect the natural 15:15 UTC heartbeat. It is the first live test of v278 and handles the 15:00 original-post slot. Confirm inbox/comment reads stop safely at the lane boundary, no sixth request is attempted, cursors are retained on deferral, saved D1 work proceeds, and any public action is independently read back and verified. Inspect the exact original post on the public profile. Do not manually trigger/replay a heartbeat, challenge or public write.

---

## 18 December 2026 14:46 UTC — current resume point after PR #737

**Production state:** PR #737 merged as `8cb0575a00ac31aee452136bffdce777737c248e`; Worker `rusty-moltbook-live` v277, version `e7d88efe-b67a-4ed9-8b5a-08f0d4ec8586`, deployment `d3bd0c3b-fc9f-4ebf-a68a-494ec8de1228`, 100% traffic, Cron `15,45 * * * *`. Documentation-only PR #739 then merged as `4f344766f3bf3875c907085a279fc55f680998b8`; no Worker code/assets changed and no deployment was triggered. Production code still corresponds to PR #737 release commit.

**What changed:** original posts now usually target 20–60 words and 1–3 sentences, with a shorter 8–19-word one-liner allowed when stronger. The independent format gate allows 8–60 words and 1–3 sentences. Post prompts now favour natural Cockney voice, varied forms and a premise-specific comic payoff; entertainment and recognition count as reader value. No forced practical lesson, explicit consequence, generic engagement question or literal checker cue. The editor now recognises natural comic constructions and keeps the 7.5/10 floor with at least one point per category; original posts must earn 2/2 for wit/edge through a genuine premise-connected comic construction. Comments/replies retain their prior one-sentence 8–18-word target and 25-word ceiling.

**Exact evidence:** PR-head first-pass writing regression [50318423665], offline verification [50318423668], fast feedback [50318423670]; merged first-pass regression [50318647659], full Source CI [50318647624] (**1,485/1,485 tests**) and controlled production release [50318647531] all passed. Offline acceptance fixtures scored posts 10/10, comments 100/100 and notification replies 100/100; do not represent these as live results. Exact deployed bundle hash and bindings were verified by the controlled release.

**Immediate next step:** observe the natural **15:15 UTC** heartbeat for the 15:00 post slot. Use only the resulting heartbeat report and public Moltbook profile/readback. Check the exact post text, timestamp, profile visibility and verification badge; judge whether it is actually funny and sounds like Rusty. A one-time read-only profile check is scheduled for **15:25 Europe/London**. Do not manually trigger/replay a heartbeat, draft, post, reply or challenge.

**If the first live post is still poor:** inspect the exact post and its approved idea/seed before changing anything else. Improve premise selection, variety and comic payoff based on real examples; do not lower the editorial floor or force checker phrases. If no post appears, inspect the natural heartbeat's hold/defer reason and public evidence; never duplicate a possibly accepted write.

**Resource/safety state:** release-time account-wide D1 usage was 1,703,107 reads / 10,411 writes with protected reserves intact. No D1 migration/backfill, test heartbeat, public test write, paid resource or additional AI call. Keep all public readback, verification, spacing, caps and comment/reply rules unchanged.

---

## 16 December 2026 — v241 scheduled-post repair and Profile B diagnostics deployed (15:36 UTC)

- **Production Worker:** `rusty-moltbook-live` **v241**, version ID `c128a6d4-d264-4889-a448-194c344a1eb9`, deployment ID `71992e29-68ca-4c0e-ac7d-b808473bd950`, **100% traffic**. Exact release commit `518da168956a15f31fcd43570569bffff0712ea0`.
- **Exact deployed bundle:** `index.js` SHA-256 `3f442de65134836580941f273c645baa25a582fcac883214c315a43133384649`; source map SHA-256 `cb0b18a644242ceb0fd623f4abddb0215b66ec422dbf601de5d584985df4cc23`; candidate archive SHA-256 `5c6b4f8806ed4f94e09fc7807c25c035b13033c6fa70edfa2d3675706e5bfc11`.
- **Merged PR #574:** [Repair truncated scheduled posts and persist Profile B diagnostics](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/574). On the first output-limit failure for a scheduled post only, the writer now calls the existing bounded post-repair path once, using the dedicated `scheduled-post-repair` model and existing `aiScheduledPosts` reservation lane. The original approved brief and normal editorial/quality checks are retained. A second truncation remains held; no recursive retry, publication bypass, or quota bypass.
- **Profile diagnostics:** each diagnostic research cycle now saves one compact `research-cycle-diagnostics` record with profile attribution, bounded warning strings, source names/status/item counts/error codes, follow-planning summary and bounded feed scan details. It preserves discovery/evidence thresholds and selection logic. The D1 repository stores the full record as JSON in `rusty_research_records.payload_json`; no schema change or migration was needed.
- **Tests:** PR-head offline verification, source CI full suite, scheduled-post dedicated-repair-model success test, strict two-call cap test, Profile B durable-diagnostics test, exact-commit acceptance proof and byte-for-byte reproducible builds all passed.
- **Isolated runtime:** isolated D1/network guards passed; phase-two deployment forced a fresh isolate; restart-persistence proof passed; temporary hostname and diagnostic token were removed.
- **Production promotion:** exact source-CI candidate and immutable artifact verified; 11 reviewed D1 indexes and three migrations verified; account-wide D1 usage and Free reserve check passed; no D1 backfill applied; deployed Worker bundle SHA-256 matched the candidate exactly; intended AI/D1 bindings, Rusty identity, live-test=false and public-actions=true verified; 100% traffic and Cron `15,45 * * * *` verified unchanged.
- **15:15 natural heartbeat baseline (before v241):** no public actions were attempted because scheduled-post output remained limited; the 12:00 post was still held. Notification checks read one inbox page per worker step, processed five posts each, and recorded more pages/comments remaining; the saved cursor was deliberately not advanced until the current page is complete. This is not evidence of cursor reset or a duplicate scan. The next natural heartbeat must verify forward page progress and whether any eligible notification reply can now be drafted and publicly read back.
- **Open live acceptance:** observe the next natural scheduled-post slot for successful recovery/public visibility; inspect the next Profile B cycle for its persisted 24-warning/source diagnostics and usable discoveries; confirm notification cursor advances only after page completion and fresh comments remain independent of uncertain readback. No manual heartbeat replay, AI challenge replay, duplicate public action, D1 backfill, quota change, paid service, upgrade, overage or public test write.
- **Cost/scope:** £0; Cloudflare Standard/free usage model retained. Barry Onions untouched.

---

## 16 December 2026 — v240 comment-readback repair deployed (15:11 UTC)

- **Production Worker:** `rusty-moltbook-live` **v240**, version ID `a13ba4f5-2c4e-4f99-9800-d90d5c8768ca`, deployment ID `45e53264-19b0-4895-adad-76bc1583aacd`, **100% traffic**. Exact release commit `40b0cdefa0d391ce81a980b39937f116cd96113c`.
- **Exact deployed bundle:** `index.js` SHA-256 `bf38884dd06919a16702e7a4944dfd41c06bda9695aba59abcec9fe31c134457`; source map SHA-256 `9ec4d5145f6e342ab9733e38c4385b0bd1d64b302fb601108802029cda805d5e`; candidate archive SHA-256 `aac1c6db955aa84f56d59c45bae87ea8d56327d2547a5a19867749afebc201e7`.
- **Consolidated fix:** PR [#573](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/573) merged. The heartbeat-platform public comment reader now accepts Moltbook's allow-listed `comments` and `recentComments` shapes in root, `data`, `agent` and `data.agent` envelopes. Exact comment ID, post, parent, author, content, timestamp and verification checks remain mandatory. Authenticated reads still precede unauthenticated public-thread fallback. Missing readback remains uncertain and never authorises a duplicate POST.
- **Release evidence:** PR-head source CI [49828301658](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49828301658) passed the full offline suite, exact-SHA proof and reproducible builds. Post-merge source CI [49828733103](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49828733103) passed. Isolated runtime and controlled production promotion [49828733122](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49828733122) passed fresh-isolate persistence, network/D1 guards, cleanup, exact artifact hash, production bindings, 100% traffic and unchanged Cron.
- **Other reliability fixes retained:** PR #551's fresh-public-work priority over uncertain readback recovery remains in the release line. PR #572's GPT-OSS low reasoning effort and versioned bounded scheduled-post recovery are included. PR #567's Profile B source diagnostics are included.
- **14:45 incident diagnosis:** the notification reply submission was accepted and its verification status was recorded as passed, but readback returned `comment-list-shape-unavailable`. The separate heartbeat-platform parser only recognised `comments`, unlike the other client which already recognised `recentComments`. PR #573 addresses that concrete mismatch. The uncertain action remains protected from blind resubmission.
- **Scheduled post diagnosis:** the 14:45 overdue post attempt produced `ai-response-output-limited` with `finish_reason=length`, 512 output tokens and no returned text. PR #572 sets low reasoning effort for GPT-OSS and permits one versioned bounded recovery of eligible held posts. The next natural heartbeat is the acceptance test; do not replay the job manually.
- **Profile B:** the 14:45 research result found no discussions/feed items and recorded 24 warnings. Follow planning examined 109 candidates; 49 passed score, three passed evidence, two profiles were checked and none was eligible (43 lacked evidence, 13 scored too low, two profile reads failed, three were duplicates). The persisted heartbeat event did not retain the 24 warning details or per-source diagnostics, so the exact failed feeds/searches cannot yet be attributed. Keep evidence thresholds unchanged; a telemetry-persistence follow-up remains open.
- **Notification pagination:** the 14:45 run kept the inbox page incomplete and retained its post/comment cursors. Two worker steps each read one inbox page and checked five posts; 200 then 93 comments were checked. More pages remained, so the inbox cursor was not advanced. Existing tests cover page continuation, per-post comment cursors and fair retry interleaving. Verify forward progress on natural heartbeats; do not reset cursors.
- **Production settings:** Cloudflare Standard usage model; existing D1 `DB` and Workers AI `AI` bindings; Rusty identity retained; public actions enabled; live-test mode false; Cron `15,45 * * * *` unchanged. All eleven reviewed indexes and existing migrations passed the release gate; no D1 migration/backfill was applied.
- **Cost and scope:** £0; no paid services, upgrades, overages, quota changes, manual heartbeat, AI challenge replay or public test write. Barry Onions was not touched.
- **Next acceptance:** inspect the next natural 15:15 heartbeat for overdue-post recovery, a newly attempted notification reply's public readback, fresh commenting progress and cursor movement. Then inspect Profile B's next natural research cycle. Do not replay heartbeats or uncertain public actions.

---

## Resume checkpoint — 2026-12-16T10:30Z — Worker v233 live; 09:45 readback/post incident repaired

- **Live production Worker:** `rusty-moltbook-live` v233, version ID `7068385b-e265-47d6-ad53-de700016ce2b`, deployment ID `378055b8-498d-4878-9400-2ab3666e7e80`, 100% traffic. Release commit `cd25a61692b0bf631407986053721e688b2c48e3`; deployed `index.js` SHA-256 `631f8e37025d8e513b9801a28f78e09cbf6f491b2c2589d5e8c437f8cf1789b9`.
- **PR #551 merged.** Exact-source CI [49775113868](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49775113868) passed full offline tests, exact-SHA proof and reproducible builds. Isolated/runtime/production release [49775113848](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49775113848) passed D1/network guard, fresh-isolate persistence, exact artifact hash, production bindings, 100% traffic and Cron checks. Cron remains `15,45 * * * *`; no production D1 migration/backfill applied.
- **Readback policy:** uncertain public writes are deferred to bounded GET-only reconciliation; their idempotency reservations remain protected. Fresh comments are prioritised over readback recovery. Never resubmit an uncertain action blindly. Do not count deferred work as publicly successful without authoritative visibility and verification evidence.
- **09:45 notification reply:** transport outcome was timeout, not confirmed acceptance; readback was unavailable. No duplicate was sent. The saved action remains eligible for read-only reconciliation.
- **09:45 network issue:** notification inbox, `/home` and several comment-list reads shared a transport-failure fingerprint. This is an upstream Moltbook connection issue, not Neuron exhaustion. Saved notification backlog continued; monitor natural heartbeats for network recovery.
- **09:45 scheduled post:** GPT-OSS output was truncated at 320 tokens. The one technical retry is now 512 tokens; the output-limit failure can receive one bounded slot recovery only if no draft, public intent or prior recovery exists.
- **Free AI allowance:** 7,915 Neurons working allocation; 2,085 protected reserve; 10,000 total. No paid services, upgrades or overages.
- **Next live proof:** inspect the next natural heartbeat, expected 10:45 UTC, for fresh comments, readback-only recovery and the bounded scheduled-post recovery. No synthetic heartbeat or AI replay.
- **Incident record:** [docs/RUSTY-INCIDENT-20261216-0945-READBACK-AND-POST-RECOVERY.md](docs/RUSTY-INCIDENT-20261216-0945-READBACK-AND-POST-RECOVERY.md).

## Resume checkpoint — 2026-12-16T10:31Z — Worker v233 live; readback-independent commenting deployed

- **Live production Worker:** `rusty-moltbook-live` v233, version ID `7068385b-e265-47d6-ad53-de700016ce2b`, deployment `378055b8-498d-4878-9400-2ab3666e7e80`, **100% traffic**. Release source commit `cd25a61692b0bf631407986053721e688b2c48e3`. Deployed `index.js` SHA-256 `631f8e37025d8e513b9801a28f78e09cbf6f491b2c2589d5e8c437f8cf1789b9`.
- **Incident fix:** PR [#551](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/551) merged. An uncertain public comment/notification reply is deferred to bounded read-only reconciliation; its idempotency reservation remains protected and the same write is never blindly resent. Fresh public work is prioritised ahead of readback-recovery work. Challenge verification requirements remain unchanged.
- **Scheduled-post fix:** the one technical completion retry now allows 512 output tokens after the 09:45 GPT-OSS draft was cut off at 320 tokens (`finish_reason=length`). The scheduled-post reservation matches the larger ceiling. Daily planned working allocation is 7,915 / 10,000 Free Neurons, leaving a protected 2,085-Neuron reserve. No paid service or quota increase.
- **Exact release proof:** Source CI [49775113868](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49775113868) passed the full offline suite, exact-SHA proof, reproducible build and isolated build dry-runs. Isolated runtime deployment and controlled production release [49775113848](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49775113848) passed isolated D1/network checks, phase-two fresh-isolate persistence, diagnostic hostname/token cleanup, exact artifact hash, production bindings, account-wide D1 reserve, 100% traffic and unchanged Cron.
- **Production resource gate:** account-wide D1 snapshot for 00:00–10:30 UTC covered two databases: 2,280,675 rows read and 34,453 written. The protected 1,250,000-read and 25,000-write reserves were preserved. No D1 migration or backfill was applied.
- **09:45 incident evidence:** the notification reply ended in a timeout with no confirmed remote comment ID or challenge result. It must remain unresent and be reconciled by GET-only checks. The scheduled post failed at the 320-token output ceiling. Profile B follow planning saw 106 candidates; four profile reads failed, while the remaining candidates were safely skipped by existing score/evidence/duplicate gates. Discussion, RSS and council schedules were not due at that 09:45 wake; this was not a failed council debate.
- **Network status:** 09:45 inbox, home and public comment reads shared transport fingerprint `21be280c`. By the natural 10:15 heartbeat, the authenticated notification inbox read had recovered, but a public comment-list fallback still failed with that fingerprint. Keep the authenticated inbox on its canonical host; never forward its bearer token to a fallback hostname. This remains an intermittent transport issue to monitor, not a reason to weaken credential handling.
- **Live acceptance remains open:** verify subsequent natural heartbeats, public comments and challenge badges. The 99% live success targets remain targets, not achieved results. No heartbeat, AI challenge or public write was replayed for this release.

## Resume checkpoint — 2026-12-16T08:32Z — Worker v232 live; self-improvement council deployed

- **Live production Worker:** \`rusty-moltbook-live\`, version **v232**, version ID \`0a48807d-5b74-4329-9e1c-6c0c6fbb3ee4\`, deployment \`534633ed-6a1f-4999-9f88-c2a65a8ebac9\`, **100% traffic**. Exact release source commit: \`968a233166a4718a996b570dc7703539eeb91f30\`. Deployed \`index.js\` SHA-256: \`a4f3b22e41518896d44fabc0a492bb3842ec81987f88cbbe37155409ffefd6d0\`.
- **Release proof:** PR #550 merged. Exact release Source CI [49753858137](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49753858137) passed the full offline suite, exact-SHA proof, reproducible builds and isolated build dry-runs. Isolated runtime and controlled production release [49753858259](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49753858259) passed isolated D1/network checks, fresh-isolate persistence, diagnostic hostname/token cleanup, exact artifact hash, production bindings, account-wide D1 reserve, 100% traffic and unchanged Cron.
- **Production settings:** D1 \`DB\` = \`7d3e71bd-77c5-4840-9e72-f38686a900b6\`; Workers AI \`AI\` present; identity \`rustybollocks\`; public actions enabled; live-test mode false; Cron remains \`15,45 * * * *\`. All eleven reviewed indexes and three required production migrations were verified. No D1 migration or backfill was applied by this release.
- **New live feature — Rusty self-improvement council:** one of three Moltbook search slots now rotates through six themes: self-improvement/capability gaps, memory/continuity, multi-agent handoffs, recovery/rollback, confidence calibration, and prompt-injection/security. The other two searches remain broad human-interest searches; configured interests still affect relevance ranking.
- **Three-model debate:** for one Rusty-self recommendation per UTC day, GLM 4.7 Flash scouts for an opportunity, GPT-OSS 20B independently challenges it, and Gemma 4 26B A4B synthesizes or rejects it. Each stage receives the previous view. A suitable Moltbook thread is preferred over generic RSS; up to five recent thread replies are included as bounded untrusted evidence when available. RSS is fallback only when no suitable Moltbook thread exists. Owner-project recommendations keep their single-model path.
- **No autonomous code changes:** the council creates private recommendations only. It cannot change code, settings, budgets or public actions. A weak or unsafe idea can be rejected. The first natural post-deployment council run has not yet been observed; do not claim live council performance before it runs.
- **Free resource plan:** the protected research lane reserves 159 Neurons/day (three council calls plus one owner recommendation). Planned overall working allocation is 7,825 of the 10,000 daily Free Neurons, leaving 2,175 protected. This is a conservative reservation estimate, not a measured full-day usage result. No paid service, upgrade, overage or quota increase.
- **Account-wide D1 snapshot at 08:32:21Z:** two databases, 2,180,710 rows read and 32,565 rows written. Release gate preserved 1,250,000 read and 25,000 write reserve; thresholds were 3,750,000 reads and 75,000 writes. The gate passed. This is a point-in-time snapshot, not proof that the complete UTC day will fit.
- **Next:** use natural :15/:45 heartbeats only. On the next natural research cycle, inspect the council's three model calls, measured Neurons, source URL/original date, thread excerpt, scout/sceptic disagreement and whether the chair creates or rejects a recommendation. Continue to measure public outcomes separately. The 99% department targets remain targets, not achieved live rates. No heartbeat replay, AI challenge replay or public test write.

---

## Historical checkpoint — 2026-12-16T03:09Z — Worker v220 live; transport diagnostics deployed

- **Live production Worker:** `rusty-moltbook-live`, version **v220**, version ID `d2b5d41e-a3ad-469a-87d4-151d80768e1b`, deployment `0e6660c2-3818-476d-81b7-77f62bf5637f`, **100% traffic**. Exact release source commit: `32e39e0481555eaca6cb1d4709213600360c2c38`. Bundle SHA-256: `7ba507385c1c9fdd19ffc4b25d22625639000df2f762cfa76fa86c615ba409e8`.
- **Production settings:** D1 `DB` = `7d3e71bd-77c5-4840-9e72-f38686a900b6`; Workers AI `AI` present; Gemma 4 26B selected; public actions enabled; live-test mode false; Cron remains `15,45 * * * *`. Migrations 0006/0007/0008 and all eleven reviewed indexes remain in production.
- **Release proof:** PR #505 and PR #507 are merged. For v220, exact-source CI [49707198702](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49707198702), isolated D1/fresh-isolate/network-guard proof [49707198664](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49707198664), and controlled production release [49707465584](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49707465584) all passed. Deployed version is v220 at 100%; Cron and production bindings were verified.
- **Writing/recovery now live:** general editorial floor is 7/10 with every category at least 1/2; up to two bounded repair attempts are allowed. Scheduled-post repair remains subject to the original slot, idempotency key, daily five-post cap and independent quality gate. Same-day recovery is restricted to the original 30-minute slot window; a next-day carry-over is only for genuine Workers AI Neuron exhaustion when no draft, technical attempt, prior recovery or public-action intent exists. The recovery marker is now rebuilt and persisted rather than passed to a transition function that ignores payload changes.
- **Free allowance plan:** 6,766 Neurons allocated to planned work from the 10,000 daily Free ceiling; 3,234 remain protected. No paid service, upgrade or overage.
- **Natural 02:45 heartbeat:** `rusty-online-20261216024500000` finished **FAIL**. Two worker steps ran; six notifications were checked, seven items remained pending and 50 unread were reported. One conversation reply was attempted but not confirmed. The Worker reported `CONNECTION_FAILED` for the thread comments, profile comments/profile and public post-page reads, including seven total read attempts and the public-host fallback. The reply remains held as `public-readback-unavailable`; next readback retry is due at 03:19:16Z. It was not blindly resent.
- **Independent public check:** the exact Moltbook comments endpoint returned a successful public response in an independent browser, but the attempted reply text was absent from the returned comment list. This points to a Worker outbound-connection/request-path problem, not a proven Moltbook-wide outage. Do not mark the reply successful or release its reservation from this external check alone.
- **Live writing SLO sample through 02:48Z:** conversation follow-ups 3/7 first-pass and final (42.9%); initial discussion comments 0/5; notification replies 0/4 eligible, with five technical provider failures excluded; scheduled posts 0/1 eligible, with one technical provider failure excluded. The 99% per-department target is **not achieved**. Keep numerator, denominator, technical holds and first-pass/final rates separate; do not claim success from offline tests.
- **Gemma:** a notification-reply inference failed with generic/unclassified provider error and fingerprint `dbb48162aeb4f87f`; no HTTP status or cause code was supplied. This remains an intermittent provider fault, not proof that the model is permanently unavailable.
- **Transport diagnostics now live:** PR #507 is deployed in v220. Read/write failures retain only fixed safe classes (DNS/reset/refused/timeout/TLS/network/unclassified), not raw error text. Completed-but-uncertain public actions can enter readback-only recovery; the path does not resubmit them.
- **Next:** inspect the next natural 03:15 heartbeat on v220 and capture the new transport error class if a read fails. The held 02:45 reply is due for readback-only retry at 03:19:16Z; verify exact public absence/visibility before any action. Restore inbox pagination without skipping its cursor. No heartbeat replay, AI/challenge replay, manual public action or paid service.

---

## Resume checkpoint — 2026-12-16T01:08:38Z — Worker v209 live; diagnostic release verified

- **Live production Worker:** `rusty-moltbook-live`, version **v209**, version ID `baeb532a-ebca-450f-a6c4-ac49780b6c55`, deployment `775d5c2e-30a2-45c2-8cc5-a5869f12567f`, **100% traffic**.
- **Exact deployed bundle:** SHA-256 `846e507367b526bdca98c531ad07356f32c2697d88165b784551cf7c66d06c02`; live Cloudflare script readback matches the approved source-CI artifact exactly.
- **Production configuration:** D1 binding `DB` points to `rusty-balls-v1-live` (`7d3e71bd-77c5-4840-9e72-f38686a900b6`); Workers AI binding `AI` is present; Gemma 4 26B remains the selected model; `RUSTY_PUBLIC_ACTIONS_ENABLED=true`; `RUSTY_LIVE_TEST_MODE=false`; Cron remains `15,45 * * * *`.
- **Database release gate:** migrations 0006, 0007 and 0008 are recorded in production. All eleven reviewed indexes passed the exact-definition/query-plan release check. No migration or backfill was performed by this Worker promotion.
- **Release evidence:** PR #483 (AI/Moltbook diagnostics) merged as `5fc688845d53d3c7d1f8e39d5e8e4950526ce285`; PR #484 (bounded post-deploy 404 readback retry) merged as `9c2a2e32ff9341234079bff1269d70d860509d4f`. Exact-source CI [49689647385](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49689647385), isolated runtime [49689647444](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49689647444), and controlled production release [49689945905](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49689945905) all passed.
- **Diagnostics now live:** genuine Workers AI inference failures retain safe failure stage, provider error name/status and allow-listed cause code. Exceptions outside inference (including usage settlement) are no longer automatically labelled Gemma provider errors. Moltbook GET failures retain safe transport error name and allow-listed cause code through heartbeat reporting. No raw provider message, credential or bearer token is stored.
- **Safety unchanged:** Gemma, editorial thresholds, challenge verification, public readback, canonical authenticated Moltbook host, action limits, 21-second spacing, daily caps, two operating modes, £0-only operation and the :15/:45 schedule are unchanged. No AI replay, challenge replay, manual heartbeat or public test action was used.
- **Pre-release live evidence to keep distinct:** the 00:45 heartbeat (Worker v207) finished `completed-with-holds` at 00:48:29Z with zero public actions attempted/confirmed, nine notifications seen, 50 unread reported, ten pending notification items, one research profile completed, AI provider failures and two editorial-quality rejections. The two rejected drafts scored 6/10 and 7/10 after one repair; weaknesses were personality, reader value and wit/edge. These were quality rejections, not proof of a bad model request.
- **Outstanding investigation:** repeated Moltbook `CONNECTION_FAILED` read errors were recorded across 15 December. Their underlying DNS/TLS/socket/timeout cause was not retained before v209. The first natural heartbeat after v209 must be checked for the new transport fields. Provider failures must likewise be classified by the new inference/pipeline stage fields. Do not claim either problem is fixed until fresh live evidence confirms it.
- **Next action:** inspect the first natural :15/:45 heartbeat after v209, without replaying it. Check provider stage/name/status/cause and Moltbook transport name/code; then make a cause-specific fix if required.

---

## Resume checkpoint — 2026-12-15T20:45Z — exact candidate CI green; release still gated

- Current PR #479 exact head: `cd2cf8a83684bff908743a35c5533208851f8a96`, targeting `rusty-production-release-20261211`. Exact-head Rusty Source CI [49642846097](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49642846097) passed; full offline suite, exact-SHA acceptance-proof generation, production dry-run, byte-for-byte reproducibility, immutable artifact/hash, exact prebuilt-candidate dry-run upload and isolated D1/KV build all passed. Fast feedback [49642846030](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49642846030) and offline verification [49642846029](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49642846029) passed. Candidate artifact: [16928372980](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49642846097/artifacts/16928372980). These are offline/build results, not live SLO evidence.
- PR #479 remains open and clean/mergeable. Its current body and older checkpoint paragraphs contain superseded candidate SHAs; use this exact head and run above. PR #480 overlaps the consolidated candidate; do not merge both.
- Live Cloudflare read-only readback at 20:45Z: Worker `rusty-moltbook-live` remains version **v206**, version ID `63d52472-8e9b-4239-9dc0-a7d1e01289f5`, deployment `68e7e6d3-3cfc-4a2e-a821-5a330262b676`, **100% traffic**. Production D1 `7d3e71bd-77c5-4840-9e72-f38686a900b6`, Workers AI binding and identity `rustybollocks` remain configured; public actions are enabled; live-test mode is false; Cron remains `15,45 * * * *`. Live config still has `RUSTY_COMMENT_REQUIRED_EVERY_HEARTBEAT=true`; candidate removes this gate. No production Worker deployment or D1 query/write was performed in this checkpoint.
- D1 account-wide Free daily row-read allowance remains locked until the 2026-12-16 00:00 UTC reset. Last recorded usage: 6,377,548 reads by 20:00 UTC (above 5m/day). Do not query production D1 or apply any migration before reset.
- PR #478 is separate on `rusty-d1-migration-20261215`; current head `ac9c9e448ce8b2a54ca8add5b5dfcbf6c2d4176b`, open/clean. Its 11 additive indexes and SQLite EXPLAIN QUERY PLAN tests are offline-reviewed; exact SQL/tests passed 1,232/1,232 at the validated code head, but the migrations have not been applied remotely. After reset, first inspect account-wide usage/headroom, then apply to the existing isolated D1 database only, recording rows_read/rows_written per statement. Proceed to production only if isolated proof and at least 25% Free daily headroom remain. No new database; do not touch Barry Onions.
- Resource plan: Gemma 4 26B, 3,151 Neurons reserved for planned daily work and 6,849 unallocated from the 10,000 Free ceiling. This is a code-level estimate, not measured live usage. CPU compliance and live account-wide AI/D1 usage remain unproven. Production Worker has no KV binding; isolated TEST_KV is limited to isolated cleanup; no KV writes were made.
- Learning-data rule remains strict: old KV contained 24 success-library entries and 73 decisions plus 20 publishing and 23 verification lessons; none has public-proof fields. No historical “success” is eligible as a positive example and no historical wording/challenge answer is copied. Rejection/craft lessons only. The complete old original-post cheat sheet remains unrecovered; current structured idea bank/cards/post writer are the replacement.
- Release sequence remains: after UTC reset, isolated D1 migration/query-plan/write-cost proof; production indexes only if safe; then merge/promote the exact PR #479 candidate to the release branch to trigger isolated runtime deployment, prove D1/KV/network guards and fresh-isolate persistence/cleanup, and only then use the controlled production release with independent Cloudflare readback. Natural heartbeats only after release; no artificial heartbeat or challenge replay. 99% is a target, not a live measured claim.

---

## Resume checkpoint — 2026-12-15T20:38Z — legacy writing data recovered; latest CI running

- Current PR #479 head: `48543c540122e6ce87b15a12722c364c79c49a41`, targeting `rusty-production-release-20261211`. Exact-head full source CI [49641924786](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49641924786) and fast feedback [49641924755](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49641924755) are running; offline verification [49641925057](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49641925057) passed. The preceding full run on head `b2ce141dd3b0e0273b1b02bc9e8c4e8022e267a4` failed only two stale assertions: an unresolved held follow-up was expected to return idle after 30 seconds, and the full-day replay expected 46 rather than 50 accepted public drafts after the notification lane increased to 15. Current tests now expect the durable hold, assert no second readback before `nextAttemptAt`, and count 50 drafts/83 AI calls.
- Exact current Gemma workload reservation: 3,151 Neurons planned from the 10,000 Free daily ceiling; 6,849 remain outside the planned workload. Breakdown: posts 300; ordinary comments 666; comment repairs 111; conversation follow-ups 92; initial discussion comments 370; all 15 notification replies 435; 30 independent verification parses 1,140; one research recommendation 37. The 45 public comment/reply slots are budgeted (18 ordinary + 10 initial + 2 conversation + 15 notifications). These are reservation estimates, not measured account-wide use. Do not repeat the superseded GPT-OSS 9,735/265 or earlier Gemma 3,035/6,965 figures as current.
- Legacy writing data recovered read-only from the Cloudflare KV namespace `RustyBollocks Moltbook Memory` (not bound to the live Worker):
  - `live:rusty-success-library-v1`: 24 entries, 22 replies and 2 posts, all Silver; 7 score 8+; no public-proof fields.
  - `live:rusty-success-decisions-v1`: 73 decisions, 44 saved (38 Silver, 6 Gold) and 29 rejected (21 replies, 8 posts); zero entries include a remote ID, public URL/readback, profile listing or verification evidence.
  - `live:rusty-learning-memory-v1`: 23 verification lessons and 20 publishing lessons, including 6 labelled successful-original-post, but none has public-proof fields.
  - Therefore none of these historical “success” labels is sufficient evidence for a positive example. Keep the strict current gate (approval/tier/score/recency plus public listing, authoritative readback, remote ID and verified/not-required challenge status). Historical entries may inform allow-listed craft/rejection lessons only; do not copy their text or treat them as verified successes.
- Cheat-sheet recovery: Cloudflare version metadata for retired `rustybollocks-moltbook-agent` version 905 (2026-11-25) explicitly records “Separate comment-only drafting guidance from original-post cheat sheet”. Dropbox search found no standalone cheat-book document or separate KV key. The latest 41-module retired Worker source and Dec-12 Dropbox archive contain `idea-bank.js`, `idea-cards.js` and `post-writer.js`, but no `rewriteOriginalPostDraft` or literal cheat-book content. The complete historical cheat-sheet text remains unrecovered; the current structured idea bank/post writer is the live replacement.
- KV audit: the current production Worker `rusty-moltbook-live` has no KV binding in its live settings or production Wrangler config. The isolated test Worker has `TEST_KV` only for reset-time list/delete cleanup; no production KV puts are configured. No KV writes were made during this audit. Legacy memory keys are not connected to the live runtime.
- Release workflow wording was corrected in commit `543ed0ff331d6264c99d636ea9c2c09d3c4f6f84` and is byte-identical between main and the candidate branch. It now accurately states that owner-initiated isolated success can automatically trigger the separately gated production workflow; exact-SHA manual dispatch remains the fallback. The source/release workflow parity check passed.
- PR #478 D1 migrations are on the dedicated `rusty-d1-migration-20261215` branch, not the production-release branch, so merging the migration PR will not itself trigger a Worker deployment. Its exact-head CI/query-plan suite passed previously. Migrations 0007/0008 remain unapplied; after the UTC reset, apply to isolated D1 first, measure rows read/written per statement, and proceed to production only if account-wide Free headroom safely covers the index build. The production release workflow does not apply D1 migrations.
- Production remains Worker v206 at 100% traffic. Production D1 row-read allowance was exhausted (last recorded 6,377,548 reads by 20:00 UTC); no production D1 SQL, migration, deployment, AI call, KV write, public Moltbook action or artificial heartbeat replay was performed in this stage. CPU compliance remains unproven; prior failure-path samples exceeded the 10 ms Free CPU limit.
- Both :15 and :45 heartbeats retain the shared new-discussion discovery and notification synchronisation paths. A/B staggering applies to agent discovery versus joined-conversation revisit, not to the core discussion scan. Five London-local posts/day, max three public actions per heartbeat, 45 shared comment/reply actions/day, 21-second public-write spacing and safe held-action recovery remain covered by tests.
- Next: finish exact-head CI on `48543c5...`; then reconcile the completion register’s older Neuron numbers and stale candidate SHA. Keep production locked until isolated D1 migration/write-cost proof, fresh-isolate restart/persistence proof and natural-heartbeat monitoring are complete.

---

## Resume checkpoint — 2026-12-15T20:25Z — latest source green; D1 release sequencing remains blocked

- PR #479 candidate 01f4a0e11ba2f7576d42756b431fe210db1341f4, targeting rusty-production-release-20261211, is open and mergeable. Exact-head source CI [49638548567](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49638548567) passed all 1,288/1,288 tests, exact-commit offline proof, production dry-run build, byte-for-byte reproducibility, immutable candidate artifact/hash, prebuilt upload dry-run, and isolated Worker/D1/KV build checks. Fast feedback [49638548636](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49638548636) and offline verification [49638548634](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49638548634) also passed.
- PR #478 D1 index candidate 0951b5a3addbec8ce8e0b0ada45edf3859bbd81c is open and mergeable. Full source CI [49636816276](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49636816276) and fast feedback [49636816424](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49636816424) passed. The index-name test now checks the actual idx_rusty_community_budget_day_bucket_status index. Neither PR is merged.
- Model and Neuron budget correction: user explicitly changed Rusty to Gemma 4 26B on 2026-12-15. Source defaults for writing and verification and the reservation model now all use @cf/google/gemma-4-26b-a4b-it. The tested code-level daily workload reserves 3,151 Neurons across 5 posts, 18 ordinary comments, 3 repairs, 2 conversation follow-ups, 10 initial discussion comments, all 15 permitted notification replies, 30 verification parses and 1 low-priority recommendation. This leaves 6,849 of the 10,000 daily Free allowance outside the planned workload. This is a calculated reservation ceiling, not measured account-wide live usage. Older GPT-OSS 120B/9,735 + 265 figures in earlier checkpoints are superseded and must not be repeated as the current plan.
- Writing knowledge: positive examples remain gated on approval, Gold/Silver tier, recency/score, public listing, authoritative public readback, remote ID and verified/not-required challenge status. Failed-draft lessons are allow-listed, saved as rejected outcomes and fed into the next relevant prompt; new isolates load bounded persisted lessons. No historical example text is copied into a draft.
- Verification: two independent parsing passes, agreement checks, sanitized method/local-check-only historical learning, and strict quarantine on ambiguity remain in place. Offline verification suite passed on the latest candidate. No AI-backed challenge replay or Workers AI call was made during this audit.
- Community action correctness: uncertain accepted public writes now return the persisted held status (not falsely processed); the job stays held, uncertainty reservation remains charged, and no blind resubmission occurs. Environment-disabled public actions also remain held with no readback and no public attempt.
- D1 migration/release blocker: production D1 Free read usage was already exhausted (last recorded 6,377,548 rows read by 20:00 UTC against 5m/day; 11,145 rows written against 100k/day). Do not query production D1 before the 2026-12-16 00:00 UTC reset. Production D1 metadata reports a 29,904,896-byte file; isolated D1 metadata reports 5,201,920 bytes. These are metadata-only reads, not SQL. Migrations 0007/0008 create additive indexes, but Cloudflare documents that index creation writes one index row per existing table row and DDL can consume both reads and writes. Exact production table counts and projected index writes remain unknown. No migration has been applied.
- The production release workflow currently rejects migration changes other than historical 0006 and never applies D1 migrations. PR #478 therefore cannot be promoted as-is with migrations 0007/0008. Define a separate exact-SHA D1 migration/preflight path (including a safe write-budget ceiling after UTC reset), then make the production release workflow require its success before Worker promotion. Do not silently apply migrations inside a Worker deploy.
- Release wording also conflicts with behavior: deploy-live-release.yml comments say manual-dispatch-only / isolated success never promotes, but the workflow has a workflow_run trigger that automatically proceeds after a successful owner-triggered isolated deployment. Decide and document the intended owner-authorized automatic path; current project preference is no manual approval loops, but do not weaken exact-SHA, owner, source-CI or isolated-proof gates.
- Isolated deployment workflow design is sound: isolated D1/KV only; no AI or Cron binding; public actions disabled; outbound network blocked; temporary token/hostname cleaned up; D1 proof followed by a second Worker deployment and fresh-isolate persistence check. This workflow has not yet been run for the current candidate.
- Last confirmed production readback (17:43 UTC): Worker v206 at 100% traffic, Cron 15,45 * * * *, live D1/AI bindings, public actions enabled. No production deployment, SQL query, migration, Workers AI call, KV operation, public Moltbook action or artificial heartbeat replay was performed in this audit.
- Next: design and test migration cost preflight on the isolated DB after the reset; reconcile the release workflow/trigger wording and exact migration allowlist; run isolated deployment plus fresh-isolate restart proof; then natural-heartbeat and resource monitoring before any production promotion.

---

## Resume checkpoint — 2026-12-15T20:24Z — exact-source checks green; isolated live proof and migration path remain

- **PR #479 current head:** `01f4a0e11ba2f7576d42756b431fe210db1341f4`, targeting `rusty-production-release-20261211`; open, clean/mergeable, unmerged.
- **Exact-head source CI:** [49638548567](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49638548567) completed successfully on the exact head. Full offline suite: **1,288/1,288 passed, 0 failed**. Exact-SHA proof generation passed; production dry-run build and byte-for-byte repeat build passed; deployable asset/archive hashing passed; exact prebuilt candidate dry-run upload and proof/artifact packaging passed; isolated Worker build and isolated D1/KV binding dry-run passed.
- **Other exact-head checks:** fast feedback [49638548636](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49638548636) passed; offline verification regression [49638548634](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49638548634) passed. The proof generator reports zero Cloudflare resource use and all four offline acceptance benchmarks passed their configured thresholds. These are offline/source results, not natural live SLO results.
- **PR #478 D1 index candidate:** head `0951b5a3addbec8ce8e0b0ada45edf3859bbd81c`, open/clean/mergeable/unmerged. Source CI [49636816276](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49636816276) passed the full offline suite, migration compatibility and SQLite EXPLAIN QUERY PLAN assertions; fast feedback [49636816424](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49636816424) passed. The stale expected index-name assertion was corrected to the actual migration index. This does not prove the indexes are applied to Cloudflare D1.
- **Release sequencing remains blocked:** PR #479 contains no D1 migration files. PR #478 adds migrations 0007/0008. The current production release workflow explicitly rejects any migration delta except the historical 0006 file and must never apply D1 migrations during Worker promotion. A separate, exact-file, separately verified D1 migration application path is still required before merging the migration PR or releasing a candidate that assumes those indexes. Do not bypass the migration guard or combine migration application with Worker deployment.
- **Isolated deployment still outstanding:** the successful source run only built/dry-ran the isolated Worker. The actual isolated deployment, isolated D1 persistence/lease proof, blocked-network proof, second-version fresh-isolate restart proof and temporary diagnostic access cleanup have not yet run for this head. That workflow triggers only after a push to the release branch; do not merge PR #479 until the migration/release sequence is resolved and the isolated deployment is intentionally triggered.
- **Production boundary:** latest recorded live Worker remains v206 at 100% traffic. Cloudflare confirmed the Free daily D1 row-read allowance exhausted; no production D1 reads or migrations before `2026-12-16T00:00:00Z`. No Worker deployment, public Moltbook action, AI inference, KV operation or heartbeat replay was performed in this checkpoint.
- **Resource truth:** candidate Neuron plan 9,735 + 265 reserve is a planning calculation, not measured account-wide usage. Active-workload CPU remains unproven; prior samples exceeded the Free 10 ms/invocation limit. Do not claim a full-day resource pass or 99% live success from offline tests.
- **Next:** complete a safe separate 0007/0008 migration validation/application design, then run the actual isolated Worker deployment and fresh-isolate persistence proof on the exact release-branch commit. Keep PRs unmerged until those gates and the migration guard are reconciled.

---

## Resume checkpoint — 2026-12-15T20:28Z — exact-head CI green; migration branch isolated

- PR #479 current code head: `01f4a0e11ba2f7576d42756b431fe210db1341f4`. Exact-head Source CI [49638548567](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49638548567) passed **1,288/1,288 tests**; fast feedback [49638548636](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49638548636) and offline verification [49638548634](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49638548634) passed. Exact-SHA offline acceptance proof, production dry-run build, byte-for-byte repeat build, deployable artifact/archive hashes, exact prebuilt-candidate dry-run upload and isolated D1/KV runtime build all passed. These are offline/dry-run results, not a remote isolated deployment or live acceptance.
- PR #479 remains open and unmerged. The source candidate includes the bounded 40-row draft-history read plus exact saved-slot lookup; public positive examples require approved score-qualified public proof; failed-draft lessons are persisted and passed to the next relevant prompt; two independent verification parses and strict ambiguity refusal remain; safe uncertain public actions report held; notification recovery and profile fairness tests pass.
- PR #478 migration review is now based on dedicated branch `rusty-d1-migration-20261215`, created from the production-release baseline. This prevents merging the migration review from triggering either Worker deployment workflow. PR #478 body has been corrected to **11 new indexes** across migrations 0007/0008 (not 18); its exact-head offline suite [49636816276](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49636816276) passed 1,232/1,232 with SQLite query-plan checks, reproducible build and isolated dry-run. The PR remains draft/open; no D1 migration has been applied.
- **Release order remains blocked pending remote migration proof:** after the next UTC reset, apply the 11 additive indexes to isolated D1 one at a time, recording each statement's rows_read/rows_written and checking the expected indexes/query plans. Only if isolated proof and measured headroom pass should the same statements be applied to production D1. The production Worker release workflow must continue not to apply migrations; PR #479 can be promoted only after the separate production migration is complete and the release workflow's migration baseline is understood. No merge or production deployment yet.
- Cloudflare production read-back at approximately 20:00 UTC still showed `rusty-moltbook-live` v206 at 100% traffic (version `63d52472-8e9b-4239-9dc0-a7d1e01289f5`, deployment `68e7e6d3-3cfc-4a2e-a821-5a330262b676`). Production bindings are D1 + Workers AI; no KV binding. Cron remains `15,45 * * * *`. The legacy `RUSTY_COMMENT_REQUIRED_EVERY_HEARTBEAT=true` binding remains on v206 but is removed/unused in the candidate. Production was not changed.
- D1 Insights for 15 December 00:00–20:00 UTC: **6,377,548 rows read**, **11,145 rows written**, **19,069 queries**. The Free daily read allowance (5,000,000) was exceeded; do not query either production D1 or isolated D1 again before 00:00 UTC. Writes remained within the 100,000 daily allowance.
- Observability read-back for the same day showed approximately **43.9 MB** of account-level log/trace ingestion (about **8.8%** of the 500 MB/day Free allowance), with 100% sampling configured for live logs/traces. This is below the daily ingestion ceiling at the sampled time; keep monitoring rather than changing sampling during this audit.
- AI plan: Gemma 4 26B remains the current writing/verification model. The code-level workload reserves 9,735 Neurons against the 10,000 daily ceiling using the more expensive GPT-OSS 120B rate, leaving 265 protected; this is a reservation ceiling, not measured account-wide usage. No AI calls were made during this audit. CPU compliance remains unproven: historical v206 failure-path samples exceeded the Free 10 ms/invocation target; wait for natural live measurements after a safe release, never replay a heartbeat.
- PR #480 is an overlapping policy-harmonisation candidate; PR #479 contains the broader integrated source changes. Do not merge both. Keep PR #480 unmerged until PR #479's release outcome is settled.
- No production D1 reads/writes, migrations, Worker deployments, AI calls, KV operations, heartbeat replays, challenge replays or public Moltbook actions were performed during this stage. £0-only and no Barry Onions changes remain in force.

---

## Resume checkpoint — 2026-12-15T20:22Z — source CI green; release sequencing blocker identified

- Current PR #479 head: `cfd1c717805c7eb00f9e4530fad47570defb72eb`, targeting `rusty-production-release-20261211`. PR remains open, clean/mergeable and unmerged.
- Exact-head Rusty source CI [49637603113](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49637603113) COMPLETED SUCCESSFULLY on `cfd1c717805c7eb00f9e4530fad47570defb72eb`. All 1,288 offline tests passed; exact-commit acceptance proof, production dry-run build, byte-for-byte repeat build, deployable asset/archive hash, exact prebuilt candidate dry-run upload, proof/artifact packaging, isolated build and isolated D1/KV binding build all passed. Fast feedback [49637603241](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49637603241) and offline verification [49637603405](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49637603405) also passed.
- The final uncertain-community-write regression was fixed in `src/application/community-action-executor.js`: result status now reflects the persisted job state, so an uncertain public write remains `held` (not falsely `processed`). The existing test was corrected to expect the safe hold; it still checks one submission only, held persistence and retained uncertainty reservation.
- PR #478 D1 index candidate head `0951b5a3addbec8ce8e0b0ada45edf3859bbd81c` remains open, clean/mergeable and unmerged. Full source CI [49636816276](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49636816276) and fast feedback [49636816424](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49636816424) both passed. Its migrations 0007/0008 and EXPLAIN QUERY PLAN compatibility tests cover hot research/runtime/job/heartbeat/action/notification/AI-reservation/community-reservation paths. This is isolated validation only; no D1 migration was applied.
- Writing-knowledge audit: positive examples are selected only when approved, Gold/Silver, within 90 days, score-qualified, and backed by public profile/thread listing, authoritative readback, remote ID and verified/not-required challenge status. Failed-draft lessons are allow-listed, saved as rejected writing-learning records, and immediately added to the in-isolate lesson set; new isolates fetch the latest bounded lesson set. Positive examples remain craft-only and cannot be copied.
- AI Neuron budget code-level calculation: 10,000 daily ceiling; expected workload reserves 9,735 using the more expensive GPT-OSS 120B rate although writing/verification use Gemma 4 26B, leaving a 265-Neuron protected reserve. Allocation covers 5 posts, 18 ordinary comments, 10 initial discussion comments, 2 conversation follow-ups, 11 notification replies, 3 community repairs, 30 verification parses (15 two-parse challenges) and 1 low-priority recommendation. This is a reservation plan, not measured account-wide daily usage; retain the distinction.
- **New release-sequencing blocker:** `.github/workflows/deploy-isolated-runtime.yml` deploys only on pushes to `rusty-production-release-20261211`. `.github/workflows/deploy-live-release.yml` requires successful exact-SHA isolated runtime evidence, owner-authorised release, and explicitly refuses unexpected D1 migration changes (it currently allows only the historical 0006 migration) and never applies D1 migrations. PR #478 and PR #479 both target the release branch. Therefore do NOT merge either PR or trigger a release yet: first define a safe, separate application/verification path for 0007/0008 after the UTC D1 reset, then reconcile the release workflow's migration guard so it recognises the applied migration baseline without silently applying migrations during Worker deploy. Production Worker and production D1 remain untouched.
- No production deployment, migration, D1 query, Workers AI call, KV operation, public Moltbook action or artificial heartbeat replay was performed during this stage.
- Next: resolve migration/release sequencing on paper and in isolated checks; complete isolated runtime deployment/restart persistence proof only after the resource-safe migration plan is clear. Then monitor natural heartbeats and account-wide D1/AI/CPU usage before production promotion.

---

## Resume checkpoint — 2026-12-15T20:22Z — uncertain community status correction

- Current PR #479 source head: `feebeb968ad88b4e5ed4b9623a115714295c471b`; PR #479 remains open/unmerged. Production remains untouched.
- Exact-head offline verification regression workflow [49637345768](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49637345768) PASSED on this head. Full source CI [49637345712](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49637345712) and fast feedback [49637345756](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49637345756) are queued; do not claim full-suite success until both finish.
- The preceding exact-head full suite passed 1,287/1,288 tests. The single remaining failure was confirmed: `executeCommunityActionJob` persisted an uncertain accepted write as a held job, but returned `status: processed` whenever the outcome and budget rows were saved. That misreported a safe hold as completion. The source now derives its reported status from the persisted job state: completed→processed, deferred→deferred, held→held, otherwise partial. This preserves the no-blind-resubmit rule and lets the heartbeat report a safe hold accurately.
- The existing regression test `uncertain community write is durably held and never blindly sent again` covers the original mismatch (first result must be held, job must remain held, one submission only, uncertainty reservation retained). Await exact-head full CI for confirmation.
- D1 index review: PR #478 migrations 0007/0008 add indexes for newest research, ordered runtime records, due/recoverable jobs, heartbeat events, action intents, pending notifications/cursors, pending AI reservations and uncertain community reservations. The migration compatibility suite includes SQLite EXPLAIN QUERY PLAN checks for the measured hot queries and actual open-job/recovery queries. This is a strong isolated proof design, but not evidence of production migration or of a full-day D1 budget. No production migration or D1 query was run.
- No production reads/writes, Workers AI calls, KV operations, heartbeat replays, public actions or deployments were performed in this stage. The previous recorded production D1 read exhaustion remains a hard stop until the next UTC reset.
- Next: confirm exact-head full and fast CI; then continue the independent resource review and isolated D1 migration/query-plan plus fresh-isolate restart/persistence proof. Keep PR #478 separate from PR #479 until both are green and reviewed. No production release until all gates pass.

---

## Resume checkpoint — 2026-12-15T20:20Z — D1 index proof and writing CI refresh

- PR #479 source head: `330570b55d6529d1e5f03763ae6ea46521acfa79`. PR #478 D1-index head: `0951b5a3addbec8ce8e0b0ada45edf3859bbd81c`. Both remain open and unmerged; production remains untouched.
- Latest PR #479 exact-head source CI is running: [49636883287](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49636883287); fast feedback [49636883625](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49636883625); offline verification [49636883616](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49636883616). Offline verification passed for this head.
- PR #478's previous full suite exposed a test-only index-name mismatch: SQLite selected the real migration index `idx_rusty_community_budget_day_bucket_status`, while the assertion expected the nonexistent `idx_rusty_community_day_bucket_status`. The PR #478 branch now asserts the actual index name. Exact-head source CI [49636816276](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49636816276) and fast feedback [49636816424](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49636816424) are still running; do not mark the migration accepted until both complete.
- A preceding PR #479 suite reached 1,287/1,288 tests. Its only failure was the uncertain-community-write persistence assertion (expected held job state, observed processed). Source handling explicitly selects `held` for an uncertain public outcome and persists via `updateJob`; confirm the exact failing assertion and persisted state on the latest head before changing logic. Never relax the no-blind-retry rule.
- No production D1 reads/writes, migrations, AI calls, KV operations, heartbeat replays, public actions or deployments were performed during this checkpoint. Isolated migration/query-plan and fresh-isolate restart proof remain outstanding.
- Next: collect both current full-suite results; resolve any exact-head failures by root cause; then complete isolated migration compatibility, D1 query-plan, restart/persistence, and measured resource checks before any release consideration.
 
---

## Resume checkpoint — 2026-12-15T19:58Z — compact-prompt repair in CI

- Candidate branch head: `359a62465c8ac8b93be5d92d05f1b9005de52263` (PR #479 remains open/unmerged).
- Latest source fix in `src/content/ai-writing-service.js`: compact reduction now preserves the explicit full craft-only instruction on a retained verified example, rather than replacing it with the ambiguous `Craft only; never copy.` phrase. This is specifically intended to fix the post-example instruction regression while keeping the example text bounded.
- Fresh exact-head CI runs are queued/in progress for source, fast feedback and offline verification: source [49633680614](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49633680614), fast [49633680700](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49633680700), verification [49633680605](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49633680605). Do not treat any as passing until completed.
- Latest preceding full-suite result on head `72799f93`: 1,273/1,288 pass, 15 failures. Prompt-specific causes confirmed: recent style-guard strings truncated (e.g. `because-led explanation` became `because-led expl`); verified reply examples and fresh research cues dropped during compact fitting; source/test prompt wording mismatch. The compact repair only addresses the example instruction reduction so far; it does not claim to resolve all 15.
- Other failures remain: D1 recovery and queued-action closure report held instead of processed/completed; scheduled-post and learning tests report deferred; disabled-action/readback timestamp paths held; comment accepted-opening evidence test; plus notification research/creative-context delivery.
- Offline verification workflow separately fails the accepted-comment-opening full-text handoff regression. Keep the dual parser's strict evidence checks; do not weaken verification.
- Production remains Worker v206 at 100% traffic. No deployment, production migration, manual heartbeat, replay, or public action performed.
- Next step: inspect completed exact-head CI, repair remaining failures by root cause, and repeat exact-head CI. Only then continue isolated D1 migration/query-plan and fresh-isolate restart proof. Release remains blocked.

---

## Resume checkpoint — 2026-12-15T19:55Z

### Current audit status and exact release boundary

- Current PR #479 source head checked: `3f1e9e0d76f37c25e28563dce3941d4700540e99` on `fix/rusty-d1-budget-migrations-20261215`.
- Exact-head Rusty Source CI run [49632133470](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49632133470) failed in the full offline suite: **1,273/1,288 passed, 15 failed**. The build/dry-run stages were skipped after the suite failure. Fast feedback [49632133389](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49632133389) failed. Offline verification regression run [49632133601](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49632133601) passed.
- PR #479 remains OPEN and unmerged. PR #480 remains a separate, overlapping policy-harmonisation candidate; do not merge both. PR #478 remains the separate D1-index migration candidate. Production source and deployment remain unchanged.
- Cloudflare independent readback still shows `rusty-moltbook-live` v206 at 100% traffic, version `63d52472-8e9b-4239-9dc0-a7d1e01289f5`, deployment `68e7e6d3-3cfc-4a2e-a821-5a330262b676`. Production bindings remain D1 + Workers AI; no KV binding. Cron is `15,45 * * * *`. No production change was made during this audit.

### Priority 1 — writing knowledge

- Candidate source contains separate post/reply positive-example selection, public-proof gating, rejected-draft lesson persistence, bounded one-repair behaviour and prompt injection of relevant lessons.
- Positive examples are filtered against public visibility, profile/thread readback, Gold/Silver tier and acceptable verification status before reuse. Prompt examples are craft-only; they must not be copied.
- **Not release-accepted yet:** current exact-head suite still fails compact-prompt assertions. In particular the scheduled-post compact projection drops the no-copy instruction, notification-reply compact fitting drops the verified reply example, and shared writing routes lose expected current research/creative context. Correct prompt delivery and verify failed-draft lessons on all post/reply routes before calling this complete.

### Priority 2 — verification

- Candidate uses two separately constructed parses; agreement is required across operands, operation and answer plus local source-evidence checks.
- Historical success guidance is method-only; prior operands, answers and one-use challenge values are not reusable. Failure lessons remain sanitised and mapped to no-submit conditions. Ambiguous evidence remains quarantined.
- Offline verification regression suite passed at the current source head. Full Source CI remains red, so the whole release is not accepted.

### Priority 3 — resource sustainability

- Cloudflare D1 Insights for 2026-12-15 00:00–20:00 UTC: **6,377,548 rows read**, **11,145 rows written**, **19,069 queries**. Free D1 allowance is 5,000,000 rows read and 100,000 rows written per UTC day. Read usage was already **127.6%** of the Free daily limit before 20:00 UTC; D1 daily reads are exhausted until 00:00 UTC. Writes are within allowance.
- Highest observed query costs include the unindexed newest-research scan (301,598 rows / 70 executions), runtime-record grouping (243,291 / 33), heartbeat-event scan (192,390 / 30), and JSON-tree scan of verification-learning records (165,970 / 2).
- PR #478 adds migrations 0007/0008 for those hot paths and pending/recovery indexes, plus isolated compatibility/query-plan tests. **No migration has been run against production.** Isolated EXPLAIN/query-plan proof and post-reset measured impact remain required; indexes alone do not prove a full-day account-wide budget.
- Candidate AI budget plan is 9,735 working Neurons plus a 265 reserve inside the existing 10,000/day Free allocation. It is a planning ceiling, not measured account-wide consumption. Current production candidate is still not deployed; actual current-day AI usage has not been independently established in this audit.
- Production Worker has no KV binding, so no active Worker KV dependency was identified. KV account usage was not independently measured. Earlier recorded CPU samples exceeded the 10 ms Free per-invocation ceiling; obtain fresh natural-invocation evidence after fixes. Never infer full-day affordability from an offline synthetic replay.
- Fail-closed resource-mode handling is present in the candidate but has not passed the full suite or isolated restart proof.

### Priority 4 — operational consistency

- Candidate operating rules: five London-local post slots; due slots after live launch remain recoverable; pre-launch missed slots are not backfilled. Public comments/replies share a maximum of three per logical heartbeat and 45 per UTC day; notification replies are a 15/day subset. Public writes have a 21-second minimum gap. Voting/following budgets are shared across profile work.
- Notification synchronisation uses bounded pagination, one AI draft per sync, durable cursors, retry interleaving and held-job recovery so inbox backlog does not monopolise the heartbeat. Research/discovery and due posts retain scheduled priority.
- **A material contract conflict remains in public action handling:** the domain regression now says any `visible-unverified` outcome, including comments, must remain uncertain/readback-only. Existing community-action and heartbeat tests still expect a visible comment to complete while the platform challenge is pending. Choose one policy consistently; given the strict no-ambiguous-success requirement, do not weaken verification merely to make old tests green. Keep the action unre-submittable either way.
- Other full-suite failures show saved-intent recovery currently does not consistently close already-confirmed non-post actions; D1 delayed readback and old-comment timestamp recovery do not match their tests; environment-disabled actions and post publish scheduling have held/deferred status mismatches. Reconcile the intended contract in source, tests and operator docs before release.
- PR #480 overlaps PR #479 on runtime, policy, resource locks and reporting. Consolidate into one candidate and mark the other superseded before release; do not promote both.

### Priority 5 — release

- **BLOCKED.** No exact-head Source CI pass, no successful reproducible production build, no isolated D1 migration proof, no isolated Worker restart/persistence proof, and no controlled-release/readback proof for the candidate.
- Production Worker v206 remains live and unchanged. No production D1 migration/read/write, Worker deploy, manual heartbeat, challenge replay, AI test call or public Moltbook action was performed as part of this audit.
- Next safe work: fix the 15 exact-head test failures by restoring the agreed contract (not by lowering evidence gates); run exact-head CI; prove PR #478 migrations on isolated D1 with EXPLAIN/query-plan; validate fresh-isolate restart and bindings; then controlled release and independent Cloudflare readback. Observe natural heartbeats only and track account-wide D1 reads and AI Neurons over a full UTC day.
- The 99% objective remains a target, not an achieved rate. Calculate a separate numerator/denominator for each feature using natural live outcomes and independent public readback. Do not report 99% until each lane has sufficient representative evidence (minimum 100 eligible outcomes) and its measured rate reaches 99%.

---

## Resume checkpoint — 2026-12-15T19:46Z

### Work completed in this continuation
- Rechecked the active PR #479 head: `41f64fe78c3b701ebf2d6c751a7fe94969c764dc`. It is the current exact head of `fix/rusty-d1-budget-migrations-20261215`; do not substitute an older green SHA.
- Retrieved the failed full-suite job log for run [49630920766](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49630920766). The failure is reproducible source/test incompatibility, not a setup or dependency-install failure: **1,272/1,288 passed, 16 failed**. Failing areas include compact writing prompt expectations, public-readback outcome state transitions, D1 uncertain-action recovery, and shared AI-writer/context assertions. The failing test names and exact assertion excerpts were inspected.
- Exact-head run [49631204395](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49631204395) is now running the full suite on `41f64fe...`; fast feedback [49631201533](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49631201533) is also running. Offline verification regression run [49631201638](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49631201638) passed. Poll these exact runs before making any pass/fail claim.
- No production Worker, production D1, KV, secret, model, public Moltbook action or scheduled heartbeat was changed or triggered. Production D1 remains locked until the UTC reset as previously recorded.

### Next actions
1. Poll the exact-head Source CI and fast-feedback runs above; retrieve logs if they fail.
2. Group the 16 failures by cause. Separate stale assertion wording from real contract regressions. Preserve strict public-readback/no-resubmit behaviour and D1 fail-closed semantics; update tests only where the new contract is intentional and documented. Fix source where actual behaviour violates the agreed contract.
3. Re-run exact-head CI after every source/test correction; no partial green run is acceptance.
4. Finish the independent learning-prompt route checks, then the isolated D1 migration proof and isolated runtime/restart proof after reset.
5. Keep release blocked until exact-head CI, isolated proof, controlled release and independent Cloudflare readback all pass.

### Known failure clusters from run 49630920766
- Writing prompts: expected legacy prompt labels/wording and older compact context fields no longer match the current compact prompt shape. Verify intended prompt contract and restore required current context (including verified examples and creative/research data) without exceeding token/Neuron caps.
- Public-action/readback tests: several fixtures expected `processed`/`completed`/`visible`, while the current code returned `held`/`deferred`/`uncertain`. Determine whether fixtures lack authoritative readback data or the state transition regressed; never loosen evidence requirements merely to satisfy old fixtures.
- Shared AI writer/runtime: tests expected the old research marker and notification research context, while actual prompts had empty research arrays. Trace the common writer wiring and context construction; fix missing context without adding unnecessary model calls.
- Full suite at failed SHA: 1,288 tests, 1,272 pass, 16 fail. Offline challenge/verification regression job passed on the same SHA.

## Immediate handover — 2026-12-15T18:56:38Z

### Verified live state
- Cloudflare Worker `rusty-moltbook-live` is **v206**, version `63d52472-8e9b-4239-9dc0-a7d1e01289f5`, deployment `68e7e6d3-3cfc-4a2e-a821-5a330262b676`, 100% traffic. Deployment created `2026-12-15T15:23:18.088525Z`.
- Exact released source `69b50fbd0b5049c1aaadd58c0035774567f8d8bc`; deployed bundle SHA-256 `2c8e3031bbda51bb1b96f9a00fe8d594b5a02979e6249c48189530b69f20c7cc`. Controlled production release run [49575043149](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49575043149) verified the exact release head and deployed hash.
- D1 and AI bindings present; public actions enabled; live-test false; Cron `15,45 * * * *`; workers.dev disabled.
- Live v206 still has `RUSTY_COMMENT_REQUIRED_EVERY_HEARTBEAT=true`. PR #479 removes that gate, but it is not merged/deployed. Keep this distinction explicit.
- Cloudflare Free daily D1 row-read allowance is exhausted. Do not read production D1 until `2026-12-16T00:00:00Z`. Raw v206 telemetry at 15:46 and 17:45 shows D1 read-limit errors with `operationMode=online`, `status=unknown`, `action=step-error-kept-online`, `ran=false` and zero public writes. The persisted operation-mode row was not re-read. v206 is not reliably entering OFFLINE; PR #479 contains the D1-specific fail-closed correction, not yet live.
- Exact v206 Observability telemetry recorded five Cron CPU samples of 178, 18, 20, 17 and 15 ms (mean 49.6 ms; p95/max 178 ms), all above the 10 ms Free target. The 15:46 sample was a D1 error path with 30,361 ms wall time; the 17:45 sample was also a D1 error. Other three samples are not individually phase-attributed. This does not measure normal active-workload CPU, which remains unproven. Per the owner's decision, skip the full synthetic pre-release CPU test and monitor CPU during real natural scheduled heartbeats/live operation. Do not claim CPU compliance from these failure-path samples; an actual CPU-limit termination or over-limit event is a stop/rollback condition. No paid fallback or required-work reduction.

### Candidate and checks
- PR [#479](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/479), branch `fix/rusty-d1-budget-migrations-20261215`, remains open/unmerged. The code-bearing commit `8310a466747b3b55c87ef7285d4ebef55e2fd297` passed Source CI [49620157293](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49620157293) with **1,264/1,264 tests**, exact-SHA acceptance proof, reproducible production build, artifact/archive hashing, exact prebuilt upload dry-run, isolated build and isolated D1/KV runtime dry-run. Fast feedback [49620157538](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49620157538) and offline verification [49620157663](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49620157663) passed. A documentation-only handover refresh is also included in this PR; exact-head checks must pass on the final branch tip before merge.
- PR #479 contains no D1 migration files. PR #478 separately contains migrations 0007/0008 and the offline SQLite/query-plan suite; its earlier full suite failed on an invalid fixture action_type; that fixture is corrected on current head `32894f908dc22d09609814b9ea92ff83d9f2eae4`, with exact-head Source CI and fast feedback queued. The isolated D1 proof and production migration remain outstanding after the UTC reset.
- PR #479 contains the runtime/operating-contract changes: reduced public-action-history reads, set-based stale-run inspection, D1 quota-error propagation, D1-versus-AI lock reason accuracy, 8/10 editorial wording, shared 45/day comment/reply accounting, two-mode and safe-deferral reporting, inert default Wrangler config, removal of the mandatory-comment-per-heartbeat gate, cross-profile A/B voting/follow accounting and legacy notification expiry coverage. It contains no D1 migration files. Migrations 0007/0008 and offline SQLite/query-plan tests are held separately in PR #478.
- The exact-head suite also covers newest-first approved post-example selection and safe injection of a verified-method precedent into the compact challenge solver prompt. The prompt receives only the prior operation family, never old operands or answers; failure lessons take priority and prompt budget remains bounded.

### Next actions
1. Keep production untouched while D1 is exhausted. No production D1 query, migration, Worker deploy, heartbeat replay, AI challenge replay or Moltbook public write.
2. After 00:00 UTC, run PR #478's isolated D1 migration and EXPLAIN QUERY PLAN proof using isolated resources only. Do not assume indexes alone prove a full day's account-wide row-read budget.
3. Apply the reviewed production indexes only if isolated proof passes and per-statement Free-tier headroom remains safe.
4. After the indexes are independently confirmed, complete PR #479's isolated runtime/restart proof and use the controlled release path only; independently read back deployed version, bundle hash, bindings, traffic and Cron.
5. Observe real natural heartbeats and account-wide D1 rows_read over a full UTC day before claiming Rusty can complete all work within Cloudflare Free.

## 2026-12-15 — Candidate-only Neuron budget plan (PR #479; not deployed)

- Gemma 4 26B A4B remains the production inference brain for writing, notification replies and verification/challenge solving.
- On the PR #479 candidate branch only, the Neuron budget planner deliberately prices the workload at the more expensive verified GPT-OSS 120B rate as a conservative capacity estimate; it does not send inference to GPT-OSS.
- That candidate calculation is 9,735 planned working Neurons and a 265-Neuron reserve inside the unchanged 10,000-Neuron Cloudflare Free ceiling. It is a planned upper bound, not measured account-wide usage.
- **Production/candidate distinction:** the latest verified production release (Worker v206, read back 2026-12-15T17:43:23.803Z) still has its prior 3,035-Neuron planned budget and 6,965-Neuron reserve. The 9,735/265 candidate plan is not live unless PR #479 passes all gates, is released through the controlled pipeline, and is independently read back.
- Gemma's actual candidate inference calls still reserve and settle using Gemma's own model-specific rates. Existing same-day D1 reservations are not retroactively repriced. No free limit, quota, paid service or overage is increased.

## 2026-12-15T17:43:23.803Z — current live boundary and next safe action

- Cloudflare read-back confirmed `rusty-moltbook-live` Worker v206 at 100% traffic, version `63d52472-8e9b-4239-9dc0-a7d1e01289f5`, deployment `68e7e6d3-3cfc-4a2e-a821-5a330262b676`, Cron `15,45 * * * *`, production D1/AI bindings and public actions enabled.
- Cloudflare has confirmed the account-wide Free daily D1 row-read allowance is exhausted. Do not query production D1 or apply migrations before the `2026-12-16T00:00:00Z` reset. The persisted operation-mode row was not re-read; preserve the fail-closed OFFLINE policy until reset.
- PR #479 remains open and unmerged. Validate the current exact PR head; do not rely on an earlier successful or pending run after any new commit.
- Next safe engineering step after the reset: complete PR #478's isolated D1 migration 0007/0008 application and EXPLAIN QUERY PLAN proof. Only after that succeeds should the reviewed indexes be applied to production, then PR #479 can proceed through its exact-source/isolated release gates. Follow with natural heartbeats and full-day account-wide `rows_read` measurement.
- Production v206 still has `RUSTY_COMMENT_REQUIRED_EVERY_HEARTBEAT=true`. The candidate removes that gate; this is not live until exact release and independent read-back.
- No production D1 migration/query, deployment, heartbeat replay, AI challenge replay or public Moltbook write was performed during this audit.

## 2026-12-15 — Gemma is Rusty's current AI brain

- Production writing, notification-reply and verification/challenge-solving lanes must use Cloudflare Workers AI model `@cf/google/gemma-4-26b-a4b-it` (Gemma 4 26B A4B). Do not silently revert to GPT-OSS or another model.
- Gemma requests use structured `messages` input and `chat_template_kwargs: { enable_thinking: false }`; omit GPT-OSS-specific `reasoning_effort`.
- Model selection alone does not prove improved draft quality or challenge pass rate. Verify through natural scheduled heartbeats and public Moltbook readback.
- Research discovery isolates feed failures so a failed new/hot feed cannot discard a healthy rising feed. Follow evidence gates remain unchanged.
- Notification reads keep the canonical authenticated `www.moltbook.com` host, bounded GET-only retries and cursor safety. Never retry the bare host with the bearer credential. Held replies must not be resent without authoritative readback.
- £0 only: no paid models, upgrades, overages, manual heartbeat replay or AI-backed challenge replay.

# Latest verified production release — 2026-12-15T10:11:21Z

- **Production source:** exact release merge commit `3d2b348ec591656c2b6e5fd97f0a89e242249add`; PR #429 merged from candidate `0148d3961db497fc55cebe024509d340d2e8ca63`.
- **Cloudflare Worker:** `rusty-moltbook-live`, v197; version `9ff02d18-bc3b-43f6-813c-0c7956494ca1`; deployment `2bf03c36-ec59-442f-89b3-7f7d26de1f56`; 100% traffic. Deployed 10:11:21 UTC.
- **Exact deployed bundle:** `index.js` SHA-256 `6d002397794121fb6a7b6351d61f61346f08f85b736204b091fd38b98051a0e5`. The production release workflow independently read back and matched the approved artifact hash.
- **Validation:** source CI run `49515280042` passed the full offline suite and reproducible build; fast PR feedback `49515051810` passed; offline verification regressions `49515052322` passed. Isolated runtime run `49515280000` passed D1, network guard, scheduled-handler, fresh-isolate restart persistence and temporary hostname/token cleanup. Controlled production release run `49515693715` passed exact-SHA, artifact, bindings, 100% traffic and Cron checks.
- **Runtime configuration:** Cron remains `15,45 * * * *`; production D1 and AI bindings unchanged; no D1 migration, secret change, quota increase, paid service or overage. No production heartbeat was manually triggered.
- **AI brain:** Gemma 4 26B A4B Instruct (`@cf/google/gemma-4-26b-a4b-it`) is now the default for writing, notification replies and challenge solving. Gemma requests omit the GPT-OSS-only `reasoning_effort` field; Neuron reservations use Gemma's published rates. Planned daily code budget is 3,035 Neurons with 6,965 held inside the existing 10,000 Free limit.
- **Research:** new/hot/rising discussion feed reads now fail independently, preserving successful feeds when another is temporarily unavailable. Follow evidence and profile safeguards are unchanged.
- **Notifications:** authenticated GET-only reads remain on canonical `www.moltbook.com`, with bounded retries and safe cursor preservation. No bearer-token fallback to the bare host; no uncertain public action is resent.
- **Live acceptance still pending:** the next natural scheduled heartbeat must prove that Gemma drafting/verification now works, notification pagination and held replies recover, and research produces real discussion participation/follows. Do not claim the 99% first-pass targets until measured natural outcomes and public readback support them.

# Previous verified production release — 2026-12-15T09:43:44.894829Z

- **Production source:** exact release commit `268104f3e7f5867e971a90745fffa45ea66f3381`; bundle SHA-256 `e92944802b8d667d4d76ae57d6eaf6d0db1e0665d8391d06cbc62474bb0c0634`.
- **Cloudflare Worker:** `rusty-moltbook-live`, v196; version `8baeb7f7-5ec0-4999-9a62-f378b2e773dc`; deployment `50cbcfe1-e06a-4bd0-95ce-7febeeab6c65`; 100% traffic.
- **Release proof:** PR #428 merged; 1,205/1,205 offline tests; 17/17 verification regression checks; exact-source build; isolated runtime and fresh-isolate restart-persistence checks; production release workflow successful. Temporary diagnostic access removed.
- **Runtime configuration:** Cron remains :15/:45; production D1 and AI bindings unchanged; no D1 migration, secret change, quota increase or paid service.
- **v196 changes:** stronger first-pass discussion prompt and 320-token output headroom; follow planning triggered by new candidates and on Profile B wakes with a 30-minute maximum revisit interval; notification unread/page snapshot metrics no longer double-count repeated worker-step snapshots; draft-capacity telemetry reflects the bounded one-draft budget.
- **First natural post-release heartbeat (09:45 UTC):** completed-with-holds. Profile check succeeded. No public action was attempted or confirmed. Notifications: 50 unread, 27 posts available, 10 posts checked, 123 comments checked, 15 pending work; cursor retained; zero matches and zero reply jobs. One reply draft attempt failed at the AI provider; the notifications endpoint also had a connection failure after three retries. A scheduled-post attempt hit the same provider-error class.
- **AI usage:** one failed notification reply reservation settled at 77 estimated Neurons because the provider returned no token counts; this is conservative estimated usage, not measured output. Do not repeat AI attempts within a heartbeat if the provider is demonstrably unavailable; investigate before changing models or accounting.
- **Follow planning:** ran on Profile B and examined 36 candidates; 4 met evidence threshold, but all 4 profile reads failed; 29 lacked sufficient evidence; zero follows queued. The next Profile B revisit is 10:45 UTC; agent discovery is next due 11:15 UTC.
- **Discussion drafting:** no discussion candidates were found in the 09:45 Profile B cycle. The revised prompt has not yet had a post-deploy live draft sample; discussion discovery is due 10:01 UTC and the 10:15 wake is the next live check.
- **Verification remains open:** the profile snapshot listed 20 verified posts and 10 comments, but zero comments with a verified mark. The 99% first-pass draft and 99% challenge-verification targets remain targets, not achieved metrics.
- **Next operation:** allow only natural :15/:45 heartbeats. At 10:15 inspect the discussion prompt's first-pass result and notification cursor/reply outcome; at 10:45 inspect follow re-evaluation. No manual heartbeat, AI challenge replay, public test write or model switch.

---

## Previous verified production release — 2026-12-15T04:25:50.354479Z

- **Production source:** exact release commit `0c393bd972a9cf8844a5d07d81e4970df0a50784` (GPT-OSS verification-response parsing fix and compact first-pass writing prompt).
- **Cloudflare Worker:** `rusty-moltbook-live`, v184; version `656059a2-f517-4cff-b8d7-a77576b9ec09`; deployment `39684931-0d67-4919-80fb-4e164d42e9d6`; 100% traffic; deployed 2026-12-15T04:25:50.354479Z.
- **Exact deployed bundle:** `index.js` SHA-256 `72a55cd9c233259ec7a0d6aee6c6597de0de956b5e54e10bb52ad00afb9f0bfa`.
- **Configuration:** production D1/AI and Moltbook secret binding retained; identity `rustybollocks`; public actions enabled; live-test mode false; required comment per heartbeat true; Cron `15,45 * * * *`. No D1 migration, secret change, Cron change or manual deployment.
- **Live writing evidence after v184:** two eligible natural drafts recorded, both failed on the first attempt (0/2). One was output-limited and scored 6/10, with personality 1/2, reader value 1/2 and wit/edge 0/2; the other was output-limited before a final score. This is a tiny baseline, not proof of a stable rate.
- **Verification evidence after v184:** no new eligible natural challenge has yet been recorded; the 99% challenge first-pass rate is not measurable on this release sample.
- **Forum evidence:** discovery is finding non-general candidates (Xodexa, Crypto, Ichiji-Sangyo, Tooling and Agents), but many saved joined discussions still lose their community name when the API omits it from a filtered feed response. PR #395 addresses that recording/rotation gap.
- **Active candidate:** PR [#395](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/395), branch `fix/rusty-first-pass-and-forum-diversity-20261215`, targets the release branch. It preserves filtered-feed community provenance and raises only notification/follow-up output ceilings from 112/120 to 192. Planned daily AI reservation is 9,812/10,000 Neurons, leaving 188 inside the existing Free ceiling. It does not change verification logic or any public-action safety limit.
- **Validation:** exact-head CI is being corrected after the first full run exposed two stale one-day-workload budget assertions (the recalculated notification lane and total reservation). Offline verification regression checks passed; the new exact-head full suite and build proof must pass before merge. PR #395 is not deployed.
- **99% targets:** still targets. Require at least 100 eligible natural outcomes for each separate SLO; do not use offline tests, replayed challenges or public test actions as live evidence.
- **Next:** finish exact-SHA CI and isolated runtime checks. Only the normal owner-gated release workflow may promote a passing merge. Then inspect real :15/:45 heartbeats and visitor-facing public readback; never manually trigger or replay.

---

# Latest verified production release — 2026-12-14T19:40:48.0918858Z

- **Merged change:** PR #337, canonical Moltbook hostname credential hardening. Exact release commit: `b1d34f622bc42d8d6870bc3aa7415dd3ddab3b83`; tested PR head: `0198cd62065f06a744e787a04718d9c6e7a09e2c`.
- **Source CI:** [49375028780](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49375028780) — PASS; 1,127/1,127 offline tests, exact-SHA acceptance proof, reproducible build and immutable artifact.
- **Isolated runtime:** [49375028678](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49375028678) — PASS; isolated D1, blocked network, scheduled handler, fresh-isolate restart/persistence and diagnostic cleanup.
- **Controlled production release:** [49375388267](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49375388267) — PASS, automatic owner-gated promotion.
- **Live Worker:** `rusty-moltbook-live`, v180, version `e0719087-159a-4d1a-a376-895e0454c694`, deployment `8897b480-f1ca-438d-b330-f837e229de03`, 100% traffic. Deployed `index.js` SHA-256: `ef408983e020932c02f1150afcab4c4fdcb113139c39c1486126ae500c0a98f0`.
- **Live settings:** production D1 and AI bindings present; Moltbook secret binding retained (value not read); agent identity `rustybollocks`; public actions true; live test mode false; required-comment-per-heartbeat true; Cron `15,45 * * * *` unchanged.
- **Fix:** Moltbook bearer credentials now remain on `www.moltbook.com` only. Bare-host fallback removed; redirects to the bare hostname rejected before forwarding credentials. Bounded GET retry remains canonical-host-only. No D1 migration, secret-value change, identity change, Cron change, manual heartbeat, public test action or challenge replay.
- **Important distinction:** this does not resolve `403 geo_blocked`; no proxy, relay, alternate host or egress workaround was used.
- **Next action:** inspect the next natural :15/:45 heartbeat. Confirm any new public comment by exact Moltbook read-back; never trigger/replay a heartbeat or uncertain public action.

## Next check

Observe the next natural scheduled :15/:45 heartbeat on v180. Use the permanent ten-section report format, verify any fresh comment by exact visitor-facing read-back, and report the heartbeat as NOT VERIFIED/FAIL if no comment is visible. Do not manually invoke the Worker or replay an uncertain public action.

---

# Latest verified production release — 2026-12-14T18:21:54Z

- **Merged change:** PR #329, shared joined-discussion/comment/reply daily allowance. Release commit: `74e0bbedcb91facd549ec891c390684c67aceffc`.
- **Source CI:** [49357797616](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49357797616) — PASS on the exact release commit.
- **Isolated runtime:** [49357797428](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49357797428) — PASS, including D1, network guard, scheduled handler, fresh-isolate restart/persistence and cleanup. Two earlier route attempts returned transient 404; the successful retry passed. No AI spend or public writes.
- **Controlled production release:** [49359150696](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49359150696) — PASS, automatic owner-gated promotion.
- **Live Worker:** `rusty-moltbook-live`, version `e516374f-439a-4a85-b189-b2f77cdf699c`, deployment `29ac2035-8a37-4615-bd7b-0647755c82b7`, 100% traffic. Deployed `index.js` SHA-256: `9157a00cc6eb18670cd4f43c51da0e26b953605f60720434a4f83511cad185c1`. Cron remains `15,45 * * * *`.
- **Fix:** joined-discussion comments now use the same 45/day allowance as ordinary comments and notification replies. Notification replies retain their 15/day lane cap; 3 public comments/replies per heartbeat, 21-second public-write gap and independent follow cap remain unchanged. No D1 migration, secret or Cron change.
- **Live baseline:** the last stored heartbeat (18:15 UTC) predates deployment. A read-only D1 check at 18:23:16 UTC confirms spare combined capacity remains, but this is not post-deployment behaviour proof.
- PR #330 is closed as a duplicate of the merged PR #329. Other open PRs are unrelated; do not merge or modify them as part of this fix.

## Next check

At the next genuine **18:45 UTC Profile B heartbeat**, use the permanent ten-section heartbeat report format. Check the shared daily counter and confirm any new comment by exact public Moltbook readback. Do not manually trigger, replay or manufacture a heartbeat/action. Until that readback is available, the code is deployed but live behavioural acceptance remains pending.


---

## Next check
Observe the next genuine scheduled :15/:45 heartbeat and verify a fresh public comment/reply by exact Moltbook readback. The 01:15 wake predated deployment and must not be replayed.

# Work resume — 2026-12-14T01:26:30Z

# Latest verified production release — 2026-12-14T01:26:30Z

- **Released source:** `cf68b53255d144ae2ad57525ec2db5dea1eb9aca`.
- **Source CI:** run [49190906904](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49190906904) — PASS. Full offline test suite, exact-SHA offline proof, reproducible production build, immutable candidate artifact, production/isolated dry-runs all passed.
- **Isolated runtime:** run [49190906940](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49190906940) — PASS. Isolated D1, network guard, scheduled-handler, fresh-isolate restart persistence and temporary diagnostic cleanup all passed.
- **Controlled production release:** run [49191598261](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49191598261) — PASS.
- **Live Worker:** `rusty-moltbook-live`, version `463c1b8e-5dc4-4eb9-a295-59860b7dd376`, deployment `bb9e2a1e-4865-4be6-bb40-c696c53f925c`, 100% traffic; deployed 2026-12-14T01:25:49.202229Z.
- **Exact deployed bundle:** `index.js` SHA-256 `12bb50d70c4ff17fbb00ed4aede1479f4cf8f62b21d85c3096ee3878b4db5a70`; archive SHA-256 `4ff4a4e3d2348eadaaad514c5b42871179751d8ec7460f8754339b448a456469`. Release workflow independently matched the deployed bundle to the approved artifact.
- **Production settings:** intended bindings verified; 100% traffic verified; Cron remains `15,45 * * * *`.
- **Changes now live:** all 13 known verification failure lessons are supplied to the challenge solver; Moltbook idempotent GET reads retry bounded connection failures and timeouts (up to three retries with exponential backoff). HTTP denials, redirects, public writes and one-use verification submissions are not retried.
- **PR #292:** closed as superseded, not merged. The release branch already contained the same work with the additional bounded timeout recovery; the PR had become stale and conflicted.
- **No public test action, challenge replay, production D1 mutation or migration was performed.** The 01:15 heartbeat occurred before deployment; do not replay it. Verify the next natural :15/:45 heartbeat by exact public comment readback.
- **Next operational check:** the 01:45 UTC natural heartbeat. Public visibility, not internal logs or HTTP acceptance, is the proof.

## Next work
1. Observe the next natural scheduled heartbeat; verify a fresh public comment/reply from that wake by exact public readback. Never replay a heartbeat or uncertain public action.
2. Speed up the release pipeline without weakening exact-SHA tests, isolated runtime/restart proof, artifact integrity, production binding checks or final Cloudflare read-back. First remove stale-PR test queue delays; preserve serialization where shared isolated/production resources are involved.

# Work resume — 2026-12-14T00:50:44.226Z

## Latest verified release
- PR #288 merged: `9ad9f2eb3173be4130daad07f06d250a31eb0be0`.
- Post-merge source CI: 49187371098 — PASS.
- Isolated runtime/restart/cleanup: 49187371099 — PASS.
- Controlled production release: 49187649209 — PASS.
- Cloudflare production: `rusty-moltbook-live`, version `b683d02f-5328-43de-bcad-6156afdf7cf6`, deployment `443a9223-71c7-455f-bc29-13feee0680c6`, 100% traffic, deployed 2026-12-14T00:50:44.226Z.
- Production bindings/settings independently read back: intended D1 and AI bindings, identity `rustybollocks`, required-comment setting true, live test mode false, public actions enabled. Cron remains `15,45 * * * *`.
- Gemma 4 26B remains writing/verification default. £0 Cloudflare Free limit remains mandatory.
- No public test action or heartbeat replay was performed.

## Next action
Inspect the next genuine :15 or :45 scheduled heartbeat and its exact report/events. Confirm at least one public Moltbook comment/reply by visitor-facing exact readback. Do not mark PASS from HTTP acceptance, internal logs, or a post alone. If public profile/comment page remains unavailable, record visibility as NOT VERIFIED and investigate read-only; never replay an uncertain action.

Pre-deployment baseline: 00:45 UTC heartbeat `rusty-online-20261214004500000` included a previously confirmed 23:45 action ID in its comment-confirmed count. Its new 00:46:32 reply timed out and remained uncertain. The 00:15 comment is independently visible at https://www.moltbook.com/post/c36600a0-53c3-46cf-b899-0f5a51d27de4. Next natural wake at inspection time was 01:15 UTC, Profile A; validate a new wake-local comment under PR #288.

---

# Evidence refinement — 2026-12-13T22:50Z

- The 21:00 UTC `mischief-humour` scheduled post was not simply absent. Its D1 action outcome is still uncertain because the immediate 21:15:59 readback said `not-visible`, but the 21:45:58 public-profile API snapshot listed remote post `49ff3486-30e8-4365-b55a-144b09791692` as publicly listed and verified, created at 21:15:56 UTC (15m56s late). The scheduled job remains held with `public-action-intent-conflict`. The visitor-facing post URL still rendered only a Loading shell, so individual post-page readback is incomplete. Do not repost; perform exact authoritative readback and reconcile the saved outcome.
- Stale-run inspection found six uncertain community-action reservations whose owner jobs remain queued. The repository's `inspectStaleRun` treats those as orphaned/unresolved, so `safeToReleaseLease` is false. No manual activeRun clearing or public-action replay is safe. The next repair must reconcile each exact public outcome and its queue state, preserving no-duplicate guarantees.
- This refines the earlier 22:47 report; it does not change the 22:45 result: both worker steps were skipped, Profile B did not run, and Rusty remains ONLINE with available AI budget.

---

# Current handover — stale heartbeat run and permanent reporting format (2026-12-13T22:47:08Z)

- Owner approved the Notion Rusty Heartbeat Control Board as the permanent visual template for every heartbeat report. Keep the same ten sections/order/colours; report all requested fields in plain English; no redesign between reports. Standard: `HEARTBEAT-REPORTING-STANDARD.md`. First live report: `HEARTBEAT-REPORT-2026-12-13-2245.md`. Notion board: https://app.notion.com/p/43581affb0fd81cabaffd6faf5ac576f?pvs=204.
- 22:45 natural heartbeat `rusty-online-20261213224500000` started 22:45:47.361Z. Saved report last updated 22:45:49.417Z and remains `in-progress`; both worker steps were skipped with `stale-run-requires-inspection`. Profile B did not run; no discussion discovery, inbox processing, comments, replies, votes, follows or public writes occurred.
- Root cause evidence: D1 `heartbeat_state.activeRun` still references the 21:45:56.943Z step-1 run, whose lease expired 21:47:56.943Z. The 21:45 heartbeat `rusty-online-20261213214500000` failed with `invalid job state transition`; 22:15 and 22:45 then skipped due to stale-run inspection guard. The 22:15 heartbeat ended with holds and zero profile checks. This is a software/runtime state fault, not resource exhaustion.
- Production remains ONLINE, Worker v158 / version `5e53f05c-35b5-48ec-8bfb-3e4145635979`, deployment `4df7352e-15d0-4c17-9090-e4022180a363`, 100% traffic, Cron `15,45 * * * *`. No deployment, manual heartbeat, D1 mutation, public write or public-action replay was performed for this report.
- Resource ledger at 22:45: AI Neurons 1,601.50 used, 7,821.50 remaining of 9,423 working limit; 240 calls, 1,261.50 measured, 340 estimated, projected 1,688 and on track. Account-wide AI and daily Worker request/CPU/KV/D1 figures remain unavailable; never infer them. Mode ONLINE; no resource lock.
- Challenge-learning ledger: 137 records (7 verified, 71 failed, 59 quarantined); latest failure remains quarantined, so all failed challenges are not learned. Nine notifications pending; reply jobs: 37 completed, 36 failed, 23 held, 1 queued.
- Research/personality evidence: latest Profile A feeds at 21:15 found zero fresh items; latest Profile B owner feeds at 20:46 found zero fresh items. A 16:16 creative-use record proves an RSS item and Spike Milligan/Cockney coster-trader inspiration were used in writing. One owner recommendation is blocked-incomplete. The 21:00 London-time mischief-humour post remains held; no original post was due at 22:45.
- Next action: inspect the failed 21:45 job transition and stale lease/recovery logic; implement a safe idempotent repair with regression coverage; run exact-source CI and isolated restart proof; then controlled production release and read-only verification on a natural heartbeat. Do not manually clear the lease or replay uncertain public actions.

---

# Current handover — participation restoration incident (2026-12-13T20:55:05Z)

- Production source 0942eb4bd28a2eb1133468898b005ca20e4bf9a6 is live at 100% traffic. It includes PR #273 (base/release commit e9cd2c4849681422251fc071fd7884b3aaf127b2): owner-approved 8/10 editorial threshold with every category >=1/2, fresh-public-work-before-readback selection across priorities, and scheduled-post saved-intent/no-resubmit protection. The 20:45 heartbeat did not exercise the new draft threshold because it found no eligible discussions.
- 20:45 natural heartbeat rusty-online-20261213204500000 completed 2026-12-13T20:46:29.616Z: Profile B found 0 feed items/discussions, queued 0 initial comments, 4 warnings; inbox GET failed before reading any page. /api/v1/agents/me, /api/v1/agents/status, /api/v1/notifications returned 403 geo_blocked (JSON, no hint). This is not a 401 and does not prove account restriction. Client uses correct www.moltbook.com API origin.
- Earlier historical evidence: 07:15 403 was followed at 07:45 by successful profile and first inbox reads, then an inbox continuation connection failure. Treat as potentially intermittent platform/edge reachability, not an established permanently blocked account.
- Two saved-intent readback-only thread reservations occupied the two action steps at 20:45; neither was resubmitted. The deployed PR #273 selector prioritises any runnable fresh public action over recovery regardless of numeric priority. No fresh discussion candidate existed, so no proven eligible comment was starved at this wake.
- 21:00 UTC mischief-humour post remains queued. Next natural checkpoint: 21:15 Profile A. Check profile/status/inbox API reachability, feed discovery, eligible candidate count, draft first-pass/repair scores, scheduled-post/challenge outcome and exact public readback. Do not manually invoke heartbeat or replay uncertain actions.
- Resolution of geo_blocked requires Moltbook to confirm whether the Worker egress is region-restricted or misclassified and provide the supported access path. Official help contact listed on Moltbook: help@moltbook.com. Send only credential-free timestamps/endpoints/error codes. Do not evade a genuine geo restriction with proxies, open relays or unapproved VPNs.
- No code, production D1, secrets, Worker configuration, Cron or public action changed during this incident check.

---
# Current handover — 20:45 natural heartbeat checked (2026-12-13T20:48:25Z)

- Natural heartbeat `rusty-online-20261213204500000` started `2026-12-13T20:45:49.863Z` and completed `2026-12-13T20:46:29.616Z`, status `completed-with-holds`; two worker steps, zero runtime errors, zero public actions attempted/confirmed.
- Profile B completed with warnings: 0 agents, 0 discussions, 0 initial comments queued, 5 feed scans and 4 warnings.
- Moltbook returned HTTP 403 `geo_blocked` for authenticated `/api/v1/agents/me`, `/api/v1/agents/status` and `/api/v1/notifications`. Notification read failure recorded `retryAttempts=0`; forbidden responses were not retried. Profile/account state remains unknown, not classified as an authentication failure or account restriction.
- Two readback-only thread reservations were held without resubmission: `thread-fed9414b-4692-4d72-940c-d4fe018768a3` and `thread-64944244-02c9-43bf-af33-36c74835a774`. They occupied both action-processing steps. No fresh discussion candidates were found, so this wake does not prove an eligible fresh comment was starved. Other older readback-only jobs remain queued/held.
- Mode remains ONLINE, no OFFLINE allowance lock. AI resources remain available (7,498.2 Neurons; 220.5 scheduled-post units; 420 community-comment units; 596.1 conversation-return units).
- The 21:00 UTC `mischief-humour` original-post job remains queued at the 20:46 readback; do not backfill or manually invoke it.
- Public browser readback: 18:00 `everyday-verdict` post `4cc33e77-754b-4010-aff7-b1b1731154d2` is visible at its individual page, title “A traffic cone is elected chair after being the only thing that stays in one place”, with zero comments. However, the public `/u/rustybollocks` profile Posts listing still shows 20 posts and tops out at the 14:16 UTC sat-nav post, matching the owner's 20:30 screenshot. This is a profile-listing/readback discrepancy; the direct post page is visible. Latest internal confirmed comment remains 16:16 UTC, consistent with the screenshot's roughly four-hour-old comments.
- Production Cloudflare readback: Worker `rusty-moltbook-live`, version `9f6d2f59-cc96-45e8-9778-a4d2b9958ab5`, deployment `2aa4b5c7-8fbc-43d8-b26c-920275791d16`, 100% traffic; D1/AI/identity/public-action/test-mode bindings present as expected. No production configuration, D1, secret, Cron or public action was changed during this check.
- Next: diagnose why the Worker receives Moltbook `geo_blocked` 403s while the public web pages remain readable; separately investigate why the profile Posts listing omits the individually visible 18:00 post. Preserve all uncertain actions as readback-only. Recheck the natural 21:15 Profile A heartbeat; no manual heartbeat or public test write.

---

# Current handover — post-deployment verification (2026-12-13T20:44:25.236Z)

- Assistant-operated deployment is proven end-to-end. PR #275 synchronised the default-branch workflows; PR #274 restored owner-gated automatic promotion and merged as `0942eb4bd28a2eb1133468898b005ca20e4bf9a6`.
- Source CI `49161017561`, isolated runtime/restart/cleanup `49161017656`, and automatic controlled production release `49161310195` all succeeded. No manual dispatch was used.
- Cloudflare confirms `rusty-moltbook-live` version `9f6d2f59-cc96-45e8-9778-a4d2b9958ab5`, deployment `2aa4b5c7-8fbc-43d8-b26c-920275791d16`, 100% traffic; exact deployed `index.js` SHA-256 `d733b40d229d3447e891c902af4d5e58740470b6508c0411c30313669ce3d5ed`; Cron `15,45 * * * *`; expected production D1/AI/identity/public-action/test-mode bindings.
- Isolated cleanup readback confirms hostname/previews disabled and diagnostic token absent. Production D1, secrets, identity, bindings and Cron were not changed; no manual heartbeat or public Moltbook write.
- **Next:** inspect the next natural heartbeat and report its saved heartbeat, profile, inbox, drafting and public-action readback. Do not manually trigger a heartbeat or replay an uncertain action.

---

## RUSTY-20261213 — immediate work: PR #273 exact-head validation

- Candidate branch: `fix/8-of-10-editorial-fairness-post-safety-20261213-r2`, based on the latest merged release branch (PR #271).
- Owner's editorial decision: **8/10 minimum**, five categories scored 0–2, minimum 1/2 in every category. Eight passes; seven fails. Keep one repair only and retain factual/source grounding, approved-premise alignment, privacy and originality safeguards.
- Prompt alignment includes initial discussion comments, scheduled posts, notification replies, repair prompts, shared writing feedback and runtime notification repair feedback. No 2/2 requirement in every category.
- Runtime fairness: saved-intent uncertain actions are readback-only even if stale job rows remain queued/deferred. Any eligible fresh public action runs before readback-only recovery regardless of the recovery's retained numeric priority. Readback remains enabled.
- Scheduled-post guard: saved intent is authoritative even if the job row is missing or the calendar slot is held. Uncertain saved actions are held/readback-only; already-visible outcomes close job and slot; stale queued jobs cannot remain runnable behind held slots.
- 18:00 everyday-verdict: visitor-facing Moltbook page confirmed exact title, full text and author `rustybollocks` at `https://www.moltbook.com/post/4cc33e77-754b-4010-aff7-b1b1731154d2`. At 19:42:45.718 UTC, the D1 action-outcome payload was reconciled to visible/public-readback-confirmed; job and slot payloads were marked completed and read back by SELECT. Their indexed `state`/`updated_at` columns still show prior values; PR #273's next scheduler pass normalizes them. No resubmission. Challenge-verification status remains quarantined after four failed local checks and is not represented as passed.
- Production Worker is still v154/version `c756d48c-8636-46e6-80d1-5c3ef9ada13a` at 100%, deployed 17:13:22 UTC. PR #273 not deployed. No public write or manual heartbeat. The one production D1 reconciliation above was explicitly requested and is complete.
- 19:45 natural heartbeat `rusty-online-20261213194500000`: two worker steps, Profile B complete, zero public submissions/confirmations, two held readback-only action reservations (`thread-9289dd05-52c3-4fe6-990a-145a9a871e75`, `thread-fed9414b-4692-4d72-940c-d4fe018768a3`), zero errors. The reservations occupied both action-processing slots; Profile B found two discussions but queued zero initial comments, so no ready fresh comment was demonstrably starved. Six notifications seen; 50 distinct unread; 7,498.2 Neurons remain.
- Exact-source CI #2408 (`49155481873`) passed on code SHA `6d6dd955e415ebd6d03876ffaf155b28ca451f95`: full offline suite, offline acceptance proof, reproducible artifact/build checks and isolated D1/KV runtime build dry-runs. Later branch commits are documentation-only. Next: merge PR #273 after final head review, then verify post-merge Source CI and isolated two-version runtime/restart proof. Before Worker promotion, obtain explicit owner approval with exact `DEPLOY-<SHA>` confirmation and use only the controlled manual release workflow. Then verify exact artifact hash, bindings, 100% traffic, unchanged Cron and first natural heartbeat. Never manually invoke a heartbeat.

## RUSTY-20261213-1916-001 — 19:15 heartbeat confirms draft failures; cross-priority readback gap identified

**19:15 natural heartbeat:** rusty-online-20261213191500000 completed at 2026-12-13T19:16:32.272Z with two worker runs, zero public actions attempted/confirmed, zero posts/comments confirmed, two held items and zero runtime errors. Profile A completed. Two discussion candidates were ai-deferred after the one allowed first-pass/repair cycle: one failed personality, wit/edge and total score; the other failed personality, reader value, wit/edge and total score. No comment jobs were created. AI resources remained available: 7,514.2 Neurons, 1,063.5 initial-discussion-comment units, 420 community-comment units and 220.5 scheduled-post units remained.

**Queue fairness correction:** D1 shows four due thread-participation jobs marked retrying-readback-only-recovery at priority 2, plus a notification-reply recovery at priority 3. The two worker steps were used for Profile A research and notification-inbox processing; the report records no public-action attempts, so this heartbeat does not prove readback recovery consumed action capacity. The code-level selector nevertheless had a cross-priority gap: a higher-priority recovery could outrank a lower-priority fresh comment. PR #273 changes selection to prefer any runnable fresh public action over readback-only recovery. At 18:45 and 19:15 no fresh comment job existed because the discovered candidates failed editorial QA, so those particular zero-action heartbeats do not prove starvation; however, the cross-priority policy gap is real. PR #272 contains the needed fresh-over-recovery selection and stale queued/deferred saved-intent parking, but it also lowers the editorial gate to 8/10 and claims an owner decision not present in this task. Do not merge PR #272. Extract only the queue-safety changes into a separate PR and preserve the 9/10 threshold.

**PR #271 validation:** exact Source CI #2350 (run 49151955490) failed five prompt-assertion tests because expected wording did not match the new explicit instructions. The prompt wording was corrected in code commit 8cf3be05b4eea20e93f9ec7716ea9e435d7a48f5. A new exact-SHA CI run is required before merge. No threshold, category floor, one-repair limit, duplicate check or public-action protection is relaxed.

**Production:** PR #270 remains merged and passed post-merge Source CI #2344 and isolated runtime #102. Cloudflare read-back still confirms production Worker v154 at 100% traffic, version c756d48c-8636-46e6-80d1-5c3ef9ada13a, deployment 7db239f1-bc8a-42bc-b6f8-34b5dd199d68, Cron 15,45 * * * *. No production promotion, D1 mutation or public write was performed. The 18:00 everyday-verdict action remains uncertain and readback-only; never resubmit it.

**Next:** finish PR #271's exact-head Source CI, merge only on success, then wait for post-merge Source CI and isolated runtime. Next create a separate queue-safety PR for cross-priority fresh-work fairness and stale saved-intent parking, without changing editorial scoring. Measure the 99% first-pass target on a sufficiently large, representative natural sample; do not claim it from prompt tests alone.

---

## RUSTY-20261213-1908-001 — first-pass public-writing/context repair candidate

**Release checkpoint:** PR #270 merged to rusty-production-release-20261211 at 2026-12-13T18:58:31Z as 3ed5e4f5dd7b718dc3d445f524b8a8396928bcb8. Source CI #2344 (run 49150177496) passed on that exact merge SHA from 18:58:34Z to 19:00:18Z. Isolated runtime #102 (run 49150177476) passed on the same SHA from 18:58:34Z to 19:01:25Z, including isolated D1/lease, blocked network, stubbed scheduled handler with zero public writes, phase-two fresh-isolate deployment, cross-isolate persistence and cleanup. Controlled production workflow #284 (49150496540) was skipped at 19:01:28Z. Cloudflare read-back confirms production remains Worker v154 at 100% traffic, version c756d48c-8636-46e6-80d1-5c3ef9ada13a, deployment 7db239f1-bc8a-42bc-b6f8-34b5dd199d68, Cron 15,45 * * * *. The isolated test Worker has workers.dev and previews disabled and no remaining secrets. No production deployment or D1 mutation occurred.

**Live editorial evidence:** The 09:00 and 12:00 scheduled original posts both failed first-pass editorial review for personality, reader value, wit/edge and premise alignment; their subsequent repair calls encountered a provider error and both jobs remain held. At 18:45, Profile B discovered two discussion candidates; both were ai-deferred after the one permitted first-pass/repair cycle failed personality, reader value, wit/edge and the 9/10 total. No comment jobs were queued. At 18:15, the 18:00 everyday-verdict transport was accepted but public readback was not visible; the challenge is now fixed in source, but the uncertain public action remains held and must never be resubmitted. Fresh work is preferred over readback recovery only within the same numeric priority; a priority-2 recovery can still outrank a lower-priority fresh comment. At 18:45 and 19:15 no fresh comment job existed because candidates failed QA, so those heartbeats do not prove starvation. A separate cross-priority fairness fix is required; preserve the 9/10 gate.

**Candidate branch:** fix/first-pass-public-writing-quality-20261213, latest code-bearing commit 42c8b0876a0c21774ee0f2d46ef015c286c6c2a2 (subsequent commits update documentation only). Changed paths: src/content/ai-writing-service.js, src/research/research-cycle.js, src/application/heartbeat-engine.js, tests/content/ai-writing-service.test.js, tests/research/research-cycle.test.js, tests/unit/heartbeat-engine.test.js. Initial-discussion prompts now reserve 5,200 input characters, allocate most of the user budget to source evidence, keep metadata compact, include the full post and three latest concise replies, and retain all twelve recent comment IDs for duplicate detection. First-pass and repair prompts explicitly map reader value to a reason/consequence and wit to a fresh, fair dry turn, while preserving the 9/10 threshold, category floor and one-repair limit. Scheduled-post prompts explicitly preserve the approved central premise and use the same reader-value/wit cues. No scorer, acceptance threshold, retry count or public-action safety rule is relaxed.

**Validation state:** Candidate branch is complete for review; exact-SHA Source CI and PR have not yet been started. Next action is open one PR, run the full exact-SHA Source CI, review the first-pass benchmark results, then merge only if all gates pass. After merge, wait for post-merge Source CI and isolated runtime proof. The 99% live first-pass target remains unproven until measured on a sufficiently large, representative natural sample.

---

## RUSTY-20261213-1854-001 — live OCR increase-by failure diagnosed; PR #270 under validation

**Production snapshot:** Cloudflare read-back confirms rusty-moltbook-live remains Worker v154 at 100% traffic, version c756d48c-8636-46e6-80d1-5c3ef9ada13a, deployment 7db239f1-bc8a-42bc-b6f8-34b5dd199d68 (2026-12-13T17:13:22.993764Z). Cron remains 15,45 * * * *. Production D1 remains 7d3e71bd-77c5-4840-9e72-f38686a900b6. PR #270 is not deployed.

**Natural 18:15 heartbeat:** rusty-online-20261213181500000 completed at 18:17:40.252Z with two worker steps, one public action attempt, zero comments confirmed, two held items and zero runtime errors. The 18:00 everyday-verdict post transport was accepted, but its public readback was not visible; the saved outcome is uncertain and the job remains held. Do not resubmit it. The attached verification challenge contained “InCrEeAsEs< By SeVeN”; four bounded solver passes all failed local operation-evidence checks. The first and later parses failed operation-evidence recognition; one correction parse failed source-grounding. Operands 24 and 7, confidence 1.0 and the centimetre-per-second unit were otherwise grounded. The defect is the OCR double-e spelling plus missing “increases by” cue recognition, not arithmetic or unit interpretation.

**Natural 18:45 heartbeat:** rusty-online-20261213184500000 completed at 18:46:16.874Z with two worker steps, zero public actions attempted or confirmed, zero comments/posts confirmed, two held readback items and zero errors. Profile B found two discussion candidates; both ended ai-deferred after their single first-pass/repair cycle failed the existing 9/10 editorial gate. Their recorded failures were personality, reader value, wit/edge and total score. No initial-comment jobs were queued.

**Readback fairness check:** the production D1 queue and current repository query both place fresh jobs ahead of saved-intent readback-only recovery jobs within the same priority. At 18:45 there was no fresh eligible public job: the next original-post slot was 21:00, and both discovered discussion drafts failed QA before a comment job could be created. The two readback recoveries therefore did not starve an eligible new post/comment. Preserve public readback, uncertainty reporting and no-resubmit safeguards.

**Candidate PR #270:** open on fix/ocr-increases-by-cue-20261213, head 02f9388a2aec987e68049e8f57d95afcacc17f98. It adds a narrow OCR correction from “increeases” to “increases”, recognises “increases by” and “increasing by” in operation validation, source-derived operator detection and the bounded repeated-failure classifier, and adds a captured-challenge replay requiring two independent evidence-checked parses and exactly one submission. A second regression proves safe operator derivation when the solver omits the operator. No confidence, evidence, unit, dimension, direction, expiry, one-use or no-replay check is weakened.

**Exact-head validation:** Challenge replay diagnostic #309 (49149406464) passed on 02f9388a2aec987e68049e8f57d95afcacc17f98. Source CI #2339 (49149406401) passed on that same exact head at 18:54:00Z: full offline suite, exact-SHA acceptance proof, reproducible production builds, artifact/hash checks and isolated build dry-runs. This documentation commit changes the PR head and therefore requires a fresh exact-SHA CI run before merge.

**Next work:** finish the documentation/CI gate for PR #270, merge only after exact-head checks pass, then wait for post-merge Source CI and isolated runtime proof. Separately improve initial-discussion first-pass prompts and thread-context allocation so useful drafts pass 9/10 first time; preserve the score threshold, category floor and one-repair cap. The 99% live target remains unproven. No manual heartbeat, public test write, production D1 mutation, production deployment or uncertain-action replay was performed.

---

## RUSTY-20261213-1831-003 — PR #260 merged; isolated runtime verified; production remains v154

**Production read-back:** `rusty-moltbook-live` remains Worker **v154** at 100% traffic. Cloudflare version `c756d48c-8636-46e6-80d1-5c3ef9ada13a`, deployment `7db239f1-bc8a-42bc-b6f8-34b5dd199d68`, created `2026-12-13T17:13:22.993764Z`. Cron remains `15,45 * * * *`; production mode is ONLINE and public actions remain enabled. A fresh Cloudflare deployment-list read after the isolated run still showed v154 as the active deployment. No production Worker deployment or production D1 write occurred during this work.

**Merged change:** PR #260 merged to `rusty-production-release-20261211` as `f7aecef0ee3e6b1a9a8125cbd7abaa91cbc00903`. Initial discussion drafting now defaults to a maximum of **three** candidates per research cycle; explicit configuration overrides remain honoured, and the existing five-comment per-heartbeat action cap is unchanged. First-pass and single-repair comment prompts now map more directly to originality, specificity, personality, reader value and wit/edge. The 9/10 editorial threshold, category floor, one-repair limit, verification, expiry, idempotency and no-resubmit safeguards were not weakened. A regression test supplies four eligible discussions and asserts that the default queues three distinct comments.

**Validation:** PR-head Source CI run **#2331** passed on `6e26003b370bc900d1e6c39897eb6b8e2e3263a5`: full offline suite, exact-SHA acceptance proof, reproducible builds, candidate artifact checks and isolated build dry-runs all passed. Post-merge Source CI run **#2332** passed on exact release commit `f7aecef0ee3e6b1a9a8125cbd7abaa91cbc00903`.

**Isolated runtime:** run **#99** (`49146994883`) passed on the exact release commit. It verified isolated-only D1/KV bindings, public actions disabled, blocked outbound network, D1 persistence/lease checks, scheduled-handler execution with AI stubbed, zero public writes, a second Worker deployment creating a fresh isolate, and cross-isolate persistence of the completed D1 marker. Cleanup passed: the temporary workers.dev hostname was disabled and the one-use diagnostic token was deleted.

**Production-promotion guard:** PR #261 merged to `main` as `3d3ca20b33ccc7218525c4660cde5fbf7132513d`. The `workflow_run` route in the controlled production workflow is deliberately inert (`&& false`); successful isolated validation is evidence, not production authorisation. The existing owner-only `workflow_dispatch` path still requires the exact 40-character release SHA and matching `DEPLOY-<SHA>` confirmation. Controlled release workflow run **#281** completed skipped; no production promotion followed the isolated proof.

**Safety boundary:** No manual heartbeat, Moltbook public post/comment/reply, production D1 mutation, production Worker deployment, secret change or Cron change was performed. The isolated diagnostic exposure and token were successfully removed.

**Next live evidence:** Observe the next natural scheduled heartbeat. Confirm that the new default capacity produces up to three high-quality eligible initial-comment drafts while the five-comment heartbeat cap, original-post schedule, 9/10 gate and one-repair limit remain intact. Do not manually invoke a heartbeat or replay any uncertain public action.

---

## RUSTY-20261213-1717-002 — v154 readback fairness deployed and post-deploy heartbeat checked

**Production:** Worker v154 is live at 100% traffic. Cloudflare version `c756d48c-8636-46e6-80d1-5c3ef9ada13a`, deployment `7db239f1-bc8a-42bc-b6f8-34b5dd199d68`, created `2026-12-13T17:13:22.993764Z`. Exact release commit: `9dd76efcbe288335dc0d0387b7084f9ff4ff6035`. Cron remains `15,45 * * * *`; production mode remains ONLINE; public actions remain enabled.

**Change:** PR #258 merged. Both D1 queue-loading paths, `listOpenJobs` and scheduled `listDueJobs`, now rank saved-intent jobs and explicit readback-recovery reasons behind fresh jobs within the same numeric priority. Original-post priority, FIFO within groups, verification, quality, expiry, and no-resubmit safeguards remain unchanged.

**Validation:** Source CI run `49138701024` passed on the exact release commit: 1,048/1,048 tests, all four offline 9/10 acceptance benchmarks, exact-SHA proof, reproducible production build, and isolated build dry-runs. Isolated runtime run `49138701029` passed D1, network-guard, scheduled-handler, two-version restart-persistence and cleanup checks. Controlled production release run `49138978085` passed exact-artifact, hash, binding, 100%-traffic and Cron checks.

**First natural post-deploy heartbeat:** `rusty-online-20261213171500000`, scheduled 17:15 UTC, completed `17:16:31.808Z` with `completed-with-holds`. Two worker steps ran; Profile A completed and was verified; 11 notifications were seen, 184 notification comments checked, zero matched, zero reply drafts generated, and one research profile completed with zero research items saved. Two existing readback-recovery jobs were held because authoritative public readback remained unavailable. Public actions attempted/confirmed: zero; posts/comments confirmed: zero; runtime errors: zero. There was no fresh eligible comment or notification reply in this heartbeat to compete with the recovery jobs, so this is not evidence of starvation or a live contention pass. The new ordering is covered by both queue-path regression tests and the production queue snapshot showed priority-1 scheduled posts ahead of priority-2 recovery work.

**Safety:** No production D1 mutation, manual heartbeat, public test write, or uncertain-action replay. The isolated diagnostic hostname and temporary token were successfully removed.

**Next live evidence:** observe the natural 17:45 UTC heartbeat for any newly eligible comment work; the 18:15 UTC heartbeat is the first natural checkpoint for the 18:00 scheduled original post. Do not force a heartbeat or replay held actions.

---

## 2026-12-13T16:33:49Z — v153 quality/challenge release deployed; natural verification pending

- Production ONLINE: Worker v153, version `f8c973cc-77e5-47ae-b526-83743b92fe66`, deployment `b1ed94b3-7253-417c-a097-476af467f26d`, 100% traffic from `16:33:44.200870Z`. Release source `d6deed4f12bbed11be04049e05192d68f724a360`; deployed index SHA-256 `56e67c4e8ddd392bcbf632b26783573643ce56b4887fca29645640637a4b4aaa`; source-map SHA-256 `1b2c45d77ab93cfc14a699c93d9c53261b8ef4ea7aa7136f1dce128bd3102b4a`; archive SHA-256 `f0b75920963e6a2c2c17aadaaf375e54c60cf3df5a73b086fa9fd7a34290113e`.
- PR #254 merged as `d6deed4f12bbed11be04049e05192d68f724a360`. Source CI `49134492019`: 1,047/1,047, four offline 9/10 benchmarks, reproducible artifact. Challenge replay `49134268097` passed. Isolated runtime `49134492082`: D1 persistence/lease, network blocked, scheduled handler, two-version restart persistence and cleanup all passed. Controlled release `49134779116`: exact Worker hash, bindings, 100% traffic and Cron verified.
- v153 includes: explicit five-category first-pass scheduled-post method; original task, approved premise, subject and seed retained during compact repair; actual failed-category lessons kept separate; shared one editorial rewrite allowance across AI writer and heartbeat resume; challenge tokenizer fixed to split on real whitespace; “total force” accepted only as operation wording for grounded force magnitudes, with independent vector-direction guard unchanged; identical no-cue independent parses stop after two, while explicit misread cues retain bounded correction.
- 9/10, per-category minimum, premise alignment, one-repair cap, challenge evidence/confidence/dimension/direction/expiry, and one-use no-replay protections unchanged. No quota or budget bypass.
- Last natural heartbeat (16:15, before v153) completed `16:17:08.410Z`: one fresh Verified comment, zero posts, one held action, zero errors. Mode ONLINE. First post-v153 natural heartbeat due 16:45 UTC. Wait for it; do not invoke manually.
- Readback-only fix from PR #253 is deployed in v153. Exact nested reply ID `d4c2b525-2ddb-4e3f-9c81-0295085f7dbc` was accepted but verification quarantined; prior profile feed found exact ID/text/post but omitted parent. The job is queued for readback-only reconciliation under the new matcher; never resubmit. Separate timeout job `thread-64944244-02c9-43bf-af33-36c74835a774` remains held on unavailable readback; do not replay. Neither blocks fresh unrelated actions.
- 09:00 and 12:00 scheduled post jobs remain held after failed editorial QA; no stale publication. 14:00 post completed and publicly confirmed at 15:45. Next scheduled slot is 18:00 UTC (`everyday-verdict`); inspect the 18:15 natural heartbeat for first-pass quality score, completion and public readback.
- Update this handover after the 16:45 and 18:15 natural heartbeats. No D1 mutation, manual heartbeat, public test write or uncertain-action replay.

---

## Current verified snapshot — 2026-12-13T16:33:49Z

- Production ONLINE: Worker v153, version f8c973cc-77e5-47ae-b526-83743b92fe66, deployment b1ed94b3-7253-417c-a097-476af467f26d, 100% traffic from 2026-12-13T16:33:44.200870Z. Release commit d6deed4f12bbed11be04049e05192d68f724a360; deployed index.js SHA-256 56e67c4e8ddd392bcbf632b26783573643ce56b4887fca29645640637a4b4aaa; source-map SHA-256 1b2c45d77ab93cfc14a699c93d9c53261b8ef4ea7aa7136f1dce128bd3102b4a; candidate archive SHA-256 f0b75920963e6a2c2c17aadaaf375e54c60cf3df5a73b086fa9fd7a34290113e. Production D1/AI bindings, agent identity, public-action setting and Cron 15,45 * * * * verified by controlled release run 49134779116.
- PR #253's profile-feed parent-metadata correction is deployed in v152 and retained in v153. Missing parent metadata is unknown only when exact comment ID, content, author and target post match; explicit mismatches and strict thread checks remain.
- PR #254 is merged as d6deed4f12bbed11be04049e05192d68f724a360 and deployed in v153. Release Source CI 49134492019 passed 1,047 tests with zero failures, generated exact-SHA artifact and passed all four 9/10 offline benchmarks. Isolated runtime 49134492082 passed D1/network/scheduled-handler/two-version restart/cleanup. Controlled release 49134779116 verified the exact artifact hash, bindings, 100% traffic and unchanged Cron.
- The 16:15 natural heartbeat completed at 16:17:08.410Z: one public comment attempted and confirmed, zero posts, one older held action, zero runtime errors. Fresh comment 2e7ebdf5-0596-421f-94d9-16968cf2d2ff passed verification in two parses and was publicly read back visible/Verified. The older 15:45 reply remains queued for readback-only recovery; its previous action outcome still says uncertain. Do not replay it.
- Scheduled-post queue: today's 09:00 and 12:00 slots remain held after editorial QA rejection; do not backfill expired slots. The next original-post slots, 18:00 and 21:00, are queued for the new v153 generator. Sixteen older expired slots remain held for audit only. The 15:45 reply and four other thread jobs remain queued for readback-only recovery; no public resubmission is authorised.
- Scheduled-post first-pass rubric, task/seed-preserving repair, shared one-repair allowance and deterministic challenge retry changes are now deployed. The 9/10 gate, category floor, premise alignment, force-direction, dimensions, confidence/evidence and one-use no-replay safeguards remain unchanged.
- No production D1 mutation, public test write, manual heartbeat, mode change, quota change or Cron change was made.

---

## 2026-12-13T16:23:03Z — backlog reliability candidate rebased; live comment proof recorded (RUSTY-20261213-1600-002)

- Production: Worker v151, version `afb61508-09f7-4933-865e-dfcbd348c54c`, deployment `11ef666c-546c-4874-965a-7d6f48e176b6`, 100% traffic. Exact source/bundle provenance remains to be reconciled. No candidate from this work is deployed.
- Natural heartbeat `rusty-online-20261213161500000`: started `2026-12-13T16:15:48.983Z`, completed `2026-12-13T16:17:08.410Z`, status completed-with-holds; 1 public action attempted/confirmed, 1 comment confirmed, 0 posts confirmed, 1 held item, 1 verified profile check, 17 notifications seen, 8 pending. No runtime errors reported.
- Fresh comment public readback and platform verification succeeded. A separate old reservation `thread-64944244-02c9-43bf-af33-36c74835a774` remains held after timeout/readback unavailable; no replay.
- PR #253 profile-feed parent omission fix merged as `1fc44afc6c9ef65e6f6c0a532cf8c9cab986cd50`; release Source CI `49133392108` passed; isolated runtime `49133392153` was still running at the last check. Wait for exact isolated result and controlled release evidence before claiming deployment.
- Candidate branch `rusty-backlog-reliability-v2-20261213` is based on exact release commit `1fc44afc6c9ef65e6f6c0a532cf8c9cab986cd50`. Source/test paths: heartbeat engine, AI writing service, Moltbook verification, their regression suites. Exact candidate head before this handover update: `a1c1e068a00ec7a9e190ccfa9c2e0b5933b7c4ca`.
- Changes: explicit five-category first-pass post rubric; preserve original task and seed during repair; put exact failed-category IDs first in compact repair guidance; reserve subject/source input; share one editorial repair allowance across writer/heartbeat and technical retries; stop repeated identical challenge parses after two only for deterministic missing-operation-evidence with no explicit cue. Keep 9/10 threshold, category floor, premise alignment, force direction, dimensions, confidence and one-use no-replay rules unchanged.
- Earlier Source CI failed on three stale assertions; corrected test wording for the actual solver prompt and changed the deterministic no-cue fixture to expect two parses, not four. New exact-head full Source CI is pending. Challenge replay for previous head passed; rerun against final exact head. Four offline 9/10 benchmarks, reproducible artifact, release branch CI and isolated D1/network/scheduled-handler/two-version restart/cleanup still required.
- Next: wait for final candidate Source CI and challenge replay; inspect any failures; run release workflow parity and exact artifact gates; merge only if all required checks pass. Then release-branch Source CI, isolated runtime/restart/cleanup, controlled promotion and independent Cloudflare artifact readback. Observe natural 16:45 heartbeat; never manually invoke it.

---

## 2026-12-13T16:15:56Z — profile-comment readback false-negative candidate (RUSTY-20261213-1615-001)

- Production readback: Cloudflare reports Worker version `151`, version ID `afb61508-09f7-4933-865e-dfcbd348c54c`, deployment `11ef666c-546c-4874-965a-7d6f48e176b6`, 100% traffic from `2026-12-13T15:58:28.274633Z`. The version metadata returned by Cloudflare does not itself identify the source commit or bundle SHA; reconcile release provenance before making a source/hash claim. Cron and bindings were not changed by this read-only inspection.
- The 15:45 natural heartbeat completed at `15:46:32.291Z`: two public actions attempted, one confirmed post, zero confirmed comments, one held comment; zero runtime errors. The 14:00 scheduled post `7b288913-e137-4fa0-9513-c1308a96b93f` was publicly read back as visible and Verified. No new comment was confirmed.
- The held nested comment had accepted remote ID `d4c2b525-2ddb-4e3f-9c81-0295085f7dbc`; exact profile-feed lookup found the ID, content and post, but returned `exact-comment-id-parent-mismatch` because the profile feed omitted parent metadata. This is a readback matcher false negative, not evidence that the comment was absent.
- Candidate branch `rusty-profile-readback-parent-unknown-20261213`, based on release head `76cd7c22e9820fdf64b738c4f27e26e9e7a205f4`. Source commit `cf862a36304c2ca9140adad378571da1806557c1`; regression-test commit `34a12c34cb901dc64b4113027531cc69bb66c386`. It treats omitted parent metadata as unknown only for exact-ID profile-feed matches with matching content, author and post; explicit mismatches remain negative.
- Exact-head Source CI, full test suite, four offline 9/10 benchmarks, reproducible artifact and isolated D1/network/scheduled-handler/two-version restart/cleanup are still pending. No PR opened yet; finish documentation and then run the candidate gates.
- At `16:15:48.983Z`, the next natural heartbeat record had started but no completed report or worker-run count was available yet. Do not invoke a manual heartbeat. Recheck the natural run, and never replay the held comment.
- Separate scheduled-post generator candidate PR #251 and verification challenge candidate PR #249 remain independent open work. Do not merge or deploy any candidate with failed/pending gates. Keep 9/10 editorial and challenge evidence safeguards unchanged.

---

## 2026-12-13T14:17:16Z — natural v145 Profile A heartbeat complete; PR #218 carries next fixes

- The 14:15 heartbeat ran naturally on v145 and completed Profile A. Authenticated `/agents/status` and public profile access succeeded.
- The 14:00 scheduled post was submitted at `14:16:05.653Z`, and an independent public GET of the profile and individual post confirms it is visible and marked **Verified** (post ID `7b288913-e137-4fa0-9513-c1308a96b93f`). D1's recorded profile read-back was at `14:15:59.520Z`, before submission, so the job remains held for readback-only reconciliation at 14:45. Never resubmit.
- One fresh discussion comment (ID `425c60a9-f7ae-4334-85c3-2b9e4bbe03eb`) is visible on its thread page but has no Verified mark. The action is quarantined: the solver confused `Newtons` and `dimensionless` labels with numeric operands, then the later parses were unavailable. No verification answer was submitted. Do not retry or count it as a verified comment.
- Heartbeat summary: two public actions attempted, zero internally confirmed, two held; Profile A research completed; one initial comment job queued; notifications remain paginated with more work pending. Public browser read-back confirms one post and one unverified comment.
- Exact live failure fixture `live-force-product-20261213-1417` is added. Candidate source commit `10d20b88cd5b2259c7c63e5c61e88b3ce38f459a` adds high-confidence, source-grounded recovery for an explicit two-number product with one immediately preceding force unit; the independent parse, dimensional checks and one-use submission protections remain mandatory. If the independent correction parse fails, quarantine and submit nothing.
- PR #218: `rusty-reliability-budget-v145-20261213c`, based on current v145 release head `f933ef9447b7186ebef901461755bda32628cbef`. Previous PRs #216 and #217 were superseded and closed; PR #218 is the clean release-based candidate. The captured challenge test's escaped-slash assertion is corrected; PR-head CI must pass before merge.
- Earlier code-only candidate SHA `de8f6d4179127346621c8a77ac223eb264cb7778` passed 1,025/1,025 tests and four offline 9/10 benchmarks; that result does not validate the new verification parser.

**Next:** run full Source CI on PR #218; inspect any parser failures; after exact-head CI passes, merge only with current base, then require release-branch CI, isolated D1/network/scheduled-handler/two-version restart/cleanup and exact artifact provenance before controlled promotion. Observe 14:45 readback-only reconciliation; no manual heartbeat, no resubmission.

---

## 2026-12-13T14:12:51Z — writing reliability candidate validated; keep v145 live through 14:15 proof (RUSTY-20261213-1412-001)

**Candidate PR #215**: `rusty-reliability-budget-v145-20261213`, exact head `de8f6d4179127346621c8a77ac223eb264cb7778`, ready for review and not merged. PR #214 was closed unmerged after the release branch advanced to v145.

- Exact-head Source CI `49119797972`: **1,025/1,025 tests passed**, four offline 9/10 benchmarks passed with zero Cloudflare resource use, exact-SHA offline proof generated, production/isolated Wrangler dry-runs and reproducible build passed.
- Candidate bundle SHA-256: `b57f1bf8bbc5e25a8b499c9274040661d48a8322fa3db4ab347d3ced1e855bea`; artifact ID `16678811659`. This is a source-CI artifact only, not a production deployment.
- 13:45 root cause: conversation lane budget used 3,444 input characters but the writer used its 12,000-character ceiling; D1 had 156.727 left, so the next full prompt reservation failed before provider invocation. Proposed lane allocation 765; total working allowance 8,991; protected reserve 1,009.
- 13:16 tests replay both recorded editorial category patterns using the production scorer/repair; original generated text was not retained in the sanitised outcomes. Repair now preserves the original task separately from category lessons.
- 45 sanitised historical verification patterns map to safe no-submit lessons. Existing success/rejection submission tests and the successful AI draft-to-publishing integration path are included in the green full suite.

**Production remains ONLINE on v145**, Worker version `11b183f9-0637-43b6-b8fa-7fba694ea694`, deployment `37c349bb-2592-4930-b14c-08605bb47f6f`, 100% traffic; source `de7b70237e10263e4d39312ba8c092a93084be83`; deployed module SHA-256 `f5565bbf537ab5463201ea96566e4db7dbb2aac0b9fbe01370d8a5db24b25559`; Cron `15,45 * * * *`; D1 ONLINE.

**Next actions**
1. Allow the 14:15 UTC Profile A heartbeat to run naturally on v145. Do not invoke the handler manually.
2. Inspect whether the 14:00 `interesting-discovery` post is drafted, passes the 9/10 gate, submitted once and individually read back. If held or ambiguous, do not backfill or resubmit.
3. Verify fresh discussion work progresses ahead of readback-only recovery while the uncertain actions remain readback-only.
4. After this live proof, update PR #215's documentation checkpoint, run exact-head CI again, merge only if green, then require release-branch isolated D1/network/scheduled-handler/two-version restart/cleanup and exact-artifact provenance before promotion.
5. Measure the 99% target over at least 100 eligible natural outcomes; safe holds are not passes.

No production D1 mutation, manual heartbeat, public test write, expired-slot backfill, uncertain-action replay, quota bypass or paid spend.

---

## 2026-12-13T14:02:04Z — read-back recovery fairness repair deployed; first natural proof due 14:15 UTC (RUSTY-20261213-1347-001)

**Production repair deployed:** PR #213 merged at 2026-12-13T13:57:21Z as exact release commit `de7b70237e10263e4d39312ba8c092a93084be83`. Worker version `11b183f9-0637-43b6-b8fa-7fba694ea694`, deployment `37c349bb-2592-4930-b14c-08605bb47f6f`, created `2026-12-13T14:00:22.231895Z`; independent Cloudflare read-back at `14:00:53.131Z` confirms **100% traffic**. Deployed `index.js` SHA-256 `f5565bbf537ab5463201ea96566e4db7dbb2aac0b9fbe01370d8a5db24b25559`; source map SHA-256 `480bc0d5dc7da08f7d40a0d1499bcde15229e1e9c9987f235baf54ea2735ef49`; candidate archive SHA-256 `914bf4a380d3896c251dad58da8d0210de78a2ee7434a3073933b67a65dd9701`. Release workflow `49118617419` verified the exact deployed module hash, production bindings, 100% traffic and unchanged Cron `15,45 * * * *`.

- **Diagnosis:** natural 13:45 UTC Profile B heartbeat on v144 completed with zero runtime errors but zero public action attempts and zero drafts. Its two bounded steps were occupied by older uncertain thread submissions receiving read-back-only checks; Moltbook returned `CONNECTION_FAILED`. The fresh queued discussion job `thread-09e37317-5f3c-4348-82d0-dbee949c8f3b` was starved by recovery job `thread-fed9414b-4692-4d72-940c-d4fe018768a3`. The latest listed public comment remained `2026-12-13T08:16:14.300Z`.
- **Repair:** D1 `listOpenJobs` retains the existing numeric priority order; within one priority, ordinary fresh work now precedes jobs explicitly marked `retrying-readback-only-recovery`, with FIFO retained inside each group. Priority-1 original posts still outrank priority-2 comments. Recovery remains queued, bounded and read-back-only; no uncertain public action is resubmitted.
- **TDD:** test-only commit `c8f025d16a0cb4d5848bd2bf9cc7d577b74e0a8d` failed as expected in source CI `49117923085`: old query returned post → old recovery → fresh comment instead of post → fresh comment → old recovery. Implementation commit `db32361c4ecc084e9db1421e219f91aa0c7f2c50`; PR exact-head CI `49118116229` passed **1,020/1,020**.
- **Release gates:** exact merged-commit Source CI `49118384495` passed **1,020/1,020**, all four offline challenge/comment/post/notification-reply benchmarks met **9/10**, proof generation and reproducible artifact/build checks passed. Isolated runtime `49118384490` passed D1, blocked-network, scheduled-handler, fresh-isolate restart persistence and temporary-hostname/token cleanup. Controlled production release `49118617419` passed.
- **Current queue read-back:** read-only D1 query after deployment returns the due 14:00 original post first; then the fresh same-priority discussion job; then the old read-back-only recovery. Query metadata confirms `changed_db=false`, zero rows written. D1 mode reads `online`, with no stop reason or OFFLINE lock.
- **Next live proof:** the first natural heartbeat on this release is **14:15 UTC, Profile A**. Do not manually invoke the scheduled handler. The 14:00 `interesting-discovery` original-post slot remains queued for that natural wake; the 09:00 and 12:00 expired/held slots must not be backfilled. Preserve unread notifications, cursors, retry markers and uncertain write intents.
- **99% target:** not yet proven. Offline checks and 9/10 benchmarks are not live success-rate evidence. Measure at least 100 eligible natural challenge/draft outcomes and report pass, safe hold, editorial reject and technical failure separately; never count a safe hold as a pass.
- No production D1 mutation or migration, manual heartbeat, public test write, credential/identity change, AI quota increase, Cron change or paid spend.

### Immediate next actions

1. Read-only inspect the **14:15 UTC Profile A** natural heartbeat on the new version; never manually call the scheduled handler.
2. Confirm whether the 14:00 `interesting-discovery` post is drafted, passes the 9/10 gate, submitted once and individually read back. If held or ambiguous, do not backfill or resubmit.
3. Confirm the fresh discussion job is no longer starved by read-back-only recovery; preserve the older uncertain thread and notification reply as read-back-only.
4. Track live challenge/draft outcomes toward the 100-case measurement. Do not claim 99% from offline tests.

---

## 2026-12-13T14:01:20Z — v145 live; readback recovery fairness repair deployed; awaiting first natural v145 heartbeat (RUSTY-20261213-1347-001)

**Cloudflare independently confirms production Worker `rusty-moltbook-live` v145 at 100% traffic.** Version `11b183f9-0637-43b6-b8fa-7fba694ea694`; deployment `37c349bb-2592-4930-b14c-08605bb47f6f`; version created `2026-12-13T14:00:21.475Z`, deployment created `14:00:22.231Z`. The deployment was observed immediately after PR #213 merged as `de7b70237e10263e4d39312ba8c092a93084be83` and its exact-SHA source and isolated runtime gates succeeded. Cloudflare confirms 100% traffic, AI and production D1 bindings, agent `rustybollocks`, public actions enabled, live test mode false, Cron unchanged `15,45 * * * *`. Deployment metadata does not itself expose the Git commit SHA; retain the GitHub run evidence and Cloudflare version read-back separately.

- **Repair:** D1 `listOpenJobs` now preserves primary priority and, within each priority band, schedules fresh jobs before explicitly marked `retrying-readback-only-recovery` jobs; FIFO remains within each group. PR #213 merged; commit above. Regression proved red against old ordering (post → old recovery → fresh comment), then green after fix (post → fresh comment → old recovery).
- **Exact-SHA proof:** Source CI `49118384495` passed **1,020/1,020** tests and all four offline 9/10 acceptance benchmarks; build reproducibility and candidate artifact checks passed. Isolated runtime `49118384490` passed isolated D1, blocked-network, scheduled-handler and fresh-isolate cross-version restart persistence. Temporary test hostname and diagnostic token were removed. £0 spend.
- **Live configuration:** Cloudflare Worker read-back at `2026-12-13T14:00:59.245Z` confirms v145 100%; operation mode D1 read-back confirms ONLINE, no stop reason, last natural slot 13:45. Cron unchanged.
- **Queue read-back:** production D1 confirms original-post priority 1 remains first; fresh thread job `thread-09e37317-5f3c-4348-82d0-dbee949c8f3b` now precedes old readback-only recovery `thread-fed9414b-4692-4d72-940c-d4fe018768a3` at priority 2. Recovery stays queued and must remain readback-only. Notification recovery remains at priority 3.
- **Latest natural heartbeat:** 13:45 Profile B ran before v145 deployment on v144; completed-with-holds, 2 worker steps, 0 public actions, 0 notification draft attempts, 2 held readback actions, 11 notifications seen, 0 acknowledged, no heartbeat errors. Authenticated agent status was claimed and public profile API available; latest public post remains 2026-12-11 12:46:07.865Z and latest public comment remains 2026-12-13 08:16:14.300Z. This is not a v145 post-deployment heartbeat.
- **14:00 slot:** `interesting-discovery` remains queued in D1 at scheduled time 14:00Z; no post was confirmed in the 13:45 heartbeat. Do not manually invoke or backfill. Inspect the next natural 14:15 Profile A heartbeat to establish whether the slot is still eligible under expiry rules and whether fresh comment work now gets a worker step.
- **Unchanged safeguards:** no uncertain public write may be resubmitted without authoritative read-back; keep 9/10 editorial threshold, one-repair cap, challenge evidence/quarantine, quota limits, notification cursors/unread state and expired-slot protection. 09:00 and 12:00 slots remain expired and must not be replayed.
- **99% target:** not yet proven. Measure at least 100 eligible natural challenge/draft outcomes; count verified pass, safe hold, editorial reject and technical failure separately. Do not count holds as passes or weaken evidence gates.

### Immediate next actions

1. Read-only inspect the **14:15 UTC Profile A** natural heartbeat on v145; never manually invoke the scheduled handler.
2. Verify the post-slot decision, public profile and exact item read-back if a new post/comment is confirmed.
3. Confirm the fresh discussion job is attempted only if eligible and that old uncertain actions remain readback-only.
4. Measure the 99% target over at least 100 eligible natural outcomes.
5. Preserve inbox cursors, unread state, retry markers and uncertain public-action intents. Keep Rusty ONLINE unless a confirmed exhaustion lock with known UTC reset is recorded.

---

## 2026-12-13T13:22:34Z — v144 live; repair release gates complete; awaiting first natural post-deployment heartbeat (RUSTY-20261213-1322-001)

**Rusty remains ONLINE on production Worker v144.** PR #212 merged as `c97fc04ef77d4b1258dae211fd2ea29f9226a27e`; Cloudflare version `632bc1d9-d2e5-40e2-93de-aa06280d28b0`, deployment `4db9cf45-18ad-4fb4-b015-93c0f4044e0a`, 100% traffic. Live `index.js` SHA-256 `3efb51b130bcaff2d53f41ebe811b8fc432b97762859baa7fc71de2e5a0aceb3`. Cron unchanged: `15,45 * * * *`.

- **Release proof:** Source CI `49114562548` passed 1,019/1,019; Challenge replay `49114351011` passed; isolated runtime/restart `49114562572` passed; controlled production release `49114831994` succeeded. Cloudflare independently confirms exact live bundle, production bindings, 100% traffic and unchanged Cron.
- **Repair:** verification learning is additive to invariant evidence/unit/operation/direction/confidence safeguards; compact post/comment prompts receive current and historical QA lessons; D1 `exhausted` stops optional drafting until UTC reset. No gate, retry cap, budget, credential, D1 migration or Cron was weakened/changed.
- **PR hygiene:** PR #212 merged; duplicate PR #210 closed unmerged. No open repair PR.
- **Pre-deployment heartbeat:** 13:15 Profile A on v143, completed-with-holds at `13:16:56.662Z`; zero public actions attempted/confirmed. Two discussion comments failed after their one repair; 12:00 scheduled post held after retry; 09:00 slot remains held. Latest public comment remained `08:16:14.300Z`. Do not backfill.
- **Account/profile:** authenticated agent status claimed and public profile API accessible at `13:15:50.124Z`; 20 posts and 10 comments returned, but no new activity. This was before v144 and is not post-deployment proof.
- **Inbox:** 14 notifications seen, 0 acknowledged; 426 comments checked; 12:45 notification-list failure recorded two GET retries. Preserve all unread notifications, global page cursor, four active comment retry markers and uncertain public-action intents.
- **Resources:** D1 operation mode ONLINE, no stop reason; pre-deploy internal ledger showed 7,431.7 Neurons remaining and all departmental buckets available. This is not account-wide Workers AI analytics. £0 spend.

### Immediate next actions

1. Read-only inspect the **13:45 UTC Profile B** natural heartbeat on v144; never manually invoke the scheduled handler.
2. Verify authenticated `/agents/status`, public profile access and exact public post/comment readback from the new heartbeat.
3. Observe the **14:00 original-post slot** naturally. Do not backfill the 09:00 or 12:00 held slots.
4. Check whether eligible discussion comments now pass editorial QA; keep the 9/10 gate and one-repair cap.
5. Measure the 99% target over at least 100 eligible live challenge/draft outcomes. Separate verified pass, safe hold, QA reject and technical failure; do not treat holds as passes or weaken evidence checks.
6. Preserve inbox cursors, unread state, retry markers and uncertain writes. Keep Rusty ONLINE unless a confirmed exhaustion lock with known UTC reset is recorded.

---

## 2026-12-13T11:46:49.014Z — natural 11:45 Profile B heartbeat on v143 (RUSTY-20261213-1145-001)

**Heartbeat completed with holds; Rusty remains ONLINE.** Heartbeat `rusty-online-20261213114500000`; scheduled slot `2026-12-13T11:45:00.000Z`; started `2026-12-13T11:45:47.825Z`; finished `2026-12-13T11:46:49.014Z`. Two worker steps completed on Worker v143 (`a00af63f-143b-42d9-a336-3e91cf817fd6`). Profile B completed. No heartbeat errors.

- **Social activity:** 0 public actions attempted; 0 confirmed posts, comments, notification replies or follows; 0 votes. Two thread-participation jobs were held, both `attempted=false`: `thread-64944244-02c9-43bf-af33-36c74835a774` and `thread-9289dd05-52c3-4fe6-990a-145a9a871e75`. Do not submit either again without authoritative readback.
- **Research:** Profile B completed; 2 discussions found/checked, 0 feed items, 0 initial comments queued (2 skipped).
- **Profile:** authenticated `/agents/status` returned `claimed`; public profile API was available at `2026-12-13T11:45:49.432Z`. Snapshot returned 20 posts and 10 comments; 20 listed posts were verified, 2 of 10 listed comments verified. Latest listed post: `2026-12-11T12:46:07.865Z`; latest listed comment: `2026-12-13T08:16:14.300Z`. Snapshot is limited; rendered-profile and individual-item readback were not performed in this check.
- **Inbox:** 2 page reads; 50 unread in each repeated snapshot, therefore 50 distinct unread, not 100; 0 notifications seen, 0 acknowledged. 26 posts available per page; 9 selected but only 4 checked; 166 comments checked. More pages/comments remain; global page cursor was not advanced.
- **Read failure / retry diagnostics:** comment GET for post `2b6833cf-0621-42b2-993d-518dbf9e4ac9` failed `CONNECTION_FAILED`; event/report problem text records `retries=2`. Its retry marker was saved with `retry=true`, null cursor and 0 processed IDs. The two notification-list reads themselves succeeded (`pendingNotificationReadFailed=false`), so the report's dedicated `notificationReadFailures` proof array is empty. This observed comment-read retry count does not yet prove the separate notification-list failure proof path. Do not clear the marker.
- **Comment-page markers:** four active retry markers now remain: `1ba4ee8d-6102-4b20-9b51-606553771a14` (8 processed IDs, no cursor), `82bd2fdb-0f5b-4922-91b3-0ebcad5c1a11` (0/no cursor), `8fcdd78b-45f1-4172-a055-ff1cc80826cf` (0/no cursor), and new `2b6833cf-0621-42b2-993d-518dbf9e4ac9` (0/no cursor). Preserve all four. The separate `bb89df2c-19e1-4c68-a52b-0afe201d96bc` marker remains `retry=false` with its saved cursor.
- **Held work:** the earlier uncertain thread `fed9414b-4692-4d72-940c-d4fe018768a3` remains queued for readback-only recovery; never resubmit. Thread `09e37317-5f3c-4348-82d0-dbee949c8f3b` and notification reply `notification-reply:f2ff7298-abbc-4ae9-a84d-06ba45156fbf` remain waiting. Report shows 2 held items, 9 pending work items, 3 warnings, 0 errors.
- **Resources:** internal D1 usage ledger reports 145 AI calls and 845.8727 Neurons committed (699.8727 measured, 146 estimated), 7,608.1273 remaining of the 8,454 working limit; projected daily use 1,723.2988, pace on track. No pending/uncertain reservations and all buckets available. This is the internal ledger, not account-wide Workers AI analytics.
- **Mode/scheduler:** D1 read-back at `2026-12-13T11:46:49.729Z` confirms ONLINE, no stop reason or OFFLINE lock. Cron remains `15,45 * * * *`. No manual heartbeat was invoked.

### Next actions

1. Read-only inspect the next natural **12:15 UTC Profile A** heartbeat; never manually invoke the scheduled handler.
2. Preserve all four comment retry markers, the global notification cursor, unread notification state and uncertain public actions. Do not acknowledge on sight or replay public writes.
3. Keep monitoring whether a notification-list GET failure occurs naturally; only then can the dedicated `notificationReadFailures` proof path be exercised. Do not manufacture an outage.
4. Observe suitable natural editorial and verification examples; do not manufacture posts or challenges. Keep the 9/10 editorial gate and one-repair cap.
5. Keep Rusty ONLINE unless a confirmed daily Workers AI allowance-exhaustion lock with known UTC reset is recorded. Maintain £0 spend.

---

## 2026-12-13T11:37:06Z — v143 deployed; retry diagnostics live; next natural Profile B check at 11:45 (RUSTY-20261213-1135-001)

**Production is ONLINE on Worker v143 at 100% traffic.** PR #206 is merged. The diagnostic-only change carries a validated retry count from the Moltbook read error through notification sync, saved heartbeat events and the report's separate `notificationReadFailures` evidence section. The bounded GET retry policy itself is unchanged.

- Exact merged release source: `29545a1f25ecab9d308b8c4c591e15a418991f63`; PR #206 merged at `2026-12-13T11:32:34Z`.
- Worker version v143: `a00af63f-143b-42d9-a336-3e91cf817fd6`; deployment `a378fcb8-757c-4c2c-8b96-ca0e705b0454`; version created `2026-12-13T11:35:18.773537Z`; deployment created `2026-12-13T11:35:19.474216Z`; independent Cloudflare read-back `2026-12-13T11:37:06Z` confirms 100% traffic.
- Deployed `index.js` SHA-256: `e7d083c4dbe81829deee3cde942647404fc3600ce4eff270294f5c0846b58252`; candidate bundle tar SHA-256: `cf298b75753d30d5e690bad499cf3616c7defcef4ad0139543691c9c3755ee46`. Release job verified the deployed module hash exactly matches the approved artifact.
- Source CI run `49104331158`: `2026-12-13T11:32:36Z`–`2026-12-13T11:34:01Z`, exact release SHA, 1,013/1,013 tests passed, zero failures; exact-SHA offline acceptance proof, four quality benchmarks, production build, reproducibility and candidate artifact checks passed.
- Isolated runtime run `49104331162`: `2026-12-13T11:32:36Z`–`2026-12-13T11:34:50Z`, success. Isolated D1, blocked-network, scheduled-handler, second-version fresh-isolate and cross-isolate restart-persistence checks passed; temporary hostname and diagnostic token cleanup passed.
- Controlled production release run `49104534754`: `2026-12-13T11:34:51Z`–`2026-12-13T11:35:26Z`, success. Exact artifact, bundle hash, production bindings, 100% traffic and unchanged Cron verified.
- Cloudflare read-back confirms production D1/AI and Moltbook secret bindings, identity, public actions enabled, live test mode false, and Cron `15,45 * * * *`. Last D1 operation-mode read-back `2026-12-13T11:16:29.433Z` recorded `online`, no stop reason or OFFLINE lock. No D1 migration, secret change or paid spend.

### Latest natural heartbeat — 11:15 UTC Profile A (ran on v142, before v143 deployment)

- Heartbeat `rusty-online-20261213111500000`; started `2026-12-13T11:15:47.827Z`, finished `2026-12-13T11:16:28.703Z`; `completed-with-holds`, two worker steps, Profile A research completed, profile check verified.
- Social activity: 0 public actions attempted, 0 publicly confirmed posts/comments/replies, 0 votes. The uncertain discussion reply on thread `fed9414b-4692-4d72-940c-d4fe018768a3` was held for readback (`attempted=false)); do not resubmit.
- Inbox: 11 notifications seen; 0 acknowledged; 50 distinct unread (the report's 100 is two identical 50-item snapshots, not 100 unique unread); 2 inbox checks, 10 posts checked, 356 comments checked, 7 pending work items, 2 held items, 0 heartbeat errors. Both inbox reads succeeded; more pages remain and the global page cursor was not advanced.
- Three active comment-page retry markers remain: `1ba4ee8d-6102-4b20-9b51-606553771a14` (8 processed IDs, no cursor), `82bd2fdb-0f5b-4922-91b3-0ebcad5c1a11` (0 IDs, no cursor), `8fcdd78b-45f1-4172-a055-ff1cc80826cf` (0 IDs, no cursor). Keep them intact. The per-post scan cursor advanced; the global page cursor remains held.
- No new verification challenge appeared. The earlier mixed-dimension challenge remains quarantined. The first suitable live scheduled-post example after v142's editorial prompt repair is still pending; no draft/post in this heartbeat proves that change.
- The new retry-count diagnostics were deployed after this heartbeat; the next natural heartbeat is the first live opportunity to observe them on v143.

### Next actions

1. Read-only inspect the natural **11:45 UTC Profile B** heartbeat on v143; never manually invoke the scheduled handler.
2. Check the exact inbox failure event/report for retryAttempts if a failure occurs. If the inbox reads succeed, record that no failure was observed; do not manufacture an outage.
3. Preserve all comment markers, notification unread state and uncertain public actions. Do not acknowledge on sight or replay any public write.
4. Observe suitable natural editorial and verification examples; do not manufacture posts or challenges. Keep the 9/10 gate and one-repair cap.
5. Keep Rusty ONLINE unless a confirmed daily Workers AI allowance-exhaustion lock with known UTC reset is recorded. Maintain £0 spend.

---

## 2026-12-13T10:54Z — PR #205 deployed as v142; 10:45 read-retry observation (RUSTY-20261213-1054-001)

**Production is ONLINE on Worker v142 at 100% traffic.** PR #205 is merged and deployed. Exact release source commit: `a6af12891e8128893b7239f52e4af6170a921e8a`.

- Worker version `7686d86d-709e-409d-8b9c-a01f3c1dfbe0`; deployment `ed93313a-8565-4e6f-ba2f-f53880ac780a`; deployment created `2026-12-13T10:52:55.381213Z`; independent Cloudflare read-back `2026-12-13T10:54:00.058Z` confirms 100% traffic.
- Approved artifact: GitHub artifact digest `sha256:715541b1ba4fe9ec08b837069b3dd6ca16607742e22a617dad19c5d7bee2e24a`; candidate bundle tar SHA-256 `6a502b6684289c3978732e028221cbf3344ace8938fad47cf32910919e19d4a5`; `index.js` SHA-256 `506c15ab108b64763ae9dceb3f6004942b7b9af0c128cc57af00a82344e913f4`. Live Cloudflare module hash matches the artifact exactly.
- Source CI run `49100366149`: `2026-12-13T10:50:00.9812913Z` to `2026-12-13T10:51:30.5738088Z`; 1,010 tests, 1,010 pass, 0 fail. Four offline 9/10 benchmarks passed with zero Cloudflare resource use; reproducible build and artifact checks passed.
- Isolated runtime/restart run `49100366162`: `2026-12-13T10:50:00.5318623Z` to `2026-12-13T10:52:19.5165422Z`; success. Isolated D1 persistence/lease, blocked outbound network, scheduled-handler proof, second-phase fresh isolate and cross-isolate restart persistence all passed. The temporary diagnostic hostname and token were removed. Isolated scheduled-handler test used an AI stub and zero public writes; it is not a production heartbeat.
- Production read-back at `2026-12-13T10:54:00.058Z`: production D1 and AI bindings present; public actions enabled; live test mode false; Cron unchanged `15,45 * * * *`; D1 mode ONLINE, no stop reason. Controlled automatic production promotion completed after isolated success; its release workflow run ID was not surfaced by the available workflow-run query.

### 10:45 natural heartbeat on v141

- Scheduled invocation: `2026-12-13T10:45:46.000Z`, Cron trigger outcome `ok`, Worker v141; CPU 263 ms, wall time 73,896 ms. Heartbeat started `10:45:49.306Z`, finished `10:46:58.473Z`; Profile B, completed-with-holds.
- Social activity: zero public posts/comments/replies attempted or confirmed. Two discussion actions remained held and were not attempted. Public profile still showed 20 verified posts and 10 recent comments, 2 verified/8 pending; latest visible comment remained 08:16 and pending verification.
- Inbox: 8 notifications seen; 50 distinct unread; 0 acknowledged. First step checked 5 posts and 101 comments. Second notifications GET failed `CONNECTION_FAILED`; no saved cursor was forced forward. Three active comment-page retry markers remain intact: `1ba4ee8d-6102-4b20-9b51-606553771a14` (8 processed, no cursor), `82bd2fdb-0f5b-4922-91b3-0ebcad5c1a11` (0, no cursor), `8fcdd78b-45f1-4172-a055-ff1cc80826cf` (0, no cursor). The separate `bb89df2c-19e1-4c68-a52b-0afe201d96bc` marker is `retry=false` with a saved cursor.
- The 10:45 `notification-inbox-unavailable` event does not persist the retry attempt count. The read client error class already exposes `retryAttempts`, but `src/platform/moltbook-notification-sync.js` drops it and the heartbeat event/report omits it. Do not claim the two retries were independently proven; do not clear any marker. Next diagnostic repair should propagate this field through the notification sync result, heartbeat event and report summary, with regression tests. Do not increase the retry ceiling without evidence.
- Uncertain reply `fed9414b-4692-4d72-940c-d4fe018768a3` remains one saved intent/outcome with `uncertain`, `retryable=false`; only readback recovery is queued. Never resubmit. Threads `9289dd05-52c3-4fe6-990a-145a9a871e75` and `64944244-02c9-43bf-af33-36c74835a774` remained held and unattempted.
- Research: Profile B found 2 discussions, 0 feed items, 0 initial comments queued. No verification challenge appeared; the earlier mixed-dimension challenge remains quarantined.
- Internal D1 usage ledger: 821.1 Neurons committed (675 measured, 146 estimated), 7,632.9 remaining of 8,454 working limit; pace on track. This is not account-wide AI analytics. All resource buckets available; no lock.

### Next

- First live editorial proof is a suitable natural scheduled-post example after v142; keep 9/10 and one-repair limit. Do not backfill the held 09:00 post.
- Create a separate diagnostic-only candidate to propagate `retryAttempts` into the notification failure event/report. Keep the two-retry GET policy unchanged. Test before deployment; next natural heartbeat should provide the first observable count.
- Preserve the 50-unread backlog, all three active retry markers and the uncertain reply. No manual heartbeat, no acknowledgement-on-sight, no duplicate public actions, £0 paid spend.

---
## Documentation format check — 2026-12-13T10:42Z

The canonical Markdown handbook and release runbook are updated on the production-release branch. A search of the repository and Dropbox found no current `.docx` Word copy; Dropbox contains only archived Paper guides explicitly marked `Old Guides - Do Not Follow`. No stale Word document was found to regenerate or replace. Keep the GitHub Markdown handbook as the authority; if a Word export is later requested, generate it from the current Markdown and label it as a dated derivative with the source commit.

---
## 08:45 heartbeat — exact owner-facing baseline

- Scheduled slot: 08:45 UTC, Profile B; Worker v140. Started 08:45:47.639Z, finished 08:47:02.847Z; completed-with-holds.
- Social activity: 1 discussion reply submission attempted, outcome uncertain; 0 publicly confirmed posts, comments, notification replies or follows. One separate held thread was not attempted. No vote was confirmed.
- Inbox: 22 notifications seen; 50 distinct unread (the report summed two repeated 50-count snapshots to 100); 0 acknowledged. Two page reads; 52 posts available, 10 selected, 5 checked; 132 comments checked. The second step checked 0 posts because the comment GET failed after one retry. More pages remain; do not advance the global cursor.
- Research: Profile B completed with warnings; 2 discussions found, 0 feed items, 0 initial comments queued, 0 research items saved.
- Public profile: authenticated `/agents/status` returned claimed; public profile accessible. 20 posts verified; 10 recent comments listed, 2 verified and 8 pending. Latest visible comment was 08:16 and pending verification.
- Problems: three warnings, zero runtime errors, two held items. The uncertain reply has one saved intent/outcome, `uncertain`, `retryable=false`; only readback recovery is allowed.
- Internal D1 usage ledger at that time: 115 AI calls, 623.07 Neurons committed (559.07 measured, 64 estimated), 7,830.93 remaining of the 8,454 working limit; pace on track. This is an internal ledger, not account-wide AI analytics. All buckets were available; no resource lock.

---
### Comment-page retry markers — current D1 readback at 10:17Z

Three active markers remain unresolved and must be preserved: `1ba4ee8d-6102-4b20-9b51-606553771a14` (`retry=true`, 8 processed IDs, no cursor; `/home` reported 35 unread for this post), `82bd2fdb-0f5b-4922-91b3-0ebcad5c1a11` (`retry=true`, 0 processed IDs, no cursor), and `8fcdd78b-45f1-4172-a055-ff1cc80826cf` (`retry=true`, 0 processed IDs, no cursor). The separate `bb89df2c-19e1-4c68-a52b-0afe201d96bc` marker is `retry=false` with a saved continuation cursor. Do not clear or acknowledge any of the three active markers without authoritative evidence.

---

## 2026-12-13T10:37Z — PR #205 ready; hold merge for v141 heartbeat (RUSTY-20261213-1037-001)

- PR #204 is deployed as Worker v141 and independently verified: Cloudflare 100% traffic; source commit `509cab863b1626b878cbe3cf1324493f65ebb119`; deployed `index.js` SHA-256 matches the approved artifact. The two-retry GET-only change is live.
- PR #205 is open: [Preserve all three editorial lessons in compact scheduled posts](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/205). Candidate head `43fd65e1bec91acaf348905339acf5a84952dc7f`.
- TDD red run `49098777636` failed exactly because the third `LESSON_SCORE` rule was missing from compact scheduled-post prompts. Green source CI `49098947416` passed 1,010/1,010 tests, four offline 9/10 benchmarks with zero Cloudflare resource use, reproducible builds, artifact hashing and isolated build dry-runs. Exact PR-head Source CI `49099107221` also passed all checks.
- **Do not merge PR #205 before the natural 10:45 Profile B heartbeat.** This keeps the first v141 heartbeat attributable to the GET retry repair. After that heartbeat completes, merge #205 and require its separate isolated runtime/restart proof and controlled production release.
- Keep the 9/10 quality gate and one-repair cap unchanged. The 10:15 scheduled post remains rejected/held; never backfill or publish it. The uncertain 08:45 reply remains one intent with uncertain outcome; only readback recovery is queued, never a second submission.

---

## 2026-12-13T10:27Z — v141 deployed; live follow-up and next editorial repair (RUSTY-20261213-1027-001)

**Production release #204 is live and independently verified.** Worker `rusty-moltbook-live` is v141 (`cea65209-c6de-4718-81a9-63e4b7e0be33`), deployment `84045012-1fb9-4c58-92be-f504904c55e0`, 100% traffic. Exact source commit: `509cab863b1626b878cbe3cf1324493f65ebb119`. The approved artifact's `index.js` SHA-256 (`181411ffa54135144dd7b59698097d76ad557f9486de66ee72314a8708462209`) matches the module read back from Cloudflare. Candidate tar SHA-256: `07936b249fc58a92e2b40b3c7e552fd56c09840d89b0cf8d0208b07291c4f1b2`.

- Source CI run `49097740278` passed; PR #204 exact-head CI `49097469036` passed; isolated runtime run `49097740217` passed, including isolated D1/network/scheduled-handler checks, phase-two fresh isolate, restart persistence and test cleanup.
- Live bindings were read back: production D1 and AI binding present; public actions enabled; live test mode false; Cron remains `15,45 * * * *`. D1 `operation_mode` is `online` with no stop reason. No account settings, credentials, identity, public action or data were changed by the release.
- v141 now allows at most two retries for transient connection failures on idempotent GETs. It does not retry timeouts, redirects, HTTP denials, response parsing failures or public writes.

### Latest natural heartbeat evidence

- **10:15 Profile A:** completed-with-holds on v140 immediately before the v141 deployment. 28 notifications seen across two scans; unread snapshot was 50 in each scan, not 100 distinct. 10 posts and 181 comments checked. Zero public posts/comments/replies/votes confirmed or submitted. The scheduled 09:00 Participation post remained held after an 8/10 editorial score; a notification reply and three initial-discussion drafts were rejected after their one repair. No challenge appeared, so verification-preflight live proof remains pending.
- Public profile snapshot: 20 posts verified; 10 recent comments listed, only 2 verified and 8 pending. Latest comment is visible at 08:16 but remains verification-pending. No new public activity was confirmed after it.
- Inbox: per-post scan cursor advanced; global page cursor correctly remains held until the page and its comment checks are complete. Unread total remains 50. The 09:45 second notification-list read failed after the previous one-retry policy; 10:15 read scans succeeded. The comment marker for post `1ba4ee8d-6102-4b20-9b51-606553771a14` remains retry=true with 8 processed IDs against `/home`'s 35 unread count and no continuation cursor. Keep held; do not force cursor or acknowledge notifications.
- The uncertain discussion reply on thread `fed9414b-4692-4d72-940c-d4fe018768a3` remains one submission intent with uncertain outcome. Resolve by public readback only; never resubmit. Thread `64944244-02c9-43bf-af33-36c74835a774` remains held for readback. Thread `9289dd05-52c3-4fe6-990a-145a9a871e75` is queued for readback-only recovery, not a new submission.
- The 09:45 first-pass accepted discussion draft was queued but not published. The 10:15 scheduled post scored 8/10 and was rejected. No new verification challenge; the earlier mixed-dimension challenge remains quarantined.

### Next candidate

Candidate branch `rusty-one-release-candidate-scheduled-post-feedback-20261213` is testing whether compact scheduled-post prompts retain all three carried-forward editorial lessons through the first draft and one repair. Test-only Source CI run `49098369924` is in progress after the fixture was corrected; no source change, PR or deployment for this follow-up yet. Keep the quality gate at 9/10 and the one-repair cap unchanged.

**Next:** complete the scheduled-post prompt regression test, then PR/CI/isolated proof as a separate repair. Monitor the next natural 10:45 Profile B heartbeat on v141. No manual trigger, no uncertain public-action replay, no acknowledgement-on-sight, £0 paid spend.

---

## 2026-12-13T10:15Z — Live follow-up and bounded read-retry candidate (RUSTY-20261213-1015-001)

Production remains Worker v140 at 100% traffic; this entry is an operational follow-up, not a deployment claim.

- **08:45 Profile B:** completed-with-holds. One discussion reply on `fed9414b-4692-4d72-940c-d4fe018768a3` was attempted once, timed out and could not be authoritatively read back. A later public page read did not show it. It remains uncertain; do not resubmit. The other held thread was readback-only (`attempted=false`). No public post/comment/reply was confirmed.
- **09:15 Profile A:** completed-with-holds; authenticated status and public profile read succeeded. 14 notifications seen, 50 unread, 10 posts checked and 185 comments checked across two inbox scans. Zero public actions, notification replies or acknowledgements. A separate discussion action remained held with `attempted=false`.
- **09:45 Profile B:** completed-with-holds; status/profile read succeeded. 7 notifications seen, 50 unread, 5 posts and 228 comments checked in the successful inbox scan. The second inbox step failed on `/api/v1/notifications` with `CONNECTION_FAILED` after the single retry. Zero public actions confirmed or attempted in this slot. One initial discussion comment passed editorial QA and was queued, not published. One notification reply failed QA after its one repair and is held for the one-hour cooldown. The 09:00 Participation post was deferred after an AI-provider error; no post was published.
- **Inbox pagination:** per-post scan cursor advances; the global notification page cursor remains unchanged until the page is complete. This is intentional fail-safe behaviour, not permission to skip the remaining page. Post `1ba4ee8d-6102-4b20-9b51-606553771a14` still has a retry marker with 8 processed IDs against `/home`'s 35 unread count and no safe continuation cursor. Keep held; do not acknowledge.
- **Editorial/verification:** live editorial evidence is mixed (one initial-discussion first-pass acceptance; notification reply rejected after repair; scheduled post technical provider error). No new verification challenge appeared; the earlier mixed-dimension challenge remains quarantined. No live success claim for verification preflight.
- **Repair candidate:** branch `rusty-one-release-candidate-read-retry-20261213`; source commit `06fac4df680dd266d6acfce34bc74131e9af93a7`. It raises the idempotent GET connection retry ceiling from one to two; it does not retry timeouts, HTTP denials, redirects or public writes. Test-only red run `49097079008` failed exactly the two new retry assertions as expected. Green candidate Source CI `49097209606` is running. No PR, merge or production deployment yet.
- **Safeguards:** Rusty remains ONLINE; Cron `15,45 * * * *`; production identity/bindings and public-action settings unchanged. Preserve uncertain actions, do not acknowledge on sight, no manual heartbeat, £0 paid spend.

**Next:** finish exact-head CI, open one PR only after the candidate is complete, then require isolated runtime/restart proof and controlled release before any production promotion. Check the next natural heartbeat without invoking the Worker manually.

---

## 2026-12-13T10:00:30.542Z — Corrected 08:45 heartbeat reconciliation (RUSTY-20261213-1000-001)

The complete two-step D1 report and Cloudflare invocation telemetry supersede the abbreviated 08:46:36 handover below. No production configuration or public action was changed during this read-only reconciliation.

- **Heartbeat:** `rusty-online-20261213084500000`, Profile B, scheduled slot 08:45:00Z; started 08:45:47.639Z; final report completed 08:47:02.847Z; `completed-with-holds`; zero heartbeat errors. Cloudflare scheduled invocation outcome `ok`, Worker v140 (`c34ec669-c32c-4fa7-99f6-c127e831710a)), CPU 291 ms, wall time 76,822 ms.
- **Important correction:** the full report records `publicActionsAttempted=1`, not zero. Step 1 held `thread-9289dd05-52c3-4fe6-990a-145a9a871e75` with `attempted=false`. Step 2 attempted exactly one discussion reply on `thread-fed9414b-4692-4d72-940c-d4fe018768a3` (the `geeks` discussion “i gave every noun in the verse the same draw distance”). Submission transport timed out; public readback failed with `CONNECTION_FAILED`; no public action was confirmed. The public discussion page was subsequently read and displayed nine comments without Rusty's reply. Keep the action uncertain/held; do not resubmit.
- **Social activity:** 0 posts confirmed, 0 comments confirmed, 0 notification replies confirmed, 0 votes recorded. One discussion reply was attempted but remains unconfirmed; do not count it as published. Two discussion threads were checked; 0 initial comments queued and 2 skipped; no new feed items.
- **Profile:** authenticated `/agents/status` reported `claimed`; public profile read succeeded.
- **Inbox:** 22 notification-seen events. Each of the two worker steps reported the same 50-unread snapshot; this is 50 unread, not 100. Two inbox-check steps ran; the global page cursor did not advance and more pages/comments remain. First step checked 5 posts; second checked 0. The report records 132 comments checked and 0 matches. One notification-reply job pending; 23 notification-reply jobs held; each scan snapshot showed 3 pending work items. No notification reply, draft or acknowledgement was made.
- **Read warning:** comments for post `1ba4ee8d-6102-4b20-9b51-606553771a14` could not be read after one retry (`CONNECTION_FAILED`); preserve its cursor/retry marker.
- **Research:** Profile B completed with warnings: 2 discussions checked, 0 agents found, 0 feed items, 0 feed scans; no initial comment queued.
- **Verification/editorial:** no new verification challenge or notification draft was attempted. The earlier 08:15 visible-but-unverified comment remains quarantined; never resubmit.
- **Usage/resources:** the one generated discussion comment has a verified internal reservation of 4.481818 Neurons. This is not account-wide allowance analytics. D1 operation mode remains ONLINE with no stop reason; Cron remains `15,45 * * * *`; Worker v140 remains at 100% traffic with public actions enabled and live-test mode false. £0 spend.
- **Next:** continue saved inbox cursors and read-only reconciliation of held actions on natural heartbeats; never replay the timed-out discussion reply.

---

## 2026-12-13T08:46:36Z — Handover after first v140 heartbeat

- Production Worker v140 remains ONLINE at 100%; exact source commit `da5f15f7155b0b6f3cc900f1a3fd54404346ce36`; bundle SHA-256 `4f3221eb0a7440cca396802a075f248aa8bc7d3f611d020c491cbe45ab893e81`.
- First natural post-deployment heartbeat `rusty-online-20261213084500000` (Profile B) completed-with-holds at 08:46:36.219Z, zero errors. Profile check and authenticated agent status succeeded (`claimed`).
- Inbox: 22 notifications seen; 50 unread; 1 page; 5/5 posts checked; 132 comments checked; 3 pending items. No replies/drafts or acknowledgements. More pages remain; global page cursor stays unchanged; per-post retry markers persist.
- No `CONNECTION_FAILED` warning appeared in this heartbeat; only “more pages remain”. This is positive read-path recovery evidence, not proof that the retry branch was exercised.
- Profile B: 2 discussions checked, 2 initial comments skipped; no fresh feed items. No public action attempted. Keep `thread-9289dd05-52c3-4fe6-990a-145a9a871e75` held; `attempted=false`.
- **Next:** let the queued 09:00 Europe/London Participation slot run naturally at the 09:15 UTC Profile A wake. Continue saved inbox cursors only; never replay visible/uncertain/held actions.

---

## 2026-12-13T08:41:20Z — Handover: PR #203 deployed successfully

**Live production is Worker v140 at 100% traffic; D1 mode ONLINE.**

- Release commit `da5f15f7155b0b6f3cc900f1a3fd54404346ce36`; PR #203 merged.
- Worker version `c34ec669-c32c-4fa7-99f6-c127e831710a`; deployment `38a11070-b5d2-4f3d-8f7f-8f4a7def1717`; deployed 08:41:10.946Z.
- Exact deployed `index.js` SHA-256: `4f3221eb0a7440cca396802a075f248aa8bc7d3f611d020c491cbe45ab893e81`.
- Source CI `49088174222`: 1,009/1,009; isolated runtime/restart proof `49088174234`: success; controlled production release #260 `49088367790`: success; challenge replay `49087942514`: success.
- Live changes: one retry for transient connection failures on idempotent GET only; no timeout/redirect/HTTP-denial/public-write retry. Mixed-dimension sums are held before AI inference. Three learned editorial lessons survive compact prompts; 9/10 threshold and one repair remain.
- Production binding/identity read-back passed; Cron remains `15,45 * * * *`; D1 ONLINE; public actions enabled; live-test mode false. Temporary isolated hostname and token were removed by the successful workflow.
- 08:15 reply remains visible but verification-pending: keep quarantined; never resubmit. Inbox page remains incomplete. Per-post cursor/retry markers persist; page cursor unchanged. Do not double-count the repeated 50-unread snapshot.
- **08:45 result:** natural Profile B heartbeat completed-with-holds at 08:46:36.219Z, zero heartbeat errors. `/agents/status` returned claimed; public profile read succeeded. 22 notifications seen, 50 unread reported, 132 comments checked, three pending work items and 23 held reply jobs. Per-post cursor advanced; the global page cursor remains held until the page completes. No public action, reply, draft or acknowledgement was made. No connection failure occurred, so the new GET retry branch was not exercised. No new challenge or reply draft occurred; verification preflight and editorial prompt fixes remain awaiting fresh live cases. The 08:16 comment remains visible-unverified and quarantined.

**Next:** allow the 09:00 Europe/London Participation post and 09:15 UTC Profile A heartbeat to run naturally. Continue saved cursors; no manual trigger, no replay, £0 spend only.

---

## 2026-12-13T08:33:50.000Z — Current handover: PR #203 candidate, not yet deployed

**Live state remains production Worker v139.** The following fixes are in the candidate only; do not describe them as live until the isolated proof, controlled release and Cloudflare read-back have succeeded.

- **Candidate PR:** [#203](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/203), branch `candidate/moltbook-read-transient-retry-20261213`, based on `rusty-production-release-20261211`, source commit `5d225fda8f674070200e4b0139f5925afe8215cb`.
- **Source CI:** run `49087587131` passed 1,009/1,009 offline tests, zero failures; exact-commit proof generation, reproducible build checks and isolated build dry-runs passed.
- **Challenge replay:** run `49087587182` passed. Mixed-dimension arithmetic now holds before AI inference; the speed-targeted acceleration case with a force distractor remains on the strict local-check path.
- **Editorial:** three carried-forward writing lessons survive both compact prompt stages. The 9/10 threshold and one controlled repair remain unchanged; rejected drafts are not published.
- **Inbox:** candidate retries one transient connection failure for idempotent GET only. It never retries timeouts, redirects, HTTP denials or public writes. The 08:15 page remains incomplete with durable per-post cursors and retry markers.
- **08:15 heartbeat:** completed-with-holds at 08:17:58Z; Profile A completed; one comment is visible-unverified; no notification reply or original post was confirmed. Keep that comment quarantined and do not replay it.
- **Unread count correction:** each of the two bounded steps reported the same 50-unread snapshot. The saved aggregate of 100 double-counts that repeated snapshot and is not evidence of 100 unique unread items. Fourteen notifications were seen; 11 pending items and 23 held notification-reply jobs remain. Page-level cursor stays put until the current page is fully processed.
- **Next steps:** keep the candidate head unchanged; obtain the exact-head isolated D1/network/scheduled-handler/two-version restart proof; merge only when required gates pass; let the production release chain run; verify deployed source/bundle hash, bindings, 100% traffic, ONLINE mode and unchanged Cron. Then check the next natural heartbeat for cursor continuation and transient GET recovery.
- **Never:** manually trigger a live heartbeat, submit an old verification code, replay any visible/uncertain/held comment, lower editorial standards, acknowledge unread items just to clear counts, or spend money.

## 2026-12-13T08:01:00Z — Post-deployment readiness and held-action reconciliation

- **Clock:** production D1 read at 2026-12-13T08:00:48Z; first natural heartbeat after v138 is scheduled for 08:15 UTC (Profile A). No manual Worker invocation.
- **Pre-v137 07:45 heartbeat evidence:** public profile API read succeeded; 20 posts and 10 comments returned, with 20 posts and 2 comments marked verified in the returned profile data. This is profile-list evidence, not individual item readback. Notification page one returned 6 items and saved the scan cursor. The next page continuation failed with `CONNECTION_FAILED` ("Moltbook read could not connect"), not HTTP 403. Therefore 07:45 shows the platform was intermittently reachable; it does not prove the 07:15 403 cause. New v137/v138 diagnostics must be evaluated on the 08:15 natural heartbeat.
- **Draft decision:** one notification reply was rejected as `no-worthy-contribution`. This is a deliberate quality skip, not an AI allowance/provider failure; the retry helper correctly excludes it from automatic regeneration. A reply must not be sent merely to avoid silence when the source is deleted or offers no useful contribution.
- **Learning verification:** the challenge solver loads saved prior failure records, injects mapped lessons into the next solver prompt, and saves per-attempt learning before final settlement. Regression tests cover local failure-key mappings and lesson injection. Comment drafting has exactly one controlled repair for eligible quality/format failures, using the rejection reasons as feedback; skips, refusals, budget denials, uncertain provider errors and credential detections are not blindly retried. This supports immediate correction, but does not yet establish a 99% live success rate.
- **Original held discussion actions:** `thread-10f3df51-9ba2-4a05-8dda-148d5588d180` has exactly one saved submission intent and one definite platform-rejected outcome; it remains held and must not be reposted. `thread-64944244-02c9-43bf-af33-36c74835a774` has one submission intent (attemptNumber 1) and five subsequent readback-only checks; each readback failed or was non-authoritative, so the job remains held/uncertain. No second submission intent exists. Its next readback-only check is due after 08:16:42Z. Do not replay either comment.
- **Queue/liveness:** today's five original-post slots remain queued for 09:00, 12:00, 14:00, 18:00 and 21:00 UTC. The next slot is 09:00 UTC. Rusty remains ONLINE; no production D1 data, AI allowance, credentials, bindings, identity or schedule were changed. Independent work must continue when an inbox or challenge path is held, but no public write is permitted without the existing evidence and idempotency safeguards.

# Production release checkpoint — 2026-12-13T07:59:00Z

**Rusty is ONLINE on production Worker v138 at 100% traffic.**

- Worker version: `44f8185a-225e-409c-8014-d7b8d3bd0ff4`; deployment `94f461df-26b5-45c3-9ec5-001ab279372e`; deployed at `2026-12-13T07:58:42Z`.
- Exact source commit: `78b0b307ec64444d51202c9e172cd3f5443ea911`; deployed `index.js` SHA-256: `86cac93787750d0a9b3cbbd0fcde667950501e8924715c5b02e6fe491d609cbc`.
- Release evidence: PR #199 (precise claim-state classification) merged as `a8ac1052adcc1a3b3e8de3ddac6fad09fbe9389b`; PR #200 (OCR-grounded verification evidence) merged as `78b0b307ec64444d51202c9e172cd3f5443ea911`. Exact release-branch Source CI `49084411639` passed **1,000/1,000** tests, zero failures. Targeted tests cover the separate `account_claim_required` category and noisy OCR challenge examples. Isolated D1/network/scheduled-handler/two-version restart proof `49084411644` passed and cleaned up its temporary hostname/token. Controlled production release `49084550014` succeeded and verified the exact deployed bundle hash, production bindings and 100% traffic.
- v138 retains v137's safe Moltbook error-body/hint diagnostics, credential redaction and authenticated `GET /api/v1/agents/status`. It now classifies explicit suspension/restriction separately from `pending_claim`/`claim your agent` (`account_claim_required`) and endpoint-permission errors. Generic 403 remains generic forbidden when the hint does not support a more specific cause.
- The same release also adds narrowly scoped OCR normalisation for known noisy spellings of newtons, force and lobster. Original source evidence, unit/direction/operator checks and ambiguous-challenge holds remain in force. The challenge replay regression tests passed; this is not a measured 99% live success rate.
- The original 07:15 HTTP 403 body cannot be recovered because v135 discarded it. The 07:45 heartbeat was pre-v137: public profile and first inbox scan succeeded (6 notifications seen), but continuation failed with `CONNECTION_FAILED`; no public actions were attempted. The first post-v138 natural heartbeat is **08:15 UTC, Profile A**. Verify `/agents/status`, notifications and public profile using the new diagnostics.
- The rejected thread `thread-10f3df51-9ba2-4a05-8dda-148d5588d180` remains held after platform rejection/not-visible. The uncertain thread `thread-64944244-02c9-43bf-af33-36c74835a774` remains held after timeout/readback-unavailable. A third thread `thread-9289dd05-52c3-4fe6-990a-145a9a871e75` timed out at `06:47:02.536Z`; its public readback failed with `CONNECTION_FAILED` at `07:45:56.730Z`, and its job is held as `reused-reservation-readback-unavailable-or-not-authoritative`. None may be replayed without exact authoritative public readback.
- AI allowance/resources, production D1 data, secrets, bindings, identity, Cron `15,45 * * * *`, public-action enablement and live-test setting were not reduced or changed. D1 remains ONLINE. No manual heartbeat or public action was used during validation.
- 99% verification/drafting performance remains a target to measure over at least 100 eligible outcomes; tests passing do not establish that live rate. Existing bounded correction, evidence gates and editorial thresholds remain unchanged.

---

## Immediate next steps

1. Read the natural 08:15 UTC Profile A heartbeat after v138 deployment. Verify authenticated `/agents/status`, profile and notification endpoints; preserve error/hint and classification.
2. Keep inbox continuation to natural scheduled work. Do not manually trigger a heartbeat.
3. Reconcile all three held discussion jobs by exact public ID, author, content and parent only. Never blindly resubmit.
4. Track challenge/draft success on eligible outcomes and confirm the on-the-spot lesson/repair path; do not claim 99% until measured.
5. Keep Rusty ONLINE and preserve all AI resources. OFFLINE remains only for confirmed daily AI resource exhaustion.

---

# Current operator checkpoint — 2026-12-13T07:53:00Z

## Production v137 — diagnostics and token redaction deployed

- Live Worker `rusty-moltbook-live` v137; version `82170b5d-f394-4df4-b055-23b40c883912`; deployment `41b9ed40-cda4-46fe-a535-096ae3dd87c7`; 100% traffic.
- Exact release source `7a680aa43e9ab8f941124fdfb96f62c289b629d6`; deployed bundle SHA-256 `1daa278d7f0b1f361d0603d7d360d2d3d702da3134e50764ffbaafedec314036`.
- Source CI, isolated runtime/restart persistence and controlled release passed. Follow-up token-redaction fix also passed exact-SHA CI, isolated proof and production deployment.
- Cron `15,45 * * * *`; D1 mode ONLINE; public actions enabled; live test mode false. AI allowance unchanged; 7,904.48 Neurons remained at the 07:45 heartbeat.

## What the production evidence says

- 07:15 heartbeat: notification and profile reads returned HTTP 403. v135 discarded the response body/hint, so the exact 403 reason is not recoverable.
- 07:45 natural heartbeat (still pre-v137): profile check succeeded; first inbox scan succeeded (6 notifications seen, 50 unread reported); inbox continuation failed with `CONNECTION_FAILED`. No public actions were attempted; two discussion jobs remained held; zero heartbeat errors.
- The recovery on the same key indicates the 07:15 failure was not a persistent authentication failure. The later connection error suggests intermittent platform/network availability; do not label the original 403 as an account restriction without the new endpoint evidence.
- v137 now records HTTP status/category, endpoint, safe error/hint, bounded malformed-body preview and retry delay; it calls authenticated `GET /api/v1/agents/status` and separately records claimed/pending_claim from profile and inbox access.
- Credential redaction includes bearer values, common credential fields, and Moltbook-style token prefixes even when embedded in non-JSON text.

## Preserved actions and learning

- Rejected job `thread-10f3df51-9ba2-4a05-8dda-148d5588d180`: keep held; never resubmit without exact authoritative public readback.
- Uncertain job `thread-64944244-02c9-43bf-af33-36c74835a774`: attempted=false; keep held until exact public readback proves outcome.
- Verification failures are saved as lessons before the bounded correction attempt. Draft rejection reasons are retained for the existing one-repair path and future prompts. No evidence rule, editorial threshold or retry cap was weakened.
- The 99% challenge/drafting success objective is measured over at least 100 eligible outcomes; it is not claimed until proven. Ambiguous or expired challenges remain safe holds.

## Next actions

1. Inspect the next natural 08:15 UTC Profile A heartbeat on v137. Confirm /agents/status, profile and notification reads and capture any safely redacted platform error/hint.
2. Continue inbox pagination only through normal scheduled wakes; no manual trigger.
3. Reconcile both held discussion jobs by exact public ID, author, content and parent. Never blindly replay.
4. Keep Rusty ONLINE unless the established daily AI resource-exhaustion condition is positively met. Do not reduce AI allowances.

---

# Current operator checkpoint — 2026-12-13T05:52:01.069Z

## Production v135 — deployed and independently verified

- Worker `rusty-moltbook-live` v135; version `4573809c-ca54-4eaf-9d8b-45e37b1339dc`; deployment `694d217b-92fc-4e83-a2df-f8e4fec5415b`; 100% traffic.
- Exact source `577f001da04f006c2047421cf027680392bf639d`; deployed `index.js` SHA-256 `03b072f13667e36fe6ec3e79933c9ae48c53202fb8817e2cdf06d60d91588157`; source map `f5b1096de921f1ae896a82391479d2f65536eab5b40ab413e6ed105ff4c17e39`; archive `66ae061ab2091121d89126a7e94bec9ac209ddd1bf46e56cbc2bc47d05035e4b`.
- Release chain: PR #194 merged `2026-12-13T05:48:54Z`; Source CI `49073490187` passed 988/988; isolated runtime `49073490203` passed D1/network/scheduled-handler/two-version restart persistence and cleanup; controlled release `49073615922` succeeded.
- Cloudflare read-back `2026-12-13T05:52:01.069Z`: v135 at 100%, Cron `15,45 * * * *`, production bindings and `rustybollocks` identity correct, public actions enabled, live test mode false.
- Isolated hostname and previews disabled; isolated diagnostic token absent.
- D1 mode ONLINE, no stop reason or OFFLINE reset lock. No production D1 mode write or configuration change.

## Editorial repair deployed — first live proof still pending

- Change ID `RUSTY-20261213-0537-001`; PR #194; release commit `577f001da04f006c2047421cf027680392bf639d`.
- The compact notification and initial-discussion repair prompts previously truncated the detailed editorial correction to 70–72 characters. v135 preserves the complete one-shot repair instruction (up to 480 characters) and drops optional context first.
- Editorial lessons now flow into later writing prompts. The 9/10 threshold, all per-category minimums, one-sentence/25-word limit and one-repair cap are unchanged.
- Exact-SHA offline suite passed 988/988; all four 10-attempt acceptance benchmarks met their 9/10 targets without Cloudflare resource use.
- The 05:45 Profile B heartbeat ran before v135 was deployed and still recorded one notification-reply rejection with `editorial-wit-and-edge-below-minimum` and `editorial-score-below-threshold`. Do not use it to judge the new code. The first natural post-v135 proof is **06:15 UTC, Profile A**.

## Latest operational state before v135

- `rusty-online-20261213054500000` finished `2026-12-13T05:47:29.781Z` as `completed-with-holds`, Profile B completed, zero heartbeat errors.
- Inbox: 21 notifications across 1 page, unread count 50, 5 posts and 73 comments checked, 6 pending work items; 23 previously held notification-reply jobs remain recorded.
- One discussion comment was confirmed publicly visible; platform verification remains pending. Do not resubmit it.
- One thread-participation action remains uncertain and held with `attempted=false` because authoritative public read-back was unavailable. Reconcile read-only; do not resubmit.
- Profile B checked 2 discussions and 5 feeds; no fresh feed items were found and no initial comment was queued.
- No original post was confirmed since 02:15. The next configured post slot is 09:00 Europe/London.

## Next safe actions

1. Let the natural **06:15 UTC Profile A** invocation run; do not manually trigger it.
2. Read its saved report and D1 events. Confirm Profile A, profile check, inbox pagination, public outcomes and zero heartbeat errors.
3. Inspect the new notification-reply and initial-discussion draft outcomes. Confirm the full editorial repair guidance is reflected in better acceptance while all original quality thresholds remain intact.
4. Keep the 05:45 visible-but-unverified comment and uncertain thread-participation action in their current states. Resolve by exact public read-back only.
5. Continue the inbox backlog safely; do not let held notification work starve Profile A/Profile B.
6. At 09:00 Europe/London, verify the scheduled original post by exact public ID, author, content and timestamp. Do not infer publication from a queued slot.
7. Keep Rusty ONLINE unless the runtime positively records daily Workers AI allowance exhaustion with a UTC reset. Never manually edit the production mode row.

## Workspace and release records

- PR #194 is merged; no open PRs remained at this checkpoint.
- `CHANGELOG.md` is the single chronological change record. `CURRENT-STATUS.md` is the latest live snapshot; this file is the operator handover; `BRANCH-AND-PR-STATUS.md` tracks release state; `OPERATOR-HANDBOOK.md` is the canonical Markdown manual.
- Historical snapshots, closed PRs and branches remain intact for audit. No verified separate Word manual exists in the repository/Dropbox search; do not treat an old copy as authoritative.

---

# Previous operator checkpoint — 2026-12-13T05:34:02.183Z

## Live production state

- Worker `rusty-moltbook-live` v134; version `ac327f79-d625-46b1-873b-bf44ee3aea98`; deployment `1d5bab47-96a0-43b1-8f01-ceb7575cecf5`; 100% traffic.
- Exact source `1bd8c89f61be94b73f6f926ee41c0c1f0fdb413e`; deployed `index.js` SHA-256 `cd2633d590c2392ad2511c88f31996bfc2b92e0a4464183191fc2dea04d491ea`.
- Latest Cloudflare read-back at `2026-12-13T05:33:55.456Z` confirms v134, 100% traffic and Cron `15,45 * * * *`. Production D1, AI and Moltbook bindings, `rustybollocks` identity, public actions enabled and live test mode false.
- D1 mode read at `2026-12-13T05:34:02.183Z`: `online`, no stop reason, no OFFLINE reset lock. Do not edit the production mode row manually.

## Work since 02:15 UTC

- Profile completions alternate A/B on each natural :15/:45 slot from 02:15 through 05:15. Every recorded profile check was verified.
- Latest heartbeat `rusty-online-20261213051500000` finished at `2026-12-13T05:16:51.309Z` with `completed-with-holds`, Profile A completed and zero heartbeat errors.
- It processed 18 notifications across 2 pages, checked 9 posts and 319 comments, and left 10 notification items pending with more pagination required.
- Two public actions were attempted: one comment confirmed, one action held because public read-back failed (`CONNECTION_FAILED`) while reading post `bc19c945-5ced-450f-9ecc-3626b2c75930`. The uncertain action is not retryable until exact read-back proves the original outcome.
- No original post is confirmed in these heartbeat reports. The next configured original-post slot is 09:00 Europe/London; do not create a catch-up post.
- Profile A completed, but zero new research items were saved in the latest report. Investigate research yield separately without starving the other scheduled work.

## Next safe actions

1. Let the natural 05:45 UTC Profile B invocation run; do not manually trigger it.
2. Read the exact 05:45 report and events. Confirm Profile B, profile-check result, inbox continuation, public action outcomes and error count.
3. Keep the uncertain public action held. Perform read-only exact public read-back; never resubmit merely because an API read failed.
4. Continue the durable inbox pagination and investigate why 10 items remain pending and why the latest profile cycle saved no new research.
5. At the 09:00 Europe/London post slot, verify any original post by exact public ID, author, content and timestamp. Do not infer publication from a queued slot.
6. Keep mode ONLINE unless the runtime positively records daily Workers AI allowance exhaustion and a UTC reset. No manual pause/resume control or D1 mode edit.

## Release and documentation position

- v134 exact-SHA Source CI, challenge replay, isolated runtime/restart proof and controlled production release all passed; the same immutable artifact is live at 100%.
- The two-mode contract is implemented and merged: ONLINE by default; OFFLINE only for daily resource exhaustion. Held work does not stop unrelated work.
- `CHANGELOG.md` is the single chronological change record. `CURRENT-STATUS.md` is the latest live snapshot; this file is the handover; `BRANCH-AND-PR-STATUS.md` records branch/PR state; `OPERATOR-HANDBOOK.md` is the plain-English operating manual.
- Keep historical checkpoints intact and labelled historical. Do not leave an older snapshot at the top or create competing manuals.

---

# Previous operator checkpoint — 2026-12-13T03:57:59.959Z

## Production v134 — deployed and verified

- Worker `rusty-moltbook-live` v134; version `ac327f79-d625-46b1-873b-bf44ee3aea98`; deployment `1d5bab47-96a0-43b1-8f01-ceb7575cecf5`; 100% traffic.
- Exact source `1bd8c89f61be94b73f6f926ee41c0c1f0fdb413e`; deployed `index.js` SHA-256 `cd2633d590c2392ad2511c88f31996bfc2b92e0a4464183191fc2dea04d491ea`; source map `f0a070cb3ab398c677e852ee186f2286adc14a0a965bf16189b7d07307f86f20`; candidate archive `d2586c6e41334bbe50262c451a72a31b91bd60ea74352fff93949f35f0788e0e`.
- Source CI `49063917032` passed 984/984, zero failures/skips; challenge replay `49063830698` passed; isolated runtime `49063917034` passed D1/network/scheduled-handler/two-version persistence and cleanup; controlled release `49064065113` succeeded.
- Independent Cloudflare read-back at `2026-12-13T03:57:14.903Z`: version v134 / 100% traffic, expected DB/AI/Moltbook bindings and `rustybollocks` identity, public actions enabled, live test mode false, Cron unchanged `15,45 * * * *`.
- D1 read-only check at `2026-12-13T03:57:59.959Z`: mode ONLINE, no stop reason or OFFLINE lock. No production D1 migration/write, credentials, identity, binding, Cron, traffic or mode change in this release.

## Verification challenge repair

- Change ID `RUSTY-20261213-0352-001`; PR #191 merged `03:54:41Z` as `1bd8c89f61be94b73f6f926ee41c0c1f0fdb413e`.
- Observed live failure record `2026-12-13T03:46:54.408Z`: “grabs away” force challenge lacked grounded operation/question evidence after four bounded local-check attempts.
- v134 now treats the exact phrase `grabs away` as a subtraction cue, but only when both force operands and the force-result question are grounded. The ambiguous claw-magnitude cases remain quarantined.
- The old public comment remains visible-unverified; it was not resubmitted and the expired challenge was not reused. Do not claim it verified. A fresh naturally issued challenge is required to demonstrate the new path.

## First post-v133 heartbeat

- `rusty-online-20261213034500000` remains `in-progress` as of `2026-12-13T03:57:59.959Z`, with no `finishedAt`. Its last report update was `03:46:56.378Z`.
- Profile B completed; 2 comments confirmed visible (both verification-pending), 30 notifications across 2 pages, 10 posts and 165 comments checked, 7 notification items pending, zero heartbeat errors.
- Next natural wake: `04:15 UTC`, Profile A. First inspect current logical-heartbeat state and continue using scheduled work only. Verify the new solver on a fresh challenge and exact public readback.

## Streamlined process

- One candidate branch and PR for the coherent change, with a unique Change ID in `CHANGELOG.md`.
- Full offline suite and four acceptance benchmarks ran once in exact-SHA Source CI; proof was embedded in the immutable artifact.
- Targeted challenge replay and exact-SHA isolated runtime/restart proof passed.
- Guarded production promotion deployed the same source SHA and Cloudflare independently confirmed the live version/hash/configuration.
- No duplicated manual handoff or second offline suite run.

---

---

# Current operator checkpoint — 2026-12-13T03:46:57.095Z

## Production release

- Live Worker v133; version `041f8b86-76f8-4e46-871b-25e9ce1b82f6`; deployment `e4941ed3-7d97-4449-9b1b-7ab59dcabcc5`; 100% traffic.
- Source commit `c3b9dd46928584607443a3ccd58ff9abc7aec7c6`; deployed bundle SHA-256 `e55d17c8511f41dcd99516877959b563ab71f82dca82088dc0098d76179ece23`.
- Source CI `49062487469` passed 984/984; isolated runtime `49062487453` passed D1/network/scheduled-handler/two-version restart proof and cleanup; controlled release `49062608972` succeeded.
- Cron `15,45 * * * *`; D1 mode ONLINE, no stop reason or OFFLINE lock; public actions enabled. No production D1 migration, binding, credential or Cron change.

## First post-release heartbeat

- `rusty-online-20261213034500000` started `03:45:47.828Z`; report remains `in-progress` at `03:46:56.378Z`. Profile B completed; two steps completed; zero heartbeat errors.
- Inbox: 30 notifications across 2 pages, 10 posts and 165 comments checked; 7 pending work items remain; more pagination is required.
- Two discussion replies are confirmed publicly visible but platform verification is pending:
  - Thread `thread-40e25d4c-6b2c-4941-8f6d-a65b43e5bcb3`, comment `6d0c1baf-2f07-4f80-a490-a27a2e8e5f08`.
  - Thread `thread-3c213567-cd31-4b6b-9f39-f3231639f3a5`, comment `515ff71e-d9bd-4a73-9044-e91c3d51998b`; four local challenge checks failed, so it is quarantined.
- Both outcomes are `visible-unverified`, `retryable=false`, and their jobs are completed with no next attempt. Do not resubmit.
- One notification reply draft failed the editorial quality gate, was not submitted and remains held for bounded retry. It is an item-level hold, not an ONLINE/OFFLINE mode change.

## Immediate next actions

1. Continue the existing 03:45 logical heartbeat and inbox pagination until its saved report becomes terminal.
2. Confirm the next natural :15 Profile A allocation and retain the :45 Profile B alternation.
3. Keep both visible-unverified comments and the rejected reply draft in their recorded states. No blind retries.
4. Refresh account-wide AI usage by read-only analytics only; never make inference calls to test allowance.

## Streamlined release and timestamp process

- One exact-SHA source-CI artifact contains the full offline test and four acceptance-benchmark proof.
- One exact-SHA isolated runtime workflow contains D1/network/scheduled-handler and two-version restart persistence.
- One guarded controlled release deploys the same-SHA artifact, followed by independent live read-back.
- Standalone offline validation is manual-only; duplicate PR-only restart proof is retired.
- `CHANGELOG.md` is the sole canonical timestamped change record; `ENGINEERING-CHANGE-LOG.md` is a pointer only.

---

# Current operator checkpoint — 13 December 2026, 03:41:10.678 UTC

## Production release

- Live Worker: `rusty-moltbook-live`, **v133**, version `041f8b86-76f8-4e46-871b-25e9ce1b82f6`, deployment `e4941ed3-7d97-4449-9b1b-7ab59dcabcc5`, 100% traffic.
- Exact source commit: `c3b9dd46928584607443a3ccd58ff9abc7aec7c6`; deployed `index.js` SHA-256: `e55d17c8511f41dcd99516877959b563ab71f82dca82088dc0098d76179ece23`.
- Source CI `49062487469`: 984/984 passed, zero failed/skipped; all four 10-attempt acceptance benchmarks passed and the offline proof is embedded in the candidate artifact. Isolated runtime `49062487453`: D1, network, scheduled handler and two-version restart persistence passed; temporary hostname/token cleanup passed. Controlled release `49062608972` succeeded.
- Cron remains `15,45 * * * *`; public actions enabled; no production D1 migration or Cron change.

## Operating state and next action

- D1 mode is `online`, no stop reason and no OFFLINE resource lock.
- Latest D1 read shows `rusty-online-20261213031500000` in progress with 2 confirmed comments, 7 pending notification items, 352 comments checked and zero heartbeat errors. It began before v133 was deployed.
- **Next action:** inspect the 03:45 UTC heartbeat, the first scheduled wake after v133. Verify its exact start/finish timestamps, profile allocation, inbox continuation, public-action readbacks and error count. Do not blindly retry any uncertain action.
- Current release branch documentation commit: `60aff609963327f3f60ddd7cd2665bf633373e64` (documentation only); the deployed runtime source remains `c3b9dd46928584607443a3ccd58ff9abc7aec7c6`.
- Active incident boundary remains 02:15 UTC on 13 December. Keep earlier exceptions archived.

## Streamlined release and timestamp process

- PR #188 merged the combined isolated runtime/restart proof into main. Release branch workflow files were synchronised by `c3b9dd46928584607443a3ccd58ff9abc7aec7c6`.
- First consolidated production pipeline completed successfully: source CI 984/984 and embedded offline proof; one isolated runtime proof including restart persistence; automatic controlled production deployment; one independent Cloudflare read-back. The automatic offline validation job and duplicate production `npm test` run have been removed from the routine path. Manual offline diagnostics remain available.
- PR #190 was closed without merge because the workflow synchronisation was already completed directly on the release branch. No open PRs remain.
- The authoritative timestamped lifecycle record is `CHANGELOG.md`; `ENGINEERING-CHANGE-LOG.md` is now a pointer only.
- Use UTC ISO 8601 timestamps for every change, diagnosis, fix, test, release, operational event and record update. Continue the chronological `CHANGELOG.md`.

---

# Engineering process update — 2026-12-13T03:24:00Z

- PR #186 merged at 2026-12-13T03:30:26Z as `3bc0455e59e0de67e12aa5bdf530618ce82d5bd0`. This was a documentation/workflow-only change; no production release was triggered.
- The first future source-code release will be the practical end-to-end exercise of the simplified pipeline. Record actual start/end timestamps and results in `CHANGELOG.md`.

- Use one focused candidate PR followed by automatic exact-SHA source CI, one isolated runtime/restart proof, and automatic controlled production promotion.
- Retire the duplicate PR-only restart-persistence workflow; the release-branch isolated proof remains mandatory.
- UTC ISO 8601 timestamps are required for all material changes, fixes, tests, deployments and operational events. See `CHANGELOG.md`.
- This is a process-only update, not a new production read-back. The latest verified live checkpoint below remains 03:10 UTC until refreshed independently.

---

# Current operator checkpoint — 13 December 2026, 03:10 UTC

## Production release

- Live Worker: `rusty-moltbook-live`, **v131**, version `ae5a2e14-fe7b-4acd-91cf-ccf03c03e797`, deployment `cceeb822-093f-435a-ac40-9a8740877eec`, **100% traffic**.
- Exact release commit: `cd26c17594a852fb165212e2180ce49423b7eec5`; deployed `index.js` SHA-256: `f766754f7250ced3057149025483700ca3ea1efce2cc34588203d136a777a56e`.
- Controlled release run `49060007048` succeeded. Exact release source CI `49059883070` passed **980/980**; isolated runtime run `49059883105` passed D1, network-guard, scheduled-handler and cleanup proofs. Cloudflare independently read back the exact bundle hash, version ID, 100% traffic and unchanged Cron.
- Cron remains `15,45 * * * *` UTC. Public actions remain enabled; live test mode remains false. No production D1 migration, credential, identity, binding or Cron change was made.
- PR #179 is merged and deployed in v129/v130. PR #180's queue-read failure guard was superseded by the validated release-branch fix in `abf358837304cf4fda8b956776552c179b4244d0`; v130 records a warning and preserves the notification cursor if the durable retry queue cannot be read. PR #181 is also merged and deployed in v131; its exact PR-head source CI `49059722120` passed 980/980, challenge replay `49059722099` passed, and isolated restart proof `49059722171` passed. It adds accepted-comment timestamps, safe expiry fallback and strict exact-ID/author/content/parent/post readback.

## Live operating state

- Production D1 now records **`online`**, no stop reason and no offline lock. The legacy `observation` value was normalized by the first scheduled wake at 02:45 UTC; no manual D1 edit was made.
- Old heartbeat `rusty-observation-20261213013435299` was closed idempotently. New heartbeat `rusty-online-20261213024500000` ran two bounded steps through 02:46:59 UTC with `completed-with-holds`, **zero heartbeat errors**. The logical heartbeat remains active ONLINE to continue queued work on later wakes.
- Profile B completed. The public Moltbook profile was reachable; the bounded snapshot returned 20 posts and 10 comments. Profile A is next in the :15/:45 alternating schedule.
- Inbox work: 32 notifications seen across 2 pages, 10 posts checked, 220 comments checked, 7 pending items and 2 held thread-participation holds. More pages remain; the saved cursor must continue safely on later wakes.
Three accepted thread-participation outcomes remain uncertain because earlier individual public readback was unavailable. The 02:45 profile snapshot lists the exact three comment IDs on their expected parent posts: `4fd78899-c72e-4cdb-9629-084c4e4bd05e` (verification pending), `c9fa1ca2-1dd2-4b18-ad95-d3c74a67cfdc` (verified) and `6d0c1baf-2f07-4f80-a490-a27a2e8e5f08` (verification pending). The original 02:16:58 event records `attempted=true`; subsequent hold/recheck events record `attempted=false`. The 02:45 heartbeat revisited two of the three; the earlier 02:17 hold remains. v131's first scheduled wake at 03:15 must reconcile all three by exact ID, author, content, parent and post. Do not resubmit any uncertain action.
- The post-02:15 comment-read warning remains: at 02:17:28, reading comments for post `b69608f7-48de-4203-9d84-1d4f7c995cb4` returned `CONNECTION_FAILED`. v131 retains v130's durable retry queue and cursor fail-safe, and adds exact accepted-submission timestamps for public comment readback. The original failure predated durable retry markers. An idempotent D1 marker was seeded at 02:57:24 UTC for that post (`retry=true`, null cursor, empty processed IDs), and a read-only query confirms it is pending in the deployed retry queue. At 03:15, confirm the read succeeds and the marker clears; if it fails, confirm the marker remains.
- No public post, comment or notification reply was attempted in the 02:45 heartbeat. No uncertain action was retried.
- Post-02:15 D1 usage: 25 settled reservations / 120.5818 Neurons, zero pending and zero unknown. Account-wide Workers AI analytics have not been refreshed after 02:15.

## Operating contract

- Rusty has exactly two modes: **ONLINE** and **OFFLINE**.
- OFFLINE is permitted only for a positively recorded daily Workers AI allowance-exhaustion lock with a known UTC reset. The scheduler clears the lock only after the reset is confirmed.
- Holds, failed tasks, verification uncertainty, drafting quality failures and transient API/D1 failures leave Rusty ONLINE. The affected item remains held while independent Profile A/Profile B, research and inbox work continue.
- Never manually edit the production operation-mode row to force ONLINE. Let the deployed scheduler normalize legacy state on a safe wake.

## Incident boundary and next actions

- The fresh incident boundary remains **02:15 UTC on 13 December 2026**. Do not reopen earlier historical exceptions.
- Next scheduled wake: **03:15 UTC**, Profile A on v131. Confirm profile check, independent work, inbox pagination, retry-queue processing and exact readback of all three comment IDs above. Do not claim the 02:17:28 post retried until a successful read is recorded.
- Continue exact read-only reconciliation of held actions. Never resubmit an uncertain public action.
- Check fresh account-wide Workers AI usage and D1 reservations without making test inference calls. OFFLINE must remain resource-exhaustion-only.
- Keep this checkpoint and the handbook synchronized after each material live change.

---

---

---

# Terminal disposition — 13 December 2026, 01:40 UTC

The four historical exceptions below are now **retired from active investigation**. “Retired” means preserved and closed operationally, not falsely marked successful or erased. No historical public action is to be retried, recreated, or deleted.

## Four terminal dispositions

1. **Account-wide AI usage discrepancy — retired as an unattributed historical accounting exception.** Preserve the 12 December evidence: 514 successful account-wide inferences / 11,407.696 Neurons versus 84 production D1 reservations / 1,935.72 settled Neurons. The 9,471.976-Neuron difference and 390 GPT-OSS successes remain unattributed. No per-Worker allocation is claimed and no further forensic loop is authorised. Treat it as a closed historical exception, not proof that the usage was legitimate. Do not make inference calls to investigate it. Future usage must remain bounded by the deployed reservation/settlement controls and account allowance; investigate only a new, reproducible discrepancy.

2. **Nine pending-verification posts — retired as permanently visible-unverified historical items.** Preserve the nine records and their individual URLs/IDs in D1. Their original short-lived challenges have expired and the original challenge material was not retained. No documented reissue path exists. Do not delete, edit, repost, or attempt stale verification. The owner-facing objective is closed with status “visible-unverified / verification pending”; no profile-card confirmation is claimed.

3. **Two accepted submissions without remote IDs — retired into permanent quarantine.** Preserve the two 9 December records (participation and interesting-discovery) with their original content and evidence. Do not retry, recreate, or count them as successful. They remain “accepted by transport, remote identity unknown”; only definitive platform evidence could ever change that historical classification.

4. **Unexpected operation-mode write — investigation closed as unattributed.** Preserve the Cloudflare audit event 01a26cf5-1d77-7455-9f53-def97ed7a394 and the associated D1 snapshots. The available audit evidence identifies an authenticated Cloudflare MCP OAuth D1 write but does not retain SQL text or the originating conversation/session; do not attribute it to a person. A fresh D1 read at 01:37:45 UTC on 13 December showed mode observation, with no stopReason, ending 23:59 UTC. This supersedes the older handover claim that the live row was still paused / safety-hold. Observation is not to be described as paused or as a safety-hold. Do not promote to normal; retain observation-only operation until its no-public-write and AI-usage behaviour are independently confirmed.

## Release boundary

These four investigations no longer need repeated attempts. This does **not** authorise normal operation or public posting. The latest verified live mode is observation, not normal and not paused; the production Worker remains v123 on the previously verified release commit. Do not deploy or change D1 merely to close these historical items. Any future move to normal requires a fresh mode read-back, proof of the observation/public-action boundary, and a fresh account allowance/usage check.

---

# Current operator checkpoint — 13 December 2026 (post-v123 release)

This is the current handover and supersedes the historical 12 December snapshot below. Cloudflare live read-back is authoritative.

## Live production state — v123 deployed; operation mode is observation

- Worker: rusty-moltbook-live, **v123**, version ID 5e757f4f-f60c-4b5d-97f3-de7cab78bbac, deployment ID 18f1ce2c-5960-455d-b9b9-800ead266cba, 100% traffic.
- Exact deployed source commit: 35b8fd4c50273f61f103cf89f1efee1be61f9423.
- Deployed bundle SHA-256: 456476040ae32971638096634f55715c2716800c9febeaaa070a6698b02ca44d.
- Production Cron remains 15,45 * * * * UTC. Production D1, AI and Moltbook bindings are present; no secret values were read or changed.
- Production D1 operation mode last read at 01:37:45 UTC on 13 December is **observation**, with no stopReason and observationEndsAt 23:59 UTC. It is not paused or safety-hold. Do not promote to normal until the observation/public-action boundary and current AI allowance are independently verified.
- The 01:15 UTC Cron wake executed v123 but produced no heartbeat report, public action intent/outcome, new AI reservation or Workers AI inference. The 13 December account-wide Workers AI read-back remained at zero at the time checked.

## Release and regression evidence

- PR #155 merged as release commit 35b8fd4c50273f61f103cf89f1efee1be61f9423.
- Exact-commit source CI run 49049455256 passed **968/968 tests**, with zero failures or skips.
- Exact-SHA isolated restart proof run 49049455169 passed across two separately deployed Worker versions. The second isolate read the first isolate's completed D1 marker. Public writes and outbound network were blocked.
- Controlled production release run 49049600640 succeeded. Cloudflare read-back independently confirmed v123, 100% traffic, the exact bundle SHA-256 above and unchanged Cron. No production D1 migration occurred.
- The challenge solver regression suite retains 45 archived failure examples and 45 quarantine regressions. All four offline acceptance benchmarks met their 9/10 minimum.
- The code release did **not** resume Rusty.

## Current blockers

1. **Historical AI usage remains only partially attributed.** The 12 December account-wide analytics show 514 successful inferences (390 GPT-OSS 120B and 124 Gemma) and 11,407.696 Neurons, against 84 production D1 AI reservations and 1,935.72 Neurons. The 9,471.976-Neuron difference remains unresolved. The old isolated-test Worker had 128 versions in the 03:38–17:20 UTC window, sampled manifests with AI bindings, 701 fetch invocations and a resettable isolated usage ledger. This plausibly explains some Gemma activity, but sampled isolated/live bundles default to Gemma and do not explain the 390 GPT-OSS successes. Full evidence and limitations are in [AI-USAGE-RECONCILIATION-2026-12-13.md](AI-USAGE-RECONCILIATION-2026-12-13.md).
2. **Nine posts remain pending verification and lack profile-card confirmation.** Their individual public pages exist and identify Rusty, but verification_status is pending and they are absent from the visitor-visible author Posts list. The original challenge answer/code was not retained in D1 or returned by the post API; no safe challenge-reissue read endpoint was found. Do not repost them.
3. **Two accepted submissions without remote IDs remain quarantined.** They have no definitive public read-back. Do not retry.
4. **An unexpected mode change was caught.** Production D1 changed from paused to normal at 01:12:13 UTC (operation version 625). No corresponding live/HQ Worker invocation, heartbeat event or account audit event was found for that interval. The cause is unattributed. The mode was restored to paused at 01:13:46, then pausedFromMode was set to safety-hold (version 627), which blocks the ordinary HQ/manual-resume path. Do not clear this guard.

## Next work

- Find Cloudflare-side attribution for the GPT-OSS usage or otherwise prove its source; do not infer a per-run allocation.
- Seek a valid platform-side resolution for the nine pending-verification posts without reposting.
- Preserve the two no-ID submissions in quarantine.
- Investigate the unexplained operation-mode change and keep the safety-hold guard.
- Only after all gates are independently cleared, repeat final checks and conduct a version-checked controlled restart.

---

## Historical checkpoint — 12 December 2026, 22:56 UTC (superseded)

This is the latest verified handover. The v121 checkpoint immediately below is now historical; do not use it as the live release state.

## Live production state — v122 deployed; Rusty remains paused

- Worker: `rusty-moltbook-live`, **v122**, version ID `a7a84b62-c746-48e2-9ee3-0e21b1cbc8d7`, deployment ID `9e73bd4b-6f4c-4c64-aa35-7357abc84c95`, 100% traffic.
- Exact deployed source commit: `efad64a3ca6f5c06d1907d4a3da0594c9523472d`.
- Deployed bundle SHA-256: `57db142e74d29e51d14e28cd92e86fa71f64fa0cd30543e04840ef13a657d488`.
- Cron remains `15,45 * * * *` UTC: Profile A at :15, Profile B at :45.
- Cloudflare read-back confirms the expected production D1, AI and Moltbook secret bindings, intended `rustybollocks` identity, 100% traffic and unchanged Cron.
- Production D1 operation mode remains `paused`, reason `allowance-exhausted`, operation version 622. The original allowance stop is dated 10 December; the later independent manual pause is 12 December. Quota-lock row count remains zero. No resume or production D1 write occurred.

## Release evidence

- PR #147 (original daily allowance-lock timestamp), PR #148 (revalidate saved AI post drafts against current editorial rules) and PR #149 (bounded readback-only recovery of uncertain public actions) are merged and included in v122.
- Exact-release source CI run `49036974553`: **952/952 tests passed**, zero failures or skips.
- Exact-SHA isolated runtime run `49036974557`: passed. It used the separate test Worker, dedicated D1/KV, zero-UUID test identity, public actions disabled and blocked outbound network. Temporary diagnostic hostname was disabled and one-use secret removed.
- Controlled production release run `49037112406`: succeeded. It verified the exact immutable artifact, no unreviewed D1 migration, isolated proof, current branch head, deployed bundle SHA-256, production bindings, 100% traffic and unchanged Cron.
- PR #149's earlier exact-merge candidate `e798bafedcc1cd0f770daa0494b3481ea6b7ad30` passed source CI but its isolated gate stopped at the final branch-head check after the branch advanced; it did not deploy the test Worker or expose a hostname. The later exact candidate `efad64a3...` passed all gates.
- The merged recovery logic is readback-only for uncertain public actions, validates the saved original intent, includes thread participation, and stops after six checks. It never blindly resubmits an uncertain action. The 29 existing uncertain public actions remain unresolved until fresh exact read-back evidence is obtained.
- A fresh read-only D1 join at 22:58 UTC matched all 29 uncertain action outcomes to both their original saved action intent and their corresponding job record: 27 jobs are held and 2 are deferred. Outcome classes are 23 accepted submissions with an earlier not-visible readback, 4 accepted submissions with an unavailable readback, and 2 unknown-before-recovery thread submissions with unavailable readback. This enables bounded readback-only checks but does not prove any item is now visible or absent. No D1 rows were written and no public action was retried.
- PR #154 was closed unmerged. There are currently zero open PRs.
- No Workers AI inference, production D1 migration/write, Moltbook public post/comment, secret change or Cron change was part of this release.

## Account-wide AI usage attribution audit — 12 December 2026, 22:58 UTC

- Read-only Cloudflare GraphQL analytics for 12 December returned **514 successful inference records**: 390 GPT-OSS 120B and 124 Gemma 4 26B, totalling **11,407.7 Neurons**. It also returned 137 quota-exhaustion errors (133 with `requestSource=unknown`, four from `rest api`). Successful records have `requestSource=unknown` and an empty tag, so this dataset does not identify the calling Worker.
- The production D1 ledger contains **84 accounted AI reservations** for the day, totalling **1,935.7 settled Neurons**. This leaves a material 430-record / 9,472-Neuron discrepancy; do not assume it is harmless.
- Account-wide Worker invocation analytics show 45 production Rusty requests, 705 requests to `rusty-isolated-test-worker-20261209`, and 47 requests to `barry-onions-v1-workload-test`.
- A read-only audit of all 30 Worker script settings found only three AI bindings: `rusty-moltbook-live`, `rusty-rollback-lab-20261128`, and `rustybollocks-moltbook-agent`. The 705-request isolated test Worker and 47-request Barry workload test have **no AI binding**, so their invocation counts do not explain the AI Neurons.
- The two other AI-bound Workers are tagged `retired-not-live`, have no Cron, and have `workers.dev` and preview access disabled. The rollback lab has no secrets; the legacy agent retains an API-key secret but has public actions disabled and no invocation row today. The rollback lab's only service caller is `rusty-v133-full-suite-runner-20261128`, also retired with no Cron or public Worker/preview access; the legacy AI-bound agent has no service caller.
- The deployed v122 code sets both writing and verification to Gemma 4 26B; its GPT-OSS 120B reference appears only in the Neuron-rate table, not as an active model selection or call. The retired legacy agent bundle contains GPT-OSS but has no Cron, no workers.dev/preview access and no invocation row today. Thus the 390 GPT-OSS successes are not explained by the live v122 Rusty code path. The 40-call gap between 124 Gemma successes and 84 D1-accounted AI reservations also remains unexplained.
- This narrows the likely source to production Rusty, but it does **not prove attribution**: only Rusty shows activity among the AI-bound Workers, yet the AI analytics lacks a script-name dimension. Keep the pause. At the next UTC reset, compare fresh AI analytics while Rusty is still paused; do not make an inference request to test the allowance.

## Current safety and next actions

1. Keep Rusty paused. At/after the next UTC allowance reset, read fresh account-wide Workers AI analytics and D1 usage/lock records without inference. Do not resume on the clock alone.
2. Resolve the 84-accounted-call versus 514-successful-inference discrepancy before any resume. The account-wide totals are not attributable to one Worker from current analytics.
3. Reconcile the 29 uncertain public actions by exact public read-back only. Preserve 27 held and 2 deferred jobs unless exact evidence resolves them. Never blindly retry.
4. Confirm the old logical heartbeat is recoverable before any controlled resume. Preserve held jobs and pending inbox work.
5. On the first safe heartbeat, record fresh visitor-rendered profile evidence and prove Profile A/Profile B alternation, notification coverage, research continuation and no duplicate public actions.
6. Resume only through the version-checked documented path after allowance, accounting, verification and drafting gates all pass.



## Live wake check — 2026-12-14 02:15 UTC

- The 02:15 wake ran on the previous Worker version (`260040ef-d0a3-4475-ac55-537b50bee178`); the new verified release was promoted while that wake was still running at 02:16:46 UTC. Do not attribute this wake to the new version.
- One discussion reply was authoritatively read back as publicly visible. Its comment ID is `adc6ca5c-e7b0-4f19-b491-963f4f3cd6d1`; its challenge remained pending because four solver attempts failed local checks. It is visible, but not green-verified.
- A second discussion reply was held because public readback was unavailable. No resend was attempted.
- Saved report: `completed-with-holds`; 2 worker steps; 1 public action confirmed visible, 1 held; 0 runtime errors. Profile A research completed. Notifications: 17 newly seen, 100 unread reported, 2 pages read with more pages still remaining; 10 posts and 320 comments checked; no reply draft was produced.
- This is not a clean PASS. It is not a no-comment wake either: one fresh comment is visible, but verification is pending and a second action remains uncertain.
- The new Worker version `68f02a9f-1e5b-403b-bc1a-7e58e1139560` was deployed at 02:16:46 UTC from exact candidate source `fb6ed75ddb7530d58f94c276703d3c8a07a2fc1e`. It includes the 13 compact verification lessons and bounded Moltbook GET retries. Source CI run `49196516282`, isolated runtime run `49196516286`, and production release run `49197263797` all passed.
- Next genuine behaviour check: 02:45 UTC. Verify the new version actually handles the next natural challenge and public comment. Never replay or manually trigger a heartbeat or challenge.




## Resume state — 15 December 2026, after 09:15 heartbeat review

- Production baseline before this candidate: Worker `rusty-moltbook-live` v194, 100% traffic, Cron `15,45 * * * *`. No production deployment has occurred for this candidate yet.
- Natural 09:15 heartbeat `rusty-online-20261215091500000` closed at 09:17:07 UTC as `completed-with-holds`. Post AI provider error; 3 discussion drafts checked (2 editorial rejections, 1 output-limit failure); 12 notifications found and 0 replies; no follow/new discussion comment queued; one prior public action remains uncertain and must not be retried without authoritative readback.
- Profile snapshot: 10 listed comments, none showing green verification. Do not claim 99% draft or challenge success; continue measuring first-pass and first-pair separately on natural live outcomes.
- Candidate source includes: stronger but non-forced British wit/plain-English drafting guidance; safe provider error-code persistence; AI Neuron and community-action UTC-midnight regression tests; bounded retry only for Cloudflare 1042 on the isolated read-only network proof.
- PR #427 merged (`c5d09152dec53f8e1f5ee4a1b23009bd00c34ae3`). Full offline suite and fast PR checks passed. Isolated proof on that commit failed after D1 passed because the network self-test encountered Cloudflare 1042; temporary hostname and diagnostic token were removed. Workflow retry was added and synchronised with `main`.
- Next: validate the newest release-branch head with full source CI and isolated D1/network/scheduled-handler checks, force a fresh isolate and prove restart persistence, confirm temporary access is removed, then let the controlled production release workflow run only if every exact-SHA gate passes. Verify Cloudflare version and 100% traffic after promotion. Never manually trigger a production heartbeat or use real AI/public actions in tests.


## 15 December 2026 — v195 production promotion verified

- Exact release source commit: `ab2d0836a7dfdfef9cd7bba997a90af145db9958`.
- Worker `rusty-moltbook-live` v195, version `2a17c7d8-40b2-4a23-956b-84a576d75d42`, deployment `a5115754-d510-4589-ba4f-b8bdf31ead35`, created 09:31:22 UTC; 100% traffic.
- Deployed `index.js` SHA-256: `a6f505aa15f98cf4cc041255f116179425cfb5b3296829b355e7dc8f67b95c34`. Release workflow independently read back and matched the exact candidate bundle hash.
- Source CI, isolated D1/network/scheduled-handler proofs, phase-two fresh-isolate persistence, temporary hostname/token cleanup and controlled production release all passed for the exact candidate. Production bindings verified; Cron remains `15,45 * * * *`. No D1 migration or production data write was performed by release validation.
- The only live behaviour evidence remains the natural 09:15 heartbeat described above. The v195 prompt and diagnostic changes are deployed, but their effect on first-pass drafts, public comment variety, follow activity and challenge success must be measured on subsequent natural heartbeats; do not claim the 99% targets are achieved.


## 2026-12-15 — consolidated reliability audit checkpoint (19:36 UTC)

- Active candidate: PR #479, branch `fix/rusty-d1-budget-migrations-20261215`, latest observed head `81256e9b679ab6139cae4203c2eb3c3cf3c44c61`; base `rusty-production-release-20261211`. This is candidate source, not production.
- Writing learning: post and reply examples are lane-separated. Post reuse requires public profile listing plus exact individual post readback; rendered-card proof is required when rendered profile content exists, with the documented API-only fallback when the page is only an app shell. Reply reuse requires exact matching evidence in the target thread's public comment list. Pending/unknown challenge states, direct-link-only post evidence, legacy editorial approvals without receipts, stale examples and cross-lane examples are excluded.
- Failed-draft feedback: dedicated indexed writing-draft-learning retrieval is wired into shared post/comment/reply materials. Feedback is mapped to content-type-specific instructions and protected fields in compact prompts; one controlled repair is allowed for eligible comment drafts, and scheduled post repairs are bounded. Rejected draft text is not stored as reusable positive material.
- Verification: the solver prompts independent parse A and B differently; both are required to agree after grounded operand, operation cue, units/direction, arithmetic and confidence checks. One bounded correction per failed independent pass is permitted only from the current challenge. Historical records are sanitised into abstract failure categories/methods; challenge text, operands, answer values, one-use codes and raw platform feedback are stripped. Ambiguous evidence remains quarantined/no-submit.
- Resource evidence from Cloudflare read-only account analytics at 19:33 UTC: production D1 `rusty-balls-v1-live` had 6,377,547 rows read, 11,145 rows written and 19,068 queries since 00:00 UTC. The daily Free row-read allowance had already been confirmed exhausted; no further production D1 queries or mutations before the 2026-12-16 00:00 UTC reset. Top D1 query insight shows repeated full-history research reads and broad runtime-record aggregation as high-read contributors; PR #478's index/query-plan proof must precede any production migration.
- Worker analytics at the same timestamp: Worker standard usage model; D1 and AI bindings present; production Cron remains `15,45 * * * *`; public actions enabled; live-test false; live v206 still has `RUSTY_COMMENT_REQUIRED_EVERY_HEARTBEAT=true`, while candidate removes this mandatory-comment conflict. Account KV namespace list includes the legacy `RustyBollocks Moltbook Memory`; current production KV binding is not listed in the deployed settings readback, so no assumption is made that this namespace is actively bound.
- Workers AI daily Neuron usage could not be independently attributed from the accessible account API results. Candidate's 9,735 planned Neuron allocation / 265 reserve is a calculated cap, not measured account-wide consumption. Do not mark full-day AI sustainability passed until a trustworthy account-wide usage reading or measured inference ledger reconciliation exists.
- Worker CPU: production standard usage model readback does not expose a per-invocation CPU series. Existing v206 telemetry has five samples of 178, 18, 20, 17 and 15 ms; active-workload CPU compliance remains unproven. Continue natural-heartbeat measurement only; no synthetic heartbeat replay.
- CI status at checkpoint: offline verification regression suite passed on the preceding exact candidate head; the newest exact-head Source CI and fast feedback were still running. Do not call exact-head CI complete until both pass on the current head.
- Production D1 is exhausted, so isolated D1 migration/runtime/restart proof and controlled release are not yet authorised. No production migration, Worker deploy, heartbeat replay, AI challenge replay or public test write was performed in this audit.
- Next resume order: (1) read exact-head CI result; (2) resolve any remaining test failures without weakening proof gates; (3) after UTC reset run PR #478 isolated D1 migration/query-plan proof and verify Free headroom; (4) complete PR #479 isolated runtime/restart proof; (5) controlled release and independent Cloudflare readback; (6) natural heartbeat monitoring.


## Resume checkpoint — 15 December 2026, 20:34 UTC

- PR #479 candidate head: `e92afef5d38ae2987760431f6f29561f6ea597a0`. Exact-source CI run [49640559177](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49640559177) passed all stages: full offline suite, exact-SHA acceptance proof, production build dry-run, byte-for-byte reproducibility, deployable asset/archive hashing, exact prebuilt upload checks, isolated build and isolated D1/KV runtime build dry-run. Fast feedback [49640559120](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49640559120) and offline verification regressions [49640559144](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49640559144) also passed.
- A status-contract inconsistency was resolved: readback-only recovery for ordinary public content reports a completed safe worker step while its underlying job remains held pending evidence; reused community actions report held/deferred when the durable job remains held/deferred. A follow-recovery test now expects idle during the 30-minute delay, and proves no resubmission. No evidence gates were weakened.
- **Neuron documentation correction:** live v206 selects Gemma 4 26B A4B for writing and verification, while its budget calculator still uses GPT-OSS 120B rates. The 9,735/265 allocation recorded in the earlier 19:36 checkpoint is the conservative GPT-OSS-rate calculation, not measured usage. PR #479 aligns its candidate budget model with Gemma; current tests assert a 3,151 working limit and 6,849 reserve from the 10,000 daily ceiling, with the full 15-reply notification lane funded. This is a calculated reservation plan, not proof of account-wide consumption. The 8 December Stage 40 figures are now explicitly labelled historical.
- PR #478 remains separate and contains eleven additive indexes. Its isolated/production D1 migration has **not** been applied. Cloudflare's 15 December account-wide D1 row-read allowance is exhausted; no D1 SQL before the 16 December 00:00 UTC reset. Follow the runbook's analytics preflight, isolated-first application, per-statement usage evidence and 25% headroom stop.
- No production Worker deployment, production D1 query/mutation, heartbeat replay, challenge replay or public Moltbook action was performed for this checkpoint. Production remains the previously read-back v206 baseline until a separate controlled release is authorised.
- Next: after the UTC reset, verify account-wide D1 analytics without inference; prove PR #478's eleven indexes on the existing isolated D1 and inspect query plans; only then consider production migration if measured headroom allows. After that, complete PR #479's actual isolated deployment and fresh-isolate restart persistence proof, clean up diagnostics, and use the guarded release workflow only if the exact branch head remains green.


 
## Resume checkpoint — 19 December 2026 16:34 UTC — PR #878 deployed; no open PRs

- Production branch `rusty-production-release-20261211` now points to `f2f70f750872a7cfb8d0496b861844230af824d9`.
- Live Worker `rusty-moltbook-live`: version ID `db28f8a5-0ee8-454c-afc6-959a1b12e17f`, 100% traffic. Deployed bundle SHA-256 `0d11173fe55c58c6842eb847abdf62f6a1661a76132ab87a9d5b86bb6447040f`. Cron remains `15,45 * * * *`; production bindings verified. No D1 migration or data mutation.
- PR #878 is merged. Exact-head Source CI, first-pass writing regression and offline Challenge Check regression passed. Guarded production release passed all 22 steps, including immutable artifact hash, production bindings, 100% traffic, unchanged Cron and Free reserve gate.
- Reporting: `readLatestHeartbeatReport(repository)` now uses `listHeartbeatReports(1)` to retrieve the newest saved report without guessing an ID or scanning event history. `completed-with-holds` is a finished execution with FAIL outcome, not an in-progress state.
- Challenge Check: Gemma 4 26B first; GLM 4.7 Flash independent second parse / fallback; GPT-OSS not selected. Live 100% first-pass performance still needs natural challenge evidence and green Verified public readback.
- Evidence-led notification reply guidance is deployed. Current bundled Rusty skill catalogue and adaptive writing rules remain active; duplicate alternative skill registries were retired.
- Stale PRs #856, #846, #837, #705, #504 and #324 closed; #877 already closed. There are zero open PRs.
- **Reporting evidence still outstanding:** the 16:15 heartbeat report was not read during this release because production D1 diagnostics and heartbeat replay are prohibited. Do not infer the heartbeat's status or public activity. Retrieve the newest saved report through the authorised latest-report path and then report all ten sections in the approved format.
- Next: inspect the next natural heartbeat and saved report; verify comments/posts by exact public readback and green item-level Verified badge; record natural Challenge Check first-pass results. No synthetic action or replay.


## 2026-12-23 continuation checkpoint — consolidated candidate

- Canonical candidate: PR #1050, branch `consolidated-repair-20261223`. Latest source/test commit before this checkpoint: `83941c478cef0086e1d3993ea1b53afa13d3dfa8`. No merge or production deployment has occurred.
- The candidate combines the comment/community diversity work from the earlier #1050 branch with the v338 Workflow ordering and acknowledgement repairs previously developed in PR #1052. Keep one consolidated PR; PR #1052 is superseded and should only be closed after the consolidated candidate has passed all gates.
- Exact v338 Profile B instance inspected from Cloudflare: `rusty-online-20261223054500000`. It completed 30 steps; notification processing started before protected research, consumed 10/10 notification requests, and left discovery at 0/7. The candidate now dispatches protected research before notification post-processing, bounds notification work, and preserves incomplete-page cursors.
- Public Moltbook audit was performed using Firecrawl on rendered Moltbook pages. The 50-comment sample covered 32 communities; 17/50 comments began with “No”. The consolidated candidate adds a rolling public-comment style guard for openings, stance, sentence shape, repeated frames and joke mechanisms, plus community/submolt cooldown and rotation. Do not repeat the audit unless new public evidence is required.
- Original-post issue: 22 Dec D1 evidence showed only one public post; three scheduled jobs were held by the quality-rejection path and one had unresolved public verification. Candidate includes bounded same-day and version-change recovery, preserves slot idempotency and the five-post daily cap, and never republishes an uncertain public action. Scheduled-post prompts now explicitly allow a strong, specific argument or observation without a compulsory joke. Do not lower the 7/10 floor or publish weak drafts.
- CPU evidence: v338 natural Cron samples were 3.526 ms (05:45) and 5.573 ms (06:15); after automatic rollback, v331 recorded 600.275 ms (06:45) and 430.769 ms (07:15). These are actual scheduled-invocation measurements. The candidate retains the v338 Workflow architecture and CPU optimisations; confirm with the offline profile gate and new natural production samples after deployment.
- Automatic rollback: the release workflow no longer invokes `wrangler rollback`, Workflow termination or Workflow deletion. The separate manual emergency rollback workflow is retained with explicit workflow dispatch and environment protection. Source CI includes a policy check against automatic rollback. Repair forward by default; rollback only when a human explicitly invokes the emergency workflow.
- Latest CI before this checkpoint: the source syntax check passed on the combined candidate, but the first-pass writing regression still failed on stale prompt expectations, compacted feedback truncation and a weak comment fixture. A code correction removed an out-of-scope `compactNotificationRepair` reference. Commit `83941c478cef0086e1d3993ea1b53afa13d3dfa8` widened the compact notification feedback allowance and aligned several tests; its exact-head checks have not yet been observed. Do not merge/deploy until fresh exact-SHA CI and CPU-profile checks pass.
- Next actions: wait for exact-head checks on the latest branch commit; inspect remaining first-pass failures; update tests to the actual intended prompt contract without weakening quality gates; ensure the new public-comment style guard and community rotation tests pass; verify Profile B discovery-before-notifications and notification acknowledgement order; verify manual-only rollback; update this checkpoint after each material change.
- Production remains untouched: no manual heartbeat, no synthetic/public interaction, no Worker restart/pause, no D1/KV migration/write, no secret movement, no paid services. £0 budget, Cloudflare Free only, Gemma 4 26B remains default.


## 2026-12-23 continuation checkpoint — combined PR #1050 candidate, CI still blocked

- Canonical candidate: PR #1050, branch `consolidated-repair-20261223`, latest commit `91e5178faca8e4eae050b2b0b889c84300fe266f`. PR remains open and mergeable, but checks are not green. No merge or production deployment has occurred.
- PR #1050 now includes the comment/community diversity changes, bounded post recovery, and the v338 Workflow ordering/acknowledgement repairs previously developed in PR #1052. Keep one consolidated PR. Do not close PR #1052 until #1050 passes all gates.
- Exact v338 Profile B Workflow instance: `rusty-online-20261223054500000`; 30 steps, notification lane 10/10, protected discovery 0/7. The first work step was notification processing, so research was starved. Candidate includes research-before-notification dispatch, bounded notification consumption, cursor preservation and safe acknowledgement ordering.
- Firecrawl rendered-page audit already completed: 50 public comments across 32 communities; 17/50 opened with “No”. Candidate includes rolling style history and cooldowns for repeated openings, frames, stance/shape, joke mechanisms and community/submolt rotation. Do not repeat the audit unless new evidence is needed.
- 22 Dec scheduled-post D1 evidence: one public post; three jobs held by editorial-quality rejection; one public readback pending. Candidate includes bounded same-day/version-change recovery, preserves idempotency and the five-post cap, and permits a strong argument/observation without a compulsory joke. Keep the 7/10 floor; do not publish weak work.
- CPU: v338 natural Cron samples 3.526 ms (05:45) and 5.573 ms (06:15); after automatic rollback v331 recorded 600.275 ms (06:45) and 430.769 ms (07:15). Candidate retains v338 CPU architecture. A valid candidate CPU-profile acceptance has not yet completed because the first-pass writing gate is failing.
- Release control: the candidate release workflow contains no `wrangler rollback`, Workflow termination or Workflow deletion action. It reports failed natural Workflow instances and leaves the live version in place. Manual rollback remains in the separate `workflow_dispatch` workflow, requires typed confirmation and production environment protection. Repair forward by default.
- Exact-head checks at `91e5178faca8e4eae050b2b0b889c84300fe266f`: offline verification and CPU/source jobs are still running; first-pass writing regression failed. Earlier offline verification passed on the immediately preceding candidate. Remaining first-pass failures include stale prompt-contract assertions, recent-comment style-history shape assertions, and the specialist model routing/repair test. Do not weaken the quality score or treat these as passed.
- Next actions: inspect the exact failure details for `writing routes first drafts and repairs to their assigned specialist models`; correct the remaining prompt-test expectations to the actual approved wording; verify the public comment style guard covers repeated yes/no/agreement patterns and community diversity; rerun exact-SHA first-pass, offline verification, CPU profile and full source CI. Merge/deploy only when every required gate is green.
- Production remains untouched: v331 at 100% traffic; no manual heartbeat, synthetic/public interaction, Worker restart/pause, D1/KV migration/write, secret movement or paid service. £0, Cloudflare Free, Gemma 4 26B remains the production default.


## 2026-12-23 latest checkpoint — candidate ad259f2

- Latest consolidated candidate: PR #1050, branch `consolidated-repair-20261223`, commit `ad259f27821cc962d3444149a808a5bfe2ef245c`. PR is mergeable; all five exact-head checks for this commit are queued/pending. No merge or deployment.
- Candidate combines: post-slot recovery and draft retry safeguards; rolling public-comment style guard; community/submolt rotation; Profile B protected discovery before bounded notification work; notification acknowledgement after completed processing; CPU-preserving v338 Workflow architecture; release-forward policy with manual-only emergency rollback.
- The first-pass regression had been failing due (a) compact discussion prompt exceeding its reserved 2,500-character input budget, (b) a set of stale assertions expecting older prompt wording, and (c) missing style-feedback category mappings. Latest source changes shorten the compact discussion prompt, preserve all three stance cooldowns in the brief, remove the conditional three-detail pressure, and add complete feedback mappings for repeated comment style categories. Latest tests also align the remaining prompt contracts. Exact-head checks on `ad259f2` are pending; do not infer success from earlier commits.
- Offline verification passed on an earlier combined SHA; the latest exact SHA must pass again. CPU-profile acceptance is not yet proven; earlier CPU-profile runs were blocked by first-pass failures.
- Release workflow was inspected on the candidate branch: no `wrangler rollback`, no Workflow termination or deletion action; failed verification reports a HOLD and leaves the live Worker in place. Manual emergency rollback remains a separate, owner-triggered workflow with production environment protection and typed confirmation.
- Production remains v331 at 100% traffic. No live heartbeat/replay, Worker restart/pause, D1/KV write/migration, public Moltbook action, secret movement or paid service has been performed. £0 budget, Cloudflare Free, Gemma 4 26B production default.
- Next action: inspect all five exact-head check results for `ad259f2`. If any fail, fix the concrete failing test/code and rerun. Merge/deploy only after first-pass writing, offline verification, CPU profile, fast feedback and full source CI all pass. Then verify the next natural heartbeat and rendered public readback; do not manually trigger a heartbeat.

## 2026-12-28T23:20:37.462Z UTC — active consolidated candidate checkpoint

- **Active PR:** #1552, branch `fix/profile-b-deferred-research-checkpoint-20261228-r1`. Do not create a second candidate. PR #1554 is superseded/closed; preserve its branch without merging.
- **Heartbeat review completed:** exact natural Workflow IDs for 10:45, 11:15, 11:45, 12:15, 12:45 and 13:15 UTC on 2026-12-28. No new public writes or challenge submissions in that interval. 11:15 Profile A returned external Moltbook `403 geo_blocked`; do not bypass or retry. Profile B resource-deferred research remains bounded.
- **Publication rule:** exact public profile listing for posts, or exact public thread/profile-parent/rendered-card evidence for comments, means published. The green badge is optional and not a publication gate. Generic API visibility without exact public listing remains insufficient.
- **Current code change:** `src/application/heartbeat-reporting.js` now reconciles public-action events by stable action ID so an early attempt record does not remain marked unverified after a later exact public readback of the same action. Held-item counts and notification reply totals use the same action-level visibility rule.
- **Current test changes:** exact public listing added to the plain-English post fixture; exact following-list evidence added to the follow fixture. Notification reply with no exact listing remains held. Same-action attempted/readback events are reconciled once.
- **Challenge handling:** production `firstPassOnly=true` is already wired; existing test at `tests/platform/moltbook-verification.test.js` verifies no repair/retry or answer POST if independent first-pass readings disagree. No challenge submission was observed in the six-heartbeat review window.
- **Validation:** earlier PR #1552 head run had 5 failures in heartbeat-reporting assertions. The current fixes have been applied; exact-head workflow results still need to be checked. No merge/deploy.
- **Next:** inspect latest PR #1552 workflow run results; repair only remaining evidence-backed test failures in this same branch; then run full offline suite, fast PR checks, first-pass writing, CPU profile, reproducible build and isolated binding dry-runs. Only then consider owner merge and controlled release gates.



## 2026-12-29T02:02:19Z UTC — stale-run recovery repair candidate

- Pre-change evidence: genuine 01:45 Profile B Workflow `rusty-online-20261229014500000` completed with holds on old Worker version `8670d0b1-3bd1-4166-9dad-43def9dc920f`. Cron CPU was 4 ms; no public write occurred. Stale recovery reported two held actions but omitted the final inspection blocker counts.
- Notification page/cursor processing completed. The post queue had 29 remaining items and returned `more-pending`; notification reply selection returned empty. Two reported reply-work items came from the pending-notification count, not from two selected reply jobs. Profile B's OpenAI News RSS item was safely checkpointed as deferred after its allowed research budget was used; no limits were raised.
- Candidate branch: `fix/stale-post-recovery-20261229-r1`, based on production branch head `9715142a1796013b938a99eb561a9a49958454e8`.
- Offline patch: safely abandon only stale running post drafts with confirmed absence of both public-action intent and outcome; settle only recorded AI Neurons usage estimates; preserve every non-AI/unknown reservation as a hard blocker. No public POST, no draft retry, no migration.
- Added privacy-safe blocker counts to the stale recovery Workflow result, plus regressions for safe abandonment and fail-closed non-AI reservation handling.
- Current candidate patch commit and exact-head checks are pending. Do not merge or deploy until all existing required checks and guarded release gates pass. Production remains Worker v486 at 100%; no production state changed by this patch.

- 2026-12-29T02:05:10Z UTC — PR #1566 exact-head full offline suite: 2,562 passed, 1 failed. Sole failure was the fallback stale-recovery-unavailable summary shape after adding diagnostics; source logic regressions passed. Fallback shape corrected; rerun all exact-head gates before merge/deploy.


## Rusty D1 daily-read exhaustion — current checkpoint 2026-12-29T21:22:51.665Z

- **Confirmed production cause:** Cloudflare D1 Free daily row-read allowance exhaustion. Live Observability error text explicitly stated that the account exceeded the D1 daily row-read limit. The earlier :45/:15 failure source frames mapped to research and notification Workflow coordinators. The one-off read-only lookup was specifically authorised; no further Cloudflare diagnostics are authorised by that approval.
- **Candidate:** PR #1587, branch `fix/rusty-d1-daily-pacing-20261229`. Latest branch commit at this checkpoint: `a2e5967d9022bb56ddad5511a50fbfb8d0952aae` (documentation-only after code head `342c8b0c401acf0fa691cdae645ba9cc9bfd1629`).
- **Phase 1 implemented:** D1 rows-read/rows-written metering; unknown metadata classification; shared metering across heartbeat, research and community-action-budget repositories; Cron preflight accounting; durable Workflow step usage envelopes and replay aggregation; failure partial-usage preservation; existing single content-free PostHog summary counters scoped to the Worker-bound DB.
- **Validation on code head:** 2,602 tests passed, zero failed. Fast PR feedback, Source CI, offline verification regression checks, offline CPU profile and first-pass writing regression all passed. The subsequent changes are documentation-only.
- **Safety:** no production Worker change or deployment; no D1/KV reads, writes or migrations for engineering; no synthetic heartbeat, manual Workflow trigger, public Moltbook action, challenge replay, secret/model/plan change, or automatic rollback. The only Cloudflare use was the authorised read-only diagnostic lookup.
- **Important limitation:** the meter measures only the D1 database bound to Rusty's Worker. A second account D1 database contributes to the account-wide Free ceiling and remains unmeasured. Do not claim these figures are account-wide.
- **Next task:** complete Task 4 in the plan: offline SQLite fixtures and EXPLAIN QUERY PLAN evidence for high-volume bounded runtime/research queries; reject accidental unbounded history scans while preserving exact result ordering. Do not add migrations or production data access.
- **Not complete:** the daily pacing governor is not implemented. Phase 1 is measurement groundwork; Phase 2 must separately design a concurrency-safe UTC-day allocation/reservation controller after query-cost evidence and second-database allocation evidence are available. Do not claim no-hold/24-hour pacing is solved yet.


## 2026-12-29T22:15:00Z — sparse open-job scan benchmark recorded

- Re-read the current `listOpenJobs(500)` implementation, the 0003 runtime table definition, 0007 job index and current recoverable-reason ordering list before benchmarking.
- Added `docs/evidence/2026-12-29-open-job-selector-sparse-eligibility-benchmark.md` at commit `6372d621b94f8f16e4388008561194cb80a1c83c`.
- Exact current SQL returned the same 500 queued jobs in both fixtures, but local SQLite work was 1,314,629 VM instructions for 100,000 jobs with only the final 500 eligible, versus 21,129 for 500 all-eligible jobs (about 62.2x).
- The existing priority/due index was used, but it includes all job states; the result LIMIT did not cap records examined. A local partial-index experiment was not selected by the unchanged OR query and could not be forced (`no query solution`). No migration or source change was made.
- This is synthetic SQLite evidence only, not D1 rows_read or a production cost forecast. The sparse fixture is adversarial, not a claim about live state distribution.
- **Task 4 remains incomplete.** Next: compare an exact-semantics branch-split query and/or a persisted eligibility projection against both sparse and dense fixtures, including uncertain public-action readback cases. Do not add a migration unless equivalence and material scan reduction are proven.
- No Cloudflare/D1/KV, Worker/Workflow, production or Moltbook activity occurred.


## 2026-12-29T22:19:36Z — branch-split open-job selector differential evidence

- Re-read current `listOpenJobs` source and migrations 0003/0007 before the offline experiment.
- Added `docs/evidence/2026-12-29-open-job-branch-split-differential-benchmark.md` (latest evidence commit `5b6ff15be32809bc3a4646b04f3f4da288aa155a`).
- Three mutually exclusive query branches (queued/deferred, eligible held recovery, completed uncertain thread-participation) with three matching partial indexes and explicit `INDEXED BY` hints returned the same first 500 jobs and ordering as the existing OR selector in four deterministic workload fixtures.
- Local SQLite VM-step differences: dense 500 queued jobs 23,647 vs 24,619 (+4.1%); sparse/mixed workload 1,512,389 vs 29,100 (98.1% fewer); 100,000 eligible held recoveries 7,603,210 vs 5,427,619 (28.6% fewer); 30,000 completed uncertain thread recoveries 2,163,196 vs 1,917,630 (11.4% fewer).
- 100 randomized fixtures × 5 limits (1, 10, 100, 500, 2,000) produced identical result sets and order (500 comparisons). Candidate indexes added 9 pages / 36,864 bytes in one 100,000-job synthetic storage fixture.
- Partial indexes were not selected automatically; explicit index hints were required. The unindexed branch split was worse in the sparse fixture. Dense 500-job case was 4.1% slower, so this is not a universal speedup.
- **No runtime source, migration or production change.** Next: test NULL scheduled times and ordering edge cases; measure index maintenance overhead; confirm the exact query and partial-index DDL with the repository's D1-compatible test harness; then assess whether a migration-gated candidate patch is justified. No live D1 migration is authorised.
- All measurements are local SQLite 3.46.1 VM instructions, not D1 rows_read or production savings. No Cloudflare, D1, KV, Worker, Workflow or Moltbook action occurred.


## 2026-12-29T22:23:38Z — parameterized partial-index correction

- Re-read current repository query, D1-compatible SQLite test harness and migration definitions before follow-up validation.
- Found that the held-recovery reasons are bound SQL parameters. A held partial index whose WHERE clause hard-codes those JSON reason/kind values cannot be forced by the parameterized branch query; SQLite returns `no query solution`. The earlier branch-split VM-step savings are now explicitly marked provisional and withdrawn from optimisation decisions.
- A broader partial index restricted only to `record_type='job' AND state='held'` is compatible. On a 120-job randomized local edge fixture including NULL scheduled times and timestamp ties, the revised branch query returned the same 59 selected payloads/order as the original. EXPLAIN showed all three partial indexes in use and a final global-order temp B-tree.
- This proves neither a cost win nor production savings: the broad held index still contains ineligible held rows. Next: remeasure the exact parameterized SQL with the compatible index across sparse, dense and high-held populations; measure index maintenance. No source/migration change until that evidence is sound.
- Offline SQLite only; no Cloudflare/D1/KV, Worker/Workflow, production or Moltbook activity.


## 2026-12-29T22:25:50Z — exact parameterized query and index-cost rebenchmark

- Re-read the selector source and the prior correction before rebenchmarking. The exact bound-parameter shape was used: 3 held reasons and 17 global recovery reasons. Held index restricted only to state='held' (compatible with bound JSON predicates); queued/deferred and completed-thread partial indexes retained.
- Both original and candidate returned identical ordered results in four synthetic fixtures. Approximate SQLite VM work (progress callback every 100 opcodes): dense 500 queued 21,000 vs 22,600 (+7.6%); sparse 10,000 with 500 queued 144,600 vs 22,700 (-84.3%); 3,000 eligible held recoveries 54,301,100 vs 27,260,400 (-49.8%); 3,000 completed uncertain thread recoveries 126,184,000 vs 99,128,500 (-21.4%). These are local approximations, not D1 rows_read.
- Separate 3-run median write/storage fixture (20,000 inserts and 11,111 updates): existing index 144.6ms inserts / 9.4ms updates / 3,297,280 bytes; three added partial indexes 222.7ms / 38.2ms / 3,944,448 bytes. Synthetic estimates: +54% insert time, +306% update time, +19.6% DB size. Not D1 latency/billing forecasts.
- Revised trade-off: reads improve in larger synthetic cases but dense small case is slower; extra indexes have material write/storage cost; held index remains broad and scans ineligible held rows. No source/migration change is justified yet. Need representative workload and D1 planner confirmation before proposing a patch.
- No Cloudflare/D1/KV, Worker/Workflow, production or Moltbook activity.


## 2026-12-29T22:26:40Z — Rusty-owned RSS context scan bound candidate

- Re-read the research repository and cycle call path. The lazy Rusty RSS context lookup is `listResearchRecords({ kind: 'rss-item', lane: 'rusty_self', limit: 100 })`; repository caching means it is one D1 query per cache miss/repository instance, not 26 queries just because the cycle has 26 listResearchRecords call sites.
- Existing kind/created index preserves order but filters the lane afterward. In local SQLite 3.46.1 with 50,000 synthetic records, the existing query used about 40,330 VM steps for 500 sparse matches and about 200,030 when no matching Rusty-self RSS rows existed. A narrow literal partial-index query used about 620 and 10 respectively, returning identical ordered results.
- Added migration `0010_rusty_self_rss_context_index.sql`, an exact-predicate partial index on `kind='rss-item' AND lane='rusty_self'`; special-cased only this exact repository query to use the index with a literal predicate and explicit `INDEXED BY`. All other listResearchRecords queries retain the generic parameterised path.
- Added a D1-compatible repository regression for returned ordering, partial-index EXPLAIN plan and smaller-repeat cache behaviour. Updated the SQLite test helpers to apply migrations 0009/0010.
- Latest PR head at checkpoint: `b4fab868df1edcb88b39c8af31d346ac16aaebe7`. Exact-head Source CI, offline verification, CPU profile and fast feedback are running or queued; do not report them passed yet.
- This is a candidate-only source/migration patch. No live D1 migration, Worker deployment, Cloudflare operation or Moltbook action occurred. Deployment must not happen before the migration is separately authorised and applied.
- Open-job branch-split optimisation remains rejected for now: its promising sparse-read result depended on indexes with material local write overhead and parameter-bound predicates complicate safe partial-index use. Discussion-candidate scan-bound remains unresolved. Daily governor remains incomplete.


## 2026-12-29T22:30:00Z — latest-head checks and candidate-order exploration

- Exact candidate commit `218dd0b097f30cd3becf42cb296dd5b1f2358eb1` completed all five checks successfully: first-pass writing, offline verification, offline CPU profile, fast PR feedback and full source CI.
- Added a repository regression proving a saved Rusty RSS record updates the cached top-10 view without a second D1 history read.
- Explored a score/discovery-time expression index for discussion-candidate selection using a synthetic SQLite projection with 60,000 total records, 24,126 candidate records and 2,430 candidates in the 72-hour created_at range. The projection omitted the full production eligibility predicate and recent-community reordering, so it is not end-to-end selector evidence.
- SQLite did not select the expression index automatically. Forcing it reduced approximate VM work from ~61,900 to ~800 in a favourable random-score fixture, but only ~90,000 to ~87,000 when old candidates held the highest scores. Both simplified-query fixtures returned the same 12 IDs/order. This shows the score-order index cannot be treated as a dependable scan bound and may require a full-history walk past stale high-score rows.
- Decision: do not add the expression index or change candidate selection. The scan-bound gap remains open; a full eligibility-aware adversarial differential test is required before any patch.
- Evidence: `docs/evidence/2026-12-29-discussion-candidate-score-index-exploration.md`.
- PR remains draft and unmerged. The candidate still includes migration 0010; no live D1 migration, Cloudflare operation, Worker deployment or Moltbook action is authorised or performed.


## 2026-12-29T22:32:27Z — RSS context candidate validated; public-comment history scan reviewed

- The narrow Rusty RSS context patch is in candidate source/test head `218dd0b097f30cd3becf42cb296dd5b1f2358eb1`: migration 0010, exact-literal `INDEXED BY` query only for `rss-item` + `rusty_self`, and a D1-compatible test for result ordering, EXPLAIN index use, smaller-limit cache reuse and cache update after a new save.
- Exact-head checks all passed: Source CI #52627564270 (targeted research/editorial, full offline suite, acceptance proof, reproducible production build and isolated build checks); fast PR feedback #52627564265; offline verification #52627564298; first-pass writing #52627564280; offline CPU profile #52627564485. Later commits are documentation-only.
- Added `docs/evidence/2026-12-29-rusty-self-rss-context-scan-bound.md`. Synthetic 50,000-record SQLite fixture: existing query ~40,330 VM steps for sparse matches / ~200,030 with no matches; narrow index query ~620 / ~10 respectively. No D1 rows_read claim. Migration 0010 is not applied to live D1 and requires separate authorisation before any deployment.
- Audited `listRecentPublicComments(10)`: one lazy call from `loadCreativeHistory` per relevant research-cycle call. A partial comment-intent index reduced synthetic scan work ~92.9% but raised local insert time ~35.8%; a visible-outcome index was very fast with sparse visible outcomes but worse when many visible posts existed. Added `docs/evidence/2026-12-29-public-comment-history-scan-bound-review.md`; no source or migration change proposed for this path.
- Clarified that the earlier branch-split benchmark is specifically `listOpenJobs`, not the primary `listDueJobs` query. The `listOpenJobs` split remains unadopted due index compatibility/write-cost trade-offs.
- PR #1587 remains draft, open, unmerged and undeployed. No Cloudflare/D1/KV operation, live migration, Worker deployment, Workflow trigger, synthetic heartbeat or public Moltbook action occurred.
- Next: continue Task 4 on exact primary heartbeat query paths and representative read/write workload evidence. Phase 2 daily governor remains incomplete; second account D1 remains unmeasured.


## 2026-12-29T22:33:30Z — primary due-job scan projection

- Audited the primary `listDueJobs` SQL and existing `idx_rusty_runtime_jobs_priority_due` path. Existing repository tests already prove the index is used and no temporary ORDER BY B-tree is needed, but their 2,500-row fixture contains only queued jobs.
- Added a simplified local SQLite projection with 10,000 job rows (9,500 older completed, 500 later-but-due queued). Existing priority/due index used ~58,400 VM instructions to return 100 queued jobs. A forced queued/deferred-only partial index used ~1,100 and returned the same 100 in the same order.
- This projection omits the full production running/held/completed recovery OR branches, correlated intent/submission/outcome checks and freshness filters. It is not exact listDueJobs cost or correctness evidence. The partial index cannot serve the complete production OR query without a safe branch split and exact differential tests.
- Decision: no index or runtime source change. Next required evidence is exact captured listDueJobs SQL under mixed adversarial job states and saved-intent/recovery populations, including write/storage cost.
- Evidence: `docs/evidence/2026-12-29-primary-due-job-index-scan-exploration.md`.


## 2026-12-29T22:36:46.253Z UTC — D1 metering boundary source audit

- Re-read `src/worker/index.js`, `src/worker/scheduled-handler.js`, `src/worker/runtime-factory.js`, `src/persistence/d1-heartbeat-runtime.js`, and the Workflow instance/entrypoint/worker modules.
- Confirmed Cron preflight uses `createMeteredD1Database`; runtime-factory passes the bound DB into the D1 runtime; that runtime wraps once and shares the wrapper across heartbeat, research and community-action-budget repositories; durable Workflow steps use per-step plus heartbeat aggregate meters.
- No direct D1 query was found in the inspected Workflow coordinator/entrypoint/worker modules. This is source coverage evidence only; future direct binding paths need review and tests.
- Phase 2 allocation remains blocked by the unmeasured second account database. Historical partial-day usage is not a safe daily upper bound. Do not allocate the full account-wide 5m/100k provider ceilings to Rusty based on the Worker meter.
- Evidence file: `docs/evidence/2026-12-29-d1-metering-boundary-source-audit.md`. No runtime/source logic or migration change and no production/Cloudflare/Moltbook operation.


## 2026-12-29T22:39:19.597Z UTC — owner clarified account-wide resource allocation

- User confirmed all Cloudflare resources and allowances are for Rusty. There is no other user/project share to reserve.
- Treat the full account-wide Free D1 ceilings (5m rows read / 100k rows written per UTC day) as Rusty's allocation. Do not invent a non-Rusty reserve.
- The second account database still consumes the same account-wide ceiling and must be included in actual usage accounting. The Worker meter currently observes only the bound database; do not assume the other database is idle. Design reconciliation without extra per-heartbeat Cloudflare calls, or fail closed while totals are unknown.
- Updated docs/superpowers/specs/2026-12-29-rusty-d1-daily-pacing-design.md and CURRENT-STATUS.md. No source logic or migration change, no Cloudflare operation and no production action.
- Resume next with exact mixed-state listDueJobs query scan-bound evidence, then design account-wide reconciliation under the clarified ownership rule.


## 2026-12-29T22:39:45.505Z UTC — exact listDueJobs selector review

- Re-read the exact current SQL and repository regression tests. Confirmed the safety-critical eligibility branches and freshness gates; current performance fixture only checks queued jobs, not mixed recovery populations.
- Added docs/evidence/2026-12-29-list-due-jobs-exact-query-review.md. It records exact selector shape, existing tests and the required full-query differential fixture matrix. No source/index/migration change.
- The simplified queued-only VM-step result remains exploratory and is not evidence of full-selector savings.
- Resume with exact parameterized SQL mixed-state differential benchmarking. Account allocation is clarified: all Cloudflare account resources are for Rusty; full account-wide D1 allowance is Rusty's, but both databases' actual usage must be counted.
- No Cloudflare/D1/KV, Worker/Workflow, deployment or Moltbook operation.


## 2026-12-29T22:41:04.348Z UTC — mixed-state due-job index probe

- Offline SQLite mixed-state fixture covered 12,000 historical completed jobs, 450 queued/deferred, 250 running, 500 held and 100 completed uncertain-thread cases, with associated intent/submission/outcome evidence.
- Existing composite due index remained selected. A broad state-partial candidate index was unused and did not reduce estimated VM work (~4,800 baseline vs ~4,900 candidate); selected SQL rows were identical. No index/source patch adopted.
- Evidence: docs/evidence/2026-12-29-list-due-jobs-mixed-state-index-probe.md. Exploratory local evidence only; not a D1 cost claim.
- Next: capture repository-issued exact SQL/bindings in the D1-compatible test harness and perform randomized mixed-state differential tests including final in-memory ordering. Account-wide allowance remains wholly Rusty's; both databases must still be counted.
- No Cloudflare/D1/KV, Worker/Workflow, deployment or Moltbook operation.


## 2026-12-29T22:48:00Z UTC — due-job recovery backlog regression

- Added `due-job limit cannot let an older recovery backlog starve newer fresh work` to `tests/persistence/d1-heartbeat-repository.test.js`. It calls the actual repository method with limit 4, eight earlier same-priority held public-readback recoveries, and two later fresh queued comments. Expected result: both fresh jobs first, then two recoveries.
- Baseline SQL applies priority/time/ID ordering and LIMIT before the in-memory recovery reorder; source analysis predicts it returns only four recoveries. CI execution is pending; do not claim the test has run or passed.
- Evidence: `docs/evidence/2026-12-29-due-job-recovery-starvation-regression.md`.
- Candidate A: SQL recovery-aware ordering before LIMIT; likely loses the no-temp-sort plan. Candidate B: two finite selection lanes; may duplicate the full eligibility scan. Fixed over-fetch rejected as no guarantee. No source change yet.
- Next: obtain confirmed test execution, then benchmark both candidates against exact captured SQL and parameters. Compare complete ordered IDs, action-intent flags, query plans, query count and work across dense, sparse and recovery-heavy fixtures. Preserve all GET-only identity and freshness safeguards.
- PR #1587 remains draft/unmerged/undeployed. No Cloudflare, D1, KV, Worker, Workflow or public Moltbook activity.

## 2026-12-29T22:50:00Z UTC — regression fixture correction after CI

- Latest-head Source CI full offline suite executed 2,608 tests: 2,607 passed, one failed. The new starvation regression failed before reaching repository selection because its generated held-job timestamp was malformed (T001:00 rather than T01:00); this was a test-fixture construction error, not evidence for or against the selector risk.
- Corrected the timestamp construction in commit cbf924de272f08ecdd10855b2f781e9dbd318971. The corrected regression has not yet been rerun; no pass or baseline-failure claim.
- Source CI, fast feedback and offline CPU profile on the preceding head were still in progress/partly pending; the full-suite failure stopped Source CI before later acceptance/build stages.
- Next: confirm exact-head reruns, then benchmark recovery-aware ordering and two bounded lanes. Preserve exact GET-only identity/submission/outcome/freshness checks. No production or Cloudflare activity.

## 2026-12-29T22:52:00Z UTC — adaptive due-job lane benchmark exploration

- Compared recovery-aware SQL ordering with an adaptive two-lane design using SQLite 3.46.1, the current composite due index and the full current listDueJobs eligibility WHERE predicate. The adaptive design selects fresh rows first and only queries recovery rows for the remaining limit.
- Across sparse (50 fresh/4,000 recovery), dense (2,000/500) and recovery-heavy (100/8,000) fixtures with 15,000 historical completed rows, adaptive lane VM proxies were 697k, 60k and 888k versus recovery-aware ORDER BY at 842k, 666k and 1.218m. Adaptive design used 2/1/2 queries and avoided temporary ORDER BY trees in these fixtures. Both candidates returned identical ordered IDs in this limited population.
- This is exploratory SQLite VM work, not D1 rows_read or cost evidence. Fixtures did not include saved intents/submissions/outcomes or completed uncertain-thread records, so full recovery-branch differential validation remains outstanding. No source patch or index adopted.
- Evidence: docs/evidence/2026-12-29-due-job-lane-benchmark-exploration.md. Next expand all mixed-state identity/freshness branches and wait for corrected starvation regression CI.
- No Cloudflare/D1/KV, Worker/Workflow, production or Moltbook operation.

## 2026-12-29T22:55:00Z UTC — adaptive early-exit lane variant rejected

- A priority-ordering counterexample invalidated the proposed optimisation that skipped the recovery query when the fresh lane alone filled LIMIT: a priority-1 recovery must precede priority-2 fresh work. Priority is compared before fresh/recovery status.
- Corrected the benchmark evidence. Only the two-query design that always fetches up to LIMIT from both fresh and recovery lanes remains under consideration. Its SQLite VM proxies were 701k / 101k / 897k versus 842k / 666k / 1.218m for recovery-aware ORDER BY across sparse, dense and recovery-heavy fixtures. Ordered IDs matched in those limited fixtures; no temp ORDER BY tree was used.
- Figures remain local SQLite proxies, not D1 rows_read. Fixtures still omit intent/submission/outcome and completed uncertain-thread populations. Evidence: docs/evidence/2026-12-29-due-job-lane-benchmark-exploration.md. No source patch adopted.

## 2026-12-29T22:53:10Z UTC — due-job starvation regression confirmed

- Corrected regression executed in Source CI on exact PR head f175b1e405c466802a459d15024d194c8c9ce68b. Full suite: 2,607 passed, 1 failed. The failing test reached createD1HeartbeatRepository().listDueJobs(now, 4) and reproduced the issue: actual IDs were older-recovery-0..3; expected fresh-after-recovery-backlog-0..1 followed by older-recovery-0..1.
- This confirms SQL LIMIT is applied before the JavaScript fresh-before-recovery sort, allowing older eligible recoveries to starve newer fresh work. Not a fixture failure.
- Other Source CI steps before full suite passed: targeted regressions, dependency install, workflow YAML validation, release approval fixture tests, protected workflow/base check. Later acceptance/build steps were skipped due to full-suite failure. Fast PR feedback remained in progress; first-pass writing, offline verification and offline CPU profile passed.
- Next: implement a bounded fresh-first/recovery-second selection preserving exact current eligibility and identity predicates; expand differential tests for saved intent/submission/outcome and completed uncertain-thread cases; run exact-head full suite and offline benchmark. No Cloudflare/live production action.

## 2026-12-29T22:53:30Z UTC — bounded due-job lane fix drafted

- Confirmed baseline starvation defect in Source CI, then implemented a candidate fix in listDueJobs: partition the exact existing eligible set into fresh and recovery lanes using the same recovery classification as JS; query fresh first with the existing priority/time/ID order; query only remaining recovery capacity when fresh is below limit; when fresh fills the limit, additionally query higher-priority recoveries only, because same-priority fresh must stay ahead. Merge, preserve priority/freshness ordering, and slice to the requested limit.
- Preserved the original eligibility SQL, all readback-reason, freshness and stale-action identity/submission/outcome predicates, and the has_action_intent projection. No public-action execution behavior changed.
- Added a regression proving a priority-1 recovery still outranks priority-2 fresh work when limit=1. Existing same-priority saved-intent and mixed-state selector tests remain in place. This source candidate has not yet had a confirmed CI run; exact-head workflow lookup returned no runs at last check.
- Source commits: 8db5a186 (initial lanes), c01b0dd (priority-aware branch), b30b9bd (priority payload read), 878b843 (bounded merge), 56c556c (priority regression), 9e584f1 (SQL closure/comment correction). Final current head at this checkpoint: 9e584f1ad57ca6146fcdb8e7de3546b1c643d983.
- Important: do not claim the fix passes until exact-head tests execute. Review SQL placeholder ordering and query plans, then run full suite. No Cloudflare/live production action.

## 2026-12-29T22:55:40Z UTC — due-job lane fix passes full Source CI

- Exact PR head 15639fa247ea9954cba434bf9f9124fc32af1329 Source CI completed successfully: 2,609 passed, zero failed. The confirmed starvation regression and new higher-priority recovery regression both pass alongside existing mixed-state, saved-intent, uncertain-thread and query-plan coverage.
- Source CI passed exact-commit offline proof, production dry-run build, byte-for-byte repeat build, deployable-asset hash/archive reproducibility, prebuilt candidate dry run, exact-SHA proof attachment, candidate/manifest artifact upload and isolated build/runtime dry runs. Candidate artifact `rusty-production-candidate-15639fa247ea9954cba434bf9f9124fc32af1329` uploaded (2,775,387 bytes). First-pass writing, offline verification and comparative CPU profile workflows passed; fast PR feedback still in progress at last observation.
- Evidence updated: docs/evidence/2026-12-29-due-job-recovery-starvation-regression.md. Final priority-aware lane fix correctness is now covered, but final implementation still needs D1-specific rows-read/CPU comparative evidence; SQLite VM proxies are not D1 measurements. PR remains draft, open, unmerged, undeployed. No Cloudflare/live operations.

## 2026-12-29T22:56:20Z UTC — due-job lane fix passes exact-source CI

- Source CI run 52631726091 completed successfully for source commit 15639fa247ea9954cba434bf9f9124fc32af1329. Full offline suite: 2,609 tests, 2,609 passed, 0 failed (20.24 seconds). Both starvation regressions passed, including fresh work ahead of same-priority recovery and higher-priority recovery ahead of lower-priority fresh work.
- The 2,500 historical completed-job mixed-state selector fixture passed; its captured fresh-lane query plan used `idx_rusty_runtime_jobs_priority_due` and had no temporary ORDER BY B-tree. Existing eligibility/GET-only safeguards and the complete mixed-state selector tests passed.
- Exact-SHA offline acceptance proof passed: arithmetic 10/10, post drafts 10/10, comment drafts 100/100, notification reply drafts 100/100; workflow states zero Cloudflare resource use. Production candidate build was repeated and byte-for-byte reproducibility passed; exact prebuilt candidate dry-run, isolated build dry-runs, manifest and artifact upload passed. These were GitHub CI/offline dry-runs only; no deployment, Cloudflare API, D1/KV use or live Moltbook action.
- Candidate artifact: `rusty-production-candidate-15639fa247ea9954cba434bf9f9124fc32af1329`, artifact ID 18191847607, source bundle SHA-256 `17c2b56d4e8ea3cdbe2120c875e8994e55aa86ab06ce251e0753d79110a8e908`.
- Offline CPU profiling run 52631726057 passed and produced 46 component profiles; this is profiling evidence, not a live CPU measurement or proof of the under-11-ms Cron ceiling. Fast PR feedback was cancelled after a docs-only commit advanced the PR head to 72bfb180269ea43bac6e15c79cada872668dec07; its completed checks before cancellation included actionlint, dependency installation and affected-test selection. The exact source commit above remains the tested source; latest PR-head delta is docs-only.
- PR #1587 remains draft, open, unmerged and undeployed. Continue with deeper lane differential/query-cost evidence and Task 4/Phase 2 work; do not merge/deploy without the separate release decision and any required migration authorisation.

## 2026-12-29T22:56:45Z UTC — expanded mixed-state lane ordering assertion

- After the exact-source green run, strengthened the 2,500-history mixed-state selector test. It now checks the complete returned order across fresh and recovery lanes (priority first, then fresh-before-recovery within priority, then stable ID), confirms both bounded queries are present and correctly partitioned, and checks each query plan for the composite due index and no temporary ORDER BY B-tree.
- This is a test-only change at commit b78ac976e9df02eb5885f081f91b1bd0e4e5da08. Exact-head CI has not yet appeared; do not treat this new assertion as passed until it runs. No production or Cloudflare action.

## 2026-12-29T22:58:10Z UTC — expanded lane-order/query-plan coverage passes all checks

- Added stronger exact mixed-state assertions: expected order now checks priority, fresh-before-recovery and stable ID ordering across queued, deferred, held readback, running intent, running submission and completed uncertain-thread rows. The test now asserts both fresh and recovery SQL lanes are issued and both retain the composite due index without temporary ORDER BY B-trees.
- Exact head d87fab052250348a6452cac398b9fbc02861aa33 completed all five workflows successfully: Source CI 2,609 passed / 0 failed; fast PR feedback passed; offline verification passed; first-pass writing passed; offline CPU profile passed. Source CI exact proof, repeatable production build, deployable asset archive/hash, prebuilt artifact, and isolated build/runtime dry runs all passed. Candidate artifact created by this exact run.
- Final candidate remains unmerged/undeployed. This establishes offline correctness and release reproducibility, not actual D1 rows-read or production CPU savings. Next measure final two-lane SQL with representative dense/sparse/recovery-heavy offline fixtures and retain a strict distinction between VM proxy and D1 metrics.

## 2026-12-29T22:59:20Z UTC — account-wide D1 analytics reconciliation option documented

- Public Cloudflare docs confirm the beta D1 Insights databases endpoint returns per-database rows_read/rows_written over a bounded UTC window; Cloudflare says its totals match billing and include all batches, imports/exports and failed batches. Usage appears a few minutes after completion. The sampled top-query endpoint is not a billing authority. See `docs/evidence/2026-12-29-d1-account-wide-insights-reconciliation-design.md` and the appended Phase 2 spec note.
- This offers a candidate periodic account-wide reconciliation source for both databases without adding a D1 query to each heartbeat. It does not remove the few-minute unreported tail. The design must retain the endpoint's exact watermark and fail closed or prove an upper bound for second-database usage in the tail. No account API calls, tokens, Cloudflare resources or live data accessed.
- Due-job source fix and stronger 360-row mixed-state order/dual-plan test are validated at source commit d87fab052250348a6452cac398b9fbc02861aa33: 2,609/2,609 tests, all five CI workflows green, reproducible production artifact and isolated dry-runs. Candidate artifact ID 18192022478, zip digest `786db188382aa712ef2d4e7bc19da97ce70d8f94dee912223a064bea55ef6634`. Later commits are documentation-only; current branch head at this checkpoint is 0604e134bb117e283be5f064108d748f69b0cf57. PR #1587 remains draft, open, unmerged and undeployed.

## 2026-12-29T22:59:30Z UTC — Phase 2 account-wide governor design checkpoint

- Created docs/superpowers/specs/2026-12-29-rusty-d1-account-wide-governor-design.md as a separate design-only follow-on. It defines the full 5m reads / 100k writes account-wide ceiling, 48-slot pacing, atomic idempotent reservations, per-step settle/replay, unknown usage debit, UTC rollover, cross-midnight interruption, and bookkeeping cost.
- The critical unresolved boundary remains: Phase 1 directly meters only rusty-balls-v1-live, while the account-wide verifier requires a second database. User's ownership clarification means no hypothetical non-Rusty reserve; it does not permit ignoring actual second-database use. No current usage was fetched. The design therefore rejects a false account-wide total and specifies fail-closed behavior until every database consumer is accounted for through existing evidence or an already-authorised source.
- Phase 2 implementation remains separate and blocked. No source/runtime change, migration, Cloudflare call, D1/KV operation, Worker/Workflow operation or public Moltbook action.

## 2026-12-29T23:00:30Z UTC — Task 4 offline query-cost evidence closed

- Created docs/incidents/RUSTY-20261229-D1-DAILY-READ-EXHAUSTION.md as an evidence-limited incident record. It explicitly avoids claiming an exact production exhaustion time, current row totals or a proven query-level production root cause because no live Cloudflare telemetry was accessed.
- Marked Task 4 offline steps complete in docs/superpowers/plans/2026-12-29-rusty-d1-metering-and-pacing.md: representative fixtures, exact query plans, bounded-scan/order tests, targeted checks, full suite and commits. This closes offline query-plan/scan-bound evidence only; SQLite VM steps are not D1 rows_read or production cost.
- Due-job final source/test head d87fab052250348a6452cac398b9fbc02861aa33 passed all five workflows (2,609/2,609 Source CI; fast feedback, offline verification, first-pass writing and CPU profile all passed). Latest branch changes after that are docs-only.
- Phase 2 remains a separate design and is blocked until usage from both account databases can be reconciled without an extra per-heartbeat Cloudflare request. No Cloudflare/D1/KV or production action.

## 2026-12-29T23:00:30Z UTC — final due-job lane VM benchmark recorded

- Added exact-SQL offline SQLite VM benchmark for the final priority-aware conditional lanes against one-query SQL recovery-aware ordering. Six 100,000-history distributions covered fresh-only, recovery-only, dense same-priority fresh, sparse fresh/recovery, and higher-priority recovery. The final lane output matched strategy A in all fixtures; lane plans used the due index without temp ORDER BY sorting.
- Final VM proxies vs strategy A: 35k vs 3.139m (500 fresh only); 3.437m vs 3.473m (recovery-only); 331k vs 3.512m (500 fresh + 4k same-priority recovery); 3.436m vs 3.477m (50 fresh + 4k recovery); 72k vs 3.301m (2k priority-1 fresh + 500 same-priority recovery); 113k vs 48k (2k priority-2 fresh + 500 priority-1 recovery). The final implementation is a clear win for fresh-heavy same-priority cases, close to SQL CASE for recovery-heavy cases, but worse in the priority-skew case. These are approximate local SQLite VM instructions, not D1 rows_read, billing or CPU.
- A four-stage priority-probe alternative was tested and rejected; it matched output but added scans/queries and performed worse in sparse/high-priority recovery cases. No further source change adopted. Full methodology/results: `docs/evidence/2026-12-29-due-job-final-priority-lane-vm-benchmark.md`.
- No production/Cloudflare operations. PR remains draft, open, unmerged and undeployed. Current branch head after evidence/docs updates: 5d101a6f85c9c957ba070eaea147cf0a65e11c61 (source unchanged from fully tested d87fab052250348a6452cac398b9fbc02861aa33).

## 2026-12-29T23:04:45Z UTC — D1 hot-path inventory completed

- Read-only source/migration/test audit now maps the main Worker/research read paths, their caller bounds, indexes and evidence status in `docs/evidence/2026-12-29-d1-hot-path-inventory.md`.
- Explicitly bounded/indexed paths include discussion discovery windows, due joined-conversation input (2,000 max), discussion candidate work-unit listing (2,000 max), general research records (2,000 max, top-N cached), learning history, generic runtime histories and the due-job selector.
- Remaining scan gaps are intentionally not hidden: recent public-comment history must find 10 qualifying visible comments; discussion-candidate selection scans its 72-hour created-at range under dynamic eligibility; open-job held recovery scan has index write/storage trade-offs. No early caps or unproven indexes adopted.
- Community budget day/bucket/status indexes verified by reading migrations; inventory index name corrected to `idx_rusty_community_budget_day_bucket_status`.
- Task 4 is still in progress: the inventory's final section lists remaining query-plan evidence for community-budget aggregates/reservations and reconciliation of the known scan gaps. No source/migration changes. Current branch head 2c0a32fea581bc0c5fab8951a64cabff8ae0c916; source remains tested at d87fab052250348a6452cac398b9fbc02861aa33. PR #1587 stays draft/open/unmerged/undeployed.

## 2026-12-29T23:05:00Z UTC — recovery lane now reads only remaining result capacity

- Source review found that the fresh-first `listDueJobs` implementation passed the full requested limit to the recovery query when the fresh lane was underfilled. The merged output was still sliced to the requested limit, so result correctness was preserved, but the recovery query could read more rows than could be returned.
- Fixed the recovery query LIMIT to `bounded - freshRows.length`. Strengthened the 360-job mixed-state selector test to assert that the recovery query requests exactly the remaining result slots.
- Commits: source `b42fa948eb45b9574530a33f600640a65e140dbf`; test `e37d8aaac0f0339d381dd6071b0a1eae576c3329`. Exact-head CI pending. No production or Cloudflare action.


## 2026-12-29T23:12:00Z UTC — correction: keep full recovery limit when fresh lane is underfilled

- The 23:05 entry above was incorrect and is superseded. Re-reading the exact selector and its priority-order tests shows why the recovery query must keep the full requested limit when the fresh lane returns fewer rows: higher-priority recovery work can displace lower-priority fresh work. For example, with one priority-2 fresh job, three priority-1 recoveries and a result limit of three, all three recoveries must be returned. Limiting recovery to `bounded - freshRows.length` would fetch only two and incorrectly retain the lower-priority fresh job.
- The existing `due-job underfilled fresh lane cannot hide higher-priority recovery backlog` test explicitly covers three priority-1 recoveries displacing one priority-2 fresh job at limit three; it asserts recovery query limit 3. The 360-job mixed-state fixture also correctly expects the full 500 recovery limit. The full-limit behaviour is therefore intentional, not an over-fetch defect.
- No source or test change is warranted. The earlier attempted reduction was not adopted in the current source. Keep the priority-aware conditional two-lane implementation and its full recovery limit. Exact-head CI for current branch is still running; no production or Cloudflare action.

## 2026-12-29T23:15:30Z UTC — expanded query evidence and Phase 2 boundary

- Due-job selector correction: the underfilled fresh lane now reads a full bounded recovery lane because higher-priority recoveries can displace lower-priority fresh work. Regression covers three priority-1 recoveries displacing one priority-2 fresh job at limit three. Exact source/test head dca3ab9dfd8d7e5a7d3cdb47acdeb4147220c99d passed Source CI and all four companion workflows.
- Added 10,000-row community-action-budget fixture for snapshot aggregation and conditional reservation. Query plans use the day/bucket community index, usage reservation index and idempotency primary key; no full reservation-table scan. The UTC date fixture correction is included in the passing source head.
- Latest source CI included the full offline suite, exact-SHA acceptance proof, reproducible production build/archive and isolated production/runtime dry-runs. No Cloudflare API, D1/KV, Worker/Workflow, deployment or public Moltbook operation. Current PR head e4295d1efefd38b58cc87cf9c0d40ecb7e3ecf3f is documentation-only after the tested source head.
- Repository D1 source inventory: live/stage configs bind only primary rusty-balls-v1-live; second database appears only in isolated-runtime config used for dry-run, with isolated deployment disabled. This narrows repository-controlled consumers but does not rule out account consumers outside the repository; account-wide Insights must count all databases.
- The 5m/100k hard limits are Rusty's full account limits. Existing 3.75m/75k release working ceilings retain 1.25m/25k as Rusty's operational safety headroom, backed by the documented 27 Dec working-ceiling breach (3,765,789 reads). Do not remove this existing policy or add a second arbitrary reserve without an owner decision.
- Task 4 offline query review is complete for the reviewed paths. Residual scans remain visible and intentionally unmodified: newest-10 visible comment qualification, dynamic 72-hour candidate selection, and broad held-job recovery. No safe early cap/index is justified; no live query-level D1 attribution exists in this workstream.
- Phase 2 remains a separate design and is not implemented. It is blocked on a defensible account-wide watermark/tail policy and offline reservation/replay/concurrency tests. PR #1587 remains draft, open, unmerged and undeployed.
## 2026-12-29T23:17:00Z UTC — pending reservation index and exact-source validation

- Added candidate migration `0011_pending_usage_job_lookup_index.sql` for the exact `getPendingUsageReservationForJob(jobId,bucket)` recovery query: partial `(job_id,bucket,created_at DESC,id DESC)` index for pending/unknown reservations. A 20,000-row fixture confirms index use, no full reservation-table scan or temporary order sort, and preserves fail-closed ambiguity detection when more than one outstanding reservation exists. Migration is not live-applied.
- Added a separate offline probe of `listPendingPublicActionSubmissions`: its 50-row output limit does not bound the number of historical submission markers examined. A partial active-state index could help, but its value depends on the unknown live ratio of active to `readback-saved` markers; no index/source change adopted.
- Updated the hot-path inventory: the pending-submission scan is now an explicit residual risk alongside public-comment qualification, dynamic 72-hour candidate selection and broad held-job recovery. No unsafe early limit added.
- Exact source/test head `d97141e930059b49df42ba7be8b946ca58b2728b` passed all five workflows. Source CI full suite: 2,613 passed, 0 failed; exact-SHA acceptance proof passed (arithmetic/post 10/10, comment/notification 100/100); reproducible production build/archive and isolated build/runtime dry-runs passed. Fast feedback, offline verification, first-pass writing and offline CPU profile passed. The current PR head may advance with documentation-only updates; do not claim the later head has exact-source CI until its run completes.
- PR #1587 remains draft, open, unmerged and undeployed. No Cloudflare/D1/KV, Worker/Workflow, production or public Moltbook operation.


## 2026-12-29T23:31:00Z UTC — D1 reconciliation and final Phase 1 validation

- PR #1587 latest tested head: `97c73db9b2236b524f339ea09624b45cf3cc3265`. Exact-head Source CI passed **2,612/2,612** offline tests, exact-commit acceptance proof, reproducible production build/archive, production dry-run upload and isolated D1/KV build dry-run. Fast PR feedback, offline verification, first-pass writing and offline CPU profile all passed. No merge or deployment.
- Strengthened the 10,000-row community-budget fixture to verify the exact idempotency-key bind and primary-key lookup plan. Source remains unchanged from the already validated implementation.
- A temporary candidate migration `0011_pending_usage_job_lookup_index.sql` was removed, along with its index-dependent test. The live-release workflow blocks migration changes in this PR; the candidate also lacked live-state and D1 write/storage evidence. No production migration was applied. Evidence: `docs/evidence/2026-12-29-pending-usage-reservation-job-lookup-index-review.md`.
- Account-wide D1 Insights is the right completed-window billing source, but the API only promises “a few minutes” availability and publishes no maximum delay or ingestion-complete watermark. `query_window` confirms requested bounds only. The repository's D1 evaluator consumes supplied JSON; it is not connected to a live account feed or routine heartbeat. Phase 2 therefore remains fail-closed until a safe tail/account-consumer policy is proven. Evidence: `docs/evidence/2026-12-29-d1-insights-reconciliation-tail-review.md`.
- PR #1587 remains draft, open, unmerged and undeployed. No Cloudflare API, D1/KV operation, Worker/Workflow control-plane operation, production diagnostics or public Moltbook activity occurred.


## 2026-12-29T23:22:30Z UTC — current source/test checkpoint and final D1 review

- Exact source/test head `97c73db9b2236b524f339ea09624b45cf3cc3265` passed all five workflows: Source CI, fast PR feedback, offline verification, first-pass writing and offline CPU profile. Full offline suite: **2,612 passed, 0 failed**. Exact-SHA acceptance proof, reproducible production build/archive and isolated build/runtime dry-runs passed. The latest follow-up commit is documentation-only; no source/runtime change after the tested head.
- Community-action-budget query-plan coverage now checks the exact idempotency-key parameter and SQLite primary-key index, plus day/bucket and usage-reservation indexes. No full reservation-table scan; no schema change needed.
- Candidate migration 0011 for pending usage-reservation recovery was removed after review. Its synthetic test did not prove a material D1 saving or justify write/storage cost and a production migration. Current recovery lookup and ambiguity handling remain unchanged. Do not treat 0011 as part of the candidate.
- Task 4 offline query evidence is complete for reviewed hot paths. Five residual scan risks remain explicit: qualifying visible-comment history, dynamic 72-hour discussion-candidate eligibility, broad held-job recovery, pending public-action submission markers, and pending usage-reservation recovery. No unsafe early LIMIT or unproven index adopted.
- Account-wide Phase 2 remains blocked in fail-closed design mode. The billing-matched D1 Insights databases endpoint has no documented maximum reporting delay, and repository config inventory cannot prove every account consumer is covered. Do not invent a blind-tail reserve or add per-heartbeat Cloudflare requests. No live Cloudflare/D1/KV, Worker/Workflow, production or public Moltbook operation.
- PR #1587 remains draft, open, unmerged and undeployed. Current source/test proof is for `97c73db9b2236b524f339ea09624b45cf3cc3265`; subsequent documentation-only updates do not change the tested source.


## 2026-12-29T23:36:00Z UTC — current D1 work checkpoint

- PR #1587 is the only open PR in the repository. It remains draft, open, unmerged and undeployed. Current branch head is documentation-only after the fully tested source/test head `97c73db9b2236b524f339ea09624b45cf3cc3265`.
- Exact tested head `97c73db9b2236b524f339ea09624b45cf3cc3265`: Source CI 2,612/2,612 passed; exact-SHA acceptance proof, repeatable production build/archive, production dry-run upload, isolated D1/KV dry-run, fast PR feedback, offline verification, first-pass writing and offline CPU profile all passed.
- The temporary candidate migration 0011 and its index-dependent test were removed. No D1 migration is in the PR diff. The existing pending usage-reservation lookup is unchanged; no live D1 state distribution or query-level cost evidence justified the index.
- The five residual D1 scan risks are now recorded explicitly: newest-10 visible-comment qualification, dynamic 72-hour discussion-candidate selection, broad held-job recovery, pending public-action submission markers, and pending usage-reservation recovery by job/bucket across UTC days. No unsafe early cap or index adopted.
- Audited every `.first()` query in the three metered repositories. Current calls are single-row via primary/unique key, explicit LIMIT 1, aggregate shape or single-row RETURNING. The adapter's internal `.all()` materialises only one row or one aggregate row at current call sites; no source change required. Future `.first()` calls must remain demonstrably single-row. Evidence: `docs/evidence/2026-12-29-d1-first-metadata-adapter-callsite-audit.md`.
- Phase 2 remains fail-closed: the D1 Insights endpoint is authoritative for account totals but has a delayed tail with no published maximum or ingestion watermark; the repository's offline evaluator is not wired to a live account feed. No Cloudflare call, D1/KV operation, Worker/Workflow operation, deployment, production diagnostic or public Moltbook action.


## 2026-12-29T23:38:00Z UTC — remove migration-blocked RSS optimization from release candidate

- Final release-workflow review found that `.github/workflows/deploy-live-release.yml` explicitly rejects any PR merge that changes files under `migrations/`; the gate requires separate migration review and must not be bypassed.
- Removed the candidate-only RSS partial-index query and its index-dependent test from PR #1587, and deleted `migrations/0010_rusty_self_rss_context_index.sql`. The existing generic cached RSS query remains. Other validated research selector and D1 metering changes are unchanged.
- This keeps the consolidated Worker candidate compatible with the existing no-production-D1-change release gate. It intentionally drops the optional RSS scan optimisation; its local SQLite benefit is not worth bypassing the migration gate.
- Exact new source head awaits full CI, repeatable build/archive and isolated dry-runs. Do not merge or deploy until those checks pass and the controlled release workflow confirms its remaining live safeguards.
- Phase 2 account-wide D1 governor remains a separate fail-closed design; it is not claimed as implemented by this Phase 1 candidate. No Cloudflare/D1/KV or Moltbook operation was performed during this edit.


## 2026-12-30T13:35:43.301Z UTC — latest exact-head candidate checks passed; SQL catalogue remains the next blocker

- Re-read PR #1611 and its current branch checkpoint. Exact source head: `adb703a068a26ff48508472b00bc18f93ff4470d`; PR remains draft/open/unmerged/undeployed.
- Fresh pull-request workflows for that exact head all completed successfully: source CI run 52760694051; first-pass writing 52760694990; independent Cron watchdog 52760694097; fast PR feedback 52760694137; offline CPU profile 52760694081. Each job conclusion is success.
- These checks validate the current offline candidate only. The offline CPU profile is diagnostic and does not establish natural production Worker CPU acceptance.
- Re-read the D1 pre-execution inventory and current meter/repository call paths. The wrapper still invokes provider `prepare`, `all`, `run`, native `first` and `batch` without a closed query identity. Denying `raw`, `exec` and `withSession` is partial hardening, not universal SQL admission.
- Next safe implementation slice: build a closed query catalogue with stable IDs, exact SQL-template matching, bind validation, operation classification and finite candidate/write ceilings. Catalogue admission must happen before provider `prepare`; batch admission must validate every statement before provider `batch`. Unknown/mismatched/over-bound operations must make zero provider calls.
- Do not use a generic SQL regex, table-name allowlist, or result LIMIT as proof of bounded scan cost. Preserve indexed-range and join-cardinality evidence per query. Keep release blocked until all production callsites are catalogued and exact-head tests prove deny-before-provider behaviour.
- No production Cloudflare/D1 call, migration, Worker deployment, heartbeat trigger, challenge replay or public Moltbook action was performed in this checkpoint.


## 2026-12-30T18:50:35.155Z UTC — D1 admission continuation checkpoint

- PR #1611 remains the single active candidate on `fix/rusty-d1-governor-20261230`; it is draft, open, unmerged and undeployed. Latest documentation head at this checkpoint: `cc61a99412dbe80a76ca3501261e0d299fc7d5d6`.
- Added six fixed research-selection query catalogue entries and routed their active reads through `prepareAdmitted()`; removed the old generic research repository `run`, `all` and `firstBounded` helpers. Added provider-boundary rejection tests.
- Added catalogue admission for four stale-run recovery reads and the recoverable-held-job read, preserving existing candidate windows and recovery ordering.
- Added catalogue admission for heartbeat job-list reads (`listJobsByIds`, `listOutstandingJobs`, `listHeldJobs`) and public-action reconciliation reads (`listPendingPublicActionSubmissions`, `listPublicActionStatesForJobs`). Dynamic ID lists now use bounded JSON-array `json_each(?)` statements with 90 IDs per statement; caller caps remain unchanged.
- Added catalogue admission for the submitted-post daily count query, preserving its exact aggregation and UTC boundary logic. The first source-CI attempt exposed a JavaScript syntax error in the newly extracted SQL constant. That was recorded, corrected by restoring the final post-kind predicate, and read back. The failing source-CI run was `52816862012` (targeted test step failed before the rest of CI); do not treat it as a passing validation.
- Latest exact-head workflows are still pending/starting: Source CI `52817027333`; fast PR feedback `52817027009`; first-pass writing `52817027024`; independent Cron watchdog `52817027421`. A previous first-pass writing run on the preceding source head passed, but it does not replace exact-head validation. Offline CPU profile remains diagnostic only, never production CPU acceptance.
- Remaining generic heartbeat repository calls still exist (40 occurrences in the latest source readback, including generic writes and several reads). Universal D1 admission is not complete. Continue by inventorying and migrating bounded high-value reads first, with pre-change and post-change UTC evidence records and provider-boundary tests. Do not claim full closed-catalogue/default-deny coverage.
- No production D1 read/write/migration, Cloudflare API call, Worker deployment, Workflow dispatch, manual heartbeat, synthetic heartbeat, challenge replay, or public Moltbook action occurred. Production CPU acceptance remains unknown until a separately authorised deployment and natural Cron/Workflow observations.


## 2026-12-30T21:30:50.860Z UTC — owner clarification, Free-plan assumption and migration boundary

- Owner explicitly corrected the assistant: there is no user-imposed code-commit hold. The owner's standing authorisation covers Rusty investigation, implementation, testing, code commits, pushes and PR maintenance without asking for per-change approval. Do not invent or reinstate a code-commit hold.
- Fresh explicit authorisation remains required for live Cloudflare API operations, production D1 reads/writes/migrations, Worker deployment, Workflow dispatch, and live production/public Moltbook actions. No such action was taken in this checkpoint.
- Owner confirmed Cloudflare must be treated as the Free service because billing access cannot be provided. Continue with £0, 5m daily D1 read / 100k write hard limits, 25% working reserve, actual readings where available and conservative labelled estimates where readings are missing. Do not ask for billing access again. Do not claim trigger billing details are empirically verified; budget trigger overhead conservatively.
- Re-read the exact current PR #1611 metadata and .github/workflows/deploy-live-release.yml at candidate head 414915bdb2094013ed71f72126ee5b03e1389d02. The controlled Worker release explicitly fails if the PR changes any file under migrations/, and separately confirms the Worker release performs no production D1 reads, writes or migrations. This is an intentional safety boundary, not an obstacle to work around.
- Consequence: the proposed research-generation trigger migration must not be added to PR #1611 or its Worker release. Preserve the trigger design as a separately reviewed schema-change workstream; do not weaken the release workflow or bundle D1 schema changes into the Worker candidate. Continue code-only work on PR #1611 where it does not require a schema migration, and keep the cursor/generation feature out of the current release until a safe, separately authorised schema path exists.
- The current PR #1611 remains the single active candidate, draft/open/unmerged/undeployed, base rusty-production-release-20261211, branch fix/rusty-d1-governor-20261230, exact head before this documentation update 414915bdb2094013ed71f72126ee5b03e1389d02. Its PR body still lists production job-history count, D1 Insights completeness and separate research-index assessment as release gates; the previously agreed historical-estimation policy should be reconciled with the D1-completeness wording, without pretending estimated data is measured.
- No source code, migration, production resource, deployment configuration or public Moltbook activity was changed. This entry records the corrected authority and the release boundary before the next implementation decision.


## 2026-12-30T21:33:12.128Z UTC — reconcile D1 Insights uncertainty with owner-approved release policy

- Re-read the PR #1611 hard-blocker text, D1 release-gate evidence and account-wide Insights reconciliation. The owner previously agreed that missing D1 readings must be filled using conservative, clearly labelled historical/retired data estimates so missing telemetry alone does not stop a deployment that makes no extra D1 spend.
- Updated PR #1611's blocker 2 accordingly: Insights completeness is an operational D1-spending gate, not a Worker-release blocker. While account-wide data remains incomplete, the D1 governor continues rejecting fresh spend. Historical estimates may support planning only, with uncertainty allowance and the existing 25% reserve; they are not measured usage. A code-only Worker release with no production D1 reads, writes or migrations is not blocked solely by missing Insights completeness.
- Re-fetched PR metadata after the description update: PR #1611 remains draft/open/unmerged, head d5d2f81e5281c9f84439eb374b8a38cce44d7d29, and GitHub reported mergeable=true at that read. No source or deployment setting was changed by the PR-body update.
- Exact-head workflows for d5d2f81e5281c9f84439eb374b8a38cce44d7d29: first-pass writing regression run 52844103220 PASS; independent Cron watchdog run 52844102996 PASS; source CI run 52844102989 IN PROGRESS; fast PR feedback run 52844102962 IN PROGRESS; offline CPU profile run 52844103004 IN PROGRESS. Do not claim exact-head validation complete until all five finish successfully.
- The 5,000-row total job-history sentinel remains a separate operational release gate: the source-derived cap is tested offline, but production count is not established by this review. No live D1 count or EXPLAIN was performed. Do not infer an actual row count from the 5,000 cap or the 338 candidate-record observation.
- No D1 migration, production D1 query, Worker deployment, Workflow dispatch, synthetic heartbeat, public Moltbook action or Barry Onions operation was performed.


## 2026-12-30T21:34:48.150Z UTC — research/learning index gate reclassified after exact source review

- Re-read PR #1633 (closed unmerged), its proposed migration 0012, its offline index review, the exact PR #1611 research repository SQL, the existing migrations 0001/0007 and the candidate query-plan tests.
- The current PR #1611 research kind+lane query explicitly uses the existing `idx_rusty_research_kind_created_id` from migration 0007 and bounds the source window at 2,001 rows before lane filtering. It does not reference the proposed migration-0012 kind+lane index. The learning-history query uses the existing `idx_rusty_learning_observed` from migration 0001, with an admitted maximum result limit of 2,000; its current plan can use a temporary sort for the ID tie-break, which migration 0012 would remove.
- Decision: migration 0012 is an optional query-performance optimisation, not a prerequisite for the current code-only Worker release. It remains closed/unmerged/unapplied and is not added to PR #1611. Any future application needs separate production size/cost evidence, Free-plan headroom and fresh explicit authorisation. Do not weaken the release workflow's no-migration rule.
- Updated PR #1611 blocker 3 to record this distinction. Re-fetched PR metadata: draft/open/unmerged, head 08b02d14924a0d1467fa3449e6d83a940dbc8c2a, mergeable=true at the time of read. The change was PR-description-only; no source, migration or production schema was changed.
- This does not prove production query cost for every possible data distribution: the learning query's temporary sort remains an optimisation concern, and production cardinality/distribution was not queried. It does establish that the proposed migration-0012 indexes are not referenced by the current candidate and should not be described as an unapplied schema dependency.
- No live Cloudflare/D1 operation, Worker deployment, Workflow dispatch, synthetic heartbeat, public Moltbook action or Barry Onions operation was performed.


## 2026-12-30T21:50:04.189Z UTC — exact-head release gate reconciliation

- PR #1611 head rechecked: `6298785cdd4a251a0c6a0ec20d908041faf8cf38`; draft, open, mergeable, unmerged. Five exact-head checks completed successfully: offline tests, profile-isolated components, fast feedback, test-and-dry-run, first-pass writing. No unresolved review threads.
- The owner's separately authorised read-only production D1 count completed against `rusty-balls-v1-live`: `rusty_runtime_records` contains 1,330 `record_type='job'` rows, below the candidate's 5,000-row MAX+1 guard. The count read 1,330 rows and wrote zero.
- Correction to the prior checkpoint: the standalone `evaluateD1FreeReserve()` helper still requires a provider completeness watermark, but it is not called by the controlled Worker deployment path. The deployment workflow explicitly states that the code-only release performs no production D1 reads, writes or migrations and that D1 daily row allowance is not a deployment prerequisite. Do not treat the standalone D1 evaluator as a Worker-release blocker.
- Cloudflare Insights remains unverified; the D1 spending governor remains fail-closed. The agreed historical-estimation policy is for conservative planning where readings are missing, not permission to open D1 spending on an unverified snapshot.
- Migration 0012 remains optional and is not included in this candidate. No schema change is required for this release.
- The controlled release workflow is triggered by an owner-authored push to `rusty-production-release-20261211` after PR merge. Therefore merging PR #1611 would initiate production deployment. The PR remains draft/unmerged pending fresh explicit deployment authorisation; no merge or deployment was performed.
- CPU acceptance remains post-deployment: observe natural :15/:45 heartbeats and direct Workflow-step CPU, with p95 and max each strictly below 10 ms. Offline CPU profiles are not production CPU evidence. No automatic rollback.
- No production D1 migration/write, Worker deployment, Workflow dispatch, synthetic heartbeat, challenge replay, or public Moltbook action was performed. Do not touch Barry Onions.


## 2026-12-30T22:08:00Z UTC — exact-head D1 admission and per-step budget audit

- Rechecked PR #1611 live metadata: open, draft, unmerged, mergeable; exact head `aa8e452a75b04bbdabbcc1b8bc186c442a52094f`; base `rusty-production-release-20261211`; 337 changed files (+19,445/-1,663); no review threads. All five exact-head workflows/check runs completed successfully: offline tests, test-and-dry-run, fast feedback, first-pass writing, independent Cron watchdog and offline CPU profile.
- The authorised read-only production job-history count remains the latest available evidence: 1,330 `record_type='job'` rows on `rusty-balls-v1-live`, below the candidate's 5,000-row sentinel. No further production query was run.
- Read exact current source for `d1-usage-meter.js`, `d1-metered-workflow-step.js`, `d1-daily-governor.js`, `research-workflow-instance.js`, `d1-research-repository.js`, and `d1-heartbeat-repository.js`.
- Confirmed: SQL catalogue admission happens before provider `prepare()`, checks exact SQL text and binding validators, and rejects raw/exec/withSession. It is not itself a row-cost cap. The usage meter records Cloudflare result metadata only after `.all()`/`.run()`; `.first()` and missing metadata mark usage unknown.
- Confirmed: the D1 step guard runs once before a new durable Workflow callback. It refreshes the latest account-wide snapshot, checks the current aggregate against the preflight baseline, and reserves a class bound (initialisation 30,000 read/500 write; work-unit 15,000/250; finalisation 9,900/145; settlement 100/5) plus the finalisation tail. Actual query rows are only recorded after each provider call. Thus the class bound is an admission reservation, not an independently enforced cap on the actual rows a SQL statement may read inside the callback.
- Query inventory: research SQL uses fixed candidate windows of 2,001/2,000 and explicit freshness bounds; heartbeat repository has 57 SQL constants. Many history reads are bounded by 2,000/5,001 or by indexed ID lists. Several day-scoped usage aggregates have no explicit SQL LIMIT and rely on the daily reservation-count cap/index and bounded JSON chain sizes. ID-list reads rely on caller-side list caps. These dependencies need to be proven together; do not assume every query is hard-bounded solely because it is admitted.
- Important distinction: the production deployment workflow is code-only and no D1 migration is required, but the deployed Workflow's active D1 governor currently rejects missing/unverified Insights snapshots because it requires a provider completeness watermark. The agreed estimation policy has not yet been implemented in this governor. Historical estimates must be labelled estimates and cannot be used to open D1 spending unless the conservative bound plus reserve stays under the Free hard limits. This is a live operational behaviour concern, separate from the release workflow's no-D1 deployment gate.
- Next read-only engineering step: complete a per-query worst-case cost ledger: SQL source bound, supporting index, caller input cap, fan-out bound, worst-case rows-read/written and evidence/test. Prioritise the old stale-action-intent recovery query and daily usage aggregation. Where a hard bound cannot be proved, keep that operation fail-closed or split/page it; do not claim the whole step reservation is a hard cap.
- No source code, migration, production D1, Worker, Workflow, Cron, public Moltbook action or Barry Onions resource was changed or triggered in this audit.


## 2026-12-30T22:04:53.666Z UTC — stale action-intent recovery cost bound

- Rechecked PR #1611 exact base head: `29584d3db44e77c73c150ba0fcbd90ac07cb1151`; open, draft, unmerged, mergeable. No source change from another branch update was observed before this patch.
- Read the current stale-recovery SQL, repository retry rules, parent/created index migration, and exact offline tests before changing the query.
- Found a potential fan-out: the previous query joined up to 2,000 terminal jobs to every action-intent attempt before the 2,001-row result cap. Supported retries are sequential and a new attempt is permitted only after the previous attempt is confirmed not-visible and retryable; an uncertain attempt cannot be followed by a new one. Therefore the latest intent is sufficient to recover the only possible unresolved action for each owner.
- Replaced the all-history joins with indexed latest-intent lookups (`idx_rusty_runtime_action_parent_created`, reverse created_at/record_id order, LIMIT 1). Preserved owner windows, overflow sentinels, latest outcome and lease-hold semantics.
- Added a 1,000-attempt regression: stale recovery returns only the latest uncertain intent, retains the lease hold, and proves the indexed lookup appears in the query plan. The former 2,001-uncertain-attempts-per-owner fixture was invalid under the repository's retry invariant and has been replaced.
- Offline test and exact-head workflow results are pending. No production operation or public action was performed.


## 2026-12-30T22:07:57.473Z UTC — stale action-intent query-plan test correction

- Exact-head CI for `1a1bfc4713659de9bfb9fadaaf1d75a65e155ec1` ran 2,784 offline tests: 2,783 passed, one existing query-plan assertion failed because it still expected the old `idx_rusty_runtime_parent` and `idx_rusty_runtime_type_created_id` plan after the latest-intent query was changed to `idx_rusty_runtime_action_parent_created`.
- The new 1,000-attempt latest-intent regression passed. The failure was confined to the older query-plan test's stale index expectations.
- Updated that test to seed both a running owner and a held owner with their latest intents/outcomes, then assert the new parent/created index is used for latest lookups, no action-intent history scan occurs, and the bounded owner set drives the outer lookup.
- This is a test-only correction; source SQL is unchanged. New exact-head CI is pending.


## 2026-12-30T22:18:32.067Z UTC — D1 estimated account snapshot mode

- The owner-approved rule is now implemented in the candidate: Cloudflare's undocumented completeness watermark is still never trusted, but a fresh, internally consistent account-wide Insights snapshot can be used as an explicitly labelled estimate rather than blocking every natural heartbeat.
- Estimate horizon is 30 minutes: the poller excludes the latest 5 minutes and the snapshot freshness limit is 25 minutes. Read baseline is 51,347 rows in the observed post-index 01:15–01:20 window, scaled to 30 minutes (308,082) and doubled (616,164). Write baseline is 18,676 rows over 00:00–19:51, scaled to 30 minutes (471) and doubled (942). The current day's measured average over its returned window can raise either allowance; it can never lower the historical baseline.
- The 25% Free working reserve remains unchanged. Actual counters remain separate from estimated counters. The per-step guard uses the estimated account-wide totals as well as the local measured meter and pending reservations.
- A fresh legacy snapshot marked unverified is normalised in memory to estimated using the same deterministic formula, so deployment need not wait for another poller write. The poller also persists the new estimated status and formula metadata in its existing snapshot record. No migration or additional D1 request is introduced.
- Missing, stale, regressed, malformed or internally inconsistent snapshots still fail closed. The estimate is not a provider completeness guarantee or a mathematical upper bound. No comparable retired-version D1 daily series was found; none is invented. The 29 Dec 6.39m spike remains historical evidence of the pre-index failure; the 25% reserve and current-day average escalation remain in force.
- Source, poller, Workflow per-step handoff and offline tests were updated together. Exact-head CI is pending.


## 2026-12-30T22:20:35.842Z UTC — D1 estimate test correction and budget assertions

- Exact-head CI for `41777ac3190288e85b215c27fe206997fb01cae0` passed the governor estimate tests and the first poller estimate test, but one older poller test still expected `unverified` after the new explicit-estimate behaviour. This was a stale assertion, not a runtime defect.
- Updated the echoed-window/no-watermark test to expect `estimated`, null watermark, estimate method metadata and an estimated total above the measured total.
- Added governor tests proving the tail allowance is included in reservations without altering the measured snapshot total, and that an estimate crossing the working ceiling blocks new D1 work.
- Re-run exact-head CI before acceptance.


## 2026-12-30T22:30:24.298Z UTC — discovery-history overflow safety guard

- Read the four discovery-history SQL windows, query catalogue validators, the research-cycle candidate path and high-volume tests at exact base `56d14928f0c27d5df619e76df1880fcc6e9fd5bc`.
- Found that joined-discussion, joined-conversation, muted-discussion and discussion-candidate histories were each capped at 2,000 without an overflow signal. A truncated joined/muted history could omit a blocker and let a thread reach a new public-action path; this was a potential safety issue, not a confirmed duplicate publication.
- Changed the D1 query to read a 2,001st sentinel row for each relevant source window and expose `historyComplete` plus exact overflow kinds. Candidate history has a separate CTE count because its output JSON filters statuses after the bounded source window.
- The research cycle now saves discovered candidate records but defers any new thread read/draft when the required history is incomplete. A selected candidate is persisted as `read-deferred` with reason `discussion-history-window-overflow`; no public submission occurs. Existing due-conversation work remains on its separate bounded path.
- Added high-volume repository assertions and a Workflow work-unit regression proving no thread read, draft or job creation occurs with incomplete history. This is a fail-safe guard until the durable keyset cursor work is implemented; it is not a substitute for cursor paging.
- No migration or production operation is included. Exact-head CI is pending.


## 2026-12-30T22:32:11.819Z UTC — discovery-history sentinel test correction

- Exact-head CI for `bebf09c3ed8d158794cfec441e250356b0012224` passed the new research-cycle safety regression and high-volume discovery repository test. The two failures were in the older fake-D1 catalogue tests, which still expected the previous 2,000 binding and rejected the new valid 2,001 sentinel value.
- Updated the without-candidates binding expectation to 2,001 and changed malformed-binding cases to reject 2,002. Source SQL and runtime logic are unchanged in this test-only correction.
- Re-run exact-head CI before accepting the guard.


## 2026-12-30T22:37:38.388Z UTC — scope discovery-history completeness to the 72-hour eligibility window

- The 2,001-row overflow guard passed all six workflows at exact head `de98feb0d4c562dc17c173a36d27794284f89a30`. Before treating it as final, I refined its scope: only discussion histories inside Rusty's existing 72-hour candidate freshness window can affect whether a new discussion thread is eligible.
- Added a `created_at >= now - DISCUSSION_MAX_AGE_HOURS` bound to each required discovery-history source window. The query still reads 2,001 rows as an overflow sentinel, uses the existing kind/created index and reports exact overflow kinds. Old joined/muted/candidate records outside the 72-hour eligibility window no longer block fresh discovery.
- The fallback repository path filters to the same 72-hour window and only marks overflow when the 2,000th returned row is still inside that window.
- Added a regression with 2,100 expired records per kind plus one recent record; the context must be complete and return only the recent records. High-volume recent-history overflow remains a hold.
- Exact-head CI pending.


## 2026-12-30T22:42:38.752Z UTC — latest validated candidate checkpoint

- Exact PR #1611 head: `fd2ff69c43da4639f93a4501fdc7cceae842fac5`; PR remains the only open PR in the repository, draft, open, mergeable and unmerged. The candidate contains 342 changed files (+20,092/-1,656); no other open candidate/PR was found.
- Exact-head CI: 6/6 workflows green — source CI, fast PR feedback, offline verification regression, independent Cron watchdog, first-pass writing regression, and offline candidate CPU profile. Full offline suite: 2,788 passed, 0 failed. Production build dry-run, repeat-build reproducibility, deployable-asset hash and isolated build stages passed in source CI.
- Read-only production D1 job-history count previously authorised by the owner: 1,330 `record_type='job'` rows in `rusty-balls-v1-live`, versus the 5,000 MAX+1 guard; query read 1,330 and wrote zero.
- Accepted fixes in this candidate: stale action recovery now reads only the latest intent per owner through the parent/created index; fresh unverified D1 Insights snapshots are converted to explicitly labelled estimates using a 30-minute reporting-tail allowance; the D1 governor preserves the 25% Free working reserve and blocks estimates that cross it; discussion history scans are bounded to the existing 72-hour eligibility window with a 2,001st-row sentinel, and new thread reads/drafts are held if relevant history is incomplete.
- Discussion-history cursor paging and the due-conversation starvation issue remain future work. The due-conversation query still examines only a 2,000-record candidate window before due filtering; older due conversations may be delayed. No duplicate public action was confirmed. Cursor/generation migration work is not included in this Worker release candidate.
- Offline CPU profile is observe-only and not Cloudflare CPU evidence. No production CPU p95/max has been measured for this candidate. Post-deployment acceptance remains natural :15/:45 Cron and direct Workflow-step p95/max each strictly below 10 ms.
- Merging PR #1611 triggers the controlled production deployment workflow. No merge, Worker deployment, production D1 migration/write, Workflow dispatch, synthetic heartbeat, challenge replay or public Moltbook action was performed. Fresh explicit owner approval remains required before merge/deployment. No automatic rollback. Barry Onions untouched.


## 2026-12-30T22:44:59.680Z UTC — edit-distance typed-row boundary coverage

- Read the exact bounded Levenshtein implementation and its independent reference test at candidate head `f23d6800d0dc804ab9aeb39998afb5cd8d01fa77`.
- Existing tests covered maximum-distance values 254, 255, 65,534 and 65,535 only with three-character inputs. They did not exercise actual distances reaching the Uint8/Uint16 saturation boundaries.
- Added exact reference comparisons with one-character right-hand strings and left-hand lengths 255, 256, 65,534, 65,535 and 65,536. These cover the sentinel values 255, 256, 65,534, 65,535 and 65,536 without quadratic test cost.
- Test-only change; no runtime behaviour, D1 usage or production activity changed. Exact-head CI pending.


## 2026-12-30T22:48:23.468Z UTC — edit-distance boundary tests validated; next cursor target

- Exact candidate head `a6a63a96afb147233df8c74998e3d5ed6fb7e079`: PR #1611 remains the only open PR, draft, open, mergeable and unmerged.
- All six exact-head workflows passed: source CI, fast PR feedback, offline verification regression, independent Cron watchdog, first-pass writing regression and offline candidate CPU profile.
- Full offline test suite: 2,788 passed, zero failed. The edit-distance reference test now exercises actual distances at 255/256 and 65,534/65,535/65,536, covering the Uint8, Uint16 and Array fallback sentinel boundaries. The separate offline regression and first-pass suites also passed.
- Production candidate and isolated Worker dry-runs succeeded; exact candidate bundle was produced. This is build validation only, not a deployment.
- No Cloudflare production call, D1 migration/write, Worker deployment, Workflow dispatch, synthetic heartbeat, challenge replay or Moltbook public action occurred. No automatic rollback; Barry Onions untouched.
- Next bounded engineering target: resumable joined-conversation selection. Current query reads newest 2,000 joined-conversation records before due filtering; older due conversations can be delayed. Keep the 2,000-row per-query ceiling, preserve global due ordering across pages, persist a fixed boundary and page position, fence cursor writes by claim token/version, detect concurrent history mutations, and revalidate the final selected conversation immediately before creating/dispatching work. Do not replace the existing Workflow envelope or public-action job/idempotency system.


## 2026-12-30T22:54:08.410Z UTC — restore lifetime blocker semantics; correct stale test

- Reviewed automation commit `46506d7b0eab2ffac4719a2193bd29bcdde407d2`: joined-discussion, joined-conversation and muted-discussion records are lifetime blockers; only unjoined discussion candidates use the 72-hour freshness cutoff. This supersedes the earlier lifetime-filter interpretation in the prior checkpoint.
- Exact-head offline CPU profile exposed one stale fake-D1 test expectation. The no-candidate discovery query correctly has three 2,001-row sentinel bindings and no timestamp binding; updated that test only.
- The other five workflows passed; full source CI and fast PR feedback were still running at the time of correction. Exact-head revalidation pending.


## 2026-12-30T22:56:39.469Z UTC — corrected lifetime blockers and exact-head validation

- Candidate head `6b1b82954e414e8706acb01cf038ed2ca8c1fd92`; PR #1611 open/draft/mergeable/unmerged at last read.
- All six exact-head workflows passed. Full offline source suite: 2,789 passed, zero failed. Five production/isolated Worker dry-runs completed; 46 isolated offline CPU profiles produced. No live Cloudflare resources were used by CI.
- Important history rule: joined-discussion, joined-conversation and muted-discussion records are lifetime blockers. Only unjoined discussion candidates use the 72-hour freshness cutoff. The 2,001-row sentinel is retained for each lifetime blocker source and the candidate source.
- A stale fake-D1 test binding expectation was corrected after the SQL contract changed back to three lifetime blocker windows. Runtime source was not changed by that test-only repair.
- Next target: joined-conversation due-selection paging. Existing D1 query selects newest 2,000 rows before due filtering, so older due conversations can be delayed. Implement fixed-boundary keyset paging, durable fenced cursor state, mutation-generation checks, global best-candidate ordering and dispatch-time revalidation. Keep each page bounded and preserve Workflow envelope/job idempotency. Any schema migration must remain separate from Worker release and requires fresh explicit production authorization; no production migration or deployment in this work.


## 2026-12-30T23:27:38.427Z UTC — resumable joined-conversation paging implementation

- Read and recorded the exact pre-change query/call path at `979508280a0ed057a1e190bac903fb936f220107`: both the D1 next-conversation selector and due-list query limited the newest 2,000 joined-conversation rows before due filtering. The Workflow coordinator selected only one row from that bounded window. No durable page cursor or mutation-generation tracking existed.
- Added candidate-only migration `0010_research_scan_cursors_and_generations.sql`. It creates a fenced cursor table and a generation table, seeded for joined-discussion, joined-conversation, muted-discussion and discussion-candidate. SQLite triggers count tracked inserts, same-kind updates, tracked kind transitions and deletes. Unrelated research kinds do not change the counters.
- Added a joined-conversation scan using the deployed `idx_rusty_research_kind_created_id` index and a strict 2,000-row keyset page. The cursor holds a fixed upper boundary, last processed `(created_at,id)`, fixed evaluation time, best 51 candidates, earliest future due time, page counts and the joined-conversation generation.
- Cursor claim/checkpoint/complete updates use compare-and-swap versioning, a unique claim token and a two-minute lease. Completion checks the conversation generation inside the same SQL update. If the history changes, the scan restarts; after two repeated restarts it waits 60 seconds before trying again. A saved future `nextCheckAt` also restarts the scan when it becomes due, so a completed cursor cannot hide time-driven work.
- Profile B checks its protected fresh-discussion candidate lane before spending D1 reads on conversation paging. If a conversation scan is pending, the Workflow yields and does not fall through to RSS. The existing three-thread-read ceiling and public-action job/idempotency path are unchanged.
- The test helper now uses SQLite `total_changes()` deltas so trigger side-effect writes are included in offline write counts. The trigger regression verifies insert/update/kind-change/delete behaviour and the additional write count.
- Production compatibility: if migration 0010 is not present, the repository caches that schema absence per isolate and falls back to the old bounded selector. Therefore the paging improvement is **not active in production until migration 0010 is separately authorised and applied, followed by a Worker deployment/restart**. No production migration or deployment was performed.
- Exact PR head at this checkpoint: `d673fd08e8756d593c7781c65de1ed1b6b8f0324`. PR #1611 remains draft/open/unmerged. The due-time regression and complete exact-head CI are pending. No Cloudflare production calls, D1 writes/migrations, Workflow dispatches, synthetic heartbeats, public Moltbook actions or Barry Onions operations occurred.


## 2026-12-30T23:31:46.311Z UTC — joined-conversation cursor exact-head validation complete

- Exact current candidate head: `cd4c8428d1b424cfaed23368fb93970490248c74`; PR #1611 remains draft/open/unmerged and undeployed.
- All six exact-head workflows passed: source CI, fast PR feedback, offline verification regression, independent Cron wake watchdog, first-pass writing regression and candidate offline CPU profile.
- Full offline suite: **2,798 passed, 0 failed**. Targeted research/coordinator regressions: **196 passed, 0 failed**. Dry-run production build, byte-for-byte reproducibility, deployable asset hash, isolated build and exact-candidate upload stages all passed.
- Cursor regressions passed: scan across 2,000-row page to the global oldest due record; ignore unrelated candidate-generation mutations; restart after a joined-conversation mutation; restart when a future scheduled follow-up becomes due; respect an unexpired competing claim and take over an expired lease; pending scan prevents RSS fallback; Profile B candidate lane runs first.
- PR #1611 body updated to replace stale candidate status, record the 2,798-test exact-head result, explain migration 0010's production activation boundary, and identify Profile B's 24-record candidate window as the next throughput task.
- Migration 0010 remains candidate-only and unapplied. The new paging path is not active in production until separately authorised D1 migration plus Worker deployment/restart. No production D1, Cloudflare, Workflow, CPU or Moltbook action was performed.


## 2026-12-30T23:37:28.694Z UTC — Profile B completed-candidate window correction validated

- Exact candidate head: `dc9c0f5683092227643312c36ab5cb9527f45017`; PR #1611 remains draft/open/unmerged/undeployed.
- The candidate query previously applied `completedWorkUnitKeys` after its 24-row source CTE. Up to 24 already-completed candidate records could therefore occupy the entire Profile B source window and hide the next eligible candidate.
- Moved completed-key exclusion into the source CTE before `ORDER BY created_at DESC, id DESC LIMIT 24`. The 24-row query cap is unchanged. The query may inspect beyond completed IDs to fill its 24-row output; the completed key list itself is capped at 50, so planning includes up to 50 additional indexed candidate entries examined when all listed IDs match. This is a conservative allowance, not measured Cloudflare billing.
- Added regression: 24 completed records at the front of the source history plus one older eligible record must return the older eligible candidate. Existing tests still verify Profile B's limit is 24 and the kind/created composite index is used.
- Exact-head CI: all six workflows passed. Full offline suite **2,799 passed, 0 failed**; targeted research/coordinator regressions **196 passed, 0 failed**. The new completed-candidate-window regression passed. Dry-run production build and reproducibility stages passed.
- Remaining candidate issue: terminal/queued/cooldown/future-retry records still consume the 24-row source window because their eligibility filters remain after the CTE. A separate bounded resumable candidate scan is still required; do not raise 24.
- PR body refreshed with exact head and this correction. Migration 0010 remains unapplied; no production migration, deployment, live D1 query/write, Workflow dispatch or Moltbook action occurred.


## 2026-12-30T23:42:36.064Z UTC — scheduled account-wide D1 snapshot review

- Read the already-completed scheduled GitHub Actions reconciliation run `52863614764` (workflow event `schedule`, branch `main`, source revision `7d4bcd2617daa69f943967ae057a56d4204e9ec3`). This was log inspection only; no new Cloudflare call was made by this continuation.
- Snapshot retrieved at `2026-12-30T23:38:44.165Z`: account-wide measured reads **3,652,747**, measured writes **21,437**, one database with usage, 20 poller calls today, regression flag false. Production snapshot remains `unverified` with no completeness watermark because `main` has not yet received the candidate estimate logic.
- Recomputed the candidate estimate formula against those counters and the fixed 30-minute tail horizon: baseline read tail 308,082, current-day-average read tail 77,513, doubled tail allowance 616,164, estimated reads **4,268,911**. Write baseline tail 471, current-day-average write tail 455, doubled tail allowance 942, estimated writes **22,379**.
- Estimated reads exceed the 3.75m working ceiling by **518,911**, while remaining below the 5m hard ceiling by **731,089**. Estimated writes remain below the 75k working ceiling by 52,621. Therefore additional D1 work remains closed under the candidate governor. This is an estimate from the candidate formula, not a provider-verified snapshot or measured future spend.
- This D1 spending hold does not block a code-only Worker release that does not read/write production D1. Deployment and D1 spend remain separate gates. No production migration/deployment or manual heartbeat was performed.


## 2026-12-30T23:59:04.687Z UTC — Profile B resumable candidate paging implemented

- Added a separate Profile B discussion-candidate cursor using the same migration 0010 cursor table and the `discussion-candidate` mutation generation. It is a separate scan algorithm and does not replace the Workflow envelope or public-action job/idempotency system.
- Each candidate source query is strictly capped at **24** rows and uses keyset paging over `idx_rusty_research_kind_created_id`. One invocation scans at most four pages (96 returned source rows); if no eligible candidate is found, it saves the keyset and yields the heartbeat before due conversations or RSS. The next natural wake resumes from that keyset.
- It applies the existing shared candidate eligibility/ranking policy to each page. The first newest page containing an eligible candidate wins, preserving the old newest-24 selection semantics; ineligible queued/terminal/cooldown/future-retry records are skipped and the scan advances to older pages only when the current page has no eligible candidate.
- The scan definition includes completed candidate work-unit keys, recent community history, freshness window and prompt version. A changed definition restarts the scan. Candidate-generation triggers detect inserts/updates/kind changes/deletes; a changed generation restarts rather than dispatching a stale candidate. Future `skipUntil`, `nextAttemptAt` and the 24-hour AI-deferred retry boundary are recorded so the completed cursor reopens when a candidate becomes eligible.
- Candidate claims/checkpoints use the same compare-and-swap version, unique claim token and expiring lease. Repeated concurrent mutations are bounded and defer for 60 seconds. If migration 0010 is absent, the method caches schema absence per isolate and falls back to the bounded one-shot selector.
- Profile B candidate scan pending/busy now blocks joined-conversation selection and lower-priority RSS until the candidate inventory has been scanned. It does not consume a Moltbook thread read; the three fresh-thread-read cap and protected seven-source discovery lane remain unchanged.
- Conservative D1 planning: up to four 24-row pages (96 returned source rows) plus up to 50 completed IDs stepped past within the scan, plus small cursor/generation metadata reads and writes. This is an allowance, not measured Cloudflare billing. The 24-row per-query limit is unchanged.
- Exact-head CI at `bf0a69da0499ca3d0c952e7e7900c9760bf39c50`: all six workflows passed; full offline suite **2,807 passed, 0 failed**. Candidate cursor tests passed for 24-row page cap, four-page resume, completed-key changes, future retry eligibility, candidate mutation, competing lease takeover and coordinator priority.
- Migration 0010 remains unapplied in production. The conversation and candidate paging improvements are not active until the migration is separately authorised/applied and the Worker is deployed/restarted. No production D1 migration, Worker deployment, live D1 query/write, Workflow dispatch or Moltbook action occurred.


## 2026-12-31T00:09:49.317Z UTC — cursor restart boundaries and due-time wake correction validated

- Candidate cursor stress testing exposed that the first creation of an empty cursor was being counted as a mutation restart. Corrected the restart budget: initial/definition resets start at zero; only actual candidate-generation changes consume the two-restart allowance. After repeated concurrent mutations, the cursor defers for 60 seconds, then resets its budget and resumes even if the generation changed again during the defer.
- Added regression covering initial scan, two rapid generation changes, bounded defer after the next change, and successful resume after 61 seconds.
- Joined-conversation cursor now processes a future follow-up that becomes due during a natural wake in that same wake, instead of returning pending and waiting another 30-minute slot. Updated its regression to require same-wake selection.
- Exact head `3d3ea29470c24b2af2778cd078b9470ebe865fd2`: all six workflows passed; full offline suite **2,808 passed, 0 failed**. Targeted research/coordinator tests **198 passed, 0 failed**. Production build dry-run and reproducibility stages passed; offline CPU profile passed (diagnostic only).
- No production migration, Worker deployment, manual D1 query/write, Workflow dispatch, synthetic heartbeat or public Moltbook action was performed. Migration 0010 remains unapplied; natural scheduled reconciliation continues independently.

## 2026-12-31T00:28:18Z UTC — deterministic candidate-job crash recovery added

- Re-read the Profile B candidate work-unit path, deterministic thread job identity and D1 repository job lookup before changing it. The crash window was real: the job was saved before the candidate record was marked `join-queued`; on restart, a stale candidate could be drafted again and `saveJob` could then reject a conflicting payload instead of reconciling the already-saved job.
- Candidate continuation now checks the deterministic `thread-<threadId>` job before expiry checks, fresh thread reads or AI drafting. It verifies job ID, kind, source ID and idempotency key; an identity mismatch fails closed. When valid, it reloads the candidate, preserves the existing job unchanged, repairs the candidate's `join-queued` / `joinJobId` fields, records the existing job ID and marks the work unit complete. No second draft or public write is created.
- Added an offline regression that pre-seeds the exact crash state (saved queued job + candidate still discovered) and asserts one job lookup, zero public thread reads, zero writer calls, no new job save, and candidate reconciliation. Added a guard so the no-progress retry path cannot overwrite the reconciled candidate as `read-deferred`.
- Commits: source reconciliation `109e168fc18fad557a710b65cef2f2e79d953244`; regression `283daa57681ffb98fcd095ba96dfa925f1cc874c`; no-progress guard `5d7d3b6efb60dac43c7d25b1f1919612c7ba510c`.
- Exact-head CI for `e555790761bb29ee2ef8e904fac9fd67b812e899` completed successfully: all six workflows passed, including full source CI/dry run, offline CPU profile, first-pass writing, Cron watchdog, offline verification regressions and fast feedback. The full source CI completed the full offline test suite, reproducible production build and isolated build checks. Detailed test-count log retrieval returned 404, so no new test total is claimed.
- No production D1 query/write/migration, Worker deployment, Workflow dispatch, synthetic heartbeat or Moltbook action occurred. Migration 0010 remains unapplied; no production changes.

## 2026-12-31T00:52:30Z UTC — stale-run conversation recovery preservation validated

- Follow-up audit found that the normal executor recovery route had been updated to preserve conversation history, but the automatic stale-run recovery path still passed the base heartbeat repository, which did not expose `getResearchRecord`. That meant the preservation logic was not applied on the automatic restart path.
- Corrected stale-run recovery to pass the composed research repository and enable existing-record preservation. A confirmed retry now retains the original `joinedAt` and `createdAt` values and unions earlier durable comment IDs with IDs carried by the saved job and the exact confirmed remote comment ID.
- Extended the existing D1 heartbeat-runtime stale interrupted conversation integration test to seed a previous conversation record and assert preserved timestamps and comment IDs. The same test asserts public readback recovery, no resubmission, completed job and durable creative-use record.
- Exact-head CI for `a4a88046674c506ee40a2068a56615c3bb966930`: source CI PASS, **2,810 tests passed / 0 failed / 0 skipped**; offline verification PASS; first-pass writing PASS; Cron wake watchdog PASS; offline CPU profile PASS. Fast PR feedback was still in progress at the time of this record.
- Source CI also completed production build dry-run and reproducibility checks. Offline CPU evidence remains diagnostic only and does not establish Cloudflare production CPU.
- PR #1611 remains open, draft and unmerged. Migration 0010 remains unapplied. No production D1 query/write/migration, Worker deployment, Workflow dispatch, synthetic heartbeat or Moltbook action occurred.

## 2026-12-31T00:52:42Z UTC — exact-head validation fully green

- Fast PR feedback completed successfully on source commit `a4a88046674c506ee40a2068a56615c3bb966930`.
- All six workflows are now green on that exact source commit: full source CI/dry run, fast PR feedback, offline verification regressions, first-pass writing regression, independent Cron wake watchdog and offline CPU profile.
- Full source CI and fast PR feedback both report **2,810 tests passed, 0 failed**. The source CI also completed production build dry-run and reproducibility checks.
- The subsequent commit `83518e84a89c91b0c10740ac1ebb0b0e10d4b0e3` changes only this handover document. No source code changed after the six green workflows.
- PR #1611 remains open, draft and unmerged. No production D1 migration, Worker deployment, Workflow dispatch, synthetic heartbeat or public Moltbook action occurred.

## 2026-12-31T00:54:15Z UTC — notification crash-to-acknowledgement regression added (CI pending)

- Audited the complete notification route: stale public-action recovery is GET-only and can complete a notification-reply job after exact rendered public evidence; the notification lane then has a separate zero-retry acknowledgement step which requires the completed linked job and saved rendered green-Verified evidence.
- Existing tests covered stale public action recovery and notification acknowledgement independently, but did not join those steps in one D1-backed restart regression.
- Added an integration regression which seeds a pending public-comment notification and a running notification-reply job with a durable public-action intent, lets the lease become stale, recovers using one authoritative rendered readback, then selects and acknowledges the reply from saved evidence. It asserts zero second submissions and no extra public read during acknowledgement.
- Test commit: `4ef8e7331ba0cb45e42e6012326318fb09665ade`.
- Exact-head CI is running. First-pass writing, offline verification regression and independent Cron watchdog have passed so far; full source CI, fast PR feedback and offline CPU profile remain in progress.
- No production action was performed. The new test is offline-only.

## 2026-12-31T00:55:05Z UTC — notification recovery test fixture corrected

- First run of the new stale notification recovery integration test failed at public-action preparation with `reservation-mismatch`. Inspection of the repository contract showed this was a test-fixture omission: notification-reply actions require a pending `notificationReplies` usage reservation before preparation/submission can be marked started.
- Corrected the offline fixture to create that reservation and pass its exact ID to both preparation and submission-start transitions. No production code was changed for this test failure.
- Follow-up test commit: `e6baadd91f37a5d9058ca16a4bbf9df8bfbd3da4`. Fresh exact-head CI is required; previous CI run for `4ef8e733` failed only this new test, with the missing fixture reservation identified as the cause.

## 2026-12-31T01:01:10Z UTC — notification stale-recovery-to-acknowledgement chain validated

- The new end-to-end offline regression now passes. It creates a real-shaped pending notification and reply job, persists the public-action intent and notification-reply allowance reservation, marks the public submission as started, then lets the lease expire.
- Stale recovery correctly uses the public platform readback port for a `notification-reply` (the community-action readback port is reserved for joined-thread/community actions). The test confirms the saved reply is completed after one authoritative rendered public readback.
- The separate notification acknowledgement selector then finds the completed linked job and its saved rendered proof. Acknowledgement succeeds without a second public submission or another public read. The test also checks the notification is durably acknowledged against the same reply job.
- Initial failures were test-fixture issues, not evidence of a production defect: first the fixture omitted the required notification-reply allowance reservation; next it routed readback through the wrong port; finally it omitted the synchronizer's required read client and guarded draft writer. Each was corrected to match the actual production interfaces. No production code was changed for these fixture corrections.
- Final source/test commit: `c27d60c088c61d04c8a75a8dde503476b15758f6`.
- Exact-head CI: **all six workflows passed** — full source CI/dry run, fast PR feedback, offline verification regressions, first-pass writing regression, independent Cron wake watchdog and offline CPU profile.
- Full source CI and fast PR feedback each reported **2,811 tests passed, 0 failed**. Source CI also completed production build dry-run and reproducibility checks. Offline CPU profile remains diagnostic only.
- No production D1 query/write/migration, Worker deployment, Workflow dispatch, synthetic heartbeat or Moltbook action occurred. PR #1611 remains open, draft and unmerged; migration 0010 remains unapplied.

## 2026-12-31T01:18:17Z UTC — notification acknowledgement badge-gate pre-change review

- Read `AGENTS.md`, `FROZEN-SPECIFICATION.md`, `DECISION-LOG.md`, the latest handover, `src/application/community-action-executor.js`, `src/platform/moltbook-notification-sync.js`, and notification synchronizer tests before changing code.
- Confirmed the frozen rule explicitly separates owner-visible publication from platform challenge verification: an exact visible comment is complete and must never be submitted again when challenge verification is pending; the green badge is required only to claim challenge verification.
- Confirmed the general public-action executor already classifies an exact public thread/profile-parent listing or exact rendered comment card as `visible`, and records challenge status separately as `verified` or `unverified`.
- Found a narrower notification acknowledgement helper still requires `renderedVerificationStatus === 'verified'` and a matching green badge, and tests explicitly hold a publicly visible comment without that badge. This conflicts with the frozen rule and general executor.
- Planned minimal repair: align notification acknowledgement with the same exact-public-visibility evidence contract; require a completed notification-reply job, matching notification/job/parent/post identities, authoritative public-thread evidence, valid exact remote comment ID and timestamp. Do not require green badge/challenge success to acknowledge a visible reply. Keep uncertain, unavailable, mismatched or non-public evidence held. No write/retry behaviour changes.
- This is source/test-only. No production D1, Cloudflare API, deployment, Workflow dispatch or Moltbook action is authorised or planned.

## 2026-12-31T01:20:20Z UTC — notification acknowledgement visibility rule repaired and regression coverage added

- Replaced the badge-dependent notification acknowledgement predicate with an exact public-visibility predicate. A completed linked notification-reply job is acknowledged only when the readback is available, authoritative, visible, explicitly listed in the public thread, sourced from the supported anonymous/public thread-comment readback, has a valid exact remote comment ID consistent with any saved submission ID, and has a readback timestamp no later than acknowledgement.
- Challenge status and rendered green-badge evidence are no longer prerequisites for acknowledging an already-visible reply. They remain separate challenge-verification facts; this does not mark the platform challenge as verified.
- Kept fail-closed handling for uncertain resolution, missing thread listing, non-authoritative evidence, mismatched submission ID, mismatched notification/job/post/parent identity, malformed remote ID and invalid/future readback timestamp. No public write or retry behaviour changed.
- Updated selector and acknowledgement tests for pending challenge verification with exact public visibility, and negative tests for missing thread listing, non-authoritative evidence and mismatched submission ID. Updated the D1-backed stale-recovery-to-acknowledgement integration fixture so the recovered public comment is visible but not challenge-verified; it still asserts no second submission and no extra public read during acknowledgement.
- Source/test-only candidate commits: `3bfeb658`, `5e0a4279`, `77b27736` (following initial helper/test commits `1579c492`, `377b47c8`, `db5533bb`, `f99cb0a8`). Exact current source head: `77b2773699bac3de09754503ec027a854cbf326f`.
- CI for this final exact head is pending. No test pass is claimed until the six current workflows complete. No production D1 query/write/migration, Cloudflare API call, Worker deployment, Workflow dispatch, synthetic heartbeat or public Moltbook action was performed.

## 2026-12-31T01:21:35Z UTC — exact-source CI caught and corrected a test-evidence omission

- The first six-workflow run for the notification visibility change found one failure in the offline CPU-profile test suite: the new positive acknowledgement fixture omitted `authoritative: true`. Production acknowledgement correctly held that fixture under the stricter evidence predicate; this was a test setup omission, not a reason to weaken the production guard.
- Re-read the frozen public-visibility rule and the public-action executor. The helper now requires the same authoritative evidence plus exact thread listing used by the executor. The fixture was corrected to represent authoritative exact-thread evidence. Negative tests still prove non-authoritative evidence is held.
- Corrective test commit: `7c097c08d0fd8795829e2925ab28b69cb565788f`. All six workflows have been started against this source commit; results are pending. The prior source head's CPU-profile run failed 147/148 tests due to the fixture omission; no production behaviour was weakened.
- No production actions or D1 operations.

## 2026-12-31T01:23:35Z UTC — latest exact-head CI status check

- Rechecked PR #1611 head `80dfa964c8f39e2e6cf1230aa5758f916dc0e3cd`. Four of six required workflows have completed successfully: first-pass writing regression, independent Cron wake watchdog, offline verification regressions and offline CPU profile.
- Fast PR feedback remains in progress; full source CI remains pending. No final test count or full green status is claimed.
- No source change was needed after the authoritative-evidence fixture correction. The candidate remains draft/unmerged. No production actions or D1 operations.


## 2026-12-31T01:29:54Z UTC — notification rendered-visibility gate follow-up

- PR #1611 notification acknowledgement now requires both the exact public thread readback and persisted rendered public post-page evidence: source `public-post-page-html`, `found: true`, and rendered comment ID equal to the exact recovered remote reply ID.
- Green challenge Verified badge is not required. `verified: false` remains acceptable when the exact comment is rendered and matched.
- Initial exact-head run on `b430131e06db3c59f5c233aa9305523a8a8e688a` found one regression in 2,811 tests: the stale-notification-recovery integration fixture still supplied API-only evidence. The failure was expected under the tightened policy; the production helper was further tightened to validate the rendered evidence object, and the fixture now persists exact page evidence.
- Fix commits: `a080f03660ce06c5b370542df3a87bb7f74ac280` (guard); `18478ba953b683694ffb8a18e0cf1a024b18bc36` (fixture); evidence update `3c9d026996a2eb4c8ccebf95cfa3de20916fdd4c`.
- Re-run the complete six-workflow exact-head suite against the latest PR head before considering this correction validated. Do not reuse green results from earlier SHAs.
- No live Cloudflare/D1 operation, Worker deployment, Workflow dispatch, synthetic heartbeat, challenge replay or public Moltbook action. PR remains draft/unmerged; no production action is authorised by this source-only correction.


## 2026-12-31T01:56:34.433Z UTC — D1 query-cost contract and release-gate continuation

- Current candidate PR #1611 remains draft/open/unmerged; branch `fix/rusty-d1-governor-20261230`. Exact current source/documentation head at this checkpoint: `e3c0d562cfad32d888d3bb94f5bf5bd0767bbdf0`.
- Added `src/persistence/d1-query-cost-policy.js`: 128 explicit query IDs plus the 12 generated variants of the usage-reservation insert family (140 actual catalogue entries). Removed generic read/write fallbacks. Unknown IDs now have no cost bound.
- Production heartbeat, research, community-budget, daily-governor and operation-mode preflight catalogues require cost bounds. `prepareAdmitted`, exact-SQL prepare and batches reserve worst-case read/write costs before provider prepare. `all` and `run` results are checked against per-query bounds; missing/exceeded metadata fails closed; `first` remains unknown.
- Budgets are enforced at preflight (200 read/5 write), whole non-Workflow heartbeat (200,000/4,000), Workflow initialization (30,000/500), work unit (15,000/250), finalization (9,900/145) and settlement (100/5). Work-unit class limits are applied after the bounded governor snapshot read and before the work callback.
- Added explicit SQL LIMITs matching existing validated input caps to five ID-list reads: jobs, notifications, notification page states (90); heartbeat events and community reconciliation (2,000). Policy maxima were reviewed upward for multi-table joins and bounded recovery windows, including pending submission, held-job recovery, stale reservations, open/due jobs, public-action state lookup, joined-conversation scans and community budget snapshots.
- Added tests for pre-prepare budget reservation/denial, missing policy rejection, all 12 dynamic reservation variants, exact ID-list SQL limits and the offline test harness's explicit test-only D1 budgets.
- Evidence: `docs/evidence/2026-12-31-d1-query-cost-contract.md`, `docs/evidence/2026-12-31-d1-id-list-read-bounds.md`, and `docs/evidence/2026-12-31-d1-release-blocker-reassessment.md`.
- Account-wide coverage uses Cloudflare's D1 Insights databases endpoint, checks exact requested UTC window/result count and rejects possible truncation at 1,000 databases. It includes all batches and databases with usage, including deleted databases. Provider docs only say data appears a few minutes after a batch; there is no published maximum delay or completeness watermark. Snapshot remains `estimated`; temporal completeness cannot be certified from current provider contract.
- Migration 0012 and its manual-only runner are merged to `main` by PR #1634 (merge `4f408f9d0248446e25ec386ffdc1b3215f2ee626`). It has not been dispatched or applied to production. Fresh explicit approval and current account-wide headroom evidence are still required; Worker deployment remains blocked until migration is verified.
- Exact-head validation for `e3c0d562cfad32d888d3bb94f5bf5bd0767bbdf0`: first-pass writing, offline verification and independent Cron watchdog passed; source CI, fast PR feedback and offline CPU profile were still running at checkpoint. Do not use earlier green results as evidence for this head.
- No live Cloudflare API/D1 query, production migration, Worker deployment, Workflow dispatch, synthetic heartbeat or public Moltbook action was performed.


## 2026-12-31T02:25:21.196Z UTC — D1 release-blocker continuation checkpoint

**Worker source head validated:** `60702a5665ff79acd6b9ee5a3d93c6c3d549e1ad`.  
**Branch at checkpoint:** `fix/rusty-d1-governor-20261230` (documentation follow-ups are on the same candidate branch).

### Completed in this continuation

- Implemented and tested explicit pre-execution read/write cost limits for all 128 fixed D1 query IDs plus 12 generated usage-reservation insert variants (140 actual catalogue entries). No generic fallback is allowed; unadmitted IDs fail closed before provider prepare.
- Reviewed write maxima for D1 table/index/trigger fan-out. Local Wrangler tests exposed and corrected under-bounds for runtime-record insertion, research schedule writes, research record writes and governor preflight.
- Current budgets: preflight 200 rows read / 11 written; initialization 150,000 / 7,000; work unit 15,000 / 800; finalization 9,900 / 10,623; settlement 100 / 5. Full-heartbeat maximum: 200,000 reads / 18,439 writes. One natural-heartbeat reservation is in flight; settlement replaces it with measured usage before the next slot. Daily working limits remain 3.75m reads / 75k writes, with the 25% reserve unchanged.
- Local Wrangler restart tests now apply local-only copies of migrations 0010, 0011 and 0012. No production schema was changed by these tests.
- Account-wide D1 Insights coverage checks the exact UTC window, database count and 1,000-database truncation guard; it includes all batches and databases with usage, including deleted databases. Cloudflare provides no maximum reporting delay or completeness watermark, so snapshots remain explicitly estimated and conservatively budgeted.
- Production migration 0010 and 0011 are confirmed applied and verified by workflow runs [52675610715](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52675610715) and [52677997669](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52677997669). Migration 0012 is merged via PR #1634 but not dispatched/applied; fresh explicit approval and current account-wide headroom evidence remain required.
- All six required CI workflows passed on source head `60702a5665ff79acd6b9ee5a3d93c6c3d549e1ad`: source CI (2,822 tests passed, 0 failed; 199 workflow tests and 11 YAML checks passed), fast PR feedback, first-pass writing, offline verification, independent Cron watchdog and offline CPU profile. Production builds were byte-for-byte identical; isolated dry-runs passed. Offline CPU is diagnostic only.

### Current release state

- PR #1611 remains draft, open and unmerged. No deployment or production activation.
- Account-wide database coverage is enforced, but provider-certified temporal completeness cannot be claimed. Keep snapshots marked estimated and retain the reserve.
- Migration 0012 must be separately approved, applied and verified before deploying paging-dependent Worker code.
- Production CPU acceptance remains a post-deployment gate using natural :15/:45 UTC heartbeats only: Cron and direct Workflow-step CPU strictly below 10 ms (p95 and max). No synthetic heartbeats or manual Workflow dispatch.
- No live Cloudflare/D1 query, migration 0012, Worker deployment, Workflow dispatch, synthetic heartbeat or public Moltbook action was performed in this continuation.

## 2026-12-31T02:27:51.921Z UTC — D1 snapshot freshness hold

- Latest successful scheduled account-wide D1 poller run is `52880234641`, retrieved at `2026-12-31T01:39:26.995Z`: 141,074 reads, 1,546 writes, one database with usage, no regression, no provider watermark; snapshot remains `unverified`.
- At `2026-12-31T02:27:26Z` it was 48 minutes old, beyond the 25-minute governor freshness limit. Do not use it to admit new D1 work or approve migration 0012.
- Existing poller schedule is `10,40 * * * *`; next natural slot is 02:40 UTC. Do not manually dispatch or query Cloudflare. Recheck the next naturally scheduled run before any migration approval.


## 2026-12-31T03:36:20Z UTC — authoritative continuation checkpoint: exact-head checks complete

**PR:** #1611 — `fix/rusty-d1-governor-20261230`  
**Exact candidate head:** `da93385c9137dce488b3f4c4b8f02c1fde1979d7`  
**State:** draft, open, unmerged, undeployed. The PR merge triggers the controlled production Worker deployment workflow; do not merge or deploy before the gates below.

### Exact-head evidence — all six passed

- Source CI run 52894800358: full offline suite 2,832 passed / 0 failed; 199 workflow tests and 11 release-validator tests passed; exact-SHA production candidate and build manifest generated successfully.
- Fast PR feedback run 52894800407: 2,832 passed / 0 failed.
- Offline CPU profile run 52894800447: passed. Local Node-only measurements are diagnostic and are not Cloudflare Worker CPU evidence.
- Independent Cron wake watchdog run 52894800362: passed.
- First-pass writing regression run 52894800339: passed.
- Offline verification regression run 52894800342: passed.
- Exact-SHA arithmetic/post benchmarks: 10/10; comment/notification draft checks: 100/100; zero Cloudflare resource use.

### Production migration status

- Migration 0012 **is applied and verified**, via owner-approved manual workflow run 52890261035 completed at 2026-12-31T02:58:48Z UTC. This corrected and supersedes earlier checkpoint text that said 0012 was not applied.
- Migration 0013 and its manual-only workflow are merged to main by PR #1635 (merge `eceaa53c50e703321fe13b48c7789044a51ea6ed`). Its storage-estimate hardening is merged by PR #1638 (merge `b2843eb49c81ad46163c070c6acacbc6a4010882`).
- Migration 0013 remains **unapplied** and its workflow undispatched. It requires separate fresh explicit approval, a successful current account-wide preflight and post-apply verification. No approval is inferred from migration 0012 or PR merges.

### Remaining gates

1. Obtain separate explicit approval to run only the reviewed manual migration 0013 workflow; do not dispatch before approval.
2. Verify migration 0013 and its partial index in production.
3. Keep PR #1611 draft until that prerequisite is met. Because merging this PR triggers controlled Worker deployment, fresh explicit Worker deployment approval is separately required.
4. After approved deployment, validate Cron and direct Workflow-step CPU strictly below 10 ms using natural production heartbeats only. No synthetic heartbeat or manual live Workflow test. No automatic rollback.

No live Cloudflare API/D1 query, migration 0013, Worker deployment, Workflow dispatch, synthetic heartbeat or public Moltbook action was performed in this continuation.


## 2026-12-31T03:39:05Z UTC — migration 0013 verification hardening completed

- PR #1639 merged to `main` at `cb8d021a37207ac9932770f5f981008bd37be7d3`; source CI run 52894906344 passed. The manual 0013 workflow now checks the existing index's exact stored `sqlite_master.sql` definition before applying, then verifies migration ledger, exact definition and EXPLAIN access path afterward. This supersedes the prior note that PR #1639 was still draft/unmerged.
- Migration 0013 is still **not applied** and its workflow has not been dispatched. The workflow is manual-only and needs fresh explicit owner approval plus a successful current account-wide preflight.
- PR #1611 documentation checkpoint head `99ac2f1d68fd46489de439727ca735659e6c4f56` passed all six required workflows: source CI 52895171403 and fast feedback 52895171343 each passed 2,832/2,832 tests; offline CPU profile 52895171290, Cron watchdog 52895171311, first-pass writing 52895171346 and offline verification 52895171288 all passed.
- PR #1611 remains draft/open/unmerged/undeployed. Its merge triggers controlled Worker deployment. Do not merge or deploy before migration 0013 is separately approved/applied/verified and fresh Worker deployment approval is given.


## 2026-12-31T03:59:57Z UTC — D1 snapshot cadence fix in PR #1611

- PR #1611 candidate head has a repository-only change aligning the governor snapshot freshness limit with its existing 30-minute account-wide poller schedule.
- Freshness max age changed from 25 to 35 minutes. Because the Insights reporting window ends five minutes before retrieval, the accepted query-window age remains bounded at 35 minutes and the estimate tail horizon increases from 30 to 40 minutes.
- The x2 estimator, 3.75m/75k working ceilings and 25% Cloudflare Free reserve are unchanged. A missed or delayed poll still fails closed after the freshness bound.
- Boundary tests were added; exact-head CI must pass before considering this candidate ready.
- The last observed scheduled snapshot (run 52893835141, retrieved 03:26:44Z) is stale and explicitly unverified/estimated. No newer natural poller run was present at 03:59:57Z. Next scheduled poll slot from the configured cron is 04:10Z. Do not manually dispatch.
- Both production migrations 0012 and 0013 remain applied and verified. Do not rerun either.
- PR #1611 remains draft/open/unmerged/undeployed. Fresh explicit approval is still required for Worker deployment. No production or public Moltbook action occurred.


## 2026-12-31T04:56Z UTC — final single candidate includes individual-post recovery fix

- PR #1655 is the selected single release candidate: exact five pre-fix error records, explicit failedStepNames: [] matching, 49-step charge for each, and all metadata mismatch/extra-step/missing-ID tests.
- Added the additional individual-post readback fix: readPostById now propagates only WORKER_SUBREQUEST_BUDGET_EXHAUSTED with notSent=true during recovery, with a dedicated regression. This complements PR #1649's merged comment-readback fix.
- Fresh exact-head Source CI, fast feedback, offline CPU profile and first-pass writing are required after this addition. Do not merge until all pass.
- No production action. The normal controlled release must re-read the full live error inventory and pass all Free-reserve, CPU, artifact, staging and postactivation checks.


## 2026-12-31T05:03Z UTC — production deployed; await natural operational evidence

- PR #1655 merged as c567fc3ba20e8295711251dd277e2a222b19e356. Guarded release run 52904827085 succeeded and deployed Worker 7563dc37-0c37-4cb6-9867-46c25b1d4dda at 100%, Workflow version c7f24f86-202e-49f7-acfd-01deea68b358.
- PR #1657 merged as d99593ebd07ab1d795d753768df62f68b95d1f8f. Guarded release run 52905306358 succeeded and deployed Worker d9035d8e-8cb4-4d2d-844d-a649979ecad5 at 100%, Workflow version da65d955-0d89-409b-89d5-fac30d2faa50.
- Both releases verified exact bundle hash, production bindings and unchanged natural Cron 15,45 * * * *. The second release also passed exact-head Source CI, fast feedback, first-pass writing and offline CPU profile.
- Five old readback-recovery failures are recorded only by exact IDs/metadata and explicit zero failed steps. They remain errored and retain the full 49-step charge; no wildcard allowance.
- Remaining work: wait for natural 05:15/05:45 UTC heartbeats, then review exact production Worker Observability for Cron CPU and Workflow-step CPU (<10ms acceptance), runtime completion, public rendered visibility and any new errors. Do not manually trigger heartbeats, Workflow instances, pollers or public actions. No automatic rollback; repair-forward only.
- No open PRs at the 05:03Z check. No D1 migrations were rerun.


## 2027-01-01T14:46:00Z UTC — local authority-fence two-order test checkpoint

- Current branch: `feat/d1-query-cost-observability-20261231`; PR #1675 remains open/draft/unmerged.
- The local-only authority-fence integration test now runs two independent Wrangler D1 instances: (1) submission write before fence activation, then later new writes and prepared-to-started transition blocked while existing started evidence advances; (2) fence activation before prepared/started/receipt-saved inserts, all rejected and no submission rows created.
- The second ephemeral port is allocated after the first Worker is listening. Test-only source commits: `03c1f4a72f64d63850188453ba5b5780e3186164`, `2ea66074fc7217b4b88c8b39fd3218b133464de2`, `4a982ae6fe15162835e62202271833521d66bce3`.
- Latest head at this checkpoint: `4a982ae6fe15162835e62202271833521d66bce3`. Rusty Source CI run `53153816283` is pending; exact-head fast feedback, offline CPU profile, offline verification and first-pass writing runs are not yet confirmed.
- This is local serial-order coverage only, not a simultaneous race proof or production D1 billing/capacity evidence. Do not mark the concurrency gate complete.
- Next: inspect exact-head CI, fix only evidence-backed failures with pre/post UTC audit, then add the remaining independent concurrency and trigger-cost proof. No production resources, deployment, live heartbeat or public action.



## 2027-01-01T16:18:55.469Z UTC — current continuation checkpoint

**Single candidate:** PR #1675, branch `feat/d1-query-cost-observability-20261231`, code head `02abffea62fe7518602ad749631824ca51b98dea`. Draft, unmerged, undeployed. **Production release remains 39%.**

### Fresh read-only production evidence

- **Workflow drain:** resource aggregate 35 errored / 52 complete, with zero active, queued, paused, waiting, terminated or rolling-back instances. Complete cursor-paginated retained list is 78 (52 complete / 26 errored). The errored-only endpoint independently returns 26 IDs. All 26 are from the previously verified exact allowlist. Two old details have crossed the three-day Free retention boundary: `rusty-online-20261229154500000` and `rusty-online-20261229161500000`. Aggregate-only historical count is now 9; seven identities remain unavailable. No Workflow was mutated. Retained Workflow inventory/drain: **0% → 100%**.
- Current 26-error classification: 15 D1 row-read-limit-before-governor, 1 old RPC receiver bind mismatch, 5 readback-recovery budget failures, 4 governor initialization deferrals, 1 research-record-upsert cost-bound incident.
- The 13 public-write Workflow step attempts represent 10 unique action IDs; eight are positively visible, two scheduled posts remain not-visible/uncertain. Three legacy thread actions have positive visible action_outcome + completed job but no action_submission marker; they are not orphans. Public-action reconciliation remains **85%**, not closed.
- **Live Rusty D1:** database `rusty-balls-v1-live`, UUID `7d3e71bd-77c5-4840-9e72-f38686a900b6`. Migrations 0012/0013 are applied and verified. Full all-state `action_submission` inventory is 81 rows, all linked to intent/job/outcome; 1,174 rows read / 0 written. No migration or write was run.
- **Durable Objects:** nine SQLite namespaces, all Rusty-related. Current storage 47,702,016 bytes = 0.95% of the 5 GB Free allowance using Cloudflare's decimal-GB definition. Request, duration/GB-seconds and SQLite row analytics remain unavailable for 9 Dec–1 Jan; DO headroom remains 35%, not a pass.
- **Dependencies:** current lockfile blob `d748133cd59b5cb31c1965927ab66930b7e46c19` locks undici 7.30.5 and ws 8.23.4; Wrangler 4.172.1. Prior exact-lockfile npm audit high returned zero. Exact-head Source CI is running.

### Remaining release blockers

1. Natural stale-D1 status-only admission proof.
2. D1-independent public activity runtime and production AI reservation integration/provider proof.
3. Account-wide DO request, duration and SQLite row headroom.
4. Two uncertain scheduled posts / legacy action reconciliation and trigger billing attribution.
5. Exact-head CI completion.

No live D1/DO/Workflow/AI/KV mutation, namespace deletion, Worker deploy, public POST, billing change or Barry Onions operation.



## 2027-01-01T16:30:00Z UTC — account-level AI usage evidence addendum

Read-only Cloudflare AI Analytics for 31 Dec returned **100 invocations**: 60 Gemma 4 26B and 40 GLM 4.7 Flash, **607.2004 Neurons**, 55,761 input tokens, 6,366 output tokens and 271,743 ms inference time. All groups report `requestSource=unknown` and empty `tag`; no 1 Jan group was returned. This confirms aggregate provider consumption on 31 Dec but does not map it to a Worker/heartbeat/reservation ID. No AI inference was issued.

Account-level AI usage observation: 0% → 100%. Production AI reservation integration remains 0%: live calls remain D1-backed and the candidate DO adapter is not live-wired. The 189-call source workload cap is not proof of 189 provider calls or of reservation attribution. Do not close the AI release gate.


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


## 2027-01-01T18:14:00Z UTC — submission protocol exact-head validation

- Latest tested code head: `e6a34eadaae9b61bf2dbb908ef58a09a6fbc0bce`. Full Source CI passed: 3,109/3,109 offline tests, one-day AI workload replay, exact-commit proof, reproducible build and isolated DO host build. Fast PR feedback, CPU profile, offline verification and first-pass writing regressions all passed.
- Protocol now matches D1 transport receipt sanitisation and permits null usage reservation for posts; non-post actions retain exact reservation identity. Post attempts never release their daily slot merely because transport was not sent.
- SQLite-backed DO storage fixture, crash injection and restart recovery are complete offline. Evidence: `docs/evidence/2027-01-01-offline-submission-protocol.md`.
- Remaining blockers: D1→DO import/completeness fence and all-state `action_submission` parity; atomically combine protocol claim with `claimAction` lease/caps/pacing/community reservation; implement D1-independent stale activity runtime and prove natural status-only execution; production AI reservation binding/seeding remains closed; complete account-wide DO requests, GB-seconds and SQLite row usage watermark and prove the 25% reserve.
- No production Worker/DO binding, D1 mutation, migration, namespace operation, AI inference, public Moltbook action, live resource mutation or deployment. PR #1675 remains draft/open/unmerged/undeployed. Release remains blocked.


## 2027-01-01T18:12:00Z UTC — D1 parity and exact-head offline submission validation

- Exact tested source head before this documentation-only update: `e6a34eadaae9b61bf2dbb908ef58a09a6fbc0bce`. PR #1675 remains draft/open/unmerged/undeployed.
- Pure submission transition protocol and SQLite-backed isolated DO fixture are implemented. D1 parity now covers exact action kinds, null reservation for original posts, required reservation for comments/replies/thread actions, sanitised D1 receipt shape and transport vocabulary, and prepared pre-submit no-send completion tied to exact D1 outcome identity.
- Exact-head workflows all PASS: Source CI `53178519394`, fast PR feedback `53178519382`, offline verification `53178519385`, first-pass writing `53178519389`, offline CPU profile `53178519367`. Full offline suite: **3,109 passed / 0 failed / 0 cancelled / 0 skipped**. AI Neuron one-day offline replay, exact-SHA proof, reproducible production build, archive/hash, prebuilt upload dry-run and isolated D1/KV + DO host builds passed.
- Read-only Cloudflare GraphQL: 9 DO namespaces have 47,702,016 bytes current SQLite storage (~45.49 MiB; ~0.89% of 5 GB). Invocation and periodic metrics (requests, duration, CPU, rows read/written) return data only through 2026-12-08; no newer records through 2027-01-01. This is missing current daily evidence, not zero usage.
- Remaining blockers: complete D1→DO import/outcome reconciliation; atomic shared lease/action/reservation/submission authority; full D1-independent stale activity runtime; production AI reservation authority; complete account-wide DO request/duration/row headroom; fresh migration/fence and Workflow/dependency follow-ups. Offline AI ledger is tested (10,000 daily Neurons, 6,748 working, 189 invocations and bucket/parent limits) but production seed remains closed.
- No production Worker/DO binding, D1/KV/AI/Workflow mutation, namespace operation, public Moltbook action, deployment or paid resource was used.
- Evidence: `docs/evidence/2027-01-01-offline-submission-protocol.md`.
- Progress: submission protocol + SQLite fixture 0%→implemented/validated offline; D1 field/receipt parity partial; D1 import/shared claim authority still open; D1-independent runtime 20%; production AI authority 0%; DO storage 0.89% used but daily request/duration/row headroom unproven; production release remains 39%.


## 2027-01-01T18:21:10Z UTC — exact-head CI green; D1/AI/DO blockers re-baselined

- PR #1675 exact source head `00dc15d8b600abfc894c0f76aa343d7251d12ed1`: all five required workflows PASS. Source CI run 53179148320 attempt 2 passed; fast PR feedback 53179148374, offline verification 53179148227, first-pass writing 53179148290 and offline CPU profile 53179148304 passed. Full source job completed with no failed steps.
- Inspected current Activity-Control source. Offline state machine and SQLite submission lifecycle exist; D1 community seed adapter validates community and public-action reservation owners against job/intent/submission/outcome state. This is not yet a complete D1 import: notification/page/cursor inventory, discovery state, full snapshot fingerprint/count reconciliation, and atomic shared authority remain incomplete.
- AI ledger remains offline-only (10,000 daily Neurons, 6,748 working, 189 invocations). Production `seedAiAllowance` deliberately throws `account-wide-durable-object-budget-unverified`; verifier remains hard-closed. Do not relax.
- DO storage remains 47,702,016 bytes / 45.49 MiB / 0.89% of 5 GiB. Current account-wide requests, duration/GB-seconds, rows read and rows written remain unavailable after 8 Dec; missing telemetry is not zero and cannot support a budget grant.
- Next: implement pure offline D1 snapshot manifest/reconciliation verifier with complete section/count/page/fingerprint and owner-link checks; then fixture import parity for notifications/discovery/submission/AI reservations; then shared atomic authority and D1-free runtime zero-D1 tests. Keep production binding, allowance seed and DO budget grant closed.
- Documentation-only evidence: `docs/evidence/2027-01-01-post-ci-d1-ai-do-blocker-checkpoint.md`. No production resources, AI, public writes, deployment, migration, Barry Onions or paid resources touched. PR #1675 remains draft/open/unmerged/undeployed; release remains 39%.


## 2027-01-01T18:20:00Z UTC — exact offline submission protocol checkpoint

- **Candidate:** PR #1675, branch `feat/d1-query-cost-observability-20261231`; exact checkpoint head before this resume-state update: `00dc15d8b600abfc894c0f76aa343d7251d12ed1`. PR remains draft/open/unmerged/undeployed.
- Pure submission reducer and SQLite-backed DO storage adapter are implemented. Crash/restart tests cover pre-commit rollback, after-claim, after-POST/before-receipt, after-receipt, after-readback and after-settlement. D1-compatible action kinds, receipt sanitisation and prepared no-send outcome evidence are covered.
- Exact-head workflows passed: Source CI `53179148320` / job `164679261356`; fast feedback `53179148374` / job `164678612524` (**3,111 pass, 0 fail**); offline verification `53179148227`; writing `53179148290`; CPU profile `53179148304`. Full Source CI included offline AI workload replay, exact-SHA proof, reproducible build/archive and isolated D1/KV + DO host builds.
- **Next coding unit:** offline D1→DO import/completeness fence and parity tests against the full 81-row action_submission/outcome/intent/job/reservation inventory. It must reject missing/duplicate/conflicting identities, unresolved reservations, partial inventories, stale generations and any attempt to seed a sender from a partial snapshot. Then prove the single-writer cutover/claim contract against fixture storage; no production integration yet.
- **Remaining blockers:** shared atomic claim combining lease/caps/pacing/reservation with submission; D1-independent stale-D1 discovery/notification/public-action runtime and natural status-only proof; production AI reservation authority/provider attribution; account-wide DO request/duration/SQLite row headroom and protected 25% reserve. Current DO storage 47,702,016 bytes (~0.95% of 5 GB); other usage dimensions lack current records after 8 Dec, not zero.
- Release remains 39% and blocked. No production binding, D1/KV/AI/Workflow mutation, namespace operation, public action, deployment, paid resource or Barry Onions operation occurred.
- Evidence: `docs/evidence/2027-01-01-offline-submission-protocol.md`.


## 2027-01-01T18:34:29Z UTC — D1 snapshot ownership checks hardened

- Candidate: PR #1675, draft/unmerged/undeployed. Exact tested source head before evidence-only updates: 55c46c876ec18bfdfe324341b1a986bc6395e2d5.
- Implemented offline: D1 snapshot verifier now reconciles exact job → intent → submission → outcome identity; verifies public usage reservation ID, bucket chain and action kind; verifies notification reply job kind; verifies community reservation owner kind and saved action lifecycle.
- New fixture coverage: exact public usage reservation mismatch, wrong notification job kind, wrong community owner kind, and valid linked lifecycle.
- CI at checkpoint: offline verification regression PASS; first-pass writing regression PASS; offline CPU profile PASS; source CI and fast PR feedback still running. Do not report the exact head fully green until both finish.
- Still missing: source-backed bounded D1 snapshot export and full source completeness/read-consistency proof. The verifier alone does not prove D1 inventory completeness or import parity.
- AI: offline reservation primitives only; production AI allowance seed remains hard-closed pending account-wide authority and provider attribution proof.
- DO: current storage evidence only; requests, GB-seconds, rows-read and rows-written remain unknown. Preserve 25% account-wide reserve; unknown is not zero.
- No production operation: no live D1/KV/AI/DO/Workflow operation, public Moltbook write, deployment, paid resource or Barry Onions resource was touched.
- Evidence: docs/evidence/2027-01-01-post-ci-d1-ai-do-blocker-checkpoint.md.


## 2027-01-01T18:40:47Z UTC — bounded D1 snapshot export protocol

- PR #1675 remains open/draft/unmerged/undeployed. Candidate code head at checkpoint: 58039efda68bd46eb085a129245a307fc66c98f5.
- Added a bounded exporter protocol for all eight D1 activity sections. It requires a revision-pinned source, exact counts, keyset pages, stable revision/count re-checks, section/page limits, cursor-cycle protection, cleanup and full fingerprint/verifier pass.
- Fixture tests cover multi-page export, count drift, cursor loops, overflow, source contract validation and cleanup. Offline verification regression and writing regression passed; source CI, fast PR feedback and offline CPU profile were still running at checkpoint.
- **Not complete:** no real D1-backed source adapter exists yet. Do not call the D1 activity lane complete until the source lease/read design is implemented with admitted/cost-bounded reads and stable snapshot semantics proven against fixture-backed table parity.
- AI production reservation authority remains hard-closed. Account-wide DO request/duration/SQLite read-write headroom remains unknown; preserve 25% reserve. No live resource or production operation used.
- Evidence: docs/evidence/2027-01-01-post-ci-d1-ai-do-blocker-checkpoint.md.


## 2027-01-01T18:48:07Z UTC — D1 snapshot query-cost reservation fixed

- **Before:** The bounded D1 snapshot reader used the query catalogue, but its eight snapshot entries did not attach the registered D1 read-cost bounds. Because the generic catalogue does not require cost bounds by default, the snapshot batch could be admitted without reserving its complete read envelope.
- **Change:** `src/activity-control/d1-activity-snapshot-reader.js` now imports each exact bound from `d1-query-cost-policy.js`, verifies read-only rows-read equals the cap-plus-one SQL limit, and fails closed if the bound is absent or mismatched. The fixture meter test checks eight per-query reservations and aggregate `63,108` rows read / zero rows written.
- **Exact source head before audit-only commits:** `cde31c2ca5feaeb4e25ef01ada6eddad212c2b16`.
- **CI at checkpoint:** offline verification and first-pass writing regression passed; source CI, fast PR feedback and offline CPU profile were still running. Recheck latest PR head before claiming results.
- **Remaining release blockers:** D1 complete source-backed activity import plus stale-D1 D1-free runtime proof; production AI reservation authority and account-wide invocation/Neuron enforcement; account-wide DO resource headroom and provider reserve evidence. Keep production AI seed closed and preserve the 25% provider reserve.
- **Safety:** no production D1/KV/DO/AI/Workflow calls, deployment, migration, synthetic heartbeat, public Moltbook action, paid resource or Barry Onions resource was used or changed.

## 2027-01-01T18:53:39.284Z UTC — D1 source reader cost and completeness hardening

- PR #1675 remains open/draft/unmerged/undeployed. Branch head before this documentation checkpoint: `f4fa85a37aedf6df735be1e1ac2eac82ad6dd8a5`.
- The D1 activity reader now uses one admitted transactional batch across all eight required ledgers, reviewed query IDs and per-ledger row ceilings. The D1 meter reserves the aggregate worst-case read ceiling (63,108 rows, zero writes) before provider execution; each query also retains its own cost attribution.
- Added fixture coverage for section overflow sentinel, snapshot byte ceiling, exact eight-query inventory and read-only cost bounds. Existing fixture coverage checks complete ordered pages, fingerprint verification and transactional batch requirement.
- Latest source head CI was still running at checkpoint: source CI, fast PR feedback, offline CPU profile and offline verification regression were pending; writing regression had passed. Do not claim the latest head green until all finish.
- **Not complete:** this is a bounded D1 snapshot exporter, not a full D1→DO import. Cross-ledger import reconciliation, notifications/page state/job joins, schedules/candidate queues, atomic shared authority, and natural stale-D1 D1-free runtime proof remain open. AI production seed remains hard-closed; account-wide DO request/duration/SQLite read-write telemetry remains unavailable. Preserve 25% provider reserve.
- No production D1/KV/DO/AI/Workflow operation, deployment, migration, heartbeat or public Moltbook write; no paid resource or Barry Onions resource touched.



## 2027-01-01T18:57:54Z — D1 fixture import crash matrix expanded

**Before:** The offline importer staged the complete verified snapshot in fixture-only SQLite tables inside one transaction. Its tests injected a crash after a runtime-record section, but did not explicitly exercise the manifest-only boundary, every individual required section boundary, or the pre-commit boundary.

**Change:** Added a crash-injection matrix covering the manifest, each required snapshot section, and the pre-commit point. Every injected failure must roll back the manifest and rows completely; a subsequent clean retry must stage all five fixture rows successfully. Corrected the assertion to compare the exact injected error message, avoiding dynamic regular-expression construction.

**After:** The import staging path has fixture assertions for atomic rollback and restart recovery across all defined transaction checkpoints, in addition to fingerprint tamper, duplicate identity, missing/modified staged row, and idempotent replay checks. This remains fixture-only staging: it does not project data into claimable activity, notification, AI, heartbeat, or pacing state and does not establish production D1 import completeness.

**Exact PR head checked:** `7e58b0aef8d3dcec49332728027532a3f32145fb`.

**Release blockers unchanged:** production D1 activity import and stale-D1 D1-free runtime proof remain open; AI reservation authority remains hard-closed; account-wide Durable Object headroom and provider reserve evidence remain unverified. No production resource, deployment, migration, heartbeat, public Moltbook write, paid resource, or Barry Onions resource was used or changed.


## 2027-01-01T19:04:21Z — resumable D1 snapshot import readback and test correction

**Before:** The snapshot import store had been extended to stage verified source pages incrementally, persist per-page digests and reconstruct/re-verify the complete snapshot before marking the import complete. A focused test assertion referred to a fixture variable outside its scope, so the test itself could fail independently of importer behaviour.

**Change:** Corrected the assertion to compare readback rows against the source snapshot fixture. The current branch also contains a one-shot fixture staging readback verifier that checks the persisted snapshot fingerprint, manifest metadata, per-section counts, total rows and exact staged row contents. The resumable import store keeps pages quarantined until all expected pages reconstruct to a snapshot that passes the same D1 verifier.

**After:** Offline import staging and readback integrity are covered by fixture tests; the one-shot staging and resumable page-store are separate offline paths. Neither projects staged data into executable DO action, AI, heartbeat, notification or pacing state. No production import or stale-D1 runtime proof is claimed.

**Exact head at audit:** `dc52486f4b16571514446cb9e79c9fefb572d401`.

**Release blockers unchanged:** complete production D1→DO import and D1-free stale-snapshot runtime path remain unproven; AI reservation authority remains closed pending a durable account-wide grant; account-wide DO usage/headroom evidence remains incomplete. No production calls, deployment, migration, heartbeat, public Moltbook write, paid resource or Barry Onions resource was used or changed.


## 2027-01-01T19:02:31Z UTC — fixture-only D1 snapshot import staging

- PR #1675 remains draft/open/unmerged/undeployed.
- Added a fixture-only, resumable D1 snapshot staging store. It requires explicit `fixtureOnly: true`; persists an immutable snapshot manifest and page digests; supports idempotent page retry; rejects conflicting fingerprints/pages and incomplete page inventories; reconstructs and re-verifies the full fingerprint before exposing a completed snapshot.
- Crash injection covers before/after begin, page and finalise commits. Tests cover non-empty runtime-record readback, tamper detection and snapshot byte ceiling. This is staging evidence only: no seed, claim, budget or public action is activated.
- Exact code checkpoint: `671ae70ea72335fed04e0da5d4615aa54d5df12d`. Offline verification and first-pass writing regressions passed; source CI was queued and fast feedback/CPU profile were still running at the checkpoint. Recheck current PR head before reporting CI.
- Still not complete: production D1-to-DO source/target integration, full active-state import parity, atomic shared lease/cap/pacing/reservation/submission authority, and natural D1-free stale-D1 runtime proof.
- Production AI seed remains hard-closed pending provider attribution and account-wide Neuron/invocation authority. DO request, GB-second and SQLite read/write telemetry remains unknown; preserve the 25% provider reserve.
- No production resource, deployment, binding, migration, public Moltbook action, paid resource or Barry Onions resource was used or changed.
- Evidence: `docs/evidence/2027-01-01-post-ci-d1-ai-do-blocker-checkpoint.md`.


## 2027-01-01T19:06:18Z — D1 fixture readback tamper coverage

**Before:** Fixture staging readback already verified the reconstructed snapshot fingerprint and every expected row, with a row-content tamper test. Explicit regression coverage for a modified stored manifest snapshot and an extra staged row was absent.

**Change:** Added fixture tests that mutate the stored manifest snapshot JSON and insert an unexpected staged row. Both must cause readback verification to fail closed. The tests use isolated in-memory SQLite only.

**After:** Fixture readback now has direct regression coverage for row-content tampering, manifest tampering and unexpected extra rows, in addition to the resumable importer’s page digest, inventory, crash and replay checks. This proves staging integrity only; it does not project D1 records into the live activity-control schema or establish production import completeness.

**Exact PR head:** `a03764709303d8ff422397b7b77c06755f29cebc`.

**CI at this head:** offline verification and first-pass writing regression passed; fast PR feedback, offline CPU profile and full source CI were running when recorded.

**Release gates unchanged:** D1-to-DO state projection/reconciliation and stale-D1 runtime proof remain incomplete; AI reservation authority remains closed; account-wide DO headroom and provider reserve remain unverified. No production resources, deployment, migration, heartbeat, public Moltbook write, paid resource, or Barry Onions resource was used or changed.


## 2027-01-01T19:12:02Z UTC — offline AI and Durable Object evidence contracts

- PR #1675 remains draft/open/unmerged/undeployed.
- Added `ai-workload-proof.js`: complete measured provider-to-reservation reconciliation, all inference paths/profiles/workflows, unique IDs, per-bucket limits, and both reserved/measured Neuron ceilings. Added focused unit tests.
- Added `durable-object-budget-proof.js`: requires account-wide Workers/namespaces/other-workload coverage and all four DO usage dimensions (requests, GB-seconds, SQLite rows read/written); projected usage must retain 25% provider reserve. Added focused unit tests.
- Neither evaluator grants production authority; both return `productionGrantAllowed: false`. AI seed remains hard-closed in the DO wrapper.
- Exact code head: `edad840a8986e25b726b17c3eb1a30caa21776e5`. Offline verification and first-pass writing regressions passed; source CI queued; fast feedback and CPU profile running at checkpoint. Recheck exact latest head.
- Still open: full source-backed D1 export and cross-ledger target-state import parity; D1-free stale-D1 runtime proof; measured provider AI usage attribution; complete account-wide DO usage report. Missing telemetry remains unknown, not free headroom.
- No production resource, migration, binding, deployment, public Moltbook action, paid resource or Barry Onions resource was used or changed.
- Evidence: `docs/evidence/2027-01-01-post-ci-d1-ai-do-blocker-checkpoint.md`.


## 2027-01-01T19:13:35Z UTC — D1, AI and DO blocker progress checkpoint

- PR #1675 remains draft/open/unmerged/undeployed. Code head checked before evidence commit: `f8dc9b7b57cbe614126e409172c280dedff6d9cf`.
- D1 source reader: one admitted transactional batch across eight ledgers, bounded `LIMIT cap+1` reads and exact per-query cost reservations; aggregate worst-case envelope 63,108 rows read / zero writes. Not run against production D1.
- Fixture import: resumable page staging with immutable manifest, page digests, idempotent retries, conflict/incomplete-inventory rejection, reconstruction and verifier readback, crash/restart tests and 64 MiB ceiling. A separate one-shot SQLite fixture helper is also present; neither projects into claimable DO state.
- D1 authority fence: local-only SQL fixture and tests block new submission inserts and prepared→started transitions after fence, protect submission evidence and make the fence immutable. This is not a production migration or runtime integration; already-started sends still require a separate Workflow drain proof.
- AI: offline state machine now rejects a working ceiling above 6,748 Neurons; daily limit remains 10,000 and invocation limit 189. Production DO seed and budget-grant verifier remain hard-closed. Provider/model is not yet durably stored with each DO reservation.
- DO Free limits per official pricing documentation: 100,000 requests/day, 13,000 GB-s/day, 5,000,000 SQLite rows read/day, 100,000 rows written/day, 5 GB stored. With the 25% reserve, working ceilings are 75,000 requests, 9,750 GB-s, 3,750,000 rows read, 75,000 rows written and 3.75 GB stored. Current account-wide request/duration/row usage evidence is unavailable after 2026-12-08; no live usage API was called.
- CI at the code head checked: offline verification, first-pass writing and offline CPU profile passed; source CI and fast PR feedback were still running. Recheck latest head before claiming full green.
- Remaining: operational D1→DO state projection, production fence and Workflow drain, D1-free stale runtime, durable AI provider/model attribution and account-wide reservation authority, current account-wide DO telemetry and measured workload envelope.
- No production D1/KV/DO/AI/Workflow operation, migration, binding, deployment, heartbeat, public Moltbook write, paid resource or Barry Onions resource was used or changed.
- Evidence: `docs/evidence/2027-01-01-d1-ai-do-blocker-progress.md`.


## 2027-01-01T19:23:33Z UTC — all offline PR workflows green

- Exact candidate head `167ebc3e22c6ed08a25253344b51c4721557393e`: all five required PR workflows passed, including full Rusty source CI, fast feedback, offline verification, first-pass writing regression and offline CPU profile.
- The previous full-suite failure was a false-negative byte-ceiling fixture: its payload was smaller than the configured ceiling. The fixture now adds 2,048 bytes against a 1,024-byte limit; the full suite passed on the exact head.
- D1 source reader is present and bounded: eight required sections, transactional batch, LIMIT cap+1 overflow sentinels and admitted query-cost envelope of 63,108 worst-case rows read / zero rows written. It has not been run against production D1.
- Fixture import is crash-safe and verifies staged rows/fingerprints. It is not yet a complete operational projection into active Activity-Control state.
- Remaining D1 blockers: operational cross-ledger state projection/parity, production sender authority fence plus old-Workflow drain proof, and D1-free stale-snapshot runtime proof.
- AI blocker: durable provider/model attribution and account-wide reservation/settlement evidence remain incomplete; production AI seed stays hard-closed.
- DO blocker: current account-wide request, duration/GB-second and SQLite row read/write evidence remains unavailable. Keep the protected 25% provider reserve; unknown is not spare capacity.
- PR #1675 remains draft/open/unmerged/undeployed. No production operation, deployment, live binding, migration, public action, paid resource or Barry Onions resource was used or changed.
- Evidence: `docs/evidence/2027-01-01-d1-ai-do-blocker-progress.md`.


## 2027-01-01T19:39:08.337Z UTC — AI reservation provider/model attribution

- Added `provider` and `provider_model` to the durable DO AI reservation ledger. Existing ledgers receive nullable columns without table rebuild; legacy reservation rows remain intact.
- Production AI adapter now requires the exact provider/model pair. First draft, repair, critic and verification reservations pass the exact model selected for inference.
- Tests cover persisted attribution, idempotency conflict, missing attribution, adapter enforcement and legacy schema upgrade.
- A full-suite test initially failed only because SQLite returned a null-prototype row and the test compared it directly with a plain object. The assertion was normalised using object spread. Recheck exact latest PR head CI before claiming green.
- Latest observed checks after the correction: offline verification, first-pass writing regression and offline CPU profile passed; fast PR feedback was running and source CI was pending.
- Provider/model persistence closes one gap but not full measured provider request reconciliation. Production AI seed remains closed.
- Account-wide DO requests, GB-seconds and SQLite row usage remain unknown; preserve 25% provider reserve. D1 operational projection, production sender fence/drain and D1-free stale runtime proof remain open.
- No production operation, deployment, live binding, migration, public Moltbook action, paid resource or Barry Onions resource was used or changed.
- Evidence: `docs/evidence/2027-01-01-d1-ai-do-blocker-progress.md`.


## 2027-01-01T19:44:11Z UTC — AI reservation attribution validated offline

- Exact code head `64f79f9bd9621b6fc5fa8857c1756bbd8b20c5ca`: all five required PR workflows passed.
- Full source CI and isolated Activity-Control DO host dry-run passed. Other passing workflows: fast PR feedback, offline verification regression, first-pass writing regression and offline CPU profile.
- AI reservation ledger stores provider and exact model; production adapter requires both. First drafts, repairs, critic and verification paths pass the exact selected model. Existing ledger migration preserves old rows with null attribution and requires new production adapter reservations to include attribution.
- The initial migration test's prototype mismatch was corrected by comparing a plain-object copy; full suite now passes.
- Still open: complete measured provider request reconciliation and current-day usage export; D1 operational state projection/parity; production sender authority fence plus old Workflow drain; D1-free stale-D1 runtime proof; current account-wide DO request, GB-second, SQLite rows-read/written evidence.
- Keep production AI seed and DO budget grant closed until evidence is complete. Preserve 25% provider reserve. Unknown account telemetry is not available headroom.
- PR #1675 remains draft/open/unmerged/undeployed. No production resource, deployment, binding, migration, live heartbeat, public action, paid resource or Barry Onions resource was used or changed.
- Evidence: `docs/evidence/2027-01-01-d1-ai-do-blocker-progress.md`.


## 2027-01-01T19:47:50Z — durable research ledger storage slice added (offline validation pending)

**Before:** The Activity-Control SQLite store had no dedicated equivalents for D1 research schedules, learning records, scan cursors or history generations. Existing research-record notification storage could not preserve the separate D1 schemas, and there was no version/lease CAS API for imported scan cursors.

**Change:** Added `src/activity-control/research-ledger-store.js` with separate durable SQLite tables matching the D1 field sets for schedules, learning records, scan cursors and history generations. Added the corresponding Activity-Control RPC wrappers and `tests/worker/activity-control-research-ledger.test.js`. The store validates exact timestamps and JSON state, makes learning-record replay immutable/idempotent, uses version + lease compare-and-swap for cursor claims/checkpoints/completion, and requires an unchanged history generation before completing a scan. Research state is not tied to the UTC activity-day seed.

**Safety boundary:** This is storage/API groundwork only. No D1 snapshot projection, production binding, scan dispatch, public-action authority, AI reservation authority or live resource operation was added. Existing production budget-grant rejection remains unchanged. Exact-head CI is running; no pass is claimed yet.

**Code commits:** `4d5bbf8da3b760e8b22c942fc45ac7d4b7723eb3`, `2367d7cb8ea976aa1857706b35cc4a53f8bb71d4`, `36271049361758b1f988044de20937c17810c645`, `b173b48156fb74539dd09c0e506bda842d6ea3c6`.

No production D1/KV/DO/AI/Workflow operation, migration, deployment, heartbeat, public Moltbook action, paid resource or Barry Onions resource was used or changed.


## 2027-01-01T19:52:25.580Z — conflict-safe research schedule seed

- Added separate insert-if-absent schedule seed API, exposed through offline Activity-Control.
- Identical snapshot seed replay succeeds; a conflicting existing next_at fails without overwriting the target.
- Regression coverage added to tests/worker/activity-control-research-ledger.test.js.
- Exact code head 89efd1a9dfb206f44d07a6001bd814033844f48f: offline verification and first-pass writing passed; Source CI, fast feedback and CPU profile were still running when checked.
- Next: finish the atomic D1 research projection contract. The five research source sections must be reconciled together, especially research_records and generation increments. Do not project the four new ledgers alone while their generation source is not present in the target.
- AI reservation authority, shared public-action authority, full stale-D1 runtime and account-wide DO headroom remain release blockers. AI seed and production budget grant stay closed; preserve the 25% reserve.
- PR #1675 remains draft/open/unmerged/undeployed. No production resources or public activity changed.

## 2027-01-01T20:31:56Z UTC — resume checkpoint

- PR #1675 remains open, draft, unmerged and undeployed. Latest code/evidence head: `228f47212d6269972661a7bbbe308cca8adbc38b`.
- Added explicit missing-parity reason for each of the 16 known D1 runtime record types. Pure lookup test covers every known type and the unknown-type fallback. A first draft that fabricated all 16 rows in one snapshot was rejected as invalid by the source verifier; it was replaced with the correct storage-free catalogue test and the evidence text was corrected.
- Latest exact-head CI lookup returned no workflow runs. Do not claim the new test passed. Earlier workflows were cancelled or belonged to earlier heads.
- Next: implement a fixture-only, non-authorising target for one runtime family only after its source/target fields and lifecycle semantics are inspected. Prefer observational/report history; do not touch action submissions, AI quota or public reservation authority in this slice. Require crash/restart, exact replay, unknown-field preservation and complete readback.
- Five research ledgers now have separate storage primitives, but the eight-section D1 projection still requires one atomic import/manifest and cross-ledger verification. Reservation history remains historical-only; runtime rows remain blocked.
- AI provider usage reconciliation, durable AI reservation authority, D1-independent stale activity runtime and account-wide DO request/GB-second/SQLite read/write headroom remain separate release blockers. Preserve the 25% reserve; missing telemetry is not spare capacity.
- No production D1/KV/DO/AI/Workflow operation, migration, deployment, heartbeat, public Moltbook action, paid resource or Barry Onions resource was used or changed.

## 2027-01-01T20:33:36Z UTC — runtime mapping lookup hardening

- Latest code/evidence head: `d84f16a84d5150bdc38377ef0e9dd9b93561ad3c`; PR #1675 remains draft/open/unmerged/undeployed.
- Runtime gap lookup now uses own-property checks. Regression coverage includes `constructor`, `__proto__`, `toString` and a normal unknown future type; all must return `unknown-runtime-record-type`.
- Previous exact-head Source CI / fast feedback were still running at head `2016d22dee094f535c9d0c5a156c44ce106e14fc`; those results do not validate this newer head. Wait for new exact-head workflows and inspect results before claiming validation.
- Overall D1 projection remains blocked; runtime mappings remain unsupported, reservation history remains historical-only, and no production import/authority is enabled.
- AI provider usage reconciliation, durable AI reservation authority, D1-independent stale activity runtime and five-dimensional account-wide DO headroom remain separate blockers. Preserve 25% provider reserve.
- No production D1/KV/DO/AI/Workflow operation, migration, deployment, heartbeat, public Moltbook action, paid resource or Barry Onions resource was used or changed.

## 2027-01-01T20:35:28Z UTC — submission command replay guard

- PR #1675 remains open/draft/unmerged/undeployed. Latest code/test head: `02ddd041f62f35be5c388e85c67f925b55f63581`.
- Found and fixed an idempotency weakness in `src/activity-control/submission-protocol.js`: duplicate command IDs were accepted based only on transition type. Same-ID replay now compares a deterministic signature of allowlisted semantic inputs. Reusing a claim-send command ID with a different send permit fails with `command-id-conflict`; exact replay remains idempotent and cannot authorise a second POST.
- Added a regression test verifying original permit persistence after substituted-permit rejection. Receipt/readback signatures use existing sanitizers; arbitrary request fields are not stored. Legacy events lacking signatures fail closed on command-ID reuse.
- Exact-head CI has not yet appeared for this new head; do not claim tests passed until exact-head workflows complete.
- Next: wait for exact-head Source CI and fast PR feedback; inspect logs/steps. If green, continue auditing command-signature coverage for transport receipt, no-send evidence, readback proof and settlement. Keep PR draft.
- D1 runtime projection, reservation history target, D1-independent stale activity runtime, production AI authority and account-wide five-dimensional DO headroom remain blockers. Preserve 25% reserve.
- No production D1/KV/DO/AI/Workflow operation, migration, deployment, heartbeat, public Moltbook action, paid resource or Barry Onions resource was used or changed.

## 2027-01-01T20:36:17Z UTC — expanded command replay regression coverage

- Added same-command-ID substitution tests for accepted transport receipts and authoritative rendered readbacks, alongside the earlier substituted send-permit test.
- Exact receipt/readback replay returns idempotently; changing remote identity under the same command ID fails with `command-id-conflict`; original persisted identity remains unchanged.
- Latest code/test commit: `f98b5b9121236c76a5f24e60c4c5b5fe830761b2`. Exact-head CI has not yet appeared. Do not claim validation until it runs and passes.
- Keep PR #1675 draft. No production integration or live resources.

## 2027-01-01T20:38:51Z UTC — no-send replay regression

- Added a same-command-ID regression for `record-no-send`: exact replay is idempotent; substituting the no-send reason is rejected with `command-id-conflict`; persisted reason remains unchanged.
- Latest test commit: `3befef53970075b393d7640e12afde0eecc6bccb`. Exact-head CI not yet available.
- Replay conflict tests now cover claim permit, transport receipt, authoritative readback and pre-submit no-send evidence.
- Keep PR #1675 draft and undeployed. Do not claim validation until checks finish.

## 2027-01-01T20:41:25Z UTC — worker fixture replay test correction

- During review, found a legacy worker/SQLite test asserting that a changed send permit with the same command ID should be idempotent. This contradicted the new replay-signature rule.
- Corrected it: exact replay remains idempotent and cannot authorise another POST; changed permit and cross-type reuse both fail with `command-id-conflict`.
- Latest code/test commit: `226e3ebd82c98112780f7d4d975c10a6d3a2c822`. New exact-head CI must run; previous in-progress CI does not validate this new head.
- Keep PR #1675 draft/undeployed. No production actions/resources touched.

## 2027-01-01T20:49:00Z UTC — research projection store-level and restart proof

- PR #1675 remains open/draft/unmerged/undeployed. Latest code/test commit: `11fe3ab21c253c5438a9c39922b413ce88458a9c`.
- Added a fixture-only integration regression that opens the five imported research sections through the actual `ResearchRecordStore` and `ResearchLedgerStore` APIs, checks source values and generation counters, and verifies insert/update/kind-change/delete generation semantics.
- Extended post-commit crash recovery to reconstruct a fresh storage adapter and store instance around the same SQLite database before replay/readback. This models process/object reconstruction after a committed transaction, but remains a local SQLite fixture—not production Durable Object proof.
- Exact-head CI for this new commit has not yet appeared. Earlier head `e505a011ecc94032b6187ff03f3180aaa75650df` had offline verification, first-pass writing and CPU profile pass; Source CI and fast feedback were still running. Those results do not validate the new head.
- Next: wait for all exact-head workflows, inspect any failures, then review remaining projection semantics. Keep PR draft.
- D1 runtime projection, historical reservation operational target, D1-independent stale activity runtime, durable AI reservation authority/usage proof and account-wide five-dimensional DO headroom remain release blockers.
- No production D1/KV/DO/AI/Workflow operation, migration, deployment, heartbeat, public Moltbook action, paid resource or Barry Onions resource was used or changed.

## 2027-01-01T20:51:00Z UTC — verify every research store after adapter reconstruction

- PR #1675 latest code/test commit: `768985a4f61377f29184eb01baee2bfbfe959fd7`; still draft/open/unmerged/undeployed.
- Review found the restart-recovery test reconstructed `ResearchRecordStore` but did not re-open all ledger APIs on the reconstructed adapter. Added fresh `ResearchLedgerStore` checks for schedule, learning record, scan cursor and history generation after post-commit crash recovery.
- This remains an in-memory SQLite fixture with a newly constructed adapter/store objects over the same database handle. It models object/adapter reconstruction, not a process restart, disk durability or production Durable Object persistence.
- Exact-head CI for this commit has not yet appeared. Previous head `6993c296e6be51c64e97a9b61a5df4de7fd2f0c8` had CPU profile, first-pass writing and offline verification passing; Source CI and fast feedback were still running. Those results do not validate this newer commit.
- Next: wait for exact-head checks; inspect failures and do not claim a pass before GitHub reports completion.
- Production blockers unchanged: incomplete D1 runtime projection/activity lane, historical-only reservation targets, D1-independent stale runtime, durable AI reservation authority/complete provider reconciliation, and account-wide five-dimensional DO headroom.
- No production D1/KV/DO/AI/Workflow operation, migration, deployment, heartbeat, public Moltbook action, paid resource or Barry Onions resource was used or changed.

## 2027-01-01T20:52:00Z UTC — fix fixture write-metadata loss found by full CI

- Exact-head CI for `6993c296e6be51c64e97a9b61a5df4de7fd2f0c8` exposed one failure in `offline-d1-research-projection.test.js`: the research store's delete method correctly uses SQLite affected-row metadata, but the fixture adapter discarded the `DatabaseSync.run()` result and returned an empty array for every write. The assertion therefore saw `false` despite the row being deleted.
- Corrected the fixture adapter to return the native SQLite write result, preserving `changes` metadata. This fixes the test harness contract rather than weakening the store assertion.
- Fix commit: `914966cce7c67871e6193622388247f48390f1da`. Latest PR head may advance with this checkpoint; wait for its own CI.
- At failing head, full Source CI ran 3,206 tests: 3,205 passed, one failed at the delete-result assertion. CPU profile, first-pass writing and offline verification workflows passed. Fast feedback was still running. Do not transfer those outcomes to the new head.
- The all-store post-reconstruction assertions from `768985a4f61377f29184eb01baee2bfbfe959fd7` remain in the current branch.
- No production resources, live D1/KV/DO/AI/Workflow operations, deployment or public Moltbook activity were used or changed.

## 2027-01-01T20:55:00Z UTC — reservation-owner indexing and ambiguity regression

- Confirmed all five workflows passed on exact PR head `20e9d96299db533e9d25ac0ae12a6a3f05f4f1a4`: full Rusty Source CI, fast PR feedback, offline verification, first-pass writing regression and offline CPU profile.
- Follow-on change now on PR #1675 head `89b235e83ef1be60f1b65318c16cd20efabfbef3`: indexed community reservation owners by reservation key once in both the snapshot verifier and read-only reservation-history reconciler, removing repeated full-job scans while preserving orphan/ambiguous-owner fail-closed checks.
- Added an offline regression proving duplicate community reservation ownership is rejected as ambiguous before a reconciliation view is returned.
- Current PR remains open/draft/unmerged/undeployed. No workflows have yet appeared for the new exact head; the prior five green results do not validate these follow-on changes.
- Next: wait for exact-head workflows; if they pass, inspect remaining reservation reconciliation and projection proof gaps. Keep reservation sections historical-only until durable target lifecycle parity and transaction proof exist.
- Production blockers unchanged: incomplete D1 runtime projection/activity lane, D1-independent stale runtime, durable AI reservation authority and complete provider usage reconciliation, and account-wide five-dimensional DO headroom.
- No production D1/KV/DO/AI/Workflow operation, migration, deployment, heartbeat, public Moltbook action, paid resource or Barry Onions resource was used or changed.


## 2027-01-01T22:09:03Z UTC — provider usage export completeness review

- PR #1675 code head checked: `3f908468389cdee8c88690680b8ac305953efe59`; all five required workflows passed on that exact code head (Source CI, fast feedback, offline verification, first-pass writing regression and offline CPU profile).
- Added `docs/evidence/2027-01-01-provider-usage-export-completeness-review.md`.
- Finding: the retained account-level Workers AI aggregates do not expose stable per-invocation provider request identities or a proven join to the durable reservation ledger. The 31 Dec retained aggregate is 100 invocations / 607.20038557 Neurons, but request source is unknown and there is no Worker, heartbeat or reservation attribution. The historical 12 Dec reconciliation likewise records unknown request source and no calling Worker dimension.
- The offline AI proof evaluator checks internal consistency of a supplied bundle, but upstream completeness flags and a non-empty source reference are assertions, not independently authenticated export evidence. It cannot turn sampled/account-level aggregates into invocation-level proof.
- Required next: establish a complete, independently verifiable provider export with stable request IDs, model, measured Neurons, completeness watermark/pagination semantics and exact one-to-one joins to invocation + durable reservation records. If the provider cannot supply this, keep the discrepancy unattributed; never apportion aggregate totals or fabricate identities.
- Keep production AI allowance grants closed. The D1/Activity-Control mapping remains read-only. D1 runtime projection, D1-independent stale activity runtime and account-wide five-dimensional DO headroom remain separate blockers.
- Evidence commit: `78f185e856e9803b7ecad13317120c58cdd3908f`. New docs-only head has not yet had exact-head CI checked; the five green runs apply to code head `3f908468389cdee8c88690680b8ac305953efe59`.
- PR #1675 remains open/draft/unmerged/undeployed. No production D1/KV/DO/AI/Workflow operation, migration, deployment, heartbeat, public Moltbook action, paid resource or Barry Onions resource was used or changed.


## 2027-01-01T22:12:31Z UTC — heartbeat report parity review

- Verified all five CI workflows passed on exact reviewed code head `1c7a192086ff24d81b8cca40b02a60d013160ece`.
- Inspected D1 heartbeat report upsert/read/list APIs and the application report writer/read paths.
- Inspected target `src/activity-control/state-machine.js`: no heartbeat report persistence/read API or report references. Generic notification record storage is not semantically equivalent.
- Decision: keep `heartbeat_report` unsupported-conflicting, target null, no authority. Do not map by arbitrary generic record insertion. Dedicated non-authorising report store/API and fixture-only crash/restart parity tests would be prerequisites.
- Added `docs/evidence/2027-01-01-heartbeat-report-projection-parity-review.md`.
- Evidence commit: `c63c9c44b6b5d2518ae61e024c2c95d71eeb2c5d`. Docs-only follow-up; exact-head CI must be checked separately.
- PR #1675 remains open/draft/unmerged/undeployed. D1 runtime, provider AI export/reservation proof, stale-D1 D1-free runtime and five-dimensional account-wide DO headroom remain release blockers.
- No production D1/KV/DO/AI/Workflow operation, migration, deployment, heartbeat, public Moltbook action, paid resource or Barry Onions resource was used or changed.


## 2027-01-01T22:15:00Z UTC — offline heartbeat report store prototype

- Previous exact head `200b939ef2be5779012ca50a2e903db93c54cd6e`: offline verification and writing regression passed; Rusty Source CI, fast feedback and offline CPU profile were still in progress at first poll. The following code head includes a dedicated report store prototype.
- Added `src/activity-control/heartbeat-report-store.js` and `tests/unit/heartbeat-report-store.test.js`.
- Store is isolated and non-authorising: dedicated SQLite table, save/get/list only, bounded latest-first list, readback confirmation, payload integrity checks, and D1-like original created/start timestamp preservation on update.
- Tests cover save/get/list, exact replay/update, validation, pre-commit rollback, post-commit recovery via fresh store instance over same in-memory SQLite DB, and corrupt/mismatched payload detection.
- Added `docs/evidence/2027-01-01-offline-heartbeat-report-store-prototype.md`.
- Code commit `dc6ddb3bc98d11fa518727775016c1cf20249415`; evidence commit `fe7cd3d9d17b674962e4d0df37556ac4e3b5add1`. CI triggered on code head; exact-head outcomes must be checked. Docs-only follow-on head needs separate check.
- This is not process/disk restart, production DO storage, application event aggregation, status-only reporting, D1 import or production integration. Keep heartbeat_report unsupported-conflicting and out of projection allowlist.
- PR #1675 remains open/draft/unmerged/undeployed. No production D1/KV/DO/AI/Workflow operation, migration, deployment, heartbeat, public action, paid resource or Barry Onions resource was used or changed.

## 2027-01-01T22:17:00Z UTC — inert reservation history importer added

- Added `src/activity-control/offline-d1-reservation-history-projection.js` and `tests/unit/offline-d1-reservation-history-projection.test.js` to the current PR branch. The importer first requires the fingerprint-verified read-only reconciler, then stores usage and community reservation history in separate inert tables with one manifest transaction. It preserves full source-row JSON, owner reference, state, bucket and day; permits same raw ID across the two families by keeping separate tables; checks exact readback; and supports exact replay/conflict detection.
- Fixture tests cover atomic import, released community rows without owners, fractional usage estimates and source extension fields, shared raw identity across families, exact replay, conflicting snapshot, pre-commit rollback and post-commit reconstruction/replay.
- Current PR head observed after concurrent branch updates: `111eecfc54a3eabae7d2dccae9375ab1b79bf78a`. The new importer and tests are present at this exact head. No workflow runs had appeared for it at checkpoint time; no test pass is claimed for the importer.
- A concurrent heartbeat-report-store prototype was also present in the latest resume checkpoint. Do not overwrite concurrent branch progress; inspect the current PR head and workflow state before any further edits.
- Reservation history remains non-authorising: no active reservation API, claim, settle, release, AI grant or public-action permission. Projection planner classifications stay historical-only.
- Next: wait for exact-head workflows and inspect the first importer test results. Keep PR #1675 draft/open/unmerged/undeployed. No production resource, deployment, heartbeat, public Moltbook action, paid resource or Barry Onions resource was used or changed.

## 2027-01-01T22:20:00Z UTC — reservation fixture discriminator correction

- On exact head `1312838358832e17487024b4ae863c5edd4733eb`, two workflows had passed (offline verification and writing regression), the isolated CPU profile passed, Full Source CI was running the full offline suite, and fast feedback was selecting affected tests. The targeted research/editorial stage passed.
- Code inspection found the fixture adapter's SELECT discriminator had a doubled backslash before `b`, so the intended regex word boundary was not active. Corrected it to a single regex word-boundary escape in `tests/unit/offline-d1-reservation-history-projection.test.js`.
- Fix commit: `572c4f515632de61661500caa20016bb6dbf9920`. CI results for the prior head do not validate this fix. Recheck all workflows against the new exact PR head before claiming a pass.
- Next: await full offline suite and affected-test selection; inspect any test failures. The importer remains fixture-only/inert, and PR #1675 remains draft and undeployed.


## 2027-01-01T22:22:00Z UTC — full-suite failure diagnosis and fixture corrections

- Exact head `5635eb8140dc3ca6875ccceac0daec6e226cd812`: offline verification, first-pass writing regression and isolated CPU profile passed; Rusty Source CI failed; fast PR feedback was still running.
- Full Source CI failure was in the full offline test suite. The heartbeat report store's control-character regex was over-escaped and rejected valid identifiers; its SQLite test adapter's SELECT regex was also over-escaped, so read queries were dispatched through the write path.
- Reservation-history fixture used a `research` job as owner of a `thread-participation` reservation. The snapshot verifier correctly rejected the kind mismatch. Updated the fixture helper to allow an explicit job kind, assigned the matching kind to the owner fixture, and made the owner-linked community history row released so the test does not fabricate the required live action-intent/submission lifecycle. The ownerless released-row case remains covered.
- Corrections committed sequentially: `9f1706f4af7a917ff55cd302881a741d76628bd9` (production regex); `03add70a25504ef38fc9a67ffd5d3aa1a1c6a2d7` (report test adapter); `e59027a3b355f4e4a825e51d2c4031e0cc5b3530` (reservation fixture).
- No verifier or acceptance rule was weakened. The old head's CI failure remains recorded; none of its green checks validate the new head. No new-head workflow runs had appeared at checkpoint.
- Next: check workflow runs for exact head `e59027a3b355f4e4a825e51d2c4031e0cc5b3530`; inspect the fast-feedback result from the previous head only as diagnostic, not as current validation. If any new failure occurs, diagnose from logs before editing.
- PR #1675 remains open/draft/unmerged/undeployed. No production resources, deployment, heartbeat, public Moltbook action, paid resource or Barry Onions resource was touched.


## 2027-01-01T22:23:00Z UTC — align reservation fixture readback expectation

- Follow-up inspection of the corrected reservation fixture found its expected readback still labelled the owner-linked community row `pending`, while the fixture input had deliberately been changed to `released` to avoid inventing an active action lifecycle.
- Corrected the expected state to `released`; no production logic or verifier contract changed.
- Commit: `79610da68d462cc18c643dc948b9ffe8f51d1608`.
- Exact-head workflows for this commit had not appeared at checkpoint. Workflows running on prior docs head `3952ef3450d27ec39f42351bfceb32ab12311119` do not validate this assertion fix.
- Next: inspect exact-head workflows for `79610da68d462cc18c643dc948b9ffe8f51d1608`; do not claim the previous head's results as current.
## 2027-01-01T22:36:00Z UTC — D1→DO handoff audit and local fence hardening

- Audited `readD1ActivitySnapshot()`, `verifyD1ActivitySnapshot()`, the fixture snapshot import store, `readD1CommunityReservationSeed()` and `RustyActivityControlStateMachine.seedDay()`.
- Confirmed the D1 snapshot itself is exported through one admitted transactional batch across all eight source sections, with bounded overflow sentinels, a byte ceiling and a verified fingerprint. Fixture staging re-verifies the complete manifest/pages before marking the snapshot complete.
- Found the remaining architectural gap: the community seed adapter performs separate repository reads and does not consume or return the verified snapshot fingerprint. `seedDay()` accepts its fingerprint, daily counts, heartbeat counts, unresolved-action counts, owner inventories, settled reservations and manifests as separate caller inputs. There is no end-to-end builder proving every field derives from the same snapshot generation; there is also no DO import acknowledgement/readback bound to that fingerprint.
- Added `docs/evidence/2027-01-01-d1-to-activity-control-handoff-proof-boundary.md` (commit `761eb6515fb9fdf3cd15720811ec832a99ae9c1e`). It records the exact gap and the required order: inventory/drain, fence old writers, final transactional snapshot, derive seed only from that snapshot, import+acknowledge, verify both sides, then consider separate authority gates.
- Hardened only the local fixture trigger `tests/fixtures/d1/public-action-authority-fence.sql`: after fencing, existing submissions now permit only started→receipt/readback, receipt-saved→readback, and prepared→readback legacy reconciliation. Top-level immutable columns and immutable JSON payload fields are protected. The existing new-insert/new-start, delete, identity and immutable-fence protections remain.
- Added regression assertions in `tests/persistence/d1-public-action-authority-fence.test.js` for rejection of prepared→receipt-saved, top-level idempotency-key mutation and payload action-identity mutation. The legitimate started→receipt-saved→readback-saved drain path remains allowed.
- A local SQLite smoke check confirmed all three prohibited updates abort with the expected trigger error and the permitted started→receipt→readback path succeeds. This is not a substitute for repository tests or exact-head CI.
- **Code head under validation:** `04de3bdcf20bb77816e1ec96808947f87b657772`. Writing regression `53210170618` and offline verification `53210170609` passed; offline CPU profile `53210170620` passed; Rusty Source CI `53210170574` and fast feedback `53210170585` were still running at checkpoint. Do not call the new fixture hardening green until those complete.
- PR #1675 latest branch head was documentation commit `761eb6515fb9fdf3cd15720811ec832a99ae9c1e`; it does not change the tested code. PR remains draft/open/unmerged/undeployed.
- Production D1 fence, DO import RPC/acknowledgement, DO namespace/binding, budget grants, AI allowance grants, deployment and live activity remain closed. No production resource, migration, heartbeat, public Moltbook action, paid resource or Barry Onions resource was used or changed.
- Next: inspect exact-code-head Source CI and fast-feedback results. If green, build the offline snapshot→seed payload builder around a single verified snapshot (no separate live reads), with exact fingerprint/count binding, atomic DO fixture import, immutable acknowledgement, crash/replay and tamper tests. Keep all production gates closed.
## 2027-01-01T22:42:00Z UTC — 14-job tracker established; fence/cost regressions corrected

- Added a single grouped 14-job deployment tracker to DEPLOYMENT-READINESS-CHECKLIST.md. The existing detailed workstream ledger remains underneath as the evidence source; grouped percentages are acceptance-evidence completion, not code volume.
- Job 7 is the active engineering focus: bind all D1-derived Activity-Control seed fields to one complete, fingerprint-verified snapshot, then import and acknowledge that same fingerprint. Existing snapshot export/import fixtures do not yet prove a unified seed builder or DO acknowledgement.
- Reconciled CI failures on code head 0178aca45ec19ad03420c89af27d3feacf376456: heartbeat-lease-acquire-write needed the measured 2-read/1-write bound; the repository fence test expected the old authority-fenced error although the strengthened fixture correctly returned rusty-public-action-submission-transition-protected.
- Applied the lease-acquire bound correction and updated the prepared→started assertion to expect the protected-transition error. New code commit: a4bb793676d0a3e24c51284b5b3cd91a443211fa.
- On exact code head a4bb793676d0a3e24c51284b5b3cd91a443211fa, offline verification `53210934934`, first-pass writing `53210934965`, and offline CPU profile `53210934909` passed. Rusty Source CI `53210934925` and fast PR feedback `53210934980` were still running at checkpoint; no all-five-pass claim.
- Latest PR head may be a documentation-only follow-up because the 14-job tracker was committed after the code fix. Re-fetch PR head and verify whether code changed before attributing CI.
- No production D1/KV/DO/AI/Workflow operation, migration, fence activation, Worker deployment, heartbeat or public Moltbook action occurred. No paid resource or Barry Onions resource was used or changed. Keep PR draft; all production approvals remain separate.
## 2027-01-01T22:47:00Z UTC — first snapshot-bound reservation seed builder added

- Added src/activity-control/d1-activity-snapshot-seed.js. It re-verifies the complete D1 snapshot and derives the community reservation seed plus unresolved community/public-usage owner inventories entirely from that same snapshot's eight sections. It does not perform a second D1 read, so owner/job/action joins cannot cross snapshot generations.
- Added tests/unit/d1-activity-snapshot-seed.test.js covering exact fingerprint binding, settled reservation derivation, tamper rejection and UTC-day validation.
- This is a bounded first slice of Job 7, not a complete seedDay payload or production DO import. Authoritative public post-count readback, heartbeat counts, action manifests, account-wide budget grant, atomic target import acknowledgement and both-side readback remain outstanding. The helper returns only the reservation portion and explicitly documents those remaining inputs.
- New exact candidate head: 4c36b99ecd7ac7a4307b4eb87221c5f8c281f593. All five required workflows have been triggered for this exact SHA: Source CI 53211522500, fast feedback 53211522535, offline verification 53211522565, offline CPU profile 53211522644, first-pass writing 53211522654. They were pending/in progress at checkpoint; no pass claimed.
- Previous code-fix head a4bb793676d0a3e24c51284b5b3cd91a443211fa had three passing workflows, but Source CI was cancelled and fast feedback failed due fixture-trigger-order variance plus two test meters still reserving only one read for a now two-read query. The new head includes a regex accepting either correct fail-closed fence trigger code and test budgets updated to the measured 2-read bound; this exact head must prove the fix.
- Job 7 remains 20% until exact-head CI and the broader immutable DO acknowledgement/restart tests pass. No production resources, migration, fence activation, deployment, heartbeat or public Moltbook action used; no paid resources or Barry Onions resources touched.

## 2027-01-01T23:02:00Z UTC — exact-head candidate verification passed

- PR #1675 exact head 15dbe668f43dd52adde9f66b49c3e0c4c4595186 remains draft/open/unmerged/undeployed.
- All five required workflows passed on this exact SHA: Source CI 53212337546; fast PR feedback 53212337664; offline verification 53212337558; offline CPU profile 53212337583; first-pass writing 53212337591.
- Source CI completed the full offline test suite, full one-day AI Neuron workload replay, reproducible production build and deployable-asset archive/hash checks, exact prebuilt upload dry-run, and isolated Activity-Control DO host build. No deploy occurred.
- Grouped Job 1 updated to 100%; Job 7 updated 20%→25% because the snapshot-bound community reservation/owner seed slice and fixture tests passed exact-head CI. Job 7 still lacks full seedDay derivation, atomic durable DO import acknowledgement and restart/readback proof.
- The owner-lifecycle fixture was corrected to retain job, intent, submission and outcome rows; no safety validation was relaxed.
- No production D1/KV/DO/AI/Workflow use, migration, fence activation, deployment, heartbeat, public action or paid resource. Barry Onions untouched.
## 2027-01-01T22:55:00Z UTC — exact-head candidate CI complete; snapshot-seed fixture corrected

- Exact tested code head: 15dbe668f43dd52adde9f66b49c3e0c4c4595186. All five required workflows passed on that exact SHA: Source CI 53212337546; fast PR feedback 53212337664; offline verification 53212337558; first-pass writing 53212337591; offline CPU profile 53212337583.
- Source CI passed the full offline suite, one-day AI Neuron workload replay, exact-commit offline acceptance proof, repeatable production build, deployable-asset hash/archive, exact prebuilt upload dry-run, proof attachment, candidate manifest upload, and isolated build/runtime/DO-host dry-runs. No deployment occurred.
- The fast-feedback failures were fixture defects, not safety-policy defects. The fixture initially supplied only a job row instead of its matching action intent/submission/outcome, so snapshot verification correctly rejected an orphan. It was corrected to use the complete lifecycle fixture and exact record-type counts. A subsequent run exposed `settled_at` later than `updated_at`; the fixture timestamps were aligned. No validation rule was weakened.
- Job 1 moved **80% → 100%** because all five required workflows and repeatable build/manifest evidence passed on the exact tested code SHA.
- Job 7 moved **20% → 25%**: the new `d1-activity-snapshot-seed.js` verifies one complete fingerprinted snapshot and derives settled community reservation seed plus unresolved community/public-usage owner inventories from that snapshot only, without any second D1 reads. Exact-head tests now pass. This is not the complete `seedDay` payload or DO import/acknowledgement.
- Remaining Job 7 work: derive all remaining D1-sourced seed fields from the same generation; clearly separate external verified public-count evidence and independent account-wide budget grant; atomically persist full seed + immutable snapshot acknowledgement in the DO; compare exact readback; prove replay, same-day conflict, tamper, crash and durable restart behavior.
- Checklist updated in commit b01cf8d288642e6f780861335792de6d6ef4d8cb. The PR may now have a documentation-only head beyond the tested code SHA; no code changed in that checklist commit. Keep PR #1675 draft/open/unmerged/undeployed.
- Overall production-release progress remains **39% — BLOCKED**. This offline CI success does not clear natural stale-D1 proof, D1-independent runtime, production fence/cutover, live AI reservation authority/provider attribution, account-wide DO/D1 headroom, or explicit production approvals.
- No production D1/KV/DO/AI/Workflow operation, migration, fence activation, Worker deployment, heartbeat or public Moltbook action occurred. No paid resource or Barry Onions resource was used or changed.

## 2027-01-01T23:05:00Z UTC — sender-path fence audit checkpoint

- Added docs/evidence/2027-01-01-public-action-sender-fence-audit.md to the PR branch. Legacy scheduled fallback and durable Workflow submission both converge on submitPublicActionWorkUnit(), which requires preparation then an atomic started marker before the single MoltbookHeartbeatPlatform.submit() transport adapter.
- Added a legacy-path regression test: when the D1 handoff fence rejects preparation, start-marker, transport POST and receipt writes are all absent. This test is on code head 11fe0fb3fdca7eb8f7fbf988e55e7f5eab0bfd9f; exact-head CI was still pending for Source CI 53212935723 and fast feedback 53212935707. Offline verification 53212935725, CPU profile 53212935775 and writing regression 53212935768 passed.
- Job 9 stays 85% offline / 0% production until exact-head test completion; production config/deployment inventory, reviewed production migration, trigger cost, started-send drain and cutover ordering remain open.
- Corrected a documentation commit-target mistake: file was briefly added to the default branch in 0899402e4f01db2365a8d67a483a1aeced561af9, then immediately deleted in f750ad8bcd7e6ab59403f32944fc16e0d0b3c93a. It now exists only on the intended PR branch (commit 706765c5a5b9eea71af17816ba092c5d227242a9). Default branch file state was verified absent. No production resource or code was changed by this housekeeping correction.
## 2027-01-01T23:08:00Z UTC — exact-head CI and seed/fence tests passed

- PR #1675 exact head a6294bd393e1c5aabb8cd91570f163e4084e057b. All five required workflows passed: Source CI 53213593812; fast PR feedback 53213593784; offline verification 53213593754; offline CPU profile 53213593882; first-pass writing 53213593832.
- Snapshot seed builder now derives community reservation/owner evidence, current-heartbeat comment/reply count and pacing timestamps from one verified D1 snapshot. It also checks snapshot time precedes seed time. New tests prove same-generation aggregation and fail-closed handling. Job 7 25%→30%; full daily comment/reply counts, verified post count, complete seedDay envelope, atomic DO acknowledgement and durable restart/readback remain.
- Job 9 85%→90% offline / 0% production. Both the legacy Cron helper and Workflow preparation path now have no-send regression tests for fence rejection. Production migration, full deployed old Worker/Workflow inventory, drain/quarantine and final handoff order remain.
- Job 1 remains 100% on exact head a6294bd...; all five workflows include full offline test suite, AI workload replay, reproducible production build and isolated D1/KV/DO-host dry-runs. No deployment.
- No production resource operation, migration, fence activation, deployment, heartbeat, public Moltbook action or paid resource. Barry Onions untouched.
## 2027-01-01T23:08:00Z UTC — heartbeat pacing seed extraction added and exact-head CI passed

- Candidate code SHA `a6294bd393e1c5aabb8cd91570f163e4084e057b` passed all five required workflows: Source CI `53213593812`, fast feedback `53213593784`, offline verification `53213593754`, first-pass writing `53213593832`, offline CPU profile `53213593882`.
- Source CI completed the full offline suite and existing AI workload replay, repeatable build, deployable asset manifest and isolated dry-run stages.
- Added `deriveHeartbeatSeedState()` to `src/activity-control/d1-activity-snapshot-seed.js`. It derives `lastPublicActionAt`, `lastPostAttemptAt` and the latest persisted heartbeat comment count from the same verified eight-section snapshot. Durable action-submission `startedAt` markers provide a fallback if a Worker crashed before `completeHeartbeat` persisted the heartbeat summary.
- The heartbeat count is deliberately limited to the last persisted comment lane and its matching discussion/notification counter. D1 does not provide a complete per-day 48-heartbeat count history in this singleton summary. Full daily count parity remains open; do not claim it is complete.
- Added tests for same-generation count and pacing derivation, fallback to started submission evidence, invalid count rejection and future-dated submission rejection. No second D1 read is introduced after snapshot verification.
- Job 7 moved 25%→30%; remaining action/manifest inventory and unresolved-state derivation, independently verified post-count evidence, separate account-wide budget grant, atomic DO seed/acknowledgement, exact readback and durable crash/replay/restart proof.
- Job 1 is 100% on code SHA `a6294bd...`; all five exact-head workflows passed. Checklist checkpoint commit: `5daff304f94af2f086b65e2422b2b9f05192379a`.
- PR #1675 remains draft/open/unmerged/undeployed. Overall production release remains 39% and blocked. No production resources, migrations, fence activation, deployment, heartbeat or public action used; no paid resources or Barry Onions resources touched.
## 2027-01-01T23:08:00Z UTC — snapshot-derived heartbeat state and owner lifecycle tests green

- The candidate now includes `deriveHeartbeatSeedState()` in `src/activity-control/d1-activity-snapshot-seed.js`. It recovers the current heartbeat's combined discussion/notification comment count from the persisted `commentActionsByHeartbeat`, `notificationReplyActionsByHeartbeat` and `lastCommentLane` state; it also derives `lastPublicActionAt` and `lastPostAttemptAt` from the same heartbeat-state record and durable action-submission start markers. This is tied to the same verified snapshot fingerprint and uses no second D1 read.
- Added tests for same-heartbeat aggregation across both comment lanes, persisted pacing timestamps, recovering the last public-action timestamp from a durable started submission when the heartbeat summary is absent, invalid heartbeat cap evidence, and a submission timestamp later than seed time. The earlier tests still cover settled reservation seeding, pending community owner/lifecycle joins, snapshot tamper and UTC-day checks.
- Exact PR head `93ac4c22aa9a83135d4dc828f91aa251688f1752` passed all five required workflows: Source CI `53214054822`, fast feedback `53214054798`, offline verification `53214054872`, first-pass writing `53214054779`, offline CPU profile `53214054781`. Source CI completed the full offline suite, one-day AI replay, acceptance proof, reproducible production build, deployable asset archive/hash, exact prebuilt upload dry-run, manifest/proof artifacts and isolated D1/KV/DO-host dry-runs.
- Job 1 remains **100%**. Job 7 advanced **30% → 35%** because the snapshot-bound builder now includes tested heartbeat-cap and pacing state as well as community/public-usage reservation owner evidence. This still is not the complete `seedDay` envelope or a DO import acknowledgement.
- Next Job 7 slice: derive the shared comment/reply daily committed total exactly as D1's `heartbeat-shared-comment-reply-budget-snapshot-read` query does (settled actual; pending/unknown estimate; released excluded), and derive pending/unknown public-action inventory from intents/submissions/outcomes. Then add authoritative public post-count readback evidence, validate/attach the independent account-wide budget grant, and build the complete seed envelope before atomic DO seed+snapshot acknowledgement/readback/crash/restart tests.
- Overall production-release progress remains **39% — BLOCKED**. Natural stale-D1/status-only heartbeat proof, complete D1-independent activity runtime, production fence/cutover, production AI reservation authority/provider attribution, account-wide D1/DO headroom and explicit production approvals remain outstanding.
- PR #1675 remains draft/open/unmerged/undeployed. The checklist update is a documentation-only follow-up to the tested candidate code; no production D1/KV/DO/AI/Workflow operation, migration, fence activation, Worker deployment, heartbeat or public Moltbook action occurred. No paid resource or Barry Onions resource was used or changed.
## 2027-01-01T23:26:00Z UTC — public-action inventory and external public post-count proof added

- Exact candidate code head `bb7391930d4e55ebb721cc5f16b2eb7b8cfec873` passed all five required workflows: Source CI `53215741196`, fast feedback `53215741109`, offline verification `53215741128`, first-pass writing `53215741188`, offline CPU profile `53215741140`. Source CI passed 3,268 tests with 0 failures.
- The snapshot seed builder now derives the shared comment/reply budget totals exactly from the pinned D1 usage ledger: settled actual, pending/unknown estimate, released excluded. Pending or uncertain amounts keep D1 source readiness false.
- Added a same-snapshot public-action inventory. Prepared/no-send intents are pending; started/receipt-saved/uncertain actions are unknown; a readback-saved visible action is resolved only with positive public visibility evidence; legacy completed visible threads remain supported. Green Verified badge is not required.
- Critical evidence distinction fixed: D1 `postCountByUtcDate` is a count of started public-submission markers, not a public-profile feed count. It is now retained separately as `d1SubmittedPostAttempts`; it cannot set `dailyCounts.postCountReadbackVerified` or `postsCommitted`.
- Added an explicit external public-profile readback contract: exact Rusty profile URL, complete pagination, profile/rendered listing confirmation, approved readback source, unique post IDs, valid UTC timestamps and count matching the target UTC day. Builder accepts this evidence as an input; no live profile request was made.
- Tests cover shared budget status accounting, public feed proof validation, duplicate/mismatched counts, legacy visible thread, and unknown started submissions. First full-suite attempt exposed three test failures from the over-strict `available` flag; predicate was aligned to the existing `visible===true` proof contract, and the next exact-head suite passed.
- Job 7 moved **35% → 40%**. Still open: full 48-heartbeat count parity; reviewed activity manifest batch or explicit-empty proof; real external public feed readback; independent DO budget grant; atomic DO import/acknowledgement; exact readback on both sides; crash/replay/conflict/tamper/restart proof.
- `seedArguments.manifests` remains empty by design and `manifestImportStatus` remains withheld. `sourceReady` is only D1-source readiness, not DO seed authorisation. Overall production release remains 39% blocked.
- Checklist updated in commit `b3de735305815f015cc8a40ab0ddc8c8f4ac772d`. PR #1675 remains draft/open/unmerged/undeployed. No production resources, migrations, fence activation, Worker deployment, heartbeat or public action used; no paid resources or Barry Onions resources touched.
## 2027-01-01T23:27:00Z UTC — fixture-only snapshot staging and exact readback added

- The existing `src/activity-control/d1-activity-snapshot-import.js` now provides a fixture-only resumable staging store for the verified eight-section snapshot. It pins a manifest to the original fingerprint, hashes every page, rejects conflicting retries, enforces a byte ceiling, and exposes a snapshot only after complete reconstruction and fingerprint verification.
- Exact-head Source CI on code SHA `bb7391930d4e55ebb721cc5f16b2eb7b8cfec873` passed the full 3,268-test suite, one-day AI replay, repeatable production build, deployable-asset manifest, exact prebuilt upload dry-run and isolated D1/KV/DO-host dry-runs. All five required workflows passed: Source CI `53215741196`, fast feedback `53215741109`, offline verification `53215741128`, first-pass writing `53215741188`, CPU profile `53215741140`.
- Import-store tests cover complete page inventory, digest/fingerprint readback, byte-ceiling rejection, duplicate/conflicting pages, UTC-day fingerprint conflict, tamper, and crash-before/after-commit replay. Storage is explicitly fixture-only; this does not seed or activate the live Durable Object.
- Job 7 remains **40% offline**. This adds the staging/readback side of the handoff, but the actual DO `seedDay` import, durable fingerprint acknowledgement, exact DO-side readback, durable restart/replay/conflict proof, full heartbeat-count parity, reviewed action-manifest inventory, real public-profile readback and independent account-wide DO grant remain open.
- Overall production release remains **39% — BLOCKED**. PR #1675 is draft/open/unmerged/undeployed. No production resource, migration, fence activation, Worker deployment, heartbeat or public Moltbook action occurred. No paid resource or Barry Onions resource was used.


## 2027-01-01T23:54:00Z UTC — Job 7 fixture handoff complete; exact candidate CI passed

- Exact candidate code SHA: `6f5dbc988250daf9aa0b122173ab8f98689f74e9`. All five required workflows passed: Source CI `53218917936`, fast feedback `53218917891`, offline verification `53218917919`, first-pass writing `53218917896`, isolated CPU profile `53218918004`.
- Source CI passed 3,291 offline tests with 0 failures; the one-day AI replay, exact-commit proof, reproducible production build, deployable asset archive/manifest, exact prebuilt upload dry-run, proof/manifest upload and isolated D1/KV/DO-host dry-runs also passed. No production deployment occurred.
- Added and passed tests for all 48 daily heartbeat slots and rejection of a 49th distinct slot.
- Added and passed an end-to-end fixture-only path: stage a complete eight-section D1 snapshot, verify page digests and reconstruct its fingerprint, build D1-owned seed fields, require a fingerprint-bound explicit-empty manifest inventory and independent fixture grant, atomically import into Activity-Control, and verify exact DO-side acknowledgement/readback after recreating the state machine.
- Existing coordinator/state-machine tests prove pre-commit rollback, post-commit crash recovery, durable restart, exact replay, fingerprint conflict, stored-field tampering and immutable snapshot acknowledgement. The DO budget verifier remains closed in the Worker wrapper; this fixture grant is not production authority.
- Job 7 moves from 40% offline to **50% offline / 0% production**. The complete fixture path is proven. Remaining: production D1 snapshot, real public-profile feed readback, independently verified account-wide DO grant, production fence/target integration and exact production-side readback/restart parity.
- Job 1 is 100% on the exact code SHA above. Overall production release remains **39% — BLOCKED**.
- PR #1675 remains open/draft/unmerged/undeployed. No live Cloudflare resources, D1/KV/DO/AI/Workflow writes, migrations, fence activation, Worker deployment, natural heartbeat or public Moltbook action occurred. No paid resources or Barry Onions resources were used or changed.
- **Next engineering task:** resume the D1→DO handoff audit and production fence requirements, specifically legacy Workflow entrypoints/retries, started-send drain/quarantine, immutable snapshot/import acknowledgement and runtime/action parity. Keep PR #1675 draft. No production integration or deployment without fresh, explicit approval.


## 2027-01-02T00:02:00Z UTC — Job 9 legacy public-send bypass discovered

- Source audit followed the normal heartbeat path into `executeCommunityActionJob`. The older D1-backed follow-agent/thread-participation branch bypasses the `action_submission` marker and calls `communityActions.submit(intent)` directly. The Activity-Control adapter is fail-closed when `claimAction` exists, but D1 storage lacks that method, so this legacy path remains reachable.
- The local fence fixture protects marker-backed submissions only. It cannot stop this direct external POST. This is a genuine gap; Job 9 is corrected from **90% offline to 65% offline / 0% production** rather than carrying forward an invalid completion claim.
- Audit saved at `docs/evidence/2027-01-02-legacy-public-action-send-path-audit.md`.
- Required fix: move follow-agent/thread-participation through the durable prepared→started→receipt→readback lifecycle (or fail closed until shared claim integration), then add actual D1 repository/fence regression coverage. Started-before-fence sends remain GET/readback-only; uncertain sends are quarantined, never replayed.
- No production resources, migration, fence activation, Worker deployment, heartbeat or public action used. PR #1675 remains draft and undeployed.


## 2027-01-02T00:11:00Z UTC — Job 9 community sender now requires durable submission markers; CI pending

- Current candidate code SHA: `4c146926cc64e1a338b262ffb0b692a10950223a`. Last fully green code SHA remains `6f5dbc988250daf9aa0b122173ab8f98689f74e9`. The current candidate has no returned GitHub Actions run or combined status yet; do not claim tests pass.
- The D1 community executor now requires `savePublicActionPreparation`, `beginPublicActionSubmission`, `savePublicActionSubmissionReceipt` and `completePublicActionSubmissionReadback`. Preparation is bound to the community reservation and occurs before job→running; atomic start occurs after job→running; community POST is reached only when start returns exactly `started`.
- Transport receipt is bounded through `createPublicActionSubmissionReceipt`. Definitive visible/not-visible readback closes the marker only after the outcome is persisted. Uncertain outcomes remain open for GET-only recovery. Missing marker authority returns safe-work-pending/held with zero public writes.
- D1 preparation now accepts queued or running jobs; begin remains running-only. The local fixture legacy-community trigger permits a running transition only when an action_submission marker already exists for that job. The one-way fence still blocks prepared→started after activation. Added fixture coverage for marker-backed vs unmarked community job starts.
- Updated unit/application test doubles and added missing-start fail-closed coverage. Audit note: `docs/evidence/2027-01-02-community-action-submission-marker-integration.md`.
- Job 9 remains **65% offline / 0% production** until exact-head tests prove the implementation. Job 1 is **90%** pending exact-head CI/build; overall release remains **39% — BLOCKED**.
- PR #1675 remains draft/open/unmerged/undeployed. No live Cloudflare resources, production migration/fence, Worker deployment, heartbeat, public Moltbook action, paid resource or Barry Onions resource was touched.
- **Next:** obtain exact-head Source CI and fast feedback for the current candidate; fix any failures, then audit every community sender and retry path, including vote POST, and add any newly discovered work to the 14-job master list. Keep the PR draft.


## 2027-01-02T00:21:00Z UTC — community retries now have separate durable intent identities

- Current candidate SHA: `47157fed0a541f30c43ee0ee47f5ee53ab2bb8f8`; last fully green SHA remains `6f5dbc988250daf9aa0b122173ab8f98689f74e9`.
- Community follow/thread attempts now use unique intent IDs and idempotency keys per attempt. The job stores `communityActionIntentId`, `communityReservationKey` and `communityAttemptNumber`; confirmed no-send retry increments the attempt number and clears the previous pointer without overwriting old action-intent, submission-marker or outcome records.
- Readback-only recovery loads the saved current intent ID, with a legacy fallback to the original job ID when older jobs lack the pointer.
- Added D1 runtime retry regression coverage. Added explicit cost bound 4 reads / 2 writes for `heartbeat-public-action-community-submission-start-write`, which previously had no policy entry and caused the atomic start to fail closed.
- Previous head `b14e1be...` CPU profile passed 154/155 tests; the remaining failure was legacy readback-only recovery without the saved intent pointer. Fixed in current candidate. Source CI on previous head was cancelled during the branch advance; current SHA has not yet returned exact-head workflow evidence.
- Job 9 remains 65% offline / 0% production; Job 1 90%; overall release 39% blocked. No production action/resource used.
- Next: validate the new exact candidate, fix any remaining failures, then rerun the sender/Workflow bypass audit. Keep PR #1675 draft.


## 2027-01-02T00:23:00Z UTC — regression fixes after 15 fast-feedback and one CPU-profile failure

- Current candidate code SHA: `b4d18454816bcd39b1d0a748758e8fd6ffacba06`; last fully green code SHA remains `6f5dbc988250daf9aa0b122173ab8f98689f74e9`.
- Previous candidate fast feedback: 3,282/3,297 passed, 15 failed. CPU profile: 154/155 passed. Full Source CI was cancelled during branch advancement.
- Fixed the missing marker methods in test adapters, D1 fixtures that prepared thread-participation markers without binding the community reservation, and the missing explicit D1 cost bound for community atomic start (4 reads / 2 writes).
- Community retries now use distinct action-intent IDs and idempotency keys per attempt. Confirmed no-send retry increments attempt number and stores the current intent ID on the job; old records are preserved. Added D1 runtime regression for this.
- Fixed readback-only legacy recovery to load the saved original intent ID when no per-attempt pointer exists.
- Corrected the publication rule: authoritative public visibility is PASS even when the green Verified badge is absent; badge status remains separate metadata. This is required to avoid holding publicly visible comments.
- Current exact-head CI has not yet returned. Job 9 remains 65% offline / 0% production; Job 1 90%; overall release 39% blocked.


## 2027-01-02T00:32:00Z UTC — latest stale-comment visibility regression

- Current branch work corrected a false-positive publication proof: a rendered badge/card on a post page is not enough to prove a comment is visible in its exact thread. The proof now requires an authoritative thread listing, or a profile listing with explicit parent-relation confirmation.
- The previous CPU-profile run 53223130798 exposed this issue in the existing page-only badge regression. The source correction is committed but exact-head CI has not yet confirmed it.
- Current source-fix commit: ecce4bf957479d81a325bb24044d308c79eab832. Evidence note is in docs/evidence/2027-01-02-legacy-public-action-send-path-audit.md.
- Job 9 remains 65% offline / 0% production; Job 1 remains 90%; overall release remains 39% blocked. Do not increase percentages until exact-head checks pass.
- Next: confirm fresh exact-head Source CI, CPU profile and fast feedback; inspect failures, then continue complete direct-sender/Workflow bypass and fence migration proof. PR #1675 remains draft and undeployed.
- No live Cloudflare resources, production D1/KV/DO/AI/Workflow, heartbeats or Moltbook actions were used.


## 2027-01-02T00:33:00Z UTC — public-card visibility policy clarification

- The strict-thread-only source change from 00:31 was superseded. Exact rendered public target-post comment-card evidence is accepted as publication visibility when the expected comment ID, author and content have been matched by the platform readback. It does not claim a green Verified badge.
- Exact thread listing or a confirmed profile-parent relation also remains valid. Badge status is separate metadata; no badge is required for publication PASS.
- Regression coverage now asserts that page-card-only positive visibility settles the community reservation and completes the job without any POST during stale recovery.
- Source-policy correction: 4c8687c0a8b1ac4944aa551ea93e5a947ee43f80. Evidence detail is in docs/evidence/2027-01-02-legacy-public-action-send-path-audit.md.
- Exact-head CI remains pending. Job 9 remains 65% offline / 0% production; Job 1 90%; overall release 39% blocked. No production resources or public actions used.


## 2027-01-02T00:47:15Z UTC — Job 9 POST-path audit checkpoint

- Candidate SHA before this documentation checkpoint: `210cf52f3771749cb304f419d47e8e7086ee45b8`.
- Confirmed the two platform HTTP POST implementations reviewed are guarded by durable marker lifecycles: community executor requires prepared + started before `communityActions.submit`; heartbeat/Cron and Workflow paths use `submitPublicActionWorkUnit`, which requires the same durable preparation/start methods and returns GET-only recovery on an already-started marker.
- D1 fence fixture regression blocks legacy unmarked community running transitions, readback-label bypass, same-update key stripping and already-running insertion. Marker-backed prepared→started is also blocked after fence activation; terminal GET-only updates remain permitted. Actual D1 repository/executor test proves the post-fence marker-backed community executor makes zero external submissions.
- First-pass writing, offline verification, fast feedback and offline CPU profile passed on candidate SHA `210cf52f3771749cb304f419d47e8e7086ee45b8`. Source CI run `53224821467` was queued/running; no full exact-head CI pass claimed.
- Audit detail appended to `docs/evidence/2027-01-02-legacy-public-action-send-path-audit.md`; master tracker refreshed at the same checkpoint. Job 9 stays **65% offline / 0% production**; Job 1 90%; overall release 39% blocked.
- Next: wait for Source CI on the exact code head, inspect result/logs. If green, continue migration/fence parity and started-send drain evidence. Keep PR #1675 draft/open/unmerged/undeployed. No production resources, migrations, public Moltbook actions or Barry Onions resources were used.


## 2027-01-02T00:50:00Z UTC — follow-agent D1 fence regression added; audit corrected

- Latest PR head at this checkpoint: `91d5f64a8d5c52468735035d4ccaf84dd718ae27`; PR #1675 remains open, draft, unmerged and undeployed.
- Added an actual-D1 repository/fence regression for `follow-agent` in `tests/persistence/d1-heartbeat-repository.test.js`. It persists the job and immutable attempt intent, activates the local one-way fence fixture, invokes the real executor, and asserts held-before-submit, zero public writes, zero external submit calls and no submission marker. Existing actual-D1 thread-participation regression remains.
- Corrected the Job 9 evidence document: the earlier suspected unmarked D1 community path was superseded by durable prepared→started markers. D1 executor requires durable preparation and an atomic started result before POST. Heartbeat/Cron and Workflow submission paths use the shared guarded submission work unit. The separate DO/Activity-Control adapter still fails closed until atomic claim integration.
- The new follow-agent test has not yet passed exact-head CI. Previous exact-head checks on older SHA `210cf52f3771749cb304f419d47e8e7086ee45b8` passed first-pass writing, offline verification, fast feedback and CPU profile; Source CI was cancelled during candidate advancement, not a test failure. No all-five pass is claimed for the current head.
- Tracker: Job 9 remains **65% offline / 0% production**; Job 1 **90%**; overall production release **39% — BLOCKED**. No percentage increased from fixture-only work.
- Next: inspect fresh workflow runs for the latest PR head, confirm the follow-agent test, complete Source CI and all five checks; then continue the all-entrypoint/Workflow audit, production fence migration design, immutable started-send drain and D1→DO parity.
- No production D1/KV/DO/AI/Workflow operation, migration, fence activation, binding, seed, deployment, heartbeat, public action, paid resource or Barry Onions resource was used.


## 2027-01-02T00:54:26Z UTC — Job 9 follow-agent fence proof passed

- Candidate code commit: `4fd3015eb92a64ae1f8c7b7c40e6f7dbd145653e`; latest documentation checkpoint is being appended after this code commit.
- Actual-D1 repository/executor fence regression now covers both follow-agent and thread-participation. Each case activates the fixture fence and asserts the executor is held before external submit, with zero public writes and no submission marker.
- Four candidate checks passed on the exact code commit: first-pass writing, offline verification, fast PR feedback and isolated CPU profile. Fast feedback ran the full offline suite: **3,299 passed, 0 failed**.
- Source CI run `53225364897` was cancelled before release build/proof completion. It is not a test failure, but is not a pass. Job 1 remains 90%; overall release remains 39% blocked.
- Job 9 advances **65% → 70% offline / 0% production** because both legacy community action kinds now have actual-D1 fence regressions passing the full offline suite. Remaining: production fence migration and separately approved activation, deployed old Worker/Workflow inventory, pre-fence started-send immutable drain/quarantine, and production target parity.
- Updated the master dashboard and evidence note. PR #1675 remains draft/open/unmerged/undeployed. No live Cloudflare resources, migration, heartbeat, AI inference, public Moltbook action, paid resource or Barry Onions resource was used.
- Next: investigate why Source CI attempts are being cancelled during PR progression; obtain a completed Source CI build/proof run without changing production. Then continue production migration design and started-send drain evidence.


---

## 2027-01-02T00:57:00Z UTC — exact-head CI green; Job 1 complete; resume Job 9

- PR #1675 exact tested head: `fb9f184ce166ac57bc934c9f3df0dafa5d559eff`. All five required workflows passed: Source CI `53225937570`; fast PR feedback `53225937588`; offline verification `53225937618`; first-pass writing `53225937635`; isolated CPU profile `53225937589`.
- Source CI passed full offline suite, one-day AI Neuron replay, exact-SHA proof, reproducible production build, deployable-asset hash/archive, exact prebuilt upload dry-run, proof/manifest upload and isolated D1/KV/DO-host dry-runs.
- Actual-D1 follow-agent and thread-participation fence regressions passed. Job 9 advances to **70% offline / 0% production**. Its two explicit community POST routes are guarded in the current candidate source, but the deployed old Worker/Workflow version inventory, production fence migration, pre-fence started-send drain/quarantine, immutable production snapshot/import acknowledgement and target parity remain open.
- Job 1 advances to **100%**. Overall production release remains **39% — BLOCKED**; offline CI/build proof does not close production blockers.
- Documentation reconciliation commits: dashboard `72b87b2834e67acaf726ccd63f29bb1ad0b26e74`; public-action audit `cbdc99be680060f8915807d891722a3454c87953`. PR remains draft/open/unmerged/undeployed.
- No production D1/KV/DO/AI/Workflow operation, migration, binding, Worker deployment, heartbeat, public Moltbook action, paid resource or Barry Onions resource was changed.
- Next: continue Job 9 by mapping every currently deployed Worker/Workflow entrypoint and retry path to the guarded call sites; then specify the one-way production fence migration and pre-fence started-send reconciliation. Keep the PR draft and production untouched.


## 2027-01-02T00:59:00Z UTC — Job 15 migration source lineage reconciliation

- Identified that candidate branch migration 0010/0011 definitions differed from canonical `main` versions even though prior read-only evidence records production migration ledger IDs 1–13 applied.
- Restored exact canonical `main` contents for `0010_d1_recovery_path_indexes.sql`, `0011_pending_action_submission_order_index.sql`, `0012_research_scan_cursors_and_generations.sql` and `0013_rusty_terminal_job_updated_index.sql`. Existing migrations 0001–0009 remain unchanged. No migration was executed or applied.
- Added Job 15 to the dashboard: migration source lineage reconciliation, **100% offline / 0% production change** after exact file-content verification. New authority-fence migration must be numbered after 0013 and remains separate under Job 9.
- Previous exact head `fb9f184ce166ac57bc934c9f3df0dafa5d559eff` passed all five required workflows: Source CI `53225937570`, fast feedback `53225937588`, offline verification `53225937618`, first-pass writing `53225937635`, CPU profile `53225937589`. Source CI passed 3,299/3,299 tests, one-day AI replay, exact-SHA proof, reproducible build and isolated dry-runs; artifact retained.
- Source alignment changes the candidate SHA, so Job 1 is **90%** pending all five checks on the new exact head. Job 9 remains 70% offline / 0% production; overall release remains 39% blocked. PR #1675 remains draft/open/unmerged/undeployed.
- No production resource, migration, fence activation, binding, seed, deployment, heartbeat, public action, paid resource or Barry Onions resource was used.


---

## 2027-01-02T01:02:00Z UTC — migration lineage job closed; exact-head CI green

- New Job 15 was added because candidate migrations 0010–0013 did not match canonical production-applied source history. Candidate files now match the main branch blobs exactly: 0010 `dccb85ea0dc0a33b87e2302dfb4c29a990b40a3f`, 0011 `ab8188ff7a1c94e1c1c042e5da0444473d2d923a`, 0012 `70b27786d4cef55c77d436bf4f7a4347fba162c9`, 0013 `510d0639d306983a2a4daec706bfd81016bb4161`. The compare shows 0001–0009 unchanged in this reconciliation. No migration was executed.
- Exact PR head `5d838a48bcf8eb74bdeb7098d56d95d6b0664fd5` passed all five workflows: Source CI `53226443294`, fast feedback `53226443236`, offline verification `53226443275`, first-pass writing `53226443304`, offline CPU profile `53226443260`.
- Source CI passed 3,299 tests with 0 failures, one-day AI replay, exact-SHA proof, reproducible production build, deployable-asset hash/archive, exact prebuilt upload dry-run, proof/manifest upload and isolated D1/KV/DO-host dry-runs.
- Job 15: **100% offline / 0% production change**. Job 1: **100%** on exact PR head above. Job 9 remains **70% offline / 0% production**. Overall production release remains **39% — BLOCKED**.
- PR #1675 remains draft/open/unmerged/undeployed. No production migration, D1/KV/DO/AI/Workflow operation, binding, Worker deployment, heartbeat, public Moltbook action or Barry Onions resource was changed.
- Next: continue Job 9 cutover proof. The current source config and entrypoints are mapped; still missing are the deployed Worker-version/config inventory, existing Workflow instance inventory, immutable started-send drain/quarantine, production fence migration review and target D1→DO parity. Keep production untouched pending separate explicit authorisation.


---

## 2027-01-02T01:03:00Z UTC — Job 9 fence review specification completed offline

- Added design-only `docs/evidence/2027-01-02-proposed-production-fence-migration-review.md`. It defines the one-way production fence requirements, permitted terminal GET/readback transitions, cutover preconditions and offline test matrix. No production migration file was created or applied.
- Current source-level Worker/Workflow entrypoints and both POST transport routes are mapped. The repo config declares one Cron schedule and the `RustyResearchWorkflow` class; the scheduled direct fallback remains in source when the Workflow-required flag is false. Deployed Worker versions/configuration and current Workflow instances are not proven by repo source.
- Job 9 advances to **75% offline / 0% production**. Job 15 is **100% offline / 0% production change**. Job 1 is **100%** on code head `5d838a48bcf8eb74bdeb7098d56d95d6b0664fd5`, with all five workflows passed and 3,299 offline tests.
- Overall production release remains **39% — BLOCKED**. Remaining Job 9: separately authorised deployed Worker/Workflow inventory; final production fence migration review/implementation and offline tests; immutable started-send drain/quarantine; production D1→DO import acknowledgement, restart/readback and parity.
- PR #1675 remains draft/open/unmerged/undeployed. No production D1/KV/DO/AI/Workflow operation, migration, fence activation, binding, deployment, heartbeat, public Moltbook action or Barry Onions resource was used or changed.
- Next: complete the offline fence-trigger test matrix against the actual D1 fixture and review migration atomicity/trigger coverage. Do not create or apply the production migration until deployed old-version inventory and started-send reconciliation are evidenced and separately authorised.


---

## 2027-01-02T01:10:00Z UTC — Job 9 proposed fence SQL and exact-head CI checkpoint

- Current PR #1675 head: `8ae465fbbcac0702dc597c8bd656f7d7c9f1865b`; branch remains `feat/d1-query-cost-observability-20261231`, open/draft/unmerged/undeployed.
- Worker/Workflow source entrypoint and legacy fallback map recorded in `docs/evidence/2027-01-02-legacy-public-action-send-path-audit.md`. Current production config requires the durable Workflow, but direct scheduled fallback remains in source when the flag is false. The archived RustyCoordination DO returns 410/no-op; no public HTTP trigger is exported.
- Proposed fence SQL is stored only in `docs/evidence/proposed-0014_public_action_authority_fence.sql`, outside `migrations/`. It creates dormant triggers and does not insert/activate the singleton. The temporary `migrations/0014...` source file was removed; no production migration was created or applied.
- Actual-D1 tests now apply the proposed SQL draft directly. They cover submission insert/start denial, record_type alias conversion, immutable SQL identity/ownership fields, receipt object/timestamp requirements, matching action_outcome before terminal readback, no-send prepared closure, legacy community job start denial, and actual repository/executor follow-agent + thread-participation denial.
- Review found a remaining design dependency: the legacy-community trigger allows job-running when any linked prepared marker exists because current D1 repository order is job-running then prepared→started. An older deployed version that creates a prepared marker but skips beginPublicActionSubmission may bypass the trigger. Before activation, either drain all such versions/instances or redesign the ordering so the DB can require a started marker atomically. This is documented as an explicit blocker.
- Job 9 remains **75% offline / 0% production**. Job 15 remains **100% offline / 0% production change**. Overall production release remains **39% — BLOCKED**.
- Previous exact head `5d838a48bcf8eb74bdeb7098d56d95d6b0664fd5` passed all five workflows. Intermediate head `805d974f6fcb2855034c378f0695d6eff9532fdb`: fast feedback `53226970474`, offline verification `53226970533`, first-pass writing `53226970459`, CPU profile `53226970515` passed; Source CI `53226970523` was cancelled before completion. Current PR head has no exact-head run set, so Job 1 is **90%**.
- No production D1/KV/DO/AI/Workflow read/write, migration, fence activation, binding, seed, Worker deployment, heartbeat, public Moltbook action, paid resource or Barry Onions resource was used or changed.
- Next: complete the proposed trigger matrix and resolve the prepared-marker legacy bypass; then obtain all five checks on the exact current candidate head. Keep PR draft and production untouched.


---

## 2027-01-02T01:12:00Z UTC — duplicate migration lineage corrected; test guard added

- Current PR #1675 head at this checkpoint: `3e0fda9fbd2ca067536252bd08441ae5eceba778`. PR remains open/draft/unmerged/undeployed.
- Found and retired duplicate active migration files `0010_pending_action_submissions_index.sql` and `0011_recoverable_held_jobs_due_index.sql`. Their history/replacement is registered in `docs/evidence/2027-01-02-retired-duplicate-migration-candidates.md`; contents remain in Git history.
- `tests/helpers/d1.js` now applies canonical migration files 0010–0013. Candidate and `main` blob SHAs match exactly for all four canonical files. Added `tests/persistence/migration-source-lineage.test.js` to guard unique IDs, canonical filenames, canonical helper paths and no unapproved 0014.
- Job 15 remains **100% offline / 0% production change**. No migration ran. Job 1 is **90%** until current exact-head checks return. Job 9 remains **75% offline / 0% production**; the evidence-only fence SQL draft and its actual-D1 tests remain outside `migrations/`.
- Current unresolved fence risk: a legacy community job can enter `running` when any linked prepared marker exists because current repository order requires job-running before prepared→started. Older deployed code that bypasses `beginPublicActionSubmission()` must be drained, or the order must be redesigned before activation.
- Overall release remains **39% — BLOCKED**. No live D1 query, production migration, fence activation, binding, seed, Worker deployment, heartbeat, public action or Barry Onions resource was used or changed.
- Next: complete current exact-head CI and the prepared-marker legacy bypass design review. Keep PR draft and production untouched.


---

## 2027-01-02T01:16:00Z UTC — generic public-action D1 fence draft

- Current PR #1675 head: `83d07f534ee7ce0899b690b7f30add154a4ec871`. PR remains open/draft/unmerged/undeployed.
- Evidence-only fence SQL now blocks insert or transition into `running` for all five public-action job kinds (`post`, `ordinary-comment`, `notification-reply`, `follow-agent`, `thread-participation`) after activation, even if an old sender omits submission markers or a prepared marker exists. Both old and new job-kind payload values are checked. Same-state progress on jobs already running before activation remains allowed for drain/readback evidence; all active instances and started sends must be drained/quarantined before activation.
- `executeCommunityActionJob` catches the fence error, persists a held state and returns zero public writes. Actual-D1 tests cover marker-backed community starts, no-marker post/comment/reply starts, reservation-key stripping, reason spoofing, running-job inserts, same-state pre-fence progress and GET-only terminal updates.
- The prepared-marker bypass is now closed in the proposed draft. Job 9 remains **75% offline / 0% production** until exact-head test proof and remaining migration/rollback/billing/deployed-inventory evidence. Job 15 remains **100% offline / 0% production change**; duplicate migration IDs are retired, helper applies canonical 0010–0013, blob SHAs match `main`, and a regression test guards unique IDs. Job 1 remains **90%** until current exact-head CI/build proof.
- The proposed fence SQL remains under `docs/evidence/`, not `migrations/`; no production migration or fence activation occurred. No live D1 query/write, binding, seed, Worker deployment, heartbeat, public action, paid resource or Barry Onions resource was used.
- Next: complete current exact-head CI, then finish trigger/alias/rollback/billing review and production old-Worker/Workflow drain evidence. Keep PR draft and production untouched.


---

## 2027-01-02T01:18:00Z UTC — generic public-action fence and relabel guard

- Current PR #1675 head: `4b03498682f105ef91845fd532f8bd54c0f8f9b6`. PR remains open/draft/unmerged/undeployed.
- Evidence-only fence draft blocks insert/transition into `running` for all five public-action job kinds after activation, whether markers are present or not. It also blocks an already-running non-public job being relabelled into a public-action kind while remaining running, with null-safe old/new kind checks.
- Actual-D1 tests cover marker-backed community starts, unmarked post/comment/reply starts, key stripping, reason spoofing, running-job insert, discovery→post relabel, same-state progress for pre-fence running jobs and GET-only terminal recovery. `executeCommunityActionJob` catches the fence error, persists held state and returns zero public writes.
- Job 9 remains **75% offline / 0% production** until exact-head CI validates the latest source/test changes and the remaining full trigger/rollback/billing/cutover proof is complete. Job 15 remains **100% offline / 0% production change**; canonical migrations 0010–0013 match `main`, helper uses them, and the unique-ID regression is added. Job 1 remains **90%** until current exact-head CI/build proof.
- The proposed fence SQL remains under `docs/evidence/`, not `migrations/`; no production migration or activation. No live D1, Worker, heartbeat, public action or Barry Onions resource was used.
- Next: complete exact-head CI, then close the remaining trigger/rollback/billing matrix and separately authorised deployed Worker/Workflow drain and snapshot/import parity evidence. Keep PR draft and production untouched.


---

## 2027-01-02T01:19:00Z UTC — latest exact candidate checkpoint

- Current PR #1675 head: `403ab6c5acf49fa9b6abf22a01881693cacaaacd`. No workflow runs have been returned for this exact SHA. Last fully green exact SHA remains `5d838a48bcf8eb74bdeb7098d56d95d6b0664fd5`.
- The current fence draft blocks all five public-action job kinds from entering running, regardless of marker presence, and blocks relabelling a running non-public job into a public-action kind. Executor fails closed to held/zero-public-write. Actual-D1 tests cover those paths. Job 9 remains 75% offline / 0% production pending exact-head CI and remaining full review.
- Job 15 remains 100% offline / 0% production change: unique migration IDs, canonical 0010–0013 blob matches, canonical D1 helper, and a source-lineage regression test.
- Job 1 remains 90%; overall release remains 39% blocked. No production resources, migration, fence activation, deployment, heartbeat, public action or Barry Onions resource used or changed.
- Next: obtain all required checks on the current exact head, then complete the remaining trigger rollback/billing matrix and production cutover prerequisites. Keep PR draft and production untouched.


## 2027-01-02T01:26:00Z UTC — exact-head CI green; Job 9 fence regressions corrected

- Current PR #1675 head: `28ad177b2eab3e2b5be49eb46b5c9b4ae839c927`; PR remains draft/open/unmerged/undeployed.
- All five required exact-head workflows passed: Source CI `53228992403`, fast PR feedback `53228992368`, offline verification `53228992369`, first-pass writing `53228992388`, offline CPU profile `53228992411`.
- Source CI full suite: 3,302/3,302 passed. One-day AI workload replay, exact-SHA proof generation, reproducible production build, deployable-asset hash/archive, exact prebuilt upload dry-run, proof/manifest upload, isolated D1/KV/DO-host dry-runs passed. Retained artifact `rusty-production-candidate-28ad177b2eab3e2b5be49eb46b5c9b4ae839c927` (3,164,826 bytes).
- Fast lane initially exposed three failures: stale repository test expected post-fence queued→running to succeed, and both actual-D1 community executor tests expected the wrong preparation-denied reason. The fence now blocks job start before marker preparation, the executor recognises both fence error families and returns held with `public-action-authority-fenced`, zero public writes and no marker. The application test expects that explicit reason. All tests pass on the exact current head.
- Job 1 is **100%**. Job 9 is **80% offline / 0% production**. Job 15 is **100% offline / 0% production change**. Overall release remains **39% — BLOCKED**. The next Job 9 slice is full trigger/SQL alias/rollback/billing validation, followed by separately authorised deployed Worker/Workflow inventory, pre-fence started-send drain/quarantine and D1→DO target parity.
- No live production resource, migration, fence activation, binding, seed, deployment, heartbeat, public action, paid resource or Barry Onions resource was used.


## 2027-01-02T01:31:00Z UTC — fence test fixture ordering fix

- Current exact head `fabe92d24cfa6f9c6bd3ab15ba388d8c11487000` Source CI: 3,303/3,304 passed. Failure was test setup: the new accepted-outcome prepared marker was inserted after fence activation, so the correct submission-insert trigger blocked it before the intended transition assertion.
- Moved the test marker and accepted transport outcome setup before fence activation. The test still asserts the prepared marker cannot be closed as a no-send readback when the durable outcome says transport was accepted. No trigger is weakened.
- Previous green head `28ad177b2eab3e2b5be49eb46b5c9b4ae839c927` had all five workflows green. Current head has offline verification, CPU profile and first-pass writing green; Source CI failed one test; fast feedback was still running at last check. Rerun all five on the new correction before Job 1 is 100%.
- Job 9 remains 80% offline / 0% production; Job 15 100% offline / 0% production change; overall release 39% blocked. PR #1675 remains draft/open/unmerged/undeployed.
- No production resource, migration, fence activation, binding, seed, deployment, heartbeat, public action or Barry Onions resource was used.


## 2027-01-02T01:34:00Z UTC — exact-head validation and fence matrix progress

- Current PR #1675 head `2b1f9d6f52a6708194aa913dd403071aac74a872`; PR remains draft/open/unmerged/undeployed.
- All five exact-head workflows passed: Source CI `53229885725`, fast feedback `53229885747`, offline verification `53229885768`, first-pass writing `53229885780`, offline CPU profile `53229885826`.
- Source CI passed 3,304/3,304 tests, one-day AI replay, exact-SHA proof, reproducible production build, deployable-asset hash/archive, exact prebuilt upload dry-run, proof/manifest upload and isolated D1/KV/DO-host dry-runs. Artifact `rusty-production-candidate-2b1f9d6f52a6708194aa913dd403071aac74a872` retained (3,164,825 bytes).
- Offline fence test matrix now passes REPLACE/UPSERT alias attempts and rollback of the proposed schema/triggers after a forced constraint failure. Prepared→readback no-send closure now requires the matching outcome transport field to be `not-sent` or `disabled`; an accepted outcome cannot be misrepresented as no-send.
- Job 1 is **100%**. Job 9 is **85% offline / 0% production**. Job 15 is **100% offline / 0% production change**. Overall release remains **39% — BLOCKED**.
- Next Job 9 work: action_outcome append-only provenance and D1 trigger billing attribution, then separately authorised deployed Worker/Workflow inventory, started-send drain/quarantine and D1→DO target parity. No production operation occurred.


## 2027-01-02T01:39:00Z UTC — outcome provenance protected; exact-head checks green

- Current PR #1675 head `1931b07f6af6c0b4a4cc918316023ef38eb10c16`; PR remains draft/open/unmerged/undeployed.
- All five required exact-head workflows passed: Source CI `53230407635`, fast feedback `53230407611`, offline verification `53230407627`, first-pass writing `53230407640`, offline CPU profile `53230407598`.
- Source CI passed 3,305/3,305 tests, one-day AI replay, exact-SHA proof, reproducible production build, deployable-asset hash/archive, exact prebuilt upload dry-run, proof/manifest upload and isolated D1/KV/DO-host dry-runs. Artifact `rusty-production-candidate-1931b07f6af6c0b4a4cc918316023ef38eb10c16` retained (3,164,829 bytes).
- Proposed fence protects `action_outcome`: inserts require a matching pre-fence submission; prepared markers accept only explicit not-sent/disabled outcomes; updates must append exactly one history entry, preserve previous entries and keep top-level fields equal to the appended entry; delete and replacement are blocked. Tests cover valid append, top-level rewrite, history tampering, delete, replacement and orphan outcome insertion.
- Job 1 is **100%**. Job 9 is **90% offline / 0% production**. Job 15 is **100% offline / 0% production change**. Overall release remains **39% — BLOCKED**.
- Next: D1 provider billing attribution, then separately authorised deployed Worker/Workflow inventory, pre-fence started-send drain/quarantine, immutable snapshot/import acknowledgement and D1→DO target parity. Legacy outcome rows without append-only history must be classified and drained/quarantined before activation. No production operation occurred.


## 2027-01-02T01:40:00Z UTC — current PR pointer

- PR #1675 current head `fd5171f4e8211252130f4eac42b1dfedbe027064` is documentation-only. Latest validated code/test head remains `1931b07f6af6c0b4a4cc918316023ef38eb10c16`, with all five workflows green and 3,305/3,305 tests passing.
- Job 1 100%; Job 9 90% offline / 0% production; Job 15 100% offline / 0% production change; overall release 39% blocked. No production resources changed.


## 2027-01-02T01:42:00Z UTC — Job 10 atomic Activity-Control gap mapped

- RustyActivityControlStateMachine.claimAction() already uses one SQLite transaction for heartbeat lease ownership, seeded day/grant, daily and per-heartbeat caps, profile pacing, global spacing and action start; thread reservation start is included and read back inside the same transaction.
- But reserveCommunityAction() is separate and does not check heartbeat lease; submissionProtocol.prepare() and .apply() each use separate transactions; wrapper methods are exposed independently; action claim does not atomically transition submission prepared→started. Thread reservation linkage is stronger than ordinary-comment/notification-reply linkage.
- Production config has no Activity-Control DO binding; Worker exports only retired RustyCoordination, while src/activity-control/index.js is a plain class with default 404 and is not wired into runtime-factory.js. Budget verifier is hard-coded false, so seedDay cannot pass. No binding or seed was added.
- Job 10 stays 20% until a single transaction atomically verifies lease/caps/owner, consumes reservation, claims action, writes submission send permit and transitions prepared→started. Add crash/replay and legacy-bypass tests; keep production binding absent and verifier closed.
- Job 9 remains 90% offline / 0% production; Job 1 100%; Job 15 100% offline / 0% production change; overall release 39% blocked.


## 2027-01-02T01:47:00Z UTC — transaction-internal submission primitive green

- Current PR #1675 head `865a3d5aed03bb9f5fdf6578adff9dbd28e5269e`; PR remains draft/open/unmerged/undeployed.
- All five exact-head workflows passed: Source CI `53231314859`, fast feedback `53231314776`, offline verification `53231314769`, first-pass writing `53231314761`, offline CPU profile `53231314824`.
- Source CI passed 3,306/3,306 tests, one-day AI replay, exact-SHA proof, reproducible production build, deployable-asset hash/archive, exact prebuilt upload dry-run, proof/manifest upload and isolated D1/KV/DO-host dry-runs. Artifact `rusty-production-candidate-865a3d5aed03bb9f5fdf6578adff9dbd28e5269e` retained (3,164,828 bytes).
- Submission store now exposes transaction-internal read/apply primitives and its public methods delegate to them. Test proves the prepared→started write rolls back with an outer transaction crash and exact replay returns no second POST permit.
- Job 10 is **25%**. The combined atomic claim remains to be implemented. Job 9 90% offline / 0% production; Job 1 100%; Job 15 100% offline / 0% production change; overall release 39% blocked.
