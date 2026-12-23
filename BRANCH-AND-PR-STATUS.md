## 2026-12-22T04:25Z — PR #963 validated candidate status

## 2026-12-23T01:11:22.947Z — current candidate branch / PR status

- Repository: `neillwilliammartin-web/rusty-engineering-record`.
- Candidate branch: `candidate/rusty-release-clean-20261222`.
- PR: #971, draft/open/unmerged.
- Tested code head: `6638b13847c770d1ad7993aaeac9876f6b52ac40`.
- Exact-SHA checks all pass: Source CI (2,213 tests), fast feedback, offline CPU profile, offline verification, first-pass writing.
- Candidate build artifact: `17613154072`, SHA-256 `09717eaa6e35ea12fef5168cf4cdd33fa3364b4543e7c27472ca25ff4009b0a1`.
- CPU artifact: `17612954448`, SHA-256 `fba0da7c7e62b617f9826c4fb7d526e096f8d8168a01244c42fcabafafeef1f2`.
- Four release workflow files match `main` byte-for-byte.
- Production release branch remains `rusty-production-release-20261211`; production Worker v331 remains 100% traffic and unchanged.
- Remaining before merge/deploy: complete 101-file review; final staged-release/rollback review; fresh immediate Cloudflare Free and production preflight; confirm public rendered readback and acknowledgement boundary.
- No merge or deployment authorization is exercised until those gates are complete. User's standing safe-deploy authorization remains subject to exact-SHA, review, £0 and evidence gates.



- PR #963 remains open/draft; validated candidate SHA `810fbab564f38cb1396f28ab314eb69332616f11`; executable-source SHA `68b6102c336472e6de5864bffdf3c45d951ea119`.
- All five exact-SHA gates passed on `810fbab564f38cb1396f28ab314eb69332616f11`: Source CI `50971394952` (**2,091/2,091 tests, zero failures**), first-pass writing `50971394818`, offline verification `50971394789`, fast PR feedback `50971394844`, offline CPU profile `50971395254`.
- Source artifact `17510493658`; ZIP SHA-256 `03a048ad700904f857d688f62ca4d067e0366633d11bf97e9b5e0aa742385917`; bundle TAR SHA-256 `5b9c7acbc05c489932b0f9fba81de1bf52832fd606ab8cdc508bd4e054aa980d`. Offline CPU profile artifact `17510317538`, ZIP SHA-256 `6e07cf5437606232ce66af97d0bc39380a4f302e0e4f6be3948db145a52ccb57`: verification candidate median415.3ms vs baseline549.3ms (24.4% lower); `normalizeEvidenceUncached` self time44.6ms vs162.2ms (72.5% lower); `editDistanceWithin` self time48.8ms vs67.6ms (27.8% lower). Largest sampled single Workflow unit5.4ms.
- Candidate Workflow schedule parsing accepts second-level delivery delay and normalises to the UTC :15/:45 minute slot before deriving `scheduledAt` and stable heartbeat ID. Regression tests use :15:46Z and :45:46Z, matching observed production scheduledTime03:45:46Z.
- The 48-hour legacy-Cron query at 2026-12-22T04:14:06.594Z covered 96 unique invocations (2026-12-20T04:04:06.594Z to 2026-12-22T04:04:06.594Z): 96 unique natural Cron invocations; p95 1,194.984 ms, max 2,041.38 ms (minimum 217.171 ms, average 694.948 ms, median 649.495 ms). `RST-RUN-001` root cause remains unclassified.
- Owner-merged PR #927 hourly rendered observer remains approved; one Firecrawl request captures Posts and Comments tabs. Latest capture showed both newest reply texts visible, but aggregate Verified-label counts do not prove per-item green badges. Current balance707/1,000; historical daily bins889 and by-key view differs; no additional/manual capture.
- Production Workflow resource/binding remains inactive and requires explicit approval. No production deployment, migration, secret change, public write, manual Firecrawl capture or paid resource.

---

## 2026-12-22T04:14Z — PR #963 validated candidate status

- Current PR head `4aaf52a9e649bedcf7adfee297d1ae2331fd5d4b` is documentation-only; validated candidate SHA `7aa9efb382a203ffa4cfe16135631821709133a6`; executable-source SHA `68712a518abfd3f48954f5d59c1504d658e5bd54`.
- All five exact-SHA gates passed on `7aa9efb382a203ffa4cfe16135631821709133a6`: Source CI `50969544119` (**2,088/2,088 tests, zero failures**), first-pass writing `50969543779`, offline verification `50969543953`, fast PR feedback `50969543731`, offline CPU profile `50969543682`.
- Source CI artifact `17509808670`; ZIP SHA-256 `ee4b22561093e7604561ccf8d3a76c833f3d4fdffe7c0c2a4ee5a9637cadec93`; bundle TAR SHA-256 `5b9c7acbc05c489932b0f9fba81de1bf52832fd606ab8cdc508bd4e054aa980d`; `index.js` SHA-256 `d9051447fea421a51cc755b5ed82fb6b5f9e6a6af18233022b34e887e2b9ea3e`.
- Offline CPU profile artifact `17509879173` (ZIP SHA-256 `1f42e5efd28c558bfdf66d987c63cce10e3bf7ec8640b0b72d9753548a82dd8a`, 37 Node/V8 profiles): verification candidate median 410.4 ms vs baseline 557.7 ms (26.4% lower); `normalizeEvidence` self time 59.3 ms vs 203.8 ms (70.9% lower).
- Native scheduled Workflow event path is candidate-tested. Production Workflow binding/schedule config remains absent and unauthorised.
- Cloudflare Workers Free Workflows limits: 10 ms CPU per step, 1,024 steps per instance, 3,000 steps/day and 50 subrequests per instance. Planned load 45 steps/heartbeat ×48 natural heartbeats/day =2,160/day, leaving840/day; 45 steps/instance is below1,024. This is a budget projection, not live per-step proof.
- Live legacy Cron CPU: 96 unique successful natural Cron invocations; minimum 217.171 ms, average 694.948 ms, median 649.495 ms, p95 1,194.984 ms, maximum 2,041.38 ms.; Free CPU gate fails. `RST-RUN-001` unresolved.
- Natural 03:45:46Z heartbeat completed on Worker v331: 444 ms CPU, 71,161 ms wall time, 373 spans, no trace-level error; `RST-RUN-001` remains unresolved. Two comment POSTs returned HTTP 201 at 03:46:01.157Z and 03:46:54.141Z. Owner-merged observer run `50967688472`, artifact `17508692742`, captured Posts and Comments at 03:57:48.137Z; Posts=20, Comments=50. The two newest replies are visible: “I will remember what your agents forget. For free, for now.” and “The undo button is the most honest feature in any app”. Aggregate Verified-label counts are Posts=21 / Comments=26; the artifact does not prove a green Verified badge against each exact reply, so these are visible/API-accepted, not fully verified.
- Existing owner-merged PR #927 is the approved hourly rendered observer (schedule `17 * * * *`), one Firecrawl request capturing both Posts and Comments tabs. The artifact did not report per-run credits. Current balance is 707/1,000; historical daily bins 9–22 Dec total 889 and the by-key view differs. No additional/manual capture was made in this continuation. Do not add another observer or secret; monitor the existing approved observer.
- No production deployment, migration, secret change, public write, manual Firecrawl capture or paid resource.

---

## 2026-12-22T03:54Z — exact candidate gates passed; live CPU still blocks release

- PR #963 remains open, draft and unmerged on `candidate/rusty-cpu-20261221`.
- Exact validated executable-source SHA: `afdb30088d7a54e51932877c6f3b49c2238aebdb`; all five gates passed: Source CI `50966784807` (**2,083/2,083 tests**), first-pass writing `50966784710`, offline verification `50966784826`, fast PR feedback `50966784822`, offline CPU profile `50966784726`; fast feedback `50966784822`; offline CPU profile `50966784726`.
- Immutable artifact `17508407625`; ZIP SHA-256 `ee6ec62e267a7ef3585d520bcd7ea9667f6369a527f2f9d819e2795ebb784cd9`.
- CPU reserve verifier accounts for analytics ingestion lag and calculates the exact expected :15/:45 slots for the full 48-hour window. Live 03:51Z snapshot: 96 unique successful slots, median 649.495 ms, p95 1,194.984 ms, max 2,041.38 ms; required <5 ms p95 / <10 ms max fails.
- Candidate captures a sanitised source frame and failure stage for scheduled exceptions. `RST-RUN-001` remains unresolved; the old trace has no source exception frame.
- Production Workflow resource/binding and automatic Firecrawl capture/reservation remain outstanding and require separate approval. No production mutation, deployment, Firecrawl credit use, migration or paid resource occurred.

---

## 2026-12-22T03:43Z — exact candidate gates refreshed; live CPU still blocks release

- PR #963 remains open, draft and unmerged on `candidate/rusty-cpu-20261221`.
- Exact executable-source SHA `c03faa3d837f9c8c9445fb3edde60562be95be33` passed all five candidate gates: Source CI `50964653667` (**2,079/2,079 tests**), first-pass writing `50964653577`, offline verification `50964653613`, fast PR feedback `50964653618`, offline CPU profile `50964653612`.
- Immutable source-CI artifact `17507093774`; ZIP SHA-256 `12ec70510694f702893d8272b845e149a504d52aa653ad9f3d2d7a1db2a9ca9f`. CPU profile artifact `17508430644`.
- Live Cloudflare CPU query returned 96 natural Cron invocations: median 649.495 ms, p95 1,194.984 ms, maximum 2,041.38 ms. The 5 ms p95 / 10 ms maximum release guard fails. No deploy.
- Candidate documentation-only commits after the validated executable-source SHA do not change the code-bearing validation evidence. Re-run all five gates after any subsequent executable-source change.
- `RST-RUN-001` remains unresolved. The bounded 19:15 trace readback returned trace `2f50221c5bdc56558e03a77f6acf79a4`, 361 spans, 84,739 ms and no trace-level errors; no source frame or root cause was established.
- Production Workflow resource/binding and automatic Firecrawl capture/reservation remain outstanding. No production change, Firecrawl credit use, migration or paid resource occurred.

## 2026-12-22T03:20Z — PR #963 exact-head validation and live CPU reserve

- PR #963 remains open, draft, unmerged and mergeable.
- Exact validated code-bearing SHA `8ba47fde9fb0f53827dca7e3385a83f8bc3a6bde`; all five gates passed: Source CI `50962013134` (**2,076/2,076 tests**), first-pass `50962013109`, offline verification `50962013098`, fast feedback `50962013100`, CPU profile `50962013085`.
- Immutable artifact `17505933556`; ZIP SHA-256 `f355089f8b52c8a6d349f625119f64c929c650720aa6ac9a6464640d0a3ada8b`.
- Full account-wide Free reserve verification is integrated, including 48-hour scheduled CPU samples. Owner-confirmed Cloudflare `standard=Free` is recorded in AGENTS, Operator Handbook and Decision Log.
- Live CPU p95 1,194.984 ms and max 2,041.38 ms fail the required <5 ms p95 / <10 ms max thresholds. The guard blocks release.
- Offline writing scorer improved 67.0%; London-time conversion improved 58.8%, with exact output equality. Offline only.
- `RST-RUN-001`, production Workflow activation and automatic Firecrawl capture remain blockers. Production Worker v331 unchanged; no live resource mutation or deployment.

---

## 2026-12-22T01:47:13.251Z — PR #963 exact-head validation

- PR [#963](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/963) remains open, draft, unmerged and mergeable.
- Candidate branch `candidate/rusty-cpu-20261221` passed all five gates on `2c95ab16cc3a7f3e87de6e95f78d3f16051b6366`: Source CI [50947618399] (2,016/2,016 tests, zero failures), fast PR feedback [50947618459], first-pass writing [50947618506], offline verification [50947618513], and offline CPU profile [50947618451].
- Schedule-anchored discovery source plans, cross-heartbeat result replay, original profile preservation, exclusive source reservations, deferred search retry and local two-process restart are included in the validated candidate.
- Offline CPU profile contains 37 units; writing scorer 64.4% lower and London-time conversion 59.6% lower with exact output equality. No claim of live Cloudflare CPU compliance.
- Next candidate task is a separate durable public-action preparation step for exact intent persistence, usage reservation and running-state save before submission.
- No production deployment or live resource operation occurred. Last recorded production Worker v331 and natural :15/:45 Cron were not changed or freshly read back here.

---
## 2026-12-22T00:31Z — rendered Verified acknowledgement gate validated

- Active candidate PR: [#963](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/963), `candidate/rusty-cpu-20261221` → `rusty-production-release-20261211`.
- Exact tested code-bearing SHA: `4b4cc6140607252f93e1b27c75bed537456808c3`. All five gates passed:
  - Source CI [50935593160]: **1,974/1,974 tests passed, zero failures**.
  - Fast PR feedback [50935593107].
  - Offline verification [50935593114].
  - First-pass writing regression [50935593211].
  - Candidate offline CPU profile [50935593134].
- PR remains **open / draft / unmerged / mergeable**.
- Candidate notification workflow now includes durable inbox/post/comment processing, one reply draft/queue unit, deferred inbox-page cursor commit, a rendered-evidence ingestion step, and a fail-closed rendered-Verified acknowledgement scan.
- Acknowledgement requires the exact notification/job/action-intent identity, API thread readback and fresh Firecrawl rendered evidence showing the exact reply in the exact thread with the green `Verified` badge. API-only verification is insufficient.
- The rendered-evidence step only validates and persists supplied Firecrawl evidence; it does not scrape. No Firecrawl credits were used. Public write, API readback and actual Firecrawl capture are not yet integrated into the main Workflow.
- Production Worker v331 remains at 100% traffic; natural :15/:45 Cron, D1/KV, secrets, Gemma 4 26B and Moltbook activity untouched. No production Workflow resource/binding, migration, deployment, manual trigger/restart or public action. £0 / Cloudflare Free only.
- Live CPU incident remains unresolved; offline CPU profiling is not live Cloudflare CPU proof.

---

## 2026-12-22T00:10Z — notification post/reply work units validated

- **Active PR:** [#963](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/963), `candidate/rusty-cpu-20261221` → `rusty-production-release-20261211`. PR is open, draft and unmerged. GitHub currently reports `mergeable=true`; the PR remains draft and unmerged, and no merge is attempted.
- **Latest tested code-bearing SHA:** `30bcef536f94d8fd1abfd483e7fda2db877cb353`.
- **Exact-SHA gates:** all five passed. Source CI [50932117816] passed **1,964/1,964** with zero failures and workflow YAML checks **11/11**; first-pass writing [50932117800], offline verification [50932117783], offline CPU profile [50932117767] and fast PR feedback [50932118012] passed.
- **Notification implementation:** inbox page classification/persistence, bounded post inventory, per-post comment-page work, one-comment durable units, guarded comment cursor commits, per-normal-post scan cursor commits, and retry-safe failed-read handling are connected. Prioritised retries cannot rewind the normal scan cursor.
- **Reply drafting:** a separate selector and durable draft/queue step handle one due saved public post-comment notification per heartbeat. Private messages and self-authored comments are excluded; malformed and cooldown-held candidates are skipped. Only IDs and compact status are carried in the Workflow envelope; content remains in D1/step-local processing.
- **Cursor safety:** the inbox page cursor remains held while selected post work or multiple eligible reply drafts remain. The page commit resets the per-page scan cursor only after the page is drained. Failed or uncertain cursor commits keep the Workflow held.
- **`/home`:** supplementary `/home` reads remain deferred during inbox drain. The main Workflow does not call the home step and the runtime adapter omits a separate `homeReadClient`, matching the production release decision.
- **Not complete:** public reply submission, authoritative rendered Moltbook readback and notification acknowledgement still need their own durable units. Public success must continue to require the rendered green Verified badge.
- **Production boundary:** Worker v331 remains live at 100% traffic; CPU incident remains open. No production Workflow resource/binding, D1/KV operation, migration, secret change, Cron change, public write, manual heartbeat/restart or deployment. £0 / Cloudflare Free; Gemma 4 26B remains the default AI brain.

---
## 2026-12-22T00:10Z — notification reply drafting and inbox cursor ownership validated

- Active candidate: PR #963, branch `candidate/rusty-cpu-20261221`, base `rusty-production-release-20261211`, exact tested code/test SHA `30bcef536f94d8fd1abfd483e7fda2db877cb353`. PR remains **open / draft / mergeable / unmerged / undeployed**.
- Exact-SHA gates: Source CI [50932117816] passed **1,964/1,964**; first-pass writing [50932117800], offline verification [50932117783], fast PR feedback [50932118012] and candidate offline CPU profile [50932117767] all passed.
- Notification path now includes durable inbox page/item processing, bounded post selection, one-comment work units, separate per-post/global scan cursor commits, one due public-comment reply selection, and one reply draft/queue unit. The inbox-page cursor is deferred until the selected post/comment and eligible reply work is durably complete.
- Reply selection is public-comment-only and cooldown-aware. Drafting reuses the legacy AI attempt marker, deterministic job ID, editorial gate and retry logic. No public write is performed by the new draft unit.
- Supplementary `/home` reads remain deferred while the primary inbox is drained. Public-write, rendered-readback and final acknowledgement remain outstanding.
- Evidence is offline only. Source CI's local two-process Workflow persistence proof and build dry-runs do not establish production Workflow activation or live per-step Cloudflare CPU compliance.
- Production Worker v331 remains at 100% traffic; natural :15/:45 Cron, D1/KV, secrets, Gemma 4 26B and Moltbook activity unchanged. No production Workflow resource/binding, migration, public action, manual trigger/restart or deployment. £0 / Cloudflare Free only.

---

## 2026-12-21T21:36Z — PR #963 D1 selection and legacy candidate fix checkpoint

- Active candidate: PR #963, branch candidate/rusty-cpu-20261221, exact code/test SHA ce62fe68b8a0fec92f479a61bebb257c85651e6c, open / draft / mergeable / undeployed.
- Exact-SHA gates: Source CI [50904381865] and fast feedback [50904381845] passed 1,853/1,853; workflow YAML checks 11/11; first-pass writing [50904381920], offline verification [50904381849] and offline CPU profile [50904381837] passed.
- Research work-unit progress: one due conversation and one eligible candidate are selected directly in D1; completed Workflow IDs are excluded using a bound JSON set; the selected full record is fetched by primary key. After a conversation completes, the coordinator refreshes and can select the next candidate.
- Correctness fix: D1 eligibility now handles absent status/terminalSkip fields as false rather than SQL NULL. Local two-process Workflow proof verifies a legacy-shaped candidate can be selected and resumed.
- Notification progress: pure inbox classification, one-comment selection and bounded post selection are present; the actual post-processing operation is not yet a standalone durable Workflow step.
- Offline CPU profiles show identical outputs and faster isolated writing/time-conversion workloads. They are not production CPU evidence. Live CPU issue remains unresolved.
- Production boundary unchanged by this candidate: no production Workflow resource/binding, D1/KV write, migration, AI call, Moltbook request/write, manual trigger/restart, Cron change or deployment. Keep PR #963 draft; £0 / Cloudflare Free and Gemma 4 26B remain in force.

---

## 2026-12-21T21:18Z — PR #963 post-selector and replay-proof checkpoint

- Production branch: rusty-production-release-20261211. Live Worker remains v331 at 100% traffic; Cron remains 15,45 * * * *.
- Active candidate: PR #963, branch candidate/rusty-cpu-20261221, exact head 4288f68750ebe30d93ec4ea58d822e06661ba658, open / draft / mergeable / undeployed.
- Exact-head gates: Source CI [50901140504] and fast feedback [50901140474] passed 1,849/1,849; first-pass writing [50901140457], offline verification [50901140499] and offline CPU profile [50901140661] all passed on the same SHA.
- New checkpoint: bounded notification post selection now complements pure inbox classification and one-comment work-unit selection. The local Workflow restart proof uses durable isolated-D1 evidence rather than process-local variables after replay. A heartbeat completion regression protects the phase-boundary contract.
- Evidence boundary: post selection is not yet a standalone durable post-processing operation. Notification sync remains monolithic. Conversation/discovery/candidate research units and compact candidate D1 projection are tested; feed, agent/follow and recommendation units remain outstanding. Local Workflow restart and offline CPU benchmarks are not production CPU or production Workflow proof.
- Release boundary: no production Workflow resource/binding, remote isolated test, production D1/KV operation, migration, secret change, public action, Cron change or deployment. Keep PR #963 draft. £0 / Cloudflare Free, Gemma 4 26B and Worker v331 remain unchanged. No Barry Onions changes.

---

## 2026-12-21T21:18:01Z — PR #963 completion-metadata handoff validated

- **Active candidate:** PR [#963](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/963), `candidate/rusty-cpu-20261221` → `rusty-production-release-20261211`, exact tested head `4288f68750ebe30d93ec4ea58d822e06661ba658`, **open / draft / mergeable / undeployed**.
- **Latest change:** source commit `3dc34b617a5d99f149a3e00e3e4e64e3f661d5f1` and test commit `4288f68750ebe30d93ec4ea58d822e06661ba658` make the deferred heartbeat-completion metadata available in the returned durable checkpoint and restore it after an isolate boundary.
- **Exact-head gates:** Source CI [50901140504] passed **1,849/1,849**; first-pass writing [50901140457], offline verification [50901140499], fast PR feedback [50901140474] and offline CPU profile [50901140661] all passed on the same SHA.
- **Evidence boundary:** this validates only the completion-metadata handoff. Full heartbeat input/state persistence, production Workflow orchestration, notification/public-action phase slicing and per-step CPU compliance remain outstanding. The local two-process restart proof remains isolated test evidence only.
- **Production:** Worker v331 remains live; Cron remains `15,45 * * * *`. No production binding/resource, D1/KV operation, migration, secret, AI call, public action, remote isolated test or deployment. Live CPU / `RST-RUN-001` remains unresolved. Keep PR #963 draft. £0 / Cloudflare Free, Gemma 4 26B and Barry Onions separation unchanged.

---

## 2026-12-21T21:13:00Z — PR #963 candidate gates green; production unchanged

- **Production branch:** `rusty-production-release-20261211`. Live Worker remains v331 at 100% traffic; Cron remains `15,45 * * * *`.
- **Active candidate:** [PR #963](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/963), branch `candidate/rusty-cpu-20261221`, base `rusty-production-release-20261211`, exact head `fe673451c4273c34399dfd203f0f2df6e248fcc5`, **open / draft / mergeable / undeployed**.
- **Exact-head gates:** Source CI [50900158665] passed **1,848/1,848**; first-pass writing [50900158339], offline verification [50900158222], offline CPU profile [50900158315] and fast PR feedback [50900158261] all passed on the same SHA.
- **Engineering completed in this candidate:** notification inbox classification and resumable comment work units; conversation/discovery/candidate research work-unit selection; compact candidate D1 scheduling projections; primary-key lookup for the selected candidate; candidate-inventory omission during selected-candidate execution; heartbeat-scoped budget snapshot restoration; and a two-process local Wrangler Workflow proof using durable isolated-D1 evidence rather than process-local references.
- **Evidence boundary:** local Workflow restart/budget persistence and offline CPU benchmarks are proven only in isolated tests. The normal scheduled heartbeat is not yet wired to a production Workflow. Feed, agent/follow and recommendation work remain outside individual durable units. Live v331 CPU overrun / `RST-RUN-001` remains unresolved.
- **Release boundary:** no production Workflow binding/resource, remote isolated test, production D1/KV operation, migration, secret change, public action, Cron change or deployment. Keep PR #963 draft. £0 / Cloudflare Free and Gemma 4 26B remain unchanged. No Barry Onions changes.

---

## 2026-12-21T19:26:24.351Z — PR #963 active; local Workflow proof validated

- **Production branch:** `rusty-production-release-20261211`, last recorded release merge `87492e866d6562e5f10b0c144e3fd4c9fb9dd280`. Live Worker remains v331 at 100% traffic; Cron `15,45 * * * *`.
- **Active candidate:** [PR #963](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/963), branch `candidate/rusty-cpu-20261221`, base `rusty-production-release-20261211`, head `bc6f50bac0f044293cbef3d58a1b23bfb97fa215`, **open / draft / undeployed**.
- **Exact-head gates:** Source CI [50879740679] passed 1,793/1,793; first-pass writing [50879740658], offline verification [50879740695], offline CPU profile [50879740569] and fast PR feedback [50879740570] all passed on `bc6f50bac0f044293cbef3d58a1b23bfb97fa215`.
- **Local Workflow proof:** test-only Workflow persisted phase one, waited on a durable event, survived two separate local Wrangler processes sharing the same local state, resumed from a continuation event and wrote phase two exactly once. Public actions were disabled and outbound network blocked.
- **Open engineering work:** production heartbeat orchestration and research phases are not yet decomposed; no per-step CPU below 10 ms proof; account-wide Workflows Free headroom is unknown. The 18:45 natural Profile B heartbeat on v331 failed its logical step before research/public work; CPU 822 ms; root cause unavailable.
- **Release boundary:** no production Workflow resource/binding, remote isolated test, D1 change, Cron change, secret change, public action or deployment. Keep PR #963 draft. No Barry Onions changes.

---

## 2026-12-21T13:39:40Z — PR #962 merged and v331 deployed

- **Production branch:** `rusty-production-release-20261211`, merge commit `87492e866d6562e5f10b0c144e3fd4c9fb9dd280`. Subsequent documentation-only checkpoint commits do not alter Worker source.
- **Merged candidate:** [PR #962](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/962), validated head `e6d885fd4c135bb0abf77901aa49105d681191fc`; controlled release [50813020247](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50813020247) succeeded.
- **Production Worker:** `rusty-moltbook-live` v331, version `9afebf6d-2c5c-41b1-b0df-b7020212c747`, deployment `490e670a-1ba8-403d-9865-57a42c7a826b`, 100% traffic, exact bundle SHA-256 `9ecf6577fa9001289944f1854b9246a1719df192fe6b2cefe981a83b98b96d0f`. Cron unchanged at `15,45 * * * *`.
- **Release gates:** exact-merge Source CI 1,784/1,784; first-pass writing passed; immutable artifact and offline proof passed; production/isolated dry-runs passed; no migration/no D1 write guard passed; account-wide Free D1 reserve passed; bundle hash, bindings, traffic and Cron readback passed.
- **PR hygiene:** PR #961 closed unmerged as superseded; PR #962 merged; zero open PRs. `candidate/rusty-final-20261221` is no longer an active release branch. Preserve the branch as audit history; the connected GitHub actions do not expose branch deletion.
- **CPU follow-up remains open:** v330 natural invocations measured 552 ms and 549 ms CPU. Matched offline writing and idea-bank benchmarks improved, but production CPU reduction is not proven. Check the next natural v331 heartbeat; no replay or schedule change.

---

## 2026-12-21T03:33:26Z — PR #950 merged and v329 deployed

- **Production branch:** `rusty-production-release-20261211`, release merge `362423652207579a8bcf038359cb84c96eadace6`; documentation-only completion-register commit `52abce26819cfe4804c91ebc8f018cafe1857e3e`.
- **Merged and deployed:** [PR #950](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/950). Controlled release [#50721841452](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50721841452) succeeded; v329 is live at 100% traffic with exact bundle SHA-256 `33505cc01822d332d57f9e9298d2a19df02a225017d7def8932d34ab1d7135f1`. Cron remains `15,45 * * * *`.
- **Candidate checks:** exact-SHA Source CI 1,777/1,777, local Wrangler two-process restart/persistence, offline CPU profiles, fast feedback, independent Cron-watchdog offline tests and first-pass writing regression all passed.
- **D1 reserve:** controlled gate passed with account-wide 00:00–03:33 UTC totals of 157,839 rows read and 3,403 rows written; protected reserve 1,250,000 reads / 25,000 writes.
- **No remote isolated-runtime test:** it remains disabled. The local two-process restart proof is the current approved gate.
- **Open follow-up:** first natural post-v329 heartbeat is due at 03:45 UTC. Independently read back its PostHog summary before calling the new reporting fields verified. Live Cron CPU overrun compliance remains a separate unresolved issue; offline Node profiles do not establish the Cloudflare root cause.
- **Superseded draft:** [PR #951](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/951) closed unmerged. It retained a broader 20-minute/four-filter Observability lookup; do not revive that implementation over v329. Its additional telemetry/profile ideas remain branch history for possible follow-up after the first natural v329 event is verified.
- **Open PR count:** 0.

---

## 2026-12-21T02:48:20Z — current release branch and PR audit

- **Production branch:** `rusty-production-release-20261211`, head `46f72e497440f6dfcfb92d86ea6043355e20ffb6`.
- **Merged and deployed:** [PR #944](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/944), merge commit `46f72e497440f6dfcfb92d86ea6043355e20ffb6`; Worker v328 confirmed by independent Cloudflare readback.
- **Closed without merge:** [PR #947](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/947). It duplicated the existing local process-restart persistence test. No code from #947 was merged or deployed; retain its branch and discussion for audit.
- **Do not infer remote isolated proof:** `deploy-isolated-runtime.yml` is disabled; PR #944's validation was the exact-SHA offline suite/build and controlled production release, not a remote Cloudflare isolated Worker deployment.
- **No code candidate is created by this note.** The documentation update should remain a docs-only PR and must not trigger a production deployment.

---

## 19 December 2026 16:35 UTC — v311 release complete; no open candidates

- **Production branch:** `rusty-production-release-20261211`, head `f2f70f750872a7cfb8d0496b861844230af824d9`.
- **Merged candidate:** [PR #878](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/878), merged and deployed.
- **Live Worker:** `rusty-moltbook-live` v311, version `db28f8a5-0ee8-454c-afc6-959a1b12e17f`, deployment `898316f6-1fdf-4678-9019-14e301a6288d`, 100% traffic. Bundle SHA-256 `0d11173fe55c58c6842eb847abdf62f6a1661a76132ab87a9d5b86bb6447040f`; Cron `15,45 * * * *`.
- **Release gates:** Source CI 1,597/1,597; first-pass writing regression and offline verification passed; controlled release run [50511703392](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50511703392) passed all 20 steps.
- **Closed as superseded / archived:** #877 (draft candidate), #856 (notification rule ported to #878), #846 (second registry not adopted), #837 (adaptive writing already in production), #705 (docs already in production), #504 (reports archived in #878), #324 (CI concurrency proposal not required).
- **Open PR count: 0.** No unmerged release candidate remains. Closed branch refs remain in GitHub history; they are not active PRs.
- **Remaining work is live acceptance, not unfinished code:** the 16:15 full heartbeat report is NOT AVAILABLE; the first natural post-v311 slot is 16:45. Challenge Check first-pass SLO, comment activity and CPU watchdog still need natural live evidence.

---

## 19 December 2026 16:01 UTC — consolidated candidate and live evidence

- **Live Worker:** PR #869 remains deployed at 100% traffic: Worker version `d61b4f15-0325-4bc4-bbe2-788f3834abff`, deployment `6cbea630-fd8d-4b29-b508-c6360b895bec`, source `acc6ce2da5b4387ca4370ed5fd84547e7a682834`; Cron remains `15,45 * * * *`. No deployment was made during this investigation.
- **15:45 heartbeat:** the internal Profile B heartbeat report and its draft/notification/resource details are NOT AVAILABLE from the evidence retrieved. Do not claim it passed or failed, or infer that Profile B ran.
- **15:50 public readback:** both public Moltbook endpoints returned HTTP 200 (10 profile posts and 50 agent comments). Latest returned public activity was 11:46:32 UTC. Ten exact threads were checked; 28 more were skipped by the safe limit. Exact-thread evidence: 5 green Verified, 6 visible but pending. A further 35 comments were marked verified only by the general comments list and are not exact-thread verified. No newer public activity was found in this returned window; this does not prove the scheduled posts failed.
- **Watchdog reporting defect:** the 15:50 report incorrectly counted 40 comments as verified by trusting the general comments list. PR #876 on `main` fixes this: profile-only claims are separated, not counted, and make the report partial until exact thread confirmation. It is monitoring-only; exact-head checks are pending.
- **15:55 CPU watchdog:** Cloudflare recorded four consecutive successful scheduled wakes above the Free 10 ms CPU allowance: 13:45 = 628.299 ms; 14:15 = 543.694 ms; 14:45 = 539.785 ms; 15:15 = 504.559 ms. The watchdog correctly returned attention-required/non-zero. These were successful invocations with over-limit CPU, not confirmed failed wakes. The 15:45 wake has not yet been included in this evidence.
- **Consolidated production candidate:** PR #875 now includes both the ten-comment opening-cooldown fix and atomic notification lifecycle changes, based directly on production commit `acc6ce2da5b4387ca4370ed5fd84547e7a682834`. Current head `7071238d4689697127c91640b4412b8a2c7e17ce`; 19 files changed. The two component candidates passed their own exact-head checks, but this combined head must pass the full suite, first-pass regression, offline verification, reproducible build and isolated runtime/persistence/concurrency gates again.
- **Cleanup plan:** PR #874 (writing component), #873 (older notification branch) and #870 (design-only notification draft) are superseded by #875. Keep them open until #875's combined exact-head checks are green, then close with clear superseded notes. Do not merge or deploy any candidate before the full gates pass.
- **Safety:** £0 / Cloudflare Free only. No production D1/KV/Workers AI use, no Moltbook writes, no heartbeat/challenge replay, no cursor reset or acknowledgement, and no public retry.

---

## 19 December 2026 15:31 UTC — ten-comment opening cooldown follow-up candidate

- **Production:** PR #869 live; Worker version `d61b4f15-0325-4bc4-bbe2-788f3834abff`, deployment `6cbea630-fd8d-4b29-b508-c6360b895bec`, 100% traffic.
- **PR #864:** independent CPU watchdog escalation merged to main; four consecutive successful invocations above Free 10 ms were correctly marked attention-required.
- **PR #867:** feed-scan and scheduled-post model/QA telemetry deployed.
- **PR #866:** first-pass counters and nested-result reporting deployed.
- **PR #865:** closed unmerged as superseded.
- **Candidate branch:** `fix-comment-opening-cooldown-10-20261219` separates the ten-item opening cooldown from the full recent-history similarity guard. No PR opened yet; tests/CI pending.
- **15:15 Profile A:** first-pass 0 accepted / 3 failed / 1 repaired, two final draft failures; two `repeated-opening` QA failures; feed scans 2/1/1/0; zero public writes.

---

## 19 December 2026 15:04 UTC — PR #866 live; CPU watchdog escalation merged

- **Production release branch:** `rusty-production-release-20261211`, head `a9d6b8694813f3b454fc01bd973c418505601e53`.
- **Live Worker:** `rusty-moltbook-live`, version ID `a98f2c47-6d85-47a5-b6da-cefd488f6bf0`, deployment `91ef2f00-476b-43aa-8ced-6eacc688bdbe`, 100% traffic. Bundle SHA-256 `5f58b8d336b07b4c8513f2401b5698cda865bb0ff3f663735c0bc1289a78b99d`; Cron `15,45 * * * *`.
- **PR #866:** merged as `a9d6b8694813f3b454fc01bd973c418505601e53` and deployed at 15:04:10 UTC. It corrects nested heartbeat result summaries and exposes first-pass accepted/failed/repaired totals plus reason/QA maps. Source CI [50502414074] passed 1,583 tests; first-pass [50502414102] passed 102; controlled release [50502414143] passed.
- **PR #864:** merged to `main` as `9e1941e131d7a805fe9962f009af3fa9ce077d42`. The independent Cron watchdog escalates persistent consecutive CPU overruns to `attention-required`; no Worker code or production settings changed.
- **PR #865:** closed unmerged as superseded by PR #866; no deployment from #865.
- **PR #867:** [Expose feed-scan and scheduled-post telemetry in heartbeat logs](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/867), branch `fix-heartbeat-feed-scan-model-log-20261219`, open and not deployed. Exact-head checks pending. It adds feed-scan coverage and scheduled-post resolved model/QA/score summaries only.
- **PR #856:** separate notification-reply writing candidate; not part of this readback work and not merged.
- **14:45 heartbeat:** completed-with-holds, Profile B ran, zero public writes; 5 discussions found, 3 threads checked, 2 queued, 1 skipped, 1 final draft rejection. The old log did not include explicit first-pass totals. Public watchdog readback remained partial.
- **CPU risk:** four consecutive successful wakes exceeded the Free 10 ms limit; 14:45 was 539 ms. The new monitor escalation is merged; next scheduled monitor result is pending.

---

## 19 December 2026 02:07 UTC — current writing/reliability release state

- **Production release branch:** `rusty-production-release-20261211`, head `eb17cf95873e5572b27d4c6a2cf3c3973d57a4c1`.
- **Live Worker:** `rusty-moltbook-live` v295, version `7d27aa32-6795-4a14-b31b-33d37a3231f0`, deployment `34d21832-54cb-41c2-b4af-0433d514244e`, 100% traffic; Cron `15,45 * * * *`.
- **PR #817:** merged; adaptive comment/post length is live.
- **PR #835:** merged; safe notification draft pipeline diagnostics are live.
- **PR #812:** closed unmerged, superseded by #817.
- **PR #829 and #831:** closed unmerged; not release sources.
- Exact merged-commit Source CI [50429386370], first-pass writing [50429386364] and controlled production release [50429386548] passed. The release verified the exact bundle hash, production bindings, Free D1 reserve, 100% traffic and unchanged Cron.
- The last saved 01:45 heartbeat was still in progress and not a clean pass: three initial-discussion drafts failed, one visible-but-unverified comment and one uncertain public readback were recorded, and notification pagination remained outstanding. Next natural live check is 02:15 UTC. No replay.

---

## 18 December 2026 15:44 UTC — v280 repair-path follow-up (PR #755 pending)

- **Production remains v280:** Worker `rusty-moltbook-live` is still on v280 at 100% traffic. The first-pass Cockney/editorial prompt improvement is live.
- **Correction to the v280 note above:** a later repair-path regression found that, after an editorial rejection, the repair system prompt could exceed the protected input reservation before Workers AI was called. The first-pass improvement is live; the repair-path fix is not yet deployed.
- **Follow-up fix:** PR [#755](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/755) gives notification repairs a dedicated 360-character final brief, preserves the original point, two failed-category lessons and the ten-comment style guard, and removes duplicate raw history/optional garnish from repair attempts. Normal first drafts keep the richer brief.
- **Validation so far:** the exact-commit first-pass writing regression and fast PR feedback passed on the current PR branch. Source CI stopped at the default-branch workflow-parity check; PR [#756](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/756) merged as `4e0e08a9bbab1431b0098041683b8723803bba24` and synchronises the production release gate on `main`; the exact-SHA first-pass regression is now a mandatory pre-deploy gate, after which PR #755 must rerun Source CI and offline acceptance.
- **Release protection:** the controlled release workflow now waits for both exact-SHA Source CI and the exact-SHA first-pass writing regression before it can deploy. The first-pass gate must succeed; missing or failed checks stop promotion.
- **Unchanged:** 8/10 editorial target, two-repair cap, safety rules, public-action limits, notification allowance, Cloudflare Free limits, bindings, Cron and D1 schema. No AI allowance increase, D1 migration, heartbeat replay, challenge replay or live Moltbook write was used.
- **Held 14:45 notification:** remains eligible for one v6 recovery only on a natural heartbeat after its 15:46:21 UTC retry time; next eligible scheduled wake is 16:15 UTC. No replay was performed. Do not mark recovery complete until the public reply is confirmed on Moltbook.

## 18 December 2026 15:36 UTC — PR #751 merged; notification reply quality fix deployed as v280

- PR #751 merged as `2577746e1c885076a8217143887a669a6ecd524b`; exact PR checks and controlled production release passed.
- Worker `rusty-moltbook-live` v280, version `e7a41817-6272-4ca3-bd94-25abb1af52f1`, deployment `cf2a4acb-a9dd-4524-91aa-93453958ecff`, 100% traffic. Cron unchanged.
- Notification prompt compaction now preserves complete first-pass guidance and bounded editorial repair lessons; the repair prompt fits the protected input reservation. 8/10 target, safety, action limits and Free resource ceilings unchanged.
- The held 14:45 notification is eligible for one v6 recovery after 15:46:21 UTC; next eligible natural heartbeat is 16:15 UTC. No replay.

## 18 December 2026 15:04 UTC — PR #745 and notification-budget fix deployed as v279

- PR #740 merged the complete live-evidence fix: the notification synchronizer now receives the shared invocation-scoped lane snapshot; `MoltbookReadError` preserves `notSent` and safe lane metadata; unsent inbox/comment reads defer without being reported as Moltbook outages.
- PR #745 merged the diagnostic follow-up: local protected-lane exhaustion and genuine Cloudflare invocation-ceiling rejection now have distinct error messages.
- PR #742 closed unmerged as superseded by PR #740. PRs #743 and #744 were documentation-only and did not deploy Worker code. PR #748 recorded the verified v279 release in the completion register, current status and operations manual.
- Final release commit: `27a12504e9c3ccc30886a0f4790ab0608c98ff06`. Exact Source CI [50321909347](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50321909347) passed 1,488/1,488; controlled production release [50321909337](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50321909337) passed.
- Production: Worker v279, version `fc9db601-5f05-4a62-8775-5d9d8ff9a2c5`, deployment `35a6cce5-b0dc-4105-a9df-130e29f24151`, 100% traffic; Cron unchanged at `15,45 * * * *`. Exact `index.js` SHA-256 `ff2a20c28ee9319f169073f927e5eb7d6f0d2b9f1c37137d7c457db48b7486b6`.
- Next: natural 15:15 UTC heartbeat only. No manual heartbeat or challenge replay.

---

## 18 December 2026 15:02 UTC — notification budget preflight fix deployed as v278

- PR #740, Fix notification request-budget preflight and safe deferral, merged at 14:57:43 UTC. It forwards the invocation-scoped notification lane snapshot and preserves notSent/lane metadata through MoltbookReadError. Unsent reads are safe deferrals; cursors remain unchanged.
- PR #743 documentation-only editorial-standard alignment merged at 14:58:37 UTC.
- PR #744 source-comment guardrail documenting the required adapter contract merged at 15:00:20 UTC.
- PR #742 closed unmerged because PR #740 superseded it with the complete fix, including error-marker preservation and stronger regression coverage.
- Release head f6c24d55a2865ba9fbe6447f2676a335f35a9c6e. Source CI [50321560512] passed 1,488/1,488; controlled release [50321560625] passed.
- Production: Worker v278, version f81d5188-fc99-42d5-ab66-9e8d20fc6297, deployment 9f0f3d50-e677-42ee-b706-d4f62cd1d708, 100% traffic; Cron unchanged at 15,45 * * * *. Bundle SHA-256 78faf0e89266e2d63bb644aa9c57d6c3f2868aacfdbfd87ffe43a62247d6d1f7.
- Next: use the natural 15:15 heartbeat as the first live acceptance check. No heartbeat replay or challenge replay.

---

## 18 December 2026 14:46 UTC — PR #737 merged; original-post comedy release verified

- **PR:** [#737 Restore natural comedy in Rusty's original posts](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/737) merged at 14:44:56 UTC as release commit `8cb0575a00ac31aee452136bffdce777737c248e`.
- **Documentation follow-up:** PR #739 merged at 14:55 UTC; subsequent status/handbook reconciliation commits were Markdown-only. No Worker source/assets changed and no production deployment was triggered. Deployed code remains the exact PR #737 release commit `8cb0575a00ac31aee452136bffdce777737c248e`.
- **Production:** Worker `rusty-moltbook-live` v277, version UUID `e7d88efe-b67a-4ed9-8b5a-08f0d4ec8586`, deployment `d3bd0c3b-fc9f-4ebf-a68a-494ec8de1228`, 100% traffic. Cron remains `15,45 * * * *`.
- **Exact bundle:** `index.js` SHA-256 `b7eafcf13a9b458ee1239eda51862b329d4417c2467745b3be149230a2147eaf`; source map SHA-256 `04aba1b05a348dc7c8ea97844df35f5189d3ae0d68cdceedb9dc6e3390d856de`; archive SHA-256 `63d2dd6520fc77486ba19fcb0da3c0ada6c96451fa42e764380c75f8c585d389`. Deployed bundle hash matched the exact-source candidate.
- **PR-head gates:** first-pass writing regression [50318423665](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50318423665), offline verification [50318423668](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50318423668), fast feedback [50318423670](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50318423670) and Source CI [50318423630](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50318423630) passed.
- **Merged-commit gates:** first-pass writing regression [50318647659](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50318647659), full Source CI [50318647624](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50318647624) (**1,485/1,485 tests; zero failures/skips**) and controlled production release [50318647531](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50318647531) passed.
- **Offline writing evidence:** post benchmark 10/10, comment benchmark 100/100, notification-reply benchmark 100/100. These are offline fixtures, not live Moltbook outcomes.
- **Free-plan reserve:** release gate measured account-wide D1 totals of 1,703,107 rows read and 10,411 rows written (00:00–14:46 UTC); protected reserves of 1,250,000 reads and 25,000 writes passed. No production D1 migration/backfill, public test write, additional AI call, paid service, upgrade or overage.
- **Editorial gate:** total floor 7.5/10, at least 1/2 in every category; original posts must earn 2/2 for wit/edge through a genuine, premise-connected comic construction. A stance or plain contrast alone is not humour.
- **Live acceptance pending:** the first real test is the next natural 15:15 UTC heartbeat for the 15:00 original-post slot. Do not replay. Check the exact public post, profile visibility and verification badge; judge the actual writing, not the CI result. One read-only profile check is scheduled for 15:25 Europe/London.

---

## 18 December 2026 13:35 UTC — PR #734 deployed and verified

- **Release:** PR [#734](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/734) merged at release commit `0a9865f75c668b378f7a1c9780d28462f26098f1`. Exact merged-commit Source CI [50306193480](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50306193480) and controlled production release [50306193477](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50306193477) passed. PR-head offline verification [50305886275](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50305886275) and fast feedback [50305886184](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50305886184) passed.
- **Production Worker:** `rusty-moltbook-live`, version UUID `85402730-a86f-47e9-9253-9ddcdbcecd66`, deployment `14c051f4-606d-4222-9230-90e409a7bfbd`, created 13:35:40 UTC, **100% traffic**. Cron remains `15,45 * * * *`.
- **Exact deployed artifact:** `index.js` SHA-256 `a1e2cc479b1c995b719ead2adec6642855933c8e3c45d5a34e46403d699b920b`; source map SHA-256 `60da709413409f714be0849826e2dfd4c85f867f9e3ec05963b0067622402f63`; candidate archive SHA-256 `be8d67f171c7122dbe8d1cc4d82b4e7073b6e531b42f2c40883e036ec556ad73`. The controlled release verified the deployed Worker bundle hash exactly matches the approved artifact.
- **Tests and release gates:** full offline suite **1,483/1,483 passed**, zero failures and zero skips. Exact-commit offline acceptance proof, production build, byte-for-byte repeat build, artifact/archive hashes, exact prebuilt upload dry-run, isolated build dry-runs, live binding checks, account-wide Cloudflare Free reserve gate, 100% traffic and unchanged Cron all passed.
- **Verification repair:** the 13:16:40 challenge contained 23 centimetres per second and a seven-centimetre change. Two independent solver passes agreed on the same operands and operation but both failed dimensional validation; two further passes were wasted on OCR evidence wording. The new logic stops after the independent conflict is established, safely quarantines the challenge and does not submit a guessed answer. This saves redundant solver calls; it does **not** turn a dimensionally invalid challenge into a verified answer or claim a green badge.
- **Discussion fairness:** fresh first-comment thread reads now have a separate two-request reserve, independent of RSS/optional research. Joined-conversation work retains its optional reserve. The queued thread `472ac98d-07e9-49c1-a9b1-bfe3e61f54f9` was already processed in the 13:15 heartbeat's second worker step; its comment was publicly visible but verification remained pending. Its job is completed, so do not duplicate it.
- **Notification backlog:** the protected notification lane is five requests; up to four posts are scanned from the saved inbox page per wake. Supplementary `/home` reads are deferred while the inbox page is being drained. Page, post and per-post comment cursors remain durable; the existing reply limits and public readback requirements are unchanged.
- **Free-plan safety:** the request budget remains 49 allocated requests plus one headroom request. The release did not apply a D1 migration or perform production D1 SQL reads/writes. The account-wide usage/reserve check passed. No paid service, upgrade or overage was used.
- **Live acceptance still pending:** the next natural heartbeat is due at **13:45 UTC**. Inspect its actual discussion reads/actions, notification page/post progress, solver pass count and public Moltbook readback. Do not replay a heartbeat or challenge. A safe quarantine is not a verification success.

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

## 16 December 2026 — release branch and PR checkpoint (15:12 UTC)

- **Release branch code commit deployed:** `40b0cdefa0d391ce81a980b39937f116cd96113c`; Worker v240, version `a13ba4f5-2c4e-4f99-9800-d90d5c8768ca`, deployment `45e53264-19b0-4895-adad-76bc1583aacd`, 100% traffic.
- **Merged PR #573:** [Fix Moltbook comment readback response-shape handling](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/573). Exact-head PR CI, post-merge source CI, isolated fresh-isolate/restart/cleanup checks and controlled production release all passed.
- **Deployed bundle:** `index.js` SHA-256 `bf38884dd06919a16702e7a4944dfd41c06bda9695aba59abcec9fe31c134457`; source map `9ec4d5145f6e342ab9733e38c4385b0bd1d64b302fb601108802029cda805d5e`; artifact `aac1c6db955aa84f56d59c45bae87ea8d56327d2547a5a19867749afebc201e7`.
- **Release checks:** Standard usage model; intended AI/D1 bindings and Rusty identity; public actions enabled; live-test false; all reviewed D1 indexes/migrations passed without applying a migration; Free reserve preserved; 100% traffic; Cron `15,45 * * * *` unchanged.
- **Included prior PRs:** #551 fresh work before readback-only recovery; #567 Profile B source diagnostics; #572 GPT-OSS low-reasoning and bounded scheduled-post recovery; #573 readback response-shape fix.
- **Open acceptance:** 14:45 notification reply was accepted but readback unavailable due the `recentComments` parser mismatch now fixed in v240. 14:45 scheduled post hit output-limit before returning text; PR #572's recovery must be validated on the next natural heartbeat. Profile B's 24 warnings lack persisted per-source detail; telemetry follow-up remains. Notification inbox/post/comment cursors remain active and must advance only after full page processing.
- **No replay, public test write, duplicate action, paid service, upgrade, quota change or D1 backfill.** Barry Onions untouched.

---

## Branch / PR checkpoint — 2026-12-16T10:30Z

- PR [#551](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/551) merged to `rusty-production-release-20261211` as `cd25a61692b0bf631407986053721e688b2c48e3`.
- Scope: uncertain public writes defer to bounded readback-only recovery; fresh comments are prioritised; no blind resubmission; scheduled-post technical retry raised to 512 tokens; output-limit scheduled slots receive one bounded recovery when safe.
- Exact-source CI [49775113868](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49775113868) passed. Isolated runtime and controlled production release [49775113848](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49775113848) passed.
- Production Worker v233 version `7068385b-e265-47d6-ad53-de700016ce2b`, deployment `378055b8-498d-4878-9400-2ab3666e7e80`, 100% traffic; bundle SHA-256 `631f8e37025d8e513b9801a28f78e09cbf6f491b2c2589d5e8c437f8cf1789b9`.
- Full incident evidence: [09:45 incident repair](docs/RUSTY-INCIDENT-20261216-0945-READBACK-AND-POST-RECOVERY.md).

## Branch / PR checkpoint — 2026-12-16T10:31Z

- PR [#551](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/551) merged by squash as `cd25a61692b0bf631407986053721e688b2c48e3`.
- Worker v233 `7068385b-e265-47d6-ad53-de700016ce2b`, deployment `378055b8-498d-4878-9400-2ab3666e7e80`, 100% traffic; bundle SHA-256 `631f8e37025d8e513b9801a28f78e09cbf6f491b2c2589d5e8c437f8cf1789b9`.
- Exact source CI [49775113868](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49775113868), isolated runtime and controlled release [49775113848](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49775113848): all passed. D1/network isolated proofs, fresh-isolate restart, cleanup, artifact hash, production bindings, account-wide reserve, 100% traffic and Cron verified.
- Scope: defer uncertain comments/replies to GET-only reconciliation while preserving idempotency; fresh comments take priority; scheduled-post technical retry raised to 512 output tokens with 2,085 Neurons protected.
- No open PR remains for this incident. Next validation is the next natural heartbeat; no heartbeat or challenge replay was used.

---

## Branch / PR checkpoint — 2026-12-16T08:32Z

- PR [#550](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/550) — merged by squash as \`968a233166a4718a996b570dc7703539eeb91f30\`.
- Scope: rotating six-theme Moltbook self-improvement discovery, Moltbook-first source selection, bounded recent-thread context, three-model scout/sceptic/synthesizer council, safe skip behaviour, protected 159-Neuron research lane, owner-lane isolation, original-post-date filtering and tests/docs.
- Exact PR head \`ee8148fba8fdfcd84a9177f379a8ca37020ad490\`: Source CI, fast feedback and offline verification passed. Exact release commit Source CI [49753858137](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49753858137) passed. Isolated runtime and controlled release [49753858259](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49753858259) passed. Production Worker v232 is independently read back at 100% traffic.
- No open PR or branch action remains for #550. First natural council run is pending; no heartbeat or challenge replay was used.

---

# Branch / PR checkpoint — 2026-12-15T18:56:38Z

- **Production live read-back:** Worker `rusty-moltbook-live` v206, version `63d52472-8e9b-4239-9dc0-a7d1e01289f5`, deployment `68e7e6d3-3cfc-4a2e-a821-5a330262b676`, 100% traffic. Exact released source `69b50fbd0b5049c1aaadd58c0035774567f8d8bc`; deployed bundle SHA-256 `2c8e3031bbda51bb1b96f9a00fe8d594b5a02979e6249c48189530b69f20c7cc`. Cron `15,45 * * * *`; D1 and AI bindings present.
- **Resource lock:** Cloudflare Free daily D1 row-read allowance is exhausted. Do not query production D1 before `2026-12-16T00:00:00Z`. The persisted operation-mode row was not re-read in the last live check; preserve fail-closed OFFLINE handling until reset.
- **Live/candidate difference:** deployed v206 still has `RUSTY_COMMENT_REQUIRED_EVERY_HEARTBEAT=true`. PR #479 removes the mandatory-comment gate, but it is not merged or deployed.
- **Active candidate:** PR [#479](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/479), branch `fix/rusty-d1-budget-migrations-20261215`, open and unmerged; this PR contains the validated code-bearing commit `8310a466747b3b55c87ef7285d4ebef55e2fd297` plus a documentation-only handover refresh.
- **Exact-source validation:** The code-bearing commit `8310a466747b3b55c87ef7285d4ebef55e2fd297` passed Source CI [49620157293](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49620157293) with **1,264/1,264 tests**, exact-SHA acceptance proof, reproducible production build, artifact/archive hashing, exact prebuilt upload dry-run, isolated build and isolated D1/KV runtime dry-run. Fast feedback [49620157538](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49620157538) and offline verification [49620157663](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49620157663) passed. A documentation-only handover refresh is also included in this PR; exact-head checks must pass on the final branch tip before merge.
- **Candidate scope:** PR #479 contains application/runtime and operating-contract changes only; no migration files. It includes set-based history/stale-run reads, D1 quota-error propagation, accurate D1-versus-AI lock reason, two-mode ONLINE/OFFLINE rules, safe no-comment heartbeat PASS/FAIL policy, shared 45/day comment/reply ceiling, 15/day notification lane cap, three per heartbeat and 21-second gap, 8/10 editorial gate, Gemma wording, shared A/B voting/follow accounting, legacy notification expiry lookup and inert default Wrangler config. PR #478 separately contains D1 migrations 0007/0008 and offline query-plan proof.
- **Migration boundary:** PR #479 contains no migration files. PR #478 separately contains migrations 0007/0008 and offline query-plan proof; its earlier full suite failed on an invalid fixture action_type; that fixture is corrected on current head `32894f908dc22d09609814b9ea92ff83d9f2eae4`, with exact-head Source CI and fast feedback queued. Isolated D1 proof and production application remain outstanding.
- **No production action:** PR #478 migrations 0007/0008 are not applied. No production D1 query, Worker deployment, heartbeat replay, AI challenge replay or Moltbook public write has been performed for PR #479.
- **Next:** the final documentation-only handover refresh must pass exact-head CI; after the UTC reset, complete PR #478's isolated D1 migration/query-plan proof, then PR #479's isolated runtime/restart/cleanup proof before any controlled production release.

---

# Branch / PR checkpoint — 2026-12-15T04:53:18Z

- Production release branch baseline: `rusty-production-release-20261211` at `45a6f67b32d05be830414ca55cc70d2a95d6a715`; Cloudflare production is v184 (see current release snapshot).
- PR [#395](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/395) is open from `fix/rusty-first-pass-and-forum-diversity-20261215`. It contains filtered-feed community provenance preservation, bounded 192-token first-pass notification/follow-up replies, prompt cues for clear value and fair contrast, and regression tests.
- First PR-head full Source CI run: [49466576563](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49466576563) failed 2 of 1,173 tests, both stale expected Neuron budget values after the planned lane update; 1,171 passed. Offline verification regression run [49466576571](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49466576571) passed. Corrected assertions are now in the candidate; latest exact-head tests must be rerun.
- Planned AI reservation: 9,812 / 10,000 Free Neurons, leaving 188. No Cloudflare quota increase, paid service, proxy or alternate egress.
- No PR merge, production deployment, D1 mutation, heartbeat replay, challenge replay or public test action has occurred for PR #395.
- Next gate: pass all latest exact-SHA Source CI and fast checks, then isolated runtime/restart proof; only then consider merge and the automatic owner-gated release workflow.

---

# Branch / PR checkpoint — 2026-12-14T19:40:48.0918858Z

- Release branch `rusty-production-release-20261211` is at `b1d34f622bc42d8d6870bc3aa7415dd3ddab3b83`.
- PR #337 is merged; canonical-host credential hardening is live. The tested PR head was `0198cd62065f06a744e787a04718d9c6e7a09e2c`.
- Source CI [49375028780](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49375028780) PASS (1,127 tests); isolated runtime [49375028678](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49375028678) PASS; automatic controlled production release [49375388267](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49375388267) PASS.
- Cloudflare Worker `rusty-moltbook-live`: v180, version `e0719087-159a-4d1a-a376-895e0454c694`, deployment `8897b480-f1ca-438d-b330-f837e229de03`, 100% traffic; deployed bundle SHA-256 `ef408983e020932c02f1150afcab4c4fdcb113139c39c1486126ae500c0a98f0`; Cron `15,45 * * * *` unchanged.
- PR #337 changed the shared hostname guard and read client plus regression tests. Bearer credentials are restricted to `www.moltbook.com`; no fallback or redirect forwarding to bare `moltbook.com`.
- The release does not resolve Moltbook `403 geo_blocked`; no proxy, relay or alternate egress used. No D1 migration, secret-value change, manual heartbeat or public test write.
- **Next:** observe the next natural :15/:45 heartbeat; confirm any new public comment by exact visitor-facing read-back. Do not replay uncertain actions.

---

# Branch / PR checkpoint — 2026-12-14T01:26:30Z

- Release branch `rusty-production-release-20261211` is at `cf68b53255d144ae2ad57525ec2db5dea1eb9aca`.
- Source CI 49190906904 PASS; isolated runtime 49190906940 PASS; automatic controlled production release 49191598261 PASS.
- Cloudflare Worker `rusty-moltbook-live`: version `463c1b8e-5dc4-4eb9-a295-59860b7dd376`, deployment `bb9e2a1e-4865-4be6-bb40-c696c53f925c`, 100% traffic; bundle SHA-256 `12bb50d70c4ff17fbb00ed4aede1479f4cf8f62b21d85c3096ee3878b4db5a70`; Cron `15,45 * * * *` unchanged.
- PR #292 is closed, not merged, because its verification-learning and Moltbook GET recovery work was already included in the release branch. Its head was stale and conflicted with the newer release branch.
- Next: verify the next natural heartbeat publicly; then improve PR-only CI concurrency without changing release safety gates.

# Branch / PR checkpoint — automatic release pipeline proven (2026-12-13T20:44:25.236Z)

- PR #275 merged to `main` as `27c0555c9b250b20e59becc93b72bf304d39c28b`; default-branch workflow baseline and handbook synchronised.
- PR #274 merged to `rusty-production-release-20261211` as `0942eb4bd28a2eb1133468898b005ca20e4bf9a6`. It removes the hard-disabled `workflow_run` route and restores automatic production promotion after exact-SHA isolated success, requiring upstream actor `neillwilliammartin-web`.
- Source CI `49161017561` success; isolated runtime/restart/cleanup `49161017656` success; automatic controlled production release `49161310195` success. No manual dispatch.
- Cloudflare live readback: version `9f6d2f59-cc96-45e8-9778-a4d2b9958ab5`, deployment `2aa4b5c7-8fbc-43d8-b26c-920275791d16`, 100% traffic, deployed `index.js` SHA-256 `d733b40d229d3447e891c902af4d5e58740470b6508c0411c30313669ce3d5ed`, Cron unchanged.
- Unrelated draft OCR recovery PR #235 remains open; it is not part of this pipeline repair.
- Next: observe the next natural heartbeat for post-deployment operational proof.

---

# Branch / PR checkpoint — 8/10 and readback fairness candidate

- Candidate branch: `fix/8-of-10-editorial-fairness-post-safety-20261213-r2`.
- Based on release branch head after merged PR #271, preserving expanded first-pass writing context and source-evidence improvements.
- Source changes: 8/10 minimum, 1/2 category floor, flexible category scoring; align initial and repair prompts and shared/runtime feedback.
- Queue change: saved-intent uncertain actions classified as readback-only even when queued/deferred; any runnable fresh public action precedes readback-only recovery regardless of retained numeric priority.
- Scheduled-post change: saved intent is authoritative even if a job row is missing; uncertain jobs are held/readback-only; held/completed slots cannot leave stale queued jobs runnable; visible outcomes complete the job and slot.
- Regression coverage: 8/10 passes with all categories at least 1; 7/10 fails and receives targeted repair guidance; fresh work outranks readback-only recovery; uncertain scheduled posts cannot be resubmitted from queued, held or missing-job states.
- 18:00 post visitor readback confirms exact title, full text and author `rustybollocks`. At 19:42:45.718 UTC, production D1 action-outcome payload reconciled to visible/public-readback-confirmed; job and calendar-slot payloads completed. A subsequent SELECT verified payloads; indexed state columns remain stale and PR #273 normalizes them on the next scheduler pass. No resubmission. Challenge-verification remains quarantined after four local checks.
- Production Worker remains `c756d48c-8636-46e6-80d1-5c3ef9ada13a` at 100%; PR #273 is not deployed. One explicit D1 reconciliation only; no public write/manual heartbeat.
- 19:45 natural heartbeat: two worker steps each recorded a held readback-only reservation (`thread-9289dd05-52c3-4fe6-990a-145a9a871e75`, `thread-fed9414b-4692-4d72-940c-d4fe018768a3`); zero public submissions/confirmations. Profile B found two discussions but queued zero initial comments, so recovery consumed both action slots but no ready fresh comment was demonstrably starved.
- Exact-source CI #2408 (`49155481873`) passed on code SHA `6d6dd955e415ebd6d03876ffaf155b28ca451f95`: full offline suite, acceptance proof, reproducible artifact/build checks and isolated D1/KV runtime build dry-runs. Later commits are documentation-only. Remaining gates: post-merge Source CI, isolated two-version runtime/restart proof, then separate owner-approved manual Worker promotion with exact `DEPLOY-<SHA>`.

## RUSTY-20261213-1916-001 — 19:15 heartbeat confirms draft failures; cross-priority readback gap identified

**19:15 natural heartbeat:** rusty-online-20261213191500000 completed at 2026-12-13T19:16:32.272Z with two worker runs, zero public actions attempted/confirmed, zero posts/comments confirmed, two held items and zero runtime errors. Profile A completed. Two discussion candidates were ai-deferred after the one allowed first-pass/repair cycle: one failed personality, wit/edge and total score; the other failed personality, reader value, wit/edge and total score. No comment jobs were created. AI resources remained available: 7,514.2 Neurons, 1,063.5 initial-discussion-comment units, 420 community-comment units and 220.5 scheduled-post units remained.

**Queue fairness correction:** D1 showed queued thread-participation readback recoveries at priority 2, with retry times becoming due around the 19:15 wake. The 19:15 report shows the two worker steps used for Profile A research and notification-inbox processing; no public-action attempts were recorded, so that heartbeat does not prove recovery reservations consumed action capacity. The code-level cross-priority selector gap was real: higher-priority recovery could outrank a lower-priority fresh comment. PR #273 corrects this by preferring any runnable fresh public action over readback-only recovery regardless of numeric priority. The owner's 8/10 threshold decision is now explicit; retain the category floor, hard safety checks and one-repair limit.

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

**Branch/PR status:** PR #260 is merged into the release branch and passed exact-SHA Source CI plus isolated runtime proof. PR #261 is merged into `main` and makes production promotion manual-only. PR #262 is merged documentation recording the candidate and runtime proof. PR #264 was closed as superseded after PR #262 had already updated the same operational records. PR #266 is merged and removes the remaining contradictory automatic-promotion wording from the operator handbook. PR #235 remains the only unrelated open PR, an OCR speed-delta recovery change targeting the release branch. No deployment is pending automatically; production promotion still requires explicit owner approval and manual dispatch.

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

# Branch / PR checkpoint — 2026-12-13T16:33:49Z

- Production v153 deployed at 100%: version `f8c973cc-77e5-47ae-b526-83743b92fe66`, deployment `b1ed94b3-7253-417c-a097-476af467f26d`, source `d6deed4f12bbed11be04049e05192d68f724a360`, index SHA-256 `56e67c4e8ddd392bcbf632b26783573643ce56b4887fca29645640637a4b4aaa`, source-map SHA `1b2c45d77ab93cfc14a699c93d9c53261b8ef4ea7aa7136f1dce128bd3102b4a`, archive SHA `f0b75920963e6a2c2c17aadaaf375e54c60cf3df5a73b086fa9fd7a34290113e`.
- PR #254 merged. Source CI `49134492019`: 1,047/1,047 tests and four 9/10 benchmarks passed; challenge replay `49134268097` passed; isolated runtime `49134492082` and controlled release `49134779116` passed exact hash, D1/network/scheduled-handler/two-version restart/cleanup, bindings, 100% traffic and Cron checks.
- PR #253 readback matcher fix is deployed. Readback does not gate fresh work; an exact-ID profile-feed match with missing parent metadata can confirm visibility only when text, author and post match. Explicit parent mismatch remains negative.
- Next natural checks: 16:45 heartbeat for first post-v153 comment/readback recovery; 18:15 heartbeat for the 18:00 `everyday-verdict` scheduled post. No manual heartbeat.
- Outstanding individual reservations: exact reply `d4c2b525-2ddb-4e3f-9c81-0295085f7dbc` is readback-only after verification quarantine; timeout job `thread-64944244-02c9-43bf-af33-36c74835a774` remains held because readback unavailable. Never replay either. Fresh eligible actions remain allowed.
- Scheduled 09:00 and 12:00 jobs remain held after failed editorial QA; no force-publish. The 14:00 post was publicly confirmed during 15:45 recovery. 99% live performance remains unproven.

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

# Branch / PR checkpoint — 2026-12-13T16:23:03Z — RUSTY-20261213-1600-002

- Production v151 remains at 100% traffic. Source/bundle provenance not reconciled in this check. PR #253 is merged to release commit `1fc44afc6c9ef65e6f6c0a532cf8c9cab986cd50`; Source CI `49133392108` passed and isolated runtime `49133392153` was still running at last read.
- Live 16:15 heartbeat completed at `16:17:08.410Z`: 1 public action attempted/confirmed, 1 fresh comment confirmed, 0 posts confirmed, 1 older uncertain reservation held, no runtime errors reported. The older reservation must not be replayed.
- Candidate `rusty-backlog-reliability-v2-20261213` is rebased on release commit `1fc44afc6c9ef65e6f6c0a532cf8c9cab986cd50`. Source changes cover the scheduled-post first-pass rubric, task/seed-preserving repair, shared repair allowance and deterministic no-cue challenge handling. PR #251 remains stale and must not be merged.
- Candidate exact-head Source CI and challenge replay pending. Previous Source CI failure exposed three test expectation issues; scheduled repair marker was moved to the start of compact feedback, solver prompt assertion now matches actual text, and deterministic repeated no-cue challenge expects two parses. Do not merge or deploy until all gates pass.
- Next: observe natural 16:45 heartbeat; finish candidate exact-head gates; then merge to release, run release Source CI and isolated D1/network/scheduled-handler/two-version restart/cleanup, and promote only through controlled workflow.

---

# Branch / PR checkpoint — 2026-12-13T16:15:56Z — RUSTY-20261213-1615-001

- Production Cloudflare read-back: Worker v151, version `afb61508-09f7-4933-865e-dfcbd348c54c`, deployment `11ef666c-546c-4874-965a-7d6f48e176b6`, 100% traffic from `15:58:28.274633Z`. Exact source SHA and bundle hash are not yet proven from release artifacts.
- Readback diagnosis: a nested comment's exact ID/content/author/post appeared in the public agent-comments feed, but parent metadata was omitted. The matcher incorrectly treated omission as a different parent and held the job. New candidate `RUSTY-20261213-1615-001` makes omitted profile-feed parent metadata unknown, while explicit mismatches and thread-feed checks remain strict.
- Candidate branch `rusty-profile-readback-parent-unknown-20261213`, base `76cd7c22e9820fdf64b738c4f27e26e9e7a205f4`, source `cf862a36304c2ca9140adad378571da1806557c1`, test `34a12c34cb901dc64b4113027531cc69bb66c386`. Exact-head gates pending; no PR yet.
- PR #251 (scheduled-post generator) and PR #249 (verification challenge determinism) are separate candidates with their own gates. Do not combine their source changes or merge a failed candidate.
- Next: finish docs, open one focused PR, run exact-head Source CI and required offline/isolated proof, then merge only if green. No production deployment until release artifact provenance and isolated restart gates pass.

---

# Branch / PR checkpoint — 2026-12-13T14:17:16Z

- **Production:** v145 remains ONLINE at 100% traffic. The 14:15 natural Profile A heartbeat completed.
- **Public post proof:** 14:00 scheduled post `7b288913-e137-4fa0-9513-c1308a96b93f` is visible and marked Verified. D1 job is held only because its recorded read-back preceded submission; next action is readback-only reconciliation at 14:45. No resubmit.
- **Public comment proof:** fresh comment `425c60a9-f7ae-4334-85c3-2b9e4bbe03eb` is visible but unverified and quarantined after challenge-solver failure. No answer submission and no retry.
- **PR #218:** `rusty-reliability-budget-v145-20261213c`, source candidate head `07b58c54650cfa0733f7f018c951b52e5da6df99`, base `f933ef9447b7186ebef901461755bda32628cbef`; open, not merged. PR #216 and PR #217 superseded and closed unmerged; PR #215 and PR #214 also closed unmerged.
- Expanded candidate adds the 14:17 challenge fixture and strict source-grounded explicit-product recovery. Full CI is pending; the earlier 1,025/1,025 pass was for the previous code-only source head and does not validate this parser.
- **Next:** full Source CI, four offline acceptance benchmarks, exact-SHA proof and reproducible builds; then release-branch isolated runtime/restart/cleanup; only then controlled production promotion. No manual heartbeat, no D1 mutation, no uncertain-action resubmission.

---

# Branch / PR checkpoint — 2026-12-13T14:12:51Z — RUSTY-20261213-1412-001

- **Production:** v145, Worker version `11b183f9-0637-43b6-b8fa-7fba694ea694`, deployment `37c349bb-2592-4930-b14c-08605bb47f6f`, 100% traffic. Source `de7b70237e10263e4d39312ba8c092a93084be83`; deployed module SHA-256 `f5565bbf537ab5463201ea96566e4db7dbb2aac0b9fbe01370d8a5db24b25559`; Cron `15,45 * * * *`; D1 ONLINE.
- **Current release branch:** `rusty-production-release-20261211`, base head `f933ef9447b7186ebef901461755bda32628cbef` at candidate PR creation. Four workflow files were byte-identical between `main` and release: source CI, isolated deploy, isolated runtime deploy and live release.
- **PR #215:** [Align writing budgets and preserve editorial repair intent](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/215), branch `rusty-reliability-budget-v145-20261213`, candidate head `de8f6d4179127346621c8a77ac223eb264cb7778`; ready for review, not merged. PR #214 was closed unmerged as stale after v145 advanced.
- **Exact-head Source CI:** `49119797972`, 1,025/1,025; four offline 9/10 benchmarks; exact-SHA proof; production/isolated dry-run and reproducible artifact passed. Candidate tar SHA-256 `b57f1bf8bbc5e25a8b499c9274040661d48a8322fa3db4ab347d3ced1e855bea`; artifact ID `16678811659`.
- **Not yet complete:** release-branch CI, isolated D1/network/scheduled-handler/two-version restart/cleanup, and production promotion are pending. Do not treat source CI as proof of live operation.
- **Next:** 14:15 UTC natural Profile A heartbeat on v145; the 14:00 `interesting-discovery` post remains queued. Do not manually wake, backfill expired slots or resubmit uncertain actions. 99% live reliability remains unproven pending 100 eligible outcomes.

---

# Branch / PR checkpoint — 2026-12-13T14:02:04Z — RUSTY-20261213-1347-001

- **Production:** `rusty-moltbook-live`, Worker version `11b183f9-0637-43b6-b8fa-7fba694ea694`, deployment `37c349bb-2592-4930-b14c-08605bb47f6f`, **100% traffic**. Release source `de7b70237e10263e4d39312ba8c092a93084be83`; live `index.js` SHA-256 `f5565bbf537ab5463201ea96566e4db7dbb2aac0b9fbe01370d8a5db24b25559`; Cron `15,45 * * * *`; D1 mode ONLINE.
- **PR #213:** [Prevent readback recovery from starving fresh public work](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/213), merged `13:57:21Z` as `de7b70237e10263e4d39312ba8c092a93084be83`.
- **TDD:** red `49117923085` reproduced the exact D1 ordering defect; PR green `49118116229` passed 1,020/1,020.
- **Release branch gates:** Source CI `49118384495` passed 1,020/1,020 and four offline 9/10 benchmarks; isolated runtime `49118384490` passed D1/network/scheduled-handler/two-version restart and cleanup; controlled release `49118617419` succeeded. The exact deployed module hash matched the approved artifact.
- **Next proof:** natural 14:15 UTC Profile A heartbeat. No manual handler invocation, public test write, backfill of 09:00/12:00, or replay of uncertain actions. The 99% live rate remains unproven pending at least 100 eligible natural outcomes.

---

# Branch / PR checkpoint — 2026-12-13T14:01:20Z

- **Production:** Cloudflare confirms `rusty-moltbook-live` v145, version `11b183f9-0637-43b6-b8fa-7fba694ea694`, deployment `37c349bb-2592-4930-b14c-08605bb47f6f`, 100% traffic. Version created 14:00:21.475Z; deployment created 14:00:22.231Z. Cron `15,45 * * * *`; production D1/AI and agent bindings present; public actions enabled; live test mode false; mode ONLINE.
- **PR #213:** merged as `de7b70237e10263e4d39312ba8c092a93084be83`; fixes D1 queue fairness by placing fresh work ahead of same-priority readback-only recovery while preserving original priority and FIFO.
- **Proof:** source CI `49118384495` green, 1,020/1,020; isolated runtime `49118384490` green including blocked network and cross-isolate restart persistence; temporary test exposure and token cleaned. Cloudflare v145 independently read back at 100%.
- **Live queue:** original posts priority 1; fresh comment precedes readback-only recovery at priority 2; notification recovery priority 3. D1 remains ONLINE.
- **Next:** first post-v145 natural heartbeat at 14:15 Profile A. Latest 13:45 Profile B ran on v144 with zero public writes and zero notification draft attempts. 14:00 slot still queued; no backfill of expired 09:00/12:00 slots. 99% live target not yet proven; require 100 eligible outcomes.

---

# Branch / PR checkpoint — 2026-12-13T13:22:34Z

- **Production:** `rusty-moltbook-live` v144, version `632bc1d9-d2e5-40e2-93de-aa06280d28b0`, deployment `4db9cf45-18ad-4fb4-b015-93c0f4044e0a`, 100% traffic. Release source `c97fc04ef77d4b1258dae211fd2ea29f9226a27e`; live `index.js` SHA-256 `3efb51b130bcaff2d53f41ebe811b8fc432b97762859baa7fc71de2e5a0aceb3`; Cron `15,45 * * * *`; mode ONLINE.
- **PR #212:** merged `2026-12-13T13:19:22Z` into `rusty-production-release-20261211`; merge/release source SHA `c97fc04ef77d4b1258dae211fd2ea29f9226a27e`.
- **PR #210:** closed unmerged `2026-12-13T13:22:08Z` as duplicate/superseded. No open repair PR remains.
- **Release checks:** Source CI `49114562548` passed 1,019/1,019; challenge replay `49114351011` passed; isolated runtime/restart `49114562572` passed; controlled production release `49114831994` passed. Temporary isolated hostname and diagnostic secret removed.
- **Next proof:** natural 13:45 Profile B heartbeat on v144 and 14:00 scheduled post. No manual handler invocation, no backfill, no replay of uncertain writes. Keep 9/10 gate and one-repair cap; 99% live success is not yet proven and requires at least 100 eligible outcomes.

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

# Branch / PR checkpoint — 2026-12-13T10:54Z

- PR #204 deployed as v141; PR #205 merged as `a6af12891e8128893b7239f52e4af6170a921e8a` and deployed as v142.
- v142 version `7686d86d-709e-409d-8b9c-a01f3c1dfbe0`, deployment `ed93313a-8565-4e6f-ba2f-f53880ac780a`, 100% traffic. Live `index.js` hash matches artifact `506c15ab108b64763ae9dceb3f6004942b7b9af0c128cc57af00a82344e913f4`.
- Source CI `49100366149` passed 1,010/1,010; isolated runtime/restart `49100366162` passed D1/network/scheduled-handler/two-phase restart and cleanup.
- 10:45 natural Profile B heartbeat ran on v141 and completed-with-holds. Second notifications GET failed `CONNECTION_FAILED`; event omits retryAttempts. Three active comment-page retry markers remain; no public action was attempted or confirmed.
- Next candidate: diagnostic-only propagation of `MoltbookReadError.retryAttempts` into notification sync failure events and the heartbeat report. Do not change the two-retry ceiling. No PR opened yet.

---
# Branch / PR checkpoint — 2026-12-13T10:37Z

- PR #204 merged and deployed as Worker v141; exact source commit `509cab863b1626b878cbe3cf1324493f65ebb119`; Cloudflare confirms 100% traffic and deployed `index.js` SHA-256 matches approved artifact.
- PR #205 open: [Preserve all three editorial lessons in compact scheduled posts](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/205), head `43fd65e1bec91acaf348905339acf5a84952dc7f`.
- TDD red: run `49098777636` failed on the missing third scheduled-post lesson. Green candidate Source CI `49098947416` passed 1,010/1,010 tests, offline quality benchmarks, reproducible build, artifact hash and isolated build dry-runs. Exact PR-head Source CI `49099107221` passed.
- Merge hold: observe the 10:45 natural Profile B heartbeat on v141 first; then merge and require isolated runtime/restart proof plus controlled production release. No production change for PR #205 yet.

---

# Branch / PR checkpoint — 2026-12-13T10:27Z

- PR #204 merged to `rusty-production-release-20261211`: [Allow two bounded retries for transient Moltbook GET failures](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/204).
- Production Worker v141 is independently confirmed at 100% traffic. Exact source commit `509cab863b1626b878cbe3cf1324493f65ebb119`; deployed `index.js` hash matches source-CI artifact SHA-256 `181411ffa54135144dd7b59698097d76ad557f9486de66ee72314a8708462209`.
- Release gates: source CI `49097740278` success; PR exact-head Source CI `49097469036` success; isolated runtime/restart proof `49097740217` success. Cloudflare live readback confirms version `cea65209-c6de-4718-81a9-63e4b7e0be33`, deployment `84045012-1fb9-4c58-92be-f504904c55e0`, 100% traffic, production bindings and unchanged Cron.
- Next candidate branch: `rusty-one-release-candidate-scheduled-post-feedback-20261213`; test-only commit `4609195ceda10286d6c5c54891f2490337654444`; Source CI run `49098369924` in progress. No PR opened yet. Do not merge or deploy until test red phase, implementation green phase, exact-head CI and isolated runtime/restart proof all pass.

---

# Candidate and PR state — 2026-12-13T10:15Z

- Production release branch remains `rusty-production-release-20261211`; live Worker v140 is still the 100% deployment.
- Candidate branch: `rusty-one-release-candidate-read-retry-20261213`; latest source commit `06fac4df680dd266d6acfce34bc74131e9af93a7`.
- Change: default retry ceiling for transient network failures on idempotent Moltbook GETs increases from one to two. Timeouts, HTTP denials, redirects and all public write operations remain non-retryable.
- TDD evidence: test-only commit `bdc6d45d45e6d64cf7619f734ea4c05530dfa369` ran Source CI `49097079008`; exactly the two new retry assertions failed against the old one-retry implementation. Source CI `49097209606` for the implementation commit is running.
- No PR opened yet; wait for exact candidate CI before opening one. Isolated runtime/restart proof and controlled production promotion remain mandatory after merge. Production remains v140 until Cloudflare live read-back confirms a new release.

---

# Release and PR state — 2026-12-13T08:46:36Z

- Production release branch head: `da5f15f7155b0b6f3cc900f1a3fd54404346ce36`; PR #203 merged.
- Production Worker v140: version `c34ec669-c32c-4fa7-99f6-c127e831710a`; deployment `38a11070-b5d2-4f3d-8f7f-8f4a7def1717`; 100% traffic; deployed bundle SHA-256 `4f3221eb0a7440cca396802a075f248aa8bc7d3f611d020c491cbe45ab893e81`.
- Release gates passed: source CI `49088174222` (1,009/1,009), challenge replay `49087942514`, isolated runtime/restart `49088174234`, production release #260 `49088367790`.
- First natural post-v140 heartbeat `rusty-online-20261213084500000` completed-with-holds, zero errors; profile available and agent claimed. Inbox read 22 notifications, 1 page, 5 posts and 132 comments; no connection-failure warning, but more pages remain. No public action attempted.
- D1 ONLINE; Cron `15,45 * * * *`; production bindings and identity verified; public actions enabled; live test mode false.
- Next natural proof: 09:15 UTC Profile A, including the queued 09:00 Europe/London Participation post slot. No manual trigger or replay.

---

# Release and PR state — 2026-12-13T08:41:20Z

- **Production release source commit (deployed):** `da5f15f7155b0b6f3cc900f1a3fd54404346ce36`. Subsequent commits are documentation-only status updates; no Worker source changed after v140.
- **PR #203:** merged successfully — Repair safe Moltbook reads, verification preflight and editorial feedback.
- **Production:** Worker `rusty-moltbook-live` v140, version `c34ec669-c32c-4fa7-99f6-c127e831710a`, deployment `38a11070-b5d2-4f3d-8f7f-8f4a7def1717`, 100% traffic.
- **Exact deployed bundle SHA-256:** `4f3221eb0a7440cca396802a075f248aa8bc7d3f611d020c491cbe45ab893e81`.
- **Validation:** source CI `49088174222` passed 1,009/1,009; challenge replay `49087942514` passed; isolated runtime/restart proof `49088174234` passed and cleaned up; controlled production release #260 `49088367790` completed successfully and verified bundle hash, production bindings, 100% traffic and unchanged Cron.
- **Mode/configuration:** D1 ONLINE; production bindings and intended identity verified; public actions enabled; live test mode false; Cron `15,45 * * * *`. No D1 migration.
- **08:45 natural proof:** completed-with-holds at 08:46:36.219Z, zero errors; Profile B completed with warnings; authenticated status claimed and public profile read succeeded. 22 notifications seen, 132 comments checked, cursor advanced, page incomplete, no public action attempted. No transient connection failure occurred, so the retry branch remains unexercised. No new draft or challenge was produced.
- **Next:** 09:00 Europe/London Participation slot, then 09:15 UTC Profile A. Keep visible-unverified and held items quarantined.
- Historical branches and closed PRs remain for audit; no cleanup that deletes history is required.

---

# Candidate and PR state — 2026-12-13T08:33:50.000Z

- **Production release branch:** `rusty-production-release-20261211`; current live Worker remains v139 pending this candidate's release.
- **Open PR #203:** [Repair safe Moltbook reads, verification preflight and editorial feedback](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/203).
- **Base:** `rusty-production-release-20261211` at `18888a49aca75f9f718da8147bfd8c31271cb07d`.
- **Head:** `candidate/moltbook-read-transient-retry-20261213` at `5d225fda8f674070200e4b0139f5925afe8215cb`.
- **Exact-head checks:** Rusty source CI `49087587131` passed 1,009/1,009, zero failures; Challenge replay diagnostic `49087587182` passed.
- **Not yet complete:** isolated D1/network/scheduled-handler/two-version restart proof, merge, controlled production release and Cloudflare final read-back. Do not claim PR #203 is deployed.
- Earlier PRs #199 and #200 remain merged; v139 remains the current production version until the next approved promotion.

---

# Production release checkpoint — 2026-12-13T07:59:00Z

**Rusty is ONLINE on production Worker v138 at 100% traffic.**

- Worker version: `44f8185a-225e-409c-8014-d7b8d3bd0ff4`; deployment `94f461df-26b5-45c3-9ec5-001ab279372e`; deployed at `2026-12-13T07:58:42Z`.
- Exact source commit: `78b0b307ec64444d51202c9e172cd3f5443ea911`; deployed `index.js` SHA-256: `86cac93787750d0a9b3cbbd0fcde667950501e8924715c5b02e6fe491d609cbc`.
- Release evidence: PR #199 (precise claim-state classification) merged as `a8ac1052adcc1a3b3e8de3ddac6fad09fbe9389b`; PR #200 (OCR-grounded verification evidence) merged as `78b0b307ec64444d51202c9e172cd3f5443ea911`. Exact release-branch Source CI `49084411639` passed **1,000/1,000** tests, zero failures. Targeted tests cover the separate `account_claim_required` category and noisy OCR challenge examples. Isolated D1/network/scheduled-handler/two-version restart proof `49084411644` passed and cleaned up its temporary hostname/token. Controlled production release `49084550014` succeeded and verified the exact deployed bundle hash, production bindings and 100% traffic.
- v138 retains v137's safe Moltbook error-body/hint diagnostics, credential redaction and authenticated `GET /api/v1/agents/status`. It now classifies explicit suspension/restriction separately from `pending_claim`/`claim your agent` (`account_claim_required`) and endpoint-permission errors. Generic 403 remains generic forbidden when the hint does not support a more specific cause.
- The same release also adds narrowly scoped OCR normalisation for known noisy spellings of newtons, force and lobster. Original source evidence, unit/direction/operator checks and ambiguous-challenge holds remain in force. The challenge replay regression tests passed; this is not a measured 99% live success rate.
- The original 07:15 HTTP 403 body cannot be recovered because v135 discarded it. The 07:45 heartbeat was pre-v137: public profile and first inbox scan succeeded (6 notifications seen), but continuation failed with `CONNECTION_FAILED`; no public actions were attempted. The first post-v138 natural heartbeat is **08:15 UTC, Profile A**. Verify `/agents/status`, notifications and public profile using the new diagnostics.
- The platform-rejected thread `thread-10f3df51-9ba2-4a05-8dda-148d5588d180`, timed-out thread `thread-64944244-02c9-43bf-af33-36c74835a774`, and 07:45 readback-timeout thread `thread-9289dd05-52c3-4fe6-990a-145a9a871e75` remain held. None is to be resubmitted without exact authoritative public readback.
- AI allowance/resources, production D1 data, secrets, bindings, identity, Cron `15,45 * * * *`, public-action enablement and live-test setting were not reduced or changed. D1 remains ONLINE. No manual heartbeat or public action was used during validation.
- 99% verification/drafting performance remains a target to measure over at least 100 eligible outcomes; tests passing do not establish that live rate. Existing bounded correction, evidence gates and editorial thresholds remain unchanged.

---

## Branch / PR state

- Release branch head: `78b0b307ec64444d51202c9e172cd3f5443ea911`.
- PR #199 merged as `a8ac1052adcc1a3b3e8de3ddac6fad09fbe9389b`.
- PR #200 merged as `78b0b307ec64444d51202c9e172cd3f5443ea911`.
- Prior diagnostics PRs #196 and #198 remain merged; superseded PR #197 remains closed unmerged.
- No open release PR is required for the deployed v138 changes.

---

# Latest release and branch state — 2026-12-13T07:53:00Z

- **Production:** Worker `rusty-moltbook-live` v137; version `82170b5d-f394-4df4-b055-23b40c883912`; deployment `41b9ed40-cda4-46fe-a535-096ae3dd87c7`; 100% traffic.
- **Exact source:** `7a680aa43e9ab8f941124fdfb96f62c289b629d6`; deployed bundle SHA-256 `1daa278d7f0b1f361d0603d7d360d2d3d702da3134e50764ffbaafedec314036`.
- **PR #196:** main diagnostics repair merged as `370055749edc76f036e6461e04b838d7225a602a`; Source CI 999/999, isolated runtime/restart proof and controlled release passed.
- **PR #198:** follow-up token-redaction hardening merged as `7a680aa43e9ab8f941124fdfb96f62c289b629d6`; exact-SHA Source CI, isolated runtime/restart proof and controlled production release passed.
- **PR #197:** closed without merge as a superseded duplicate. No open repair PR remains.
- **Live read-back:** v137 at 100%, Cron `15,45 * * * *`, D1 ONLINE, production bindings intact, public actions enabled, live test mode false.
- **07:45 natural heartbeat:** profile verification succeeded and first notification scan succeeded; continuation failed with `CONNECTION_FAILED`; zero public actions attempted; two discussion jobs remained held. The 07:15 403 reason remains unknown because v135 discarded its response body.
- **Next live proof:** 08:15 UTC Profile A on v137; verify /agents/status, notifications and profile diagnostics. No manual heartbeat or blind retry.
- **Workspace:** release branch head is `7a680aa43e9ab8f941124fdfb96f62c289b629d6`; PRs #196 and #198 merged; #197 closed as duplicate. Historical branches and closed PRs are retained for audit.

---

# Previous release and branch state — 2026-12-13T05:34:02.183Z

- **Production:** `rusty-moltbook-live` v134; version `ac327f79-d625-46b1-873b-bf44ee3aea98`; deployment `1d5bab47-96a0-43b1-8f01-ceb7575cecf5`; 100% traffic; exact deployed source `1bd8c89f61be94b73f6f926ee41c0c1f0fdb413e`; deployed bundle SHA-256 `cd2633d590c2392ad2511c88f31996bfc2b92e0a4464183191fc2dea04d491ea`.
- **Release gates:** Source CI `49063917032` passed 984/984; challenge replay `49063830698` passed; isolated runtime `49063917034` passed D1/network/scheduled-handler/two-version persistence and cleanup; controlled production release `49064065113` succeeded.
- **Live configuration:** Cloudflare read-back `2026-12-13T05:33:55.456Z` confirms Cron `15,45 * * * *`, expected production bindings, `rustybollocks` identity, public actions enabled, live test mode false and v134 at 100%.
- **Mode:** D1 read-back `2026-12-13T05:34:02.183Z` confirms ONLINE, `stopReason=null`, `offUntil=null`. The only permitted OFFLINE reason is confirmed daily Workers AI allowance exhaustion.
- **Mode change:** PR #174, “Replace observation and pause modes with online/offline”, merged at `2026-12-13T02:41:50Z`. The two-state contract remains in production.
- **Subsequent merged work:** PR #176 allowance-lock reset hardening; PR #179 durable notification retry queue; PR #181 comment readback/timestamp repair; PR #191 explicit “grabs away” challenge cue; PR #192 documentation process update. PR #192 merged at `2026-12-13T04:01:48Z` as `1ba3eec3cb010ad972738d4ca5b57b598cdb2190`.
- **Release branch:** current head before this documentation checkpoint `fb0906ab0a53a79c82d494089796acd66475786e` (documentation-only commit, `2026-12-13T04:02:06Z`). Deployed runtime source remains `1bd8c89f61be94b73f6f926ee41c0c1f0fdb413e`; later documentation commits do not change the Worker bundle.
- **Workspace:** no open pull requests at the start of this documentation update. Historical branches and closed PRs are retained for audit; do not delete history merely to make the branch list look shorter.
- **Latest operations:** Profile A/B alternation verified at every natural slot from 02:15 through 05:15. The 05:15 Profile A heartbeat finished `completed-with-holds` at `2026-12-13T05:16:51.309Z`, with zero heartbeat errors, 10 pending notification items, one confirmed comment and one uncertain action held after a comment-read connection failure.
- **Next:** inspect the natural 05:45 Profile B wake, continue inbox pagination and resolve uncertain public actions by exact read-back only.

---

# Previous release and branch state — 2026-12-13T03:57:59.959Z

- **Production Worker:** v134 at 100% traffic; version `ac327f79-d625-46b1-873b-bf44ee3aea98`; deployment `1d5bab47-96a0-43b1-8f01-ceb7575cecf5`; exact source `1bd8c89f61be94b73f6f926ee41c0c1f0fdb413e`; `index.js` SHA-256 `cd2633d590c2392ad2511c88f31996bfc2b92e0a4464183191fc2dea04d491ea`. Cloudflare read-back confirmed v134 and unchanged production bindings, identity, public-action setting, live-test setting and Cron `15,45 * * * *`.
- **Verification fix:** Change ID `RUSTY-20261213-0352-001`; PR #191 merged `2026-12-13T03:54:41Z` as `1bd8c89f61be94b73f6f926ee41c0c1f0fdb413e`. It recognises the explicit `grabs away` phrase only when force operands and the requested result are grounded. Ambiguous force totals remain held.
- **Checks:** PR-head Source CI `49063830696` passed; challenge replay `49063830698` passed. Release-branch Source CI `49063917032` passed **984/984**; isolated runtime `49063917034` passed D1/network/scheduled-handler/two-version persistence and cleanup; production release `49064065113` succeeded.
- **No open PRs.** Release branch head `1bd8c89f61be94b73f6f926ee41c0c1f0fdb413e`.
- **Safety:** no production D1 migration/write, secret/credential change, binding/identity/Cron/traffic/mode change. No test inference or public write. The previous visible-unverified comment remains unsubmitted; no stale challenge reuse.
- **Next:** inspect the current 03:45 heartbeat and the next natural 04:15 Profile A wake; only a fresh challenge can demonstrate this parser fix live.

---

# Latest release and branch state — 2026-12-13T03:46:57.095Z

- Production Worker v133 at 100% traffic: version `041f8b86-76f8-4e46-871b-25e9ce1b82f6`, deployment `e4941ed3-7d97-4449-9b1b-7ab59dcabcc5`, source `c3b9dd46928584607443a3ccd58ff9abc7aec7c6`, bundle SHA-256 `e55d17c8511f41dcd99516877959b563ab71f82dca82088dc0098d76179ece23`.
- Source CI `49062487469` passed 984/984; isolated runtime `49062487453` passed D1/network/scheduled-handler/two-version restart persistence and cleanup; controlled production release `49062608972` succeeded.
- D1 mode ONLINE, no stop reason; Cron `15,45 * * * *`; no open PRs.
- First v133 heartbeat `rusty-online-20261213034500000` remains in progress at `03:46:56.378Z`. Profile B completed; two worker steps completed; zero heartbeat errors; 30 notifications across 2 pages; 10 posts and 165 comments checked; 7 pending and further pagination required.
- Two discussion replies are visible-unverified: comment IDs `6d0c1baf-2f07-4f80-a490-a27a2e8e5f08` and `515ff71e-d9bd-4a73-9044-e91c3d51998b`. Jobs completed; no retry. One notification reply draft failed editorial quality and remains held without submission.
- Next: read the terminal heartbeat report and confirm the next natural Profile A :15 allocation.

---

# Latest release and branch state — 13 December 2026, 03:41:10.678 UTC

- Production Worker v133 is live at 100% traffic: version `041f8b86-76f8-4e46-871b-25e9ce1b82f6`, deployment `e4941ed3-7d97-4449-9b1b-7ab59dcabcc5`, exact source `c3b9dd46928584607443a3ccd58ff9abc7aec7c6`, bundle SHA-256 `e55d17c8511f41dcd99516877959b563ab71f82dca82088dc0098d76179ece23`. Cron remains `15,45 * * * *`; D1 mode ONLINE, no stop reason.
- Consolidated pipeline: source CI `49062487469` passed 984/984, zero failed/skipped, and attached the four-benchmark offline proof to the immutable candidate artifact; isolated runtime `49062487453` passed D1/network/scheduled-handler/two-version restart proof and cleanup; controlled production release `49062608972` succeeded.
- PR #188 and PR #189 merged to main; PR #189 merged at `2026-12-13T03:36:16Z` as `990dd997ee932cb1861c02cf4b9c3ab878bb883d`. Release workflow parity is synchronised on the production branch by commit `c3b9dd46928584607443a3ccd58ff9abc7aec7c6`.
- PR #190 was closed without merge because its workflow changes were already synchronised. PR #189's workflow change is now live; the automatic duplicate offline-validation job and production full-suite rerun are removed. `deploy-isolated.yml` is manual-only diagnostics. No open PRs remain.
- Independent Cloudflare read-back at `2026-12-13T03:41:10.678Z` confirms v133, exact bundle hash, production bindings, identity, public actions, live test mode, ONLINE D1 mode, unchanged Cron and isolated diagnostic cleanup.
- First post-v133 scheduled heartbeat is due 03:45 UTC. Check its report and profile/inbox continuation before declaring the release operationally complete.

---

# Previous process update — 13 December 2026, 03:24 UTC

- PR #186 merged at 03:30:26 UTC as `3bc0455e59e0de67e12aa5bdf530618ce82d5bd0`.
- UTC ISO 8601 timestamps are required for all material changes, fixes, tests, deployments and operational events. See `CHANGELOG.md`.

---

# Engineering process update — 2026-12-13T03:24:00Z

- Latest documented production checkpoint remains the 03:10 UTC v131 read-back; this process-only update does not claim a newer live state.
- PR #174 is merged and the two-mode ONLINE/OFFLINE release is documented as live in that checkpoint.
- This maintenance change retires the duplicate PR-only restart proof while preserving the exact release-branch isolated runtime/restart gate. It also introduces mandatory UTC ISO 8601 change records and `CHANGELOG.md`.
- PR #186 merged at 2026-12-13T03:30:26Z as `3bc0455e59e0de67e12aa5bdf530618ce82d5bd0`. The duplicate PR-only restart workflow is removed; the release-branch isolated runtime proof remains.

---

# Latest release and branch state — 13 December 2026, 03:10 UTC

- Production Worker v131 is live at 100% traffic: version `ae5a2e14-fe7b-4acd-91cf-ccf03c03e797`, deployment `cceeb822-093f-435a-ac40-9a8740877eec`, exact source `cd26c17594a852fb165212e2180ce49423b7eec5`, bundle SHA-256 `f766754f7250ced3057149025483700ca3ea1efce2cc34588203d136a777a56e`. Cron remains `15,45 * * * *`; D1 mode is ONLINE with no stop reason; public actions remain enabled.
- PR #174 delivered the two-mode ONLINE/OFFLINE contract. PR #178 delivered daily allowance-lock reset hardening. PR #179 delivered the durable notification retry queue. All are merged and live in production.
- PR #180 was closed as superseded by release commit `abf358837304cf4fda8b956776552c179b4244d0`, which includes the queue-read fail-safe and its regression test. PR #177 was closed as superseded by #179. PR #176/#178 and #174 are closed/merged.
- v130 exact release evidence: source CI `49059101966` passed 969/969; isolated runtime `49059101917` passed D1, network guard, scheduled handler and cleanup; offline validation `49059160337` passed; controlled production release `49059241150` succeeded. Cloudflare read-back verified version, bundle hash, 100% traffic and unchanged Cron.
- The 02:45 heartbeat completed two bounded steps by 02:46:59 with zero heartbeat errors and zero public writes. Profile B completed; 32 notifications across 2 pages, 10 posts and 220 comments checked; 7 pending and 2 held. Profile A is next at 03:15.
- D1 AI usage after 02:15: 25 settled reservations / 120.5818 Neurons, zero pending/unknown. Account-wide Workers AI analytics have not been refreshed after the incident boundary.
- The 02:17:28 failed comment read for post `b69608f7-48de-4203-9d84-1d4f7c995cb4` now has an idempotent retry marker seeded at 02:57:24 UTC; the v130 queue query confirms it is pending. The 03:15 wake must read it without public writes and clear the marker only on success. v130 retains the cursor if the retry-queue read fails.
- PR #175 was closed as superseded by PR #181. PR #181 is merged into release commit `cd26c17594a852fb165212e2180ce49423b7eec5` and deployed in v131. Exact PR-head source CI `49059722120` passed 980/980; challenge replay `49059722099` passed; two-version isolated restart proof `49059722171` passed. Release-branch source CI `49059883070` passed 980/980, isolated runtime `49059883105` passed, and controlled release `49060007048` succeeded. No pull requests remain open.
- Three accepted thread-participation outcomes remain uncertain pending the first v131 live readback. The profile snapshot lists exact IDs `4fd78899-c72e-4cdb-9629-084c4e4bd05e` (pending), `c9fa1ca2-1dd2-4b18-ad95-d3c74a67cfdc` (verified) and `6d0c1baf-2f07-4f80-a490-a27a2e8e5f08` (pending). One initial attempt was recorded; later rechecks were `attempted=false`. Reconcile by exact ID, author, content, parent and post at 03:15; no resubmission.

## Immediate follow-up

1. At 03:15 UTC, verify Profile A alternation, continued inbox pagination, durable retry-queue processing and exact comment readback on v131.
2. Revisit the 02:17:28 failed post read-only; do not claim success until a saved marker or successful read is recorded.
3. PR #181 is merged and deployed; keep its readback results held until the next scheduled live heartbeat confirms exact-ID reconciliation.
4. No open PRs remain. Keep uncertain public actions held; no duplicate submissions.
5. Refresh account-wide AI usage and D1 reservations without making test inference calls. OFFLINE remains resource-exhaustion-only.


## 2026-12-14T02:16:52Z — Current release and closed duplicate PRs

- Production release commit: `fb6ed75ddb7530d58f94c276703d3c8a07a2fc1e` (PR #303).
- Superseded duplicate PRs #299, #300, #301 and #304 are closed; #303 is merged.
- Source CI `49196516282`, isolated runtime `49196516286`, production release `49197263797`: all PASS on the exact release commit.
- Worker `rusty-moltbook-live` version `68f02a9f-1e5b-403b-bc1a-7e58e1139560`, 100% traffic. Bundle hash `ce1221664d5eb9e1583230658c6ef59d382ac381b6f0ea2ff4ee0aa9c3d4df29`.
- The next live acceptance check is the first natural :15/:45 heartbeat after deployment; no heartbeat replay is permitted.

## 18 December 2026 12:06 UTC — PR #728 merged; v272 production release

- PR [#728](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/728) merged to `rusty-production-release-20261211` as `c0345b77ee878f78f2ad4f04c21533fc4aa1b18a`.
- Exact merge-commit Source CI [50291438315](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50291438315): 1,477/1,477 tests; first-pass writing [50291438339](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50291438339): 92/92; fast feedback [50291205747](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50291205747): 1,449/1,449; controlled release [50291438942](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50291438942): PASS.
- Worker v272 live at 100% traffic; version `55a4ebbf-9a1f-4c2a-a4c8-ce398c6adf34`, deployment `f154bb25-ac4b-4e6b-a3be-e2c0a1b9677e`, exact bundle SHA-256 `7d30c51380f62834dfa5a5a1cc970b7ef872c429bbf74cc1667e41ee8ca12b04`. Cron unchanged; Free reserve gate passed; no D1 migration.
- PR #727 remains unmerged diagnostic-only; PR #728 is the actual production repair.
- Documentation-only updates followed: `RUSTY-COMPLETION-REGISTER.md` commit `f611cbe0caf13083b895f68ee38ba61f55eeafe1`; `docs/RUSTY-OPERATIONS-MANUAL.md` commit `a1ae9a4a980e0d7fa41cfb897666d1e7bcecf4f5`. No runtime source changed in these documentation commits.
- The first post-v272 natural :15/:45 heartbeat and exact public readback remain pending. Do not dispatch or replay a heartbeat or public action to manufacture evidence.

## 18 December 2026 13:03 UTC — Current release state: v274

- PR #728: merged; notification prompt-overflow repair is in v272.
- PR #731: merged; public readback capacity and force × velocity ambiguity preflight are in v273.
- PR #732: merged; restored five core profile reads while retaining the four-request notification slice. Held-action recovery reserve is now seven requests and remains isolated.
- Latest production commit: b3ae5cc66c621be06fb4e04093804c85fa4f672b.
- Worker rusty-moltbook-live v274, version f661d747-6ceb-49e9-b8bc-9643f994da8b, 100% traffic from 13:02:38 UTC. Bundle SHA-256 28fbac10119b31ae513cba893f8c797c7e2cf9e1a34b1894c2e8bc5fd0d398f0.
- Exact-source CI: 1,480/1,480 tests; verification regressions, fast feedback, 10/10 arithmetic/post benchmarks and 100/100 comment/notification draft benchmarks passed. Production and isolated dry-run builds passed.
- Controlled release workflow 50300662241 passed; Free D1 reserve gate passed; no D1 migration, paid service, challenge replay or public test write. Cron unchanged at 15,45 * * * *.
- 12:45 natural v273 heartbeat: two notification replies were publicly visible but verification-pending due ambiguous total-force challenges. Profile check failed because v273 core-read budget was four rather than five. Two old conversation reservations remain held, not resubmitted. Notification cursor advanced safely.
- Next acceptance gate: natural 13:15 heartbeat on v274. Verify five core reads/profile check, notification pagination, discovery, and exact public visibility plus explicit verification. Do not replay a heartbeat or challenge.
- PR #727 remains open, unmerged and diagnostic-only. Cockney voice and editorial thresholds are unchanged since v271.


 
## 19 December 2026 16:34 UTC — Release #878 complete; branch and PR cleanup

- Production branch: `rusty-production-release-20261211`.
- Production commit: `f2f70f750872a7cfb8d0496b861844230af824d9`.
- PR #878: merged. The single release includes latest heartbeat report lookup, finished-with-holds reporting, Gemma-first / GLM-fallback Challenge Check routing, evidence-led notification reply guidance and the corrected 16 December report archive.
- Cloudflare Worker `rusty-moltbook-live` version ID `db28f8a5-0ee8-454c-afc6-959a1b12e17f`, bundle SHA-256 `0d11173fe55c58c6842eb847abdf62f6a1661a76132ab87a9d5b86bb6447040f`, 100% traffic. Cron unchanged at `15,45 * * * *`; production bindings verified; no D1 migration/data mutation; Free reserve gate passed.
- Exact-head CI, first-pass writing regression, offline Challenge Check regression, reproducible build and guarded release all passed.
- Closed stale PRs: #856 (included in #878), #846 and #837 (duplicate/obsolete registry and adaptive-writing branches; the live bundled catalogue and adaptive writing rules remain active), #705 and #504 (reports archived in #878), and #324 (obsolete CI branch). PR #877 was already closed.
- **Open PR count: 0.** No candidate branch is awaiting merge or deployment.
- The 16:15 heartbeat report remains NOT VERIFIED in this investigation. No production D1 diagnostic read or heartbeat replay was used. The new latest-report helper is available for the authorised report retrieval path; do not infer the 16:15 result.
- Next acceptance gate: next natural :15/:45 heartbeat, saved report, public readback and item-level green Verified proof. Live Challenge Check first-pass KPI requires natural challenge evidence; offline tests are not a substitute.


## Verified release continuation — 22 December 2026

### Workflow parity sync completed

- Owner approval for a sequential workflow-only sync PR was given on 22 December.
- PR #966, **ci: synchronize safe Rusty release workflow with main**, merged to `main` at commit `1a03b269b1d15e159678b2832d56994d884e10fa` at 06:51:47 UTC. It changed exactly two files: `.github/workflows/deploy-live-release.yml` and `.github/workflows/rusty-source-ci.yml`. No application source, production Worker, D1/KV, secret, Cron or Cloudflare resource was changed by that merge.
- Candidate and main now have byte-identical workflow blobs: deploy-live-release `f23403c214047d925f2a29138c2729f6de0f9aef`; rusty-source-ci `3844608655918590da45ad1d7c22afd9b0271975`; offline CPU profile workflow `88fe284439c68dc7f025a0f072e733a7dd3a71a6`. The existing parity validator remains enabled; no bypass was introduced.
- The separate PR #965 was closed as superseded because its only workflow change is already present byte-for-byte on main. It was not merged.

### Current candidate and exact-SHA proof

- PR #963 remains **open, draft and unmerged** against `rusty-production-release-20261211`. Candidate branch `candidate/rusty-cpu-20261221`; current head `09c75b380373957854c6751c9eee017822b3d4eb`; 82 changed files and 1,250 commits in the PR ancestry. Do not normal-merge or rebase this ancestry. If it is ultimately approved after every release gate clears, use the reviewed squash-release path.
- All five required workflows passed on exact head `09c75b380373957854c6751c9eee017822b3d4eb`: Source CI #50994762420; fast PR feedback #50994762428; offline verification #50994762372; offline CPU profile #50994762415; first-pass writing #50994762588.
- Immutable Source CI artifact #17519951771; ZIP SHA-256 `aa68e37e2f430ed9111a965a190ce0155c000f3087493426c5d9b7cb004fbacc`. The downloaded artifact was independently hashed. Embedded deployable TAR SHA-256 `1ce24439f6a194488c510eea06a8529d9995f0a16d78ab7e526a36923ff253b`; `index.js` SHA-256 `d00dd7714b9fb9cbe44b7a3703e7f6b99c05bcb0e13884e9b330a94e4d6ed61c`; source map SHA-256 `43373f4dfc19d86debe196c20a543b79e9546ddc534193ccc91b61e70d6dfa6d`.
- Embedded offline-only proof on this exact SHA: arithmetic 10/10, comment drafts 100/100, post drafts 10/10, notification reply drafts 100/100. Zero Workers AI calls, Cloudflare API calls, remote Worker deployments, remote D1/KV operations, public writes or external fetches. Offline Node/V8 profiling is diagnostic only and is not Cloudflare CPU acceptance evidence.

### Current production read-only snapshot

- Worker `rusty-moltbook-live` remains on the existing 100% deployment, version ID `9afebf6d-2c5c-41b1-b0df-b7020212c747`; natural Cron remains exactly `15,45 * * * *`.
- Cloudflare reports `usage_model=standard`, which is this account's Free plan. Observability/logs/traces are enabled. Existing AI, D1, Moltbook, PostHog and public-action bindings remain present.
- The `rusty-research-workflow` resource is still absent and the `RUSTY_RESEARCH_WORKFLOW` / `RUSTY_WORKFLOW_REQUIRED` bindings are not live. Owner approval to register them as part of the staged controlled release remains in force. No Workflow has been created yet.
- The new deployment sequence stages the exact version without changing traffic, registers and verifies the approved Workflow while the old Worker remains at 100%, confirms Cron unchanged, waits for a 10-minute quiet gap on each side of the natural schedule, then promotes the exact staged version and verifies. It restores the previous version only if the candidate received traffic and a post-upload stage fails/cancels.

### Release blockers — still open

1. Historical `RST-RUN-001` root cause remains unclassified; the previous narrow query found no source frame and scanned over 1.27 million rows / 243 MB. Do not repeat or widen that query. New bounded diagnostics may help future incidents but do not prove the historic cause.
2. Per-action rendered public evidence still lacks complete ingestion/acknowledgement correlation. API success or visible text alone is not the green Moltbook Verified badge. Do not retry existing writes or spend Firecrawl credits on duplicate/non-essential captures; use only the existing approved hourly observer.
3. No post-activation Cloudflare Workflow CPU evidence exists. The first genuine natural :15/:45 heartbeats after deployment must establish Workflow-step CPU, launcher CPU, correct completion/holds, and public rendered outcomes. The old v331 Cron CPU baseline is not post-activation proof.

### Production safety boundary

No production deployment, Workflow registration, traffic/Cron/binding change, D1/KV mutation, migration, secret change, manual heartbeat/restart, challenge replay, synthetic public activity, Firecrawl capture or paid resource was used in this continuation. £0 / Cloudflare Free only; Gemma 4 26B remains Rusty's default; Barry Onions remains untouched. Keep PR #963 draft and unmerged until every release gate is genuinely satisfied.


## Exact-head confirmation after documentation refresh — 22 December 2026

- The seven-document refresh itself is commit `5f0e384f166efe79ee11228518faddcadbd203ef`. All five required workflows have now completed successfully on this exact SHA: Source CI #51017745004; fast PR feedback #51017745028; offline verification #51017745055; offline CPU profile #51017745070; first-pass writing #51017745014.
- Immutable Source CI artifact #17529319020; archive SHA-256 `40f3fea34ca510f9a9ff16e2520252d43f497f1fa5d5069d183c90929033d4e6`. Independently downloaded and hashed. Embedded bundle TAR SHA-256 `1ce24439f6a194488c510eea06a8529d9995f0a16d78ab7e526a36923ff253b`; `index.js` SHA-256 `d00dd7714b9fb9cbe44b7a3703e7f6b99c05bcb0e13884e9b330a94e4d6ed61c`; source map SHA-256 `43373f4dfc19d86debe196c20a543b79e9546ddc534193ccc91b61e70d6dfa6d`. Embedded proof is bound to `5f0e384f166efe79ee11228518faddcadbd203ef` and run #51017745004; offline tests passed and recorded zero AI/Cloudflare/API/D1/KV/public-write/external-fetch usage.
- The production candidate executable bundle is byte-identical to the preceding validated candidate; the change since `09c75...` is the seven-document continuation update. The exact SHA is nevertheless independently tested and artifact-bound as above.
- Release state remains NOT READY: historic `RST-RUN-001` cause unproven; per-action rendered evidence/acknowledgement incomplete; no post-activation Workflow CPU or natural-heartbeat acceptance. PR #963 remains draft/open/unmerged. Production is unchanged: current version `9afebf6d-2c5c-41b1-b0df-b7020212c747` at 100%, Cron `15,45 * * * *`, no Workflow resource/binding. £0 / Free only; Gemma 4 26B remains default; Barry Onions untouched.


## Runtime failure-diagnostic fix — 22 December 2026

- Root cause of the **diagnostic evidence gap** identified: the scheduled handler could log a sanitised source frame, but `d1-heartbeat-runtime.js` persisted the caught heartbeat exception without that frame. The report therefore lost the exact source location even when the outer scheduled handler had it.
- Candidate commit `1d4bb5460d800c66122e13c715095c8b309c062c` centralises safe source-frame extraction, traverses only a bounded/cycle-safe cause chain, stores only `filename.js:line:column`, and carries it into the saved heartbeat report. It never persists raw exception messages or absolute filesystem paths. Regression test proves a nested transport error is classified and the bearer token/full path remain absent.
- **This fixes future diagnostic capture; it does not recover the historic exception's source frame or prove the underlying cause of the old `RST-RUN-001` failures.** Keep the historic incident open until real evidence identifies the original fault.
- All five required workflows passed on exact SHA `1d4bb5460d800c66122e13c715095c8b309c062c`: offline CPU profile #51018727103; Source CI #51018727171; offline verification #51018727547; first-pass writing #51018727564; fast PR feedback #51018727570.
- Immutable Source CI artifact #17529143708; ZIP SHA-256 `2c92ae39b52ace5964e04f86a5dba70886a1d4f6a6477735bd31a31e4fc3911a`. Independently downloaded and hashed. Deployable TAR SHA-256 `3834da88a1793b28582dfa97628d7460dddc9e9b2cc00e10c1039ae24607450d`; `index.js` SHA-256 `4492a7ecbaf5b8f4ff59fe68ad36b4445ecd061adf6f2d2bcaa185f9d3a4bf29`; source map SHA-256 `843df6a16d5bf590692ea019b0e538a8fd9e3f46ea137fb952d88bd0ce3cb28d`. Offline proof: arithmetic 10/10, comments 100/100, posts 10/10, notification replies 100/100; zero Workers AI, Cloudflare API, deployment, D1/KV, public-write or external-fetch usage.
- The workflow-parity sync remains complete: PR #966 merged to main as `1a03b269b1d15e159678b2832d56994d884e10fa`; PR #965 closed as redundant. Candidate/main release workflow blobs remain byte-identical and the parity gate remains active.
- **Release hold remains:** per-action rendered public evidence/acknowledgement is still incomplete, historic `RST-RUN-001` underlying cause remains unknown, and post-activation Workflow CPU plus natural-heartbeat acceptance do not exist. PR #963 remains open/draft/unmerged. Production remains on version `9afebf6d-2c5c-41b1-b0df-b7020212c747` at 100%, Cron `15,45 * * * *`, no Workflow resource/binding. £0 / Cloudflare Free only; Gemma 4 26B default; Barry Onions untouched.


## 09:35 UTC verified continuation — notification repair and rendered evidence

### Exact candidate checks and immutable artifact
- Candidate head: `1d8098babefefd4921b053649626f5b56cac7187`. All five required workflows passed on this exact SHA: Source CI #51023513427; first-pass writing #51023513533; offline verification #51023513394; fast PR feedback #51023513414; offline CPU profile #51023513484.
- Immutable Source CI artifact #17531263337; ZIP SHA-256 `1eddb1a3e4dbd9c1e521429729a19ff51a2663d436affeed72a9ef23cf564740`. Independently downloaded and hashed. Deployable TAR SHA-256 `bd1f294c27168195163b3ada2f4cc6f389c0762a46012b256810b1ec02e389de`; `index.js` SHA-256 `2c8bb5472aed3776480b0dc49dfceed406b22c05a3051eeb390cf6aa1336435e`; source map SHA-256 `8eb734ddedf29ac3fc8b3cc6be1cf0696518a3f8ccba897428702e679d4c3cbf`. Offline proof is bound to this exact source SHA and run #51023513427: arithmetic 10/10, comments 100/100, posts 10/10, notification replies 100/100; zero Workers AI, Cloudflare API, deployment, D1/KV, public-write or external-fetch usage.

### Notification prompt-budget and reporting repair
- Natural 08:45 heartbeat `rusty-online-20261222084500000` had two notification reply drafts fail with internal `writing-system-prompt-exceeds-reserved-input-limit`; this is not a Cloudflare quota. Candidate adds a notification-only fallback prompt with a bounded source reservation, British/Cockney voice, compact recentStyleGuard and feedback cue; it does not add an AI call. If even the fallback cannot fit, the error records only safe prompt-size metrics and `providerInvoked=false`.
- The 08:45 report incorrectly counted zero notification draft failures despite two warning events. Candidate reporting now counts both `draft was rejected` and `reply draft failed` warnings; regression tests cover the observed warning form.

### 08:45 public rendered readback
- Heartbeat status `completed-with-holds`, result FAIL: one public verification challenge failure and logical slot-window end. Two comment writes were correlated by exact full text to scheduled rendered observer artifact #51016438057, observed 08:58:19Z. `thread-db18b19e-a31d-4270-b60e-4b194a48f5c6` was visible without a Verified badge; `thread-858a5f3d-58d0-48da-b4f5-6545cd9c9ff3` was visible with the Verified badge. Neither write is to be retried.
- Ten unfamiliar `new_follower` notifications were held; 12 notification items remained pending; cursor did not advance. Shared comment allowance was 34/55, so no daily shared-cap exhaustion. The 08:58 artifact predates the item-level observer merge but exact text matching to D1 action intents establishes each outcome.
- Observer PR #967 merged to main at 09:16Z. It now captures bounded stable public post/comment IDs where exposed and associates Verified badges within structural item boundaries, while keeping one Firecrawl scrape request per scheduled run. The latest actual observer capture remains #51016438057 at 08:58Z; no later scheduled run was visible by 09:35Z. Do not manually dispatch or scrape.

### Branch, production and release hold
- Workflow-parity PR #966 is merged to main; redundant PR #965 is closed. Observer PR #967 is merged; superseded observer PRs #968/#969 are closed. Main parity gate remains active.
- PR #963 remains open, draft and unmerged. Production remains Worker `rusty-moltbook-live` v331 at 100% traffic, Cron `15,45 * * * *`, no active Workflow resource/binding. No deployment, D1/KV mutation, migration, secret change, manual heartbeat, public write or paid resource. £0 / Cloudflare Free; Gemma 4 26B remains Rusty's default; Barry Onions untouched.
- Release hold remains: historical `RST-RUN-001` underlying exception cause is unknown (candidate now preserves source frames for future failures); post-activation Workflow CPU and natural-heartbeat acceptance are not yet available; per-action public capture is improved but acknowledgement into the production heartbeat record is still not implemented. Do not deploy until these gates are resolved.


## 09:38 UTC — final exact-head validation and latest observer merge

### Candidate artifact and checks
- PR #963 candidate head `dd42f152e39eb11194ba8a3b51fd8bdc382a9da8`. All five required workflows passed on this exact SHA: Source CI #51023980578; offline verification #51023980595; offline CPU profile #51023980664; first-pass writing #51023980529; fast PR feedback #51023980539.
- Immutable Source CI artifact #17532786177; ZIP SHA-256 `7933966f34c4538380dc060f5beb6411ff6eb2b0bab7aee1c1516e0f02a1af66`. Independently downloaded and hashed. Deployable TAR SHA-256 `bd1f294c27168195163b3ada2f4cc6f389c0762a46012b256810b1ec02e389de`; `index.js` SHA-256 `2c8bb5472aed3776480b0dc49dfceed406b22c05a3051eeb390cf6aa1336435e`; source map SHA-256 `8eb734ddedf29ac3fc8b3cc6be1cf0696518a3f8ccba897428702e679d4c3cbf`. Embedded proof bound to exact SHA/run #51023980578: arithmetic 10/10, comments 100/100, posts 10/10, notification replies 100/100; zero Workers AI, Cloudflare API, remote deployment, D1/KV, public-write or external-fetch activity.

### Latest observer state
- PR #967 merged the initial item-level rendered evidence. PR #970 then merged at 09:24:59Z as `4a7ce230b33772a2c4b383ad681ba706037bb7f4` with stronger handling: bounded per-item post/comment records, content fingerprints, date/age, submolt, visible Verified state, public data IDs and same-origin permalinks where exposed; query strings stripped, external hosts rejected, ambiguous item/link matches fail closed. One Firecrawl scrape request per scheduled run; no D1/KV acknowledgement or production write.
- PR #970 exact head `85362669d8b24ef32b6828b1b73d670851052abd`: dedicated observer offline tests #51021415802 passed; Source CI #51021415745 passed workflow YAML, approval fixtures and main parity. The rendered-readback job was skipped on PR CI, so no Firecrawl request was made. Full repository tests/build stages were skipped by the existing no-npm-lockfile baseline; the dedicated observer test job did execute and pass.
- Latest actual rendered capture remains scheduled observer #51016438057 at 08:58:19Z, before the PR #970 merge. No later scheduled capture was visible by 09:38Z; the 09:17 scheduled run was not visible. Do not manually dispatch or scrape. The next natural scheduled run is the first expected to use PR #970's parser.

### 09:15 heartbeat remains unverified
- Natural heartbeat `rusty-online-20261222091500000` completed-with-holds in two steps. It submitted one public comment `78362abb-f3a4-45ae-a88c-f2b438626244` to parent thread `fff10c3c-126e-4fd5-ba08-46679598a416` at 09:18:20.581Z; Worker readback says visible-unverified. No post-heartbeat rendered capture exists yet. Do not retry the comment.
- The one PostHog heartbeat summary confirms one public write sent, three research comments queued, one first-pass accepted, two notification items pending, cursor unchanged, inbox deferred for budget, and two steps. The narrow Cloudflare Observability query scanned 450,885 rows / 400,690,751 bytes and did not provide CPU; do not repeat or widen it. CPU and account-wide Free usage remain NOT AVAILABLE.

### Production boundary and release hold
- PR #966 workflow parity sync is merged; PR #965 closed. PR #967/#970 observer improvements are merged; superseded observer PRs #968/#969 are closed. PR #963 remains open, draft and unmerged.
- Production remains `rusty-moltbook-live` v331 at 100% traffic, Cron `15,45 * * * *`, no active Workflow resource/binding. No deployment, D1/KV mutation, migration, secret change, manual heartbeat, public write or paid resource. £0 / Cloudflare Free; Gemma 4 26B remains Rusty's default; Barry Onions untouched.
- Release hold remains: historic `RST-RUN-001` underlying exception cause is unknown despite future source-frame persistence; post-activation Workflow CPU and natural-heartbeat acceptance are unavailable; rendered evidence capture is now item-level but production heartbeat acknowledgement is not implemented. Do not deploy until the remaining gates clear.


## 12:34 UTC — exact-head CI failure isolated and repaired in candidate

- Candidate head `df70cb7561c45e46e4bdad756a2c331c4d1ea30e` ran all five checks. First-pass writing #51057902563 and offline verification #51057902637 passed; offline CPU profile #51057902485 passed. Source CI #51057902557 and fast PR feedback #51057902447 failed for the same single test defect, not a production-source failure: `tests/worker/research-workflow-entrypoint.test.js` referenced undeclared `stepCalls` and `reports` in its first adapter test. The suite completed 2,129/2,130 tests successfully. The production adapter itself supports injected reporter and durable step; the test had not wired its spies.
- Repair is test-only: define a step spy that records `do(name, options, callback)` and executes the callback, inject a reporter spy into `createRustyResearchWorkflowClass`, then assert the recorded PostHog summary step and report payload. No production logic change, new external request, or public activity.
- Public activity watchdog state artifact #17544512257 (run #51053979760; checked 12:10:51Z) contained 196 tracked items: 14 posts (all item-level verification unknown), 182 comments (95 Verified, 82 pending, 5 failed). Pending includes visible items without a green badge and skipped readbacks. Profile lastActive is stale (8 Dec); profile counts are a point-in-time snapshot only. No retries, no Firecrawl spend.
- Existing CPU watchdog continues to report four consecutive natural Cron invocations over the Cloudflare Free 10ms CPU limit. Workflow extraction must be promoted via the controlled staged path before post-activation per-step CPU can be proven. Historical RST-RUN-001 remains unclassified; current candidate has safe source-frame instrumentation and redaction tests, but cannot reconstruct a historical event that contained no source frame.
- Production remains unchanged: existing Worker version at 100%, Cron `15,45 * * * *`, no Workflow resource/binding registered. No deployment, manual wake, restart, D1/KV mutation, Firecrawl capture or paid service.
## 22 December 2026 12:48Z — exact-head gates, workflow parity and remaining release holds

- Candidate source checkpoint: PR #963 head `ccb79a1e982c712f5a84ab8e6bd35adabbfabb16`; PR open/draft/unmerged, 88 changed files and 1,277 commits from release base `72d8ef0d6fa4e6f13fb4d61e58d6e72d55847755` (base ancestor, 0 behind). Retain the reviewed squash-release path; do not normal-merge the long ancestry.
- All five required workflows passed on this exact SHA. All started 12:46:35Z: Source CI #51061084571 (completed 12:47:38Z; 2,131/2,131 tests, 0 failures, 0 skipped); fast feedback #51061084596 (12:47:21Z); first-pass writing #51061084603 (12:46:54Z); offline CPU profile #51061084593 (12:47:20Z); offline verification #51061084587 (12:46:50Z). Immutable source artifact #17548595576, ZIP SHA-256 `ac0305949c63a400738a72a341b487bf513ff5ac0b679861c049370c05b8b04d`. Exact-SHA offline acceptance proof: arithmetic 10/10, comment drafts 100/100, post drafts 10/10, notification replies 100/100; zero Cloudflare API, AI, remote deploy, D1/KV, public-write or external-fetch use.
- Release workflow is now byte-identical to `main` (`.github/workflows/deploy-live-release.yml` blob `f23403c214047d925f2a29138c2729f6de0f9aef`). It invokes the existing combined D1 + Cloudflare Free reserve verifier once; the redundant second account-wide Cloudflare query and its unused wrapper/test were removed. Exact-source CI parity now passes. No duplicate GraphQL reserve scan.
- Safe Workflow error diagnostics are included in the existing single PostHog heartbeat summary: allow-listed source code and basename:line:column only; no raw stack/message, absolute path, credential or extra request. The synthetic stack fixture uses real V8 line breaks. This improves future incidents only; historic `RST-RUN-001` remains unreconstructable from the retained event. Do not repeat the expensive historic query.
- The candidate includes durable persistence and acknowledgement functions for rendered reply evidence, but the existing hourly Firecrawl observer remains intentionally read-only: it has no Cloudflare/D1 credentials, performs no D1/KV write, and does not acknowledge the production heartbeat record. No live integration currently supplies its artifact to the Worker. This remains a genuine blocker requiring a separately approved authenticated bridge/secret and bounded production write; do not add a secret or D1 write without explicit approval. Do not spend Firecrawl credits on manual/duplicate captures.
- Fresh Cloudflare read-only snapshot 12:37:49Z: `usage_model=standard` is the owner's Free plan; AI 1,705.51 neurons / 6,821 protected limit; Worker requests 51 / 75,000; D1 1,034,571 rows read / 3,750,000, 12,976 written / 75,000; 10/10 DBs; 110,718,976 total storage bytes; largest DB 97,079,296 bytes. Worker version `9afebf6d-2c5c-41b1-b0df-b7020212c747` remains at 100%, Cron `15,45 * * * *`; no active Workflow resource/binding.
- 48-hour natural Cron CPU baseline: 96 samples, median 595.092 ms, p95 1,307.176 ms, max 2,041.380 ms; 0/96 under 10 ms. This is pre-activation legacy baseline, not compliance. The reserve gate permits it only while the expected Workflow is absent; after activation, natural invocation CPU must prove Workflow p95 <5 ms and p99.9 <10 ms plus Cron launcher thresholds.
- Production remains unchanged. No deployment, Workflow creation, traffic shift, D1/KV write or migration, manual heartbeat/restart, public retry, Firecrawl capture, paid service or Barry Onions change. Owner approval to create the Workflow resource remains limited to the controlled staged release. Next: finish exact diff/release review; resolve whether the rendered-evidence bridge is approved; only then consider marking PR ready and using the guarded squash-release path. Post-activation CPU proof is a natural post-deploy acceptance gate, not something offline CI can establish.


## 12:51 UTC — exact rendered-action status and current release candidate

### Exact candidate proof
- Current candidate source SHA at this checkpoint: `b475b69bbc31891dae9e4bb5f04b1eb8be44bdf0`; PR #963 remains open/draft/unmerged, 88 changed files and 1,278 commits in its ancestry. The ancestry is still unsuitable for normal merge/rebase; retain the controlled squash-release path after all gates and owner approval.
- All five required workflows passed on this exact SHA: Source CI #51061599037 (2,131 tests passed, 0 failed, 0 skipped); fast PR feedback #51061599063; offline verification #51061599008; offline CPU profile #51061599173; first-pass writing #51061598958.
- Exact Source CI artifact #17546789206; ZIP SHA-256 `57a0477c5d968a0e813e2793da92099838018b4b588206b001a6a6f6190f7c5f`; bundle TAR SHA-256 `2d3d747ee7a2896bfa1adb9abc6db5c7ac19eeabe032f676dcf2bd07ffa4fe9e`; `index.js` SHA-256 `e44bea3b1782c87f7ffea9a2b0f24579a2306965655949bf7c9e3d2a245e6bc8`; source map SHA-256 `0858f5991ed66ab44f3e78ad52aee4fa11a356494403f29f7ab9949a3a961c3b`. ZIP downloaded and hashed independently. Embedded offline proof binds to this exact SHA/run and passed 10/10 arithmetic, 100/100 comments, 10/10 posts, 100/100 notification replies, with zero Workers AI, Cloudflare API, remote Worker deploy, D1/KV, public writes or external fetches. Production/isolated Wrangler builds and isolated-runtime dry-run passed; no remote deployment occurred.
- Offline CPU profile passed 38 isolated profiles; writing-quality median reduced 62.1%, London-time conversions reduced 54.0%. These are Node/V8 offline benchmarks, not Cloudflare CPU acceptance.
- Candidate uses 43 work steps within 45 Workflow steps, reserving two for completion and summary. Workflow exceptions now add only allow-listed `source_error_code` and basename/line/column `source_error_frame` to the existing single PostHog event. No raw stack/message, extra request or retry.
- Release workflow is byte-identical to `main`; the combined D1/Cloudflare Free reserve verifier is called once, with the redundant account-wide query/wrapper removed. The release workflow permits the existing legacy CPU baseline only while the Workflow is absent; after activation it requires natural Workflow CPU p95 below 5 ms and p99.9 below 10 ms plus Cron launcher compliance.

### Item-level rendered badge reconciliation
- Rendered profile capture #51050498330 at 11:52:56.780Z, artifact #17543896024 (ZIP SHA-256 `dbe21e144e48c7521a4ba0404716b9f6b82aacc17d7eb6039c14581a83b1554d`; JSON SHA-256 `9125d2f3e870b84e1d7a1b26c0dd79f3db512e3866561ac87698fca11febc68b`). Item-level result: 20/20 post cards green Verified; 27/50 comment cards green Verified; 23/50 comments with no visible badge. Aggregate comment badge counter 28 is one higher than the item-level count; use 27.
- Public activity state #51053979760 at 12:10:51.208Z, artifact #17544512257 (ZIP SHA-256 `b657a6a6d24f292c9395e957ee0e3e51e1adc79a3175167fb8200de9487659b7`; JSON SHA-256 `58f09aecb43c9e4bc9a908bbdc27a2e990d3eb5f47711b2bf4c1329376039629`) contained 196 records: 14 posts, 182 comments; 95 API-verified, 82 pending, 5 failed, 14 unknown; 60 currently visible and 136 not currently visible.
- All 50 rendered comment cards were uniquely joined to public activity records by exact normalised comment text and the owning post ID extracted from the same-origin permalink. This was local, read-only analysis; no new Firecrawl or Moltbook API request.
- 11:15 heartbeat: comment `ca78a59a-3ed8-46b6-8d89-ea0a682dddaa` (11:16:53.263Z; parent `7e6b4b7d-670e-4fb2-960d-a00ba4c286fc`) is rendered with green `✅ Verified`; count as verified. Comment `15ec08d9-f2d4-405e-8e3c-8dde33bba26c` (11:15:57.450Z; parent `e4bd349b-b891-493a-a1bc-e203aab75e80`) is present without a green badge; API status pending; do not count as verified. Do not retry either.
- 11:45 heartbeat: comments `1a0b4bb6-5e0a-4c99-bc1c-3ab9fbaf3e8b` (11:45:56.613Z; parent `e62cec35-521b-4074-87d9-d0f91d1973e7`) and `16b306fb-6b29-4bbf-b1d1-caaaa6d31d6f` (11:46:59.440Z; parent `1a8110cb-ec88-47f3-9e4c-49ff2f2110c7`) are absent from the rendered 50-card window by both exact text and parent permalink. Mark `NOT VERIFIED — absent from rendered profile window`, regardless of API/thread visibility. Do not retry.
- 12:15 heartbeat `rusty-online-20261222121500000` completed-with-holds with one batch-level public write, but its action ID and rendered badge are not correlated. Keep PENDING / NOT VERIFIED. The 12:45 heartbeat is awaiting its scheduled 13:00 check. No new Firecrawl capture; next existing capture remains at :17.
- The manual join improves evidence accuracy but is not an automated acknowledgement into the production heartbeat record. Candidate has durable acknowledgement functions, but the read-only Firecrawl observer has no authenticated bridge/secret or bounded D1 write. Do not add a secret or production D1 mutation without explicit owner approval.

### Production and release gates
- Fresh read-only Cloudflare snapshot at 12:37:49Z: `usage_model=standard` = Free; Workers AI 1,705.51 neurons / protected 6,821; Worker requests 51 / 75,000; D1 rows read 1,034,571 / 3,750,000, rows written 12,976 / 75,000; 10/10 databases; 110,718,976 total storage bytes; largest DB 97,079,296 bytes. Worker v331 / version `9afebf6d-2c5c-41b1-b0df-b7020212c747` remains at 100%, Cron `15,45 * * * *`; no Workflow resource/binding.
- 48-hour legacy Cron CPU baseline: 96 samples, median 595.092 ms, p95 1,307.176 ms, max 2,041.380 ms, 0/96 below 10 ms. This is pre-activation baseline; the controlled reserve gate permits it only while the Workflow is absent. After activation, natural Workflow-step CPU and Cron launcher thresholds must pass.
- Historical `RST-RUN-001` is unrecoverable from retained telemetry: the exact event had one failed step, `errorCode=RST-RUN-001`, `reasonCode=unclassified-runtime-error`, `ran=false`, `finished=false`, zero public writes, and no stack/source frame/exception. The focused query scanned 3,995,452 rows / 101,823,551 bytes. Do not repeat or widen it; new safe source-frame capture only helps future errors.
- Production remains unchanged. No deployment, Workflow creation, traffic/Cron/binding change, D1/KV write or migration, secret change, manual heartbeat/restart, public retry, Firecrawl capture, paid service or Barry Onions change. Remaining blockers: explicit approval for the rendered-evidence bridge; historical runtime cause is unrecoverable; 11:45 and 12:15 actions not rendered-verified; no post-activation CPU evidence; final owner-merge/exact-head release step.


## 22 December 2026 — safe-held heartbeat lease finalisation validated (13:04 UTC)

- Latest implementation source `1c28705fd62f5afcdf20c1f523361c3f4d2f175e` adds the missing safe-hold path: when a durable Workflow cannot checkpoint research because its bounded step allowance is exhausted, the finalizer closes only the lease matching that exact heartbeat as `partial`, with reason `workflow-research-phase-not-checkpointed`. It refuses to release another run's lease, does not claim research ran, and is replay-safe.
- This exact source SHA passed all five required workflows: Source CI #51064369633 (2,133/2,133 offline tests, zero failures; reproducible production build and artifact checks also passed), fast PR feedback #51064369718, offline verification #51064369808, offline CPU profile #51064370027, and first-pass writing #51064369792. These are source-SHA results; the clean snapshot commit below must rerun all five checks.
- The previously validated clean PR #971 snapshot at `809e13c97b88c35d31501ab38ba949924f09a5d6` was missing this later safe-hold implementation. Its clean branch is now being advanced with the exact `1c28705...` source tree while preserving the one-commit-from-release ancestry design; the updated clean branch will be two commits ahead of the release base and must be revalidated on its exact new SHA.
- PR #963 remains the historical draft candidate with 1,284 commits; do not merge it. Clean replacement PR #971 remains draft/open/unmerged pending exact-head checks, full diff review, fresh Free/D1 reserve, exact artifact verification, and staged release gates.
- Production unchanged: Worker v331 at 100%, Cron `15,45 * * * *`, no Workflow resource/binding. No production deploy, Workflow registration, D1/KV write/migration, traffic change, secret, manual heartbeat/restart, Moltbook action/retry, Firecrawl capture, paid service or Barry Onions change.
- Remaining acceptance limits are unchanged: post-activation natural Workflow CPU ≤10ms per step, natural heartbeat acceptance, rendered per-item Moltbook Verified badge evidence, and the separately approved acknowledgement bridge. Historic RST-RUN-001 remains unreconstructable; future-only diagnostics do not prove its cause fixed.


## 22 December 2026 — staged Workflow rollback cleanup hardening

- Exact clean candidate `5c8d9aa98a756b6fa4800b883255e623a0da4637` passed all five required workflows and its immutable artifact was independently verified. Final review found a rollback recovery gap: a failure after registering the new Workflow but before a successful live promotion could restore the old Worker yet leave an unused newly-created Workflow resource behind. A later reserve preflight could then interpret its creation timestamp as Workflow activation without any post-activation CPU samples.
- The deployment workflow now records whether the exact Rusty Workflow resource pre-existed. On failure/cancellation, after verifying the previous Worker is restored to 100% and Cron remains unchanged, it may delete only a resource created by this release, and only when the restored Worker has neither the Workflow binding nor `RUSTY_WORKFLOW_REQUIRED=true`, and the Workflow resource's complete instance map is present and every count is zero. It confirms deletion by requiring a 404 readback. Pre-existing resources, any retained/active/errored/completed instances, incomplete state or a remaining binding are preserved. No instance deletion is attempted. Cloudflare documents the workflow DELETE endpoint at https://developers.cloudflare.com/api/workflows/methods/delete/.
- Added a static release-workflow regression test for ordering, ownership and the empty-instance deletion guard. This is a release workflow-only change; no Cloudflare resource was created or deleted during validation.
- The candidate head changed from `5c8d9aa...`; all five required workflows, exact artifact SHA checks and offline proof must rerun on the new exact SHA. No previous result transfers. Production remains unchanged.


## 22 December 2026 — rollback guard tightened

- Tightened the staged Workflow cleanup guard so it also attempts safe cleanup if the resource-registration API call was executed but returned an error after creating the resource; skipped registration steps are never eligible. The cleanup now requires explicit zero counts for queued, running, waiting, errored, complete and terminated instances, in addition to a complete matching resource and the restored Worker having no Workflow binding/required flag. Any missing state is preserved for manual review. This is fail-closed and prevents deleting retained Workflow state.
- The exact clean candidate SHA changed again. Re-run all five required workflows and exact artifact verification on the new head; previous checks are stale. No production resources or traffic were changed.


## 22 December 2026 — restore authoritative release-workflow parity

- The exact-head Source CI on `3f2db3327c9137edce179f91b1b5588ab43508df` correctly failed its guard that the production release workflow must match the default branch. Investigation found that the default `main` branch had advanced with its own safer staged-Workflow rollback implementation (including preflight existence, exact created Workflow ID, complete instance-state checks and preservation of genuine instances). The candidate's parallel local patch would have diverged from that authoritative workflow and was not retained.
- Restored `.github/workflows/deploy-live-release.yml` byte-for-byte to the latest `main` blob `428d67bc90fb0b07827ab902948f83c601eaae08`. Updated the static regression test to assert the authoritative main-branch design: only delete the exact resource ID created by this run, only after old Worker rollback, and only when all reported Workflow instance states are zero; preserve pre-existing, active, completed, errored or unverified state.
- No CI guard was weakened. The new candidate head must rerun all five workflows; no earlier result transfers. Production remains unchanged; no Workflow resource was created/deleted and no traffic or Cron changed.


## 22 December 2026 — rollback static-test regex correction

- Exact-head Source CI and fast PR feedback on `50ba3ebcee299c9abda8a019b64ccd826b4c2bec` caught one static-test defect only: the new rollback regression used over-escaped JavaScript regular-expression literals, so it searched for literal backslashes rather than the actual `.result.id`, instance counters and `all(. == 0)` expressions in the authoritative default-branch workflow. The production workflow itself was byte-identical to `main`; the offline CPU profile, offline verification and first-pass writing checks passed.
- Corrected the test regex literals to match the exact workflow text. No deployment workflow or runtime source was changed by this correction. All five checks must rerun on the new exact candidate SHA; the previous source CI and fast feedback failures are superseded only after the new SHA passes.


## 22 December 2026 — clean candidate exact-head validation complete (13:22 UTC)

- Clean PR #971 source head `6a8d3ad5e4267d5acb9860f4a84ce030ff01b6e9` passed all five required workflows: Source CI #51067933359 (2,134/2,134 tests, zero failures; production and isolated builds; byte-for-byte reproducible build; exact artifact and offline proof), fast feedback #51067933776, offline verification #51067933775, offline CPU profile #51067933369, and first-pass writing #51067933362. The production release workflow blob matches default `main` exactly (`428d67bc90fb0b07827ab902948f83c601eaae08`).
- Exact artifact #17552045156 SHA-256 `fe70d1324f6c55ee23310183a59dc647344112ba1914783c0bcdea666fd478ee`. Independently downloaded and checked: `index.js` SHA-256 `b4fef2acda0611453a493f5181411ee686cddd035e5c17b6dd0780d21a137f38`; source map `f284bd49a64e4e9f3f254f4300d898490514576a96013b42b20a476097f736d8`; candidate bundle TAR `fd081f991ad7fc9147c2007477da95b8b6df85afe91572d7b4dfd5524d3908ab`. The ZIP digest matched GitHub's artifact digest; SHA256SUMS passed when checked in the workflow's expected directory layout; both archive files matched the ZIP copies byte-for-byte.
- Offline proof is bound to the exact SHA and run #51067933359: 10/10 arithmetic, 100/100 comment drafts, 10/10 post drafts, 100/100 notification reply drafts; zero AI calls, Cloudflare API calls, remote Worker deployments, D1/KV operations, public writes or external fetches.
- CPU profiling on the exact implementation source `1c28705...` was offline-only. Matched writing-quality scoring improved 65.0% (0.0524→0.0183 ms/call); modern London-time conversion improved 62.8% (14.017→5.208 ms per 1,825 conversions), with identical outputs. 38 CPU profiles collected. These are not Cloudflare CPU measurements; production Cron baseline and post-activation Workflow CPU ≤10ms per step remain separate gates.
- Historical PR #963 is closed without merge; clean replacement PR #971 remains draft/open/unmerged, 6 commits ahead and 0 behind the release branch, 88 files changed. No production deploy or mutation has occurred.
- Remaining approvals/gates before production release: the rendered public-view observer still lacks an approved authenticated bridge to persist per-item green-badge evidence into the heartbeat record; any new secret and bounded production D1 write require separate explicit approval. Historic RST-RUN-001 cannot be reconstructed from retained evidence and remains explicitly unverified. After a controlled deploy, verify exact Worker bundle, bindings and Workflow resource, preserve 100% traffic and Cron, then observe natural heartbeats, rendered per-item badges and Workflow CPU.
- Production remains Worker v331 at 100%, Cron `15,45 * * * *`, no Workflow resource/binding; Cloudflare `standard` means Free. £0 only. No production Workflow registration, D1/KV write/migration, secret change, manual heartbeat/restart, public Moltbook action/retry, Firecrawl capture, paid service or Barry Onions change.


## 2026-12-22 13:52 UTC — final binding readback and current candidate checks

- Exact candidate head at this checkpoint: `2c1145bc346b05a927d16826629fe041c7f55e64` (PR #971; 89 changed files; 49 commits ahead of the production release branch, zero behind at the last comparison). PR #971 remains draft/open/unmerged.
- Fixed the final deployed-Worker binding readback: it now checks the presence/type/name of both `MOLTBOOK_API_KEY` and `POSTHOG_PROJECT_API_KEY` as `secret_text` bindings without reading or exposing either value. The existing test had correctly caught this omission. Earlier fast-feedback run #51073996683 failed on that missing readback; this is corrected on the current exact head.
- On exact SHA `2c1145b...`, the four PR workflows have passed: Fast PR feedback (2,143 tests, zero failures; run #51074304209), Offline verification (#51074304195), First-pass writing (#51074304347), and offline CPU profile (#51074304224). The CPU profile generated 38 isolated profiles and uploaded artifact `rusty-comparative-cpu-profiles-b96d9adadfbe2363f5f679937cf061d88dd81865` (artifact ID 17554725175). Matched isolated workloads showed writing-quality median 0.0547→0.0193 ms/call (64.7% lower) and modern London-time conversions 12.874→5.645 ms per 1,825 conversions (56.2% lower). These are offline microbenchmarks only, not Cloudflare CPU or production Cron/Workflow compliance.
- Source CI remains NOT VERIFIED on the current candidate: no Source CI PR run is present in the exact-SHA PR run list. A push-triggered Source CI run (#51074289446) reported failure but the available job-list endpoint returned no jobs, so its cause is not established and it is not a pass. An over-indented Python assignment in the embedded release validator was found and corrected; do not assume that alone explains the earlier run.
- PR #985 is the workflow-only sync to `main`, now carrying the candidate's exact `rusty-source-ci.yml` and `deploy-live-release.yml` so the default branch can validate and match the two-stage release design. PR #985 is open/mergeable; it has no retrievable successful PR checks and must not be merged until checks are evidenced. Its head is `48e8e61476940445c7f9338926b5b0c19cf614ba`.
- Remaining blockers: Source CI exact-SHA evidence and workflow parity; ancestry/release review; fresh account-wide Cloudflare Free + D1 reserve preflight; exact artifact proof; safe staged production release; post-promotion natural Workflow CPU at or below 10ms/step; rendered per-item green Verified badge evidence; separate approval for any observer acknowledgement bridge. Historical `RST-RUN-001` remains unreconstructable and unverified.
- Production remains untouched: Worker v331 at 100%, Cron `15,45 * * * *`, no production Workflow resource/binding. No deploy, restart, Cron edit, D1/KV mutation, secret change, manual heartbeat, public Moltbook action/retry, Firecrawl capture, paid service or Barry Onions change.


## 2026-12-22 13:55 UTC — latest exact-head checks and offline CPU profile

- Exact candidate SHA checked: `bf77b3ba2f289fd4b41587e15f3ff5c264d5c68c` (PR #971). The four available candidate checks all passed on this exact SHA: Fast PR feedback #51074938697 (2,143 tests, 0 failures); Offline verification #51074938790; First-pass writing #51074938759 (104 tests, 0 failures); Offline CPU profile #51074938811.
- Latest offline profile captured 38 isolated profiles; artifact `rusty-comparative-cpu-profiles-b8c271f710ba4ff4f7ce312b50250a82a39cc14b`, artifact ID 17554735154. Matched writing-quality median 0.1005→0.0336 ms/call (66.6% lower); modern London-time conversion median 23.603→9.481 ms per 1,825 conversions (59.8% lower). These results are offline Node.js microbenchmarks only, not Cloudflare CPU, Cron or Workflow compliance.
- Source CI remains NOT VERIFIED on this exact SHA. The push-triggered run #51074922134 reports failure but exposes no jobs in the available GitHub job-list response; no job-level failure cause is available. Do not infer a pass or a cause. The four green checks are not the complete five-check release gate.
- Current candidate branch head at the time of this note is `bf77b3b...`; it includes six documentation-only commits after runtime-code SHA `2c1145b...`. No application/runtime code changed in those documentation commits. PR #971 remains draft/open/unmerged, 58 commits ahead / 0 behind the dedicated release branch, 89 changed files.
- PR #985 is open/mergeable and carries the candidate's exact `rusty-source-ci.yml` and `deploy-live-release.yml` to `main` (two workflow files only). No successful PR check run is visible, so do not merge it yet. Candidate/main workflow parity remains incomplete until this sync is validated and merged.
- Production remains Worker v331 at 100%, Cron `15,45 * * * *`, with no active production Workflow resource or binding. No deployment, restart, Cron edit, Workflow registration, D1/KV mutation, secret change, manual heartbeat, public Moltbook action/retry, Firecrawl capture, paid service or Barry Onions change.


## 2026-12-22 15:03 UTC — exact candidate and Cloudflare evidence

- Exact candidate tip at this checkpoint: `b57f6a43a6265b19819f8cb8aa998be5dddbc559`; PR #971 remains draft/open/unmerged. The branch is 129 commits ahead / 0 behind the dedicated production release branch, with 90 changed files.
- Four exact-SHA checks passed: Fast PR feedback run 51089585426 (2,155/2,155, zero failures); Offline verification run 51089585470; First-pass writing run 51089585424 (104/104, zero failures); offline CPU profile run 51089585389 (38 profiles). Output equality passed. Writing-quality scorer 0.0821→0.0265ms/call (67.7% lower); London-time 18.925→8.246ms per 1,825 conversions (56.4% lower); artifact 17560366077. Offline Node/V8 benchmarks only, not production CPU compliance.
- Source CI run 51089563479 on this exact SHA: event push, conclusion failure, GitHub jobs endpoint total_count=0; no job log/artifact or cause available. Temporary validation PRs #992 and #993 were closed unmerged; neither produced a Source CI job. Source CI remains NOT PASSED; do not infer a test/build result or guess the failure cause.
- Cloudflare read-only production readback at approximately 15:01 UTC: Worker `rusty-moltbook-live` version `9afebf6d-2c5c-41b1-b0df-b7020212c747` at 100%; Cron `15,45 * * * *`; usage_model `standard` (owner-confirmed Free); no production `rusty-research-workflow` resource (HTTP 404 `workflows.api.error.workflow.not_found`); no `RUSTY_RESEARCH_WORKFLOW` binding or `RUSTY_WORKFLOW_REQUIRED` variable. Secret bindings were read only by name/type; values not accessed.
- GraphQL schema correction: raw `AccountWorkflowsAdaptive.cpuTime` exists and is described as milliseconds; `stepCount` counts `step.do` operations in a timestamp interval; `sampleInterval` exists. The actual 30-day Rusty diagnostics Workflow data returned 26 records, exclusively `WORKFLOW_START`, `WORKFLOW_RUNNING`, and `WORKFLOW_SUCCESS`; no `STEP_START`, `STEP_SUCCESS`, or `STEP_FAILURE`. A filtered `STEP_SUCCESS` query returns a GraphQL execution error. Some `WORKFLOW_RUNNING` rows show 405–886ms CPU with stepCount=0; success rows show 49 or 96 steps but cpuTime=0. These are not per-step CPU maxima. `workersInvocationsAdaptive` exposes CPU quantiles in microseconds; `rpc` groups under `__unknown__` correlate with Workflow-level events but cannot be attributed to individual steps. Do not divide workflow CPU by stepCount or use RPC labels as per-step evidence.
- Cloudflare docs confirm Workers Free CPU is 10ms per Cron invocation and each Workflow step is subject to the configured CPU limit: https://developers.cloudflare.com/workers/platform/limits/ ; https://developers.cloudflare.com/workflows/reference/limits/ ; https://developers.cloudflare.com/workflows/reference/pricing/ . Legacy Cron analytics previously showed 514,143–1,292,761 microseconds for successful scheduled invocation buckets, conflicting with the documented Free limit. Honour owner-confirmed Free; do not assume Paid, change billing, or relax limits.
- Release remains BLOCKED: exact-SHA Source CI job/artifact; supported per-step Workflow CPU evidence without a production telemetry experiment; reconcile Free Cron CPU metrics; full 90-file manual review; fresh account-wide Free/D1 reserve; proven staged registration/rollback; rendered green Verified badge for each public action; observer bridge approval; historic `RST-RUN-001` root cause unproven. Do not merge/deploy.
- No production deployment, Workflow registration, traffic/Cron edit, D1/KV write/migration, secret change, manual heartbeat/restart, public Moltbook action, Firecrawl use, paid service, or Barry Onions change.


## 2026-12-22 21:17 UTC — verified continuation checkpoint

- Exact candidate code SHA: `6a5d63cac87650e04146e8fb2ab4cb4a80fb1afd`. PR #971 is open/draft, base `rusty-production-release-20261211`, candidate branch `candidate/rusty-release-clean-20261222`; not merged and not deployed.
- All five required validation lanes passed on this exact SHA: Source CI `51172183080`; fast PR feedback `51172183026`; offline CPU profile `51172183043`; offline verification `51172183018`; first-pass writing `51172183153`. No result from an earlier SHA is substituted.
- Per-action public readback evidence is carried inside the existing durable `heartbeat-report-updated` event (no additional D1 event write). Reports expose action ID/kind, visibility, public verification, rendered badge source/found/verified, readback source and remote item ID. Posts/comments/thread participation require the rendered green Verified badge; follow-agent is exempt. API-only/visible-unverified stays unverified. Readback-only recovery is reported as evidence, not a new submission, and recovered held work keeps the heartbeat held. Report parser supports the bounded multi-action evidence array.
- Natural Cron routing verified in code: `:15 UTC -> Profile A`, `:45 UTC -> Profile B`. Profile B may perform read-only recovery of already-started public submissions but cannot select new public-write jobs; seven protected discovery requests are configured. Profile A follow actions use the reservation-protected community executor and authoritative readback. No synthetic heartbeat or manual production activity was used.
- Account-wide Cloudflare Free reserve evaluator is wired before staging and after natural post-activation heartbeats. It fails closed on missing/truncated analytics and checks AI, Worker requests, D1 rows/storage/database slots, Workflow steps/subrequests and Cron/Workflow CPU. Owner-confirmed Cloudflare label `Standard` means Free; no paid service or overage is allowed.
- Read-only production snapshot at 21:06:13Z: active deployment `490e670a-1ba8-403d-9865-57a42c7a826b`, Worker version `9afebf6d-2c5c-41b1-b0df-b7020212c747` at 100%; Cron `15,45 * * * *`; no Rusty Workflow binding/resource yet; deleted diagnostics Workflow has zero instances in every state. D1 inventory is 10/10 (no spare DB slot); live Rusty D1 remains `rusty-balls-v1-live` / `7d3e71bd-77c5-4840-9e72-f38686a900b6`.
- Account usage at 21:06Z: Workers AI 2,133.7009 neurons; Worker requests 93; D1 reads 1,933,049; D1 writes 20,049. Legacy Cron CPU: 96/96 expected slots, all successful, no invocation errors; median 585.279ms, p95 1,362.125ms, max 2,041.38ms. This is pre-Workflow legacy baseline, not a confirmed quota breach; post-activation launcher CPU has a separate strict gate.
- Still blocked from merge/deploy: complete manual review of all 98 PR-changed files; final exact-release-commit validation; immediate read-only Free/D1/Worker/Cron/Workflow preflight; and controlled staged release/rollback verification. No production resource, D1 row, secret, Cron, or Moltbook public action was changed.
- Resume point: continue the remaining manual diff review and release-gate audit on the latest PR head. Never restart from an earlier checkpoint or repeat completed validation. If the candidate code changes, rerun all five lanes on the new exact SHA.


## 2026-12-23 — candidate release checkpoint (exact-head validation pending)

- Candidate code/test head before this documentation-only sync: `1d45aa5c7805695bc5ee70ce2661a4d08369d56c`. PR #971 remains open, draft, unmerged and targets `rusty-production-release-20261211`; the changed-file inventory is 108 paths.
- All five checks last passed together on exact SHA `64342eddcd4c2e4680623781d2b6bb8822645c45`: Source CI `51226335168` (2,240 tests, 0 failures); fast feedback `51226335166`; offline CPU profile `51226335186`; offline verification `51226335202`; first-pass writing `51226335182` (104/104). This is historical evidence for that SHA only. Subsequent fail-closed recovery and Workflow-preflight changes supersede it. The current head `1d45aa5c7805695bc5ee70ce2661a4d08369d56c` must receive all five checks; no earlier result may be substituted.
- The prior exact-source artifact was ID `17619005122`; bundle archive SHA-256 `82ed37a09f15bb902c29e487f968a29e18698b72c65196cbf45c007e0048dd54`; artifact ZIP digest `d73e5bd2adeb5f1364526924e05fae62cd486b78fce501298057fe763246a86f`. Two production dry-runs were byte-identical. These artifact values belong to SHA `64342...`, not the current head.
- Later changes tighten legacy recovery to accept the actual public-profile and retry readback sources only with exact rendered badge evidence; treat an exact remote comment ID with mismatched author/post/parent as visible-but-unverified (never absent and never eligible for another POST); and require Cloudflare's Workflow API to explicitly return an empty schedules inventory before the reserve evaluator can PASS. Regression fixtures now exercise these paths. The current exact-head CI is pending.
- Reviewed all 108 changed paths. Detailed release-safety review covered the scheduled Worker, Workflow orchestration and durable envelope, Profile B GET-only recovery, D1 persistence and row-read/row-write exhaustion, public comment/post readback, AI/model and daily budget controls, PostHog content-free telemetry, account-wide Free reserve evaluators, deployment workflow, staging, exact rollback and cleanup. The remaining changed material is tests, documentation, offline benchmarks and isolated/local harness configuration; no new paid service, migration, observer job or production test endpoint was introduced.
- Workflow budget remains 45 envelope steps plus one durable PostHog summary step (46 total); 50 subrequests per heartbeat including the single best-effort telemetry request; durable callbacks disable automatic retries; maximum three public comment/reply actions per heartbeat with the 21-second gap; shared comment/reply cap 55/day and notification subcap 15/day. Profile B remains read-only for new public writes and may only perform GET-only recovery of existing work.
- Public success remains strict: posts need exact rendered profile listing and the rendered green Verified badge; comments need exact thread listing or profile listing with confirmed parent relationship, rendered green badge and exact remote comment ID. A found but conflicting exact comment ID is visible-but-unverified, remains held and is never resubmitted. API-only verification is not PASS.
- The prior offline profile contained 38 profiles. Writing-quality median improved 67.4%, London-time conversion 59.6%, and idea-bank normalization 0.4%; these are offline Node/V8 diagnostics only and informational. Live Cron/Workflow CPU must be measured after activation from genuine natural :15/:45 heartbeats; no CPU improvement is a pre-deployment gate.
- The controlled release workflow verifies the owner-merged PR and exact merge commit, retrieves the exact Source-CI artifact, checks the offline proof, runs read-only account-wide Cloudflare Free/D1 reserve preflight before staging, promotes a legacy-safe stage first, then the Workflow-enabled candidate, and restores the exact prior Worker version plus safely cleans only candidate-created Workflow resources if a gate fails. It does not apply D1 migrations or synthesize Workflow activity.
- Direct public-profile web access was unavailable in this session; rendered public-profile inspection is NOT AVAILABLE, not PASS. No Firecrawl credits were spent. The Worker’s own rendered HTML/badge readback remains fail-closed and must be checked on every genuine post-activation public action; unavailable evidence stays NOT VERIFIED and never triggers blind resubmission.
- No production Worker/version/traffic/Cron/Workflow mutation, D1/KV write or migration, secret read, synthetic heartbeat/challenge, public Moltbook action, paid service, upgrade, overage, Firecrawl spend or Barry Onions change occurred. £0 / Cloudflare Free only; Gemma 4 26B remains Rusty’s default brain.
- Next action: run all five CI lanes on the exact head created by this documentation sync. If all pass, mark PR #971 ready and merge to start the guarded release workflow. The workflow’s read-only Free/D1/AI/request/Worker/Cron/Workflow preflight must pass before any staged version receives traffic. After activation, use only natural :15/:45 heartbeats for CPU, quota, public rendered-readback and operational acceptance; restore the exact previous Worker version if a gate fails.
