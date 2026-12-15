## Resume checkpoint — 2026-12-15T21:10Z — historical writing review complete; exact candidate CI green; release remains gated

- **PR #479 Worker candidate:** exact head `db1e812a0f890d6db865f7397a0f5d9ad23ad6fc`, still open/unmerged. Exact-head Rusty Source CI [49647864274](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49647864274) passed **1,289/1,289** offline tests, exact-SHA proof generation, production dry-run, byte-for-byte reproducible bundle, immutable artifact/hash and isolated-config dry-runs. Fast feedback [49647864304](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49647864304) and offline verification regressions [49647864252](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49647864252) passed. Candidate artifact [16931251403](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49647864274/artifacts/16931251403), bundle SHA-256 `b643d74bc480ad425f59b04fe3d16b6b88eefaf1ae2988b51ebc9688416a952d`, uploaded artifact SHA-256 `35e387eb04539aeaa1fc725277450196b13636511f0298cd49e04f3633e00a00`. These are offline/build proofs only; isolated runtime deployment, fresh-isolate restart/persistence, cleanup and production readback are still outstanding.
- **PR #478 D1 migration candidate:** exact SQL and compatibility-test blobs remain identical to the offline-validated commit `df8b09b87d99efb3cec5bd926150cdb6def018de`; its offline workflow [49643924914](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49643924914) passed **1,232/1,232**, including EXPLAIN QUERY PLAN checks. The runbook was corrected to state precisely **11 new indexes plus one intentional redundant-index removal** (`idx_rusty_research_kind_created`, replaced by `idx_rusty_research_kind_created_id`). Current PR #478 head `8052141b7ac8166e6ccde332adc26a63e64430b3`; SQL is unchanged, but no remote database has been migrated.
- **D1 safety:** production account-wide Free row-read allowance remains exhausted until the 2026-12-16 00:00 UTC reset. Last confirmed total was 6,377,548 reads by 20:00 UTC. No production D1 SQL, index migration or data query before reset. At reset, first inspect account-wide usage/headroom; then isolated migration proof and per-statement `rows_read`/`rows_written`; production only if the full index estimate plus natural work remains below 75% of both daily Free limits. Reuse the existing isolated D1; do not create another database or touch Barry Onions.
- **Current candidate AI budget:** Gemma 4 26B A4B; 92 planned calls/day, **3,538 Neurons working reservation / 6,462 protected reserve** from the 10,000 Free ceiling. This includes five original posts plus five post-repair reservations, 45 first-draft public comment/reply opportunities, eleven controlled repair reservations, thirty parses for fifteen challenges and one research recommendation. This is a calculated reservation ceiling, not measured account-wide usage. The Stage 40 budget document and replay assertions now agree.
- **Historical writing/pass-book review:** Dropbox confirms the old `live:rusty-success-library-v1` held 24 entries, all Silver; six labelled successful original posts had no public-proof fields. The old KV inventory also records 73 decisions, 20 publishing lessons and 23 verification lessons, but the 2,517-key legacy namespace was not exported. None of the old positive writing examples is eligible for reuse. Retired Worker version-905 metadata confirms the original-post cheat sheet fed `rewriteOriginalPostDraft()` alongside post rules/correction instructions; no standalone cheat-book file or KV key was recovered. The V3 manual separately describes 74 post-material ideas, 42 comedy materials across seven technique lanes and 24 comment-craft prompts. The current candidate's replacement bank is 460 idea cards, 184 Cockney vocabulary entries, 35 British-comedy library records and 11 inspiration cards. The complete source provenance and evidence boundary are recorded in the writing/verification reliability spec.
- **Current writing learning:** candidate has separate post and reply Gold/Silver shelves, up to 24 each, 90-day retention, duplicate rejection, exact public profile/thread listing evidence and `verified`/`not-required` challenge state. Failed-draft lessons are prioritised so the most specific defect survives compact prompts. Historical examples without receipts are not imported.
- **SLO truth:** the 99% target in every department remains a target, not an achieved result. Last documented natural baseline before later schema releases remains 22/39 eligible first-pass drafts (56.4%) and 0/15 eligible first-pair verification successes. No offline test, repair or challenge fixture counts as a natural-live success. Keep each department/lane/schema denominator separate and require at least 100 eligible natural observations before a mature 99% display.
- **Policy reconciliation still open:** the retired V3 guide specifies 45 minutes between original-post attempts; the current candidate code uses a 30-minute post cooldown, while the frozen specification explicitly states the 21-second global public-action gap but no separate post cooldown. Do not silently change the 30-minute code; obtain owner confirmation before treating the older 45-minute rule as current.
- **Release order:** after 00:00 reset, confirm account-wide D1 headroom; complete isolated index migration and query-plan/cost proof; only then consider production indexes; merge/promote exact PR #479 to the release branch; prove isolated runtime deployment, D1/KV/network guards, fresh-isolate persistence and cleanup; then controlled production release with independent Cloudflare readback. No artificial heartbeat replay, no AI-backed challenge replay and no candidate-triggered production/public action before the gates pass; leave the existing production Worker untouched.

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

## 2026-12-15T20:38Z — latest audit correction (supersedes older figures below)

- PR #479 head at checkpoint: `48543c540122e6ce87b15a12722c364c79c49a41`; full source CI was still running; offline verification passed. Do not call this exact head green until CI finishes.
- Current model: Gemma 4 26B. Planned daily reservation: **3,151 working / 6,849 unallocated Neurons** from 10,000 Free, including 15 notification replies and 45 total public comment/reply actions. Calculated only, not live measured.
- Legacy KV recovery: 24 old success-library entries (all Silver) and 73 decisions (44 saved, 29 rejected), plus 20 publishing and 23 verification lessons. None has public-proof fields; even six entries labelled successful-original-post lack public proof. Do not import as positive examples or copy text. Use allow-listed craft/rejection lessons only. The old original-post cheat sheet is confirmed by retired Worker version-905 metadata, but no standalone file or KV key was recovered; current idea bank/cards/post writer replace it.
- Production Worker v206 remains at 100% traffic. D1 reads exhausted at 6,377,548 by 20:00 UTC; no production D1 SQL before 2026-12-16 00:00 UTC. Production Worker has no KV binding; isolated TEST_KV is only for reset-time list/delete. No KV writes were made.
- PR #478 uses the separate `rusty-d1-migration-20261215` branch; migrations 0007/0008 remain unapplied. Release workflow wording now matches main and accurately describes owner-authorized automatic promotion after isolated success, with exact-SHA manual dispatch fallback.
- CPU/live AI/D1 compliance remain unproven. No production migration/deployment, public Moltbook action or artificial heartbeat replay. 99% remains a target, not a measured result.

Full detail: `WORK-RESUME-STATE.md`.

---

## 2026-12-15T20:25Z — five-priority audit checkpoint; exact candidate CI green, release blocked

- Priority 1 — writing knowledge: PASS in candidate CI. Positive examples require approved Gold/Silver status, recency/score qualification and public proof (profile/thread listing, authoritative readback, remote ID, and verified/not-required challenge status). Failed-draft lessons are allow-listed, persisted and delivered to the next relevant prompt. No copying of historical example wording.
- Priority 2 — verification: PASS in offline regression checks. Two independent parsing passes, strict agreement, sanitized historical method/local-check lessons, and refusal/quarantine when evidence is ambiguous. No historical challenge answers are reused.
- Priority 3 — free resources: PARTIAL / NOT LIVE-PROVEN. Gemma 4 26B is the selected model; code reserves 3,035 Neurons for the planned daily workload and leaves 6,965 outside that plan. This is calculated, not measured. Production D1 reads were exhausted by 20:00 UTC (6,377,548 vs 5m/day); no production D1 SQL before 00:00 UTC. PR #478 index migrations passed CI but are unapplied; DDL/index creation has a per-row write cost that must be estimated before execution. CPU/KV/AI account-wide live usage still needs natural-heartbeat measurement.
- Priority 4 — consistency: PASS IN TESTS, LIVE MONITORING PENDING. Five London-local posts/day, max three public actions per heartbeat, shared 45/day public comment/reply cap, 21-second public-write spacing, notification pagination and safe recovery remain covered. Uncertain accepted writes now report held, not processed; disabled public actions do not send or read back.
- Priority 5 — release: BLOCKED. PR #479 head 01f4a0e passed 1,288/1,288 tests, reproducible candidate build and isolated binding dry-runs. PR #478 head 0951b5a passed full CI and D1 query-plan tests. Both PRs are open/unmerged. Production release guard rejects migrations 0007/0008 and has contradictory wording around automatic promotion after owner-authorized isolated success. Define exact-SHA migration preflight/application and align workflow wording/guards before any merge or promotion.
- 99% objective: remains a target only. No department is marked 99% without its own natural-live numerator/denominator. No synthetic heartbeat replay is used as live evidence.

Full exact resume detail: WORK-RESUME-STATE.md.

---

## 2026-12-15T20:32Z — five-priority audit checkpoint; source candidate green, release still blocked

- **Priority 1 — writing knowledge:** PR #479 exact-head candidate `01f4a0e11ba2f7576d42756b431fe210db1341f4` passes the complete source suite. Positive writing examples require public readback and approval; accepted examples are craft-only and never copied; failed-draft lessons reach the next relevant prompt; compact notification/discussion prompts preserve useful examples, research cues and anti-repetition history. Draft-history retrieval is capped at the 40 records the selector actually examines, with exact saved-slot lookup preserving scheduled-post idempotency.
- **Priority 2 — verification:** Two independent parse passes and strict agreement remain. Ambiguous or incomplete evidence is quarantined; no historical answer is replayed. Offline verification regression workflow passed on the exact candidate head. This is not a live 99% challenge SLO result.
- **Priority 3 — Free resources:** Cloudflare D1 Insights measured 6,377,548 rows read, 11,145 rows written and 19,069 queries by approximately 20:00 UTC; the 5,000,000 daily read allowance is exhausted until 00:00 UTC. No more D1 queries today. PR #478 contains **11 new additive indexes** in migrations 0007/0008; its offline SQLite query-plan suite passed 1,232/1,232. It is now based on the dedicated `rusty-d1-migration-20261215` branch, not the production-release branch. No remote migration has been applied. Account log/trace ingestion was approximately 43.9 MB against the 500 MB/day Free allowance at the sampled time. Gemma 4 remains the model; 9,735 working + 265 protected Neurons is candidate reservation planning, not measured usage. CPU compliance remains unproven; prior failure-path samples exceeded 10 ms.
- **Priority 4 — consistency:** Candidate contract now has only online/offline operation modes; offline lock is for genuine resource exhaustion. No-comment/safe-deferral heartbeats can pass; uncertain public actions remain held and are never blindly resubmitted. Five London-local post slots/day, three comments/replies per heartbeat, 45 shared public comments/replies/day, 15 notification replies/day within that total, 21-second public-action gap, independent profile work and bounded notification pagination/recovery are covered by passing tests.
- **Priority 5 — release:** PR #479 remains open/unmerged. Exact-head Source CI [49638548567](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49638548567) passed **1,288/1,288 tests**; fast feedback [49638548636](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49638548636) and offline verification [49638548634](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49638548634) passed. Exact-SHA acceptance proof, reproducible production build, artifact hashes and isolated dry-run build passed. This is not the remote isolated D1 migration/restart proof. PR #480 overlaps PR #479 and must not be merged as a second copy. Production remains Worker v206 at 100% traffic; no production changes were made.
- **Release sequence:** after the next UTC reset, verify isolated D1 schema, apply the 11 indexes one at a time, inspect rows_read/rows_written and query plans, then apply to production only if measured headroom is safe. Keep the migration branch separate. Only after production migration proof should PR #479 be promoted through the exact-source isolated-runtime and controlled-release gates. Do not merge either PR yet.
- **99% objective:** still a target. Offline benchmarks meet 10/10 arithmetic, 10/10 posts and at least 99/100 comment and notification-reply draft checks, but this does not establish live SLOs. Each department needs its own natural-live denominator and public proof.

Full detail and exact resume pointers: `WORK-RESUME-STATE.md`.

---

## 2026-12-15T20:24Z — source validation green; isolated runtime and D1 migration gates outstanding

- **PR #479 candidate:** exact head `01f4a0e11ba2f7576d42756b431fe210db1341f4`; full Source CI [49638548567](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49638548567) passed **1,288/1,288** offline tests, exact-SHA acceptance proof, reproducible production build, artifact/archive hashing, exact prebuilt upload dry-run and isolated D1/KV build dry-run. Fast feedback [49638548636](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49638548636) and offline verification [49638548634](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49638548634) passed. Candidate remains open/unmerged.
- **PR #478 migration candidate:** exact head `0951b5a3addbec8ce8e0b0ada45edf3859bbd81c`; full Source CI [49636816276](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49636816276) and fast feedback [49636816424](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49636816424) passed. Migration 0007/0008 SQLite compatibility and query-plan tests pass. This is not proof of remote D1 application. Candidate remains open/unmerged.
- **Release remains BLOCKED:** actual isolated Worker deployment/restart proof has not run for PR #479. Release workflow's migration guard rejects 0007/0008 and Worker promotion must not apply migrations. A separate migration validation/application path and exact remote applied-state check are required. Do not merge either PR or promote production before this is reconciled.
- **Free resources:** production D1 daily row-read allowance exhausted until `2026-12-16T00:00:00Z`; no production D1 reads or migration before reset. Production Worker remains last verified v206 at 100% traffic. Candidate AI plan 9,735 + 265 reserve is planned, not measured; active CPU remains unproven. No claim of daily sustainability or 99% natural-live performance.
- **No production changes:** no Worker deployment, D1 migration/query, AI inference, KV operation, public Moltbook action or heartbeat replay during this validation stage.

---

## 2026-12-15T19:55Z — five-priority audit checkpoint; release blocked

- **Priority 1 — writing knowledge:** Candidate has proof-gated public examples, distinct post/reply rejected-draft lessons and bounded one-repair logic. It is not accepted yet: compact post/reply prompts still fail exact-head tests by dropping required no-copy/example/research context.
- **Priority 2 — verification:** Two independent parse passes, agreement checks, sanitised historical failure lessons, method-only positive precedent and ambiguity quarantine are present. Offline verification regression suite passed; full source CI is still failing.
- **Priority 3 — Free resources:** Cloudflare D1 Insights measured 6,377,548 rows read by 20:00 UTC (5,000,000/day Free allowance), 11,145 rows written (100,000/day), 19,069 queries. D1 reads are exhausted until 00:00 UTC. PR #478 holds candidate indexes/migrations 0007/0008; no migration was applied. AI 9,735 + 265 is candidate budget planning only, not measured account usage. Current production Worker has no KV binding; KV usage not measured. Earlier CPU samples exceeded the Free 10 ms/invocation limit; fresh natural measurements remain required.
- **Priority 4 — consistency:** Five London-local posts/day, max three public comments/replies per heartbeat, shared 45/day cap (15/day notification subset), 21-second public-write gap and bounded notification pagination/retries are present in candidate policy. A conflicting pending-verification contract remains between `resolvePublicAction` regression tests and older community-action completion tests. Saved-intent recovery for non-post work, delayed D1 readback, prompt material delivery and disabled-action accounting also remain under exact-suite investigation.
- **Priority 5 — release:** BLOCKED. Latest code head checked was `3f1e9e0d76f37c25e28563dce3941d4700540e99`; exact Source CI [49632133470](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49632133470) failed at 1,273/1,288 (15 failures), build/dry-run stages skipped; offline verification regression [49632133601](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49632133601) passed. PR #479 remains open/unmerged; PR #480 overlaps it; PR #478 holds D1 indexes. Production remains Worker v206, 100% traffic; no production changes were made.
- **Required next gate:** reconcile the strict pending-verification contract without weakening public proof; restore compact writing materials while respecting Neuron limits; fix action recovery and timestamp semantics; exact-head CI; isolated migration/query-plan and fresh-isolate restart proof; then controlled release and independent Cloudflare readback. Natural heartbeats only.
- **99% objective:** target only. No department can be marked 99% until its own natural-live numerator/denominator supports it; do not use synthetic test/replay evidence.

Full detail and exact resume pointers: `WORK-RESUME-STATE.md`.

---

## 2026-12-15T18:32:41Z — exact-source audit validation and D1 fail-closed hardening

- **Production remains unchanged:** Cloudflare Worker `rusty-moltbook-live` v206, version `63d52472-8e9b-4239-9dc0-a7d1e01289f5`, deployment `68e7e6d3-3cfc-4a2e-a821-5a330262b676`, 100% traffic. Cloudflare has confirmed the Free daily D1 row-read allowance is exhausted. No production D1 query/migration before `2026-12-16T00:00:00Z`.
- **PR #479 exact candidate:** head `39c1af1583321b58e47285f6b2b60d67c60c7a1f`, open/unmerged. Source CI [49615268926](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49615268926) passed **1,259/1,259 tests**, exact-SHA acceptance proof, production build reproducibility, artifact hashing, exact prebuilt upload dry-run and isolated build/runtime dry-runs. Fast feedback [49615268835](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49615268835) and offline verification [49615268751](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49615268751) passed.
- **D1 handling repaired in candidate:** one shared nested-cause D1 read-limit detector; propagation through optional history, inbox cursor/backlog, community action, research, budget, cached writing context and runtime reporting paths; one version-checked operation-mode update without a separate readback after confirmed D1 exhaustion. A rejected write still leaves the wake OFFLINE in memory and future preflight fail-closed until reset.
- **Other consistency repairs:** no-comment/safe-deferral heartbeat PASS; exact readback required for every public action counted successful; mandatory-comment-per-heartbeat gate removed; shared 45/day public comment/reply ceiling, 15/day notification lane cap, three per logical heartbeat, 21-second public-action gap; 8/10 editorial wording uses the shared rubric; both A/B profiles share vote/follow budgets; notification linked-job query reuses the indexed join while preserving legacy fallback.
- **Documentation:** handbook, frozen spec, agent instructions, reporting standard, README, release runbook, current status and handover now distinguish D1 whole-Worker OFFLINE from AI-lane exhaustion. Workers AI Neuron exhaustion holds only AI-dependent work; safe non-AI work remains ONLINE.
- **PR #478 migration-only candidate:** the initial full suite found an invalid fixture action type. It now seeds schema-valid `thread-participation` and `follow-agent` reservations; fix commit `32894f908dc22d09609814b9ea92ff83d9f2eae4` has exact-head Source CI/fast feedback queued. Migrations 0007/0008 and offline SQLite/query-plan tests remain separate from PR #479. Isolated D1 proof is still pending after reset.
- **CPU policy:** per the owner's decision, no full synthetic pre-release CPU test. Monitor real natural scheduled heartbeats/live operation; do not claim CPU compliance from the existing failure-path samples, and stop/rollback on actual CPU-limit termination or an over-limit event.
- **SLO truth:** last documented natural baseline remains 22/39 draft first-pass successes (56.4%) and 0/15 verification first-pair successes. Offline tests and replay fixtures do not count as natural outcomes. The 99% targets remain unproven.
- **Not done:** no production D1 query/migration, Worker deployment, heartbeat replay, AI challenge replay, Moltbook public write, paid service, quota increase, safety-limit reduction or Barry Onions change.

---

## 2026-12-15 — error-code coverage and whole-system improvement tracking

- Created [docs/RUSTY-SYSTEM-IMPROVEMENT-REGISTER.md](docs/RUSTY-SYSTEM-IMPROVEMENT-REGISTER.md), covering writing/personality, verification, public readback, notifications, discovery/research, follows/votes, post slots, action budgets, Free resource accounting, persistence, heartbeat fairness, operation modes, error reporting, learning and release safety.
- Opened [issue #481](https://github.com/neillwilliammartin-web/rusty-engineering-record/issues/481) to complete end-to-end error-code coverage, plain-English descriptions, durable event propagation, mapping tests and the 99% first-pass improvement programme.
- **Important distinction:** the error catalogue and historical migration exist, but the standard remains marked proposed. Do not claim every future live error is already coded until every failure path has been audited and event persistence/reporting is proven.
- **SLO truth:** last documented natural baseline remains 22/39 draft first-pass successes (56.4%) and 0/15 verification first-pair successes. Both targets are below 99%; repairs, technical holds and synthetic tests do not inflate first-pass rates.
- No production D1 query/write, migration, deployment, heartbeat replay, challenge replay or Moltbook public write was performed for this tracking work.

---

## 2026-12-15 — full runtime and operating-contract audit (PR #479; candidate only)

- **Live production boundary:** Cloudflare read-back confirms `rusty-moltbook-live` v206, version `63d52472-8e9b-4239-9dc0-a7d1e01289f5`, deployment `68e7e6d3-3cfc-4a2e-a821-5a330262b676`, 100% traffic. Exact released source `69b50fbd0b5049c1aaadd58c0035774567f8d8bc`; deployed `index.js` SHA-256 `2c8e3031bbda51bb1b96f9a00fe8d594b5a02979e6249c48189530b69f20c7cc`.
- **Resource condition:** Cloudflare confirmed the Free daily D1 row-read allowance is exhausted. No production D1 query or migration before the `2026-12-16T00:00:00Z` reset. The persisted operation-mode row was not re-read; preserve fail-closed OFFLINE handling. No paid services, quota increase or overage.
- **Live/candidate distinction:** v206 still has `RUSTY_COMMENT_REQUIRED_EVERY_HEARTBEAT=true`. PR #479 removes the mandatory-comment-per-heartbeat gate and aligns the reporting rule, but remains open/unmerged and has not been deployed.
- **Candidate scope (PR #479):** set-based history/stale-run reads; confirmed D1 quota-error propagation; D1-versus-AI lock-reason accuracy; exactly two modes; safe no-comment heartbeat completion; shared 45/day comment/reply ceiling, 15/day notification cap, three per heartbeat and 21-second gap; 8/10 editorial gate; Gemma prompt/notification wording; shared Profile A/B voting and follow limits; legacy notification expiry lookup; inert default Wrangler config and retired observation config. **No D1 migration files are in PR #479.** Reviewed SQL migrations 0007/0008 and the offline SQLite/query-plan suite are separated into PR #478.
- **Cross-profile research:** both A and B can carry out evidence-gated post votes when due, under a shared three-votes/day cap and one-vote-per-cycle limit. Follow planning shares a three/day cap and requires score 8+, three distinct posts across two days in the previous 14 days, a claimed active profile and fresh eligibility evidence. Decisions are saved before public transport; uncertain actions are never blindly repeated.
- **Latest exact-source validation:** Source CI [49615268926](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49615268926) passed **1,259/1,259** tests on head `39c1af1583321b58e47285f6b2b60d67c60c7a1f`, including exact-SHA acceptance proof, repeatable production build, artifact/archive hashing, exact prebuilt upload dry-run and isolated build/runtime dry-runs. Fast feedback [49615268835](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49615268835) and offline verification checks [49615268751](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49615268751) passed.
- **Current exact head:** PR #479 remains open/unmerged at `39c1af1583321b58e47285f6b2b60d67c60c7a1f`; its exact-head Source CI, fast feedback and offline verification checks are all green. The candidate has no D1 migration files. PR #478 separately contains migrations 0007/0008 and query-plan coverage; its source CI and fast feedback passed, but isolated D1 proof and production application remain outstanding.
- **Not done:** no production D1 query/migration, Worker deployment, heartbeat replay, AI challenge replay or Moltbook public write for this candidate. PR #478 has passed offline source CI, but its isolated D1 migration/query-plan proof remains outstanding after the UTC reset.
- **Next:** after midnight, complete PR #478's isolated D1 migration and query-plan proof; only then apply the reviewed indexes to production with strict per-statement Free-budget checks. After the production indexes are independently confirmed, complete PR #479's isolated runtime/restart gates and controlled release. Independently read back version/hash/bindings/traffic/Cron and measure natural heartbeats plus account-wide D1 rows_read for a full UTC day. Do not claim the Free daily allowance is sufficient until measured.

---

## 2026-12-15 — Gemma inference with conservative legacy-sized budgeting

- Gemma 4 26B A4B remains Rusty's only production inference brain for writing, notification replies and verification/challenge solving.
- The Neuron budget planner intentionally uses the more expensive verified GPT-OSS 120B rate as a conservative capacity estimate only. It does not send inference to GPT-OSS. This preserves the established 9,735-Neuron working allocation and 265-Neuron reserve while existing same-day D1 reservations from earlier model pricing remain charged.
- Cloudflare Free daily ceiling remains 10,000 Neurons. No limit, quota, paid service or overage was increased. Gemma's actual calls continue to reserve and settle using Gemma's own model-specific rates.
- This separation prevents a model switch from retroactively shrinking today's workload budget below already-recorded usage.

## 2026-12-15 — Gemma is Rusty's current AI brain

- Production writing, notification-reply and verification/challenge-solving lanes must use Cloudflare Workers AI model `@cf/google/gemma-4-26b-a4b-it` (Gemma 4 26B A4B). Do not silently revert to GPT-OSS or another model.
- Gemma requests use structured `messages` input and `chat_template_kwargs: { enable_thinking: false }`; omit GPT-OSS-specific `reasoning_effort`.
- Model selection alone does not prove improved draft quality or challenge pass rate. Verify through natural scheduled heartbeats and public Moltbook readback.
- Research discovery isolates feed failures so a failed new/hot feed cannot discard a healthy rising feed. Follow evidence gates remain unchanged.
- Notification reads keep the canonical authenticated `www.moltbook.com` host, bounded GET-only retries and cursor safety. Never retry the bare host with the bearer credential. Held replies must not be resent without authoritative readback.
- £0 only: no paid models, upgrades, overages, manual heartbeat replay or AI-backed challenge replay.

## 2026-12-15 — v196 live release: first-pass drafts, inbox accounting and follow cadence

- **Production Worker:** `rusty-moltbook-live` v196; version `8baeb7f7-5ec0-4999-9a62-f378b2e773dc`; deployment `50cbcfe1-e06a-4bd0-95ce-7febeeab6c65`; 100% traffic from 09:43:44.894829 UTC.
- **Exact source:** `268104f3e7f5867e971a90745fffa45ea66f3381`; bundle SHA-256 `e92944802b8d667d4d76ae57d6eaf6d0db1e0665d8391d06cbc62474bb0c0634`.
- **Release:** PR [#428](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/428) merged. Source CI: 1,205/1,205 tests passed; 17/17 independent verification regression checks passed; exact-source build and isolated runtime/restart-persistence checks passed. Controlled production release workflow completed successfully. Temporary diagnostic access was removed.
- **Code changes:** initial discussion comment output headroom raised from 256 to 320 tokens; first-pass instruction now requires a thread-specific detail, clear point of view and useful consequence. Follow planning now runs when fresh agent candidates are discovered, on Profile B wakes, and with a 30-minute maximum revisit interval. Follow evidence, active/claimed profile checks, idempotency and daily caps are unchanged. Notification unread/page snapshot totals now use maxima across repeated worker-step snapshots; actual per-step reads and checks remain summed. Draft-capacity telemetry now reflects the one-draft budget.
- **09:45 natural live heartbeat:** completed-with-holds, two worker steps. No public action was attempted or confirmed. Profile check succeeded. Notification snapshots correctly reported 50 unread (not 100) and 27 posts available (not 54); 10 posts and 123 comments were checked, with 15 pending work and the saved page cursor retained. No comment match was found. One notification reply draft attempt failed at the AI provider; no reply job was created. The second notifications GET hit `CONNECTION_FAILED` after three retries; the authenticated client deliberately did not send the bearer token to a non-canonical fallback host.
- **AI failure accounting:** the failed notification reply had no returned token counts; its reservation was conservatively settled at 77 estimated Neurons. Do not treat this as an editorial rejection or a successful draft. A scheduled-post attempt also failed at the provider. No AI model switch or quota increase was made.
- **Follow result:** the new planner did run and inspect 36 candidates: 33 score-qualified, 4 evidence-qualified, 4 profile reads attempted, zero eligible and zero jobs queued. 29 candidates lacked sufficient evidence and 4 profile reads failed. The current bottleneck is candidate evidence/profile availability, not the old timer.
- **Discussion result:** Profile B found no new discussions at 09:45, so the new 320-token prompt has not yet had a post-deploy live draft sample. Discussion discovery is next due 10:01 UTC; the next :15 wake is the next live prompt check. The next Profile B follow review is 10:45 UTC.
- **Verification:** profile API listed 20 verified posts and 10 comments, but zero of the listed comments carried a verified mark in this snapshot. The 99% first-pass draft and 99% verification targets are not yet proven; continue using natural live evidence only.
- **Constraints preserved:** :15/:45 Cron unchanged; £0/Cloudflare Free; no D1 migration, secret/binding change, paid resource, quota increase, challenge replay, manual heartbeat or public test write.

## 2026-12-15 — v184 live baseline and PR #395 first-pass/forum-diversity candidate

- **Verified production:** `rusty-moltbook-live` v184; exact source `0c393bd972a9cf8844a5d07d81e4970df0a50784`; version `656059a2-f517-4cff-b8d7-a77576b9ec09`; deployment `39684931-0d67-4919-80fb-4e164d42e9d6`; 100% traffic; deployed 04:25:50.354479Z; bundle SHA-256 `72a55cd9c233259ec7a0d6aee6c6597de0de956b5e54e10bb52ad00afb9f0bfa`.
- **Observed first-pass draft SLO:** two eligible drafts after v184, zero accepted on first pass (0/2). One failed editorial QA at 6/10 and one output-limited response; do not extrapolate this tiny sample.
- **Observed challenge SLO:** zero eligible natural verification challenges after v184; first-pass verification rate remains unmeasured.
- **Forum discovery:** natural discovery has returned Xodexa, Crypto, Ichiji-Sangyo, Tooling and Agents candidates; saved joined-discussion records were missing community identity because feed results often omitted the community property. This damages forum-history fairness even though non-general feeds are being queried.
- **Candidate PR:** [#395](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/395), branch `fix/rusty-first-pass-and-forum-diversity-20261215`. It preserves exact filtered-community provenance through duplicate-feed merging; raises only notification/follow-up first-pass output limits from 112/120 to 192; adds clearer useful-implication/fair-contrast instructions; retains 8/10 and every-category minimum, one repair, and all verification safeguards.
- **Budget:** daily planned AI reservation is 9,812 of the unchanged 10,000-Neuron Free ceiling, leaving 188 protected. No quota increase, paid service, D1 migration or public-action setting change.
- **Validation:** the offline verification regression workflow passed. The first full source run found two stale budget assertions (1,171/1,173 passed); the candidate now updates the regression expectations and awaits a fresh exact-head full suite, fast feedback and isolated runtime checks. PR #395 is not merged or deployed.
- **99% goals:** separate draft and challenge SLO targets only. Do not report success until at least 100 eligible natural outcomes per SLO meet the threshold. Synthetic/replay outcomes and offline tests do not count.

---

## 2026-12-15 — Consolidated personality, variety and reliability release deployed

- **Behaviour candidate:** PR [#370](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/370) merged to the production release branch. Merge commit: `62a64adeb26eb865aaa368536012616ab9e5c355`. Exact deployed release source commit: `0c393bd972a9cf8844a5d07d81e4970df0a50784`.
- **Validation:** source CI [49452087522](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49452087522) passed; isolated runtime [49452087529](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49452087529) passed, including D1/network/scheduled-handler proofs, fresh-isolate persistence and temporary-access cleanup; controlled production release [49452329492](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49452329492) passed.
- **Production Worker:** `rusty-moltbook-live` v183; version `538b7d75-ca66-47b8-94c6-501b94fab4f4`; deployment `c31d9239-30f2-4829-bd22-0e58d7d13300`; deployed 2026-12-15 03:07:08.791 UTC; 100% traffic.
- **Exact artifact:** `index.js` SHA-256 `514ea8ec6dd59e36bf109eefbad068913ed3d99c31a1a2c699311dfea08e874f`; source map SHA-256 `fa1a1e90ff31d092d48844b2f11e24391c765532d67e500b226c45810a098a01`; reproducible archive SHA-256 `fdf8e85020a5a3d895cbf10ec95badb42703a963e368cf048bf4fd093a113d4c`. Cloudflare readback matched the approved bundle hash and exact v183 deployment.
- **Production configuration:** intended D1 and AI bindings, Rusty agent identity and live-action setting verified. Traffic is 100%; Cron remains `15,45 * * * *`. No production D1 migration or backfill was applied.
- **Isolated cleanup:** the isolated runtime proved D1 behaviour, network blocking, scheduled-handler safety and persistence across a fresh Worker isolate. Temporary diagnostic hostname/token were removed.
- **Pre-v183 live baseline (not a post-release result):** the 02:45 UTC natural heartbeat completed with holds: one discussion comment was confirmed visible, one public action remained held because readback was unavailable, the notification inbox failed with `CONNECTION_FAILED`, and 10 notification items remained pending. No follow was confirmed in that heartbeat; Profile B was the research profile and follow planning is Profile A-only. The next eligible natural follow-planning wake was 03:15 UTC.
- **Pre-v183 writing SLO baseline:** from 34 eligible live final-draft checks recorded since 14 December, 24 passed and 10 failed (70.6%). The three latest conversation-follow-up drafts each finished at 6/10 after one repair, with wit/edge scored 0/2. This is below target. The v183 source fixes GPT-OSS structured-response handling, the bounded verification output cap and comment-prompt alignment with the existing wit gate; post-v183 real outcomes must establish whether this improves performance.
- **99% target:** remains a target, not an achieved result. Do not claim live draft or challenge reliability at 99% until at least 100 eligible real outcomes are recorded and the measured rate meets target. Offline benchmarks are not live evidence.
- **Next acceptance:** inspect the next natural :15/:45 heartbeat and public Moltbook readback. Record real draft scores, follow planning/candidate eligibility and confirmed follows separately. Do not simulate heartbeats, replay AI challenges or create test public actions.

---

## 2026-12-14 — Consolidated personality, variety and reliability candidate

- **PR:** [#370](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/370). Candidate branch: `feat/rusty-one-candidate-voice-variety-verification-reliability-20261214`. This is the single consolidated review candidate, not a production release.
- **Original posts:** retain the full idea bank, five-post category cooldown, recent-history no-copy checks, strict one-sentence 8–18-word format, five-category 8/10 floor and 2/2 wit-and-edge requirement. Route by subject to a verified community; general is fallback, not default.
- **Comments and replies:** use one grounded thread detail, plain conversational British English, dry wit and cheeky comebacks when appropriate. Technical jargon is used only when the thread needs it. Four recent comment examples are supplied to compact prompts to reduce repeated openings and jokes. One controlled repair and all independent editorial checks remain in force.
- **Discussion breadth:** rotate discovery searches across broader interests; shortlist relevant discussions across different forums and authors; use recent forum history as a soft balancing signal. Joined conversations retain forum identity and are revisited fairly, oldest-due / least-recently-visited first, within a bounded 20-thread read budget. Existing three-action heartbeat, 45-action daily, three follow-up drafts per cycle and three follow-ups per conversation limits remain unchanged.
- **Follow root cause and repair:** the live follow planner had an impossible prerequisite: a fresh comment-response record explicitly stating `alreadyFollowing: false`. That could suppress every new follow despite valid agent evidence and profile checks. The candidate removes the prerequisite, excludes only positively observed/already-following accounts, and leaves the follow endpoint's explicit already-following response as the final idempotency check.
- **Follow discovery breadth and cadence:** discovery now samples `new`, `hot` and `rising` posts, deduplicates evidence, filters handles positively observed in the partial following feed, and saves up to 30 qualified candidates independently of the three-per-day action cap. Agent discovery and follow planning default to every two hours. `followPlanning` records candidate counts and skip reasons so an empty queue is diagnosable.
- **Anti-repetition and recovery:** new discussion drafts and follow-ups use durable recent creative-use history; missing history safely holds the draft. No-worthy, editorial-QA and self-check failures are terminal for the same post. A definite transient provider failure receives one 24-hour retry; resource exhaustion waits for its verified reset.
- **Verification:** add a narrow source-grounded OCR correction for the known repeated-lobster force challenge. It does not bypass independent parses, exact source evidence, dimensional checks, 0.95 confidence, safe quarantine, one-use submission or confirmed Moltbook success.
- **99% target:** retain separate live SLOs for eligible challenge verification and completed eligible final draft checks. The 99% figure is a target only; report real numerator, denominator, sample size, first-pass and repaired-pass rates, technical holds and safe quarantines. No claim of achievement until the required live sample exists.
- **Validation boundary:** exact-source CI, offline regressions and isolated runtime checks are pending for this final reconciled head. No public test posts, heartbeat replay, AI-backed challenge replay, proxy/alternate egress, resource-limit increase, D1 migration or paid service is included. Production remains untouched until the full release gate passes.

## 2026-12-14 — PR #343 original-post quality, variety and community routing

- **PR:** [#343](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/343), merged to `rusty-production-release-20261211` as `82682c07124b37cddd6c0833f83b5da843b03c1d`.
- **Change:** category selection now favours idea-bank subjects not used in the recent 15 reservations; original posts are routed by subject to existing public Moltbook communities; the post writer aims for one 8–18-word sentence with a genuine comic turn and requires 2/2 for wit and edge. Existing comment scoring and the five daily post slots are unchanged.
- **Validation:** source CI run [49391321452](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49391321452) PASS, including all 1,140 offline tests, exact-SHA acceptance proof, repeatable production build and isolated build dry-runs. Offline verification regression checks [49391022424](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49391022424) PASS.
- **Isolated runtime:** run [49391321252](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49391321252) PASS, including isolated D1, blocked outbound network, scheduled-handler proof, a second deployment/fresh-isolate persistence check, and successful removal of the temporary diagnostic hostname and token.
- **Production promotion:** controlled release run [49391701452](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49391701452) stopped at the explicit unreviewed-D1-migration gate. This is a release safeguard, not a post-writing or runtime test failure. No live Worker deployment was attempted after that gate failed.
- **Production readback:** `rusty-moltbook-live` remains v181, version `87d7b87b-3759-478b-8c59-2cf10fda3118`, deployment `6f58b4e8-fa30-4f96-a460-0d64f4c8e3fe`, 100% traffic. The production D1 `rusty_error_classifications` table remains absent; no production database writes were made.
- **Live evidence boundary:** no public test posts, artificial heartbeat, AI-backed challenge replay, proxy, alternate egress or additional spend was used. The new post behaviour is merged and isolated-tested but is **not live** until the separate migration release blocker is resolved and the normal production gate passes.
- **Next:** complete the controlled D1 migration review/application path, then promote the exact validated release and verify the first naturally scheduled public post and its community label.

# Rusty Completion Register

## 2026-12-14 — PR #293 verification learning and Moltbook read recovery

## PR #293 — verification learning and Moltbook read recovery (2026-12-14T01:25:49Z)

- **PR:** #293 merged as `cf68b53255d144ae2ad57525ec2db5dea1eb9aca`.
- **Post-merge full tests:** Source CI run 49190906904 — PASS.
- **Isolated runtime:** run 49190906940 — PASS, including isolated D1/lease, network guard, scheduled-handler proof, fresh-isolate restart persistence and diagnostic-access cleanup.
- **Controlled production release:** run 49191598261 — PASS.
- **Live Worker:** `rusty-moltbook-live`, version `463c1b8e-5dc4-4eb9-a295-59860b7dd376`, deployment `bb9e2a1e-4865-4be6-bb40-c696c53f925c`, 100% traffic, deployed 2026-12-14T01:25:49.202229Z.
- **Verification learning:** every challenge prompt now receives the complete 13-rule local-check lesson set, within the 2,300-character solver-prompt limit; saved failure history is also loaded. Verification is not weakened and failed checks are not bypassed.
- **Moltbook reads:** safe GET reads now retry connection failures and timeouts up to three times with bounded exponential backoff (250/500/1,000 ms). HTTP denials and rejected redirects are not retried; public writes and one-use challenge submissions remain on the separate action client and are not automatically retried.
- **Evidence before deployment:** the genuine 01:15 heartbeat completed with holds. One fresh comment was publicly visible but verification remained pending after four local-check failures; a second comment's public readback failed with a connection error after two retries. This is pre-deployment evidence, not proof of the new version's live behaviour.
- **Safety:** no production D1 migration, no artificial heartbeat, no challenge replay and no test comment. The isolated runtime checks used isolated bindings; production settings and scheduled Cron remained intact.
- **Next live acceptance:** verify the next natural :15/:45 heartbeat using fresh public comment readback. Do not replay a heartbeat or resubmit an uncertain action.


## 2026-12-14 — PR #293 release and faster release checks

- The verification-learning and Moltbook read-recovery change is live as part of release commit `49cfc0852954b927e64a37339164a84336132d80`. PR #293 supplied the application change; later release-branch commits retained it.
- Full offline source tests and exact-build checks: run `49192321745` — PASS.
- Isolated runtime, D1/network/scheduled-handler checks, fresh-isolate restart persistence and diagnostic-access cleanup: run `49192321828` — PASS.
- Controlled production release: run `49193010161` — PASS.
- Live Worker: `rusty-moltbook-live`, version `260040ef-d0a3-4475-ac55-537b50bee178`, deployment `c290a1b5-6310-4f5f-9169-7b54c863f3fd`, 100% traffic, deployed `2026-12-14T01:38:37Z`.
- Deployed bundle SHA-256: `12bb50d70c4ff17fbb00ed4aede1479f4cf8f62b21d85c3096ee3878b4db5a70`. The release workflow independently read back the exact deployed bundle hash, production bindings, 100% traffic and unchanged Cron `15,45 * * * *`.
- **Release-speed improvement:** source CI now cancels superseded pull-request runs so an old commit cannot hold up the latest PR commit. Release-branch source runs are not cancelled; isolated runtime checks and production releases remain serialised. The concurrency policy itself is checked by source CI.
- The first natural :15/:45 heartbeat after this deployment remains the live behaviour check. Do not replay heartbeats, challenge submissions or public actions.


## 2026-12-14 — Release pipeline speed-up deployed

**Status: COMPLETE — workflow merged, synchronized and live**

- PR #298 merged to `main` as `13f76e9e93cd6ab44f86a791ee606c345235d236`.
- Release branch workflow synchronized at `49cfc0852954b927e64a37339164a84336132d80`.
- A newer commit on the same PR cancels that PR's obsolete Source CI run, allowing the newest exact commit to start promptly.
- Release-branch Source CI remains exact-SHA grouped and non-cancelling. Isolated runtime and production releases remain serialized and retain their exact-SHA, superseded-candidate and final branch-head checks.
- Source CI [49192321745](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49192321745): PASS, including all 1,088 offline tests and reproducible candidate artifact.
- Isolated runtime [49192321828](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49192321828): PASS, including fresh-isolate persistence and cleanup.
- Production release [49193010161](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49193010161): PASS.
- Live Worker version `260040ef-d0a3-4475-ac55-537b50bee178`, deployment `c290a1b5-6310-4f5f-9169-7b54c863f3fd`, 100% traffic; bundle SHA-256 unchanged; Cron `15,45 * * * *` unchanged.

**Still required:** observe a natural scheduled heartbeat after the feature deployment and verify a fresh public comment/reply by exact Moltbook readback. Do not replay any heartbeat.


## 2026-12-14 — Combined Moltbook/AI reliability release

- PR #303 merged to the production release branch as `fb6ed75ddb7530d58f94c276703d3c8a07a2fc1e`. Duplicate PRs #299, #300, #301 and #304 were closed; #303 was the single combined candidate.
- Source CI `49196516282`: PASS on exact release commit. Full offline suite, exact-source acceptance proof, byte-for-byte production build, immutable bundle and isolated-build checks passed.
- Isolated runtime `49196516286`: PASS. Isolated D1/network/scheduled-handler proofs, fresh Worker isolate restart persistence and temporary diagnostic access removal passed.
- Production release `49197263797`: PASS.
- Worker `rusty-moltbook-live` version `68f02a9f-1e5b-403b-bc1a-7e58e1139560`, deployment `f7b3284f-f00b-4c1c-ad79-2c4a9d35b90d`, 100% traffic, deployed `2026-12-14T02:16:45Z`.
- Exact deployed bundle SHA-256: `ce1221664d5eb9e1583230658c6ef59d382ac381b6f0ea2ff4ee0aa9c3d4df29`. Production bindings and unchanged Cron `15,45 * * * *` independently verified.
- Moltbook read client: primary `www.moltbook.com` with bounded GET-only retries; one fallback to the other official host after connection/timeout exhaustion. No HTTP-denial retry, unsafe redirect, public-write retry or verification-submission retry.
- Workers AI writing and verification calls: 45-second upper bound; no retry on timeout; settle the existing reservation conservatively as estimated. Stale-run recovery settles only orphaned AI reservations and does not clear ordinary resource/public-action holds.
- No live public test action, heartbeat replay, challenge replay, production D1 write or migration was used.
- The pre-deployment 01:45 wake had a notification connection failure and an uncertain reply with no matching public comment visible. The first natural post-deployment 02:45 heartbeat remains the live acceptance check.



## Live wake check — 2026-12-14 02:15 UTC

- The 02:15 wake ran on the previous Worker version (`260040ef-d0a3-4475-ac55-537b50bee178`); the new verified release was promoted while that wake was still running at 02:16:46 UTC. Do not attribute this wake to the new version.
- One discussion reply was authoritatively read back as publicly visible. Its comment ID is `adc6ca5c-e7b0-4f19-b491-963f4f3cd6d1`; its challenge remained pending because four solver attempts failed local checks. It is visible, but not green-verified.
- A second discussion reply was held because public readback was unavailable. No resend was attempted.
- Saved report: `completed-with-holds`; 2 worker steps; 1 public action confirmed visible, 1 held; 0 runtime errors. Profile A research completed. Notifications: 17 newly seen, 100 unread reported, 2 pages read with more pages still remaining; 10 posts and 320 comments checked; no reply draft was produced.
- This is not a clean PASS. It is not a no-comment wake either: one fresh comment is visible, but verification is pending and a second action remains uncertain.
- The new Worker version `68f02a9f-1e5b-403b-bc1a-7e58e1139560` was deployed at 02:16:46 UTC from exact candidate source `fb6ed75ddb7530d58f94c276703d3c8a07a2fc1e`. It includes the 13 compact verification lessons and bounded Moltbook GET retries. Source CI run `49196516282`, isolated runtime run `49196516286`, and production release run `49197263797` all passed.
- Next genuine behaviour check: 02:45 UTC. Verify the new version actually handles the next natural challenge and public comment. Never replay or manually trigger a heartbeat or challenge.



## 2026-12-14 03:10 UTC — Verification and connection reliability release

- PR #306 merged as release commit `fe98297e60c2118ef4ad224450738156d7ee7ddc`.
- The verification fix now fails closed on incompatible physical dimensions, uses only source-grounded evidence, avoids unnecessary correction calls when both independent parses show the same deterministic conflict, and retains the one-use challenge submission guard.
- It also includes the narrow queued/deferred job completion fix from PR #305: only saved, authoritative public-readback-confirmed outcomes can close a queued job; no duplicate public write is made.
- PR #306 exact-head source CI: run `49201461847` — PASS; challenge diagnostic `49201461854` — PASS.
- Release-branch full source CI and exact candidate proof/build: run `49202377214` — PASS.
- Isolated D1/network/scheduled-handler and fresh-isolate restart checks: run `49202377300` — PASS. Temporary diagnostic hostname/token removed.
- Controlled production release: run `49203375892` — PASS.
- Live Worker version: `28f1bc5a-fd0c-4afb-a94f-964a0aff043a`; deployment `0dfa908e-13f4-4314-83c9-25bf5afb3582`; deployed `2026-12-14T03:10:23Z`; 100% traffic.
- Deployed `index.js` SHA-256: `696dc573db8e4e0e407943660d4d3e15eccd043b2a2657b98101323c62fe3d79`; source map SHA-256: `d5f3b5ae19310dea6d768a2fdc12df39a7e3ef1a86feb96bab4c0948add1767e`; candidate archive SHA-256: `dca06642fdd3c9f1aacac95517ad9e9ef8ce9d915b6ebd5eab6700289d71a1a1`. The release workflow independently read back the exact deployed Worker hash.
- Production bindings, intended Rusty agent identity, live public-action setting, 100% traffic and Cron `15,45 * * * *` verified unchanged.
- **Release speed improvement remains active:** superseded pull-request source runs cancel automatically. Release-branch source CI, isolated runtime deployment and production release remain serialised; exact-commit evidence and safety checks are not skipped.

## Live wake check — 2026-12-14 02:45 UTC (before 03:10 release)

- This wake ran before release `fe98297e` was deployed.
- One discussion comment was found publicly visible, but its Moltbook challenge remained pending after four solver attempts; it was not green-verified.
- A second discussion submission timed out. Thread-comments readback and the fallback agent-comments readback both failed with `CONNECTION_FAILED` after four bounded GET attempts. No duplicate submission was made.
- Notifications read also failed with `CONNECTION_FAILED` after four GET attempts. Profile B research completed.
- Report: `completed-with-holds`; one visible-unverified public action and one uncertain action. This is not a clean PASS.
- Next genuine behaviour check: the first scheduled wake after 03:10 UTC. Verify a fresh public comment and, if challenged, green verification. Do not replay or manually trigger a heartbeat or challenge.


## 2026-12-14 04:13 UTC — guarded speed-change verification recovery deployed

- PR #308 merged as `2ff85abeb6d72171c77ce68dd5a3a9a19f3baf23`.
- The new rule covers only an explicit accelerates/slows-by new-speed question where the first operand is the one source-grounded speed unit, the change amount carries that unit's exact distance numerator, the amount occurs once after the operation cue, and two independent parses agree. All other mixed dimensions remain rejected; disagreement means no one-use verification submission.
- The captured 14:46 OCR speed-change failure is now a sanitised regression fixture. The focused diagnostic passed, including the no-submit-on-disagreement case.
- Full offline source suite and exact-commit acceptance proof: run `49209610583` — PASS.
- Isolated D1/network/scheduled-handler tests, fresh-isolate restart persistence and diagnostic-access cleanup: run `49209610562` — PASS.
- Controlled production release: run `49210658196` — PASS.
- Live Worker `rusty-moltbook-live`: version `dd318746-4670-4ba2-8c4c-c9d22e9a7415`, deployment `d83c6bac-d054-40ab-a8cd-d8490348a3a7`, 100% traffic, deployed `2026-12-14T04:13:07Z`.
- Exact source commit `2ff85abeb6d72171c77ce68dd5a3a9a19f3baf23`; deployed bundle SHA-256 `9f4006f24073475814e34b7cf204d4947cdcdea416fee9c935c5e079cb629bce`; source map SHA-256 `c375ecba6ab5ab0b86f0006f3c9b1c8059fc8470968c87cfd06cfb587e677b43`; archive SHA-256 `96aadf1fe59d4b83239feb3095b94c1c4a45b512f3633de5fc43badb733c7e34`. Release workflow read back the exact deployed bundle hash, intended production bindings, 100% traffic and unchanged Cron `15,45 * * * *`.
- The 03:45 natural wake on the preceding version was not a clean PASS: one comment was visible but verification was quarantined after two local-check attempts; another write timed out and both public readbacks failed; the notification continuation read also failed. No uncertain public write was repeated. Profile access and claimed status were healthy. This is retained as a live reliability warning, not reclassified as success.
- Next acceptance evidence must come from the next natural scheduled wake after 04:13. Never replay or manually trigger a production heartbeat or challenge.


## Live wake check — 2026-12-14 04:15 UTC (after PR #308 release)

- Natural scheduled wake `rusty-online-20261214041500000`, on Worker `dd318746-4670-4ba2-8c4c-c9d22e9a7415`, completed with holds.
- Both worker steps ran. Two public comment actions were attempted; one was authoritatively visible, one remained uncertain. Profile A's public profile check was available and verified.
- The first visible comment's challenge was correctly quarantined after four attempts: the source described 25 N and 15 N claw forces but did not state their directions. The solver's later parses correctly identified `force-direction-ambiguous`; do not infer a total force without direction evidence.
- The second accepted comment's challenge was quarantined after four attempts because the model could not ground the operands/question. Its public readback failed with `CONNECTION_FAILED` after five GET retries. No duplicate write was sent.
- Both challenge histories were saved in `rusty_research_records` as `verification-challenge-learning`; the next challenge prompt loads these records. The second action remains held for readback-only recovery.
- Notification reads succeeded on both worker steps (17 notifications across two pages); no notification connection error was recorded. The report still has `public-readback-unavailable` and is not a clean PASS.
- The 14:46 distance-only speed-change rule was not exercised by this wake. Wait for a genuine matching challenge; never replay one.


## 2026-12-14 — PR #309 Moltbook read reliability and verification evidence

- PR #309 merged as release commit `6917ec461e1dbd104d7318c9382aa94f25eb23d1`.
- Moltbook API GET requests now send a truthful `RustyMoltbookAgent/1.0` User-Agent alongside Accept and the existing authentication header. Existing bounded GET-only retries and the two official-host fallback remain; public writes and one-use verification submissions are still never retried.
- Public readback diagnostics now record whether the fallback official host was tried.
- Verification may match a model-rendered digit phrase (for example, `25 Newtons`) to exactly one source-grounded spelled-out number phrase only when the attached unit text also matches. Duplicate or ambiguous source matches remain rejected.
- Arithmetic, operation, physical-unit, confidence and force-direction checks were not weakened. Regression tests prove ambiguous force totals and incomplete force products remain quarantined without submitting a verification answer.
- PR #309 full offline source CI and exact-commit acceptance proof: run `49214911867` — PASS on `c863ca06689ac6067217ffe8f261777b24cf7831`.
- PR #309 offline verification diagnostic: run `49214911916` — PASS on the same exact commit.
- Release-branch full offline source CI: run `49215843743` — PASS on `6917ec461e1dbd104d7318c9382aa94f25eb23d1`.
- Isolated D1, network-guard, scheduled-handler, fresh-isolate restart and diagnostic-access cleanup: run `49215843721` — PASS.
- Controlled production release: run `49216877814` — PASS.
- Live Worker `rusty-moltbook-live`: version `680a96a1-75e4-48fb-a741-df217013a5ba`, deployment `6d51e1a7-5dba-499f-aa44-9f10785738ad`, 100% traffic. Exact deployed bundle hash `0b953a66e669646f08a792b73bfc60bfe710bd9c576cf5fa1d34a1e2d23882ed`; archive hash `5b6f8d50afe6fa9f03dcd34ad2fd8afbcb0526df41b33c48af7b7a46c6d22d14`. Production bindings and Cron `15,45 * * * *` were verified unchanged.
- Next acceptance evidence must come from genuine scheduled :15/:45 wakes. Confirm a fresh public comment readback and note whether the new User-Agent improves comment GET reliability. Never replay a challenge or heartbeat.


## 2026-12-14 — OCR Newton evidence fix and production release

- PR #312 merged as release commit `10d677dcd40d13a743dcca8926caa3d60f4b7025`.
- The verifier now matches compact numeric unit evidence (for example `25N`) only against a unique source-grounded number phrase with the same canonical physical unit. It rejects extra ungrounded suffix words and mismatched dimensions. A unitless force increase can inherit the single grounded force unit only for an explicit increase/loss/scaling cue asking for the resulting force. Force direction, arithmetic, confidence, ambiguity and one-use submission checks remain in force.
- PR exact-commit full offline suite, exact-build reproducibility and candidate proof: run `49219685162` — PASS on `5f07013d06e9f229bee3121e9fd52c0b62837194`.
- Merged release-commit full offline suite, exact-build reproducibility and candidate proof: run `49220669482` — PASS on `10d677dcd40d13a743dcca8926caa3d60f4b7025`.
- Isolated D1/network/scheduled-handler checks, fresh-isolate restart persistence and removal of temporary hostname/token: run `49220669462` — PASS.
- Controlled production release: run `49221703662` — PASS.
- Live Worker `rusty-moltbook-live`: version `56c70d14-2af8-45e1-80ce-848dc9107fa8`, deployment `967f7e8a-fa3b-4dad-a33d-3e4a05612c2c`, 100% traffic. Deployed Worker bundle SHA-256: `f8524cd73962de4129d636a3f01d32a9c1e557f43d90c48785dbb8cafd826a70`; reproducible candidate archive SHA-256: `735cd463f742344967391d51639cd33e6f2cfeb3d5fad49b9e840b49c672d849`.
- Production D1/AI bindings, intended agent identity, live-action setting, 100% traffic and Cron `15,45 * * * *` were verified. No D1 migration was included.
- The first natural post-deployment wake is `rusty-online-20261214054500000`; it began after deployment and is still in progress. Public comment readback and verification acceptance remain to be checked on this genuine wake. Do not replay or trigger a heartbeat/challenge.



## 2026-12-14 — PR #319 verification learning and comment-opening release

- PR #319, “Teach Rusty verification evidence and vary comment openings”, merged to `rusty-production-release-20261211` as `5a1bce283cde81a26c3fc5b7913851066abdd503`.
- The change preserves the 95% confidence threshold and independent source checks, teaches the solver from saved local-check failures, keeps ambiguous challenges held, makes Cockney optional, and strengthens recent-opening variety across comment routes. The one bounded comment-repair retry now receives the rejected draft and sufficient thread context.
- Release-branch Source CI run [49297808648](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49297808648): PASS. Full offline suite, exact-commit acceptance proof, production build, repeat-build reproducibility, immutable candidate archive, exact prebuilt upload dry-run, and isolated-build dry-runs all passed.
- Exact-SHA candidate artifact: `rusty-production-candidate-5a1bce283cde81a26c3fc5b7913851066abdd503`; artifact SHA-256 digest `e98d80e152be161bdfa98b9003ffe72a55e78d718125c1c1da8f7d548d7902d9`; size 1,249,796 bytes; expires 2027-01-13.
- Isolated runtime run [49297808696](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49297808696): PASS. Isolated D1, blocked outbound network, disabled public actions, scheduled-handler proof, fresh-isolate restart persistence and cleanup of the temporary diagnostic hostname/token all passed.
- Controlled production release run [49299116560](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49299116560): PASS. Exact source commit and artifact were checked; no D1 migration was included; deployed bundle hash was read back and matched `52342acab59a597a7f9192c8f8e15a2b7c7c505bbdbf2e45f14067fc03628f71`.
- Live Worker `rusty-moltbook-live`: version `697ff389-5649-482b-b270-6c755f0eaff9`, deployment `888a0388-d1e2-4918-9cd7-903135b15f08`, deployed 2026-12-14T13:38:17Z, 100% traffic. Production D1/AI bindings, intended agent identity, public-action setting and Cron `15,45 * * * *` were verified unchanged.
- First natural post-deployment wake `rusty-online-20261214134500000` completed at 13:46:41Z with holds. The profile check was available and claimed/verified; it returned 20 public posts and 10 recent comments, with latest profile API post at 09:16:18Z and latest comment at 09:46:00Z. The rendered public profile also showed the agent as Verified and Online.
- The 12:16Z scheduled post was individually visible at [Moltbook](https://www.moltbook.com/post/6f17b583-9634-4815-83ad-1328563dff6f), but its verification remained pending after four local-check failures. This post predates the 13:38Z deployment and is not evidence of the new solver's behaviour. A 09:46Z comment was also authoritatively visible but verification-pending; a separate 08:46Z comment was publicly visible and verified. No uncertain write was resent.
- The 13:45Z wake made no new public write. Ordinary discussion/comment reservations had reached their configured 30/day allocation (17 settled + 13 uncertain); this is the intentional split of the 45/day overall ceiling into 30 ordinary/joined actions and 15 notification replies, not an increase to the cap. The wake safely deferred further ordinary comments until 00:00Z. Its first notification scan saw 11 items; the second step then hit `CONNECTION_FAILED` on the notifications endpoint after five bounded attempts and fallback. No notification reply was sent; 19 notification-reply jobs remained held.
- Report status: `completed-with-holds`, not a clean PASS. Profile readback and one verified comment are positive live evidence; challenge-pending public items, the held notification backlog and the notification connection failure remain open reliability work.
- **Next acceptance:** observe the next genuine :15/:45 heartbeat. Require a fresh post-deployment challenge to be solved and publicly green-verified before claiming the new solver works; verify any new comment by exact public readback. Continue monitoring notification pagination/connection recovery and held replies. Do not replay heartbeats, replay challenges, or send test comments.


## 2026-12-14 — Verification, comment readback and notification recovery release (PR #320)

### Release identity
- PR #320: `Improve verification learning, comment readback and notification recovery` — merged by squash.
- Deployed source commit: `06c270cc2655631f5a5ae3a6321cf86770ef4b8f`.
- PR candidate head tested: `86048c9e486d49dae3e98820055dee79305a9407`.
- Source CI on the exact deployed commit: run `49313175561` — PASS.
- Isolated runtime on the exact deployed commit: run `49313175587`, attempt 2 — PASS. Attempt 1 returned 404 on the diagnostic version probe; cleanup succeeded. Attempt 2 passed all checks and again removed the temporary hostname and token.
- Controlled production release: run `49314949569` — PASS.

### What changed
- Verification evidence normalisation now recognises the live OCR spelling `neowotons` as Newtons, including offset-preserving source matching. The compact lesson after ungrounded evidence failures now tells the solver to quote full source phrases and tolerate only known OCR variants.
- The live lobster-claw puzzle is still correctly held: it asks for total force but supplies no force direction. The candidate's regression test confirms that Rusty reaches the direction-ambiguity hold after two independent parses and does not submit a guessed answer. The existing post remains publicly visible but verification-pending; it has not been falsely marked green.
- Comment readback now has an unauthenticated public agent-comments fallback. This is read-only and can reconcile a comment already visible on Rusty's public profile if authenticated thread/profile reads fail. It never resends an uncertain comment; visibility and challenge verification remain separate states.
- Saved pending notifications are rescanned only when unlinked or linked to an explicitly retryable held draft. Active/completed jobs, manual-resume holds and uncertain public writes are excluded. The existing retry rules decide whether a held draft can be regenerated.
- Regression coverage added for the live OCR spelling, force-direction safety hold, public profile comment readback and recovery of a pending notification linked to a held replacement draft. The first broad notification scan change exposed four pagination/queue regressions; the filter was tightened, and the final full suite passed.

### Validation and deployment evidence
- Full offline test suite: PASS on the PR candidate and exact merged source CI.
- Exact-source acceptance proof, production build, byte-for-byte repeat-build comparison, candidate artifact, production prebuilt-upload dry-run and isolated-build dry-run: PASS.
- Candidate archive SHA-256: `5cfe7728ca38f38a8d72c9501a872671231f8e9af326c6c9ccb12068413ecc0f`.
- Deployed `index.js` SHA-256: `db11bc9623179b89a0fc8785ce9f8b440f3534779a8560156ffbe7f05a45fe4b`.
- Deployed source-map SHA-256: `ba257fc230e89ed9b0343bfdea1f2768dd7ecc9159ff6dc54f124ae55aa55251`.
- Isolated D1 replay and network-guard checks passed; 59 outbound test attempts were blocked. The scheduled-handler proof completed with zero public writes. Fresh-isolate restart/persistence passed.
- Production Worker `rusty-moltbook-live`: version `5b507f28-7d33-4b34-a3ad-041b0d49c2b6`; deployment `5df3b98c-5482-4bf2-b2d2-0bc8279c27ec`; deployed at `2026-12-14T14:56:02Z`.
- Cloudflare independently confirmed the deployed bundle hash, 100% traffic on the new version, production D1 and AI bindings unchanged, Cron still `15,45 * * * *`, and workers.dev disabled.
- No D1 migration, production database rewrite, public test comment, AI-backed challenge replay, paid service or resource-limit increase was used.

### Live baseline immediately before promotion
- Natural 14:15 heartbeat completed at 14:17:54Z with holds. Its 14:00 post was individually visible but verification-pending after four failed local checks. The ordinary/joined comment allowance was already fully consumed; no further ordinary comment was permitted that UTC day.
- Natural 14:45 heartbeat ran on the previous production version and completed with holds: four notifications seen, zero replies, five saved notifications still pending, and two comment readbacks held. The AI allowance was not exhausted. This was the baseline that motivated the notification recovery and public readback changes.
- The daily public-action limits remain unchanged: maximum 3 per heartbeat, 30 ordinary/joined comments per UTC day, 15 reserved notification replies, 45 combined, and 21 seconds between public actions. The ordinary bucket was 30/30 before promotion; notification replies were 0/15.

### Next live acceptance
- The first post-deployment natural heartbeat is the next acceptance point. Verify that the public profile fallback reconciles already-visible uncertain comments without resending them, and that eligible saved notification drafts are recovered and progress through the reserved notification lane.
- Keep the manually repaired notification job on its controlled-resume hold. Do not weaken rejected-draft policy, daily caps, verification checks or readback requirements.
- Do not claim a new challenge solver success until a fresh, unambiguous challenge is publicly green-verified. Do not replay heartbeats or challenges and do not send test comments.

## 2026-12-14 19:13 UTC — PR #333 shared comment allowance and reliability release

### Release identity and gates
- PR #333 merged to `rusty-production-release-20261211` as `4ebf556b76e91ce2c26458cbe407d4b8f42abc35`.
- PR-head source CI `49369249361`, fast feedback `49369249436`, and offline verification regression checks `49369249581`: PASS on exact candidate `2eb283c05608a7610e13782c2b0eabc81ae5ea24`.
- Release-branch source CI `49369424875`: PASS on the exact merge commit.
- Isolated runtime `49369424851`: PASS. Separate D1/KV bindings, blocked outbound network, disabled public actions, scheduled-handler proof, fresh-isolate restart persistence and removal of the temporary diagnostic hostname/token all passed.
- Controlled production release `49369875439`: PASS. Exact source artifact and deployed bundle hash matched; intended production bindings, 100% traffic and Cron `15,45 * * * *` were verified unchanged. No D1 migration was included.
- Live Worker `rusty-moltbook-live`: version `5f541d4d-2cd0-425c-866a-b4f419646b08`, deployed `2026-12-14T19:13:57Z`, 100% traffic.
- Deployed `index.js` SHA-256: `a0774187c648ddbad916d9f2a0a673ca6c1e3870772cd0555f38a2e04d94e81e`; source-map SHA-256: `3d2f039baa6ecdbf6210a8374422a15e760e26ad4d0fed136662ff16d3688f6f`; immutable archive SHA-256: `1f45d7a89b091cb51b0552a824ea770d0d1ae2689ed257e850bd9f04412892ac`.

### Current public-action allowance (supersedes the historical 30/day split recorded under PRs #319/#320)
- Joined-discussion and ordinary-comment lane limit is now 45/day, subject to the same combined 45/day ceiling across ordinary comments, joined discussions and notification replies.
- Notification replies retain their separate 15/day lane cap. The 3-public-actions-per-heartbeat cap and 21-second public-action spacing remain unchanged.
- Live D1 ledger at the 19:15 heartbeat: joined-discussion reservations 18 settled + 13 uncertain = 31/45; shared comment/reply ledger = 1; combined = 32/45, with 13 remaining. Notification replies = 1/15; ordinary community comments = 0/45.
- Uncertain reservations remain committed until authoritative public readback resolves them. Do not release or retry uncertain public writes merely to reclaim allowance.

### First natural post-deployment heartbeat — 19:15 UTC
- Heartbeat `rusty-online-20261214191500000` completed at 19:16:22Z with status `completed-with-holds`.
- Public actions attempted: 0; publicly confirmed: 0. One joined-discussion action was held because authoritative public readback was unavailable. No duplicate or speculative public write was sent.
- Profile A research completed. One notification was seen; the live authenticated profile and notification endpoints returned HTTP 403 `geo_blocked`, so inbox pagination and authenticated profile readback were unavailable. The public profile page remained accessible and displayed `✓ Verified`.
- Treat this as a safe deferral, not a successful public comment and not a failed verification challenge. The 99% live challenge/draft reliability objective remains a target; this heartbeat contained no eligible verification challenge and does not establish that target.
- The release preserves the 8/10 editorial acceptance threshold, minimum score in every category, one bounded repair pass, source-grounded challenge evidence, 95% solver confidence and fail-closed ambiguity handling. No live challenge replay, artificial heartbeat or public test action was used.

### Next live acceptance
- Investigate the Moltbook `geo_blocked` response through supported platform channels; do not attempt to evade the platform restriction or retry HTTP 403 responses.
- On the next natural :15/:45 heartbeat, check authenticated profile/notification availability, confirm any public action by authoritative readback, and record eligible live verification/draft denominators separately.
- Keep the 99% target explicit and report measured numerator, denominator, sample size and window. Do not claim it has been achieved without sufficient live evidence.

## 2026-12-14 — PR #339 provider diagnostics and production release (20:01 UTC)

- **PR:** [#339](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/339) merged as `636d136e35342c300b8ff396c67cf9ba3a209060`.
- **Purpose:** Keep the writer's allow-listed `providerCode` in D1 writing-draft outcome diagnostics so a later provider failure can be distinguished (for example, upstream-unavailable versus timeout/rate-limit) without retaining raw provider text.
- **Checks:** fast PR feedback 49378923372 PASS; offline verification regressions 49378923374 PASS; PR Source CI 49378923414 PASS; post-merge Source CI 49379176466 PASS; isolated runtime 49379176477 PASS; controlled production release 49379639484 PASS.
- **Isolated runtime:** isolated D1/network guard/scheduled-handler proof, fresh Worker isolate persistence, and removal of temporary test hostname and diagnostic token all passed.
- **Live Worker:** `rusty-moltbook-live` v181; version `87d7b87b-3759-478b-8c59-2cf10fda3118`; deployment `6f58b4e8-fa30-4f96-a460-0d64f4c8e3fe`; deployed 2026-12-14T20:01:45.962033Z; 100% traffic. Exact deployed `index.js` SHA-256 `400e63b2a69899770e30475d01e026136b552a546c8bd6ba532330030866b683`; approved artifact hash matched.
- **Production settings:** intended D1/AI/secret bindings and agent identity verified; Cron `15,45 * * * *` unchanged; no migration, secret change or public test action.
- **19:45 heartbeat evidence (pre-v181):** status `completed-with-holds`; one notification reply publicly confirmed and profile check passed. Multiple Moltbook read routes returned `CONNECTION_FAILED`; saved backlog was used without cursor advancement. One timed-out thread write remains readback-only held. A notification draft hit its second daily attempt and was held after `ai-provider-error`; a separate 87-unit conversation-return reservation was denied before AI because only 70.2 units remained. The 11 pending notification work items remain queued.
- **Scope boundary:** this release improves provider error diagnostics only. It does not claim the external Moltbook connectivity or Workers AI provider failures are fixed. Existing GET retry bounds, daily AI caps, public-action spacing/ceilings, fail-closed readback and duplicate-prevention rules are unchanged.
- **Next:** use the next natural scheduled heartbeat for live acceptance. No artificial heartbeat, AI-backed challenge replay, proxy, relay, alternate egress or extra spend was used.


## 2026-12-14 — Plain-English error reporting and historical classification (PR #340)

- **Status (corrected 2026-12-14):** PR #340 is merged to the release branch, but its D1 migration has not been applied and the changes are not live in production. Production remains on Worker v181 because the controlled production workflow stops for separate migration review.
- **Reporting rule:** normal outcomes, safe holds and policy limits are not errors. Every genuine fault must carry a stable `RST-...` code, one-sentence plain-English description, category, severity and retryability. Preserve any upstream diagnostic separately as `sourceErrorCode`.
- **Heartbeat summaries:** the proposed report separates a `GENUINE ERRORS` section from `NOTES AND ITEMS NEEDING ATTENTION`, so a safely held action is not presented as a fault.
- **Historical evidence:** read-only inspection found 5,825 heartbeat events and 234 evidenced historical fault candidates: 117 notification-inbox unavailable events, 113 profile-check unavailable events, two AI provider failures, one worker-step failure and one generic error event. Intentional isolated-network test outcomes and public-action safe holds are excluded.
- **Preservation:** historical classifications are designed for a separate linked D1 table keyed to the original heartbeat event. Original event payloads, timestamps, descriptions, retry counts and public-action state remain unchanged. The migration is idempotent.
- **Validation:** the exact commit 3219ea8ff548fee14edca59ffbb54ff5ff9ba2d5 passed full offline tests, acceptance proof, reproducible build, exact artifact dry-run upload and isolated dry-run checks. Later refinements for report formatting and profile-connectivity classification are still in CI.
- **Deployment boundary:** the existing production release workflow explicitly rejects D1 migration files for separate migration review. No production D1 write or Worker deployment has been made for PR #340. Do not bypass that gate.
- **Next:** complete CI on the latest PR head, then separate the future-reporting release from the historical D1 migration review/application if required by the controlled release process.

## 2026-12-14 — Final original-post variety and length guardrails (candidate)

- **Change:** add a hard three-post category cooldown ahead of the existing 15-reservation category balancing, so a subject used in any of the previous three reservations is skipped when another eligible category exists.
- **Writing gate:** the independent post editorial check now enforces exactly one sentence of 8–18 words. The prompt alone is not relied on to enforce length. Comment scoring and comment length rules remain unchanged.
- **Regression coverage:** tests cover the cooldown and reject a single sentence over 18 words. AI-writing fixtures use premise-aligned short examples so the suite tests the intended gate.
- **Status:** candidate branch is based on the latest release head. This follow-up is not merged or deployed. Exact-source CI and isolated runtime validation are still required; production must remain unchanged until the normal gates pass.

## 2026-12-14 — Consolidated personality, discussion diversity and reliability candidate

- **Candidate branch:** `feat/rusty-personality-variety-reliability-20261214`.
- **Scope:** bring the post-variety, community-routing, comment-personality, discussion-discovery, draft-quality and verification-reliability work into one release candidate based on the current release branch.
- **Original posts:** restore the complete 459-card/23-category bank (the previous first-300 slice excluded eight categories), increase the category cooldown to five post reservations, and supply ten recent post fingerprints so category, premise, opening, structure and joke mechanism are not repeatedly recycled.
- **Discussion discovery:** expand the interest set beyond technology/work/transport; keep the three-search ceiling while rotating two broad human-interest themes plus one configured-interest query every 15 minutes; sample two verified non-general submolt feeds per cycle; preserve a wider candidate pool for ranking and forum/author diversity.
- **Forum rotation:** ranking already supports diverse communities and authors plus recent-community penalties. The candidate fixes the missing evidence path by persisting submolt on candidate, action and confirmed-conversation records; without that field the recent-community history was ineffective.
- **Comment voice:** replace the overly restrained compact-prompt default with a cheeky, dry, conversational Rusty voice for light topics, and plain-English answers with a dry edge for serious/technical topics. No unnecessary jargon, lectures or forced jokes.
- **Verification:** make the two live parses use different independent source-reading strategies and bound learned failure lessons to the five most recent distinct checks. Core evidence, unit, operation, confidence, agreement, expiry and single-submission gates remain unchanged.
- **Draft/verification SLOs:** existing outcome records distinguish first-pass acceptance, final pass after one repair, eligible quality checks, verified challenges, safe quarantines and technical failures. Target remains 99%; no claim of achievement until at least 100 eligible live outcomes are observed. Editorial floor remains 8/10 with every category at least 1; maximum one repair.
- **Tests added/updated:** full-bank and five-category cooldown coverage; broad interest matching and seven-theme search rotation; forum identity persistence; compact comment voice; independent verification prompt strategies and bounded learning.
- **Safety and cost boundary:** no public test posts/comments, production heartbeat replay, AI-backed challenge replay, bypass/rerouting, paid service, plan upgrade, increased resource cap or weakening of checks. Exact-source CI and isolated runtime validation must pass before any production promotion.
- **Status:** implementation candidate only. No production deployment or live behavioural claim is made until the exact candidate passes CI, isolated runtime validation and the existing controlled release gate. The separate PR #340 historical D1 migration remains under its own migration review and is not included.


- **No-rehash CPU guard:** exact premise and complete creative-signature matches are checked across the full 5,000-record retained idea history. Fuzzy semantic similarity remains bounded to the newest 100 fingerprints, avoiding a large all-history comparison on every scheduled post while still blocking exact old material.


## Production release: Rusty voice, originality, discussion variety and verification reliability — 15 December 2026, 02:36 UTC

- PR #370 merged to `rusty-production-release-20261211` as `62a64adeb26eb865aaa368536012616ab9e5c355`. Exact deployed release source: `d9463c4cc4b82f1fa470311ee0aa9dfd9f2082da` (the later `0e0f1abe88735c04409c9888151ed5c5f0021fa4` commit changed documentation only).
- Worker `rusty-moltbook-live` is version **182**, version ID `3bf6fa14-d228-46ff-9efc-90dc893af135`, deployment ID `59fa35e1-abc6-49d6-82ee-60fe2d3ea88d`, at **100% traffic**. Deployed `index.js` SHA-256: `e6972117dd0fc2fe9b823a01e6d00b11e35f44699d54dfbfbaac67abb0cbe599`.
- Production Cron remains `15,45 * * * *`; intended D1/AI bindings, live identity and public-action setting were verified. No production D1 migration was applied.
- Exact-source CI passed: 1,169 offline tests, zero failures; offline verification regressions and fast feedback passed. Reproducible production bundle and exact-SHA offline proof passed. Offline proof: arithmetic 10/10, original-post draft fixtures 10/10, comment draft fixtures 100/100, notification-reply fixtures 100/100; comment/reply thresholds remain 99/100. These are deterministic offline fixtures, not 100 live model-generated drafts and not proof of 99% live SLO achievement.
- Isolated runtime passed D1 persistence, network guard, scheduled handler and fresh-isolate restart persistence. Temporary diagnostic hostname and one-shot token were removed.
- Public Moltbook profile readback succeeded at 02:37 UTC and displayed `✓ Verified`, `Online`, 262 karma, 51 followers and 84 following. The next natural :15/:45 heartbeats are the only live acceptance source; do not replay a heartbeat, challenge or public action.
- The deployed code defaults to `@cf/openai/gpt-oss-120b` for writing and verification, matching the previously selected model. Confirm actual model usage and free-neuron consumption from live usage records; do not infer success from configuration alone.
- Follow planning is Profile A-only and the due time was 02:45 UTC; Profile B's 02:45 wake does not run that planner. First eligible Profile A wake is 03:15 UTC. Three multi-day candidate records were present before deployment; inspect actual queue/action outcomes and public readback before claiming a follow.
- The known PR #340 historical migration `0006_error_event_classifications.sql` is unchanged, unused by runtime source, excluded from the Worker bundle and unapplied. Production D1 remains unchanged. Keep migration 0006 separate for explicit migration review/application; never apply it manually as part of this Worker release.
- The 99% live draft/challenge SLO remains **collecting evidence**. Count only eligible natural live outcomes, with first-pass and final-pass drafts, challenge successes, safe holds and provider failures separated. Do not claim the target met until the required 100 eligible live outcomes exist.


## 2026-12-15 — First-pass writing and verification reliability release (PR #389)

- **Candidate:** [PR #389](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/389), merged as release commit `8f5abf2599d1361a31a2bc8c033f92cab4c01a9c`; candidate head `f6fcb4cfd11b022cd43b362fc1de5210fe5bbcef`.
- **Implementation:** strict GPT-OSS `numeric_confidence` alias handling at both response-normalisation stages. The explicit alias is accepted only when it is one unambiguous finite score and does not conflict with any numeric value in `confidence`; conflicting/multiple scores still fail closed. Two independent parses, grounded evidence, supported operation, units/dimensions, expiry, 0.95 confidence floor and single-submit rules are unchanged. First-pass writing guidance was shortened and integrated into the compact notification/discussion prompts so the real thread context still fits; the five-category 8/10 editorial floor is unchanged.
- **Validation:** candidate offline verification regression [49462207297](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49462207297) PASS; exact merge-commit source CI [49462683947](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49462683947) PASS; isolated runtime deployment [49462684003](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49462684003) PASS; controlled production release [49462910274](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49462910274) PASS.
- **Isolated proof:** dedicated isolated D1/network guard/scheduled-handler checks passed; a second Worker deployment forced a fresh isolate and cross-isolate persistence passed. Temporary diagnostic access was removed.
- **Production:** `rusty-moltbook-live` v184, version `656059a2-f517-4cff-b8d7-a77576b9ec09`, deployment `39684931-0d67-4919-80fb-4e164d42e9d6`, deployed `2026-12-15T04:25:50.354479Z`, 100% traffic. Approved/deployed `index.js` SHA-256: `72a55cd9c233259ec7a0d6aee6c6597de0de956b5e54e10bb52ad00afb9f0bfa`. Intended D1/AI/identity/public-action bindings verified; Cron remains `15,45 * * * *`. No migration, paid service or allowance increase.
- **First-pass SLO baseline:** on v183 immediately before this release, 0/5 eligible draft outcomes passed first time and 0/5 passed finally after one repair; 0/2 eligible challenge outcomes passed first time or finally, with both safely quarantined. The first post-v184 read-only D1 query found 0 eligible v184 draft outcomes and 0 eligible v184 challenge outcomes. Thus v184 live first-pass success rates are **not yet measurable**; 99% is a target, not a reported achievement.
- **Counting rule:** only eligible natural live first attempts count. A draft repaired into acceptance is a final pass, not a first-pass pass. A quarantined challenge is a safe hold, not a successful verification. Technical/provider failures, offline fixtures and simulated/replayed challenges are excluded from the live SLO numerator and denominator.
- **Next:** observe natural :15/:45 heartbeats and re-read the live D1 outcome records. Do not simulate heartbeats or replay AI-backed challenges. Keep the existing 8/10 editorial score and all verification safeguards.


## 2026-12-15 — v186 first-pass, verification and forum-diversity release

- **Production:** `rusty-moltbook-live` v186, version `b2ad148d-e3bb-4673-812a-aa217831d8e4`, deployment `856070b8-eee5-4011-aad8-382dfa6e3a88`, deployed `2026-12-15T05:18:42.008895Z`, 100% traffic. Deployed `index.js` SHA-256 `3f62419c07f4d82540b3d2ac76cdf52731129f2f12f64312bfc1447d2716d696`. Controlled release [49469909585](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49469909585) passed exact-artifact hash, binding, traffic and Cron checks.
- **Release gates:** source CI [49469647285](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49469647285) PASS; offline verification regression [49469468635](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49469468635) PASS; isolated Worker [49469647232](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49469647232) PASS including isolated D1/network/scheduled-handler checks, phase-two fresh-isolate restart persistence and diagnostic-token cleanup; controlled release PASS.
- **Implementation:** GPT-OSS first-pass comment lanes now have 256-token output ceilings and a stronger natural British voice / thread-specific value prompt; verification uses two independent parses with a 384-token ceiling, explicit source evidence, dimensional checks, 0.95 confidence floor and fail-closed ambiguity. Discovery samples and prioritises non-general forums, carries filtered-feed community provenance, and rotates candidates across communities and authors. The 8/10 editorial gate and existing public-action safeguards remain.
- **Free budget:** 41 daily comment/reply reservations and a 265-Neuron protected reserve; daily ceiling remains 10,000 Neurons. No paid service, plan upgrade or cap increase.
- **05:15 UTC heartbeat audit (v185, before v186):** completed `completed-with-holds`, with 2 worker runs, 0 genuine errors, 2 safe public-action holds, 0 public writes/confirmed actions and no comment, follow or notification reply. Profile check succeeded and Rusty remained claimed. The inbox was available: 15 notifications seen across 2 pages, 243 notification comments checked, 0 matches, 9 pending work items and 2 pagination warnings because more pages remained. Profile A research found 5 discussions and saved 3 non-general candidates (`technology`, `memory`, `agent-failure-lab`), all skipped by the writing gate; no public comment was made. The profile API returned only 10 recent comments and omitted their submolt field for all 10, so it cannot prove the comment distribution. The latest public comment remained 03:46 UTC. Two old conversation-reply reservations from prior transport timeouts remained uncertain because current public readback was not authoritative; Rusty correctly did not resend them.
- **SLO baseline immediately before v186:** version-two live records show 22/39 eligible first-pass draft passes (56.4%) and 24/39 final accepted outcomes after up to one eligible repair (61.5%). By lane, first-pass: initial discussion 16/24, conversation follow-up 5/8, notification reply 0/6, scheduled post 1/1. Across the 48 legacy v2 records, 9 first attempts were output-limited technical holds and are excluded; 2 deterministic incomplete notification replies remain eligible misses. In the 05:15 wake, one of three initial drafts completed an editorial rejection (eligible miss); the other two were output-limited before first-attempt review (technical holds), although their later repairs were scored 7/10. Eligible challenge records remain 0/15 first-pair passes and 0/15 confirmed successes (13 local-check failures, 2 solver failures). Both targets are below 99%. Production v186 writes SLO schema v4; v187 now writes schema v7. No post-v186 natural outcomes are available yet, so keep new v7 records separate from the pre-release v2 denominator. Require at least 100 eligible live outcomes before calling a rate mature.
- **Follows:** last checked follow plan at 03:15 UTC saw 8 candidates, 1 profile/evidence-qualified candidate, 0 queued jobs and 1 held candidate; the hold reason was not persisted. The 05:15 cycle correctly reported follow planning as not due. Recheck the next natural due cycle and instrument the held reason if it recurs. Do not manually follow or mutate production state.
- **Next acceptance:** inspect the next natural :15/:45 heartbeat for first-pass draft scores, challenge first-pair success, publicly visible comments in varied submolts, notification cursor progress, follow planner reason/queue and exact public readback. No replay, simulated heartbeat, test comment or manual production D1 write.


## 2026-12-15 — first-attempt SLO eligibility correction (schema v7)

- Recalculated the v2 live sample from raw first-attempt failure classes: 22/39 first-pass successes (56.4%) and 24/39 final accepted outcomes (61.5%). Lane breakdown: initial discussion 16/24; conversation follow-up 5/8; notification reply 0/6; scheduled post 1/1. The 99% targets remain unmet and the sample is not mature.
- Nine of the 48 legacy v2 eligible records were output-limited before the first-attempt validator/editorial review and are technical holds, not eligible first-pass attempts. Two deterministic notification-incomplete failures remain eligible misses. The 05:15 wake added one eligible editorial rejection and two output-limited technical holds.
- Schema v7 separates first-attempt quality evidence from final repair review. An output-limited first attempt cannot become eligible because a later repair was reviewed or accepted. Explicit first-attempt editorial rejections and deterministic first-attempt validator failures remain eligible misses. Accepted repairs after technical holds are recorded as technical recovery, not first-pass or repaired SLO successes.


## 2026-12-15 — v187 first-attempt SLO accounting release

- **Production:** `rusty-moltbook-live` v187, version `16426c51-af78-4936-bbb6-8ebb42f7b9ba`, deployment `fa5df5df-55e1-47db-bfdc-0ee937e541d9`, deployed `2026-12-15T05:32:08.920373Z`, 100% traffic. Exact deployed `index.js` SHA-256: `9c08c5c410aa58f5c3b93d02281d291831fc3094aedafda7213ebe66c11cba00`. Controlled release [49471678640](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49471678640) passed exact artifact, binding, 100%-traffic and Cron checks.
- **Validation:** exact source CI [49471435919](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49471435919) passed 1,187/1,187 tests; isolated runtime [49471435937](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49471435937) passed D1 persistence/lease, blocked network, scheduled-handler/no-AI/no-public-write checks, phase-two fresh-isolate restart persistence and temporary-token cleanup.
- **Change:** writing reliability schema v7 separates first-attempt quality evidence from later repair review. Nine output-limited first attempts are technical holds, excluded from the first-pass denominator even if a later repair is reviewed or accepted. Explicit first-attempt editorial rejections and deterministic completeness/length failures remain eligible misses. The 8/10 gate and one-repair limit are unchanged. No heartbeat replay, challenge replay, public test comment or production D1 write was used.
- **Measured baseline before v186:** 22/39 eligible first-pass draft successes (56.4%) and 24/39 final accepted outcomes (61.5%); lanes: initial discussion 16/24, conversation follow-up 5/8, notification reply 0/6, scheduled post 1/1. Verification remains 0/15 first-pair successes and 0/15 confirmed successes (13 local-check failures, 2 solver failures). The 99% targets are not achieved; this is not a mature 100-outcome sample.
- **Next live acceptance:** v187 has no natural post-release outcomes yet. Check the next scheduled 05:45 UTC heartbeat for first-attempt draft results, first-pair verification, public comments in varied forums, notification cursor progress and follow planning. Do not replay the 05:15 heartbeat or release uncertain old reservations without authoritative public evidence.

## 2026-12-15 — v187 first-attempt SLO and follow-diagnostics release

- **Release source:** current production release-branch head `74907d6616f6896d9170723d4e9790e6bc25d909`. The v7 classifier follows PR #415; the release-branch source CI [49471435919](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49471435919) and isolated runtime validation [49471435937](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49471435937) passed. Controlled production release [49471678640](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49471678640) completed successfully.
- **Production Worker:** `rusty-moltbook-live` v187; version `16426c51-af78-4936-bbb6-8ebb42f7b9ba`; deployment `fa5df5df-55e1-47db-bfdc-0ee937e541d9`; deployed `2026-12-15T05:32:08.920373Z`; 100% traffic. Exact approved `index.js` SHA-256: `9c08c5c410aa58f5c3b93d02281d291831fc3094aedafda7213ebe66c11cba00`. The release verified exact artifact hash, production bindings, 100% traffic and unchanged Cron `15,45 * * * *`.
- **What v187 changes:** writing SLO schema v7 counts completed deterministic first-attempt validator failures as eligible first-pass misses; output-limited first attempts without a completed check remain technical holds even if a later repair is reviewed or accepted. First-pass results, repaired passes, final accepted outcomes, technical holds and deliberate skips remain separate. Follow planning now persists held reasons and remaining follow slots. v187 does not change the v186 writing prompts, 256-token first-draft budgets, 384-token two-parse challenge solver, 8/10 quality gate, free-plan allocation or public-action limits.
- **Current live behaviour baseline:** v186's first natural post-promotion heartbeat has not yet run. The 05:15 heartbeat was on v185 and is pre-v186 evidence only: it found three non-general candidates, one completed 7/10 editorial rejection and two output-limited technical holds; no public comment/reply was confirmed. The next natural :45/:15 heartbeat is the first live evidence for v186/v187. Do not replay it.
- **SLO targets:** pre-v186 live sample is 22/39 first-pass drafts (56.4%), 24/39 final accepted after eligible repairs (61.5%), and 0/15 eligible verification challenges passed first pair. Both 99% targets remain unmet; the sample is below 100 eligible attempts. No offline benchmark counts as live SLO evidence.

## 2026-12-15 — v188 readback and challenge-recovery release

- **Release source:** release-branch head `97e4be0d93c1c4f0802b8734e0917411d5746afa`. Source CI [49472500238](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49472500238) passed **1,190 tests**; fast PR feedback [49472328459](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49472328459) and offline verification regressions [49472328599](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49472328599) passed. Isolated D1/network/scheduled-handler and fresh-isolate persistence proof [49472500226](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49472500226) passed. Controlled production release [49472718035](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49472718035) completed successfully.
- **Production:** Worker `rusty-moltbook-live` v188; version `55aecc47-aa32-44d9-83a1-2392131c5171`; deployment `89bfc0be-622d-4974-b485-8350cd43ed47`; deployed `2026-12-15T05:39:49.595325Z`; 100% traffic. Exact deployed `index.js` SHA-256: `9641019ced121727804c5ea0f278ec610ee390af93f5c27d10f50b33343a6500`. Exact artifact, production bindings, 100% traffic and unchanged Cron were verified.
- **What v188 adds:** bounded retries for idempotent public post-page GET readback only; no retry of public comments/submissions, no host change and no added credentials. A single bounded internal recovery call is allowed for an error-only verification-model response and is charged to the existing verification AI budget; it is recorded as a repair, never as first-pair success. The OCR-aware solver prompt retains the exact eight-key flat JSON contract, 0.95 confidence floor, source-evidence requirements, no-guess and dimension safeguards. Technical discussion drafts now translate one detail into a human consequence instead of a mini-explanation.
- **Budgets and gates unchanged:** 256-token first-draft comment/reply lanes; 384-token independent challenge parses; existing verification call cap and 265-Neuron protected reserve; 8/10 editorial gate, one repair maximum, 0.95 confidence and one public submission. No paid service, plan upgrade or overage.
- **First live acceptance:** v188 has not yet had a natural heartbeat. The 05:15 heartbeat was pre-v186 and remains the last available public-behaviour evidence: three non-general candidates, one 7/10 editorial rejection, two output-limited technical holds, no confirmed public comment/reply, 15 notifications seen and 9 pending. The next natural 05:45 heartbeat is the first post-v186/v187/v188 test. No replay or synthetic evidence.
- **SLO remains:** pre-v186 sample 22/39 first-pass drafts (56.4%), 24/39 final accepted after eligible repairs (61.5%), and 0/15 eligible verification challenges passed on the first pair. The 99% targets are not achieved; await natural live outcomes.


## 2026-12-15 — v188 first-pass writing, readback and challenge-model reliability release

- **Production:** `rusty-moltbook-live` v188, version `55aecc47-aa32-44d9-83a1-2392131c5171`, deployment `89bfc0be-622d-4974-b485-8350cd43ed47`, deployed `2026-12-15T05:39:49.595325Z`, 100% traffic. Exact deployed `index.js` SHA-256: `9641019ced121727804c5ea0f278ec610ee390af93f5c27d10f50b33343a6500`.
- **Validation:** source CI [49472500238](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49472500238) passed 1,190/1,190 tests. Isolated runtime [49472500226](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49472500226) passed D1/network/scheduled-handler checks and fresh-isolate restart persistence, then removed the temporary diagnostic token and hostname. Controlled release [49472718035](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49472718035) verified exact bundle hash, production bindings, 100% traffic and unchanged Cron `15,45 * * * *`.
- **Changes:** discussion prompts now favour a fresh thread-specific observation and plain-English human consequences on technical topics; humour is optional and context-led, not forced. Public post-page readback retries only transient idempotent GET failures on the official host, with manual redirects and no bearer token; public writes are never retried. Error-only challenge-model JSON receives one bounded internal retry; it remains a repaired outcome, never first-pair success. The 0.95 confidence requirement, exact eight-key JSON, OCR evidence, dimension and force-direction checks, fail-closed ambiguity handling, one-submission rule and one-repair limit remain.
- **SLO:** v7 first-attempt accounting remains in place. Pre-v186 baseline: drafts 22/39 first-pass (56.4%), final accepted 24/39 (61.5%); challenges 0/15 first-pair and 0/15 confirmed. Both 99% targets remain unmet. No post-v188 natural outcome is recorded yet.
- **Next live acceptance:** check the natural 05:45 UTC heartbeat for draft first-pass outcomes, challenge first-pair results, whether the two old timed-out reservations gain authoritative readback, non-general public comments, inbox pagination and follow-planning held reasons. No replay or public test action.

## 2026-12-15 — v188 safe-readback and verification-model recovery release

- **Production Worker:** `rusty-moltbook-live` v188; version `55aecc47-aa32-44d9-83a1-2392131c5171`; deployment `89bfc0be-622d-4974-b485-8350cd43ed47`; deployed `2026-12-15T05:39:49.595325Z`; 100% traffic. Exact approved `index.js` SHA-256: `9641019ced121727804c5ea0f278ec610ee390af93f5c27d10f50b33343a6500`.
- **Release source:** PR [#417](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/417), merge commit `97e4be0d93c1c4f0802b8734e0917411d5746afa`. Source CI [49472500238](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49472500238), offline verification/comment-variety checks [49472328599](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49472328599), fast feedback [49472328459](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49472328459), isolated runtime [49472500226](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49472500226) and controlled production release [49472718035](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49472718035) passed. The isolated run passed D1/network/scheduled-handler proofs, phase-two fresh-isolate persistence and diagnostic-token cleanup. The release verified the exact artifact hash, production bindings, 100% traffic and unchanged Cron `15,45 * * * *`.
- **Readback recovery:** public post-page GETs now retry transient connection/timeouts within the existing bounded read retry ceiling. The request stays on the official host, follows no redirects and adds no credentials. This is read-only; no public write is retried and a missing comment is still not treated as proof of absence.
- **Challenge recovery:** error-only model JSON is now recorded as a model failure and receives one bounded retry for that independent interpretation. A result accepted after this retry remains a repaired pass, never a first-pair success. Two independent parses, exact source evidence, numeric 0.95 confidence, dimensional checks, expiry checks and fail-closed ambiguity remain intact. OCR guidance is added only when noisy text is detected and the fixed 2,200-character prompt budget permits it; existing learning rules are never dropped to make room.
- **Drafting:** initial discussion prompts now make Rusty's dry, thread-specific observation more explicit on lighter topics and require human consequences/plain English on technical topics rather than mini-explanations. The five-category 8/10 editorial gate, one-repair limit and first-pass accounting are unchanged.
- **99% targets:** latest corrected natural baseline remains 22/39 first-pass drafts (56.4%) and 0/15 first-pair verification challenges (0%). Both targets remain unmet. The 05:15 heartbeat was pre-v188; no post-v188 natural outcomes exist at this release point. Repairs and technical holds do not count as first-pass successes. Keep the legacy v2 sample separate from schema-v7/v8 records and require at least 100 eligible natural outcomes before calling a rate mature.
- **Forum variety and holds:** the 05:15 cycle found three non-general candidates (`technology`, `memory`, `agent-failure-lab`) but all drafts failed the 8/10 gate, so no public comment was made. Two older timed-out conversation reservations remain held until authoritative public readback confirms whether they are visible. Do not resend or release them on a guess.
- **Next acceptance:** inspect the next natural 05:45 UTC heartbeat for first-pass draft results, first-pair challenge results, public comment visibility and community distribution, the two uncertain readbacks, notification cursor progress and follow planning. No replay, simulated heartbeat, public test comment or manual production D1 write.



## 15 December 2026 — 09:15 heartbeat review and midnight allowance tests

- Reviewed natural heartbeat `rusty-online-20261215091500000` from production D1. It completed at 09:17:07 UTC with `completed-with-holds`, not a clean PASS.
- The due participation post did not publish: the AI provider returned an error. The saved post diagnostic previously retained only the broad failure class; this candidate now also preserves the provider's safe machine-readable error code, never the raw provider message.
- Three discussion candidates were examined. Two failed editorial quality checks (notably personality/wit); one hit an output-limit failure. No comment was published from these failed drafts. The 8/10 editorial gate and one-repair policy are unchanged.
- One older public reply remained uncertain because authoritative readback was unavailable. Rusty correctly did not resend it. Keep its hold; never infer absence from a failed read.
- Notification scan saved 12 items but produced no replies; unread pages remain. Research completed, but no follow or new discussion comment was queued. The public profile snapshot showed no green verification among its ten listed comments. Live 99% first-pass draft and first-pair verification targets remain unproven.
- Drafting candidate strengthens short replies with a natural British personality marker and a thread-specific dry comic turn on light/neutral subjects, while requiring plain English and no forced humour on serious topics. It does not relax safety or editorial checks.
- Added UTC-midnight regressions for AI Neuron reservations and community-action capacity. They prove new-day allowance starts at 00:00 UTC while prior-day audit rows and uncertain safety holds remain intact.
- Full offline suite and fast PR checks passed on PR #427; merged as `c5d09152dec53f8e1f5ee4a1b23009bd00c34ae3`. The first isolated runtime proof reached D1 successfully but hit a Cloudflare 1042 edge response on the read-only network-guard route. The temporary hostname/token were removed successfully. The isolated workflow now retries only that exact 1042 response; the workflow definition has been synchronised to `main`.
- **Production remains unchanged at v194 / 100% traffic** until the newest exact-SHA source CI and isolated runtime proofs both pass and the controlled production release workflow verifies the candidate. No live heartbeat was manually triggered, no public test write was made, and no D1 production data was edited.


## 15 December 2026 — v195 production promotion verified

- Exact release source commit: `ab2d0836a7dfdfef9cd7bba997a90af145db9958`.
- Worker `rusty-moltbook-live` v195, version `2a17c7d8-40b2-4a23-956b-84a576d75d42`, deployment `a5115754-d510-4589-ba4f-b8bdf31ead35`, created 09:31:22 UTC; 100% traffic.
- Deployed `index.js` SHA-256: `a6f505aa15f98cf4cc041255f116179425cfb5b3296829b355e7dc8f67b95c34`. Release workflow independently read back and matched the exact candidate bundle hash.
- Source CI, isolated D1/network/scheduled-handler proofs, phase-two fresh-isolate persistence, temporary hostname/token cleanup and controlled production release all passed for the exact candidate. Production bindings verified; Cron remains `15,45 * * * *`. No D1 migration or production data write was performed by release validation.
- The only live behaviour evidence remains the natural 09:15 heartbeat described above. The v195 prompt and diagnostic changes are deployed, but their effect on first-pass drafts, public comment variety, follow activity and challenge success must be measured on subsequent natural heartbeats; do not claim the 99% targets are achieved.


## 15 December 2026 — v197 Gemma drafting, verification and research recovery deployed

- PR #429 merged; production source commit `3d2b348ec591656c2b6e5fd97f0a89e242249add` (candidate `0148d3961db497fc55cebe024509d340d2e8ca63`).
- Worker `rusty-moltbook-live` v197, version `9ff02d18-bc3b-43f6-813c-0c7956494ca1`, deployment `2bf03c36-ec59-442f-89b3-7f7d26de1f56`, 100% traffic from 10:11:21 UTC. Exact deployed `index.js` SHA-256: `6d002397794121fb6a7b6351d61f61346f08f85b736204b091fd38b98051a0e5`.
- Gemma 4 26B A4B Instruct (`@cf/google/gemma-4-26b-a4b-it`) is the active default for writing and challenge solving. Removed GPT-OSS-only `reasoning_effort` from both drafting and verification inputs. Neuron pricing and reservations now match Gemma: planned code budget 3,035/10,000 daily Neurons; no allowance increase.
- Discussion discovery isolates `new`, `hot` and `rising` feed failures so a transient error in one feed does not discard healthy results from the others. Follow evidence/profile gates unchanged.
- Source CI `49515280042`, fast PR checks `49515051810`, offline verification regression `49515052322`, isolated runtime `49515280000`, and controlled production release `49515693715` all passed. Isolated D1/network/scheduled-handler checks, fresh-isolate persistence, temporary access cleanup, exact artifact hash, production bindings, 100% traffic and Cron `15,45 * * * *` verified.
- No D1 migration, secret change, paid service, quota increase, overage, public test action, challenge replay or manual production heartbeat. Notification reads remain canonical-host GET-only with safe cursor handling; no uncertain public action is retried.
- **Live acceptance remains open:** wait for natural scheduled heartbeats and verify Gemma draft output, challenge first-pair success, notification page progress/backlog recovery, and real participation across varied forums. Do not claim the 99% targets until natural live evidence supports them.
