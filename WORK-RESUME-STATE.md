# 2026-12-23T01:52:54.219Z — exact continuation checkpoint: PR #971, all five gates green

## Current verified position

- PR #971 remains **open, draft, unmerged** on `candidate/rusty-release-clean-20261222`, targeting `rusty-production-release-20261211`.
- Exact candidate head: `4723e1a6b7a1a7cc607e0467ffebb2f97fa540b2`.
- The latest code fix clears stale `firstOfficialHeartbeatAt` when legacy AI or D1 row-write allowance locks are normalized back ONLINE. This prevents an obsolete midnight-plus-15-minute restart delay from suppressing the next normal :15/:45 slot. Regression tests cover both legacy D1 row-write and AI allowance locks.
- Production remains on the last documented Worker v331 / 100% / Cron `15,45 * * * *` state. This is historical evidence, not a fresh live readback. No production resource, D1 row, secret, billing setting, Cron, traffic or public Moltbook action was changed.

## Exact-head validation at 4723e1a6

All five required PR workflows passed on this same SHA:

- Rusty Source CI `51222166742`: **2,227/2,227 tests passed, zero failed**; exact-SHA offline proof, reproducible production build, deployable archive/hash, exact prebuilt upload dry-run, isolated build and local isolated D1/KV runtime dry-run passed. Candidate artifact ID `17616183872`; uploaded ZIP SHA-256 `60f0a8c26487cb1f2028e3229b372bde607f99375354f0fde1883b4faab8d575`; deployable TAR SHA-256 `b104245aa6c8b2f398bc8177d15e1255ae6f5d44a1c1456edcb8dc5941839cf1`.
- Rusty fast PR feedback `51222166774`: PASS.
- Offline CPU profile `51222166763`: PASS, 38 isolated profiles; artifact ID `17616166781`, ZIP SHA-256 `a59834ea29a834306c6bb585fc050bc27f9d0d3c8f797028b3aab812c7740bdc`. These are offline Node/V8 diagnostics, not Cloudflare production CPU evidence.
- Offline verification `51222166797`: PASS.
- First-pass writing `51222166777`: PASS.

The preceding SHA `98667edf7ac86ed1b98228130d7ba7927d65860b` had two cancelled runs; those are superseded by the complete green exact-head validation above. No cancelled result was counted as a pass.

## Manual review progress

The full current 105-file PR diff remains **INCOMPLETE**. Focused review has covered the following high-risk areas and additional test/configuration surfaces:

- Community-action execution and D1 reservation reconciliation.
- AI writing prompt budget/final direct-question handling and challenge OCR/edit-distance optimisation.
- Research-source planning, durable source checkpoints, joined-conversation/candidate/RSS work-unit selection and research cycle.
- Notification inbox/post-queue durable Workflow steps and the 512 KiB serialized-result cap.
- Public-action preparation, submission markers, receipt persistence, GET-only recovery and exact job/intent identity checks.
- Stale-heartbeat recovery, batched community reservation reconciliation, exact rendered green badge proof and comment-ID correlation.
- Operation-mode D1 row-read versus row-write handling, including clearing legacy stale restart gates.
- Workflow entrypoint/instance, production-stage/live Wrangler configs, offline local restart configs, bundle verification and Free/D1 reserve evaluation.
- Staged release workflow ordering, Workflow resource reuse, exact candidate promotion, and previous-version rollback/cleanup tests.

These are focused reviews, not sign-off of every changed path. Continue the file-by-file review and record concrete paths/findings; do not guess a completion percentage.

## Next action — resume here

1. Finish manual review of the remaining changed source files and tests in the 105-file PR diff.
2. Finish the end-to-end audit of rendered badge evidence and its persistence into reports; ensure no unapproved observer, secret, D1-write or KV bridge exists.
3. Finish the staged Worker/Workflow registration, resource reuse, zero-instance cleanup, exact previous-version rollback and post-activation acceptance review.
4. Immediately before controlled release, refresh read-only Cloudflare Free/D1/AI/request/storage reserve and production Worker/version/bundle/bindings/Cron/Workflow inventory.
5. Verify the immutable candidate artifact and exact-SHA proof on the final reviewed head.
6. Keep PR #971 draft and do not merge/deploy until every pre-deployment gate is complete.

Owner's deployment decision remains: deploy through the existing guarded staged release first, then measure actual CPU and reliability using genuine natural :15/:45 heartbeats. Do not make post-activation CPU improvement a pre-deployment requirement. After activation, wait for genuine natural Workflow instances and require complete unsampled per-step CPU evidence; follow the existing hold/rollback path if any acceptance check fails.

All standing boundaries remain: £0, Cloudflare Free only, Gemma 4 26B, existing D1 only, no paid service/upgrade/overage, no synthetic heartbeat/challenge replay/fake public action, no manual live Worker/Cron trigger/restart/pause, no Firecrawl spend, no Moltbook key exposure, and no Barry Onions changes.

---

# 2026-12-23T00:52Z — parity now resolved; exact-head validation running

## 2026-12-23T01:11:22.947Z — exact resume pointer

Resume Rusty release work on PR #971, branch `candidate/rusty-release-clean-20261222`.

- Last fully tested code head: `6638b13847c770d1ad7993aaeac9876f6b52ac40`.
- Exact-SHA checks: Source CI 2,213/2,213; fast feedback, offline CPU profile, offline verification and first-pass writing all PASS. Artifact IDs/hashes and measured CPU gains are in `DEPLOYMENT-READINESS-CHECKLIST.md`.
- Two final engineering issues have been fixed and tested: post-downvote transport compatibility (no live downvote caller) and the notification queue's 1 MiB Workflow result risk (compact result, 512 KiB UTF-8 cap, D1 fallback on read failure).
- Four required GitHub workflow files match `main` byte-for-byte.
- Production remains v331, 100% traffic, natural Cron :15/:45. No deploy or live mutation.

**Resume at:** finish manual review of all 101 changed files; then finish staged Worker/Workflow registration and rollback/cleanup review. Only after that, repeat the read-only Cloudflare Free/D1/AI/request/storage and Worker/version/bindings/Cron/Workflow preflight immediately before release.

Do not restart earlier completed work or rerun synthetic heartbeat/challenge tests. Do not manually trigger, pause or restart production Worker/Cron. Keep £0, Cloudflare Free, Gemma 4 26B, existing D1 only, no extra observer/secret/migration, no Firecrawl spend and no Barry Onions changes. Do not claim the historical `RST-RUN-001` root cause is fixed. The 00:54Z account snapshot is historical and must be refreshed before release.



**Owner's deployment decision reaffirmed:** deploy the candidate through the guarded staged release first, then measure genuine production improvement. Do not make post-activation CPU evidence a pre-deployment gate. v331 CPU remains the baseline; CPU thresholds and complete unsampled Workflow telemetry are post-activation acceptance/rollback checks.

- **Exact-head rule:** use the live PR #971 branch tip and its own Actions checks as the source of truth. This checkpoint itself is documentation-only; every documentation commit changes the exact SHA and requires its own exact-head checks. Do not transfer green checks from a preceding SHA.
- **Workflow parity is now resolved:** main and candidate `.github/workflows/deploy-live-release.yml` are byte-for-byte identical (blob SHA `a61fe9cb7045777086ac281c0cf5f72c0e27a8bb`). Main-only sync PRs #1006 and #1007 have merged. This did not deploy or mutate production.
- **Exact-head checks for e2760d1 are running:** Source CI `51212409022` pending; Offline verification `51212409110` in progress; Offline CPU profile `51212408981` in progress; First-pass writing `51212409108` in progress; Fast PR feedback `51212409248` in progress. No pass is claimed until each completes on this exact SHA.
- **Still required before controlled release:** complete the full 101-file review; finish exact-head checks and immutable build/artifact proof; review the staged release, resource registration/reuse, post-activation acceptance and exact rollback/cleanup; take a fresh read-only Cloudflare Free/D1/AI/request/storage reserve and production Worker/config preflight; confirm public-readback/green Verified evidence plan and outstanding observer/secret/D1-write boundaries.
- **After activation:** only genuine natural :15/:45 heartbeats. Measure Cron launcher p95 <5 ms / max <10 ms and complete unsampled Workflow step CPU p95 <5 ms / max <10 ms against v331 baseline; verify workflow success and rendered Moltbook posts/comments with individual green Verified badges. Missing/incomplete evidence or failed thresholds follows existing hold/rollback path.
- No synthetic heartbeat, challenge replay, fake public action, paid service, upgrade, overage, or Barry Onions change. PR #971 remains unmerged; production v331 remains unchanged until the guarded release is authorised by its gates.

---

## 2026-12-23 — owner decision reaffirmed — correct deployment sequence (supersedes contradictory pre-deploy CPU hold)

**Owner's explicit decision:** deploy the candidate first through the existing controlled, staged release and rollback safeguards, then measure whether the fixes improve real production performance. Do not require post-activation Workflow CPU evidence before activation: it cannot exist until genuine natural candidate Workflows have run.

- The old v331 Cron CPU figures are the **pre-deployment baseline**, not a reason to block the candidate indefinitely. Keep them for before/after comparison.
- Complete the engineering prerequisites before release: full changed-file review, exact-head CI, workflow parity, exact artifact/build checks, release workflow/rollback review, and fresh read-only Cloudflare Free-plan reserve plus production resource/config preflight.
- Use the existing staged activation, natural :15/:45 heartbeats only, exact previous-version rollback, and existing post-activation evidence gate. No synthetic triggers, heartbeat replays, fake public activity, paid services, upgrades, overages, or Barry Onions changes.
- After activation, collect genuine Worker invocation and complete Workflow step CPU telemetry, compare with the v331 baseline, and verify reliability plus rendered Moltbook posts/comments and individual green Verified badges.
- **Post-deployment acceptance:** Cron launcher p95 <5 ms / max <10 ms; Workflow step CPU p95 <5 ms / max <10 ms, with complete unsampled evidence. If telemetry is absent/incomplete, Workflow execution fails, CPU thresholds are missed, or public work is not correctly verified, follow the release workflow's hold/rollback path and fix from evidence.
- CPU improvement is a **post-deployment acceptance test**, not a pre-deployment proof requirement. This does not waive pre-deployment engineering, CI, Free-plan budget, staging, safety, or rollback gates.
- Workflow parity correction PR #1006 is **merged**. The candidate and `main` release workflow files now match byte-for-byte (both blob SHA `a61fe9cb7045777086ac281c0cf5f72c0e27a8bb`). PR #971 remains unmerged until all pre-deployment prerequisites and exact-head CI are satisfied.

## 2026-12-23T00:37:42.524Z — exact continuation point

- PR #971 remains draft/open/unmerged. Current code-bearing SHA reviewed: `eac2fa313cce53b954ed57b13bae7a919b8d36d0`. Previous fully validated code SHA `cfeece8ae9894794b1cb70ecb6e63427951cd22d` is superseded by 83 commits / 29 changed files; overall PR diff is 101 files.
- Current exact-SHA gates: writing run 51209450106 PASS; offline verification 51209450157 PASS; offline CPU profile 51209450067 PASS (offline only); Source CI 51209450097 CANCELLED during full offline suite; fast PR feedback 51209450095 CANCELLED during actionlint. Both cancelled jobs were rerun once and cancelled again. Cause NOT ESTABLISHED. No full-suite pass/artifact on current SHA.
- Focused review covered heartbeat engine, D1 recovery, public-action Workflow coordinator, reporting, AI writing fallback, notification acknowledgement, community-action evidence, Cloudflare Free reserve evaluator, controlled release workflow and related tests. Review remains partial; all 101 PR files still need manual review.
- Confirmed small test-fixture cleanup: duplicate `completePublicActionSubmissionReadback()` method in the identity-mismatch test shadows its earlier definition. Remove one copy, run affected tests, then all five required lanes on the new exact SHA. Do not push while gates run.
- Workflow per-step CPU telemetry remains the main technical release blocker: current Cloudflare account evidence has no usable complete unsampled `STEP_SUCCESS` samples. Keep fail-closed behaviour. Do not deploy merely to discover telemetry, create synthetic instances, replay heartbeats or add an observer.
- Rendered public Moltbook green Verified evidence, fresh account-wide Free/D1 reserve snapshot, final resource readback, staged registration/rollback review, observer/secret/D1-write audit and unresolved historical `RST-RUN-001` remain outstanding.
- Last recorded production readback in existing docs: Worker v331 at 100%, Cron `15,45 * * * *`; not refreshed in this checkpoint. No production mutation or public action occurred.
- **Next:** establish the cancellation cause; clean the duplicate fixture method; rerun affected tests and all five lanes on the new exact SHA; continue 101-file manual review; resolve CPU evidence without production test deployment. No merge/deploy until all gates pass.

---

## 2026-12-22T19:20:34.898Z — exact continuation point

- PR #971, branch `candidate/rusty-release-clean-20261222`, remains draft/open/unmerged. Exact validated code/test SHA: `e7dfc6c94ad610842606f1c1df80dee35747a181`; current exact-SHA checks all green: Source CI 51146782182 (2,170/2,170), Fast feedback 51146782194, Offline verification 51146782207, First-pass writing 51146782198 (104/104), Offline CPU profile 51146782224 (38 profiles). Artifact 17583119461; ZIP SHA-256 `4dede892028a6e87ee0c745873f3ee10a9dd97fd4558528c648da25624bd86fc`; bundle TAR SHA-256 `6c27734dac8d8a50a1d365baaa3d930e7c69ac731d9ca033438a553ea354a523`.
- The latest code delta after the previously validated Workflow candidate is limited to the joined-conversation follow-up cap: D1 now selects a conversation at its three-follow-up cap even when `nextCheckAt` is in the future; the work-unit selector closes it without fetching the thread. Tests cover D1 binding order, selector choice and zero thread reads. A test fixture parameter-order mismatch was corrected; the final exact SHA passed the complete suite.
- Natural profile routing is confirmed in source: `:15` Profile A (discovery/Rusty RSS), `:45` Profile B (joined-conversation/owner RSS). Deterministic Workflow identity prevents duplicate instances. New Workflow Profile B is read-only for new public writes; legacy staging preserves the existing fallback behaviour until final promotion.
- Fresh read-only Cloudflare state at 2026-12-22T19:20:34.898Z: Worker v331 at 100%, Cron `15,45 * * * *`, no active Rusty Workflow/binding/required flag. AI 2,133.7009/6,821; Worker requests 87/75,000; D1 reads 1,688,394/3,750,000; D1 writes 18,969/75,000; D1 DBs 10/10; total storage 113,967,104 bytes; largest DB 100,327,424 bytes. No production mutation.
- Offline CPU improvements: writing scorer 67.6% lower; London-time conversion 60.0% lower; exact outputs equal. These are not Cloudflare CPU proof. Legacy Cron baseline remains 96 samples, p95 1,362.125 ms and max 2,041.380 ms. Post-activation acceptance requires Cron p95 <5 ms / max <10 ms and direct per-step p95 <5 ms / max <10 ms.
- **Next:** finish manual review of the full 93-file PR diff and re-check exact deployment workflow/rollback logic. Keep PR draft until that review is complete. Immediately before any controlled release, refresh the account-wide Free/D1 reserve. Only then use the controlled release, allow natural `:15`/`:45` instances (no manual trigger), and require real per-step CPU evidence; rollback if telemetry is absent/incomplete, a Workflow fails, or a CPU threshold is missed. Public success still requires exact rendered green Verified evidence; do not retry visible-unverified or uncertain actions.
- Do not add migrations, new D1 databases, secrets, paid services, Firecrawl captures, synthetic activity or Barry Onions changes. Gemma 4 26B and the £0/Free boundary remain fixed.

---

## 2026-12-22T06:10:46Z — continuation checkpoint: live heartbeat, rendered readback and exact-SHA gates

- **Candidate:** PR #963 remains open, draft and unmerged. Current code-bearing SHA `c77c006249440ae88efc02ef1ebd578bf23dc1a7`. All five exact-SHA workflows passed: Source CI `50986698858`, first-pass writing `50986698901`, offline verification `50986698873`, fast PR feedback `50986698974`, and offline CPU profile `50986698896`. Source candidate artifact `17517315829` (ZIP SHA-256 `beebd0f82fc9911107015ed3c8a5fcf4036a34fe909149d707fab093090b550b`; deployable TAR SHA-256 `1ce24439f6a194488c510eea06a8529d9995f0a16d78ab7e526a36923ff253b`). CPU-profile artifact `17515759655` (ZIP SHA-256 `006ab9b8bfbcd1deb9345ab8695a40fea788cbb01506d5b53f5282f62ba46c61`). Matched offline benchmarks: writing scorer 0.0567 → 0.0196 ms/call (65.4% lower); London-time conversions 15.881 → 5.763 ms per 1,825 conversions (63.7% lower). These are Node/V8 results, not Cloudflare CPU proof.
- **Live production:** read-only Cloudflare check still shows Worker `rusty-moltbook-live` v331, 100% traffic, Cron `15,45 * * * *`, `usage_model=standard` (owner-confirmed Free), no active Workflow resource and no `RUSTY_RESEARCH_WORKFLOW` binding. Owner approval to create the Workflow resource/binding is granted; actual registration must occur with the controlled Worker deployment, after the class is uploaded. No disconnected resource was created.
- **CPU baseline:** natural Cron samples at 05:15:47Z and 05:45:46Z measured 1,313.696 ms and 742.245 ms respectively. The existing 48-hour baseline recorded 96 natural Cron invocations, p95 1,307.176 ms and max 2,041.380 ms. The candidate verifier correctly treats these as a pre-activation baseline while the Workflow is absent; it does not require the old monolithic Cron to meet the new target before the CPU-slicing code can be deployed. After activation, the verifier requires actual Workflow invocation CPU p95 below 5 ms and p99.9 below 10 ms, and the shortened Cron launcher must meet p95 below 5 ms and max below 10 ms. No improvement or compliance is claimed before post-deploy natural samples exist.
- **05:45 heartbeat:** exact ID `rusty-online-20261222054500000`, Profile B. Cloudflare telemetry shows 176 source posts, 94 eligible discussions, five discussions found, three threads checked, zero research comments queued, three skipped; seven discovery requests and three fresh-thread reads used. The optional changelog feed was deferred because Rusty's internal optional-research lane was exhausted (1/1); this is not a Cloudflare quota failure. Two thread-participation comments were submitted in two bounded steps; heartbeat remains `in-progress` / `finished=false` after its two-step Cron batch. Notification cursor did not advance; durable backlog remained, with two pending items at the second step; inbox/post reads were deferred for budget. One notification draft attempt failed; no reply job was created.
- **Exact rendered public readback:** comment `48e5718f-7f0e-456d-8972-fe56ceebdaf6` on thread `6e993347-f9e9-438b-88a1-5516321cdb8f` is visible under Rusty but has no green Verified badge. Comment `c8cdbf7f-2a9a-4c85-9703-66a9e8fa3a79` on thread `9e6645dc-13a9-4a24-a919-edddc4b2b6bc` is visible and has the green Verified badge. Count one verified and one visible-unverified; do not retry either. Firecrawl balance read-back remained 707/1,000 after the two essential page captures; per-call credit attribution was not returned.
- **Open release blockers:** historical `RST-RUN-001` still has no proven root cause; candidate instrumentation can capture sanitised source frames for future failures but cannot retroactively identify the old exception. Per-action rendered capture/credit-reservation/acknowledgement is not yet integrated. One 05:45 comment remains visible-unverified. The 05:45 logical heartbeat has not yet closed. No production deployment, Workflow creation, D1/KV operation, migration, secret/Cron/traffic change, synthetic heartbeat, challenge replay, manual public write, restart or paid service occurred.
- **Next:** keep PR #963 draft. Continue only read-only investigation and safe candidate work. Check the next natural 06:15 heartbeat at the normal 06:30 review point, and use the existing owner-approved hourly observer for its scheduled 06:17 capture. Recheck exact PR head before any later mutation. Do not waive the unresolved error-diagnosis or rendered-evidence gates.

---

## 2026-12-22T05:25Z — owner-approved Workflow activation; CPU baseline corrected

- **Owner approval:** At 05:23Z the owner explicitly approved creating the production Rusty Workflow resource and binding. This clears the separate approval gate; it does not authorise a disconnected resource or bypass the controlled release.
- **Live production read-back:** `rusty-moltbook-live` v331, 100% traffic, existing Cron `15,45 * * * *`. Cloudflare Worker `usage_model=standard` is this account's Free plan. No active Rusty Workflow or binding exists; the only inventory entry is the deleted historical diagnostics Workflow.
- **Workflow creation order:** Cloudflare requires the corresponding Worker script and `RustyResearchWorkflow` class to be deployed before the Workflow resource can be created/updated. The candidate config declares `rusty-research-workflow` / `RUSTY_RESEARCH_WORKFLOW`; the production entrypoint exports the class and the existing Cron launcher creates one idempotent instance per natural slot. Let the controlled Wrangler deployment register the binding/resource, then independently verify the resource and Worker settings. Do not create a disconnected Workflow before the script exists.
- **CPU gate interpretation:** The current pre-activation Cron readings are a baseline, not post-activation Workflow CPU proof. Fresh read-only 48-hour telemetry at 05:25Z: 96 natural Cron samples, median **655.019 ms**, p95 **1,307.176 ms**, max **2,041.380 ms**; latest natural 05:15:47Z sample **1,313.696 ms**. This is still far above the Free 10 ms reference and is not a CPU improvement. The candidate reserve verifier explicitly allows this legacy baseline only while the expected Workflow is absent. Once the Workflow is active, it requires post-activation Worker-invocation p95 below 5 ms and p99.9 below 10 ms, plus the Cron checks; no compliance claim is permitted until natural post-deploy samples pass. The CPU reduction cannot be demonstrated before the candidate is deployed.
- **Fresh account-wide Free reserve at 05:25Z:** Workers AI **667.198 neurons** against the 6,821 protected working limit; Worker requests **22** against 75,000; D1 **10/10** account database slots, **106,377,216 bytes** total storage, largest database **92,737,536 bytes**, today's account-wide D1 use **266,350 rows read / 5,384 rows written** against protected working limits of 3,750,000 / 75,000. Candidate adds no D1 database and no migration. Workflow projection remains 45 steps × 48 natural heartbeats = 2,160/day; at this checkpoint 38 natural heartbeats remain (1,710 projected steps), leaving 690 below the 2,400 working limit. Planned 49 subrequests per instance leaves one below the 50 ceiling.
- **Candidate:** PR #963 remains draft/open/unmerged. Latest validated executable-source SHA `aea7f3cf3b2b8acd83f8e2a0c5ce101d0c012337`; all five exact-SHA workflows passed (Source CI `50977732686`, writing `50977732653`, verification `50977732600`, fast feedback `50977732510`, offline CPU profile `50977732656`). Source artifact `17513326791`; ZIP SHA-256 `497cf9ddddf2888226efc7ce1074e479888a1e78d13886eb5e5fc6292a72603b`; deployable TAR SHA-256 `29e219d0d7ca8d679db07ecdbea8d2404621635a7c387c67307ef7aaa434667f`. Later branch commits are documentation-only.
- **Still unresolved:** `RST-RUN-001` has no proven root cause; candidate instrumentation adds bounded sanitised source-frame diagnostics but cannot retroactively identify the old exception. Per-action rendered green Verified acknowledgement is also incomplete: the approved hourly observer's 04:58:44Z capture (run `50976701940`, artifact `17511754225`) showed the two newest reply texts but no per-item green Verified badge; per-run Firecrawl credit use was not reported. Last recorded balance was 707/1,000 at 05:01Z. Do not duplicate-scrape, add a secret, or add another observer.
- **Production boundary:** no deployment, Workflow creation, D1/KV operation, migration, secret/Cron/traffic change, public action, manual heartbeat/restart, Firecrawl capture or paid resource was used in this checkpoint.

**Next:** resolve the remaining `RST-RUN-001` diagnostic/reliability gate and per-action rendered-evidence acknowledgement using the existing approved observer path. Then recheck exact PR/source SHA, controlled release gates and Free reserves. After deployment, verify the Workflow resource/binding, then measure natural post-activation CPU and heartbeat outcomes. Keep PR #963 draft until the remaining gates are satisfied.

---

# RESUME FIRST — Rusty deployment checklist

**Last updated:** 2026-12-22T05:06Z
**Resume phrase:** “Continue with the checklist”
**Canonical tracker:** [DEPLOYMENT-READINESS-CHECKLIST.md](DEPLOYMENT-READINESS-CHECKLIST.md)
**Continuation handover:** [CONTINUE-CHECKLIST-HANDOVER.md](CONTINUE-CHECKLIST-HANDOVER.md)
**Candidate:** PR [#963](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/963), branch `candidate/rusty-cpu-20261221`.
**Validated candidate SHA:** `aea7f3cf3b2b8acd83f8e2a0c5ce101d0c012337`.

The owner authorises deployment **when safe and ready**, conditional on every exact-SHA and controlled release gate. No gate is waived. Keep PR #963 draft/unmerged.

**Exact-SHA evidence:** All five gates passed on `aea7f3cf3b2b8acd83f8e2a0c5ce101d0c012337`: Source CI `50977732686`, first-pass writing `50977732653`, offline verification `50977732600`, fast PR feedback `50977732510`, offline CPU profile `50977732656`. Immutable artifact `17513326791`; ZIP SHA-256 `497cf9ddddf2888226efc7ce1074e479888a1e78d13886eb5e5fc6292a72603b`; deployable TAR SHA-256 `29e219d0d7ca8d679db07ecdbea8d2404621635a7c387c67307ef7aaa434667f`. The offline proof passed 10/10 arithmetic, 100/100 comment drafts, 10/10 posts and 100/100 notification replies, with zero external or production operations.

**Latest production CPU evidence:** 96 natural Cron samples over 48 hours: median 653.461 ms, p95 1,200.456 ms, max 2,041.380 ms. The last six-hour invocation window contains 12 Cron invocations with p95/p99.9 1,307.176 ms and zero reported invocation errors; no Workflow/RPC samples exist. The latest 04:45 heartbeat measured 1,307.176 ms. This remains far above the Free 10 ms CPU reference and 5 ms p95 target; `RST-RUN-001` is also unresolved.

**Current blockers:** 48-hour Cron CPU p95 1,200.456 ms / max 2,041.380 ms against Free 10 ms CPU and 5 ms p95 target; 12 recent Cron invocation groups have p95/p99.9 1,307.176 ms and no Workflow samples. `RST-RUN-001` remains unresolved (8 generic events in the last 24 hours). The production Workflow binding/resource is absent and requires separate approval. Per-action rendered green Verified evidence and automatic per-action Firecrawl capture/reservation/ack integration remain incomplete; the latest two public comments are visible-but-unverified.


**Latest fixes:** Cloudflare scheduled Workflow timestamps now tolerate second-level delivery delay and normalise to the UTC Cron minute slot; the :15/:45 regression uses :46 timestamps. A queued public-action intent saved before usage reservation now has explicit crash-recovery coverage; preparation defers GET to the durable readback step and never POSTs.

**Hard blockers:** live legacy Cron CPU (p95 1,194.984 ms, max 2,041.38 ms) against Free CPU reference; `RST-RUN-001` root cause unclassified; production Workflow resource/binding inactive and requires explicit approval; per-action rendered green Verified evidence not established; per-action Firecrawl capture/reservation/ack integration missing. Existing owner-merged PR #927 is the approved hourly rendered observer (schedule `17 * * * *`), one Firecrawl request capturing both Posts and Comments tabs. The 03:57:48Z artifact showed both newest reply texts visible, but aggregate Verified-label counts do not prove a green badge for each exact reply. Per-run credits were not reported. Current balance 707/1,000; historical daily bins 889 and by-key view differs. No additional/manual capture; do not add another observer or secret.

**Next action:** keep PR #963 draft/unmerged. Continue safe candidate/read-only work only. Do not deploy or create production Workflow resources/bindings, add another Firecrawl observer/secret, perform public writes or run synthetic heartbeats. Resolve live CPU/RST-RUN-001 and per-action rendered-verification integration before release.

**Production boundary:** Worker v331 remains the last recorded production release with natural :15/:45 UTC schedule. No deployment, Workflow resource/binding, D1/KV operation, migration, secret/Cron change, live Moltbook/AI request, public action, manual Firecrawl capture, restart, synthetic heartbeat or paid resource. £0 / Cloudflare Free; Gemma 4 26B remains default; Barry Onions untouched; Floot Rusty retired.

**Cloudflare terminology:** `usage_model=standard` means **Free for this account**. Never ask for clarification again.

**Mandatory resume reads:** release-branch `AGENTS.md`, `OPERATOR-HANDBOOK.md`, `RUSTY-COMPLETION-REGISTER.md`, `DECISION-LOG.md`, `CURRENT-STATUS.md`, `WORK-RESUME-STATE.md`, `BRANCH-AND-PR-STATUS.md`, `RELEASE-RUNBOOK.md`, then the checklist.

---

# RESUME FIRST — Rusty deployment checklist

**Last updated:** 2026-12-22T03:54Z  
**Resume phrase:** “continue with the checklist”  
**Canonical tracker:** [DEPLOYMENT-READINESS-CHECKLIST.md](DEPLOYMENT-READINESS-CHECKLIST.md)  
**One active candidate:** PR [#963](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/963), branch `candidate/rusty-cpu-20261221`.

The owner authorises deployment **when safe and ready**, conditional on every exact-SHA and controlled release gate. No gate is waived. PR #963 remains open, draft, unmerged and mergeable.

**Latest validated code-bearing SHA:** `afdb30088d7a54e51932877c6f3b49c2238aebdb`. All five candidate workflows passed on that exact SHA: Source CI `50966784807` (**2,083/2,083 tests**), first-pass writing `50966784710`, offline verification `50966784826`, fast PR feedback `50966784822`, offline CPU profile `50966784726`. Immutable candidate artifact `17508407625`; ZIP SHA-256 `ee6ec62e267a7ef3585d520bcd7ea9667f6369a527f2f9d819e2795ebb784cd9`; embedded offline proof records zero Workers AI/API calls, remote Worker deployments, remote D1/KV operations, public writes or external fetches.

**Completed candidate work:** durable public-action preparation, atomic prepared→started single-writer claim, zero-retry submission, receipt persistence and GET-only recovery; account-wide Free reserve verifier; exact 48-hour scheduled CPU-history gate with dynamic natural-slot counting and ten-minute analytics-ingestion delay; local two-process Workflow restart proof; sanitised source-frame telemetry for scheduled failures. Cloudflare's `usage_model=standard` means **Free for this account** per the owner's explicit instruction. Never ask again; the reserve verifier accepts `standard` and legacy `bundled`.

**Current hard blockers:** live 48-hour Cron CPU (96 unique natural invocations, queried 03:51Z) median 649.495 ms, p95 1,194.984 ms, max 2,041.38 ms (required p95 below 5 ms and max below 10 ms); unresolved `RST-RUN-001` root cause; production Workflow resource/binding not activated; automatic Firecrawl capture/reservation not integrated. The account-wide reserve guard correctly fails closed on current CPU data.

**Trace investigation:** bounded 19:15 trace readback returned trace `2f50221c5bdc56558e03a77f6acf79a4`, root `scheduled`, 361 spans, 84,739 ms duration and no trace-level errors. It did not expose an exception frame or prove the root cause. Candidate code now logs only a sanitised bundle source frame and failure stage on future scheduled exceptions; this has not been exercised against production.

**Next engineering action:** continue bounded Workflow slicing and per-step CPU profiling without relaxing editorial, verification, accounting or public-write safeguards. Do not create/activate production Workflow resources or add a Firecrawl secret/observer job without separate explicit approval.

**Production boundary:** last recorded Worker v331 at 100% traffic with natural :15/:45 UTC schedule. No production deployment, Workflow resource/binding, D1/KV operation, migration, secret/Cron change, live Moltbook/AI request, public action, Firecrawl capture, restart, synthetic heartbeat or paid resource was performed. £0 / Cloudflare Free; Gemma 4 26B remains default; Barry Onions untouched; Floot Rusty retired.

**Mandatory resume reads:** complete `AGENTS.md`, `OPERATOR-HANDBOOK.md`, release-branch `RUSTY-COMPLETION-REGISTER.md`, release-branch `WORK-RESUME-STATE.md`, current verified `CURRENT-STATUS.md`, `BRANCH-AND-PR-STATUS.md`, `RELEASE-RUNBOOK.md`, then this checklist. Re-read the current PR head and exact-SHA workflows before any code/release action.

---

## 2026-12-22 — verification hot-path memoization validated on exact code head

- **Exact tested code-bearing SHA:** `eb45864a22aef7555a34d169957c231150488376`. PR #963 remains open, draft, unmerged and mergeable on `candidate/rusty-cpu-20261221`.
- **All five exact-SHA gates passed:** Source CI `50948656081` (**2,016/2,016 tests, zero failures**, workflow checks 11/11, exact-SHA proof, reproducible build and isolated dry-runs); fast PR feedback `50948656266`; first-pass writing `50948655966`; offline verification `50948656345`; offline CPU profile `50948656347`.
- **Verification optimisation:** bounded memoization now covers repeated operation-cue decisions, operator-symbol/evidence relationships and source-evidence occurrence checks. All offline verification regressions passed. In three matched Node/V8 fixture runs, challenge verification averaged **435.2 ms** candidate versus **560.8 ms** baseline (**22.4% lower**). `operationCueMatches`, `operatorSymbolBetweenEvidence` and `evidenceOccursInSource` no longer appear among the largest candidate sampled hotspots.
- **Rejected experiment:** bypassing the normalisation cache for short OCR fragments increased the matched verification fixture to about **1.84 seconds**, roughly **3.3× the 0.565-second baseline**. It was reverted; do not reintroduce that bypass. Keep the full-source bounded normalisation cache.
- **Remaining offline sampled hotspots:** `normalizeEvidenceUncached` 124.2 ms candidate self-time, `editDistanceWithin` 67.8 ms and `scoreMoltbookEditorialDraft` 77.1 ms across their test areas. These are investigation targets, not Cloudflare CPU measurements.
- **Discovery recovery is complete in the candidate:** the discussion scan ID is anchored to the persisted schedule across heartbeats; the original source list/profile is saved; each GET has an exclusive D1 reservation and result checkpoint; uncertain reads are not repeated; deferred search allowance is re-evaluated per heartbeat and claimed atomically; aggregation waits for all planned sources; finalisation and next schedule are atomic. The local two-process proof persists the scheduled-at anchor through Workflow replay.
- **Next engineering task:** split public-action preparation from external submission. Preparation must validate/save the exact intent, reserve the existing usage allowance and persist the job's running state in its own bounded zero-retry durable step. Submission must load that exact intent and reservation, claim the existing submission marker, and POST only if it owns a new `started` marker. Keep content, draft text, credentials and raw platform bodies out of Workflow state.
- Preserve the active heartbeat lease, shared 55/day comment/reply cap, 15/day notification subcap, three public actions per heartbeat, 21-second spacing, daily counters, last-write timestamp, 45-step/50-subrequest ceilings and GET-only recovery for uncertain sends.
- **Production boundary:** no production D1/KV operation, migration, Workflow resource/binding, secret, Cron change, live Moltbook/AI request, public action, Firecrawl capture, deployment or paid service was performed. Last recorded production state remains Worker v331 at 100% traffic and natural :15/:45 UTC; this candidate checkpoint did not refresh live Cloudflare readback. Live CPU compliance remains unresolved. £0 / Cloudflare Free; Gemma 4 26B remains the default brain; Barry Onions and retired Floot Rusty remain untouched.

---

## 2026-12-22T01:47:13.251Z — schedule-anchored discovery recovery validated on exact head

- **Exact candidate head:** `2c95ab16cc3a7f3e87de6e95f78d3f16051b6366`. PR #963 remains open, draft, unmerged and mergeable.
- **All five gates passed on this exact SHA:** Source CI `50947618399` (**2,016/2,016 tests, zero failures**); fast PR feedback `50947618459`; first-pass writing `50947618506`; offline verification `50947618513`; offline CPU profile `50947618451`. Source CI also passed exact-SHA acceptance proof generation, reproducible production build, candidate artifact checks, exact prebuilt artifact dry-run upload, and isolated build/runtime dry-runs. No deployment occurred.
- **Discovery scan recovery now spans natural heartbeats safely:** the scan ID is anchored to the persisted discussion schedule, not the current heartbeat ID. A D1 plan stores the exact source list and original work profile. Each source has a durable pre-GET reservation and result keyed by that scan ID, with a separate `requestHeartbeatId` for the current heartbeat budget scope. Existing saved results are reused without another GET; an uncertain reservation is not repeated; a deferred supplementary search may be atomically claimed by one later heartbeat after the search-budget date changes. The runtime rejects a checkpoint whose request heartbeat does not match the restored budget scope. Aggregation consumes the persisted plan and requires all its source checkpoints; finalisation saves the marker and next scan schedule atomically.
- **Cross-heartbeat regressions covered:** same scan ID across new heartbeat IDs; original source order/profile retained when Profile A/B changes; saved results reused under a fresh budget; uncertain reads not repeated; deferred search retry atomically claimed; concurrent source reservation cannot produce a second GET; local two-process Workflow restart replays the persisted schedule anchor and resumes the exact source.
- **Offline CPU evidence:** 37 isolated Node/V8 profiles. Writing-quality scorer baseline median **0.0750 ms/call**, candidate **0.0267 ms/call** (**64.4% lower**) with exact result equality. London-time conversion baseline **17.673 ms**, candidate **7.142 ms** across 1,825 slots (**59.6% lower**) with exact result equality. These do not prove Cloudflare production CPU compliance.
- **Next engineering task:** split public-action preparation from submission. Extract the existing policy-controlled preflight that saves the exact action intent, reserves the existing usage allowance, and marks the job running into its own zero-retry durable Workflow step. The following submission step must load that exact saved intent and reservation ID, claim the existing submission marker, and POST only when it owns a new `started` marker. Preserve the active heartbeat lease, shared 55/day cap, notification 15/day subcap, three public actions per heartbeat, 21-second gap, last-write timestamp, daily accounting, deadline, and all no-blind-retry recovery rules. Keep only bounded IDs/status in Workflow output; never carry comment text, draft content, credentials or raw platform bodies.
- Keep outcome/readback persistence and usage settlement idempotent; do not split them until the exact reservation and terminal-state recovery path is proven. Add crash/replay tests for preparation saved but submission not started, marker acquired before POST, accepted POST before receipt persistence, concurrent marker claims, and replay after terminal outcome/job save.
- **Rendered capture remains separate:** the candidate validates/persists supplied Firecrawl evidence but does not initiate a Firecrawl capture. No Firecrawl request or credit was used. Do not add/change a Firecrawl secret or create an observer job without explicit authorisation. Any future capture path must reserve and account for the 1,000 free credits/month and never repeat an uncertain capture.
- **Production boundary:** no production D1/KV operation, migration, Workflow activation, live Moltbook/AI request, public action, Firecrawl capture, deployment or paid service was performed. Last recorded production state remains Worker v331 at 100% traffic with the natural :15/:45 schedule; it was not refreshed in this candidate checkpoint. Live Cloudflare CPU compliance remains unresolved.

---

## 2026-12-22T01:18Z — public-action marker recovery hardening validated

- **Exact tested candidate SHA:** `5e6e79a8b6074edcb2dccfb06c71d5ac7324f3ab`. PR #963 remains open, draft and unmerged. Production Worker v331 remains live and untouched.
- **All five exact-SHA gates passed:** Source CI `50943176973` (**2,004/2,004 tests, zero failures**); fast PR feedback `50943177074`; offline verification `50943177039`; first-pass writing `50943177037`; offline CPU profile `50943176999`.
- Submission recovery now preserves first-writer ownership for an in-flight marker. Replays never invent a timeout receipt or repeat the public POST. GET-only recovery is counted as readback, not as a new public write.
- A terminal outcome is persisted first, the job's terminal state is saved next, and only then is its submission marker closed. The pending-marker selector can recover running/deferred work and clean up held/completed/failed jobs after a crash between those saves. Legacy terminal outcomes without a submission marker remain supported.
- Definitive `disabled`, `not-sent` and `rejected` receipts skip public GET. A confirmed no-send is held for a fresh intent; the closed intent is never blindly retried.
- No production D1/KV operation, migration, Workflow activation, live Moltbook/AI request, public action, Firecrawl capture, deployment or paid service was used.
- **Still unresolved:** live Cloudflare CPU compliance. Offline Node/V8 profile success is not live CPU proof.
- **Next engineering task:** integrate the one-source discovery reader into durable source-by-source Workflow units, with D1 result reuse before any external read, compact envelope cursors, safe retry/defer semantics and replay tests. Do not store post collections in the envelope or add schema without proving the existing record store is insufficient.

---

## 2026-12-22T00:38Z — public-action crash-window schema inspection

- Inspected the exact candidate D1 repository and migration `0003_persistent_heartbeat_runtime.sql`. The existing `rusty_runtime_records` table is generic by `record_type`; it already stores `action_intent` and append-only `action_outcome` records. No new table or migration is inherently required for an additional bounded submission-state record.
- Existing `saveIntent()` is idempotent: an existing intent is reusable only when the owning job is still queued/deferred or when a previous outcome explicitly proves a retryable `not-visible` result. It returns false for a running job with no outcome, preventing a blind second POST.
- The current due-job selectors do not include ordinary `running` jobs. Therefore the crash case “job marked running / intent saved, process stops before or after POST, no outcome receipt saved” has no explicit bounded GET-only recovery selector in the Workflow candidate. Do not infer whether the POST was sent from that state.
- Required follow-up: add a durable submission-state record keyed by exact action-intent ID and parent job ID. Acquire it once before POST using insert-if-absent; a replay that finds an existing `started` marker must go to GET-only recovery, never submit. Persist a bounded receipt only through a conditional `started -> receipt-saved` transition; persist readback completion only after the outcome save is confirmed. Add a selector for `started`/receipt-saved records that have no completed readback, bounded by the current heartbeat budget.
- Tests must cover both crash windows: (a) marker saved, POST never called; (b) POST accepted, process stops before receipt save. Both must resume with GET only and zero second POST. Also test concurrent marker acquisition, receipt conflict, D1 write failure and replay after outcome-save uncertainty. Preserve the exact intent ID/idempotency key/job relationship.
- This is repository/schema inspection only. No production D1 access or mutation, no migration, no production Workflow resource/binding, no live API call/write and no deployment. PR #963 remains draft; production v331 unchanged.

---

## 2026-12-22T00:37:14.252Z — public submission/readback contracts extracted

- **Exact tested code-bearing SHA:** `14b03dc18aff8ac3ceb6b5be607e33c2877c9418`. All five exact-SHA gates passed. Source CI `50936573531`: **1,978/1,978 tests, zero failures**; fast feedback `50936573605`, offline verification `50936573567`, first-pass writing `50936573586` and offline CPU profile `50936573558` also passed.
- Extracted `submitPublicActionWorkUnit()` and `readPublicActionWorkUnit()` in `src/application/heartbeat-engine.js`. The existing heartbeat runner now uses these contracts in sequence. Submission performs only the submit call; readback performs only the API observation and cannot resubmit. Existing intent persistence, usage reservation, verification classification, public outcome save, settlement and recovery remain in the legacy caller.
- Tests cover accepted+verified submission followed by exact API readback, no submit during readback, and disabled-public-actions no-network behaviour. The full test suite passed at the exact SHA.
- **Not yet integrated as durable Workflow steps.** Do not wire these helpers directly to `step.do` yet: the raw submission result is currently returned for the legacy caller and may contain more data than a compact Workflow checkpoint should retain. First define a bounded durable receipt that contains exactly what API readback needs, and persist an explicit submission-started/uncertain marker before the external POST. A crash after network acceptance but before receipt persistence must lead to GET-only reconciliation, never a second POST.
- Next: inspect the existing D1 intent/outcome schema and idempotency transitions; design and test the durable submission receipt plus crash-window recovery; then add separate zero-retry Workflow submission and GET-only readback steps, with request-budget carry-forward and no content/secrets in the envelope. Integrate only after restart/replay tests prove the uncertain-send case.
- **Production boundary:** PR #963 remains open, draft and unmerged. Worker v331 and natural :15/:45 Cron remain untouched. No production Workflow resource/binding, D1/KV operation, migration, secret change, live Moltbook/AI request, public action, challenge replay, manual heartbeat or deployment. £0 / Cloudflare Free; Gemma 4 26B remains default. Live CPU compliance remains unresolved.

---

## 2026-12-22T00:31Z — rendered Verified acknowledgement gate validated

- **Exact tested code-bearing SHA:** `4b4cc6140607252f93e1b27c75bed537456808c3`. All five exact-SHA gates passed; Source CI [50935593160] passed **1,974/1,974, zero failures**. Fast PR [50935593107], offline verification [50935593114], first-pass writing [50935593211] and candidate offline CPU profile [50935593134] also passed.
- PR #963 remains open/draft/unmerged/mergeable. No production deployment or activation.
- The candidate now has a separate durable acknowledgement scan. It resolves the notification's linked reply job to the actual saved public-action intent ID, then checks the API thread readback and exact rendered evidence. A reply is acknowledgeable only when Firecrawl evidence says it is visible and listed in the correct thread, with the exact reply ID and a green `Verified` badge; the capture timestamp must follow API readback.
- Added a durable rendered-evidence ingestion step and D1 persistence through the existing action-outcome history; no schema migration. The step validates evidence but **does not perform a Firecrawl scrape**. No Firecrawl credits were spent.
- The acknowledgement scan is integrated in the main candidate Workflow before new reply selection. The rendered-evidence ingestion step is available for the later public-action sequence; the actual public-write/API-readback/Firecrawl-capture sequence is still not wired into this Workflow.
- **Next:** extract one public write and its API readback into separate durable steps; add a Firecrawl capture/reservation path within the same Workflow, with monthly credit accounting and no duplicate scrapes; then call the rendered-evidence ingestion step and acknowledgement step. Do not add/change secrets without explicit authorisation.
- Production Worker v331, :15/:45 Cron, D1/KV, secrets, traffic, Gemma 4 26B and public Moltbook activity remain untouched. Live CPU incident remains unresolved; offline profile success is not live Cloudflare CPU proof. £0 / Cloudflare Free only.

---

## 2026-12-22T00:32Z — rendered reply evidence, acknowledgement and batched action lookup

- **Candidate:** PR [#963](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/963), branch `candidate/rusty-cpu-20261221`, base `rusty-production-release-20261211`. Exact code head: `4b4cc6140607252f93e1b27c75bed537456808c3`. PR remains open, draft, unmerged and mergeable. Do not merge or deploy.
- **Rendered proof persistence:** D1 now appends bounded Firecrawl-rendered evidence to the matching public-action outcome, preserving the original API/submission outcome and history. The synchronizer resolves the actual saved public-action intent ID from the job-linked action-state join; it does not assume the public-action ID equals the reply job ID.
- **Fail-closed validation:** the reply job must be completed and linked to the exact saved public-comment notification. API readback must be visible, thread-listed and verified; Firecrawl proof must match the exact post, parent comment and remote reply ID, have a later capture timestamp, and show the green `Verified` badge. API-only, missing, stale, mismatched or non-green proof cannot acknowledge the notification.
- **Durable Workflow units:** the rendered-evidence persistence step and acknowledgement step each use one zero-retry durable step. The acknowledgement selector uses a bounded batched D1 action-state lookup (up to 500 jobs, repository chunking) rather than one public-outcome query per notification. It acknowledges at most one verified reply before selecting new reply work. Workflow envelopes contain IDs/status only, not comment or draft text.
- **Integration boundary:** the rendered-evidence persistence unit is exported and tested, but it is not yet connected to an automatic Firecrawl capture source or invoked by the main notification Workflow sequence. The main sequence can acknowledge only evidence already captured and durably stored. No Firecrawl request or observer job was made/created; do not claim rendered verification is automatically operating.
- **Exact-SHA gates on `4b4cc61`:** all five passed: Source CI `50935593160` (1,974 tests, zero failures, dry-run and artifact proof), fast PR feedback `50935593107`, offline verification `50935593114`, first-pass writing `50935593211`, and candidate offline CPU profile `50935593134`. CPU profile evidence is Node/V8 offline only, not Cloudflare production CPU proof.
- **Next engineering work:** extract the single-notification-reply public-write unit from the existing heartbeat action path. Preserve the saved intent reservation, uncertain-outcome readback-only recovery, exact job/intent correlation, no automatic public-write retries, 55/day shared cap, 15/day notification subcap, three public comment actions per heartbeat and 21-second gap. Then define a safe hand-off for already-budgeted rendered capture evidence without routine duplicate Firecrawl calls or exceeding its 1,000-credit monthly free ceiling.
- **Production and cost boundary:** Worker v331 remains at 100% traffic on its natural :15/:45 schedule. No production Worker/Workflow/D1/KV/secrets/Cron changes, migrations, live Moltbook reads or writes, challenge replays, synthetic heartbeats, manual restarts, Firecrawl scrapes, paid services or overages. £0 / Cloudflare Free only; Gemma 4 26B remains the default AI brain. Barry Onions and retired Floot Rusty remain untouched.

---

## 2026-12-22T00:10Z — notification post and reply Workflow units integrated

- **Candidate:** PR [#963](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/963), branch `candidate/rusty-cpu-20261221`, base `rusty-production-release-20261211`. PR remains open, draft and unmerged; GitHub currently reports `mergeable=false`. Do not merge or deploy.
- **Latest tested code-bearing SHA:** `30bcef536f94d8fd1abfd483e7fda2db877cb353`. All five exact-SHA gates passed:
  - Source CI [50932117816]: **1,964/1,964 offline tests passed, zero failures**; workflow YAML checks **11/11**; exact-SHA offline acceptance proof passed.
  - Fast PR feedback [50932118012].
  - Offline verification regression checks [50932117783].
  - First-pass writing regression [50932117800].
  - Candidate offline CPU profile [50932117767].
- **Notification processing now connected as durable zero-automatic-retry units:**
  - Read/classify one bounded inbox page; persist public items independently; unknown event types remain durable and keep the inbox cursor held.
  - Select a bounded post inventory from saved public notifications and retry markers. Process one post's comment pages and one comment work unit at a time.
  - Persist comment-page cursors only after selected comments have durable completion markers. Commit the normal scan cursor after each completed normal post; prioritised retries never rewind it.
  - On a genuine comment-read failure, persist a retry marker and preserve the existing comment cursor. Previously saved public notification content may be used as fallback. A budget-deferred read is never bypassed.
  - Select one due saved public-comment notification and draft/queue it in its own durable step. The selected ID, not comment content, is carried in the envelope. Existing AI attempt reservation, deterministic job identity, editorial checks and cooldown logic are reused. At most one notification reply draft is attempted per heartbeat.
  - Hold the inbox-page cursor while selected post work or additional eligible reply drafts remain. Once the page is fully drained, its commit resets the per-page scan cursor as in the legacy synchroniser.
- **Home-read policy reconciliation:** supplementary `/home` reads remain deferred while the primary inbox is being drained. The Workflow does not call the home step; the runtime notification adapter does not pass a separate `homeReadClient`. The optional helper rejects pre-inbox use and is only permitted after the inbox cursor is null. This follows the production release branch decision.
- **Evidence boundary:** production and isolated Wrangler builds were dry-run only. Offline acceptance proof recorded arithmetic/post checks 10/10 and comment/notification draft checks 100/100 with zero Cloudflare resource use. Offline Node/V8 CPU results are not Cloudflare per-step CPU evidence. Live Worker v331 CPU issue and the earlier logical `RST-RUN-001` failure remain unresolved.
- **Next engineering action:** extract the public-write, authoritative rendered-readback and notification-acknowledgement phases. Do not treat an API response as public success; require the Moltbook rendered green Verified badge. Preserve the 55/day shared comment/reply cap, 15/day notification-reply subcap, max three public actions per heartbeat, 21-second write gap, public-only handling, and request-budget lanes.
- **Safety:** Worker v331 at 100% traffic, natural :15/:45 Cron, production D1/KV, secrets, AI model assignments, Moltbook activity and production configuration remain untouched. No production Workflow resource/binding, migration, live Moltbook request/write, synthetic heartbeat, challenge replay, manual restart or deployment. £0 / Cloudflare Free only; Gemma 4 26B remains Rusty's default AI brain. Barry Onions and retired Floot Rusty remain untouched.

---
## 2026-12-22T00:10Z — durable notification reply drafting and deferred page cursor commit

- **Candidate:** PR #963, branch `candidate/rusty-cpu-20261221`, base `rusty-production-release-20261211`. Exact tested head before this resume-state update: `30bcef536f94d8fd1abfd483e7fda2db877cb353`. PR is open/draft/unmerged/mergeable.
- **Exact-SHA gates:** all five passed. Source CI [50932117816] passed **1,964/1,964, zero failures**; fast PR feedback [50932118012], offline verification [50932117783], first-pass writing [50932117800], and candidate offline CPU profile [50932117767] all passed on the same SHA.
- **Notification workflow now connected:** inbox page read/classification and per-item persistence; bounded post inventory; one-post comment-page reading; one-comment durable processing; separate per-post cursor commits; normal-post scan-cursor commits; one pending public-comment reply selection and one reply draft/queue work unit.
- **Retry and budget safeguards:** Workflow step retries remain zero. Request-budget snapshots are restored/carry-forward across runtime creation. Failed comment reads retain the saved cursor and durable retry marker; already-saved public notification comments may be processed as fallback. A request explicitly deferred by the protected request budget is never bypassed. Prioritised retry posts never advance/rewind the normal scan cursor.
- **Reply drafting:** the new `selectReplyWorkUnit()` and `draftReplyWorkUnit()` reuse the legacy synchroniser's due-retry inspection, AI attempt marker, deterministic job IDs, editorial validation, retry cooldown and notification/job linkage. Only `moltbook-post-comment` records can enter the public reply-draft path; private/inbox event records are excluded. The workflow selects one due reply per heartbeat and stores only the notification ID in the envelope, not comment/draft content.
- **Inbox cursor ownership:** the main Workflow invokes the inbox-page reader with deferred cursor commit. It processes post/comment work and the one due reply first; the separate page-cursor commit step advances only when the page is fully classified and no selected post or eligible reply backlog remains. If the page is held, unrelated research can proceed where no active notification unit blocks it.
- **`/home` decision:** supplementary home reads remain deferred while the primary inbox is being drained. The main runtime sequence does not use `getHome()`; do not restore the older inline home-first behaviour without a new decision and budget review.
- **Next engineering action:** split the existing public-action pipeline into a durable single-job public-write unit, an authoritative rendered Moltbook Posts/Comments readback unit, and a final acknowledgement unit. A job/notification must not be marked publicly answered from API success alone; only the rendered green Verified badge confirms public success. Preserve the three-actions-per-heartbeat, 55/day shared cap, 15/day notification subcap, 21-second gap, no-private-message rule and zero automatic write retries.
- **CPU/evidence boundary:** the candidate offline CPU profile passed, but it is not live Cloudflare CPU evidence. The live v331 CPU incident and earlier `RST-RUN-001 / unclassified-runtime-error` remain unresolved. No claim of a production CPU fix.
- **Safety:** Worker v331, natural :15/:45 Cron, production D1/KV, secrets, Gemma 4 26B, Moltbook activity and traffic settings untouched. No production Workflow resource/binding, migration, live API request/write, challenge replay, manual heartbeat/restart or deployment. £0 / Cloudflare Free only; Barry Onions and retired Floot Rusty untouched.

---

## 2026-12-21T23:22Z — durable per-source discovery integration and restart proof

- **Candidate:** PR #963, branch `candidate/rusty-cpu-20261221`, base `rusty-production-release-20261211`. Exact tested source head before this documentation refresh: `daf2982894721802f1d18704ae0c6750a9854271`. PR remains open/draft/unmerged.
- **Exact-head gates:** all five passed. Source CI [50924176153] passed **1,934/1,934, zero failures**; fast PR feedback [50924176155], offline verification [50924176330], first-pass writing [50924176288], and candidate offline CPU profile [50924176171] passed.
- **Implemented:** discussion discovery now runs as one planned source per durable Workflow step. A heartbeat/source-scoped D1 record is reserved before the public GET; the bounded posts and diagnostics are saved before the step reports completion. Replays reuse completed records. If a read was reserved but its result could not be saved, the next attempt records an uncertain outcome and does not blindly repeat the GET.
- **Aggregation:** a distinct `discussion-discovery` unit waits until all planned source records exist, then combines/deduplicates/ranks them and persists candidates using stable IDs before finalisation. The source collection is not stored in the 8 KB Workflow envelope.
- **Budget and profile preservation:** Profile B's seven-source order (three global feeds, two searches, two rotating communities) and Profile A's four-source rotating plan remain intact. The first supplementary-search reserve decision and the exact eight-lane request-budget snapshot survive fresh runtime instances. A later parser fix matches known source suffixes so heartbeat IDs containing colons are not truncated.
- **Restart proof:** the local two-process Wrangler Workflow test completes `posts:new` in process one, restarts against the same local state, and resumes exactly at `posts:hot` in process two. The discovery budget advances from one used request to two, proving it was carried rather than reset. The local test Workflow retains its original four-step ceiling; no remote Workflow resource or production binding is used.
- **Offline CPU diagnostics:** exact-output writing scorer median 0.0675 to 0.0238 ms/call; London-time conversion median 13.968 to 5.820 ms per 1,825 conversions. These are offline Node comparisons only. Live Cloudflare CPU overrun and the v331 logical failure remain unresolved.
- **Next engineering action:** build the notification post-selection coordinator around the extracted inbox and one-comment units. Preserve the existing `/home`-first contract; produce a bounded durable post inventory from home activity, saved notifications and retry markers; process one post/comment unit at a time; and commit the comment cursor only after selected work is durably complete. Then extract reply draft/queue/acknowledgement and public-write/readback phases.
- **Safety:** Worker v331, natural :15/:45 Cron, production D1/KV, secrets, Gemma 4 26B, Moltbook activity and production configuration untouched. No production Workflow resource/binding, migration, live API request/write, challenge replay, manual heartbeat/restart or deployment. £0 / Cloudflare Free only.

---

## 2026-12-21T23:21:36Z — durable per-source discovery Workflow units validated

- **Candidate:** PR #963, branch `candidate/rusty-cpu-20261221`, base `rusty-production-release-20261211`. Exact tested code-bearing SHA: `daf2982894721802f1d18704ae0c6750a9854271`. PR remains open/draft/unmerged.
- **Exact-head gates:** all five passed: Source CI [50924176153], fast PR feedback [50924176155], offline verification [50924176330], first-pass writing [50924176288], candidate offline CPU profile [50924176171].
- **Implemented:** coordinator-selected, heartbeat-scoped `discussion-source` units; stable Profile A/B source plans; one public source read per unit; durable D1 source result and search-preflight checkpoints; protected discovery-lane routing; budget snapshot carry-through; conservative uncertain-read recovery; pre-transport deferral when a lane is exhausted; aggregation/ranking only after all sources complete.
- **Finalisation:** existing D1 table only, no migration. A D1 atomic batch commits the discovery completion marker and next schedule together. Source/plan checkpoints are cleaned after the marker; replay sees the marker and retries cleanup without rereading feeds or repeating finalisation.
- **Restart evidence:** local Wrangler proof processes one source before and one after a two-process restart. The isolated Workflow config has a four-step ceiling, so this proof deliberately stays within that limit. It verifies the next source identity and discovery budget advancing from one to two. The full seven-source Profile B sequence, search reserve, finalisation and candidate progression are covered by the offline coordinator/research tests.
- **Important runtime wiring:** `readDiscussionDiscoverySourceWorkUnit` and its budget snapshot are taken from the protected discovery client, not the optional research client. The runtime passes `getSubrequestBudgetSnapshot` into the research cycle; the wrapper preserves a checkpoint's saved snapshot when a unit is replayed.
- **Not proven:** no live Cloudflare Workflow execution, per-step Cloudflare CPU measurement, or live CPU fix. The offline Node/V8 CPU profile is comparative evidence only. Production v331 CPU overrun and the earlier generic logical-step failure remain unresolved.
- **Next engineering action:** profile a single source-read unit and the aggregate/finalisation unit separately; optimize or split any remaining CPU-heavy research unit. Keep conversation and candidate processing independently resumable and retain the existing quality, action and request caps.
- **Safety:** no production Worker, Cron, D1/KV, Workflow resource/binding, secrets, Gemma 4 26B, Moltbook activity or deployment changed. No live API requests/writes, synthetic heartbeats, challenge replays or paid services. £0 / Cloudflare Free only.

---

## 2026-12-21T22:47:43Z — per-source discussion discovery groundwork validated

- **Candidate:** PR #963, branch `candidate/rusty-cpu-20261221`, base `rusty-production-release-20261211`. Exact tested head: `11ebe070ecdaf4966b029dd7bf934de017a08a2c`. PR remains open/draft/unmerged.
- **Exact-head gates:** all five passed. Source CI [50917949883] passed **1,922/1,922, 0 failures**. First-pass writing [50917949772], offline verification [50917949840], fast PR feedback [50917949819], and offline CPU profile [50917949786] passed.
- **Implemented:** deterministic discussion discovery source plan; Profile B seven-source order (three global feeds, two searches, two community feeds); Profile A three global feeds plus the existing time-rotated search/community source; stable source IDs; independently callable one-source read unit; source-local unavailable/deferred diagnostics; explicit search-reserve guard; community provenance.
- **Tests:** source plan rotation/order, stable identity, one-source transport, Profile B public-feed reader, community provenance, search hold before transport, invalid source identity, and isolated failed-source handling. Full suite: 1,922 passed, zero failed.
- **Not yet integrated:** the legacy `listDiscussions()` remains unchanged and is still the compatibility path. The new one-source reader is not yet called by the Workflow coordinator. No durable per-source result checkpoint or final merge/rank unit exists. Therefore discovery is not yet fully resumable and no per-step CPU claim is made.
- **Next engineering action:** persist one source result under a deterministic heartbeat/source key; select one planned source per Workflow step; carry the exact request-budget snapshot and initial supplementary-search reserve decision across fresh runtime instances; after all planned sources are complete, run a separate bounded merge/rank/finalise unit. Add replay, partial-failure, restart, Profile A/B and 45-step/50-subrequest tests before connecting it to broader research.
- **CPU boundary:** the offline CPU profile passed, but it does not establish live Cloudflare CPU compliance. Live v331 CPU overrun and the prior generic logical-step failure remain unresolved.
- **Safety:** Worker v331, natural :15/:45 Cron, production D1/KV, secrets, Gemma 4 26B, Moltbook activity and production configuration untouched. No production Workflow resource/binding, migration, live API request/write, challenge replay, manual heartbeat/restart or deployment. £0 / Cloudflare Free only.

---

## 2026-12-21T22:40Z — resource-free Workflow entrypoint bundle proof

- **Candidate:** PR #963, branch `candidate/rusty-cpu-20261221`, base `rusty-production-release-20261211`. Exact tested source SHA: `d69973d3a748d41deb91241597c77df741034a38`. PR remains open and draft.
- **Exact-head gates:** all five passed. Source CI [50916737201] passed **1,916/1,916, 0 failed**. First-pass writing [50916737270], offline verification [50916737166], fast PR feedback [50916737165], and candidate offline CPU profile [50916738002] all passed.
- **Workflow bundle:** the alternate `research-workflow-worker.js` imports Cloudflare's `WorkflowEntrypoint`, exports the `RustyResearchWorkflow` class, and delegates to the testable `runResearchWorkflowInstance()` adapter. The no-resource offline Wrangler config now bundles this entrypoint successfully.
- **No activation:** the offline config declares no Workflow binding/resource, D1, KV, AI, routes, Cron or public hostname. No Workflow resource was created and no deployment was performed. The production Worker entrypoint and scheduled handler remain unchanged. This is bundle evidence, not proof of a live Cloudflare Workflow execution.
- **Workflow implementation already present:** bounded inbox page read, D1 cursor restoration, one durable step per public inbox event, cursor-last commit, held/unclassified non-starvation, and independent per-post comment processing/cursor-commit steps. Request-budget snapshots are carried between recreated runtimes.
- **Still outstanding:** main Workflow does not yet orchestrate per-post selection into comment units, reply draft/queue/acknowledgement, public write/readback, or full research candidate selection in one durable flow. A real Cloudflare Workflow resource/binding and production Cron hand-off remain deliberately unconfigured. Two-process local persistence proof still covers the research loop, not the complete notification/comment/reply flow.
- **CPU:** the offline CPU profile passed and includes the resource-free Workflow bundle check. This does not prove the live Cloudflare Cron CPU overrun is fixed; live CPU attribution and production measurements remain outstanding.
- **Safety:** production Worker v331 and natural :15/:45 Cron untouched. No production Workflow resource/binding, deployment, D1/KV operation, migration, live Moltbook request/write, AI inference, challenge replay, manual heartbeat/restart or Cron change. £0 / Cloudflare Free and Gemma 4 26B unchanged.
- **Next:** build the post-selection coordinator, then extract reply draft/queue/acknowledgement and public-write/readback steps. Extend local two-process restart proof to the full notification/comment sequence before considering any isolated Workflow resource or production activation.

---

## 2026-12-21T22:31Z — notification-first Workflow page and cursor recovery

- **Candidate:** PR #963, branch `candidate/rusty-cpu-20261221`, base `rusty-production-release-20261211`. Exact tested source SHA: `ee6ded454d308ef709dd22895e5f909c7b9b4926`. PR remains open and draft.
- **Exact-head gates:** all five passed. Source CI [50914863553] passed **1,916/1,916, 0 failed**. First-pass writing [50914863450], offline verification [50914863544], fast PR feedback [50914863555], and candidate offline CPU profile [50914863466] all passed. Source CI also passed exact-SHA production and isolated Wrangler dry-run builds and reproducible artifact checks; no deployment was performed.
- **Notification-first ordering:** `runResearchWorkflowInstance()` now runs the bounded inbox page workflow before the research loop, using one heartbeat-scoped envelope and request-budget snapshot.
- **Durable page workflow:** `runNotificationInboxPageWorkflow()` reads one bounded page, persists each deduplicated public event in its own zero-retry `step.do`, then makes a separate cursor-commit decision. Private-message content is excluded from the Workflow page snapshot. A failed event save prevents cursor commit; deterministic notification IDs make already-saved events replay-safe.
- **Cursor recovery:** when a new Workflow envelope does not carry an inbox cursor, the page step reads the saved D1 cursor through `getInboxPageCursorWorkUnit()` before the next inbox GET. Successful page commit updates the saved continuation cursor; a held/failed commit preserves the current cursor and budget snapshot.
- **Unclassified-event safety:** unknown typed events are durably retained as unclassified and prevent inbox-page cursor advancement. The cursor decision is itself completed as a held unit, so unrelated research can still proceed; the held inbox page does not starve Profile A or B research.
- **Budget continuity:** the same heartbeat-scoped request-budget snapshot is restored through initialisation, page read, each event save, cursor decision and research selection. Tests cover the failed-read budget handoff, page replay, item replay, cursor-last ordering, saved-cursor restoration and non-starvation.
- **Comment cursor guard:** per-post comment cursor commit now requires an explicitly confirmed committed result; an unconfirmed write remains held.
- **Still outstanding:** the new notification Workflow page/item path is an offline candidate orchestration helper, not a deployed Cloudflare `WorkflowEntrypoint` or configured Workflow resource. Reply draft/queue/acknowledgement phases and full research-phase Workflow wiring remain separate work. The legacy `sync()` remains the production compatibility path.
- **CPU:** the offline CPU profile gate passed. This is not proof that the live Cloudflare CPU overrun is fixed; live CPU attribution and production measurements remain outstanding.
- **Safety:** production Worker v331 and natural :15/:45 Cron remain untouched. No production Workflow resource/binding, deployment, production D1/KV operation, migration, AI inference, Moltbook request/write, manual heartbeat/restart or Cron change. £0 / Cloudflare Free and Gemma 4 26B remain unchanged.
- **Next:** extract durable reply draft/queue/acknowledgement and wire research candidate selection into the same Workflow envelope. Then prove end-to-end restart and step/subrequest accounting in the isolated local runner before considering a Cloudflare Workflow entrypoint or production resource.

---

## 2026-12-21T22:31Z — durable per-post comment Workflow units

- **Candidate:** PR #963, branch `candidate/rusty-cpu-20261221`, base `rusty-production-release-20261211`. Exact tested source SHA: `ee6ded454d308ef709dd22895e5f909c7b9b4926`. PR remains open and draft.
- **Inbox integration:** the notification-first page Workflow remains connected before the research loop. It restores the persisted inbox cursor, stores only deduplicated public events in Workflow history, persists each event independently, and commits the inbox cursor only after the page is safely processed. Unclassified events remain durable and hold the inbox cursor without starving unrelated research work.
- **Per-post comment work:** added `runNotificationCommentWorkUnitStep()`. Each step processes one selected public comment, saves its deterministic notification and per-post processed-ID checkpoint, and carries the heartbeat-scoped request-budget snapshot into the next fresh runtime. If more selected comments remain, it schedules the next deterministic comment unit; deferred/failed work keeps its identity and budget snapshot.
- **Comment cursor commit:** added `runNotificationCommentCursorCommitStep()` as a separate zero-retry durable step. It advances only after the synchroniser confirms the selected comments are complete; pending/stale/unconfirmed checkpoints remain held. A commit is accepted only when both status and explicit committed flag confirm success.
- **Safety:** comment steps do not draft replies or perform public writes. Reply draft/queue/acknowledgement and public-write/readback remain outside this extracted coordinator.
- **Exact-SHA validation:** Source CI [50914863553] passed **1,916/1,916, 0 failed**. First-pass writing [50914863450], offline verification [50914863544], fast PR feedback [50914863555], and offline CPU profile [50914863466] all passed. Production/isolated Wrangler builds, reproducible bundle checks and prebuilt-upload checks were dry-runs only.
- **CPU boundary:** offline CPU profiling/benchmarks are diagnostic only; live Cloudflare Cron CPU overrun remains unproven and unresolved.
- **Still outstanding:** a post-selection coordinator that feeds due post IDs into these comment units; reply drafting/queue/acknowledgement and public-write/readback orchestration; a real `WorkflowEntrypoint` export/configuration and isolated runtime proof; live CPU diagnosis.
- **Production protection:** Worker v331 and natural :15/:45 Cron untouched. No production Workflow resource/binding, deployment, D1/KV operation, migration, live Moltbook request/write, AI inference, challenge replay, manual heartbeat/restart or Cron change. £0 / Cloudflare Free and Gemma 4 26B unchanged.

---

## 2026-12-21T22:24Z — notification-first durable Workflow page

- **Candidate:** PR #963, branch `candidate/rusty-cpu-20261221`, base `rusty-production-release-20261211`. Exact code-tested SHA: `0fb9ef786936ad15b01cd2be0c7621acb130c566`; subsequent branch head `b3f9bd9d1183e7db8adc45b4105848644e35afee` contains documentation-only updates. PR remains open and draft.
- **Workflow sequence:** `runResearchWorkflowInstance()` now invokes `runNotificationInboxPageWorkflow()` before the research loop. The page reader stores only deduplicated public inbox events in its durable step result; private-message content is discarded before Workflow history.
- **Per-event durability:** each public inbox event is persisted through its own zero-retry `runNotificationInboxItemStep()`. Deterministic IDs make replay idempotent. Unclassified event types are durably recorded as unclassified and do not get treated as safe no-reply work.
- **Cursor safety:** the page cursor is committed only after all public event steps complete. An unclassified event leaves the commit unit active and keeps the source cursor open; failed event saves stop before cursor commit. Failed/deferred page reads retain the consumed request-budget snapshot and leave the cursor unchanged.
- **Budget continuity:** every page-read, item-persistence and cursor-commit runtime is recreated with the exact prior envelope budget snapshot. The notification read consumes the protected notification lane once; item persistence and cursor commit do not recreate or reset the allowance.
- **Exact-SHA validation:** Source CI [50913762072] passed **1,908/1,908, 0 failed**. First-pass writing [50913761962], offline verification [50913762141], fast PR feedback [50913762004], and offline CPU profile [50913762033] all passed. Production and isolated Wrangler builds, reproducible bundle checks and prebuilt-upload checks were dry-runs only.
- **CPU boundary:** offline component benchmarks passed; this does not prove the live Cloudflare Cron CPU overrun is fixed.
- **Still outstanding:** Workflow orchestration of per-post comment pages, notification reply drafting/queue/acknowledgement and final public-write/readback steps; a real `WorkflowEntrypoint` export/configuration and isolated deployment proof; live CPU diagnosis. The existing production scheduled `sync()` path remains unchanged.
- **Safety:** production Worker v331 and natural :15/:45 Cron untouched. No production Workflow resource/binding, deployment, D1/KV operation, migration, live Moltbook request/write, AI inference, challenge replay, manual heartbeat/restart or Cron change. £0 / Cloudflare Free and Gemma 4 26B unchanged.

---

## 2026-12-21T22:15:47Z — durable inbox event Workflow step

- **Candidate:** PR #963, branch `candidate/rusty-cpu-20261221`, base `rusty-production-release-20261211`. Exact tested source SHA: `5f18a9a6543c17f12ffffd126a9df36f1ee330df`. PR remains open and draft.
- **Exact-head gates:** all five passed. Source CI [50912046965] passed **1,900/1,900, 0 failed**. First-pass writing [50912046883], offline verification [50912046953], fast PR feedback [50912046929], and offline CPU profile [50912046890] all passed. Source CI also passed the exact-SHA production and isolated Wrangler dry-run builds and reproducible artifact checks.
- **Inbox event persistence:** `persistNotificationInboxItemWorkUnit()` stores one public inbox event using a deterministic ID; replay returns the existing record. Private messages are excluded without storing their content; unfamiliar typed events are durably stored as unclassified rather than guessed into a reply/no-reply category; a save that cannot be confirmed fails closed.
- **Synchroniser facade:** added `persistInboxItemWorkUnit()`, using the runtime clock when the caller does not supply `checkedAt`. It does not draft a reply or perform a public action.
- **Durable Workflow step:** added `runNotificationInboxItemStep()`. It validates the event ID against the active `notification-item` work unit, runs inside a zero-retry `step.do`, recreates the runtime with the exact heartbeat-scoped budget snapshot, persists one event, and returns the updated snapshot in the next envelope. Workflow replay reuses the stored step result; deterministic event persistence makes a callback replay safe if the record save happened before the step result was committed.
- **Identity compatibility:** stable inbox event IDs now accept the API's `id`, `event_id`, `eventId`, `notification_id` and `notificationId` forms, matching the Workflow work-unit identity validation.
- **Scope boundary:** this is a tested durable item step, not a complete notification Workflow loop. It does not yet orchestrate page acquisition, sequential item steps, reply drafting/queue/acknowledgement or final inbox cursor commit. The legacy `sync()` remains the compatibility/production path. No Cloudflare Workflow resource/binding or production Cron integration exists.
- **CPU:** offline CPU profile passed; this is not evidence that live Cloudflare CPU overrun is fixed.
- **Safety:** Worker v331 and natural :15/:45 Cron remain untouched. No production Workflow resource/binding, deployment, production D1/KV operation, migration, AI inference, Moltbook request/write, manual heartbeat/restart or Cron change. £0 / Cloudflare Free and Gemma 4 26B remain unchanged.
- **Next:** build a durable page-read step and sequential page-item coordinator that carries the page result and the same budget snapshot across every step, then extract reply draft/queue/acknowledgement. Keep the page cursor held until every item has been safely completed and the page-level guard authorises commit.

---

## 2026-12-21T22:09Z — guarded inbox and post-comment cursor commits

- **Candidate:** PR #963, branch `candidate/rusty-cpu-20261221`, base `rusty-production-release-20261211`. Exact tested source SHA: `3999ee49b1d9fbd75ff95111e4350f0c1ea09f01`. PR remains open and draft.
- **Exact-head gates:** all five passed. Source CI [50910814561] passed **1,889/1,889, 0 failed**, including the local Workflow persistence test and production/isolated build dry-runs. First-pass writing [50910814488], offline verification [50910815592], fast PR feedback [50910814707], and candidate offline CPU profile [50910815031] all passed.
- **Inbox page work:** `readNotificationInboxPageWorkUnit()` reads/classifies one bounded page and respects the protected request budget. `commitNotificationInboxPageWorkUnit()`, exposed as `commitInboxPageWorkUnit()`, refuses to commit until the caller reports the page fully processed, refuses missing/repeated next cursors, and prefers the atomic D1 paired-cursor method. Its legacy adapter path reports a partial commit if the page cursor saves but the post-scan cursor reset fails.
- **Post comment cursor:** `commitNotificationPostCommentPageWorkUnit()` validates the saved checkpoint and expected cursor, refuses to advance while selected comments remain, and persists the next page cursor only after all selected comment IDs are completed. Stale checkpoints and unconfirmed writes fail closed.
- **Comment restart:** `processNotificationCommentWorkUnit()` restores page size, cursor and processed IDs, processes one comment, persists the deterministic notification first, then records its completion. Failed notification saves leave the prior checkpoint unchanged; failed completion-marker saves replay safely without duplicate notification records. The operation does not draft or create reply jobs.
- **Still outstanding:** the legacy `sync()` remains the production compatibility path. The new inbox/post/comment read, process and cursor-commit units are not yet wired as separate Workflow coordinator steps; inbox-event persistence, reply draft/queue/acknowledgement and final coordinator-owned cursor commit still need extraction and end-to-end local restart coverage.
- **CPU:** the offline CPU profile passed. It is diagnostic only and does not prove the live Cloudflare CPU overrun is fixed.
- **Safety:** production Worker v331 and natural :15/:45 Cron remain untouched. No production Workflow resource/binding, deployment, D1/KV operation, migration, live Moltbook request/write, AI inference, manual heartbeat/restart or Cron change. £0 / Cloudflare Free and Gemma 4 26B remain unchanged.
- **Next:** add durable inbox-event item handling and wire notification phases through the existing Workflow envelope, preserving all request-budget counters at each runtime recreation. Do not activate production Workflow until the end-to-end restart, step/subrequest and CPU evidence is complete.

---

## 2026-12-21T22:03Z — resumable notification comment work unit

- **Candidate:** PR #963, branch `candidate/rusty-cpu-20261221`, base `rusty-production-release-20261211`. Exact tested source SHA: `418baf247273baeea8d865c7d09edae921f90506`. PR remains open and draft.
- **Exact-head gates:** all five passed. Source CI [50909747505] passed **1,875/1,875, 0 failed**, including the local offline Workflow persistence tests and dry-run build checks. First-pass writing [50909747479], offline verification [50909747581], fast PR feedback [50909747586], and candidate offline CPU profile [50909747547] all passed.
- **Notification units:** the candidate now has a read-only `readNotificationInboxPageWorkUnit()`, one-page public post reader `readNotificationPostWorkUnit()`, pure one-comment selector `selectNotificationPostCommentWorkUnit()`, deterministic notification persistence `persistNotificationCommentWorkUnit()`, and the independently callable `processNotificationCommentWorkUnit()`. The synchronizer exposes this as `processCommentWorkUnit()`.
- **Restart guarantees:** the comment unit loads the saved per-post checkpoint, reads the same saved comment-page cursor, processes one selected public comment, persists its deterministic notification record, then writes that comment ID to the durable processed-ID checkpoint. It never advances the comment-page cursor. If the notification save fails, the prior cursor and processed IDs remain unchanged. If the notification save succeeds but the checkpoint write fails, replay reuses the deterministic notification ID and can safely retry the marker. It does not draft or create a reply job.
- **Tests:** fresh-runtime continuation selects the next comment using only durable repository state; failed-save cursor retention, failed-marker replay, malformed checkpoint fail-closed behaviour, and the no-reply-job boundary are covered. The existing one-post selection and round-robin post tests remain in place.
- **Scope boundary:** this is offline source/test evidence. The legacy `sync()` remains the compatibility path and still contains the full reply draft/queue/acknowledgement and final inbox-page cursor commit logic. The standalone inbox/post/comment units are not yet wired as separate production Workflow coordinator steps. Research feed, agent discovery, follow planning and recommendations remain to be decomposed.
- **CPU:** the offline CPU profile gate passed; it does not prove the live Cloudflare CPU overrun is fixed. No live CPU attribution or production per-step CPU measurement was made.
- **Live boundary:** Worker v331 and natural :15/:45 Cron remain untouched. No production Workflow resource/binding, deployment, production D1/KV operation, migration, AI inference, Moltbook request/write, manual heartbeat/restart, or Cron change. £0 / Cloudflare Free, Gemma 4 26B and the existing public-action limits remain unchanged.
- **Next:** extract the remaining inbox-page acknowledgement/final-cursor commit and reply draft/queue as separately durable coordinator phases, then add local two-process Workflow restart coverage for those phase boundaries. Keep all work in PR #963 and do not activate a production Workflow yet.

---

## 2026-12-21T21:53Z — pure post-comment selector and isolated Workflow bundle proof

- **Candidate:** PR #963, branch `candidate/rusty-cpu-20261221`, base `rusty-production-release-20261211`. Exact tested code head before this documentation update: `a77f6ab98ef6da275df73f769019ddf0af40f32c`. PR remains open, draft, mergeable and undeployed.
- **Exact-head gates:** all five passed: Source CI [50907903624] passed **1,868/1,868, 0 failed**, including local two-process Wrangler Workflow restart proof and all isolated dry-run builds; first-pass writing [50907903464], offline verification [50907903598], candidate offline CPU profile [50907903614], and fast PR feedback [50907903510].
- **Research:** D1 single-row selectors choose one due joined conversation or one eligible discussion candidate per bounded unit. Completed heartbeat unit IDs are excluded on refresh; existing due-time, follow-up, retry, deferral and writing-quality eligibility is preserved. Legacy candidates missing `terminalSkip` remain eligible.
- **Notification operations:** `readNotificationPostWorkUnit()` reads and normalises one public post comment page using its saved cursor and protected request budget; it does not write or advance cursors. The synchronizer exposes it as `readPostWorkUnit()`, and the legacy `sync()` facade uses it. Public fallback is limited to transient authenticated read failures when the public reader is available; failures return sanitised serialisable metadata.
- **Comment selection/persistence:** `selectNotificationPostCommentWorkUnit()` is now a pure, exported selector for one eligible comment. It preserves explicit notification priority, /home unread-count recovery, saved pending notifications, processed IDs, deleted/self-comment exclusions and the home activity time boundary. The compatibility sync loop uses this selector. `persistNotificationCommentWorkUnit()` saves one selected comment under its deterministic notification ID, without AI drafting or public action; the synchronizer exposes `persistCommentWorkUnit()` and the sync loop uses the same persistence operation. Replay tests prove no duplicate notification.
- **Workflow packaging:** a Cloudflare Workflow entrypoint factory and alternate `research-workflow-worker.js` module exist. The offline-only `wrangler.research-workflow-offline.jsonc` config has no Workflow resource, Cron, D1, KV, AI, route or public hostname. Candidate CPU CI successfully ran its `wrangler deploy --dry-run` bundle proof with no live credentials. Production `src/worker/index.js` remains the default entrypoint.
- **Budget / Workflow proof:** the durable envelope carries all eight request-budget lanes and validates heartbeat scope/profile on runtime recreation. Profile B's protected discovery pool remains 7/7 after local two-process restart. The research Workflow instance adapter has durable initialisation/replay tests. All evidence remains offline/local only.
- **Still outstanding:** the notification page acquisition/classification, one-post read, one-comment select/persist, reply draft/queue and final cursor commit are not yet distinct coordinator steps. Feed, agent discovery, follow planning and recommendations also remain to be split. The ordinary production :15/:45 runner is not wired to the Workflow coordinator; no per-step production CPU proof exists.
- **Live boundary:** Worker v331 and natural `:15`/`:45` Cron remain untouched. The 18:45 heartbeat logical failure `RST-RUN-001 / unclassified-runtime-error` and 822 ms CPU reading remain unresolved. No production Workflow resource/binding, production D1/KV operation, migration, AI request, Moltbook request/write, Cron change, manual heartbeat/restart, or deployment. £0 / Cloudflare Free, Gemma 4 26B and all public-action caps remain unchanged.
- **Next:** expose the pure post-comment selector on the synchronizer, then add notification page/post/comment phases to the local Workflow coordinator with durable completion and exact cursor-commit tests. Preserve all eight budget lanes, zero automatic side-effect retries and the existing action caps. Keep all work in PR #963.

---

## 2026-12-21T21:45Z — one-post read and one-comment persistence operations

- **Candidate:** PR #963, branch `candidate/rusty-cpu-20261221`, base `rusty-production-release-20261211`. Exact tested code head before this documentation update: `c82a29cf0c8ee114432f99f943ae5bf8bc016482`. PR remains open, draft, mergeable and undeployed.
- **Exact-head gates:** all five passed: Source CI [50906454416] passed **1,863/1,863, 0 failed**, including local two-process Wrangler Workflow restart and isolated-runtime dry-run; first-pass writing [50906454433], offline verification [50906454427], candidate offline CPU profile [50906454577], and fast PR feedback [50906454526].
- **Research:** D1 one-row selectors for due joined conversations and eligible discussion candidates are in place. They exclude heartbeat-completed unit IDs and preserve due-time, follow-up, retry, deferral and editorial eligibility. Legacy candidate records without `terminalSkip` remain eligible. Coordinator tests cover selector refresh after completion.
- **Notification operations:** `readNotificationPostWorkUnit()` reads and normalises one public post's comment page using the saved cursor and protected request budget. It does not write or advance cursors, supports the existing unauthenticated fallback when available, and returns sanitised JSON-safe error metadata. The synchronizer exposes it as `readPostWorkUnit()`; the compatibility `sync()` facade uses the same reader.
- **Notification persistence:** `persistNotificationCommentWorkUnit()` saves one selected comment under its deterministic notification ID without drafting or publishing a reply. The synchronizer exposes it as `persistCommentWorkUnit()`; the existing sync loop now uses that same persistence operation. Replay tests prove the same comment does not create a duplicate notification.
- **Budget / Workflow proof:** the full eight-lane request-budget snapshot is carried in the durable envelope and validated against heartbeat scope/profile on runtime recreation. Profile B's seven-request discovery reserve survives the local two-process restart proof. The separate `runResearchWorkflowInstance()` adapter has unit tests for durable initialisation and replay. All of this remains offline/local evidence only.
- **Still outstanding:** notification inbox-page acquisition/classification, one-post selection, one-comment persistence, reply draft/queue, and final page-cursor commit are not yet all wired as distinct coordinator Workflow steps. Feed, agent discovery, follow planning and recommendations also remain to be split. The ordinary production :15/:45 runner is not wired to a Cloudflare Workflow coordinator; there is no per-step production CPU proof.
- **Live boundary:** Worker v331 and natural `:15`/`:45` Cron remain untouched. The 18:45 heartbeat logical failure `RST-RUN-001 / unclassified-runtime-error` and 822 ms CPU reading remain unresolved. No production Workflow resource/binding, production D1/KV operation, migration, AI request, Moltbook request/write, Cron change, manual heartbeat/restart, or deployment. £0 / Cloudflare Free, Gemma 4 26B and all public-action caps remain unchanged.
- **Next:** continue the notification split by extracting the selection-and-persistence of one eligible comment from a fetched post page into a single bounded operation, then add the notification-page/item/comment phases to the local coordinator. Preserve exact cursor ownership, all eight budget lanes, zero automatic side-effect retries, and the existing action caps. Keep everything in PR #963.

---

## 2026-12-21T21:36Z — D1 single-row selection and legacy eligibility repaired

- Candidate PR #963, branch candidate/rusty-cpu-20261221, base rusty-production-release-20261211. Exact code/test SHA: ce62fe68b8a0fec92f479a61bebb257c85651e6c. PR open / draft / mergeable / undeployed.
- Exact-SHA gates all passed: Source CI [50904381865] 1,853/1,853 plus YAML 11/11; fast PR feedback [50904381845] 1,853/1,853; first-pass writing [50904381920]; offline verification [50904381849]; candidate offline CPU profile [50904381837].
- D1 research selection now returns one due joined conversation and one eligible discussion candidate, with completed Workflow IDs excluded by a bound JSON array. The coordinator fetches the chosen conversation/candidate by primary key and refreshes after a completed conversation so the next candidate can be selected without reloading the full inventory.
- Legacy eligibility regression fixed: SQL three-valued logic had excluded candidates with absent status/terminalSkip metadata. Nullable policy predicates now explicitly default to false, matching the JS eligibility policy. The two-process local Wrangler Workflow test confirms a newly saved candidate with missing optional metadata is selected and resumed.
- Durable Workflow boundary: pending heartbeat completion metadata is returned and restored across a fresh isolate. Request-budget snapshots remain scoped to the heartbeat; Profile B discovery uses seven requests and the continuation thread read uses one request in the local proof. No live requests/writes are made by this proof.
- Notification decomposition: pure inbox-page classification, one-comment selector and deterministic bounded post selector are present. The post selector is not yet a separately callable durable processing operation; inbox acquisition, backlog and post processing remain in the sync facade.
- Offline CPU evidence on this SHA: writing scorer 0.0752 to 0.0270 ms/call with exact result equality; London-time conversion 17.247 to 7.299 ms per 1,825 conversions, all 1,825 outputs identical. These are offline comparisons only; live Cloudflare CPU overrun and RST-RUN-001 remain unresolved.
- Still outstanding: independently resumable notification post operation and page-cursor checkpoint, notification coordinator phases, feed/agent/follow/recommendation work units, and scheduled-runner integration. No production Workflow resource or binding.
- Safety boundary: no production D1/KV writes, migration, AI call, Moltbook request/write, manual heartbeat/restart, Cron change or deployment. No production changes made in this work. Keep PR #963 draft.

---

## 2026-12-21T21:35Z — single-row research selection and legacy-candidate eligibility

- **Candidate:** PR #963, branch `candidate/rusty-cpu-20261221`, base `rusty-production-release-20261211`. Exact tested code head before this documentation update: `ce62fe68b8a0fec92f479a61bebb257c85651e6c`. PR remains open, draft, mergeable and undeployed.
- **Exact-head gates:** all five passed: Source CI [50904381865] passed **1,853/1,853, 0 failed**, including the local two-process Wrangler Workflow restart proof and isolated-runtime dry-run; first-pass writing [50904381920], offline verification [50904381849], candidate offline CPU profile [50904381837], and fast PR feedback [50904381845].
- **Research selection:** D1 now exposes `getNextJoinedConversationWorkUnit()` and `getNextDiscussionCandidateWorkUnit()`. Each returns one compact eligible row, excludes the current heartbeat's completed work-unit IDs using JSON-bound state, and keeps the existing due-time, follow-up, retry, deferral and writing-quality eligibility policy. The coordinator prefers these single-row selectors and refreshes them after each completed unit; it no longer needs to load a 100-row conversation list or the broad candidate inventory for each unit.
- **Legacy candidate safety:** missing `terminalSkip` metadata is treated as false rather than SQL NULL, so legacy discovered candidates remain eligible. The regression deliberately omits that field. The local Workflow proof now checks that the newly saved candidate is directly selectable before proceeding.
- **Test corrections:** coordinator test now expects the selector refresh after completing a conversation. Research-cycle instrumentation wraps the immutable repository instead of mutating it. Exact-head full suite passes.
- **Request budgets:** each Workflow envelope still carries the full eight-lane snapshot; runtime recreation validates heartbeat scope/profile and restores consumed counts. The local two-process proof confirms Profile B discovery consumption remains at 7/7 after restart. This is offline/local proof, not production Workflow integration.
- **Still outstanding:** the ordinary production :15/:45 runner is not wired to a Cloudflare Workflow coordinator; feed, agent discovery, follow planning and recommendations are not all separate units; notification post processing is not yet an independently callable operation; public-write/challenge/readback/report phases are not Workflow-integrated. Do not claim per-step production CPU compliance.
- **Live boundary:** Worker v331 and natural `:15`/`:45` Cron remain untouched. The 18:45 heartbeat logical failure `RST-RUN-001` / `unclassified-runtime-error` and 822 ms CPU reading remain unresolved. No production Workflow resource/binding, production D1/KV operation, migration, AI request, Moltbook request/write, Cron change, manual heartbeat/restart, or deployment. £0 / Cloudflare Free, Gemma 4 26B and all public-action caps remain unchanged.
- **Next:** continue the notification split by extracting one independently callable post-processing operation from the sync facade, with deterministic completion and page-cursor tests. Then add notification-page/item/comment units to the local coordinator while preserving all budget lanes and zero automatic retries. Keep everything in PR #963 and do not wire or deploy production.

---

## 2026-12-21T21:18Z — bounded notification post selector and replay-safe Workflow proof

- Candidate: PR #963, branch candidate/rusty-cpu-20261221, base rusty-production-release-20261211. Exact current code/test head: 4288f68750ebe30d93ec4ea58d822e06661ba658. PR remains open, draft, mergeable and undeployed.
- Exact-head gates: all five passed on this SHA: Source CI [50901140504] 1,849/1,849, fast PR feedback [50901140474] 1,849/1,849, first-pass writing [50901140457], offline verification [50901140499], and candidate offline CPU profile [50901140661].
- Notification progress: pure inbox-page classification, one-comment-per-post selection and the new bounded post selector are present. The post selector deduplicates IDs, skips completed IDs, and returns stable bounded items plus remaining-work metadata. The existing sync uses it to select its current bounded post batch. This is not yet an independently callable post-processing step; inbox acquisition, backlog work and post processing remain in the monolithic sync facade. The source cursor must continue to be committed only after durable page completion.
- Research progress: bounded conversation, discussion-discovery and discussion-candidate units are present. Candidate selection uses compact D1 scheduling projections, fetches the selected candidate by primary key, and omits the broad candidate inventory during selected-candidate execution. Feed, agent discovery, follow planning and recommendations are not yet individually resumable.
- Workflow proof: local two-process Wrangler test persists discovery evidence to isolated local D1 inside the durable step, then reads it after replay. It no longer assumes closure variables/runtime objects survive a cached Workflow step. The proof preserves the seven Profile B discovery requests across a fresh process and uses a one-request thread-read unit after restart. The heartbeat completion regression verifies the pending completion contract across the research boundary. This is local/offline evidence only.
- Offline CPU evidence: writing scorer baseline 0.0702 ms/call, candidate 0.0236 ms/call, exact output equality. London-time conversion baseline 15.278 ms per 1,825 conversions, candidate 5.882 ms, all 1,825 outputs identical. These are Node/V8 isolated benchmarks, not live Cloudflare CPU evidence.
- Still not integrated: the normal scheduled 15/45 runner still uses the existing inline heartbeat/research path. No production Workflow binding/resource or live coordinator invocation. No production D1/KV operation, migration, AI call, Moltbook request/write, Cron change, manual trigger/restart or deployment.
- Live CPU: Worker v331 and natural Cron remain untouched. Historical RST-RUN-001 and the live CPU overrun are unresolved. Do not claim CPU fixed from offline profiles.
- Next: extract an independently callable, durable per-post notification operation from the synchronizer, with deterministic completion and page-cursor tests. Then add its notification work-unit phases to the local coordinator, preserving every budget counter, zero public-side-effect retries, and the 45-step/50-subrequest ceilings. Only after these offline proofs should the remaining feed/agent/follow/recommendation units and scheduled-runner boundary be addressed. Keep all work in PR #963; no production deployment.

---

## 2026-12-21T21:18:01Z — durable research-completion handoff checkpoint

- **Candidate:** PR [#963](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/963), branch `candidate/rusty-cpu-20261221`, base `rusty-production-release-20261211`, exact tested head `4288f68750ebe30d93ec4ea58d822e06661ba658`. PR remains open, draft, mergeable and undeployed.
- **Latest source change:** `3dc34b617a5d99f149a3e00e3e4e64e3f661d5f1` adds a compact `pendingHeartbeatCompletion` object to the existing `research-pending` result. `completeHeartbeatAfterResearch()` restores and validates that object from the returned durable checkpoint if the original input object is no longer present. Test commit `4288f68750ebe30d93ec4ea58d822e06661ba658` simulates this by deleting the original mutable pending field before completion.
- **Exact-head gates:** Source CI [50901140504] passed **1,849/1,849, 0 failed**; first-pass writing [50901140457], offline verification [50901140499], fast PR feedback [50901140474] and candidate offline CPU profile [50901140661] all passed on this exact SHA. All five runs started `2026-12-21T21:16:56Z`; Source CI completed `21:18:01Z`.
- **What this proves:** the small final-completion metadata can cross a durable Workflow boundary without relying on the first isolate's mutable `input.pendingHeartbeatCompletion` property. The existing lease remains held until `completeHeartbeatAfterResearch()` finalises it.
- **What remains unproven:** the complete heartbeat input/jobs/state is not yet serialised for a fresh isolate; the normal scheduled handler still calls the existing `runScheduledStep`/heartbeat path and does not set `deferResearchToCoordinator`; `runHeartbeatResearchPhase()` still invokes the monolithic research cycle rather than the bounded research coordinator. Notifications, scheduled post/comment phases, public-write intent/submit/readback and reporting are not yet wired as independent Workflow steps.
- **Next:** define and test a minimal serialisable heartbeat continuation envelope that restores the lease, pending completion, profile/wake/deadline and safe job state without copying secrets or resetting any of the eight subrequest lanes. Then prove one explicit phase at a time through the existing local two-process Wrangler harness. Do not wire production Cron or create a production Workflow resource until notification/public-action phases and zero-retry/idempotency boundaries are covered.
- **Production boundary:** Worker v331 remains live at 100% traffic; Cron remains `15,45 * * * *`. Live CPU overrun / `RST-RUN-001` remains unresolved. Offline benchmarks and local Workflow tests do not prove production CPU compliance. No production Workflow binding/resource, D1/KV operation, migration, AI request, Moltbook request/write, Cron change, manual heartbeat or deployment occurred. £0 / Cloudflare Free, Gemma 4 26B and all action caps remain unchanged.

---

## 2026-12-21T21:13Z — compact candidate reads and restart-safe Workflow proof

- **Candidate:** PR [#963](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/963), branch `candidate/rusty-cpu-20261221`, base `rusty-production-release-20261211`. Exact current head: `fe673451c4273c34399dfd203f0f2df6e248fcc5`. PR remains open, draft, mergeable and undeployed.
- **Exact-head gates:** all five passed on this SHA: Source CI [50900158665], first-pass writing [50900158339], offline verification [50900158222], candidate offline CPU profile [50900158315], and fast PR feedback [50900158261]. Source CI passed **1,848/1,848 tests**. The two-process local Wrangler Workflow restart test passed.
- **Restart-proof correction:** test-only read-count and public-write-disabled evidence is now written to isolated D1 inside the durable work-unit step and read back after replay. The proof no longer relies on runtime objects held in process memory, which are not guaranteed to survive Workflow replay/restart. Both discovery and candidate phases persist their own proof. No production D1 access or mutation.
- **Research work units:** bounded `conversation`, `discussion-discovery` and `discussion-candidate` selection remains in place. Candidate scheduling uses a compact D1 projection instead of loading full candidate payloads; selected candidate execution uses a primary-key lookup. Candidate execution also asks the D1 discovery-context query to omit the broad candidate inventory because the selected record is already loaded. This keeps the selector's completed-work and retry policy intact.
- **Notification work units:** pure inbox-page classification and bounded one-comment-per-post processing remain implemented. Saved held notifications remain retryable; processed IDs and cursor advancement remain checkpoint-safe.
- **Offline CPU evidence:** matched writing scoring baseline **0.0494 ms/call**, candidate **0.0182 ms/call**, exact output equality. Matched London-time conversion baseline **13.163 ms/1,825 conversions**, candidate **5.242 ms**, all 1,825 outputs identical. These are offline benchmark results only, not Cloudflare production CPU proof.
- **Still not integrated:** the normal scheduled `:15`/`:45` path still uses the existing inline heartbeat/research execution. No production Workflow binding/resource, live coordinator invocation, production D1/KV operation, migration, AI request, Moltbook request/write, Cron change or deployment has been made. The local two-process proof is not production-phase execution. Feed, agent/follow and recommendation work are not yet split into individual durable units.
- **Live CPU:** v331 overrun and historical `RST-RUN-001` remain unresolved. Do not equate offline profile improvements with a live fix. Continue only with exact-SHA candidate work and safe read-only evidence; keep PR #963 draft and production untouched.
- **Next:** finish the production orchestration design and prove a complete heartbeat's phase/state mapping, budget snapshot handoff and safe failure/replay semantics in isolated tests before considering any production binding or deployment. Preserve £0 / Cloudflare Free, Gemma 4 26B, natural `:15`/`:45`, existing action caps, zero side-effect retries and public readback requirements.

---

## 2026-12-21T20:58Z — research coordinator proven across a real local Workflow restart

- **Candidate:** PR [#963](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/963) remains the single draft candidate on `candidate/rusty-cpu-20261221`. Exact code-bearing tree tested: `66e8cd2e660c668139eb6c7e2c214da04348e57c`. This resume-state edit is documentation-only; no merge or deployment.
- **Exact-SHA gates:** all five passed on the code-bearing tree: Source CI [50897377836], first-pass writing [50897377940], offline verification [50897377840], candidate offline CPU profile [50897377786], and fast PR feedback [50897377989]. Source CI and fast feedback each report **1,843 tests passed, zero failed**. Source CI also passed YAML/release validators, exact-commit acceptance proof, reproducible production and isolated build dry-runs, artifact/hash checks and dry-run upload.
- **Real local Workflow restart proof:** the local Wrangler two-process test now invokes `runResearchWorkflowUnitStep` for both phases. Process one runs bounded discussion discovery, persists the coordinator's continuation envelope with the next candidate and the consumed request-budget snapshot, then stops. A fresh Worker process restores that envelope and snapshot, runs the saved candidate, and completes. The test passed in both Source CI and fast PR feedback. It proves local Workflow persistence and budget restoration only; it does not exercise production bindings or live Moltbook.
- **Research decomposition:** bounded `conversation`, `discussion-discovery` and `discussion-candidate` work units; deterministic one-unit selection; completed-unit keys; 45-step ceiling; heartbeat/profile-scoped request-budget snapshots; candidate continuation uses a primary-key lookup after selection and does not repeat broad discovery. The selector still inspects the bounded saved-candidate inventory when choosing the next unit. Feed, agent/follow and recommendation work remain outside bounded units.
- **Notification decomposition:** pure inbox-page classification plus bounded one-comment-per-post work units; processed IDs are checkpointed and source cursors remain held until selected page work is durably completed. Saved held notifications remain retryable.
- **Offline CPU comparisons:** writing-quality scoring preserved exact results and improved from **0.0721 to 0.0254 ms/call** (**64.8% lower**). London-time conversion preserved all 1,825 slot/date results and improved from **15.031 to 6.015 ms** (**60.0% lower**). These are Node/V8 offline comparisons, not Cloudflare CPU measurements.
- **Production/CPU boundary:** Worker v331 and the natural `:15`/`:45` schedule remain untouched. Historical `RST-RUN-001` and the live CPU overrun remain unresolved; offline profiles do not prove Cloudflare compliance. The ordinary scheduled runner is not yet wired to the Workflow coordinator. No production Workflow resource/binding, D1/KV operation, migration, AI call, Moltbook request/write, Cron change, manual trigger/restart, or deployment.
- **Next:** extend the durable coordinator to the remaining research lanes and notification work units, then prove cursor safety, idempotent continuation, no budget reset, no public-side-effect retry, and the 45-step/50-subrequest ceilings. Keep changes in PR #963 only. £0 / Cloudflare Free, Gemma 4 26B and all existing public-action limits remain unchanged.

---

## 2026-12-21T19:46:12.4136551Z — request-budget snapshots added; exact-head gates passed

- **Production:** Worker v331 remains live at 100% traffic; Cron remains `15,45 * * * *`. No production deployment is authorised by the current release checkpoint. Keep production untouched.
- **Candidate:** PR [#963](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/963) remains open and draft on `candidate/rusty-cpu-20261221`. Code-bearing head with the budget snapshot implementation: `fb1c592d1b22422f1e1b4bebdc3e883aec2550e9`. A changelog-only commit has since moved the branch to `23544507d211309b6f40fdd5853c737caebdce5a`; this handover update will create another documentation SHA.
- **New implementation:** runtime subrequest lanes accept validated `initialUsed` values. `createRustyWorkerRuntime` accepts a previous `subrequestBudgetSnapshot`, restores all eight protected request lanes, and exposes `getSubrequestBudgetSnapshot()`. Snapshots include schema version, stable heartbeat scope ID and work profile. Invalid scope/profile, missing or changed lane, or invalid count is rejected rather than resetting allowance.
- **Tests:** continuation test starts Profile B after two discovery reads and one optional read, then proves only five of seven discovery reads remain and no eighth request is sent. Validation tests reject cross-profile, wrong-limit and out-of-range counters. The current tests do **not** yet prove a live Workflow coordinator persists this snapshot between steps.
- **Exact code-head validation:** Source CI run [50883816675](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50883816675) passed **1,800/1,800** offline tests and exact-SHA acceptance/build/artifact dry runs. First-pass writing [50883816852](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50883816852): **103/103**. Offline verification [50883816691]: **195/195** main fixtures plus parser/fixture checks. Fast feedback [50883816673]: **1,800/1,800**. Offline CPU profile [50883816797]: writing scorer 64.9% lower (0.0768 to 0.0270 ms/call) and London conversion 66.7% lower (21.377 to 7.119 ms / 1,825 conversions), exact output equality.
- **Remaining work:** integrate the snapshot with a real local Workflow coordinator and prove it survives each step; split notification inbox-page classification, individual notification processing and per-post/comment processing into resumable units with cursor advancement only after durable completion; then split research into one conversation/candidate/feed unit per step. Public writes, challenge checks and PostHog must have zero automatic retries and existing idempotency. Do not create a production Workflow resource.
- **CPU:** the 18:45 v331 heartbeat still failed before work with `RST-RUN-001` and measured 822 ms CPU. Root cause remains unknown. Offline Node/V8 improvements are not Cloudflare CPU proof. Continue isolated profiling of the actual `runHeartbeat`, notification and research hot paths; do not replay production.
- **Hard constraints:** £0 / Cloudflare Free; Gemma 4 26B; natural :15/:45; existing public action caps, 21-second spacing and safe cursors; no production D1/KV/AI/Moltbook use, no synthetic activity/challenge, no manual Worker trigger/restart, no paid resources, no migration, no deployment, no Barry Onions changes.
- **Next action:** complete notification decomposition behind offline tests and exact-SHA CI, preserving the current single PR. The changelog/handover documentation commits require fresh exact-head gates before the candidate is described as fully validated again.

---

## 2026-12-21T19:29:41.405Z — offline CPU profile hotspots added to the plan

- **Current PR head before this handover update:** `4deb367d36b8062f6cd0d103a1b5bf3056a9a637`. PR #963 remains draft; no runtime code changed in the latest docs commits.
- **Offline profile artifact:** Actions run `50880611077`, artifact `17471109285`, candidate code SHA `7c9d4238d31017f57e260707754ed6fbea06e97f`; 29 isolated Node CPU profiles completed.
- **Largest sampled functions:** verification `normalizeEvidence` 330.7 ms aggregate self time across baseline/candidate tests; `scoreMoltbookEditorialDraft` 70.7 ms; notification sync 18.9 ms in its fixture; research cycle 16.0 ms; heartbeat engine scorer 12.8 ms; runtime-factory scorer 13.9 ms; writing scorer 19.2 ms.
- **Benchmarks:** London-time conversion improvement 61.4% (14.593 to 5.633 ms / 1,825 conversions); writing-score improvement 66.4% (0.0655 to 0.0220 ms/call); both matched outputs exactly.
- **Interpretation:** these are offline Node sample aggregates, not Cloudflare CPU time. The one-heartbeat fixture sampled `runHeartbeat` at 1.1 ms and does not reproduce production. The 18:45 production root cause remains unknown. Do not label any profile result a production fix.
- **Next implementation priority:** first add instrumentation-free deterministic unit extraction for one notification post/page and one research candidate, with cursor/idempotency tests; then measure each bounded unit under offline Worker CPU profiling. Avoid rewriting challenge evidence normalisation until a focused exact-output test shows a safe improvement.
- **Production boundary:** no new Workflow binding/resource, Worker config, Cron, D1 schema/data, secrets, AI call, Moltbook request/public action, remote test or deployment. £0, Cloudflare Free, Gemma 4 26B and PR #963 remain hard constraints. The current docs head requires exact-SHA gates before validation is claimed.

---

## 2026-12-21T19:27:41.473Z — source-level CPU slicing boundaries mapped

- **Candidate head before this handover update:** `099d66ff45895aeff071113e798f8d962d7fbb74`; PR #963 remains draft.
- **New finding:** the scheduled handler's one-step runner invokes the full `runHeartbeat`; its shared `finish()` invokes the full research cycle; notification sync is also called inline before job selection. Exact extraction boundaries and source line ranges are recorded in `RUSTY-WORKFLOW-CPU-SLICING-DESIGN.md`.
- **Research decomposition:** joined conversations (one at a time); fresh discussion discovery then one candidate/thread at a time; RSS by feed and bounded item batch; agent discovery/follow planning; recommendations last. Profile B's seven protected discovery requests remain separate from its three fresh-thread reads.
- **Notification decomposition:** page acquisition, bounded notification persistence/retirement, one post/comment page, one reply draft/queue, then cursor commit. The cursor must not advance until every page item is durably handled.
- **Public action decomposition:** saved draft, reservation+immutable intent, one submission with zero Workflow retries, then readback-only reconciliation. Existing public caps and 21-second spacing remain unchanged.
- **Current source status:** no runtime refactor has yet been made. This is a source map and ordered extraction plan, not a CPU fix or proof. The local two-process Workflow persistence fixture remains passing on the prior tested code SHA `380cda1dde7cc5d6b3b303ed375690f2c3e71c26`.
- **Exact-head validation:** docs-only commits created a newer source head; the five exact-SHA CI gates are running against the then-current head. Record their final result before calling this PR head validated.
- **No production action:** no Workflow binding/resource, Worker config, Cron, D1 schema/data, secret, AI call, Moltbook request/public action, remote test or deployment. Preserve £0, Cloudflare Free, Gemma 4 26B and PR #963 as the single draft candidate.

---

## 2026-12-21T19:26:36.348Z — current resume: local Workflow proof passed; production CPU slicing still open

- **Live production:** `rusty-moltbook-live` v331, version `9afebf6d-2c5c-41b1-b0df-b7020212c747`, deployment `490e670a-1ba8-403d-9865-57a42c7a826b`, 100% traffic, bundle SHA-256 `9ecf6577fa9001289944f1854b9246a1719df192fe6b2cefe981a83b98b96d0f`. Cron `15,45 * * * *`.
- **Latest natural evidence:** `rusty-online-20261221184500000` (18:45 Profile B) returned Worker `outcome=ok`, but logical run `RST-RUN-001 / unclassified-runtime-error`, `ran=false`, `finished=false`, one step. CPU 822 ms / wall 83,204 ms. No public writes or attempted public actions; no underlying exception/source frame. Root cause remains unknown.
- **Candidate:** PR #963 remains open, draft and undeployed; branch `candidate/rusty-cpu-20261221`; head at handover time `2b66c9eafbe6e921c6c018d6cde0c611e94d1159`. All five gates passed on source/design head `833a5020d4fd5710a773a01b695f18d41b992180`: Source CI [50879740679] 1,793/1,793; first-pass writing [50879740658]; offline verification [50879740695]; offline CPU profile [50879740569]; fast PR feedback [50879740570]. Current-status, branch-status and handover refreshes are docs-only commits after that tested head; their new exact head requires fresh gates.
- **Local Workflow proof:** code-bearing SHA `380cda1dde7cc5d6b3b303ed375690f2c3e71c26` passed the two-process Wrangler persistence/event-wait proof. It is test-only local D1, public actions disabled, outbound network blocked, no AI or Moltbook. It does not exercise production heartbeat phases.
- **Still to implement:** real production coordinator and resumable phase extraction from monolithic heartbeat/research pipeline. Do not wrap all of `runHeartbeat` or `runAutonomousResearchCycle` in one Workflow step. Profile each extracted unit, target p95 below 5 ms and no measured unit at or above 10 ms. Node CPU data is diagnostic, not Cloudflare proof.
- **Next safe work:** decompose the first bounded research unit with deterministic cursor/idempotency tests, then add subsequent phase units and local Workflow orchestration in this same PR. Preserve Profile A four / Profile B seven protected discovery requests, no cursor advance on failed pages, no automatic retries for public side effects, GET-only reconciliation for uncertain writes, 21-second durable action gap and 55/day shared cap.
- **Resource/release boundary:** £0 / Cloudflare Free only; Gemma 4 26B remains default. No production Workflow binding/resource, remote isolated test, account-wide usage assumption, D1 migration/query, secret/config/Cron change, public action, heartbeat replay, manual Worker trigger/restart or deployment. The production completion checkpoint does not authorise another deployment. Keep PR #963 draft.
- **Project hygiene:** keep this as the only coherent candidate; do not touch Barry Onions. Record each material change in the existing changelog and keep the handover/current status/branch status aligned.

---

## 2026-12-21T19:20:59.045Z — local Workflow persistence proof repaired; production CPU slicing still design-only

- **Production boundary unchanged:** `rusty-moltbook-live` Worker v331 remains live at 100% traffic; Cron remains `15,45 * * * *`. PR #963 remains draft and undeployed. No production Workflow binding/resource, Worker config, D1 query/migration, secret, AI call, public action, remote test or deployment was created or run.
- **Candidate source tested:** `380cda1dde7cc5d6b3b303ed375690f2c3e71c26`. The local Wrangler Workflow restart proof now passes: test-only Workflow persists phase one, waits at a durable `waitForEvent`, the first Wrangler process stops, the second process starts against the same local persistence directory, a matching continuation event is sent, and phase two resumes with the original phase-one result. Both markers are present exactly once; public writes are disabled and outbound network is blocked.
- **Exact code-SHA gates:** Source CI [50878997954] passed **1,793/1,793**; first-pass writing [50878997988], offline verification [50878998060], offline CPU profile [50878998167] and fast PR feedback [50878998121] all passed on the tested code SHA.
- **Exact docs-head validation:** all five checks also passed on documentation-only head `3e15e94adcac2f2979020d95500c24513b36ce11`: Source CI [50879369175], first-pass writing [50879369304], offline verification [50879369192], fast PR feedback [50879369152] and offline CPU profile [50879369261]. Source CI again passed **1,793/1,793**. The code-bearing proof remains `380cda1dde7cc5d6b3b303ed375690f2c3e71c26`; this handover/design update will move the branch head, so rerun all five gates on the new exact SHA.
- **Important distinction:** local Workflow persistence proof is not the production coordinator or the CPU-slicing refactor. The monolithic `runHeartbeat` and research pipeline still need real resumable phase decomposition and per-step CPU profiling. No measured Cloudflare per-step CPU result or account-wide Workflows Free reserve is established. Do not create remote resources or deploy.
- **Next:** validate the docs-complete head with all five exact-SHA gates, then continue production-path decomposition inside this same candidate only. Preserve £0 / Cloudflare Free and Gemma 4 26B.

---

## 2026-12-21T16:19:16Z — current resume point: PR #963 candidate gates complete; deployment blocked

- **Production remains unchanged:** `rusty-moltbook-live` Worker v331, version `9afebf6d-2c5c-41b1-b0df-b7020212c747`, 100% traffic; Cron remains `15,45 * * * *`. No candidate deployment, production CPU profile capture, production D1 query, heartbeat replay or challenge replay was performed.
- **Current candidate:** PR #963 remains draft. Code-bearing head `4d3fcf261f29e3a5d962f1c63790ace31562992a`; docs-complete PR head `98b1f234da7f5402237e415399d908524bc4d65d`; base release checkpoint `72d8ef0d6fa4e6f13fb4d61e58d6e72d55847755`. All five exact-head checks also passed on docs-complete head `98b1f234da7f5402237e415399d908524bc4d65d`: Source CI [#50844276493], first-pass writing [#50844276675], offline verification [#50844276646], fast PR feedback [#50844276777] and offline CPU profile [#50844276549].
- **14:45 natural heartbeat:** Profile B used its seven protected discovery requests and submitted two comments. Rendered public readback at 15:01:51Z showed one green Verified badge and one visible item without that badge. Challenge verification eventually passed after two attempts, not on the first attempt. Six notification items were pending; the page cursor was not advanced.
- **15:15 natural heartbeat:** Profile A made zero public writes because the internal shared comment/reply cap was 55/55. Two notification items remained in durable backlog and the cursor was not advanced. Four protected discovery requests were used; an optional feed was deferred at the internal 4/4 discovery lane. These are internal policy/budget holds, not Cloudflare quota exhaustion.
- **15:45 natural heartbeat — confirmed logical failure:** exact ID `rusty-online-20261221154500000`; request ID `1d7036149981089e548ed662cd7290b9`. The scheduled invocation outcome was `ok`, wall time 8,916 ms, CPU 217 ms. The sole logical step event at 15:45:55.768Z was `status=failed`, `errorCode=RST-RUN-001`, `errorName=Error`, generic `unclassified-runtime-error`, `ran=false`, `finished=false`, `stepCount=1`, `publicWrites=0`. A narrow request-ID event query returned only the batch-finished and invocation events; no underlying exception, error-level detail or safe source frame was available. Do not describe this heartbeat as successful.
- **CPU incident:** natural Cron CPU readings now include 13:45 = 1,113.498 ms; 14:15 = 1,128.511 ms; 14:45 = 1,194.984 ms; 15:15 = 458.167 ms; 15:45 = 217 ms. All exceed the recorded Free 10 ms reference. The first four invocations ended `ok` despite over-limit CPU; 15:45 had an `ok` Worker invocation but failed logical work. Production CPU compliance remains unresolved.
- **Candidate engineering changes:** bounded repeated-letter and full-source normalisation caches; edge-trimmed bounded OCR edit-distance matching; writing token-set reuse and precompiled low-stakes comic/personification checks; London-time arithmetic for the tested UK DST rule window with timezone-database fallback outside it; lazy RSS/creative context reads when no draft is needed; exact challenge receipt correlation (action ID, content ID, action kind and HTTP statuses); allow-listed source-frame telemetry; logical-heartbeat close ID/reason logging. No D1 migration, model, Cron, production binding, secret, quota or account-plan change.
- **Offline matched evidence:** Challenge Check sampled CPU 560.1 ms baseline vs 506.2 ms candidate (9.6% lower); writing scorer median 0.0734 ms vs 0.0251 ms/call (65.8% lower, identical scores/results); London-time conversion median 16.795 ms vs 7.249 ms for 1,825 2026 slots (56.8% lower, exact outputs). The profile covers 29 isolated areas including Profile A, Profile B, one-heartbeat, notification sync and reporting. These are Node/V8 results, not Cloudflare CPU measurements.
- **Release authority:** the current completion checkpoint explicitly says no further production deployment is authorised. Keep PR #963 draft and undeployed until a new explicit owner decision supersedes that checkpoint. £0 / Cloudflare Free and Gemma 4 26B remain unchanged. No production D1 diagnostics or live experimentation.

---

## 2026-12-21T16:17Z — heartbeat failures and consolidated CPU candidate

### Production state (read-only evidence)
- Live Worker remains v331; natural cron remains `:15` / `:45` UTC. No production Worker, schedule, D1 or model changes were made during this investigation.
- 14:45 heartbeat `rusty-online-20261221144500000`: CPU **1,194.984 ms** against the 10 ms Free reference. Profile B completed useful discovery and submitted two comments. The 15:01 rendered public capture showed one comment with the green Verified badge and one visible comment without it. Its scheduled original post was safely held after a 6/10 editorial score. Challenge verification eventually passed after two attempts; this is not first-attempt success. Notification page remained incomplete and cursor did not advance.
- 15:15 heartbeat `rusty-online-20261221151500000`: CPU **458.167 ms**. Shared internal comment/reply cap was 55/55; no public writes were made. Two notification items remained pending; read/defer behaviour preserved the cursor. This is an internal policy limit, not Cloudflare quota exhaustion.
- 15:45 heartbeat `rusty-online-20261221154500000`: CPU **217 ms**. Worker invocation status was `ok`, but its only logical step failed with `RST-RUN-001` / `unclassified-runtime-error`, `errorName=Error`, and zero public writes. Exact request had no error-level log or safe source frame; cause cannot be recovered from current Worker telemetry. No production D1 diagnostic query was made.
- Earlier successful over-limit CPU observations: 13:45 **1,113.498 ms**; 14:15 **1,128.511 ms**. All five listed CPU readings exceed the 10 ms reference; the 15:45 reading is a logical failure, not a successful heartbeat.

### Candidate PR #963
- Draft PR: https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/963
- Candidate branch: `candidate/rusty-cpu-20261221`; last code-bearing head reviewed before this handover: `4d3fcf261f29e3a5d962f1c63790ace31562992a`. This handover update itself will create a new docs-only head, which must receive exact-SHA checks.
- Offline matched profiles against the exact release baseline: Challenge Check average **560.1 → 506.2 ms (9.6% lower)**; writing scorer median **0.0734 → 0.0251 ms/call (65.8% lower)**; London-time 1,825-slot median **16.795 → 7.249 ms (56.8% lower)** with exact output equality.
- Candidate includes bounded full-source challenge-normalisation caching, safe lowercase/regex reuse, common-prefix/suffix trimming before bounded edit distance, writing-score token reuse, UK DST arithmetic for 1996–2035 with Intl fallback and exhaustive date comparison, lazy RSS/creative-context reads when no draft can run, verification receipt correlation, logical-heartbeat close-out telemetry, and allow-listed source-frame/stage telemetry for future step failures.
- Offline profiles now cover one heartbeat, Profile A, Profile B, one bounded notification sync, one runtime-post, reporting, scheduled work and challenge verification. These are isolated local profiles, not proof that Cloudflare production CPU is below 10 ms.
- First-pass writing, offline verification and CPU-profile gates passed on the last code-bearing head. Source CI was still pending on that exact head at handover; no full-gate PASS is claimed.

### Hard release boundary and next work
- The current completion checkpoint explicitly says no further production deployment is authorised. Keep PR #963 draft/unmerged and Worker v331 live. Do not deploy, change Cron, query production D1, trigger/replay a heartbeat, or run a live profiler.
- £0 budget, Cloudflare Free only, Gemma 4 26B remains default. No migrations, paid services, retries/backfills, synthetic public activity or extra observer jobs.
- Next: finish exact-SHA CI; review the 15:45 failure instrumentation and the new RSS no-draft regression; keep investigating aggregate CPU without production experiments; update this handover after the final candidate head is validated. Request fresh explicit deployment authorisation only if the owner wants a production release after all gates.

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

## 2026-12-21T19:54:00Z — notification comment work units made resumable

- **Candidate:** PR #963 remains draft and undeployed. Code head: `79cd9a4590f728c70c1657ee66b18b176535f48d`.
- **Notification extraction:** the pure inbox-page classifier remains separate from synchronisation. A new `selectNotificationCommentWorkUnit` selects a bounded set of unprocessed comments. The live runtime candidate is configured for one selected comment per post work unit.
- **Durable continuation:** after the selected comment is handled, its ID is added to the existing per-post `processedCommentIds` checkpoint. If more selected comments remain on that same page, the comment cursor is deliberately not advanced; the same page is re-read and the next unprocessed comment is selected. The inbox-page cursor remains governed by the existing all-posts-complete checkpoint.
- **Retry safeguard:** pending saved notifications whose linked job is held for a permitted retry remain eligible even when their source comment ID is already in the scanned-ID set. The fallback path records only the comment in the current unit, not every selected comment.
- **Regression:** added a three-comment continuation test proving the first comment is checkpointed, the same source page is retained while another item remains, the next page is not entered early, and all three comments are handled in order. Existing held-notification retry coverage caught and drove a correction to the saved-notification eligibility rule.
- **Exact-head validation:** all five GitHub Actions gates passed on this code head: Source CI (1,803/1,803 offline tests, zero failures, exact-SHA acceptance and build/artifact dry runs), fast PR feedback (1,803/1,803), first-pass writing, offline verification and offline CPU profile. This validates the candidate code and fixtures only.
- **Still outstanding:** the Workflow coordinator does not yet call the runtime snapshot/restore interface between actual steps. The notification synchronizer is now item-bounded within a post but still executes inside the existing heartbeat call; real Workflow phase integration and worst-case per-step CPU profiles remain to be done. Research conversation/candidate/feed work still needs decomposition into explicit resumable units.
- **CPU:** production v331's 18:45 `RST-RUN-001` / 822 ms CPU observation remains unresolved. No offline result proves Cloudflare CPU compliance or identifies that historical exception.
- **Production boundary:** no production Workflow, D1/KV operation, AI call, Moltbook request/write, Cron change, migration or deployment. Worker v331, :15/:45 schedule, £0 / Cloudflare Free and Gemma 4 26B remain unchanged. Keep PR #963 draft and do not deploy.
- **Next:** decompose joined-conversation checks and discussion-candidate processing into separately callable, durable units; then connect those units and the budget snapshot to a local two-process Workflow coordinator without creating any production resource.


## 2026-12-21 — discussion-candidate work-unit continuation added

- **Candidate:** PR #963 remains the single draft, undeployed engineering candidate. Newest source/test commits in this continuation: `b85afce75738f5be47ed4238c6e8128fecf922aa`, `f4af6fa6d9b387b1e587feffc8dbaf505a337abc`, and exact latest test commit `217e851dcc0ce7a3a2ff6835f4b83a70d1e7850b`.
- **New unit contract:** `runAutonomousResearchCycle` now accepts `{ kind: 'discussion-candidate', recordId }` as well as the existing conversation unit. It loads one previously persisted candidate, reconstructs only its saved discovery metadata, and reads that candidate's fresh comments without repeating broad discovery.
- **Budget separation:** a candidate continuation uses the fresh-thread read reserve. It does not require or spend Profile B's seven-request discovery reserve; a regression fixture sets discovery remaining to zero while retaining three fresh-thread reads.
- **Completion:** a candidate unit is complete only after its fresh thread has been successfully read and validated. Missing, not-ready, budget-deferred or unavailable work remains incomplete. The existing editorial gate, Gemma proof requirement, duplicate checks and public-action job creation are unchanged.
- **Isolation:** feed scans, agent discovery, follow planning and recommendation review remain excluded from non-null work units. No public action is performed by the research unit itself; it can only queue the existing idempotent participation job after the unchanged writing and self-check gates.
- **Tests added:** one candidate continuation test verifies no broad discovery repeat, no feed scan, a separate exhausted discovery reserve, one fresh-thread read, and durable join-job/candidate state; a missing-candidate test verifies no fall-through. These tests have been added but **exact-head CI/test execution has not yet been observed** for the new SHA. Do not mark them passed until GitHub Actions reports the exact head.
- **Not yet integrated:** the heartbeat engine still invokes the research cycle once inline without selecting or passing a durable work unit. The new callable unit is a necessary boundary, not yet a Workflow coordinator or a production CPU fix. Next: add a safe durable selector/continuation contract to the offline coordinator, persist the complete request-budget snapshot across each step, and prove local restart/resume and idempotency before considering any production resource.
- **CPU and release:** production v331 CPU overrun and historical `RST-RUN-001` remain unresolved. Worker v331 remains untouched. No production Workflow, D1/KV operation, migration, AI request, Moltbook read/write, Cron change, or deployment occurred. Keep PR #963 draft; no deploy is authorised by this checkpoint. £0 / Cloudflare Free, Gemma 4 26B and natural :15/:45 remain unchanged.


## 2026-12-21 — research work-unit regression correction and exact-head validation pending

- The candidate now exposes two bounded research unit types: one saved joined conversation, or one saved discussion candidate. Each unit bypasses broad discovery, RSS/feed scanning, agent discovery, follow planning and recommendation work. Candidate continuations reconstruct saved discovery evidence and perform only the selected thread's fresh-comment read; the separate fresh-thread budget remains authoritative.
- Tests cover successful and missing conversation units, successful and missing discussion-candidate units, no repeated discovery/feed scan, and preservation of the Profile B seven-request discovery reserve when a candidate continuation uses the separate thread-read reserve.
- First exact-head CI surfaced a test-fixture mismatch: a legacy test called the runtime research adapter as Profile B while constructing the runtime with its default profile. The new runtime guard correctly rejected the mismatch before any research work. The fixture now explicitly constructs a Profile B runtime; the guard remains in place and rejects real cross-profile continuations rather than silently resetting or misusing budget lanes.
- The runtime adapter also requires a stable heartbeat budget scope before accepting a resumable unit, and returns the consumed request-budget snapshot with the unit result. This is still only the step interface: the real Workflow coordinator has not yet been integrated to persist and restore that snapshot across each production-equivalent step.
- **Exact-head CI is pending for the corrected candidate.** Do not mark Source CI, offline CPU profile or all five gates green until each reports success against the same latest commit SHA. Earlier runs on the pre-correction fixture failed the CPU/source suites for the profile mismatch; first-pass writing and offline verification passed. Those earlier results do not validate the corrected head.
- The current research unit tests do not demonstrate Cloudflare CPU compliance, a production Workflow, or live public participation. Production v331 remains untouched; no production resource, D1/KV operation, migration, AI call, Moltbook read/write, Cron change or deployment. Keep PR #963 draft and undeployed under the current no-deploy checkpoint. £0 / Cloudflare Free, Gemma 4 26B and natural :15/:45 remain unchanged.
- Next: obtain exact-head CI results, then design the durable Workflow coordinator/selector and step-state envelope so the coordinator persists both work-unit identity and the full request-budget snapshot after each step and restores them into the next runtime instance. Keep side-effect retries disabled and preserve D1 idempotency.


## 2026-12-21 — exact-head research work-unit validation passed

- Exact candidate commit: `edd722448fd5bab72cd0ee71214aa266f36ec4db`. All five GitHub Actions gates passed against this same SHA:
  - Source CI [50887547555] — **1,808 tests passed, zero failures**, plus exact-source artifact generation and production/isolated Wrangler dry-run builds.
  - Fast PR feedback [50887547558] — **1,808/1,808**.
  - First-pass writing [50887547565] — **103/103**.
  - Offline verification [50887547562] — **195/195** primary fixtures plus parser/fixture checks.
  - Offline CPU profile [50887547560] — passed. Writing-quality benchmark returned exactly equal results with **66.6% lower median time**; London-time benchmark returned exact equality across all 1,825 slots with **61.7% lower median time**.
- The exact-head CPU-profile run also completed the isolated runtime-factory suite that previously failed because one fixture called Profile B on a default-profile runtime. The fixture now constructs Profile B explicitly; the runtime's cross-profile rejection remains enabled. This corrected exact head is green.
- Research now has tested single-record continuation boundaries for joined conversations and saved discussion candidates. Candidate continuation does not repeat broad discovery or feed scanning and retains the independent three fresh-thread-read pool even when the seven-request Profile B discovery pool is exhausted.
- Budget snapshot support is exposed by the runtime and requires a stable heartbeat scope for resumable work. **End-to-end coordinator persistence is still not implemented**: no real Workflow phase selector yet persists the chosen work-unit ID and complete snapshot after every step, restores them into the next runtime, or proves safe continuation after a real local Workflow restart.
- The candidate remains offline-only. The passing Node/V8 CPU profile is not a Cloudflare measurement and does not resolve production v331's over-limit CPU or historical `RST-RUN-001`. No production Workflow resource, D1/KV operation, AI call, Moltbook request/write, Cron change, migration or deployment. PR #963 remains draft and undeployed under the no-deploy checkpoint.
- Next engineering slice: define a versioned, heartbeat-scoped Workflow envelope containing profile, scheduled heartbeat ID, current phase, deterministic work-unit identity, continuation cursor and the full request-budget snapshot. Add pure validation/transition functions first, then local-only two-process tests proving each unit resumes once, counters never reset, public side-effect retries are zero, and the 45-step/50-subrequest ceilings fail closed. Do not add production bindings or resources.


## 2026-12-21 — research discovery, candidate and conversation units separated

- **Candidate code head:** `27947085d6f99f8b6d1effcc45a5cad67aeba8a9` on the existing PR #963 branch. PR remains draft/open; no merge or production release.
- **Discussion discovery unit:** `{ kind: 'discussion-discovery', recordId }` runs the protected discovery scan, ranks the results and durably saves the candidate records. It does not fetch candidate comments, invoke the writer, queue participation jobs or vote.
- **Discussion candidate unit:** `{ kind: 'discussion-candidate', recordId }` reloads one saved candidate and uses the separate fresh-thread-read pool. It does not repeat broad discovery. Profile B's seven-request discovery reserve may be exhausted without blocking this continuation; the three fresh-thread reads remain independently protected.
- **Conversation unit:** the existing `{ kind: 'conversation', recordId }` remains bounded to one due joined conversation and skips unrelated discovery/feed/agent/follow/recommendation work.
- **Heartbeat phase pass-through:** `runResearchCycleOnce` now forwards an optional `input.researchWorkUnit` to the research port. Ordinary scheduled calls still pass `null`; the new field is for a future explicit Workflow coordinator.
- **Safety:** all three units are read/research/queue phases only. The candidate unit can queue the existing idempotent thread-participation job only after the existing Gemma writing proof and self-check gates; it does not submit a Moltbook public write itself. No quality threshold, model, request allowance or public-action cap was relaxed.
- **Exact candidate CPU-profile evidence:** GitHub Actions offline CPU profile [50888412251](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50888412251) passed. Its focused offline suite passed **58/58**, including the new discovery-only, one-candidate continuation and heartbeat work-unit pass-through tests. First-pass writing [50888414895] and offline verification [50888412324] also passed. Source CI [50888412431] and fast PR feedback [50888412257] were cancelled by GitHub; they are **not** passes and could not be retried. Do not claim all five gates green on this head.
- **Still not integrated:** no Workflow coordinator yet selects discovery, candidate or conversation units in sequence. The heartbeat phase can accept an explicit unit, but the normal :15/:45 runner still uses the existing inline research cycle. The coordinator must persist/restore the full eight-lane request-budget snapshot between runtime instances, retain heartbeat/profile scope, and prove idempotent continuation after a local process restart.
- **CPU:** the natural production v331 CPU overrun and historical `RST-RUN-001` remain unresolved. The 58-test offline profile is not Cloudflare CPU evidence and does not prove a Workflow step stays below 10 ms.
- **Production boundary:** no production Workflow resource/binding, D1/KV operation, migration, AI call, Moltbook request/write, Cron change, account-plan change or deployment. Worker v331 remains live and untouched. Keep PR #963 draft; no deployment is authorised. £0 / Cloudflare Free, Gemma 4 26B and natural :15/:45 remain unchanged.
- **Next:** implement the offline Workflow coordinator's durable unit selector/continuation loop, save the request-budget snapshot after every step and restore it before the next runtime is created. Then prove no duplicate discovery, no duplicate job, no fresh allowance, and worst-case per-step CPU under the 10 ms hard ceiling. Only after those offline gates may a separately authorised release assessment occur.


## 2026-12-21 — deterministic research unit selector added

- Added `src/research/research-work-unit-selector.js`, a pure no-I/O selector for exactly one saved research unit. It prioritises due joined conversations for Profiles B/all, then eligible saved discussion candidates, then a due discussion-discovery scan.
- Profile A deliberately skips joined-conversation checks. Candidate selection reuses the existing editorial retry/cooldown policy and also respects persisted `nextAttemptAt`; terminally skipped, queued, future-retry and already-completed work is not selected.
- The selector returns a stable `{ kind, recordId }` identity and does not fetch external sources, mutate records or advance cursors. The versioned Workflow envelope remains responsible for completed-unit deduplication and the 45-step limit.
- The local two-process Workflow proof now calls the selector to choose the discovery unit, then reads the saved candidate inventory and selects one candidate before persisting the continuation envelope. The second process restores the full request-budget snapshot and proves discovery remains at 7/7 while one of the independent three thread reads is consumed. Public writes are disabled and outbound traffic is blocked.
- New selector tests cover priority, Profile A restrictions, closed/muted/not-due conversations, candidate score ordering, terminal/retry exclusions, completed keys, stable discovery identity and invalid inputs.
- **Latest exact candidate head at this checkpoint:** `cb17c6cd1bf13f76f00e231d9b67192b588c10ac`. First-pass writing and offline verification passed on this head. Offline CPU profile is still running and Source CI is pending; fast PR feedback is queued. Do not mark all five gates green until they complete on the same exact SHA.
- **Still not integrated:** the ordinary :15/:45 scheduled runner still calls the existing inline research cycle. No production Workflow coordinator yet creates this envelope from live heartbeat state, selects/executes every unit as a durable step, persists the updated request-budget snapshot after each step, or resumes it in a fresh runtime. The local proof uses a controlled offline research adapter; it is not production-phase execution.
- **CPU and release boundary:** the live v331 CPU overrun and historical `RST-RUN-001` remain unresolved. Node/V8 offline profiles are not Cloudflare CPU evidence. PR #963 remains draft and undeployed; no production Workflow binding/resource, migration, D1/KV operation, AI call, Moltbook request/write, Cron change or deployment. £0 / Cloudflare Free, Gemma 4 26B and natural :15/:45 remain unchanged.
- Next: complete exact-head CI, then implement the real coordinator integration only behind the current no-deploy boundary. Preserve request counters across recreated runtimes, side-effect retries at zero, notification cursor safety, and the existing public-action limits.


## 2026-12-21 — notification page/comment units and exact-SHA proof

- Candidate commit `418baf247273baeea8d865c7d09edae921f90506` passed all five exact-SHA gates: Source CI `50909747505` (1,875/1,875 tests), fast feedback `50909747586`, offline verification `50909747581`, first-pass writing `50909747479`, offline CPU profile `50909747547`.
- Added a read-only one-page inbox work unit and synchroniser facade. It reads and classifies one bounded page, preserves unfamiliar typed events as unclassified, excludes private messages from public reply work, and does not persist or advance the inbox cursor.
- Added an independently resumable one-comment work unit. It saves the deterministic notification before its durable processed-ID marker, retains the post-page cursor, and carries the page limit through restart. Save failure does not advance the checkpoint; replay uses the deterministic notification ID. Invalid checkpoint data fails before network access.
- Offline CPU run captured 29 profiles. Matched writing scorer: 0.0820 to 0.0302 ms/call. London-time conversion: 20.551 to 7.695 ms per 1,825 conversions, exact output equality. These are offline Node measurements only; the live Cloudflare CPU root cause remains unknown and unresolved.
- The inbox page is not yet persisted item-by-item; post cursor finalisation and Workflow orchestration remain outstanding. Budget snapshots still need to be passed through every notification Workflow step and restored before each fresh runtime. The compatibility `sync()` path remains in place.
- Production Worker v331 and its natural :15/:45 Cron remain untouched. PR #963 remains draft and undeployed. No production Workflow resource/binding, D1/KV operation, migration, secret change, Moltbook API call/write, AI inference, challenge replay or manual heartbeat. £0 / Cloudflare Free and Gemma 4 26B remain unchanged.
- **Next:** extract notification-page persistence as a one-item durable unit; then add a cursor-commit unit that can advance only after all page items and per-post work are durably complete. Wire these through the Workflow envelope only after preserving every request-lane counter across fresh runtime instances.


### Notification comment-page cursor commit (candidate-only)

- Added `commitNotificationPostCommentPageWorkUnit` as a separate durable operation. It validates the post ID and saved checkpoint, rejects stale expected cursors, refuses to advance while selected comments remain, and requires a valid next cursor before advancing a page that has more content.
- The commit operation writes the next cursor and checkpoint state together through the repository's durable per-post checkpoint method. A false save result is an error; the old cursor must remain authoritative.
- Added offline tests for pending work, successful advancement, stale checkpoints, and unconfirmed durable saves.
- This remains unconnected to production Cron and the live Worker. Full exact-head CI for this addition is pending; do not mark it validated until the checks complete on the exact branch SHA.


## 2026-12-21 — notification cursor commits verified offline

- Exact candidate code/test head: `3999ee49b1d9fbd75ff95111e4350f0c1ea09f01`; PR #963 remains draft.
- Added separate post-comment cursor commit and inbox cursor commit operations, both exposed through the notification synchroniser. The post commit refuses stale cursors or unfinished selected comments; it retains processed IDs and page size when advancing. The inbox commit holds incomplete pages and unavailable next cursors; it uses an atomic page-cursor/post-scan-cursor checkpoint where the repository supports it.
- Exact-SHA gates all passed: Source CI `50910814561` (1,889/1,889 tests, zero failures, offline acceptance proof and all build dry-runs passed), fast feedback `50910814707`, offline verification `50910815592`, first-pass writing `50910814488`, offline CPU profile `50910815031`.
- Offline profile: 29 Node CPU profiles; writing scoring 0.0756 to 0.0266 ms/call; London-time conversion 18.262 to 7.234 ms per 1,825 conversions, exact outputs. No Cloudflare CPU measurement; live CPU root cause remains unknown.
- Remaining: per-notification persistence as its own resumable unit, Workflow orchestration of inbox/post/comment/cursor operations, and explicit request-budget snapshot carry/restore across each fresh notification runtime. The existing synchroniser `sync()` is still the compatibility path; no production Workflow integration.
- Production v331, Cron, D1/KV, secrets, Gemma 4 26B, Moltbook activity and :15/:45 schedule untouched. No production resource/binding, migration, live API call, public write, challenge replay, manual heartbeat or deployment. £0 / Cloudflare Free; PR #963 draft.
- Next: extract a single notification-record persistence unit from inbox processing, then orchestrate the extracted units with the existing heartbeat-scoped budget envelope and prove replay across separate local processes before any production release assessment.


### Inbox notification persistence unit — exact candidate proof

- Exact code/test SHA: `4067dab27bd3daa3fb0afdec1537d7ab059ba917`.
- Added `persistNotificationInboxItemWorkUnit`: one public inbox event per call, deterministic event ID, existing-record replay detection, strict durable-save confirmation, and explicit classification as reply, known no-reply, or unclassified. Private-message events are excluded without storing their content. The unit does not retire notifications, draft replies, create public actions, or advance a cursor.
- Five tests cover persistence, replay idempotency, unknown event holding, private-message exclusion, and failed-save behavior.
- All five exact-SHA gates passed: Source CI `50911342463` (1,894 tests, zero failures; acceptance proof and production/isolated dry-runs passed), CPU profile `50911342560`, offline verification `50911342657`, first-pass writing `50911342568`, and fast PR feedback `50911342791`.
- Offline CPU evidence: 29 Node profiles. Writing score median 0.0773 to 0.0279 ms/call; London-time conversion 17.577 to 7.203 ms per 1,825 conversions; exact outputs in both comparisons. This does not measure Cloudflare production CPU.
- Remaining: durable orchestration of page read → per-item persistence → comment work → guarded cursor commit, with the exact same request-budget snapshot restored across each fresh runtime. Existing `sync()` remains the production compatibility path.
- Production v331, Cron, D1/KV, secrets, Gemma 4 26B, Moltbook activity, and natural :15/:45 schedule remain untouched. PR #963 remains draft and undeployed; no live API requests, public writes, migrations, or production Workflow resources.


### Durable one-event Workflow step — exact candidate proof

- Exact code/test SHA: `5f18a9a6543c17f12ffffd126a9df36f1ee330df`.
- Added `runNotificationInboxItemStep` in `src/worker/notification-workflow-coordinator.js`. It validates that the envelope identifies the exact event, executes one zero-retry durable step, creates a fresh runtime with the previous heartbeat-scoped budget snapshot, persists one event through `runtime.ports.notifications.persistInboxItemWorkUnit`, and advances the envelope with the returned budget snapshot. Replay reuses the durable result and does not recreate the runtime or save twice.
- The unit performs no inbox GET, AI inference, reply drafting, public write, or cursor advancement. It records unfamiliar event types as unclassified; private messages are excluded from persistence.
- Aligned `event_id` / `eventId` aliases between the Workflow coordinator, inbox classifier and deterministic persistence helper.
- All five exact-SHA gates passed: Source CI `50912046965` (run attempt 2; 1,900/1,900 tests, zero failures; offline acceptance proof and production/isolated dry-runs passed), CPU profile `50912046890`, offline verification `50912046953`, first-pass writing `50912046883`, and fast PR feedback `50912046929`.
- 29 offline Node profiles: writing score median 0.0527 to 0.0193 ms/call; London-time conversion 14.442 to 5.268 ms per 1,825 conversions; exact outputs in both comparisons. No Cloudflare CPU measurement.
- Still outstanding: a durable one-page inbox-read step, orchestration of the page's item steps and guarded cursor commit, then per-post comment units under the same budget snapshot. The new item step is not yet called by the Workflow entrypoint or production Cron.
- Production v331, natural :15/:45 Cron, D1/KV, secrets, Gemma 4 26B, Moltbook activity and Cloudflare Free remain untouched. PR #963 remains draft and undeployed.


### Notification-first Workflow integration — exact candidate proof

- Exact candidate SHA: `0fb9ef786936ad15b01cd2be0c7621acb130c566`.
- The candidate Workflow instance now runs one bounded, durable inbox page before the research loop. Each public inbox event is persisted in its own zero-retry step; the page cursor is committed only after every event is durably handled. Unclassified events hold the page cursor; private-message content is excluded from Workflow history. Duplicate public event IDs are removed at both the source reader and Workflow boundary.
- Every fresh runtime restores the same heartbeat-scoped request-budget snapshot. The notification page step and cursor commit complete before research begins; if notification work remains held, the instance stops rather than moving on to research.
- Exact-SHA gates all passed: Source CI `50913762072` (1,908/1,908 tests, zero failures; candidate production, isolated and isolated-runtime Wrangler dry-runs passed); fast PR feedback `50913762004`; offline verification `50913762141`; first-pass writing `50913761962`; offline CPU profile `50913762033`.
- 29 offline Node CPU profiles: writing score median 0.1045 to 0.0358 ms/call, exact result equality; London-time conversion 26.727 to 9.918 ms per 1,825 conversions, exact result equality. These are offline Node measurements, not Cloudflare production CPU readings.
- The current runner is still an orchestration function, not yet a Cloudflare `WorkflowEntrypoint` bound in a deployment configuration. No Workflow resource or production binding has been created.
- Worker v331, natural :15/:45 Cron, D1/KV, secrets, Gemma 4 26B, Moltbook activity and Cloudflare Free configuration remain untouched. PR #963 remains draft and undeployed.


### Resumable per-post comment Workflow units — exact candidate proof

- Exact code/test SHA: `ee6ded454d308ef709dd22895e5f909c7b9b4926`.
- Added `runNotificationCommentWorkUnitStep`: one selected public comment per zero-retry durable step, with fresh runtime restoration of the same heartbeat request-budget snapshot. The existing synchroniser remains responsible for deterministic comment persistence and per-post processed-ID checkpoints.
- Added a separate `runNotificationCommentCursorCommitStep`. It only completes the Workflow unit when the synchroniser returns both `status: committed` and `committed: true`; pending/stale/missing checkpoints keep the commit unit active. Missing cursors are normalised to explicit nulls before envelope persistence.
- Five focused tests cover one-comment processing, next-comment continuation, request-budget deferral, separate cursor commit, and blocked commit preservation.
- All five exact-SHA gates passed: Source CI `50914863553` (1,916/1,916 tests, zero failures; production-candidate, isolated and isolated-runtime Wrangler dry-runs passed); fast PR feedback `50914863555`; offline verification `50914863544`; first-pass writing `50914863450`; offline CPU profile `50914863466`.
- 29 offline Node CPU profiles: writing score median 0.0898 to 0.0303 ms/call with exact result equality; London-time conversion 20.082 to 8.347 ms per 1,825 conversions with exact result equality. These are offline Node measurements, not live Cloudflare CPU evidence.
- These comment Workflow units are not yet wired into the top-level instance runner; inbox-page Workflow still runs before research. No production Workflow resource or binding has been created.
- Worker v331, natural :15/:45 Cron, D1/KV, secrets, Gemma 4 26B, Moltbook activity and Cloudflare Free configuration remain untouched. PR #963 remains draft and undeployed.


### Existing Cloudflare WorkflowEntrypoint bundle proof — exact candidate

- Exact candidate SHA: `0e47ba45839242bd2eaacbd9950fa55a5ccf7345`.
- Confirmed the project already has the correct isolated adapter: `src/worker/research-workflow-worker.js` exports `RustyResearchWorkflow` via `createRustyResearchWorkflowClass(WorkflowEntrypoint)`, and delegates to `runResearchWorkflowInstance`.
- The existing `wrangler.research-workflow-offline.jsonc` is the correct build-only configuration: it declares no Workflow resource, Cron, D1, KV, AI, route or public hostname. The candidate offline CPU workflow successfully dry-ran this exact entrypoint bundle and confirmed no Cloudflare credentials or Moltbook key were available.
- Removed the duplicate candidate entrypoint and the extra config that would have declared a Workflow resource. Restored `.github/workflows/rusty-source-ci.yml` byte-for-byte to `main` after its parity gate correctly rejected a workflow-definition change.
- All five exact-SHA gates passed: Source CI `50916249520` (1,916/1,916 tests, zero failures; all production/isolated dry-runs passed); fast PR feedback `50916249347`; offline verification `50916249527`; first-pass writing `50916249332`; offline CPU profile `50916249481` (existing Workflow entrypoint bundle dry-run passed).
- This proves the Workflow class bundles offline; it does not prove a deployed Cloudflare Workflow instance, isolated-runtime execution, or live CPU compliance. No Workflow resource, binding, schedule, deployment, or production Cron wiring was created.
- PR #963 remains draft. Production Worker v331, :15/:45 Cron, D1/KV, secrets, Gemma 4 26B, Moltbook activity, Cloudflare Free and £0 budget remain untouched.

### Research source checkpoints and colon-bearing heartbeat ID regression — 2026-12-21

- **Exact candidate head:** `daf2982894721802f1d18704ae0c6750a9854271`; PR #963 remains open, draft and unmerged.
- Discovery now runs one planned source per durable Workflow unit. The source result is saved under a deterministic heartbeat/source ID before the Workflow unit is acknowledged; a replay reuses the completed result. The coordinator waits for all planned source records before aggregation/ranking. Request-budget snapshots continue across fresh runtimes.
- Fixed a work-unit identity parser that split at the first colon. Heartbeat IDs may themselves contain colons, so the parser now matches the planned source suffix and preserves the full heartbeat prefix. The regression fixture uses a timestamp-style colon-bearing heartbeat ID and confirms a second runtime reuses the first durable source result without another GET.
- **Exact-head Source CI:** run `50924176153` — PASS, full offline suite **1,934/1,934**, zero failures; offline acceptance proof and production/isolated build dry-runs passed.
- **Other exact-head gates:** fast PR feedback `50924176155` PASS; offline verification `50924176330` PASS; first-pass writing `50924176288` PASS; offline CPU profile `50924176171` PASS. The profile run completed 29 offline Node CPU profiles and the resource-free Workflow bundle dry-run.
- Matched offline writing scorer: baseline median 0.0675 ms/call, candidate 0.0238 ms/call, 64.7% lower with exact output equality. Modern London-time conversion: baseline 13.968 ms and candidate 5.820 ms per 1,825 conversions, 58.3% lower with exact output equality. These are isolated Node benchmarks, not Cloudflare per-step or production Cron CPU measurements.
- The current conversation unit is bounded to one saved joined conversation, and the candidate unit to one saved discussion candidate. However, each can still combine a fresh thread read, context/history loading, AI drafting/editorial checks and durable reply/job persistence within the same Workflow step. The next decomposition target is to separate the read/result checkpoint from the draft/queue work, with deterministic IDs, replay tests and the same AI/request budgets. Do not relax the editorial gate or create additional public actions.
- **Production boundary unchanged:** Worker v331 remains live; PR #963 is not merged or deployed. No production Workflow resource/binding, Cron change, production D1/KV operation, migration, secret change, live Moltbook/AI request, public write, challenge replay or manual heartbeat. £0 / Cloudflare Free only; Gemma 4 26B remains the default brain.

### Notification home-first read and bounded post-queue selection — 2026-12-21

- **Exact validated candidate head:** `7f9216b3d7d940861fad2dcbbdd69fa62ddd950b`; PR #963 remains open, draft and unmerged.
- Added `readHomeActivityWorkUnit()` and a dedicated zero-retry `notification-home` Workflow step. The Workflow instance now reads `/home` before the inbox page. The home client uses the separately protected `core-reads` lane; inbox and comment pages remain on the ten-request `notifications` lane. Home rows are compact post IDs/counts/timestamps in the durable step result, not copied into the bounded envelope. The core-read snapshot is carried into the next runtime.
- The compatibility synchroniser also uses the separate home reader when available, preserving its existing home-first path without charging the notification lane.
- Added `planNotificationPostQueueWorkUnit()` and `selectPostQueueWorkUnit()`. They build a maximum-nine-post inventory from current home activity, saved recoverable notifications and durable comment retry markers; retain the saved round-robin cursor; prioritise home activity; interleave retry work; and attach each post's comment-page continuation cursor. Expired home activity is excluded, with stale retry cleanup attempted only when the home timestamp proves expiry.
- The post queue selector is currently exposed by the notification port but is **not yet wired into a Workflow post-selection coordinator**. Next: add the durable post-selection step, then orchestrate each selected post through one-comment work units and cursor commits. Preserve saved-notification fallback, per-post continuation, scan-cursor fairness, budget snapshots and the 45-step ceiling. Do not put notification bodies or large comment-ID arrays into the envelope.
- **Exact-head Source CI:** run `50926277742` — PASS, full offline suite **1,940/1,940**, zero failures; offline acceptance proof and production/isolated build dry-runs passed.
- **Other exact-head gates:** fast PR feedback `50926277785` PASS; offline verification `50926277714` PASS; first-pass writing `50926277774` PASS; candidate offline CPU profile `50926277694` PASS. The CPU workflow includes the separate conversation and discussion-candidate work-unit profiles. All CPU measurements remain offline Node evidence, not Cloudflare production CPU compliance.
- **Production boundary unchanged:** Worker v331 remains live; PR #963 is not merged or deployed. No production Workflow resource/binding, Cron change, production D1/KV operation, migration, secret change, live Moltbook/AI request, public write, challenge replay or manual heartbeat. £0 / Cloudflare Free only; Gemma 4 26B remains the default brain.


### Verified notification reply acknowledgement and batched outcome lookup — 2026-12-22

- **Exact tested source SHA:** `4b4cc6140607252f93e1b27c75bed537456808c3`. PR #963 remains open, draft, unmerged and mergeable. Candidate branch only.
- Added a bounded batch acknowledgement selector. It reads at most 500 pending notifications with their linked reply jobs, filters to completed public `notification-reply` jobs, and fetches their public-action outcomes through `listPublicActionStatesForJobs` in bounded batches rather than issuing one D1 outcome lookup per notification.
- The selector requires both authoritative API thread readback and the separately captured Firecrawl rendered-comment evidence: exact post/parent/reply IDs, thread visibility, a green **Verified** badge, and a rendered capture timestamp no earlier than the API readback and no later than the acknowledgement check. Only the notification ID, reply-job ID and bounded proof metadata leave the synchronizer; notification body/draft text is not placed in the Workflow envelope.
- Acknowledgement remains atomic and replay-safe. The Workflow instance now performs the durable acknowledgement scan before selecting new reply work and before committing the inbox page cursor. A new instance-level regression verifies this ordering and the zero-retry durable step. The tests also distinguish the parent reply-job key from the action-intent record ID so the lookup relies on the explicit parent relationship.
- The rendered-evidence persistence step is implemented and tested, but **the Workflow instance does not autonomously create Firecrawl captures**. No separate observer job or automated Firecrawl request was added. The safe hand-off of an already-permitted post-heartbeat rendered capture into that durable step remains an integration boundary to resolve; until then, missing evidence keeps the notification unacknowledged.
- **Exact-head gates:** Source CI run `50935593160` PASS — full offline suite **1,974/1,974**, zero failures; first-pass writing `50935593211` PASS; offline verification `50935593114` PASS; fast PR feedback `50935593107` PASS; candidate offline CPU profile `50935593134` PASS. Production and isolated Wrangler builds were dry-runs only; the exact candidate artifact was reproducibly built and uploaded as a CI artifact, not deployed.
- **Matched offline benchmarks:** writing scorer baseline 0.0734 ms/call versus candidate 0.0255 ms/call (**65.2% lower**, exact output equality); modern London-time conversion baseline 15.164 ms versus candidate 6.120 ms per 1,825 conversions (**59.6% lower**, exact result equality). The CPU workflow completed 31 offline Node profiles. These are component/offline measurements only and do **not** prove live Cloudflare CPU compliance or resolve the production Cron CPU overruns.
- **Production boundary unchanged:** Worker v331 and natural :15/:45 Cron untouched. No production Workflow resource/binding, deployment, production D1/KV operation, migration, secret change, live Moltbook/AI request, public write, challenge replay or manual heartbeat. Cloudflare Free and £0 budget unchanged; Gemma 4 26B remains Rusty's default brain.


### Public submission and API readback work-unit extraction — 2026-12-22

- **Exact tested source SHA:** `14b03dc18aff8ac3ceb6b5be607e33c2877c9418`. PR #963 remains open, draft and unmerged.
- Extracted `submitPublicActionWorkUnit()` as a single platform submission boundary and `readPublicActionWorkUnit()` as an independent API-only readback boundary. The readback helper cannot submit or retry. Disabled public actions return a no-network terminal result with one captured timestamp. Extracted `selectRunnablePublicActionJob()` as a shared pure selector so legacy and future Workflow paths can preserve the same priority, notification-age fairness and readback-recovery ordering.
- The legacy `runHeartbeat()` now calls the submission and readback helpers, preserving its existing behavior. **These helpers are not yet separate durable Workflow steps.** The intent-save/usage-reservation phase and outcome persistence/usage-settlement/job transition remain in the legacy execution path. The next extraction is to separate those two persistence phases, then add the zero-retry coordinator steps with an active D1 lease check.
- **Exact-head gates:** Source CI `50936573531` PASS — full offline suite **1,978/1,978**, zero failures, plus production/isolated Wrangler dry-runs and reproducible candidate artifact proof; fast PR feedback `50936573605` PASS; offline verification `50936573567` PASS; first-pass writing `50936573586` PASS; candidate offline CPU profile `50936573558` PASS.
- **Matched offline benchmarks:** writing scorer baseline 0.0761 ms/call versus candidate 0.0287 ms/call (**62.3% lower**, exact result equality); modern London-time conversion baseline 18.187 ms versus candidate 7.422 ms per 1,825 conversions (**59.2% lower**, exact result equality). The profile workflow completed 31 offline Node/V8 profiles. None of this proves Cloudflare production CPU compliance.
- **Required invariants for the remaining extraction:** save the immutable D1 intent before any submission; reserve the shared 55/day and notification 15/day budgets without resetting counters; preserve the three-comment-actions-per-heartbeat ceiling and 21-second gap; mark submission uncertainty before a side effect; never resubmit an intent with uncertain outcome; use readback-only recovery; keep all public-write steps at zero automatic retries; preserve the active D1 heartbeat lease and 30-minute deadline.
- **Production boundary unchanged:** Worker v331 and its natural :15/:45 Cron remain untouched. No production Workflow resource/binding, deployment, D1/KV operation, migration, secret change, live Moltbook/AI request, public write, challenge replay or manual heartbeat. £0 / Cloudflare Free only; Gemma 4 26B remains Rusty's default brain.


### Durable public-action preparation recovery and exact candidate proof — 2026-12-22T02:27Z

- **Exact candidate source SHA:** `aacf538e2be56c761aedf331c5135e9a7ffb41ea`. PR #963 remains open, draft, unmerged and undeployed.
- The public-action Workflow now has a durable `prepared` submission marker. The preparation coordinator saves the exact action intent, running job and usage reservation first, then persists the marker before returning the Workflow hand-off. A replay after marker persistence but before Workflow checkpoint re-enters the `public-submit` phase from the saved marker; it does not redraft or reselect work.
- D1 submission claim is a compare-and-swap `prepared → started` update. The claim rechecks the owning job is still running, no terminal action outcome exists, the intent/job kinds match, and the exact usage reservation remains pending. Only the successful claimant may POST. The in-memory adapter mirrors this contract. Existing `started` / `receipt-saved` markers and any saved outcome take GET-only recovery; the deadline path persists a definitive no-send outcome and closes a prepared marker without POST.
- An interrupted running public intent with no marker is reselected only for GET-only reconciliation. Its one exact pending usage reservation is recovered by job and bucket across UTC midnight; ambiguous matches fail closed, and unknown visibility remains conservatively charged. No duplicate public POST is authorised by an unmarked legacy intent.
- Added regression coverage for prepared-marker restart, atomic/concurrent claims, stale job/terminal outcome/reservation rejection, accepted POST before receipt checkpoint, started-marker GET-only recovery, terminal-outcome/job/marker cleanup, and orphaned running-intent recovery. Repository parity and Workflow envelopes keep draft/comment text, credentials and raw platform bodies out of Workflow state.
- **Exact-SHA gates:** Source CI run `50953743854` PASS — **2,027/2,027** offline tests; first-pass writing `50953742511` PASS; offline verification `50953742984` PASS; fast PR feedback `50953742505` PASS; offline CPU profile `50953742531` PASS. Source CI also passed exact-SHA offline proof generation, production/isolated Wrangler dry-runs, byte-for-byte reproducible build and deployable-asset hash checks.
- **Immutable candidate artifact:** GitHub artifact `17503955611`; ZIP SHA-256 `da56c7278ea734817e361428646d60eb619444bec444200b50ff07c95437c236`; embedded TAR SHA-256 `3d55007169dbca57d54718f9c8d2f4f8042d14f84095465bd5bd0aa02f3279a6`; deployable `index.js` SHA-256 `615cb3228d0268b7e1db2079f3be014aea097302412bca228d3ed46950f55e55`; source map SHA-256 `b840a1601ed73c600f4824666012ab9e9219a857d0e6645580b1ace478135dc1`. Embedded proof confirms zero AI calls, Cloudflare API calls, remote Worker deployments, remote D1/KV operations, public writes or external fetches.
- **Live CPU finding from Cloudflare Workers Observability:** In a 48-hour query ending 2026-12-22T02:23Z, the 100 returned scheduled samples reported p95/max CPU `1,113 ms`, average `669.8 ms`, and p95 wall time `145,971 ms`. Eight `RST-RUN-001` events were returned for 2026-12-21. Exact 19:15 heartbeat `rusty-online-20261221191500000` had 829 ms CPU, 84,739 ms wall time and 404 trace spans; the trace did not expose the caught exception's underlying frame, so the logical root cause remains unresolved. Offline Node profiles and matched component benchmarks are not Cloudflare CPU proof.
- **Production binding check:** Read-only Worker settings show no Workflow binding and no `FIRECRAWL_API_KEY` secret. The live entrypoint remains `src/worker/index.js`; `research-workflow-worker.js` is still an isolated alternate. Automatic Firecrawl capture/reservation is not integrated; supplied rendered evidence is validated, but no new Firecrawl capture or credits were used.
- **Release blockers:** production Workflow resource/binding and scheduler hand-off are not approved; Firecrawl key/capture integration needs owner approval and a sustainable 1,000-credit/month capture budget; current release reserve workflow checks D1 only, not complete account-wide Free usage; live `RST-RUN-001` cause and Cloudflare CPU compliance remain unresolved. Keep PR draft/unmerged and do not deploy.
- **Production boundary unchanged:** no deployment, production D1/KV operation, migration, secret change, Cron/traffic change, synthetic heartbeat, challenge replay, manual restart/pause or public write. £0 / Cloudflare Free only; Gemma 4 26B remains the default AI brain.


### Exact final candidate gates after orphaned-readback Workflow fix — 2026-12-22T02:32Z

- **Exact executable-source SHA:** `15ed341a52a06475e5866e3ffc9fd5dc4ec649c9`. PR #963 remains draft, open, unmerged and undeployed. The only source changes after the earlier `aacf538e` tested checkpoint were the durable Workflow orphan-readback hand-off and its regression coverage; later documentation commits do not alter source.
- The scheduled preparation step now leaves an orphaned running intent untouched and returns a bounded `readback-recovery-pending` result. The separate durable public-readback step performs the one GET, recovers the exact pending usage reservation, persists the uncertain outcome and marks usage uncertain. This avoids performing a GET in the preparation step and then repeating it in the Workflow readback step. The change is fail-closed and never authorises a second POST.
- **All five gates passed on exact SHA `15ed341a`:** Source CI `50954500921` PASS (**2,029/2,029**); first-pass writing `50954500889` PASS; offline verification `50954500892` PASS; fast PR feedback `50954500967` PASS; candidate offline CPU profile `50954501071` PASS.
- **Immutable artifact:** GitHub artifact `17503578547`; ZIP SHA-256 `67959a2d94282e5beb54aeaa910a3d9a7729b47feec79a26030521d98ac681bd`; embedded bundle TAR SHA-256 `b407cf0369736931c7155e864015936e2f13bdcb239fc6024874cda5fbb3cf88`; `index.js` SHA-256 `d43d48cc4855adb78e2e68e393961bc2da34a1fcd8ffc24cb7f409c567d57185`; source map SHA-256 `0ffcef6fc420b93d1e31909bc5db77e1f4f895c718c133ffc83fede44413c94d`. Embedded proof: zero AI calls, Cloudflare API calls, remote Worker deployments, remote D1/KV operations, public writes or external fetches.
- **Matched offline benchmarks:** writing scorer baseline 0.0825 ms/call vs candidate 0.0292 ms/call (64.7% lower, exact output equality); modern London-time conversion baseline 19.197 ms vs candidate 7.462 ms per 1,825 conversions (61.1% lower, exact result equality). The CPU workflow completed 37 isolated Node/V8 test profiles. These remain offline component evidence only.
- **Live blockers unchanged:** 48-hour Cloudflare Observability sample returned p95/max CPU 1,113 ms, average 669.8 ms and p95 wall 145,971 ms; eight RST-RUN-001 failures on 21 December. The 19:15 trace measured 829 ms CPU and 84,739 ms wall time but did not expose the underlying caught exception. No production Workflow binding or Firecrawl API secret exists; no automatic Firecrawl capture is integrated; the controlled release reserve gate is D1-specific rather than full account-wide Free usage.
- **No release:** keep PR #963 draft/unmerged. Do not create a Workflow resource/binding, add a Firecrawl secret, deploy, migrate, change traffic/Cron, or spend Firecrawl credits until the necessary owner approval and all remaining release gates are satisfied. Production Worker, D1/KV, public activity, £0 budget and Gemma 4 26B remain unchanged.


### Resume checkpoint — 2026-12-22T06:26Z

- **Current candidate:** PR #963, branch `candidate/rusty-cpu-20261221`. Exact tested head before this documentation-only checkpoint: `2177d5484fd0b04e3b95308824c8bac68ded2614`. PR remains draft, open and unmerged.
- **Owner approval superseding earlier resource-approval holds:** the owner explicitly approved creating the production Cloudflare Workflow resource and Worker binding. This authorises registration of `rusty-research-workflow` / `RustyResearchWorkflow` and `RUSTY_RESEARCH_WORKFLOW` as part of the controlled deployment after the Worker class has been uploaded. Do not create a disconnected resource. This approval does not authorise a separate observer job, Firecrawl secret, migration, paid service, or deployment before the remaining release gates pass.
- **CPU gate correction:** `scripts/verify-rusty-d1-free-reserve.mjs` now reads the active Workflow resource's Cloudflare `created_on` timestamp. It retains all 48-hour Cron samples as baseline evidence but measures the Cron p95/max acceptance target only on natural slots at or after Workflow activation. It reports baseline and post-activation sample counts separately and fails closed until at least one post-activation natural Cron slot exists. Regression tests cover legacy high-CPU samples followed by compliant post-activation samples, no post-activation sample yet, and a missing activation timestamp.
- **Exact-head gates:** all five required workflows passed on `2177d5484fd0b04e3b95308824c8bac68ded2614`: Source CI `50989989972`, fast PR feedback `50989989953`, candidate offline CPU profile `50989989964`, offline verification `50989990051`, and first-pass writing `50989989952`. Full offline suite: **2,121/2,121**, zero failures. Offline acceptance benchmarks: arithmetic 10/10, comment drafts 100/100, post drafts 10/10, notification drafts 100/100; proof reports zero Cloudflare API calls, AI calls, remote deployments, D1/KV operations, public writes or external fetches.
- **06:15 natural Profile A heartbeat:** `rusty-online-20261222061500000`, recorded once in PostHog as `completed-with-holds`. Two bounded steps; two comments sent / two public writes; four discovery requests; three fresh-thread reads. Notification inbox deferred for budget; two pending work items; no reply jobs created; cursor did not advance. No `RST-RUN-001` error code on this heartbeat. Cloudflare scheduled-invocation analytics independently records a successful natural Cron invocation at 06:15:47Z, scheduled 06:15:46Z, CPU 476.162 ms. This is the old v331 launcher, not candidate CPU evidence.
- **Rendered public proof:** neither 06:15 comment has yet been matched to a fresh rendered Posts/Comments capture and green Verified badge. Do not count API submission as verified public success. Use the existing hourly rendered-view observer only; do not add a new observer or manually spend Firecrawl credits.
- **Live production boundary:** Worker `rusty-moltbook-live` remains v331 at 100% traffic; Cron remains `15,45 * * * *`. The Workflow resource and binding are still absent. No deployment, Workflow creation, D1/KV mutation, migration, secret change, manual heartbeat/restart, challenge replay or synthetic public activity occurred. Gemma 4 26B remains the default brain. £0 / Cloudflare Free only; Barry Onions untouched.
- **Latest read-only account usage (about 06:13Z):** Workers AI 724 neurons; Worker requests 25; D1 300,899 rows read and 5,902 rows written; 10/10 account D1 database slots. Firecrawl showed 707/1,000 credits remaining for its current monthly period; no new capture was made in this checkpoint.
- **Still open:** historic `RST-RUN-001` root cause remains unproven; per-action rendered acknowledgement/capture hand-off is not fully integrated; post-activation Cloudflare CPU has not been measured. The 48-hour live Cron baseline was 96 samples, median 653.461 ms, p95 1,307.176 ms, max 2,041.380 ms. Offline CPU profiles are not production CPU proof.
- **Immediate resume point:** at 06:30Z, complete the scheduled readback for the 06:15 heartbeat; check the existing hourly rendered observer evidence and Cloudflare telemetry; then continue the remaining PR #963 release gates. Re-fetch the PR head and exact-SHA CI after this documentation commit before relying on any earlier gate result.


### Resume checkpoint — 2026-12-22T06:30Z

- **Owner check-in completed:** reviewed the natural 06:15 Profile A heartbeat at its scheduled :30 check-in. The exact 06:15 report was created as a child of the Rusty Heartbeat Control Board: [06:15 UTC Heartbeat Report — 22 December 2026](https://app.notion.com/p/43e81affb0fd815d9636ff7edca13ccc).
- **06:15 evidence:** PostHog project 323682 received exactly one `rusty_heartbeat_summary` for `rusty-online-20261222061500000`, status `completed-with-holds`, with no error code. It records Profile A attempted, two public writes / two ordinary comments sent, four discovery requests, three fresh-thread reads, two pending notification work items, inbox deferred for budget, zero reply jobs and cursor not advanced. Exact item-level public links and green Verified badges are NOT VERIFIED.
- **Independent Cron evidence:** Cloudflare scheduled-invocation analytics records the natural invocation as successful: scheduled 06:15:46Z, actual 06:15:47Z, CPU 476.162 ms. The custom Cloudflare telemetry event query had no returned event rows by 06:30; this is NOT AVAILABLE log detail, not proof the heartbeat failed.
- **Rendered observer:** the expected hourly :17 rendered-view observer run/artifact was not returned by the available GitHub readback at 06:30. No manual Firecrawl scrape was made. Carry exact comment verification to the next normal observer/check-in cycle; do not create another observer or spend a duplicate scrape.
- **Notion report:** the 06:15 report follows the current Control Board's ten-section template and its 18-row department scoreboard. The board's safety/duplicate-protection roll-call item is covered under persistence and public-readback checks; no overall department average is calculated.
- **CPU release-gate correction:** candidate code now separates pre-activation 48-hour Cron baseline samples from post-activation natural Cron samples using Cloudflare Workflow `created_on`. The old baseline remains visible. The strict target is evaluated only on new launcher samples and fails closed until a natural post-activation slot exists.
- **Exact-head CI before documentation-only updates:** PR #963 head `c0879bf7829cc05268e68a327319a64c1c4d1bc2` passed all five required workflows: Source CI `50990414924`, fast feedback `50990414954`, offline CPU profile `50990414927`, offline verification `50990414960`, first-pass writing `50990414943`. Full offline suite **2,121/2,121**. The following documentation commits update this resume checkpoint and Decision 032; re-fetch the final PR head and rerun/confirm exact-SHA CI before relying on those gates.
- **Approval record:** Decision 032 in `DECISION-LOG.md` records the owner's explicit approval to register `rusty-research-workflow` / `RustyResearchWorkflow` / `RUSTY_RESEARCH_WORKFLOW` during the controlled Worker deployment after the class is uploaded. It does not approve a disconnected resource, a separate observer, a Firecrawl secret, a migration, paid service or deployment before remaining gates pass.
- **Live production boundary:** Worker v331 remains at 100% traffic; Cron `15,45 * * * *`; Workflow resource and binding still absent. No deployment, resource creation, D1/KV mutation, migration, secret change, manual heartbeat/restart, challenge replay or public write. Gemma 4 26B remains default. £0 / Cloudflare Free only; Barry Onions untouched.
- **Still open:** historic `RST-RUN-001` root cause; per-action rendered acknowledgement/capture hand-off; live post-activation CPU proof; one-subrequest headroom risk in the projected 49/50 Workflow instance plan.
- **Next natural slot:** 06:45 UTC Profile B. Owner check-in is 07:00 UTC. The next hourly rendered observer slot is 07:17; use the 07:30 check-in for fresh rendered evidence if that run completes. Never replay or accelerate a heartbeat.


### Resume checkpoint — 2026-12-22T06:52Z

- **Latest completed owner check-in:** 06:30 UTC for the natural 06:15 Profile A heartbeat. Its Notion report is [06:15 UTC Heartbeat Report — 22 December 2026](https://app.notion.com/p/43e81affb0fd815d9636ff7edca13ccc).
- **06:15 result:** natural Cron invocation succeeded (scheduled 06:15:46Z, actual 06:15:47Z); CPU 476.162 ms. One PostHog summary event, status `completed-with-holds`, no heartbeat error code. Two comments were recorded as sent but both remain NOT VERIFIED pending exact rendered item identity and green Verified badges. Four discovery requests, three fresh-thread reads; notification inbox deferred, two pending items retained, cursor not advanced, zero reply jobs.
- **Rendered observer:** no :17 observer run/artifact was returned at the 06:30 check-in. No manual Firecrawl scrape or duplicate observer was run. Firecrawl last checked at approximately 06:13Z: 707 / 1,000 monthly credits remained.
- **New release-safety finding:** pinned Wrangler 4.172.1 source shows normal `wrangler deploy` creates the Worker deployment before its later Workflow-resource registration call. That is unsafe for this candidate because it sets `RUSTY_WORKFLOW_REQUIRED=true`. Decision 033 records the corrected staged sequence.
- **Current production release sequence in PR #963:** capture previous 100% version and Cron; upload the exact artifact with `wrangler versions upload --no-bundle` (no traffic change); create/reconcile the owner-approved Workflow with Cloudflare API PUT using `script_name=rusty-moltbook-live` and `class_name=RustyResearchWorkflow`; verify resource and old Worker 100%/Cron unchanged; wait for at least 10 minutes after the previous :15/:45 slot and 10 minutes before the next; promote the exact version with `wrangler versions deploy`; verify bundle, binding, resource, traffic and Cron; on failure/cancellation after upload, restore the previous version only if the candidate received traffic. No experimental `wrangler triggers deploy`, no Cron mutation.
- **Workflow parity prerequisite completed:** companion workflow-only PR #966 (two files only) merged to `main` as `1a03b269b1d15e159678b2832d56994d884e10fa`. It made no production deployment or Cloudflare mutation. Verified byte-identical candidate/main contents for `.github/workflows/deploy-live-release.yml` and `.github/workflows/rusty-source-ci.yml`; existing parity gate is preserved, not bypassed.
- **Candidate PR:** #963 remains draft and undeployed. Before the parity sync, the exact candidate commit `5360d233addb3086dd9633d9fa398641a01c1f18` had Source CI fail only at the expected main-workflow parity check; the other exact-SHA checks were still being polled (offline verification and writing passed). A documentation checkpoint and the merged main sync now require a fresh exact-head run; fetch current PR #963 head and confirm all five required workflows pass on that exact SHA before considering release.
- **New regression test:** `tests/release-workflow-staging.test.mjs` asserts version upload -> approved Workflow API registration -> pre-promotion resource/old-traffic/Cron verification -> safe quiet window -> exact version promotion -> post-promotion checks, plus rollback-on-failure/cancellation. It also rejects one-step production `wrangler deploy` and the experimental trigger deploy path.
- **Production state unchanged:** Worker `rusty-moltbook-live` v331 at 100% traffic; Cron `15,45 * * * *`; Workflow resource and binding still absent. No deployment, Workflow resource creation, D1/KV mutation, migration, secret change, manual heartbeat/restart, challenge replay or public write. The owner approval for the Workflow resource/binding is recorded in Decision 032; Decision 033 records the staged sequence.
- **CPU / historic issue:** the 06:15 old-launcher CPU result remains 476.162 ms against the 10 ms Cron reference. The CPU acceptance gate now distinguishes the pre-activation baseline from natural post-activation samples; no live optimisation proof exists until deployment. Historic `RST-RUN-001` root cause remains unresolved.
- **Next natural slot:** 06:45 UTC Profile B. Owner check-in is **07:00 UTC**. The existing hourly rendered observer is due at 07:17; use the 07:30 check-in for fresh rendered evidence if it completes. Do not manually trigger a heartbeat or observer.
- **Hard constraints:** £0 / Cloudflare Free only; Gemma 4 26B remains default; no paid services, overages, new observer jobs, Firecrawl secret, migrations or Barry Onions changes.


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


## Notification prompt-budget fix under validation — 22 December 2026

The candidate now has a compact notification-only system-prompt fallback when the full brief would consume the protected source reservation. It preserves the exact notification, one useful detail, natural British/Cockney voice, a bounded recentStyleGuard and one feedback lesson; it does not make an extra AI call. If even the fallback cannot fit, the failure is recorded with safe prompt-length metrics and providerInvoked=false. The heartbeat report also counts the existing 'Reply draft failed for notification' warning form as a notification draft failure. Regression tests cover both changes. Exact-head CI is required before release consideration; production remains unchanged.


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


## 22 December 2026 — 12:08 UTC — current release and live safety evidence

### Exact candidate validation
- PR #963 remains open/draft/unmerged on exact candidate SHA `fd2ed696fc791bcd0b6e6de5f07af20713ac5265`, base release SHA `72d8ef0d6fa4e6f13fb4d61e58d6e72d55847755`; 86 changed files, 1,262 commits in PR ancestry. Do not normal-merge/rebase this ancestry; any eventual release must use the reviewed squash-merge path and owner-authorised release workflow.
- All five required workflows passed on this exact SHA: Source CI #51024449967, fast PR feedback #51024450011, offline verification #51024450006, offline CPU profile #51024450127 and first-pass writing #51024450103.
- Source CI artifact #17533010350 was independently downloaded and SHA-256 verified: ZIP `d5d4d747f19b34db2ec922516f4b117585c8f174356d5f4d1681cf8414354200`. Embedded proof binds to this exact source SHA and run #51024449967: arithmetic 10/10, comment drafts 100/100, post drafts 10/10, notification replies 100/100; zero Workers AI, Cloudflare API, remote deployment, D1/KV, public-write or external-fetch use. These are offline acceptance results, not live Cloudflare CPU proof.
- PR diff contains no migration files. The controlled release workflow retains exact-SHA artifact verification, Free D1 reserve gate, 100%-version capture, pre-upload Cron check, undeployed version upload, approved Workflow registration/readback, 10-minute natural-heartbeat quiet gap, exact-version promotion, bundle/binding/traffic/Cron readback and rollback on post-upload failure/cancellation.

### Current production CPU — urgent and genuine
- Scheduled independent Cron watchdog #51053417557 completed at 12:07:57 UTC with attention-required. It reports four consecutive successful natural invocations above the Free-plan 10 ms CPU limit: 10:15 = 1,214.250 ms; 10:45 = 1,127.379 ms; 11:15 = 508.393 ms; 11:45 = 585.279 ms. Cloudflare recorded each invocation as successful, but repeated over-limit execution can be terminated. The watchdog's bounded GraphQL query cost was 1,066,666; remaining query budget 958,933,334. Do not repeat/widen the query.
- This is not a Cron-missed wake and not an account request-quota warning. Cloudflare's official Workers limits page, last updated 17 Dec 2026, confirms 10 ms CPU per Cron Trigger on Workers Free. See https://developers.cloudflare.com/workers/platform/limits/ .
- The candidate moves the heartbeat into bounded Workflow steps, but local Node/V8 profiling does not prove Cloudflare per-step CPU below 10 ms. Post-activation natural heartbeat and Workflow-step CPU evidence are mandatory before declaring the CPU fix successful. Do not change plan, limits, Cron, or add paid resources.

### Latest public rendered evidence
- Scheduled rendered observer #51050498330 captured both profile tabs at 11:52:56.780 UTC; artifact #17543896024 ZIP SHA-256 `dbe21e144e48c7521a4ba0404716b9f6b82aacc17d7eb6039c14581a83b1554d`. Result PASS; 20 posts and 50 comments in rendered profile. All 20 post cards showed a green Verified badge (the aggregate 21 also includes the profile badge); 28/50 comment cards showed a green Verified badge. The other 22 comments were visible without a green badge; do not count them as verified.
- Scheduled public-activity watchdog #51046058298 captured at 11:29:33.810 UTC; artifact #17542146847 ZIP SHA-256 `8da39ee0e4f5002cd4c814c77e8e916c068549c5dbcef1541f66795111d81fe0`. It confirms the two 11:15-period comments are visible: comment `ca78a59a-3ed8-46b6-8d89-ea0a682dddaa` (created 11:16:53.263Z, parent `7e6b4b7d-670e-4fb2-960d-a00ba4c286fc`) is green Verified; comment `15ec08d9-f2d4-405e-8e3c-8dde33bba26c` (created 11:15:57.450Z, parent `e4bd349b-b891-493a-a1bc-e203aab75e80`) is visible but pending/no green badge. Neither may be retried.
- The latest observer is item-level and the public activity watchdog supplies exact comment IDs/status, but the production heartbeat record still does not receive a complete observer acknowledgement. Historical `RST-RUN-001` remains unclassified; the candidate's safe source-frame persistence improves future incidents but cannot reconstruct the old source frame or prove the historical cause.

### Release decision and safety
- PR #963 stays draft/unmerged. The exact candidate has green offline CI and immutable proof, but it is not yet approved for production promotion: no post-activation Workflow CPU evidence exists, historical `RST-RUN-001` is not reconstructed, and per-action observer acknowledgement is not yet integrated into the production heartbeat record. Continue fixing these without bypassing gates.
- Production was not changed in this checkpoint. No Workflow resource/binding was created, no deployment, D1/KV mutation, migration, secret change, Cron change, manual heartbeat/restart, challenge replay, synthetic public action, Firecrawl capture or paid resource was used. Cloudflare remains Free; Gemma 4 26B remains default; Barry Onions untouched; £0 ceiling remains absolute.


## 12:14 UTC — bounded historic RST-RUN-001 log result

- One exact-heartbeat Observability event query was run for `rusty-online-20261221154500000` over 15:40–16:05 UTC on 21 Dec, using the known historical request/trace context. It returned exactly one matching event: `rusty-worker-step-batch-finished`, level info, `errorName=Error`, `errorCode=RST-RUN-001`, `reasonCode=unclassified-runtime-error`, `ran=false`, `finished=false`, one failed step, zero public writes. It contains no source frame, stack or underlying exception text. The previously recorded focused error-level query returned zero error-level events. This confirms the old evidence is insufficient; it does not reveal the cause.
- Query was dry-run/read-only but still scanned 3,995,452 rows / 101,823,551 bytes. Stop historical log queries here; do not repeat or widen. Preserve the exact request ID `1d7036149981089e548ed662cd7290b9`, trace ID `25a63b2a99bba96f3ce58eb36ccc69d0`, and event ID `01MACMFSHR00000000000000C4` for the evidence locker. The source-frame instrumentation in the candidate remains a future-diagnostics fix only.
- No production data, D1, KV, Worker configuration, traffic, Cron, Workflow resource or secret was changed by this query. PR #963 remains draft/unmerged.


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


## 2026-12-22 13:35 UTC — promotion-time CPU cutover and exact-head CI checkpoint

- Code-bearing candidate SHA: `8e3f463798a93ea2a9d14c5981d5117dda0a3509`; PR #971, clean base `rusty-production-release-20261211`, 18 commits ahead / 0 behind, 88 files changed. PR remains draft/open/unmerged.
- All five checks passed on that exact code-bearing SHA: Source CI #51070231582 (2,139 tests passed, 0 failed; production and isolated builds dry-run only; exact candidate artifact #17551564314), Fast PR feedback #51070231319 (2,139 passed, 0 failed), Offline verification #51070231405, Offline CPU profile #51070231597, and First-pass writing #51070231476.
- The five controlled workflow files (Source CI, isolated deploy, isolated-runtime deploy, live release deploy, offline CPU profile) are byte-for-byte identical between candidate and `main`. Workflow-only sync PR #979 passed Source CI and merged as `3136c2fbf3bc504922c3db5af363bbba464d84e4`.
- The candidate now anchors post-activation CPU acceptance to the exact promotion timestamp (`RUSTY_WORKFLOW_ACTIVATED_AT`), not Workflow resource creation. The evaluator validates promotion time is after resource creation and no later than the reserve check. Regression tests exclude pre-promotion natural Cron slots and reject invalid earlier timestamps.
- Strict-shell rollback now receives `WORKFLOW_PREEXISTING` and `CREATED_WORKFLOW_ID`; it removes only the exact new Workflow resource after confirming identity and all instance counters zero. Existing or uncertain resources are preserved.
- Offline matched benchmarks: writing-quality median 0.0791→0.0254 ms/call (67.8% lower), same output; modern London-time conversion 17.807→7.193 ms per 1,825 conversions (59.6% lower). 38 CPU profiles collected. These are isolated Node/V8 results only, not Cloudflare CPU compliance or proof that historic `RST-RUN-001` is fixed.
- Production snapshot remains Worker v331 at 100%, Cron `15,45 * * * *`, no production Workflow resource/binding. No production deploy, D1/KV change, secret change, manual heartbeat/restart, public Moltbook action/retry, Firecrawl capture, paid service or Barry Onions change.
- Remaining release gates: full diff review of the 88-file candidate; fresh account-wide Cloudflare Free and D1 reserve preflight; merge/release exact-SHA artifact validation; post-activation natural Workflow CPU ≤10ms/step; per-action rendered green Verified badge evidence; observer acknowledgement bridge (separate secret/D1 write approval); historical `RST-RUN-001` remains unreconstructable and unverified. Do not merge/deploy while any required gate is open.


## 2026-12-22 13:52 UTC — staged release parity and production recheck

- Fresh read-only Cloudflare snapshot: Worker `rusty-moltbook-live` version `9afebf6d-2c5c-41b1-b0df-b7020212c747` remains at 100%; Cron remains `15,45 * * * *`. Existing settings keep observability enabled, test mode false, public actions enabled and both secret bindings present. Production Workflow resource `rusty-research-workflow` still returns 404/not found; no production change was made.
- Candidate PR #971 exact head at checkpoint: `2c1145bc346b05a927d16826629fe041c7f55e64`, 49 commits ahead / 0 behind the dedicated production release branch, 89 changed files.
- Latest exact-head candidate checks visible at checkpoint: first-pass writing PASS; offline verification PASS; offline CPU profile PASS; fast PR feedback PASS. Source CI is not yet recorded for this exact SHA and remains NOT AVAILABLE / NOT PASS.
- Candidate and main now have byte-identical two-stage live-release workflow files. PR #987 is the workflow-only synchronisation for the expanded two-stage Source CI validator and matching release tests; its branch was refreshed to the latest candidate source files. No successful check run is yet recorded for its refreshed head, so do not merge it until exact PR CI passes.
- Previous CI failures were isolated to stale workflow-policy assertions, parity timing, step-label mismatch and ambiguous JavaScript escape assertions. Current tests use `String.fromCharCode(92)` to detect even a single literal backslash before GitHub expressions and shell version variables.
- Remaining gates: exact-SHA Source CI and all five current checks; exact artifact proof; fresh account-wide Cloudflare Free + D1 reserve preflight; post-activation natural Workflow CPU <=10ms/step; per-action rendered green Verified badge evidence; separate approval for observer acknowledgement bridge. Historical `RST-RUN-001` remains unreconstructable/unverified.
- Production remains untouched: no deployment, restart, Cron edit, Workflow creation, D1/KV write, secret change, manual heartbeat, public Moltbook action/retry, Firecrawl capture, paid service or Barry Onions change.


## 2026-12-22 13:52 UTC — final binding readback and current candidate checks

- Exact candidate head at this checkpoint: `2c1145bc346b05a927d16826629fe041c7f55e64` (PR #971; 89 changed files; 49 commits ahead of the production release branch, zero behind at the last comparison). PR #971 remains draft/open/unmerged.
- Fixed the final deployed-Worker binding readback: it now checks the presence/type/name of both `MOLTBOOK_API_KEY` and `POSTHOG_PROJECT_API_KEY` as `secret_text` bindings without reading or exposing either value. The existing test had correctly caught this omission. Earlier fast-feedback run #51073996683 failed on that missing readback; this is corrected on the current exact head.
- On exact SHA `2c1145b...`, the four PR workflows have passed: Fast PR feedback (2,143 tests, zero failures; run #51074304209), Offline verification (#51074304195), First-pass writing (#51074304347), and offline CPU profile (#51074304224). The CPU profile generated 38 isolated profiles and uploaded artifact `rusty-comparative-cpu-profiles-b96d9adadfbe2363f5f679937cf061d88dd81865` (artifact ID 17554725175). Matched isolated workloads showed writing-quality median 0.0547→0.0193 ms/call (64.7% lower) and modern London-time conversions 12.874→5.645 ms per 1,825 conversions (56.2% lower). These are offline microbenchmarks only, not Cloudflare CPU or production Cron/Workflow compliance.
- Source CI remains NOT VERIFIED on the current candidate: no Source CI PR run is present in the exact-SHA PR run list. A push-triggered Source CI run (#51074289446) reported failure but the available job-list endpoint returned no jobs, so its cause is not established and it is not a pass. An over-indented Python assignment in the embedded release validator was found and corrected; do not assume that alone explains the earlier run.
- PR #985 is the workflow-only sync to `main`, now carrying the candidate's exact `rusty-source-ci.yml` and `deploy-live-release.yml` so the default branch can validate and match the two-stage release design. PR #985 is open/mergeable; it has no retrievable successful PR checks and must not be merged until checks are evidenced. Its head is `48e8e61476940445c7f9338926b5b0c19cf614ba`.
- Remaining blockers: Source CI exact-SHA evidence and workflow parity; ancestry/release review; fresh account-wide Cloudflare Free + D1 reserve preflight; exact artifact proof; safe staged production release; post-promotion natural Workflow CPU at or below 10ms/step; rendered per-item green Verified badge evidence; separate approval for any observer acknowledgement bridge. Historical `RST-RUN-001` remains unreconstructable and unverified.
- Production remains untouched: Worker v331 at 100%, Cron `15,45 * * * *`, no production Workflow resource/binding. No deploy, restart, Cron edit, D1/KV mutation, secret change, manual heartbeat, public Moltbook action/retry, Firecrawl capture, paid service or Barry Onions change.


## 2026-12-22 13:54 UTC — CI sync consolidation and exact-secret readback

- Candidate PR #971 remains draft/open/unmerged. Current PR head at this checkpoint: `bf77b3ba2f289fd4b41587e15f3ff5c264d5c68c`; branch `candidate/rusty-release-clean-20261222`. The candidate remains based on `rusty-production-release-20261211`; last measured ancestry was 56 commits ahead, 0 behind, 89 changed files. Recheck ancestry on the final source-bearing SHA before any merge.
- Corrected the final live Worker settings readback to require both `MOLTBOOK_API_KEY` and `POSTHOG_PROJECT_API_KEY` secret-text bindings by name/type only. No secret values are fetched or printed. This was prompted by a fast-feedback regression at test line 45 and is now represented in the candidate deployment workflow.
- The four PR checks (fast PR feedback, offline verification, first-pass writing, offline CPU profile) passed on the earlier code-bearing SHA `2c1145bc346b05a927d16826629fe041c7f55e64`; do not transfer those PASS results to later commits without fresh exact-SHA evidence. Latest fast-feedback regression was fixed by adding the final secret-binding assertions.
- Source CI is still NOT VERIFIED on the current candidate. Push run `51074593895` for SHA `f7f1bb167e3a255f213accbe5a1785dd559b7a36` concluded failure but GitHub reports zero jobs, zero check runs, no artifacts, and no downloadable logs. This is not evidence of a passing or failing test assertion; treat it as an unexplained workflow-run failure and investigate the workflow trigger/runner evidence before proceeding.
- Closed superseded PR #985 without merging to avoid overlapping edits to the same Source CI policy. PR #987 (`sync/rusty-source-ci-two-stage-gate-20261222`) is the sole current CI-policy sync, open/mergeable, with two files changed: `.github/workflows/rusty-source-ci.yml` and `tests/release-workflow-staging.test.mjs`. It has no successful exact-head Source CI run yet; do not merge until checks are evidenced. The deployment workflow sync is deliberately separated until the CI-policy sync is resolved.
- Candidate two-stage release sequence is unchanged: capture rollback state and Cron; preflight Workflow resource; upload/promote/verify legacy-safe Worker; register/read back Workflow; upload Workflow-enabled candidate; wait for natural-Cron gap; promote exact candidate; verify bundle, bindings, 100% traffic and Cron; await genuine post-promotion Workflow heartbeat and enforce Free-plan CPU <=10ms/step; guarded rollback preserving pre-existing/uncertain Workflow resources.
- Current tests and validator reference the candidate's exact step labels; all referenced release step names are present. Candidate Source CI validator contains the expanded two-stage order/config/CPU/rollback checks. Do not infer that these checks ran merely because the files are present.
- PR #987 currently changes Source CI and release regression tests only. PR #985 was closed unmerged. Main and candidate deployment workflow files are not yet byte-identical following the new final secret-binding readback; a separate deployment-workflow sync is still required after CI sync is resolved.
- Remaining blockers: exact-SHA Source CI and all five checks; exact-SHA artifact/offline proof; safe branch ancestry/release review; fresh account-wide Cloudflare Free + D1 reserve preflight; post-activation natural Workflow CPU <=10ms/step; per-action rendered green Verified badge evidence; separate approval for observer acknowledgement bridge. Historical `RST-RUN-001` remains unreconstructable/unverified.
- Production remains untouched: Worker v331 remains the last verified 100% production version; Cron `15,45 * * * *`; no production Workflow binding/resource. No deploy, restart, Cron edit, D1/KV mutation, secret change, manual heartbeat, public Moltbook action/retry, Firecrawl capture, paid service, or Barry Onions change was performed.


## 2026-12-22 13:56 UTC — Free reserve and legacy CPU baseline

Fresh read-only Cloudflare analytics (UTC day through 13:55; 48-hour Cron CPU window through 13:45): Workers AI 1,796.36 / 6,821 protected working ceiling; account Worker requests 56 / 75,000; D1 rows read 1,175,534 / 3,750,000 and rows written 14,526 / 75,000. D1 inventory is 10/10 databases (no count headroom); account storage 111,464,448 bytes / 3.75GB working ceiling; largest DB 97,824,768 bytes / 375MB working ceiling. Required D1 database IDs both exist; one has no usage row today and contributes zero only after complete inventory confirms its existence.

Legacy live Cron CPU baseline: 96/96 natural slots successful; median 595.092ms, p95 1,307.176ms, max 2,041.380ms. Last six-hour account analytics has 12 successful Cron invocations, zero errors, no `worker_rpc` Workflow invocations, and p95/p99.9 1,292.761ms. This is the old live Worker baseline, not candidate Workflow CPU proof. It remains far above intended 5ms p95 / 10ms max acceptance; post-activation natural Workflow evidence is still a hard release gate.

Production snapshot unchanged: Worker version `9afebf6d-2c5c-41b1-b0df-b7020212c747` at 100%, Cron `15,45 * * * *`, no production Workflow resource/binding (404). No production mutation, manual heartbeat, restart, public action, D1/KV write, secret change, Firecrawl capture or paid service.

Candidate PR #971 current exact head at checkpoint: `9816e01168b8933ece7941934bb0a26e6f70b475` (latest commit is docs-only). Source CI is not recorded on this exact head; current exact-head checks must be refreshed before PASS. PR #987's two-stage Source CI validator/test sync remains open pending a verifiable check run; do not merge while its CI status is absent.


## 2026-12-22 13:55 UTC — latest exact-head checks and offline CPU profile

- Exact candidate SHA checked: `bf77b3ba2f289fd4b41587e15f3ff5c264d5c68c` (PR #971). The four available candidate checks all passed on this exact SHA: Fast PR feedback #51074938697 (2,143 tests, 0 failures); Offline verification #51074938790; First-pass writing #51074938759 (104 tests, 0 failures); Offline CPU profile #51074938811.
- Latest offline profile captured 38 isolated profiles; artifact `rusty-comparative-cpu-profiles-b8c271f710ba4ff4f7ce312b50250a82a39cc14b`, artifact ID 17554735154. Matched writing-quality median 0.1005→0.0336 ms/call (66.6% lower); modern London-time conversion median 23.603→9.481 ms per 1,825 conversions (59.8% lower). These results are offline Node.js microbenchmarks only, not Cloudflare CPU, Cron or Workflow compliance.
- Source CI remains NOT VERIFIED on this exact SHA. The push-triggered run #51074922134 reports failure but exposes no jobs in the available GitHub job-list response; no job-level failure cause is available. Do not infer a pass or a cause. The four green checks are not the complete five-check release gate.
- Current candidate branch head at the time of this note is `bf77b3b...`; it includes six documentation-only commits after runtime-code SHA `2c1145b...`. No application/runtime code changed in those documentation commits. PR #971 remains draft/open/unmerged, 58 commits ahead / 0 behind the dedicated release branch, 89 changed files.
- PR #985 is open/mergeable and carries the candidate's exact `rusty-source-ci.yml` and `deploy-live-release.yml` to `main` (two workflow files only). No successful PR check run is visible, so do not merge it yet. Candidate/main workflow parity remains incomplete until this sync is validated and merged.
- Production remains Worker v331 at 100%, Cron `15,45 * * * *`, with no active production Workflow resource or binding. No deployment, restart, Cron edit, Workflow registration, D1/KV mutation, secret change, manual heartbeat, public Moltbook action/retry, Firecrawl capture, paid service or Barry Onions change.


## 2026-12-22 14:01 UTC — Source CI zero-job failure rechecked

- Candidate PR #971 exact current head: `120eaecfd8ce9fb0a6f508cf4505afa9126aada6`; draft/open/unmerged. Last ancestry comparison against `rusty-production-release-20261211`: 71 commits ahead, 0 behind, 89 changed files. The candidate remains a large release branch delta; no blind merge/rebase.
- On exact candidate SHA `cf06cced113f56a275f3cc7a6a06d9cef4023958`, first-pass writing, offline verification, and offline CPU profile succeeded; Fast PR feedback was cancelled. Source CI is not present as a successful run on this SHA. The previous fast feedback success from another SHA is not transferable.
- PR #987 (`sync/rusty-source-ci-two-stage-gate-20261222`) is open/mergeable and changes only Source CI plus its release regression tests. Its head was updated to `0aecad8d57b7f5cfbf3bbb85f4d0ab564b95bf3c` to explicitly include the sync branch in Source CI's push branch filter. This produced run `51075997361`, which concluded failure with zero jobs, zero check runs, and no retrievable job logs. The earlier run `51074593895` had the same zero-job signature. Therefore the branch filter omission was not the sole cause. Do not infer a test-level cause or a pass; investigate workflow parsing/dispatch/run-level failure with better diagnostics.
- Candidate Source CI workflow and PR #987 Source CI workflow are byte-identical at blob SHA `7975d1b7cd924c9fa96141a7d972ce9bec683414` before the sync-only branch-filter change; current sync branch has the added exact push branch. The workflow is enabled according to GitHub's workflow metadata. The run's job endpoint and check-runs endpoint both report zero. No successful PR event run is visible.
- PR #985 remains closed unmerged. PR #987 is the sole Source CI policy sync; do not merge without successful exact-head CI and test evidence.
- Current candidate release workflow includes final live binding read-back assertions for both secret-text binding names `MOLTBOOK_API_KEY` and `POSTHOG_PROJECT_API_KEY` (values never read). The two-stage design still stages and verifies legacy-safe Worker, registers/read-backs Workflow, then promotes the Workflow-enabled candidate after safe natural-Cron gaps; post-activation CPU acceptance must use a genuine natural Workflow heartbeat.
- Outstanding gates remain: a diagnosable and successful exact-head Source CI run; all five exact-head checks; fresh offline artifact proof; bounded release ancestry review; fresh Cloudflare Free account-wide + D1 reserve gate; post-activation natural Workflow CPU <=10ms/step; rendered green Verified badge for each public action; separate observer-acknowledgement approval. Historical `RST-RUN-001` remains unreconstructable/unverified.
- Production remains unchanged: last verified Worker v331 at 100%, Cron `15,45 * * * *`, no production Workflow binding/resource. No deploy, Worker restart, Cron edit, Workflow registration, D1/KV write, secret change, manual heartbeat, public Moltbook action/retry, Firecrawl capture, paid service, or Barry Onions change.


## 2026-12-22 14:05 UTC — exact candidate checks green except Source CI

- Candidate PR #971 current code-bearing head before this documentation checkpoint: `fd4418c68c9f25e43a45d56014380d6f00937138`; draft/open/unmerged. Last ancestry comparison against `rusty-production-release-20261211`: 77 commits ahead, 0 behind, 89 files. This is still a large release delta; no blind merge/rebase.
- On exact SHA `fd4418c68c9f25e43a45d56014380d6f00937138`, four PR checks passed: Fast PR feedback (2,144 tests, 0 failures; run `51076884515`), Offline verification (`51076884507`), First-pass writing (`51076884632`), and offline CPU profile (`51076884602`). The fast-feedback log explicitly confirms `tests/release-workflow-staging.test.mjs` passed its Ruby YAML parse test for both Source CI and live release workflow files. The offline CPU profile remains an offline Node microbenchmark only, not Cloudflare production CPU evidence.
- Source CI run `51076862353` for the same candidate SHA was created on push and concluded failure with zero jobs, zero check runs, and no job logs. This is not a failing test assertion and not a pass. Since the fast-feedback test parsed both workflow YAML files successfully, malformed YAML is not supported as the cause. Exact trigger/dispatch or run-level cause remains unresolved.
- Added the exact candidate branch to the candidate Source CI push filter (commit `fd4418c...`). The same branch pattern is now included in the proposed main-branch sync. The zero-job Source CI failure persists, so this edit alone has not resolved it. PR #987 (`sync/rusty-source-ci-two-stage-gate-20261222`) remains open; latest head at this checkpoint: `c98dd2dc153304be6ab4e5dca6b4ea7fda0b2e32`; GitHub currently reports it mergeable/clean. It carries only the Source CI workflow and its release regression test. Do not merge without the required exact-head validation evidence.
- PR #985 remains closed unmerged. PR #971 remains open/unmerged. Candidate and sync branch checks must be refreshed after the documentation commits below; the four PASS results above apply only to `fd4418c...`.
- Final candidate deployment read-back still checks the presence/type/name of both `MOLTBOOK_API_KEY` and `POSTHOG_PROJECT_API_KEY` secret-text bindings without reading values. Two-stage deployment remains legacy-safe Worker first, Workflow registration/readback second, Workflow-enabled candidate promotion last, with natural Cron safety gaps and genuine post-promotion Workflow CPU evidence.
- Remaining holds: successful Source CI on exact candidate; all five checks on one exact SHA; fresh exact-SHA offline proof/artifact; bounded ancestry/release review; fresh Cloudflare Free account-wide + D1 reserve gate; post-activation natural Workflow CPU <=10ms/step; green rendered Verified badge for each public action; separate observer-acknowledgement approval. Historical `RST-RUN-001` remains unreconstructable/unverified.
- Production remains unchanged: last verified Worker v331 at 100%, Cron `15,45 * * * *`, no production Workflow binding/resource. No deployment, Worker restart, Cron edit, Workflow registration, D1/KV write, secret change, manual heartbeat, public Moltbook action/retry, Firecrawl capture, paid service, or Barry Onions change occurred.


## 2026-12-22 14:10 UTC — Source CI parity and candidate validation checkpoint

- PR #989 merged to `main` as `7758bb5ebdabaa40e0e62a2384fa21b2f2cce3c0`; the two-stage Source CI validator is now on the default branch. No Source CI run was emitted for that merge or the release PR, so Source CI remains OUTSTANDING, not PASS. GitHub connector has no workflow-dispatch action; Browser Use dispatch was unavailable because its project has insufficient credits. No paid credits/upgrade requested.
- PR #971 remains open against `rusty-production-release-20261211`. At checkpoint head `5df17a93e0fa3e9768517d3dc009740ee4080bc0`: 86 commits ahead / 0 behind, 89 changed files, mergeable=true. Delta from code-tested SHA `54ebd56004c96da03fb4a6605ae0844fe77a0702` is one comment-only edit in Source CI; no runtime source/config changed.
- Four non-Source-CI workflows were launched on code-equivalent SHA `54ebd56...`: offline verification and first-pass writing passed; offline CPU profile and fast PR feedback were still running at 14:10 UTC. Earlier SHA `5367472310f25d05cdb3ec3f7f51824d0db897ea` passed all four, with 2,144 fast-feedback tests and zero failures. Do not claim all checks green on latest head.
- Offline profile on `5367472...`: writing-quality 0.0539→0.0178 ms/call (67.0% lower, exact result equality); modern London-time 13.758→5.363ms for 1,825 conversions (61.0% lower, exact equality). Isolated Node/V8 only; not Cloudflare CPU evidence and not proof that production Cron CPU is fixed.
- Validation-only PR #990 (387-file, non-mergeable) was closed; it did not produce Source CI and was not merged. Main parity: deploy-live, isolated deploys and CPU profile workflow match candidate; PR #988 merged stage/live Wrangler configs, two-stage deploy workflow and regression tests; PR #989 merged Source CI validator.
- Last confirmed Cloudflare snapshot (13:38 UTC): Worker v331 at 100%, Cron `15,45 * * * *`, no Workflow resource/binding. Not a fresh 14:10 quota read. Production untouched during this checkpoint.
- No deployment, Worker traffic/Cron change, D1/KV migration, secret change, manual heartbeat/restart, Moltbook action, Firecrawl use, paid service, or Barry Onions change.
- Remaining gates: Source CI result on candidate; complete in-progress checks on code-equivalent SHA; full 89-file review; fresh account-wide Cloudflare Free/D1 reserve preflight; staged Workflow registration and rollback proof; natural post-activation CPU <=10ms/step; public rendered green Verified badge per action; separate approval for observer acknowledgement secret/D1 write; historical `RST-RUN-001` remains unreconstructed. No production release until every gate is satisfied.


## 2026-12-22 14:12 UTC — Source CI remains no-job; all four candidate PR checks green

- Candidate PR #971 exact checked head: `ec195e2a3ba1cf1b3b6b2a154d25c773e7a0d1f4`; draft/open/unmerged. Comparison to `rusty-production-release-20261211`: 89 commits ahead, 0 behind, 89 changed files. The 89-file release delta still requires bounded review; do not merge/rebase blindly.
- All four candidate PR checks passed on exact SHA `ec195e2...`: First-pass writing `51078584339`; Offline verification `51078583900`; Fast PR feedback `51078583977`; Offline CPU profile `51078584259`. Fast feedback reports 2,144 tests and zero failures, including the Ruby YAML parser test confirming both Source CI and live release workflow YAML are valid. Offline CPU profile remains Node/V8-only and does not prove Cloudflare CPU compliance.
- PR #989 merged the two-stage Source CI validator to `main` (merge commit `7758bb5ebdabaa40e0e62a2384fa21b2f2cce3c0`; PR head `ab503356b1210306cf3a3809213587b8c27e5a84`). PR #988 also merged the stage/live Wrangler configs, two-stage release workflow and regression tests (confirm merged state before future changes). Candidate Source CI file is now byte-identical to main at blob SHA `54a135d11d8a575064f4800cd81cb014381771ef`.
- Source CI still has no job-level result. Push run `51078556723` on exact candidate SHA `ec195e2...` concluded failure with zero jobs. A separate exact-tree CI alias branch matching main's existing `rusty-one-release-candidate-*` push pattern, with a harmless test-file-only trigger commit, also produced Source CI run `51078744665` with zero jobs. This rules out the candidate branch-name mismatch as the only cause; no job logs/check runs are exposed. Do not call this a test failure or PASS. The root cause remains a GitHub workflow dispatch/run-level issue and is unresolved.
- The current exact candidate head's four successful PR checks are complete. The fifth Source CI gate remains OUTSTANDING. No merge or production release until Source CI is successfully executed and the rest of the release gates are met.
- PR #987 remains open/unmerged unless separately confirmed otherwise; PR #985 closed unmerged. PR #971 remains open/unmerged. Main/candidate Source CI parity is restored; candidate two-stage release workflow and exact-secret-name read-back remain in place.
- Remaining holds: Source CI with real job evidence; full 89-file release review and bounded ancestry; fresh account-wide Cloudflare Free + D1 reserve preflight; staged Workflow registration/rollback proof; genuine post-activation Workflow heartbeat with CPU <=10ms/step; rendered green Verified badge per public action; separate observer-acknowledgement approval; historical `RST-RUN-001` remains unreconstructable/unverified.
- Production remains unchanged: last verified Worker v331 at 100%, Cron `15,45 * * * *`, no production Workflow binding/resource. No deployment, Worker restart, Cron edit, Workflow registration, D1/KV write, secret change, manual heartbeat, public Moltbook action/retry, Firecrawl capture, paid service, or Barry Onions change occurred.


## 2026-12-22 14:17 UTC — account-wide Free-reserve tests and exact candidate checks

- PR #971 exact head at checkpoint: `ac883d9db6976c56a8ed307253a62b2d9dc28ca3`; 94 commits ahead / 0 behind `rusty-production-release-20261211`, 90 changed files, mergeable=true.
- Added `tests/unit/cloudflare-free-reserve.test.js` for account-wide Free reserve acceptance, owner-confirmed Standard-as-Free, Workers AI/requests ceilings, and post-activation Workflow CPU separation. First run caught a test-only headroom assertion error (planned daily headroom 840 vs projected remaining-today headroom 240); corrected without changing runtime code.
- Exact SHA `ac883d9...`: four completed green workflows — Fast PR feedback, Offline verification, First-pass writing, Offline CPU profile. Fast lane: 2,149 tests, 2,149 pass, 0 fail. New tests all pass. Source CI still has no emitted run; status remains OUTSTANDING, never PASS.
- Offline CPU profile: 38 profiles. Writing-quality baseline 0.0793ms/call vs candidate 0.0252ms/call (68.2% lower, exact result equality); modern London-time 17.858ms vs 7.743ms per 1,825 conversions (56.6% lower, exact equality). Node/V8 offline only; not Cloudflare production CPU proof.
- Account-wide Free evaluator in `scripts/verify-rusty-d1-free-reserve.mjs` checks AI neurons, Worker requests, D1 limits/storage/database count, legacy Cron CPU baseline, post-activation Workflow RPC CPU p95/p99.9, Workflow instance/step projection, and per-instance subrequest reserve. Pre-activation legacy CPU is baseline-only; post-activation requires natural samples.
- No production deploy, Worker traffic/Cron change, D1/KV migration, secret change, manual heartbeat/restart, Moltbook action, Firecrawl use, paid service, or Barry Onions change. Last confirmed Cloudflare snapshot remains v331 at 100%, Cron `15,45 * * * *`, no Workflow resource/binding (13:38 UTC; not freshly read at 14:17).
- Remaining gates: Source CI exact-candidate run; full 90-file diff review; fresh account-wide Cloudflare Free/D1 reserve immediately before release; staged Workflow registration/rollback; natural post-activation CPU <=10ms/step; green public Verified badge per action; separate approval for observer acknowledgement secret/D1 write; historical `RST-RUN-001` remains unreconstructed. No production release until every gate passes.


## 2026-12-22 14:20 UTC — fresh read-only Cloudflare snapshot

- Exact candidate head at checkpoint `641a3cabd2f6f9e00dacfb31c13a4d731005fe1e`: 97 commits ahead / 0 behind, 90 files changed, mergeable=true. Four exact-SHA workflows all green; Fast PR feedback 2,149/2,149 tests, zero failures. All five controlled workflow files byte-for-byte match `main`. Source CI did not emit a run and remains OUTSTANDING.
- Fresh Cloudflare GET-only read at 14:17:21 UTC: Worker v331/version `9afebf6d-2c5c-41b1-b0df-b7020212c747` remains 100%; usage model `standard` (owner-confirmed Free label); no active Rusty Workflow resource/binding; only deleted diagnostics Workflow remains. Existing secret bindings still present without values exposed; live test mode false; public actions true. D1 account count 10/10, all DBs read-only.
- Account usage: AI 1,866.31 / 6,821 protected working limit; Worker requests 58 / 75,000; D1 rows read 1,212,746 / 3,750,000; rows written 14,982 / 75,000; account D1 storage 111,464,448 bytes / 3.75GB working limit; largest DB 97,824,768 bytes / 375MB working limit.
- 48-hour Cron baseline: 96 successful natural :15/:45 samples; median 595.092ms, p95 1,307.176ms, max 2,041.380ms. Twelve invocation groups, zero errors, all `cron`; no Workflow RPC groups yet. This remains legacy baseline-only and is not post-activation CPU compliance; after activation require natural Workflow RPC evidence below 5ms p95 / 10ms p99.9 hard limit.
- No production deploy, Worker traffic/Cron change, Workflow resource/binding, D1/KV mutation, secret change, heartbeat/restart, Moltbook public action, Firecrawl use, paid service or Barry Onions change.
- Open gates: exact-candidate Source CI run; full 90-file diff review; staged Workflow rollout/rollback; natural post-activation CPU; green public Verified badge per action; separate approval for observer acknowledgement secret/D1 write; historical `RST-RUN-001` root cause. No production release until all gates pass.


## 2026-12-22 — exact candidate validation after direct Workflow CPU fixture correction

- Exact candidate SHA: `f60b1bf32c6d4d2d5ee41cbd1d41e3e376bc8864`; PR #971 remains draft/open/unmerged. Comparison with `rusty-production-release-20261211`: 113 commits ahead, 0 behind, 90 files changed; mergeable=true.
- Four exact-SHA CI lanes passed: Fast PR feedback (2,155/2,155, zero failures); Offline verification; First-pass writing regression (104/104); offline CPU profile (38 profiles).
- Offline CPU profile equality passed. Text-scoring median: 0.0739ms baseline / 0.0248ms candidate (66.4% reduction). London-time conversion: 17.452ms / 7.299ms per 1,825 conversions (58.2% reduction). Offline only; not production CPU proof.
- Latest CI correction was test-only: the GraphQL fixture now models 45 direct `STEP_SUCCESS` events per natural :15/:45 heartbeat, deterministic instance IDs, unsampled CPU data and missing-slot rejection. Production runtime code was not changed by this correction.
- Source CI has no exact-SHA run and remains OUTSTANDING. Full 90-file review remains open. Do not mark fully validated, ready-to-merge, or deployable.
- Production remains Worker v331 at 100% traffic; Cron `15,45 * * * *`; no active Rusty Workflow resource/binding. No production mutation or deploy.
- Release blockers: exact-SHA Source CI; complete diff review; fresh account-wide Free reserve; controlled staged Workflow registration/rollback; natural post-activation Workflow CPU p95 <5ms and max <10ms; rendered green Verified badge per public action; observer bridge approval; historic `RST-RUN-001` cause remains unproven.


## 2026-12-22 14:42 UTC — exact candidate validation and direct Workflow CPU gate checkpoint

- PR #971 exact head at checkpoint: `f60b1bf32c6d4d2d5ee41cbd1d41e3e376bc8864`; 113 commits ahead / 0 behind the dedicated production release branch; 90 changed files; mergeable=true; draft/open/unmerged.
- Four completed workflows on this exact SHA passed: Fast PR feedback (2,155 tests, 2,155 pass, 0 fail), Offline verification, First-pass writing regression, Offline CPU profile. Source CI did not emit a run for PR #971 and remains OUTSTANDING, not PASS. Connector has no workflow-dispatch action; temporary matching push-validation branch produced no run. No PR-ready, merge or deploy action taken.
- Direct Workflow CPU gate now uses Cloudflare GraphQL `workflowsAdaptive` `STEP_SUCCESS` records; it no longer treats Worker RPC event labels as per-step CPU evidence. Requires unsampled `sampleInterval=1` records for every expected natural :15/:45 instance, p95 below 5ms and max below 10ms. Worker invocation CPU is supplementary diagnostics. Cloudflare account schema was read-only introspected; `cpuTime` is described in milliseconds. Production has no active Rusty Workflow, so no post-activation CPU proof exists.
- Fixture regression was corrected after 22 failures due to missing step analytics; one stale helper reference was removed; a concurrent intermediate fixture edit briefly had a syntax error and was corrected. Exact final SHA passes all 2,155 fast-feedback tests.
- Exact SHA offline CPU profile (38 profiles): writing-quality 0.0739→0.0248ms/call (66.4% lower, exact result equality); modern London-time 17.452→7.299ms per 1,825 conversions (58.2% lower, exact equality). Offline Node/V8 only, not Cloudflare production CPU evidence or proof historical Cron overruns are fixed.
- Freshest read-only Cloudflare snapshot (14:17:21 UTC): Worker v331/version `9afebf6d-2c5c-41b1-b0df-b7020212c747` at 100%; Cron `15,45 * * * *`; usage model `standard` (owner-confirmed Free); no Rusty Workflow resource/binding; D1 10/10 databases. Account daily usage: Workers AI 1,866.31 / 6,821 protected ceiling; Worker requests 58 / 75,000; D1 reads 1,212,746 / 3,750,000; writes 14,982 / 75,000; storage 111,464,448 bytes / 3.75GB protected; largest DB 97,824,768 bytes / 375MB. No new database can be added at 10/10.
- Legacy Cron baseline: 96/96 natural slots successful; median 595.092ms, p95 1,307.176ms, max 2,041.380ms. Pre-activation baseline only; not new Workflow CPU acceptance.
- Automated added-line scan across the 90-file PR found no production secret literal, private-message endpoint, D1 schema mutation/migration command, paid-tier activation, non-Gemma model switch, or Barry Onions code change. Matches were documentation describing exclusions, local fake test credentials and static CI guard strings. Full manual 90-file review remains incomplete.
- No production deployment, Worker traffic/Cron change, Workflow registration, D1/KV mutation, migration, secret change, manual heartbeat/restart, Moltbook write, Firecrawl capture, paid service or Barry Onions change.
- Remaining gates: Source CI exact-candidate run; complete manual 90-file review; fresh account-wide Cloudflare Free/D1 reserve immediately before release; staged Workflow registration and exact rollback; natural post-activation per-step CPU evidence; rendered green Verified badge for each public action; separate approval for observer acknowledgement secret/D1 write; historical `RST-RUN-001` root cause remains unreconstructed. Do not release until every gate passes.


## 2026-12-22 14:45 UTC — latest-head checks green; effective CPU-limit discrepancy is a release hold

- PR #971 latest head at checkpoint: `56b416b8641107a5dc2193e71441614678e6d1b7`; 119 commits ahead / 0 behind production release branch; 90 files changed; mergeable=true; draft/open/unmerged. Runtime code is unchanged from code-tested `f60b1bf...`; only release documentation changed after that code SHA.
- All four available workflows passed on exact latest head `56b416b...`: Fast PR feedback 2,155/2,155 tests (zero failures), Offline verification, First-pass writing, Offline CPU profile. Latest exact-head offline profile: writing-quality 0.0711→0.0252ms/call (64.6% lower, exact equality); modern London-time 14.821→6.132ms per 1,825 conversions (58.6% lower, exact equality). Offline Node/V8 only, not Cloudflare CPU proof.
- Source CI still has no emitted run for PR #971 and remains OUTSTANDING, not PASS. No PR-ready, merge or deploy action taken.
- Read-only Cloudflare API account `type=standard` matches owner-confirmed Standard=Free mapping. Worker settings also report `usage_model=standard`. Billing profile endpoint returned 403 because the connected API scope is not authorised; no billing data was obtained and no billing scope/plan change was requested.
- New CPU discrepancy: recent successful scheduled invocations report raw CPU 514,143–1,292,761 microseconds (0.514–1.293 seconds), with one request per analytics group and status success. Published Cloudflare Free Cron limit is 10ms; these observations are 51–129x that threshold. Effective plan/limit or metric aggregation semantics cannot yet be independently reconciled with current connector permissions. Continue to honour owner-confirmed Standard=Free; do not assume Paid, change billing, or relax the 10ms post-activation gate. Hold release until the discrepancy is confirmed from an authorised source or the analytics semantics are proven.
- Candidate records legacy Cron CPU as baseline-only before Workflow activation; post-activation acceptance still requires natural Workflow step CPU p95 below 5ms and max below 10ms. This does not resolve the current legacy CPU/plan discrepancy.
- No production deployment, Worker traffic/Cron change, Workflow registration, D1/KV mutation, migration, secret change, manual heartbeat/restart, Moltbook write, Firecrawl capture, paid service or Barry Onions change.
- Remaining gates: exact Source CI run; full manual 90-file review; reconcile effective Free Cron CPU limit vs successful 0.5–1.3s raw CPU metrics; fresh account-wide Free/D1 reserve immediately before release; staged Workflow registration and exact rollback; natural post-activation step CPU proof; rendered green Verified badge for each public action; separate approval for observer acknowledgement secret/D1 write; historical `RST-RUN-001` root cause remains unreconstructed. Do not release until all gates pass.


## 2026-12-22 — Cloudflare Workflow per-step CPU evidence remains unproven

- A fresh read-only GraphQL query against the user's actual Cloudflare account over the available 30-day window returned 26 `workflowsAdaptive` records for the retained Rusty diagnostics Workflow. Every record was one of `WORKFLOW_START`, `WORKFLOW_RUNNING`, or `WORKFLOW_SUCCESS`; no `STEP_START` / `STEP_SUCCESS` / `STEP_FAILURE` records were present.
- A direct filtered query for `eventType: STEP_SUCCESS` returned a GraphQL execution error (`unable to execute query, please try again later`) rather than usable per-step samples. The corresponding account schema introspection also did not expose the documented `stepName` dimension on `workflowsAdaptiveGroups`, despite Cloudflare's current public docs listing step-level status labels and dimensions.
- Existing `WORKFLOW_RUNNING` CPU fields (e.g. 886ms / 843ms in historic diagnostic instances) are not demonstrated to be per-step maxima. Workflow-level totals or averages divided by stepCount cannot prove that every step stayed below the 10ms Free invocation CPU limit. Do not treat them as per-step evidence.
- Cloudflare's public Workflows documentation lists `STEP_START`, `STEP_SUCCESS`, and `STEP_FAILURE` as supported event types, but actual account data has not demonstrated that these events are available for this Worker. The candidate's current post-activation verifier requires direct `STEP_SUCCESS` events and fails closed if they are missing; that query path is not yet validated against real Rusty Workflow executions.
- **Release hold:** do not promote the Workflow-enabled candidate or rely on a post-promotion rollback as a way to discover whether the metrics exist. No production deployment should be used to test this unknown. First establish a supported, accurate, per-step CPU evidence source and validate its query semantics from Cloudflare documentation/schema or existing legitimate data without triggering a heartbeat.
- The candidate's four automated lanes remain green on the current documented code state, but Source CI exact-SHA remains OUTSTANDING; full 90-file review remains open. Offline benchmarks are not production CPU evidence.
- Production remains Worker v331 at 100%, Cron `15,45 * * * *`, no active Rusty Workflow resource/binding. No deployment, Workflow registration, synthetic execution, heartbeat, D1/KV mutation, secret change, public Moltbook action, Firecrawl capture or paid service was performed for this investigation.


## 2026-12-22 — exact-SHA Source CI run found but failed without job records

- Correction to earlier status: an exact-head Source CI run is present for `f2baea047673afdedc6f8a874346eadb3b7cd76b`: run `51087285747`, event `push`, conclusion `failure`. The earlier statement that no exact-SHA run existed was incomplete because the first workflow query inspected only `pull_request` runs.
- GitHub's run-jobs endpoint returned an empty job list for run `51087285747`; there are no artifacts and no job log IDs to inspect. The failure cause is therefore NOT AVAILABLE; do not guess that it is a test or YAML failure.
- Current PR branch is `candidate/rusty-release-clean-20261222`; the checked-in Source CI push filter names `main`, the two release branches, and `rusty-one-release-candidate-*`, not this candidate branch. The push-run branch provenance needs reconciliation before treating this as a usable exact-candidate validation.
- The four other lanes on exact tip `f2baea0...` remain green: Fast PR feedback 2,155/2,155; First-pass writing 104/104; Offline verification; offline CPU profile (38 profiles). They do not replace Source CI.
- Release hold remains: Source CI must complete successfully for the exact final candidate and the workflow-run provenance must be understood; per-step CPU evidence source remains unproven; full 90-file review remains open. No merge/deploy.


## 2026-12-22 — latest exact-tip checks and repeated Source CI failure

- Exact PR tip at this checkpoint: `8ce029e799f9a65bfab20f08518c1ce8ba403a86`. Four available lanes passed on this exact SHA: Fast PR feedback 2,155/2,155; First-pass writing 104/104; Offline verification; offline CPU profile (38 profiles).
- Latest offline profile: text-scoring median 0.0576ms baseline / 0.0186ms candidate (67.7% reduction), exact result equality; London-time conversion 13.621ms / 5.736ms per 1,825 conversions (57.9% reduction), exact result equality. Isolated offline only; not production CPU proof.
- Source CI push-event run `51088644659` on exact SHA `8ce029e...` failed. GitHub returned zero jobs, no job logs and no artifacts. Earlier run `51087285747` on `f2baea0...` also failed with zero jobs. Exact cause = NOT AVAILABLE. The current candidate branch is not in the checked-in Source CI push-branch filter, so push-run provenance remains unresolved.
- Source CI is a hard release hold. Four green lanes do not replace it. Do not merge/deploy until a successful exact-final-SHA Source CI run is available and its trigger provenance is understood.
- Per-step CPU evidence remains unproven: actual retained Cloudflare Workflow analytics have no STEP_SUCCESS samples; filtered STEP_SUCCESS query errors; schema lacks the documented stepName dimension. Do not use production deployment/rollback as a telemetry experiment.
- Full 90-file review remains open. Production remains Worker v331 at 100%, Cron `15,45 * * * *`, no active Rusty Workflow resource/binding; no production mutation or deployment.


## 2026-12-22 15:03 UTC — exact candidate and Cloudflare evidence

- Exact candidate tip at this checkpoint: `b57f6a43a6265b19819f8cb8aa998be5dddbc559`; PR #971 remains draft/open/unmerged. The branch is 129 commits ahead / 0 behind the dedicated production release branch, with 90 changed files.
- Four exact-SHA checks passed: Fast PR feedback run 51089585426 (2,155/2,155, zero failures); Offline verification run 51089585470; First-pass writing run 51089585424 (104/104, zero failures); offline CPU profile run 51089585389 (38 profiles). Output equality passed. Writing-quality scorer 0.0821→0.0265ms/call (67.7% lower); London-time 18.925→8.246ms per 1,825 conversions (56.4% lower); artifact 17560366077. Offline Node/V8 benchmarks only, not production CPU compliance.
- Source CI run 51089563479 on this exact SHA: event push, conclusion failure, GitHub jobs endpoint total_count=0; no job log/artifact or cause available. Temporary validation PRs #992 and #993 were closed unmerged; neither produced a Source CI job. Source CI remains NOT PASSED; do not infer a test/build result or guess the failure cause.
- Cloudflare read-only production readback at approximately 15:01 UTC: Worker `rusty-moltbook-live` version `9afebf6d-2c5c-41b1-b0df-b7020212c747` at 100%; Cron `15,45 * * * *`; usage_model `standard` (owner-confirmed Free); no production `rusty-research-workflow` resource (HTTP 404 `workflows.api.error.workflow.not_found`); no `RUSTY_RESEARCH_WORKFLOW` binding or `RUSTY_WORKFLOW_REQUIRED` variable. Secret bindings were read only by name/type; values not accessed.
- GraphQL schema correction: raw `AccountWorkflowsAdaptive.cpuTime` exists and is described as milliseconds; `stepCount` counts `step.do` operations in a timestamp interval; `sampleInterval` exists. The actual 30-day Rusty diagnostics Workflow data returned 26 records, exclusively `WORKFLOW_START`, `WORKFLOW_RUNNING`, and `WORKFLOW_SUCCESS`; no `STEP_START`, `STEP_SUCCESS`, or `STEP_FAILURE`. A filtered `STEP_SUCCESS` query returns a GraphQL execution error. Some `WORKFLOW_RUNNING` rows show 405–886ms CPU with stepCount=0; success rows show 49 or 96 steps but cpuTime=0. These are not per-step CPU maxima. `workersInvocationsAdaptive` exposes CPU quantiles in microseconds; `rpc` groups under `__unknown__` correlate with Workflow-level events but cannot be attributed to individual steps. Do not divide workflow CPU by stepCount or use RPC labels as per-step evidence.
- Cloudflare docs confirm Workers Free CPU is 10ms per Cron invocation and each Workflow step is subject to the configured CPU limit: https://developers.cloudflare.com/workers/platform/limits/ ; https://developers.cloudflare.com/workflows/reference/limits/ ; https://developers.cloudflare.com/workflows/reference/pricing/ . Legacy Cron analytics previously showed 514,143–1,292,761 microseconds for successful scheduled invocation buckets, conflicting with the documented Free limit. Honour owner-confirmed Free; do not assume Paid, change billing, or relax limits.
- Release remains BLOCKED: exact-SHA Source CI job/artifact; supported per-step Workflow CPU evidence without a production telemetry experiment; reconcile Free Cron CPU metrics; full 90-file manual review; fresh account-wide Free/D1 reserve; proven staged registration/rollback; rendered green Verified badge for each public action; observer bridge approval; historic `RST-RUN-001` root cause unproven. Do not merge/deploy.
- No production deployment, Workflow registration, traffic/Cron edit, D1/KV write/migration, secret change, manual heartbeat/restart, public Moltbook action, Firecrawl use, paid service, or Barry Onions change.

## 2026-12-22 17:59 UTC — exact candidate validation and fresh Free reserve snapshot

- Candidate code/test checkpoint: `61f4d0bb1b7ef6b8727b39783c16765cc8f93cd0`; PR #971 draft/open/unmerged. All five GitHub Actions workflows passed on this exact SHA: Source CI run 51128415924; Offline verification 51128416031; Fast PR feedback 51128415910; First-pass writing 51128416019; Offline CPU profile 51128415997.
- Source CI full suite: 2,157 passed, zero failed. Exact candidate artifact ID 17577785803; SHA-256 of uploaded artifact ZIP `e8b11c072a1db08f944de906b143fa05c2c21f27d574fc8705001d5fb62e8b7f`. Candidate bundle SHA-256 `fd081f991ad7fc9147c2007477da95b8b6df85afe91572d7b4dfd5524d3908ab`; exact build reproducibility passed; offline proof attached.
- First-pass writing: 104/104 passed. Fast PR feedback and offline verification passed; fast feedback full test count 2,157/2,157. Offline CPU profile: 38 isolated profiles; writing-quality scorer baseline 0.1103→0.0360ms/call (67.3% lower); London-time conversion 28.112→10.336ms per 1,825 conversions (63.2% lower). Exact output equality passed. These are offline Node/V8 component benchmarks, not production Cloudflare CPU proof.
- Two Source CI parity fixes were merged to main through PRs #997 and #998, each with exact-head Source CI success. All five shared release workflow files are now byte-for-byte identical between main and candidate. Regression tests cover literal GitHub Actions expression handling and accurate direct Workflow-step p95/max wording.
- Fresh read-only Cloudflare snapshot at 17:58:44 UTC (daily window from 00:00 UTC): Workers AI 2,100.484 neurons / 6,821 protected working ceiling; Worker requests 81 / 75,000; D1 rows read 1,595,066 / 3,750,000; rows written 17,980 / 75,000; D1 storage 113,704,960 bytes / 3.75GB protected working ceiling; largest database 100,065,280 bytes / 375MB protected working ceiling; database count 10/10 (no additional DB capacity). API returned all expected rows without errors.
- Fresh Worker readback: latest deployment is version `9afebf6d-2c5c-41b1-b0df-b7020212c747` at 100%; Cron remains `15,45 * * * *`. Current settings show no `RUSTY_RESEARCH_WORKFLOW` binding and no Workflow-required variable. Account Workflow inventory contains only the historical `rusty-diagnostics-workflow-20261125`, whose script is deleted and all instance counters are zero; `rusty-research-workflow` returns 404. No production resource has been created or changed.
- Direct Cloudflare Workflows analytics readback (last 30 days) returned 28 raw events for the historical diagnostics Workflow: 9 `WORKFLOW_SUCCESS`, 12 `WORKFLOW_RUNNING`, 7 `WORKFLOW_START`; no `STEP_SUCCESS`, `STEP_START`, or `STEP_FAILURE`. A `workflowsAdaptiveGroups` filter for `STEP_SUCCESS` returned GraphQL execution error. Existing `WORKFLOW_RUNNING` CPU values (405–886ms) have stepCount=0; workflow-level CPU cannot be divided by stepCount to infer per-step CPU. The candidate verifier correctly fails closed without direct step samples. Cloudflare docs list step-level status labels/dimensions, but this account's actual data/schema does not currently demonstrate per-step CPU availability. Do not deploy merely to test this telemetry.
- CPU-plan clarification: Cloudflare documents Free Cron CPU at 10ms and Free Workflow compute at 10ms per step. It also documents that CPU quantiles can exceed the nominal limit without invocation errors because the runtime allows rollover CPU time. Therefore prior high successful-invocation quantiles alone do not prove a Paid plan or a CPU-limit violation; continue to use successful outcome/error evidence and the candidate's post-activation strict p95/max gate. This does not resolve per-step telemetry availability.
- Worker settings API reports `usage_model=standard`; billing profile and account subscriptions endpoints return 403 for this connection. Cloudflare's current public pricing docs associate the Standard usage model with Workers Paid, while the owner has confirmed the account is Free. Treat Free as the hard policy; do not infer a Paid upgrade, change billing, or proceed on this unresolved API/documentation mismatch. Billing classification remains a release blocker until independently reconciled through authorised read-only evidence.
- Remaining release blockers: full manual review of all 91 changed files; reliable per-step CPU evidence/query semantics without a production telemetry experiment; reconcile Worker-level `usage_model=standard` with owner-confirmed Free; prove staged Workflow registration and exact rollback; rendered green Verified badge evidence for each public action; observer acknowledgement bridge remains separate pending secret/D1-write approval; historical `RST-RUN-001` remains unreconstructed and unverified.
- No production deployment, Worker/Cron/Workflow mutation, manual heartbeat/watchdog/restart, synthetic activity, public Moltbook write/retry, Firecrawl capture, D1/KV write/migration, secret change, paid service, billing change, or Barry Onions change.

## 2026-12-22 18:02 UTC — final exact-head validation after telemetry guard

- Current validated code/test SHA: `f5b862fc928da37fa3d9a75616df91bc32572140`. PR #971 remains draft/open/unmerged. Branch comparison: 147 commits ahead, 0 behind, 91 changed files versus `rusty-production-release-20261211`.
- All five required workflows passed on this exact SHA: Source CI `51130140055`; Offline verification `51130139942`; Fast PR feedback `51130139965`; First-pass writing `51130139976`; Offline CPU profile `51130139953`.
- Source CI: 2,158 tests passed, zero failed. Exact candidate artifact ID `17575949490`, SHA-256 digest `b8625d49197942dd5823f2380db84008ca49b18ca522e415fd42b24f372466c2`. Exact-SHA offline proof included: arithmetic/post benchmarks 10/10 each, comment and notification-reply draft checks 100/100 each, zero Cloudflare resource use.
- Fast PR feedback: 2,158 passed, zero failed. First-pass writing: 104 passed, zero failed. Offline verification passed. CPU profile: 38 isolated profiles passed; writing-quality scorer baseline 0.0994→0.0353ms/call (64.5% lower); London-time conversion 21.622→9.080ms per 1,825 conversions (58.0% lower); exact output equality passed. Offline CPU artifact ID `17577746059`. These are isolated component benchmarks, not live Cloudflare CPU proof.
- Added regression test to reject Workflow-level `WORKFLOW_SUCCESS`/`WORKFLOW_RUNNING` records with nonzero `stepCount` as if they were per-step CPU samples. Source CI confirms 2,158/2,158 after this test.
- Latest fresh Free reserve snapshot remains 17:58:44 UTC: Workers AI 2,100.484 / 6,821; Worker requests 81 / 75,000; D1 rows read 1,595,066 / 3,750,000; rows written 17,980 / 75,000; storage 113,704,960 / 3.75GB; largest database 100,065,280 / 375MB; databases 10/10. No quota errors; no new database capacity.
- Latest read-only production state: Worker deployment version `9afebf6d-2c5c-41b1-b0df-b7020212c747` at 100%; Cron `15,45 * * * *`; only historical diagnostics Workflow exists, its script is deleted and instance counters are zero; `rusty-research-workflow` is 404. Production unchanged.
- Direct Workflow CPU telemetry remains unavailable: 28 historical raw records were only workflow-level (9 success, 12 running, 7 start); no `STEP_SUCCESS` rows. Grouped query filtered to `STEP_SUCCESS` returned GraphQL execution error. Candidate gate fails closed. New regression test ensures workflow-level CPU and stepCount cannot be substituted for per-step evidence. Do not deploy to discover whether this telemetry becomes available.
- Cloudflare's docs state Free Cron CPU and Workflow step CPU limits are 10ms, and explain that high invocation CPU quantiles can exceed the configured limit without errors due to isolate rollover CPU time. Treat old successful invocation quantiles as supplementary, not proof of a paid plan or a hard CPU violation. The post-activation candidate gate still requires measured Cron launcher p95 below 5ms/max below 10ms and direct Workflow-step p95 below 5ms/max below 10ms.
- Worker settings API reports `usage_model=standard`; billing profile/subscriptions endpoints are 403 to this connection. Public Cloudflare pricing docs associate Standard usage model with Workers Paid, while the owner confirms the account is Free. Do not infer a paid upgrade or change billing; this remains an unresolved release blocker until reconciled through authorised read-only evidence.
- Remaining blockers: full manual review of all 91 changed files; direct per-step CPU analytics availability and reliable evidence path; reconcile Worker-level usage-model field with Free-only policy; prove staged Workflow registration and exact rollback; rendered green Verified badge for each public action; observer acknowledgement bridge remains separate pending secret/D1-write approval; historical `RST-RUN-001` remains unreconstructed/unverified.
- No production deploy, Worker/Cron/Workflow mutation, heartbeat/watchdog/restart, synthetic activity, Moltbook public write/retry, Firecrawl capture, D1/KV write/migration, secret or billing change, paid service, or Barry Onions change.


## 2026-12-22T18:50:30.970Z — exact candidate validation restored; release path clarified

- Exact code/test SHA: `e8811c2ae705764228a7ff913dad12fa16d201b8`. PR #971 remains draft/open/unmerged on `candidate/rusty-release-clean-20261222`; comparison with `rusty-production-release-20261211`: 192 commits ahead, 0 behind, 92 changed files. This broad diff still requires final review; do not merge blindly.
- All five required workflows passed on that exact SHA: Source CI run 51140561204 (2,167 tests passed, 0 failed; exact candidate artifact ID 17581592613; uploaded ZIP SHA-256 `27a6f811da759cbee590799de119a1e5f8624de8d9ed5944ed76219857421516`); Fast PR feedback run 51140561209 (2,167 passed, 0 failed); Offline verification run 51140561228; First-pass writing run 51140561154 (104 passed, 0 failed); Offline CPU profile run 51140561159 (38 isolated profiles; matched writing-quality scorer 0.0775→0.0259 ms/call, 66.5% lower; London-time conversion 17.672→7.157 ms per 1,825 conversions, 59.5% lower; exact output equality passed).
- The prior three-test failure was a fixture-construction defect: three tests called `buildWorkflowStepEvents({})` without a time window, so the fixture returned no natural heartbeat events. The test file now supplies explicit natural :15/:45 slots and activation timestamps. No runtime CPU guard was weakened. Source CI reran the full suite and produced a fresh immutable artifact on the corrected SHA.
- **Release approach:** absence of historical `STEP_SUCCESS` samples is not itself a reason to block pre-deployment, because the new production Workflow has never been activated and therefore has no Rusty step history. The controlled release workflow stages the legacy-safe version, registers the resource, promotes the exact Workflow-enabled candidate, waits only for a genuine naturally scheduled :15/:45 heartbeat, and then checks direct per-step CPU evidence. No synthetic trigger is sent. If the natural instance fails, required CPU evidence is absent/incomplete, or the strict 5 ms p95 / 10 ms maximum checks fail, the release job restores the exact previous Worker version and only removes a newly created Workflow resource after confirming zero instances. This is the safe route to obtain the first real measurement; do not weaken the post-activation gate.
- Offline CPU figures are component benchmarks only, not Cloudflare production CPU proof. Production CPU improvement remains NOT VERIFIED until natural post-release evidence is collected.
- Last previously recorded production readback (approximately 15:01 UTC): Worker v331/version `9afebf6d-2c5c-41b1-b0df-b7020212c747` at 100%; Cron `15,45 * * * *`; no active `rusty-research-workflow` resource or binding. No production mutation has been made in this checkpoint; a fresh pre-release readback and account-wide Free/D1 reserve snapshot are still required immediately before release.
- Remaining release gates: complete review of the 92-file diff; fresh Free/D1 reserve; confirm current exact release workflow and rollback cleanup logic; release only through the controlled owner-merged production branch workflow; then verify first genuine Workflow instance, per-step CPU, natural Cron launcher CPU, and rendered green Verified badge for every public action. Observer acknowledgement bridge remains separate pending explicit secret/D1-write approval. Historical `RST-RUN-001` remains unreconstructed and unverified.
- £0 / Cloudflare Free only; Gemma 4 26B remains Rusty's AI brain. No manual heartbeat, synthetic activity, challenge replay, public Moltbook retry, D1/KV write or migration, secret/billing change, Firecrawl capture, paid service, or Barry Onions change.


## 2026-12-22T18:52:17.692Z — fresh read-only Cloudflare production and Free reserve snapshot

- Production Worker deployment: `rusty-moltbook-live`, active version `9afebf6d-2c5c-41b1-b0df-b7020212c747` at 100%; deployment ID `490e670a-1ba8-403d-9865-57a42c7a826b`. Cron remains exactly `15,45 * * * *`.
- Production settings readback confirms D1 binding `DB` still points to `rusty-balls-v1-live`, AI binding remains present, public actions remain enabled, live test mode remains false, and the existing PostHog/Moltbook secrets are present by binding name only (no secret values read). No `RUSTY_RESEARCH_WORKFLOW` binding or `RUSTY_WORKFLOW_REQUIRED` setting exists.
- Workflow inventory: one historical deleted diagnostics Workflow only; `rusty-research-workflow` returns HTTP 404 `workflows.api.error.workflow.not_found`. No Workflow has been registered by this candidate.
- Account-wide usage for 00:00–18:52 UTC: Workers AI 2,133.7009 neurons / 6,821 protected working ceiling; Worker requests 85 / 75,000; D1 rows read 1,661,862 / 3,750,000; D1 rows written 18,626 / 75,000. D1 inventory is 10/10 databases (no spare database slot); the live Rusty D1 size is 100,327,424 bytes. No D1 writes or migrations were performed by this readback.
- Cloudflare Worker settings still display `usage_model=standard`; this is a Worker-level compatibility setting, not proof of account subscription. Owner-confirmed account policy remains Free only; no paid upgrade, billing change or assumption of Paid is made.
- This is a read-only snapshot. Production remains unchanged. It is current enough for engineering review, but the controlled release must refresh the same reserve and resource checks immediately before staging/promotion.


## 2026-12-22T18:54:59.423Z — targeted CPU Workflow and public-action safety review

Reviewed the critical runtime path in `workflow-envelope.js`, `scheduled-handler.js`, `research-workflow-instance.js`, `research-workflow-coordinator.js`, `notification-workflow-coordinator.js`, `heartbeat-engine.js`, `d1-heartbeat-repository.js`, and the production/stage Wrangler configs.

- Workflow work is split into durable one-unit `step.do` operations. The heartbeat envelope caps at 45 total steps (43 work steps plus initialization/final report), reserves one of 50 per-instance subrequests (49 planned), sets Workflow step retries to zero, limits public writes to 3 per heartbeat, and enforces at least 21 seconds between public writes.
- The scheduler derives a deterministic ID from the natural :15/:45 UTC slot. A duplicate create is reconciled by fetching the existing instance; it does not create a second ID or replay the work. With `RUSTY_WORKFLOW_REQUIRED=true`, a missing binding fails closed rather than falling back silently.
- Public submission has a durable D1 start marker and receipt. An already-started submission is treated as unknown and may only proceed to GET-only readback; it cannot issue a second POST. Readback still distinguishes visible-unverified from verified and requires verified status for comments/replies.
- Notification page processing defers cursor commit until the page is fully processed and all selected post/reply work is clear. An unclassified item, incomplete work, missing next cursor or failed checkpoint retains the prior cursor; no cursor advance over failed work.
- New submission markers use existing `rusty_runtime_records` storage; this PR adds no migration file or new D1 database. Production D1 remains the existing `rusty-balls-v1-live` database.
- Stage config explicitly keeps `RUSTY_WORKFLOW_REQUIRED=false` and has no Workflow binding; production config binds `RUSTY_RESEARCH_WORKFLOW` and sets it true. The controlled release must keep the exact staged-to-promoted sequence and rollback checks intact.
- No blocker found in these reviewed invariants. This is a targeted high-risk-path review, **not yet a complete line-by-line review of all 92 changed files**. Keep PR #971 draft until the remaining diff review and final release preflight are complete.



## 2026-12-22T18:57:53.260Z — PR #971 current-head review and offline CPU profile evidence

- Current PR #971 head at review start: `aeb00dc104717a991084f3e5d3ac5f205726b03b`; branch comparison with `rusty-production-release-20261211`: 198 commits ahead, 0 behind, 92 changed files, 33,977 additions and 1,298 deletions. Six commits after the validated code/test SHA `e8811c2ae705764228a7ff913dad12fa16d201b8` are documentation-only, affecting `CHANGELOG.md`, `CURRENT-STATUS.md`, `DECISION-LOG.md`, `DEPLOYMENT-READINESS-CHECKLIST.md`, `RUSTY-COMPLETION-REGISTER.md` and `WORK-RESUME-STATE.md`; no runtime, test or workflow source changed after the validated SHA.
- Exact-SHA validation remains tied to `e8811c2ae705764228a7ff913dad12fa16d201b8`: Source CI run 51140561204 (2,167 tests, zero failures; candidate artifact 17581592613; ZIP SHA-256 `27a6f811da759cbee590799de119a1e5f8624de8d9ed5944ed76219857421516`), Fast PR feedback 51140561209, Offline verification 51140561228, First-pass writing 51140561154 (104/104), Offline CPU profile 51140561159.
- Downloaded offline CPU profile artifact 17580583552 (run 51140561159; ZIP SHA-256 `0565b3e14e94c8b42eb3b641176ba59985e82c780c211b42821898dbc098067a`). Its 38 Node/V8 fake-backed profiles show `runHeartbeat` at 2.2 ms self time in the bounded public-action work-unit test, 1.1 ms in the one-heartbeat fixture, and the coordinator at 2.1 ms in the one-thread-participation test. Full fixture hotspots include writing scorer 12.9 ms, notification sync 8.7 ms and research-cycle function 23.5 ms. These figures are diagnostic offline profiles only, not Cloudflare Workflow step CPU measurements or p95/max compliance evidence.
- The public-action preparation Workflow step calls `runHeartbeat` with `deferResearchToCoordinator`, `deferPublicSubmissionToCoordinator` and `deferPublicReadback` all true, and filters due jobs to public-action kinds. Research, actual public POST and GET-only readback are separate durable steps. This is not the full heartbeat, but the design document's blanket prohibition on any `runHeartbeat` call inside one Workflow step needs an explicit reviewed exception or a refactor; the offline profile does not settle production CPU compliance.
- Static review of the release workflow confirms previous-version capture, unchanged Cron checks, safe reuse of pre-existing Workflow resources, and cleanup restricted to a newly created resource after rollback verification and zero-instance checks. This is static/test evidence, not a production rollback exercise.
- Fresh Cloudflare readback at 2026-12-22T18:57:00.006Z: Worker version `9afebf6d-2c5c-41b1-b0df-b7020212c747` at 100%, deployment `490e670a-1ba8-403d-9865-57a42c7a826b`, Cron `15,45 * * * *`; no Workflow binding or `RUSTY_WORKFLOW_REQUIRED` setting; `rusty-research-workflow` returns 404; inventory contains only the deleted historical diagnostics Workflow; D1 database inventory is 10/10. No production mutation.
- Release remains held for full manual review of the 92-file diff, a reliable direct per-step CPU evidence path, a fresh account-wide Free/D1 reserve immediately before release, and rendered green Verified badge evidence for every public action. Historical `RST-RUN-001` remains unreconstructed; observer acknowledgement remains separate pending its own approval. £0 / Cloudflare Free only; Gemma 4 26B remains the default brain.
- No Worker deployment, Workflow registration, Cron/traffic change, D1/KV write or migration, secret/billing change, manual heartbeat, synthetic activity, public Moltbook write/retry, Firecrawl capture, paid service or unrelated project change.


## 2026-12-22T19:02:17.746Z — Cloudflare CPU rollover documentation verified

- Checked the current official Cloudflare Workers Metrics and Analytics documentation (last updated 2026-12-17): https://developers.cloudflare.com/workers/observability/metrics-and-analytics/. It explicitly states that higher CPU-time quantiles may appear to exceed configured CPU limits without invocation errors because the Workers runtime allows rollover CPU time for requests below the limit.
- This resolves the earlier interpretation gap for successful legacy Cron samples. The historical 514–1,293 ms quantiles remain useful baseline diagnostics, but are not by themselves proof that the Free 10 ms CPU limit was breached. Check invocation outcomes for actual `exceededCpu` / `exceededResources` errors; do not infer Paid, change billing, or relax the Free limit.
- Cloudflare's current Workflows limits documentation (last updated 2026-12-21) confirms 10 ms compute time per Workflow step on Workers Free and that individual Workflow steps are subject to the configured CPU limit: https://developers.cloudflare.com/workflows/reference/limits/.
- The candidate evaluator's separation is therefore appropriate: pre-activation legacy Cron CPU is retained as baseline-only; after activation, it requires complete natural Cron-launcher samples and direct per-step CPU samples from genuine natural Workflow instances. The existing p95 below 5 ms / maximum below 10 ms acceptance targets remain unchanged.
- This removes legacy Cron quantile interpretation as a standalone pre-release blocker. Remaining release holds: complete manual review of the 92-file diff, fresh account-wide Free/D1 reserve immediately before release, and the separately approved rendered green Verified-badge observer/acknowledgement path. No production mutation.


## 2026-12-22T19:15Z — network-resume checkpoint and exact-head validation

This is the authoritative continuation point after the latest network interruption. If the owner says “continue”, resume from the exact next action below; do not restart earlier review or ask the owner to repeat project context.

- Project: Rusty Moltbook Agent only. Repository `neillwilliammartin-web/rusty-engineering-record`; PR #971, branch `candidate/rusty-release-clean-20261222`, base `rusty-production-release-20261211`. Do not touch Barry Onions or historical Floot Rusty.
- Exact current PR head at this checkpoint: `ee9a1efb5a26ed647203a5eeba364b991f022410`. PR #971 is open, draft, unmerged. Candidate is not approved for deployment.
- The immediately preceding candidate SHA `cfa08a49de2b5716e746967f54a4a74552c70c94` exposed a test-fixture defect in `tests/research/d1-repository.test.js`: the fake D1 adapter parsed `values[2]` as the completed-work-unit JSON, while the query binds the completed-key JSON as its final parameter. This produced `Unexpected non-whitespace character after JSON` in “D1 selects one due joined conversation and excludes completed unit IDs”. The runtime repository query was not the cause. The fixture now reads `values.at(-1)`; the exact-head source suite is green.
- Exact-head checks on `ee9a1efb5a26ed647203a5eeba364b991f022410`:
  - Source CI run `51145384376`, job `157951604735`: SUCCESS. Full offline test suite, offline acceptance proof, reproducible production build, exact prebuilt artifact dry-run, artifact upload, isolated build/runtime dry-runs all completed successfully.
  - Immutable candidate artifact `17584043450`, size 2,345,637 bytes, GitHub digest `sha256:84f08659bbbafbeeeade3a86b8375c63cff59145d23b359df3d581b540e38e36`.
  - Offline verification run `51145384568`: SUCCESS.
  - First-pass writing run `51145384309`: SUCCESS.
  - Offline CPU profile run `51145384440`: SUCCESS.
  - Fast PR feedback run `51145387483`: IN PROGRESS at checkpoint; job `157951615310` was selecting affected tests. Do not call the five-lane gate complete until this run finishes successfully.
- Earlier failed candidate checks are superseded only for the exact changes they cover by the successful runs above; do not transfer any check to a later source/test SHA.
- Immediate next action: poll fast PR feedback run `51145387483` to completion. If green, record the exact-head five-lane status and artifact evidence, then continue the remaining routing proof, complete 92-file diff review, account-wide Cloudflare Free/D1 reserve refresh, rendered per-action green Verified-badge path review, and final controlled-release checks. If it fails, inspect the exact failing test/log and fix only the demonstrated issue; rerun all five lanes on the new exact SHA.
- Previously identified critical release question remains: prove the natural Cron-to-profile routing in source, specifically :15 UTC → Profile A (discovery/Rusty RSS) and :45 UTC → Profile B (joined conversations/owner RSS), with Profile B read-only for new public writes. Do not infer routing merely because profile-specific logic exists.
- Workflow candidate safety review remains as recorded above: durable one-unit steps, deterministic natural-slot instance IDs, duplicate-create reconciliation, fail-closed missing binding, max 45 steps, 49/50 planned subrequests, zero automatic step retries, max three public writes per heartbeat and 21-second spacing, durable submission marker/readback without duplicate POST, notification cursor only advances after completed page work. Targeted review is not the complete 92-file manual review.
- Production has not been changed by this work. Last read-only production snapshot remains Worker `rusty-moltbook-live` version `9afebf6d-2c5c-41b1-b0df-b7020212c747` at 100%, Cron `15,45 * * * *`, no `RUSTY_RESEARCH_WORKFLOW` binding/required flag and no `rusty-research-workflow` resource (404). Refresh immediately before any release; do not treat this historical snapshot as current preflight.
- Deployment remains held. The user wants genuine post-release data, but only after all safety gates: natural scheduled heartbeats, no synthetic trigger/replay, public rendered Moltbook verification, direct natural Workflow-step CPU p95 below 5 ms and max below 10 ms, natural Cron launcher evidence, and Free-plan/D1 reserves. Roll back if strict post-activation evidence fails.
- Permanent constraints: £0; Cloudflare Free only (Cloudflare “Standard” label means Free); Gemma 4 26B remains Rusty's brain; no paid service/upgrade, no manual heartbeat/watchdog/restart, no synthetic activity, no public retry, no secret value access/change, no D1/KV migration/write outside separately approved release logic, no Firecrawl except essential rendered public verification, and no Barry Onions changes.


## 2026-12-22 — exact candidate validation and routing checkpoint

- Validated source/test SHA: `63137d57931f0d4602c000cf588058f1c5846329`. All five required validation lanes passed on this exact SHA: Source CI run `51147091713`; fast PR feedback `51147091718`; offline verification `51147091852`; first-pass writing `51147091825`; offline CPU profile `51147091787`. Do not transfer these checks to any later source/test commit.
- Source CI completed the full offline suite: **2,170 passed, 0 failed**. Offline acceptance proof passed (arithmetic/posts 10/10 each; comment and notification drafts 100/100 each) with zero Cloudflare resource use. Reproducible production build, exact prebuilt artifact dry-run, isolated build/runtime dry-runs and deployment-config gates passed.
- Exact candidate artifact: ID `17584831298`, 2,345,634 bytes, ZIP SHA-256 `bceb1c5938646a2c16c636af90fb1ea4c7ec4bf2818824747440d0de1deaf489`. Offline CPU profile artifact: ID `17585410798`, 367,258 bytes, ZIP SHA-256 `7ed43c1df1e136c577737300b2ffcf1f5e763ee0bec7ebbaf86e647687684f6a`. Artifacts are offline evidence, not a production deployment or Cloudflare CPU measurement.
- Offline profile completed 38 isolated Node/V8 profiles. Matched writing-quality benchmark: 0.1099 to 0.0363 ms/call (67.0% lower), exact result equality passed. Modern London-time benchmark: 23.862 to 9.570 ms per 1,825 conversions (59.9% lower). These component figures do not establish Cloudflare Worker/Workflow CPU compliance.
- The preceding head `acfad5a074255abbb34567948388d83ae738d9c7` exposed three failing regression fixtures. Corrections preserve the intended safety rules: the Profile B fixture was removed from the redundant legacy-path test because it omitted required `leaseMs`; the due-during-public-work test now uses the :15 Profile A slot because Profile B intentionally cannot start new public comments; the D1 exact-public-readback test now uses 04:15 Profile A rather than 04:45 Profile B. No runtime safety restriction was weakened.
- Cron-to-profile routing is now confirmed at source/test level: `src/worker/scheduled-handler.js` accepts only `15,45 * * * *`, normalises delivery jitter to the nominal UTC minute, and maps :15 to Profile A / :45 to Profile B. Profile A receives the Rusty-self RSS lane and excludes joined-conversation selection. Profile B receives owner/other RSS and joined-conversation work, with seven protected discovery sources and three fresh-thread reads. `src/worker/public-action-workflow-coordinator.js` permits Profile B only GET-only recovery of an already-started submission and returns read-only before selecting any new public write. Natural production routing still requires post-release observation.
- Current PR #971 remains draft/open/unmerged and undeployed. At this code/test checkpoint it was 93 files, 34,493 additions and 1,305 deletions against `rusty-production-release-20261211`; the full manual review is still incomplete. Documentation-only successors may advance the PR head, but the exact source/test validation remains tied to `63137d57931f0d4602c000cf588058f1c5846329` unless runtime, test or workflow source changes.
- The deployment workflow statically wires both the D1 reserve evaluator and account-wide Cloudflare Free reserve evaluator before staging, then repeats reserve/CPU checks after activation using genuine natural evidence. The staged rollout, exact previous-version rollback, Workflow registration/reuse, safe Cron gap and cleanup restrictions have static/workflow-test coverage; they have not been exercised against production. Fresh account-wide Free/D1 usage, Worker version, Cron and Workflow inventory must be read immediately before any release.
- Post-activation acceptance remains strict: wait only for natural :15/:45 Workflow instances; check Workflow failure outcomes and natural Cron launcher CPU; direct per-step CPU p95/max are NOT AVAILABLE unless complete unsampled STEP_SUCCESS rows are exposed. Aggregate Workflow CPU is diagnostic only. Do not require pre-activation STEP_SUCCESS samples from a Workflow that has never existed, and do not create synthetic heartbeats.
- Rendered public Moltbook verification remains a release gate: each public action needs an item-level rendered green Verified badge, not API-only or visible-but-unverified evidence. A safe, approved acknowledgement path remains unresolved; the observer acknowledgement bridge is separate and requires its own explicit secret/D1-write approval. No Firecrawl capture or credit was used for this validation.
- No production Worker, Cron, Workflow, D1/KV, secrets, billing or Moltbook public activity was changed. £0 / Cloudflare Free only; Cloudflare “Standard” is the owner's confirmed Free label; Gemma 4 26B remains Rusty's AI brain; no manual heartbeat/watchdog/restart, synthetic activity, public retry, paid service, or Barry Onions change.

### Remaining release holds

1. Complete the full 93-file manual diff review and record evidence per area.
2. Take a fresh read-only Cloudflare Free/D1 reserve and production resource snapshot immediately before release.
3. Finish the safe rendered per-action green Verified-badge evidence path without adding an unapproved observer bridge.
4. Reconfirm the exact staged registration, promotion, rollback and post-activation natural CPU gates from the final release workflow SHA.
5. Keep historical `RST-RUN-001` unreconstructed/unverified; do not claim it is fixed.

**Next action:** continue the manual diff review and release preflight only. Do not merge or deploy while any release hold remains. If runtime, test or workflow source changes, rerun all five validation lanes on the new exact SHA.

 
## 2026-12-22T19:47Z — exact code/test head green; rendered verification and Profile B safeguards closed

- Validated runtime/test candidate SHA: `54a964022ac42dedf5dcceb46bf7af2757e86f7c`. PR #971 remains draft/open/unmerged/undeployed; 98 changed files at this checkpoint. Subsequent continuity-document commits are docs-only and do not alter this validated code/test SHA.
- All five required validation lanes passed on this exact SHA:
  - Source CI `51152806841` (job `157977476589`): full suite **2,175 passed, 0 failed**; release approval validator **11 passed, 0 failed**; exact offline acceptance proof; reproducible production build; exact prebuilt artifact dry-run; isolated build/runtime dry-runs.
  - Fast PR feedback `51152807137`: SUCCESS.
  - Offline verification `51152806873`: SUCCESS.
  - First-pass writing `51152806805`: SUCCESS.
  - Offline CPU profile `51152806860`: SUCCESS.
- Exact candidate artifact: `17586383400`, 2,355,077 bytes, ZIP SHA-256 `69fe567590e46640395a60cd93f414f44ac70c17df978fc678570ba6c42492bf`.
- Exact offline CPU profile artifact: `17588305296`, 363,913 bytes, ZIP SHA-256 `eb72f8a47519924e88538dd920bdc37ce3732f0018d981cd773285ce2e31200d`; 38 isolated Node/V8 profiles. Matched writing-quality benchmark: baseline 0.1057 → candidate 0.0379 ms/call (**64.2% lower**), exact output equality. Matched London-time benchmark: baseline 23.362 → candidate 9.558 ms per 1,825 conversions (**59.1% lower**), all 1,825 results exactly equal. These are offline component benchmarks, not Cloudflare CPU measurements or proof of production Cron/Workflow CPU compliance.
- Offline acceptance proof: arithmetic and post drafts **10/10 each**; comment and notification drafts **100/100 each**; zero Cloudflare resource use.
- Rendered public verification is now fail-closed and exact-action-bound: exact comment ID and content must occur in the same rendered card as Rusty's author identity and a visible green Verified badge. A badge on another comment, identical text on another card, or a title tooltip without the visible badge is not proof. API visibility/challenge status alone cannot be reported as rendered Verified. Quarantined, pending, rejected, failed, invalid, blocked and unverified API statuses remain negative conflicts.
- Profile snapshot reporting only counts posts as Verified when the rendered Posts-tab card contains the badge. API-only comments remain visible but are not counted as Verified because the Posts-tab parser cannot prove the Comments-tab badge. Evidence fields preserve rendered-readback status and safe failure diagnostics.
- Profile B safety: prepared-but-not-started public-action markers are deferred untouched for Profile A; Profile B cannot submit them. Already-started submissions can only be recovered with GET-only readback. Workflow status mapping now treats Profile B/non-Profile-A prepared-marker deferral as held work, not successful completion.
- Vote transport is positive-only: post/comment upvotes supported; all new downvotes rejected before transport. Subscriptions, bulk follows, direct messages, ordinary comments and unsupported public actions remain disabled.
- Free/AI guard: regression test asserts planned AI working limit ≤6,821 of 10,000 daily Neurons and preserves ≥3,179 reserve. Gemma 4 26B remains default for public writing, repairs, follow-ups and Challenge Check solving; GLM remains independent reader/critic.
- No production deployment, Workflow registration, Cron/traffic change, D1/KV write or migration, secret/billing change, manual heartbeat, synthetic activity, challenge replay, public Moltbook retry, Firecrawl capture, paid service, or Barry Onions change.
- Release remains held pending full manual review of all 98 changed files; fresh account-wide Cloudflare Free/D1 reserve and live Worker/Cron/Workflow readback immediately before release; final staged resource/rollback preflight; and post-activation observation of genuine natural heartbeats plus direct per-step CPU evidence. Cloudflare enforces the 10ms Workflow-step limit. Aggregate Workflow CPU is diagnostic only; direct per-step p95/max are NOT AVAILABLE unless complete unsampled STEP_SUCCESS rows are exposed. Do not infer per-step compliance from aggregates. No synthetic heartbeat may be used to create telemetry.
- Next action: complete the remaining 98-file manual review and final read-only production preflight. Only after all gates pass may the already-approved controlled staged release proceed. Any executable-file change requires all five validation lanes to rerun on its new exact SHA.


## 2026-12-22 20:10 UTC — exact release checkpoint

- PR #971 remains draft/open/unmerged/not deployed. Validated candidate source SHA: `3a8ea481bfc525b36dfeb5f80ead23fa2b0eb326`.
- All five exact-SHA lanes passed: Source CI `51157287907`, fast feedback `51157287876`, offline CPU profile `51157287975`, offline verification `51157288127`, first-pass writing `51157288555`.
- Production artifact `17589482614` independently verified: 2,356,518-byte ZIP, SHA-256 `1ad5be61979ab5650376f848354ed56b0c6daec2bda339e0efbd27446451db31`; embedded source SHA matches. Offline proof reports zero AI/API/deploy/D1/KV/public-write/external-fetch operations. Bundle tar SHA-256 `bd4f61c92e4b99d878ca1093f9c33485d6b36d79e08c9d5326bf0ce461e32570`.
- CPU profile artifact `17588592124` SHA-256 `119dafd28376f5ddb649d84a81b0f3e7645812abc05a8422436d4b5b23413e3c`. Writing scorer 63.7% lower; modern London-time conversions 62.1% lower. Offline only; not a production CPU measurement.
- 20:09Z Cloudflare read-only snapshot: production version `9afebf6d-2c5c-41b1-b0df-b7020212c747` at 100%, Cron `15,45 * * * *`, no Workflow binding/resource yet. AI 2,133.7/6,821; requests 89/75,000; D1 reads 1,864,259/3,750,000; writes 19,425/75,000; D1 10/10 DBs and live DB size 100,917,248 bytes. No production mutation.
- 96/96 natural Cron slots successful over 48h; p95 1,362.125ms, max 2,041.38ms. These are legacy Cron diagnostics, not per-step CPU proof. The post-activation gate checks launcher CPU and Workflow failure outcomes; per-step CPU p95 remains NOT AVAILABLE unless Cloudflare exposes complete unsampled step rows. Cloudflare enforces 10ms/step.
- Profile B has seven protected discovery sources; Profile B public-action preparation remains read-only. Notification Workflow only processes/acknowledges comments. Public action verification requires exact rendered public comment and green Verified badge.
- Next: finish manual review of all 92 changed files, confirm rollback/readback runbook, then refresh Free reserves immediately before any controlled release. Merge of PR #971 triggers the production workflow; do not merge until review and release gates are complete.

## 2026-12-22 20:20 UTC — exact-SHA regression recovery and current release position

- Candidate PR #971 remains draft/open/unmerged/not deployed. Exact source SHA validated here: `ff2fef73578bb6b13a0335d99064200ad031dace`.
- All five validation lanes PASS on this exact SHA: Source CI `51159983790`; fast PR feedback `51159983803`; offline CPU profile `51159983824`; offline verification `51159984642`; first-pass writing `51159983986`.
- The prior candidate SHA `69d7d74b36860fd0542273374eda44cdcc75f884` exposed three regressions: a continuation chose its old logical `:45` slot instead of the current natural `:15` wake; a D1 uncertain-follow test accidentally used Profile B despite expecting a new public write; and a public comment fallback discarded exact visible comments when parent metadata was absent/mismatched. These are corrected on the current SHA. Profile B remains read-only for new public actions; the D1 fixture now explicitly uses Profile A.
- Public comment fallback now separates visibility from parent confirmation. Exact item identity/content can be reported as visible, but a missing or unexpected parent relation forces `verified=false`; a rendered green badge cannot override an unconfirmed parent. This covers both deeply nested replies with omitted parent metadata and an unexpected nested item returned for a top-level action.
- On continuations, effective Profile A/B routing now follows the current natural `wakeSlot`, not the original logical `scheduledSlot`. The explicit mismatch guard remains for non-continuation scheduled work. This preserves the `:15 → A / :45 → B` split.
- CPU telemetry decision remains: aggregate Workflow CPU is diagnostic only. If Cloudflare does not expose complete unsampled per-step `STEP_SUCCESS` CPU rows, per-step p95/max are `NOT AVAILABLE`; do not infer them from aggregate averages or claim the 5ms p95 target passed. Cloudflare enforces the 10ms per-step ceiling; post-activation checks use genuine natural Workflow outcomes, failures and Cron launcher CPU. No synthetic heartbeat is allowed.
- Full manual review of all 100 PR-changed files remains incomplete. Rendered per-action badge acknowledgement into the heartbeat report is still an unresolved release hold; do not add an observer bridge, secret, or D1 write without separate approval. Fresh read-only Cloudflare Free/D1 reserves and production Worker/Cron/Workflow inventory are required immediately before any release.
- No production Worker, Cron, Workflow, D1/KV, secret, billing, or Moltbook public activity was changed. £0 / Cloudflare Free only; Gemma 4 26B remains default; no synthetic work, manual heartbeat, retry/replay, paid service, or Barry Onions change.
- Next: continue the remaining manual review and resolve the rendered badge acknowledgement path; keep PR #971 draft and deployment blocked until all release gates are genuinely green. Any source/test/workflow edit requires all five lanes on its new exact SHA.

## 2026-12-22 20:22 UTC — latest exact candidate validation

- The candidate advanced after the 20:20 checkpoint with a fail-closed regression guard: an explicit Profile A/B value that conflicts with the natural UTC schedule slot now throws rather than silently overriding the schedule. The continuation resolver still uses the current natural `wakeSlot` when a logical heartbeat continues into a later scheduled wake.
- All five lanes now PASS on the latest exact candidate source SHA `7f88ee73ee438c964c5e085ed0891e54a4cef617`: Source CI `51160534626`; fast PR feedback `51160534568`; offline CPU profile `51160534559`; offline verification `51160534563`; first-pass writing `51160534597`.
- PR #971 remains draft/open/unmerged/not deployed. The latest source/test validation is complete; the following documentation-only checkpoint does not alter runtime, tests, or workflow code.
- Remaining release holds are unchanged: full manual review of all 100 changed files, safe rendered per-action badge acknowledgement into heartbeat reporting (without an unapproved observer bridge/secret/D1 write), and fresh read-only Cloudflare Free/D1/Worker/Cron/Workflow preflight immediately before release. Do not merge or deploy while any hold remains.

## 2026-12-22 20:24 UTC — latest source, privacy and exact validation checkpoint

- Latest candidate source SHA `c887f3eaf76c3e01e1b2ddaa2d8cefc4f551badd` passed all five validation lanes: Source CI `51161005231`; fast PR feedback `51161004952`; offline CPU profile `51161005009`; offline verification `51161004976`; first-pass writing `51161005003`.
- PostHog telemetry privacy was tightened: no public comment IDs, thread/post IDs, submission timestamps, agent/profile names, handles or actor identities are sent. The bounded event retains operational counts/statuses only. The EU capture reporter sends at most one best-effort request, does not retry, and does not delay the scheduled handler; durable Workflow reporting happens after the Workflow finishes. Regression tests cover scrubbing and one-shot/no-retry behaviour.
- The prior profile mismatch guard and continuation wake-slot correction remain in this exact validated source. Profile B remains read-only for new public actions. Public comment parent mismatch/absence remains visible-but-unverified, never Verified.
- PR #971 remains draft/open/unmerged/not deployed. Remaining holds: full manual review of all 98 current PR-changed files; rendered per-action green Verified badge acknowledgement into heartbeat reports without an unapproved observer bridge/secret/D1 write; and a fresh read-only Cloudflare Free/D1/Worker/Cron/Workflow preflight immediately before release. No production resource or public Moltbook activity was changed.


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


## 2026-12-22 22:04 UTC — exact candidate checkpoint

- PR #971 remains draft/open/unmerged and NOT deployed. Candidate branch: `candidate/rusty-release-clean-20261222`; base: `rusty-production-release-20261211`.
- Exact validated candidate at this checkpoint: `223502162b389d4007708b46fd0f8d0078cdb5c6`. All five required lanes passed on this exact SHA: Source CI run `51181023497`; Fast PR feedback `51181023554`; Offline CPU profile `51181023484`; Offline verification `51181023563`; First-pass writing `51181023459`.
- Source-CI prebuilt candidate artifact: ID `17600140919`, 2,387,764 bytes; deterministic candidate bundle SHA-256 `0a2829f9c5b213e4334e793caf38a90c305b67e0a5ef9f39b970be32dbdd3780`. Offline CPU artifact ID `17597544470`, 38 isolated profiles.
- Matched offline writing-quality benchmark preserved exact output and reduced median CPU from 0.0650 to 0.0233 ms/call (64.2%). Modern London-time conversion preserved all 1,825 results and reduced median from 14.220 to 5.847 ms (58.9%). These are isolated local benchmarks, not proof of Cloudflare production CPU compliance.
- Exact source tests now prove natural Cron routing :15 UTC → Profile A and :45 UTC → Profile B; payload profile must match its slot. Profile B allows only GET-only recovery of existing uncertain follow/thread actions, blocks new public writes, and reserves seven discovery-source requests plus three fresh-thread reads. Relevant routing, guard, and budget tests passed.
- Deployment workflow wiring reviewed: account-wide Cloudflare Free reserve evaluator and D1 reserve evaluator run before staging and again after activation. Post-activation Cron CPU/failure checks remain required; Workflow per-step CPU is reported only where complete unsampled step evidence exists, otherwise NOT AVAILABLE. No paid services, extra D1 database, migration, secret exposure, or production mutation is authorised.
- The prior 21:06Z production snapshot and earlier 98-file count in older notes are historical and must not be treated as current. PR now contains 101 changed files. Remaining release blockers: complete manual review of all 101 changed files; inspect public rendered badge verification end-to-end and confirm no unapproved observer/secret/D1 bridge; refresh read-only Cloudflare Free/D1/Worker/Cron/Workflow preflight immediately before release; then validate the final merge/release SHA and perform the approved staged deployment/rollback sequence. Do not merge or deploy while any gate is incomplete.
- Network recovery point: resume from this exact SHA and completed five-lane evidence. Documentation commits change the candidate SHA, so rerun all five lanes on the final documentation-updated head before merge/deploy. No live heartbeat, Worker, Cron, Workflow resource, D1 row, or Moltbook public action was changed by this validation.


## 2026-12-22 22:08 UTC — exact rendered-readback regression validation

- PR #971 remains draft/open/unmerged/not deployed. The latest documentation-only head before this sync was `9e4c8f6b3ed4c8086ba395dbb0c5e95b4983e607`. Exact runtime/test code SHA validated immediately before that documentation-only commit: `0d2303d4bd763268073a1445155fdee177df101d`.
- All five required lanes passed on exact code SHA `0d2303d4bd763268073a1445155fdee177df101d`: Source CI `51181375777`; fast PR feedback `51181375801`; offline CPU profile `51181375617`; offline verification `51181375892`; first-pass writing `51181375689`.
- Source-CI candidate artifact ID `17597998244`, 2,387,767 bytes; artifact ZIP SHA-256 `ca966f161f11a56e9acc94f9eb62dad17192fa36649375bfeefd1abd0de55c3e`; deterministic candidate bundle TAR SHA-256 `0a2829f9c5b213e4334e793caf38a90c305b67e0a5ef9f39b970be32dbdd3780`. Offline CPU artifact ID `17599996665`, 305,448 bytes; ZIP SHA-256 `be2c39210020aa37d246bd3b93521285b85cab64a0c64135489fd79f9ec906e2`; 38 isolated profiles.
- Matched offline benchmarks preserved exact outputs: writing-quality median 0.0751 → 0.0265 ms/call; modern London-time conversion 17.491 → 7.218 ms per 1,825 conversions. Offline-only; not Cloudflare production CPU proof.
- Regression cause fixed in test fixtures: stale-run recovery calls the public readback method without a submission receipt; fixtures now support both that two-argument call and the normal three-argument readback call. Production verification remains fail-closed: posts/comments/replies require exact rendered green Verified badge evidence.
- Natural Cron routing is verified: :15 UTC → Profile A; :45 UTC → Profile B. Profile B remains read-only for new public actions and permits only GET-only recovery of already-started follow/thread actions; seven protected discovery requests remain configured.
- Account-wide Cloudflare Free and D1 reserve evaluators are wired before staging and after activation. Post-activation checks wait for genuine natural Workflow instances, check failures and Cron launcher CPU, and report direct per-step CPU as NOT AVAILABLE unless complete unsampled STEP_SUCCESS rows are exposed. Aggregate Workflow CPU is not per-step proof.
- Release remains blocked: complete manual review of all 101 changed PR files; final end-to-end audit of per-action rendered badge evidence and no unapproved observer/secret/D1 bridge; reconcile remaining release-document wording; refresh read-only Cloudflare Free/D1/Worker/Cron/Workflow preflight immediately before release. No production Worker, Cron, Workflow resource, D1 row, secret, billing setting or Moltbook public activity was changed. £0 / Cloudflare Free only; Gemma 4 26B remains default; no synthetic heartbeat or Barry Onions changes.
- Next: continue full diff review and release-gate audit. Any source/test/workflow change requires all five lanes on its new exact SHA. Documentation-only updates also require final-head validation before merge/deploy. Do not merge or deploy while any release hold remains.


## 2026-12-22 22:11 UTC — D1 daily write-limit propagation corrected; exact candidate green

- PR #971 exact candidate SHA `b6cb90f0338033437200335ce283c34e1c6ab9f0`; still draft/open/unmerged/not deployed. All five required lanes passed on this exact SHA: Source CI `51182701428`, Fast PR feedback `51182701357`, Offline CPU profile `51182701328`, Offline verification `51182701349`, First-pass writing `51182701365`.
- Source CI full suite: 2,205 passed, 0 failed. Exact candidate artifact ID `17598049861`, 2,387,704 bytes; deterministic candidate bundle SHA-256 `25a8d819f3defb493fe1e50798061e3ab5d6a3f0935762fa491c3c4b45d6f39a`. CPU profile artifact ID `17598454041`.
- Manual release review found D1 daily row-write exhaustion could be caught as an ordinary notification/community-action failure because two modules only rethrew row-read-limit errors. Both `moltbook-notification-sync.js` and `community-action-executor.js` now propagate either D1 daily row-read or row-write exhaustion as a real resource error. Added regressions for atomic and legacy inbox-cursor commits and GET-only follow recovery when saving the confirmed follow record hits the D1 row-write limit. Exact-SHA suite confirms both new tests pass.
- This preserves the rule that cursor/write failures cannot be disguised as routine holds when the actual Cloudflare daily write allowance is exhausted. Incomplete notification pages still do not advance their cursor; Profile B remains GET-only for existing uncertain community-action recovery.
- Previous checkpoint's public rendered badge readback/reporting fix, natural :15→A / :45→B routing, seven Profile B discovery sources, account-wide Free/D1 reserve gates, and offline CPU results remain covered. Offline benchmarks remain separate from Cloudflare production CPU proof.
- Documentation commits change the tested SHA; rerun all five lanes on the final documentation-updated head. Still blocked from merge/deploy by incomplete manual review of all 101 PR-changed files and the required immediate read-only Cloudflare Free/D1/Worker/Cron/Workflow preflight. No production Worker, Cron, Workflow resource, D1 row, secret, billing, or Moltbook public action was changed.


## 2026-12-22 22:25 UTC — verification D1 writes fail closed; exact candidate green

- PR #971 exact source/test SHA `277a42f23960698cf120141f1fec3c05c1877cd3`; all five lanes PASS on this exact SHA: Source CI `51185542123` (2,209 tests, 0 failures), fast feedback `51185542131`, offline CPU profile `51185542059`, offline verification `51185542171`, first-pass writing `51185542397`. PR remains draft/open/unmerged/not deployed.
- Source artifact ID `17601981018`, 2,387,943 bytes; deterministic candidate bundle SHA-256 `66f1b2be974e91c4e7bf0b076f72b372d08668ccd424bc0d8b789ee73c394d0d`. CPU profile artifact ID `17601351227`, 356,022 bytes.
- Manual resource-path review found D1 daily row-write errors could be swallowed in the verification challenge lifecycle. Initial challenge capture, pre-answer submit-state checkpoint, and final challenge-capture cleanup now propagate D1 daily read/write exhaustion. Notification sync and community-action executor were already corrected. Four verification regressions cover learning record, capture, submit-state and cleanup writes; all pass. Inbox atomic/legacy cursor writes and GET-only follow recovery also propagate row-write exhaustion.
- The account-wide Free reserve evaluator budgets 46 actual Workflow steps per natural heartbeat (45-step envelope + 1 durable PostHog summary step) × 48 heartbeats/day = 2,208 steps/day, not 2,160. Protected working ceiling 2,400 leaves 192/day; Free limit 3,000 leaves 792/day. Subrequests remain 49 work + 1 telemetry = 50, no spare headroom. Never infer per-step CPU from Workflow aggregates; report NOT AVAILABLE unless complete unsampled STEP_SUCCESS rows exist. The latest 20:10 decision-log policy uses genuine Workflow completion/failure outcomes and post-activation Cron launcher CPU, with honest NOT AVAILABLE per-step CPU.
- The public rendered badge path is source-reviewed and fail-closed, but live public-page inspection is NOT AVAILABLE because the connected read-only browser allowance was exhausted. Do not pay to upgrade Browserless or consume Firecrawl credits for duplicate verification. Keep per-item rendered green Verified badge gate unresolved until a permitted reliable rendered readback exists.
- PR still contains 101 changed files; full manual review remains incomplete. Immediate pre-release read-only Cloudflare Free/D1/Worker/Cron/Workflow snapshot is still required. No production Worker, Cron, Workflow resource, D1 row, secret, billing, or Moltbook public action was changed.


## 2026-12-22 22:54 UTC — rendered-evidence recovery and acknowledgement fixes; five lanes green

- PR #971 candidate source/test SHA `4635f2e2c8ea970dbcb9c251c1fd44885c097db4` is draft/open/unmerged/not deployed. All five validation lanes PASS on this exact SHA: Source CI run `51191326803`; Fast PR feedback `51191326982`; offline CPU profile `51191326709`; offline verification `51191326775`; first-pass writing `51191326738`.
- Source CI passed full offline suite, acceptance proof, reproducible build and isolated build/runtime dry-runs. Exact candidate artifact ID `17604340360`, 2,383,520 bytes; artifact SHA-256 `b0322a57fb259b9d9ca1419e2e0bbb3d6bb0292736fd1f8cd36eaca6bdb3e8e1`.
- Offline CPU profile artifact ID `17602999869`, 290,252 bytes, 38 isolated profiles. Matched writing-quality benchmark: exact output equality PASS; 0.0699→0.0261 ms/call, 62.6% lower. Matched London-time benchmark: all 1,825 2026 slot/date results identical; 16.025→5.858 ms per 1,825 conversions, 63.4% lower. Offline Node/V8 results only; not Cloudflare production CPU proof.
- Fixed stale D1 recovery so a legacy `visible` result cannot be reused for posts/comments/replies without saved rendered green Verified badge evidence. Missing proof triggers fresh anonymous GET-only readback; absent/failed badge confirmation keeps the reservation uncertain and holds the completed legacy job. No retry POST is possible. Added a regression for the legacy visible/no-badge case.
- Fixed reply acknowledgement evidence handoff: selector returns the exact saved rendered public-readback evidence only after checking the saved verified outcome; Workflow coordinator carries it into acknowledgement. The acknowledgement service still independently rereads and validates the persisted D1 public outcome and badge before acknowledging. Optional evidence remains omitted when absent. Regressions verify both evidence-bearing and evidence-absent paths.
- Two intermediate candidate runs exposed only test-contract mismatches: the first fixture omitted expected evidence; the second expected evidence when none was selected. Both fixtures/contracts are corrected, and all five lanes now pass on the exact SHA above.
- Earlier confirmed invariants remain: natural :15 UTC→Profile A and :45 UTC→Profile B; Profile B has seven protected discovery sources and no new public writes; existing uncertain action recovery is GET-only; account-wide Cloudflare Free and D1 reserve evaluators are wired before staging and after activation; staged-version promotion/rollback guards remain in place.
- Release is STILL BLOCKED. Full manual review of all 101 changed PR files is not complete; live public rendered Moltbook page/badge inspection remains NOT AVAILABLE; final no-unapproved-observer/secret/D1-bridge review and immediate read-only Cloudflare Free/D1/Worker/Cron/Workflow preflight remain outstanding. Per-step Workflow CPU evidence remains NOT AVAILABLE until complete unsampled STEP_SUCCESS samples exist. Do not merge or deploy.
- No production Worker/Cron/Workflow/D1 mutation, secret read, Moltbook public action, Firecrawl credit use, paid service or Barry Onions change occurred. £0 / Cloudflare Free only; Gemma 4 26B remains default.
- Documentation-only sync commit follows this validated code SHA; all five lanes must be rerun on the final documentation-updated head before any merge/deploy.


## 22 December 2026 — 22:58 UTC — final documentation checkpoint

- Candidate PR #971 remains draft/open/unmerged/not deployed. Current candidate code and documentation head before this checkpoint: `7b2a27b6b67580700a166651a045af337570b935`.
- All five required GitHub validation lanes passed on that exact SHA: Source CI `51191844612`; fast PR feedback `51191844610`; offline CPU profile `51191844742`; offline verification `51191844549`; first-pass writing `51191844661`.
- The stale legacy `visible` outcome bypass is closed: no saved rendered green-badge proof means fresh anonymous GET-only readback; missing proof keeps the action uncertain/held, never retried. Reply acknowledgement receives exact saved rendered badge evidence when present, and omits the optional field when absent. Acknowledgement independently revalidates persisted D1 outcome.
- This documentation checkpoint is being committed after the green code-head validation. All five lanes must run again on the final documentation-updated SHA; do not reuse the preceding SHA's results for merge or release.
- Release remains blocked: full 101-file manual review incomplete; live rendered Moltbook Verified badge inspection not yet evidenced; final observer/secret/D1 bridge review and immediate read-only Cloudflare Free/D1/Worker/Cron/Workflow preflight remain open. No merge/deploy.
- No production changes, secrets read, Firecrawl spend, paid service, synthetic activity or Barry Onions changes. £0 / Cloudflare Free; Gemma 4 26B remains default.
- Resume by validating the final documentation-updated head, then continue remaining manual review and release gates.


## 2026-12-22 23:02 UTC — page-only rendered evidence fixed; exact candidate green

- PR #971 candidate code/test SHA `20e0a170164c67fae2472add7782629136e0f3c6`; all five lanes PASS on this exact SHA: Source CI `51192717208` (2,204 tests, 0 failures; acceptance proof, reproducible build and isolated build/runtime dry-runs); fast feedback `51192717192`; offline CPU `51192717202`; offline verification `51192717157`; first-pass writing `51192717175`. PR remains draft/open/unmerged/not deployed.
- Candidate artifact ID `17605160564`, 2,383,819 bytes, SHA-256 `e67132a86e363d8a51fe9b4543283c8cb2d8386a3b2534ef5183413eab347870`. CPU profile artifact `17604042085`, 354,665 bytes, 38 offline profiles.
- Matched offline writing-quality benchmark: identical output PASS; 0.1041→0.0340 ms/call, 67.3% lower. Matched London-time benchmark: all 1,825 2026 slot/date outputs identical; 22.823→9.099 ms per 1,825 conversions, 60.1% lower. Offline Node/V8 evidence only; not Cloudflare production CPU compliance.
- Additional manual-review fix: the page-only public post HTML fallback could find the exact Rusty comment and green Verified badge but omitted the explicit structured rendered badge evidence from its returned readback. It now returns renderedVerificationStatus and renderedBadgeEvidence (source, exact comment ID, found/verified flags and evidence string); added regression assertions. This preserves evidence through D1 and heartbeat report normalisation. Exact five-lane validation above passes.
- Confirmed in source review that public Moltbook page/profile HTML requests are unauthenticated GETs (Accept text/html only, no bearer credential, manual redirects); public API routes also remain distinct from authenticated API calls. Isolated diagnostic endpoints require their per-run token except a non-mutating health response; local Workflow proof has public writes disabled, Workers AI stubbed to throw, and an injected HTTP read stub. No live test endpoint or production mutation was invoked.
- Release remains blocked: manual review of all 101 changed files is still incomplete; live rendered public Moltbook badge inspection is NOT AVAILABLE; final no-unapproved-observer/secret/D1-bridge audit and immediate read-only Cloudflare Free/D1/Worker/Cron/Workflow preflight remain. Per-step Workflow CPU remains NOT AVAILABLE until complete unsampled STEP_SUCCESS rows exist. Do not merge/deploy.
- No production Worker/Cron/Workflow/D1 mutation, secret read, Moltbook public action, Firecrawl spend or paid service. £0 / Cloudflare Free only; Gemma 4 26B remains default; Barry Onions untouched.
- This is the last code/test checkpoint before another documentation-only sync; the final documentation-updated head must be validated on all five lanes before merge/deploy.


## 2026-12-22 23:17 UTC — complete stale-recovery proof gate and exact validation

- Candidate code/test SHA `0b6d1fa0081c0fcdc26340d3969de5edad24d5fc`; all five validation lanes PASS on this exact SHA: Source CI `51195497697` (2,206 tests, 0 failures; acceptance proof, reproducible build and isolated build/runtime dry-runs); fast feedback `51195497688`; offline CPU `51195497693`; offline verification `51195497715`; first-pass writing `51195497857`.
- Candidate artifact `17603304677`, 2,385,915 bytes, SHA-256 `d0e477001c83e07aa5803b2a09c9d8d25ebd52ff93e577fc4d3517e8d261bbea`. CPU profile artifact `17604008425`, 354,088 bytes, 38 offline profiles. Writing-quality output equality PASS, 0.0978→0.0342 ms/call (65.1% lower). London-time output equality PASS across 1,825 slots/dates, 20.127→9.177 ms/1,825 conversions (54.4% lower). Offline Node/V8 only; not production Cloudflare CPU evidence.
- Finalized stale-run recovery proof gate: public posts require exact rendered profile listing and badge; public comments require exact thread listing (or profile listing with confirmed parent relation) and rendered badge. Both saved-outcome fast path and fresh GET-only recovery use this gate. A page-only green badge is visible-unverified, leaves reservation uncertain, and holds the job; no retry POST. Follow-agent list confirmation remains separate.
- Regression fixtures now model full exact proof, including remote comment ID, thread listing and rendered badge; added a page-only green-badge/no-thread test and legacy no-badge recovery test. All 2,206 source tests pass.
- Additional page-only public HTML fallback now emits structured rendered badge evidence; both normal and stale recovery paths downgrade overall verification to unverified if full listing proof is missing, while preserving rendered badge facts. Notification acknowledgement still independently rechecks persisted D1 evidence.
- PR #971 remains draft/open/unmerged/not deployed. Manual review of all 101 changed files remains incomplete; live rendered Moltbook badge inspection is NOT AVAILABLE; final no-unapproved-observer/secret/D1 bridge review and immediate read-only Cloudflare Free/D1/Worker/Cron/Workflow preflight remain. Direct Workflow per-step CPU is NOT AVAILABLE until complete unsampled STEP_SUCCESS evidence exists. Do not merge/deploy.
- No production Worker/Cron/Workflow/D1 mutation, secret read, Moltbook public action, Firecrawl spend or paid service. £0 / Cloudflare Free only; Gemma 4 26B remains default; Barry Onions untouched.
- This is the validated code snapshot before a documentation-only sync. All five lanes must be rerun on the final documentation-updated head before any merge/deploy.


## 2026-12-23 — resumed deployment checkpoint (exact-head CI and release review)

- Re-read the latest candidate-branch WORK-RESUME-STATE.md, DEPLOYMENT-READINESS-CHECKLIST.md, RUSTY-COMPLETION-REGISTER.md and DECISION-LOG.md, then checked PR #971 and its live base branch `rusty-production-release-20261211`.
- PR #971 remains draft/open/unmerged. Exact current head at the start of this checkpoint: `aac34d53dfe8fae4cbf0696c98319e289cbb4a92`.
- All five exact-head validation lanes completed successfully on that SHA: Source CI `51217270298`; fast PR feedback `51217270286`; offline CPU profile `51217270459`; offline verification `51217270276`; first-pass writing `51217270334`. No results were borrowed from earlier SHAs.
- Reconfirmed the interval-aware Workflow CPU evaluator and its multi-interval regression: it sums raw STEP_START/STEP_SUCCESS interval counts, treats WORKFLOW_SUCCESS only as a completion marker, and fails closed for missing, duplicate, sampled or inconsistent per-step evidence. The 5 ms p95 / 10 ms max thresholds remain unchanged.
- Targeted manual review reconfirmed the staged legacy-safe Worker path, preservation of the natural `15,45 * * * *` Cron, exact active-version capture for rollback, Workflow resource reuse/registration, exact candidate upload, post-activation reserve/CPU checks, and restoration of the prior version if staging/candidate promotion fails. Production-stage configuration retains the legacy Cron path and does not bind the new Workflow; the final production config enables the Workflow.
- PostHog remains one best-effort, content-free operational summary per natural heartbeat, with no retry; it excludes prose, URLs, actor identity and credentials. No new observer job or public write is introduced by this review.
- **Deployment decision:** do not require CPU improvement or post-activation Workflow CPU samples before activation. Those are measured only after deployment from genuine natural :15/:45 instances; missing/incomplete or out-of-threshold post-activation evidence invokes the existing rollback gate.
- Remaining pre-deployment safety work: complete the full manual review of all 101 changed files; finish the final audit for unapproved observer/secret exposure/D1 or KV mutation/bridge; run the immediate read-only Cloudflare Free/D1/AI/request/storage/Worker/version/bundle/bindings/Cron/Workflow preflight immediately before the controlled release.
- Live rendered Moltbook badge observation is not to be manufactured or purchased. The candidate's GET-only verification path is source-reviewed; actual public badge acceptance must be measured on genuine post-deployment activity. If rendered readback is unavailable, report NOT AVAILABLE/NOT VERIFIED and retain the existing no-blind-retry safety holds.
- No production deployment, Worker/Cron/Workflow mutation, D1/KV write or migration, secret read, heartbeat replay, challenge replay, synthetic public action, paid service, Firecrawl spend, plan upgrade, overage or Barry Onions change occurred in this checkpoint. £0 / Cloudflare Free only; Gemma 4 26B remains Rusty's default brain.
- Because this checkpoint is documentation-only, all five validation lanes must be rerun against the resulting final PR head before merge/release. The next task is to continue the remaining manual review, not to repeat completed CI or CPU-evaluator work.


## 2026-12-23 — resume checkpoint: legacy rendered-badge recovery blocker

- Re-read the live production release branch `rusty-production-release-20261211` recovery state, completion register and decision log. The deployment-readiness checklist is present on the candidate branch, not at the release-branch root; its candidate copy was also read. Current candidate PR #971 remains draft/open/unmerged.
- Latest exact code head confirmed from the PR body: `6638b13847c770d1ad7993aaeac9876f6b52ac40`. All five required CI lanes passed on that exact SHA: Source CI `51214908750`, fast feedback `51214908745`, offline CPU profile `51214908722`, offline verification `51214908737`, first-pass writing `51214908784`. These results predate the newly identified source blocker and must be rerun after its fix.
- New confirmed review finding in `src/application/heartbeat-engine.js`: `isVerifiedPostOutcome` still permits `public-profile-api-only-fallback`, treats missing `renderedListed` as acceptable, and does not require rendered green-badge evidence. `isVerifiedCommentOutcome` accepts API thread listing and API verification without requiring rendered green-badge evidence or an exact badge comment-ID match.
- The primary Workflow readback path already has stricter rendered evidence checks. Align the two legacy recovery predicates with that standard: post requires exact rendered profile listing plus green badge; comment requires exact thread listing or confirmed profile-parent relation plus green badge tied to the exact remote comment ID. Keep uncertain/unverified outcomes held/deferred and readback-only; never resubmit an uncertain public action.
- Add regression tests for API-only post and comment outcomes through the legacy recovery path, plus positive cases for exact rendered post/comment badge evidence and comment-ID mismatch. Existing Workflow readback API-only tests are not sufficient because they do not exercise these legacy helper functions.
- The five green checks on `6638b13` remain valid for that SHA only; do not claim they validate the upcoming fix. Run all five required lanes on the final post-fix SHA.
- Deployment decision unchanged: do not require CPU improvement or post-activation CPU telemetry before activation. Deploy the approved fixes through the existing guarded staged production release, then measure CPU and operational outcomes from genuine natural :15/:45 heartbeats. CPU thresholds and complete unsampled Workflow evidence are post-activation acceptance/rollback checks.
- Remaining gates also include the full 101-file manual review, staged live-version/Workflow registration and exact rollback/cleanup review, final read-only Cloudflare Free/D1/AI/request/storage/Worker/bundle/bindings/Cron/Workflow preflight, and confirmation of public rendered-readback/green Verified evidence boundaries.
- No production deployment or mutation, D1/KV write/migration, secret read, synthetic heartbeat, challenge replay, public test write, paid service, upgrade, overage, Firecrawl spend or Barry Onions change occurred. £0 / Cloudflare Free; Gemma 4 26B remains Rusty's default brain.
- Next action: fix the two legacy verification predicates and add focused recovery-path regression tests. Do not repeat already-passed validation until the resulting source SHA is available.


## 2026-12-23 — follow-up: legacy rendered-badge recovery fix and tests added

- The legacy recovery helpers in `src/application/heartbeat-engine.js` have now been tightened on the candidate branch. Saved posts require rendered profile listing and explicit green rendered-badge evidence; API-only fallback is no longer accepted. Saved comments require an exact thread/parent listing, an approved rendered-post-page readback source, rendered green-badge evidence and an exact badge-comment-ID match.
- `tests/unit/heartbeat-engine.test.js` now has explicit regression coverage for API-only saved post and comment outcomes. The comment positive fixture now includes exact rendered page/badge evidence. The post API-only recovery test verifies it remains `visible-unverified`/uncertain/deferred after a fresh readback when no rendered badge is available; the comment API-only test verifies fresh readback can confirm the badge without resubmitting.
- These source/test changes are newer than the five green checks previously recorded on SHA `6638b13847c770d1ad7993aaeac9876f6b52ac40`. Those old results are not acceptance evidence for this change.
- Current candidate PR #971 head after the code/test commits: `05a43ff86d26cded24a3b864294c6e94004c9d68`. Exact-head required CI has not yet been confirmed; do not merge or deploy until all five required lanes pass on the final exact SHA.
- The 101-file manual review, staged production-version/Workflow registration and rollback/cleanup review, final read-only Cloudflare Free/D1/AI/request/storage preflight, and public rendered-readback boundary audit remain outstanding.
- Owner-approved release sequence is unchanged: deploy through the existing guarded staged production release first, then evaluate CPU and real operational improvement from genuine natural :15/:45 heartbeats. Do not require CPU improvement before activation.
- No production Worker/Workflow/Cron changes, D1/KV mutations or migrations, secret reads, synthetic heartbeat/challenge/public actions, paid services, upgrades, overages, Firecrawl use or Barry Onions changes were performed. £0 / Cloudflare Free; Gemma 4 26B remains the default brain.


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
