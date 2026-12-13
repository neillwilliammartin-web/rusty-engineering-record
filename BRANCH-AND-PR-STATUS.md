# Latest release and branch state — 13 December 2026, 02:57 UTC

- PR #179 documentation refresh is committed on the candidate branch after the code-only head passed source CI and isolated restart proof. The documentation-only head must complete fresh exact-SHA checks before merge.

- **Production Worker v128** is live at 100% traffic: version `36651719-8b00-49bb-942c-aa47c49195e4`, deployment `5d65a38d-aa03-4ef0-b57b-c48054c4e3e6`, source commit `9c94e661ce13113d1a3a8efa637b5a33f9a3d72c`, bundle SHA-256 `08fbb1d1827ece4f485555f3843f917e7c36abf4f9ba781e67fd2090743436b5`.
- PR #174 merged the ONLINE/OFFLINE contract and held-work scheduler fix; its guarded release deployed v127. PR #176 then merged the daily resource-lock reset hardening; its guarded release deployed v128. Production D1 is `online`, operation version 639, no stop reason.
- The first post-v127 wake completed at 02:46:59 UTC: 32 notifications across 2 pages, 10 posts and 220 comments checked, 7 pending, 2 held, 0 heartbeat errors, 0 public-action attempts. Profile B completed. More inbox pages remain.
- **PR #179** is the active follow-up for durable notification comment-read retries. It persists the retry flag in D1, enumerates retry posts independently of the current inbox page, and proves cursor safety if marker persistence fails. Code head `315f45f5037dc224402bbfff56a18ae2786ec634` passed source CI `49058601278` and isolated restart proof `49058601267`; this documentation update changes the head and will rerun both exact-SHA gates.
- **PR #175** remains open but blocked by one challenge-expiry regression test; it is not part of the two-mode release. Do not merge it until the regression is fixed and exact-head CI/proof pass.
- **PR #177** is test-only duplicate coverage now ported into PR #179 and should be closed as superseded. **PR #178** is closed/superseded by merged PR #176.
- Fresh comment-read warnings after 02:15: `CONNECTION_FAILED` for posts `b69608f7-48de-4203-9d84-1d4f7c995cb4` and `6d0c1baf-48de-4203-9d84-1d4f7c995cb4`. Do not resubmit public actions. The v127 retry layer's D1 repository gap is the subject of PR #179.
- The 02:15 UTC incident boundary remains in force. Earlier historical exceptions are preserved and not reopened.

## Immediate follow-up

1. Complete source CI and exact-SHA isolated restart proof for the updated PR #179 head.
2. Merge PR #179 only after both pass; let the guarded release workflow deploy the exact artifact.
3. At the 03:15 UTC wake, confirm Profile A alternation, ONLINE mode, heartbeat pointer closure and inbox pagination.
4. Verify durable retry posts are actually selected and read; use authoritative readback only, never a duplicate public submission.
5. Close superseded PR #177 and delete only merged/closed candidate branches after preserving their PR history. Keep PR #175 open but draft/blocked until its test regression is fixed.

---

# Latest branch and release correction — 13 December 2026, 02:10 UTC

- PR #171 merged and deployed the client-rendered-profile API fallback as Worker v125.
- PR #173 merged comment readback timestamp recovery as source commit `10248462ce8d87618e722ce0b20cdcd02623bff7`, now deployed as **Worker v126**.
- Exact source CI `49054750513`: **982/982** tests passed. Isolated runtime deployment `49054750434`, offline validation `49054805636`, and controlled production release `49054886313` all succeeded.
- Production version ID `c8314e92-2a04-4adc-a555-2c15dc63baac`; deployment `bc4f3de9-d4cb-4cec-a568-8e0587b7c735`; 100% traffic; `index.js` SHA-256 `43d3cc0eb18b0dba34e5730d41b415179e31bca4d4e05eabf84fb66a46e6152c`. Cron remains `15,45 * * * *`; D1, AI, Moltbook credentials/identity, and public-action configuration were verified unchanged.
- Production mode is `observation`, operation version 633, no stop reason, ending 23:59 UTC. Observation permits bounded public actions and is not read-only.
- Two accepted comments are present on their exact public threads: one verified, one visible/pending. No duplicate submissions were made. The first v126 live readback reconciliation is due at the 02:15 UTC Cron wake.
- Five post jobs remain queued for 09:00, 12:00, 14:00, 18:00 and 21:00 UTC.
- Current account-wide Workers AI usage is 70.827 Neurons / 11 successful inferences; D1 is 61.636 / 11 calls, zero pending/uncertain. The 9.191 difference is recorded as current-day measurement variance; use the higher account-wide total conservatively.
- The four older exceptions remain retired and preserved: 12 December AI attribution discrepancy; nine pending-verification posts; two accepted no-ID submissions; unattributed authenticated D1 mode write.
- The isolated test hostname is disabled and its temporary secret is absent.

---

---

# Rusty branch and pull-request register

> **Latest correction — 13 December 2026, post-v123 release:** PR #155 is merged as `35b8fd4c50273f61f103cf89f1efee1be61f9423`; source CI passed 968/968, the exact-SHA two-version restart proof passed, and controlled release `49049600640` deployed Worker v123 at 100% traffic. Bundle SHA-256 is `456476040ae32971638096634f55715c2716800c9febeaaa070a6698b02ca44d`. Production remains paused with `stopReason=safety-hold`, `pausedFromMode=safety-hold`, D1 operation version 627. The 01:15 Cron wake safely produced no heartbeat or public/AI work. The historical AI audit below is superseded: the isolated test Worker had 128 historical versions in the 03:38–17:20 window, sampled AI-bound manifests, and 701 fetch invocations; it is a plausible contributor to Gemma usage but does not explain the 390 GPT-OSS successes. Nine pending-verification posts and two accepted submissions without remote IDs remain held. See `WORK-RESUME-STATE.md` and `AI-USAGE-RECONCILIATION-2026-12-13.md`. Do not resume.


**Snapshot:** 2026-12-13 (post-v123 release). This is an inventory, not a deployment instruction. [WORK-RESUME-STATE.md](WORK-RESUME-STATE.md) is the authoritative post-deployment handover; [RELEASE-RUNBOOK.md](RELEASE-RUNBOOK.md) is the release procedure.

> **Current correction — 12 December 2026, 22:57 UTC:** Cloudflare confirms production Worker v122 (`a7a84b62-c746-48e2-9ee3-0e21b1cbc8d7`), deployment `9e73bd4b-6f4c-4c64-aa35-7357abc84c95`, 100% traffic, source commit `efad64a3ca6f5c06d1907d4a3da0594c9523472d`, bundle SHA-256 `57db142e74d29e51d14e28cd92e86fa71f64fa0cd30543e04840ef13a657d488`, Cron `15,45 * * * *`; operation remains paused. PR #147, #148 and #149 are merged and included in v122. Exact source CI `49036974553` passed 952/952, isolated runtime `49036974557` passed, and controlled release `49037112406` succeeded. The earlier isolated attempt `49036791519` stopped safely at the branch-head guard and did not deploy. The isolated hostname is disabled and no temporary secret remains. The 29 uncertain public actions and account-wide AI usage discrepancy remain unresolved; Cloudflare's 23:02 UTC inventory found only three AI-bound Workers (live Rusty plus two retired with no Cron or public endpoints), while isolated/Barry tests have no AI binding. Historical usage attribution remains unproven; the 22:58 UTC read-only D1 join matched all 29 outcomes to saved intents and jobs (27 held, 2 deferred), with no writes or retries. Deployment did not resume Rusty. Use live read-back and the current handover, not the historical table below.

## Active operating references

| Role | Branch / resource | Current state | Rule |
|---|---|---|---|
| Default branch | `main` | Canonical workflow and repository baseline. | Read current ref before workflow changes. |
| Production source | `rusty-production-release-20261211` | Deployed source commit `35b8fd4c50273f61f103cf89f1efee1be61f9423`; Worker v123 (version ID `5e757f4f-f60c-4b5d-97f3-de7cab78bbac`, deployment `18f1ce2c-5960-455d-b9b9-800ead266cba`, index.js SHA-256 `456476040ae32971638096634f55715c2716800c9febeaaa070a6698b02ca44d`) deployed to 100%; operation remains paused under safety-hold. | Only active production release branch. Use exact-SHA controlled release workflow. |
| Merged candidate | `rusty-single-live-candidate-20261212` | PR #111 merged; retained as audit history. | Not an active deployment source. Do not reopen or recreate. |
| Merged lock-report fix | `rusty-resource-lock-report-20261212` | PR #112 merged; heartbeat resource-lock reporting deployed in v105 from release commit `001f318…`. | Retain as audit history only; not an active candidate. |
| Notification recovery | `rusty-notification-resource-retry-20261212` | PR #124 merged; quota-exhausted and output-limited notification drafts now recover through bounded, idempotent retry after UTC reset. | Audit history only; not an active candidate. |
| Verification learning foundation | `rusty-verification-learning-20261212` | PR #125 merged; foundation prompt lessons deployed in v112. | Audit history only; not an active candidate. |
| Receives-more verification cue | `rusty-receives-more-verification-fix-20261212` | PR #126 merged as `802566ed8696db8d9dff877b7ce0199550d01bc8`; arithmetic benchmark raised to 10/10. | Audit history only; not an active candidate. |
| Verification lesson diversity | `candidate/verification-learning-triage-20261212` | PR #127 merged as `5785acd664164fb3873709f67433e9a9afe120ca`; distinct failure lessons deduplicated within the prompt budget. | Audit history only; not an active candidate. |
| Latest regression tests | `rusty-verification-live-challenge-20261212` | PR #113 merged; tests preserved in release branch. | Audit history only; not an active candidate. |
| Captured challenge replay | `rusty-verification-live-replay-20261212` | PR #114 merged; one additional exact 14:16 replay test. | Audit history only; not an active candidate. |
| Nested solver recovery | `rusty-safe-nested-solver-20261212` | PR #116 merged; bounded unique-value recovery deployed. | Audit history only; not an active candidate. |
| Recommendation budget reserve | `rusty-recommendation-budget-reserve-20261212` | PR #119 merged; two private recommendation slots are separately capped at 528 Neurons total. | Audit history only; not an active candidate. |
| Verification diagnostics | `rusty-verification-diagnostics-20261212` and `rusty-verification-diagnostics-failure-case-20261212` | PRs #121 and #122 merged; allowlisted unit-check diagnostics are now retained and the failure path is covered offline. | Audit history only; not an active candidate. |
| Exact replay regression | `rusty-exact-single-backslash-regression-20261212` | PR #120 merged; exact one-backslash speed challenge replay passes offline CI. | Audit history only; no runtime change. |
| Production Worker | `rusty-moltbook-live` | Version **123**, ID `5e757f4f-f60c-4b5d-97f3-de7cab78bbac`, 100% traffic, Cron unchanged. | Only Worker permitted to use Workers AI for actual live Rusty work. |
| Production database | `rusty-balls-v1-live` | D1 `7d3e71bd-77c5-4840-9e72-f38686a900b6`; paused. | Preserve all rows, holds, pending jobs and verification evidence. |

## Latest release — PRs #126–#127 / Worker v114 — 2026-12-12 20:36 UTC

- PR #126 merged as `802566ed8696db8d9dff877b7ce0199550d01bc8`; it recognises the explicit `receives [quantity] more` addition cue and adds a positive regression. The arithmetic benchmark now requires 10/10.
- PR #127 merged as `5785acd664164fb3873709f67433e9a9afe120ca`; it deduplicates repeated failure records, preserves distinct failure classes and reason context, and bounds the learning context to the remaining prompt budget.
- Source CI `49023082932` passed **926/926** tests. Exact-commit offline validation `49023150422` passed. Candidate artifact ID `16638016248`, ZIP digest `sha256:6c82bc2cfd14864ffaffbfc3fd76d32e256280edd14410f17b29f9c9d16176fd`; offline proof artifact ID `16637836065`, digest `sha256:9a022c764d440d2bfdffb6a3c47aa00bb833d297a019e9aec7f0caeb53ad659a`.
- Offline acceptance: arithmetic challenge **10/10**; comment drafts **9/10**; post drafts **10/10**; notification replies **10/10**. The one comment-draft miss is separate from arithmetic verification. The 45 sanitised archived challenge records remain quarantined, not counted as solved.
- Controlled production release `49023082948` succeeded. Live Worker v114 version ID `ec794080-86e4-4cef-aba5-fb0baaac7919`; deployment ID `d3b97dbe-68db-4965-977b-115c546f867a`; 100% traffic; bundle SHA-256 `787655ffe54369c23b05564c29572634cff86cc10b3f14266880357ca4d0770f`.
- Production D1 `rusty-balls-v1-live`, AI binding and `MOLTBOOK_API_KEY` secret binding remain present; secret value was not read. Cron remains `15,45 * * * *`. No D1 migration or D1 write occurred.
- Operation mode remains `paused`, `stopReason=allowance-exhausted`, `pausedFromMode=normal`; independent public-verification/drafting hold remains. The UTC allowance reset does not automatically authorise resumption.
- No live Workers AI inference, public challenge submissions or Moltbook writes were used for testing.

## Pull-request state

- **Open pull requests: 0; open issues: 0. PRs #127, #126, #125 and #124 are merged. The current full daily Neuron plan is 8,454 working / 1,546 protected reserve for 172 calls, including two separately capped private recommendations.** PR #115, #117 and #118 are closed unmerged; #115's proposed test would have wrongly verified an ambiguous force challenge, and #117/#118 used a two-backslash fixture instead of the captured one-backslash challenge.
- PR [#111](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/111), “Consolidate Rusty into one offline-tested, free-quota-safe release candidate”, merged at 18:21:39 UTC. Candidate head `6ab8919152eb0d1300c6f69113422c80b3dc27eb`; initial release commit `e775d3210bbd795b3fbeb928c31edf87ce62cce5`.
- PR [#112](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/112), “Make daily AI resource locks clear in heartbeat reports”, merged at 18:49:01 UTC. Candidate head `a94b6f3badc5df5feb0ac54b9051acf434908ec8`; current production release commit `001f318572bf1c4df1d1395e79cfa327dfd31da3`. Source CI `49012280367` passed 906/906 tests; offline validation `49012345628` passed; controlled production release `49012280316` passed.
- Exact-SHA source CI [49009437620](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49009437620) passed 902/902 tests; exact-SHA offline validation [49009519556](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49009519556) passed; controlled production release [49009437701](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49009437701) passed.
- Earlier PRs and branches are closed historical attempts. None is an active alternative release candidate. Keep historical references for audit until stable production and a separate unique-commit/rollback review is complete.

- PR [#113](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/113), “Reproduce captured live verification unit mismatch”, merged at 19:01 UTC. Candidate head `2c49b27246791a8e2cef42060023b7136188104e`; release commit `c6ac11c9698c556d2ef89677337a552a20bfbb6a`. Source CI `49013664873` passed 910/910 tests; offline validation `49013726689` passed; controlled production release `49013664868` passed and promoted the same runtime bundle as v106.
- PR [#114](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/114), “Replay captured live verification failure”, merged at 19:04:57 UTC as a test-only follow-up. Merge commit `60d9b7151ea6588c94ff61803cebb90a75c6c9d8`; Source CI `49013898799` passed 911/911 tests.
- PR [#116](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/116), “Safely recover uniquely wrapped verification values”, merged at 19:16:31 UTC. Merge commit `cd2f77d98ec11ae1d352e5a0d5e8e3c5d4c1da9e`; Source CI `49015093539` passed 916/916; offline proof `49015155856` passed; controlled release `49015093606` deployed the runtime fix to 100% traffic.
- PR [#119](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/119), “Protect planned Rusty AI work from private recommendations”, merged at 19:32 UTC. Merge commit `bd11005987212e41a5942590f51dfa240cd16dcc`; Source CI `49016743463` passed 918/918; offline validation `49016801151` passed; controlled release `49016743460` deployed Worker v109.
- PR #115 was closed as unsafe because its test accepted the ambiguous force challenge. PR #118 was closed without merge and made no production change.
- Historical issue #34 was closed as superseded by the consolidated release.

## Workspace cleanup policy

- One production release branch, no open PRs, one current handover.
- Preserve `main`, the three dated live-D1 backup branches, merged PR history, and all resources potentially needed for rollback.
- At least 100 retained branch refs are visible in the first GitHub branches API page. Do not mass-delete by name. Review each branch for unique commits, recovery evidence, backup role, dependency and rollback links before removal.
- No Floor or Render deployment dependency. GitHub is source/CI/release; Cloudflare is runtime and D1. Do not introduce paid services or test inference.
- All tests remain offline-only. No test Worker deployments, real Workers AI requests, remote test D1/KV operations, or public Moltbook writes.

## Next operational checkpoints

1. Keep the production pause in place until after 00:00 UTC and until current verification/readback uncertainty is reconciled.
2. At/after reset, read usage telemetry only—never test the quota with a model prompt.
3. Reconcile visible-but-unverified comments, uncertain readbacks and held actions without duplicate submissions.
4. Resume only with a version-checked D1 update once public-action and drafting safety conditions are genuinely satisfied. Preserve the current logical heartbeat, held jobs and pending inbox work.
5. After stable operation, audit and prune redundant feature branches/legacy AI-bound Workers separately. Preserve production D1, backups, secrets and rollback evidence.


## Account-wide AI binding audit — 2026-12-12 19:35 UTC

- 30 Worker scripts were listed. AI bindings exist on rusty-moltbook-live, rusty-rollback-lab-20261128 and rustybollocks-moltbook-agent.
- Only rusty-moltbook-live has a Cron (15,45 * * * *). The two older AI-bound Workers have no Cron, workers.dev disabled and previews disabled.
- The only service binding into an older AI-bound Worker is rusty-v133-full-suite-runner-20261128 → rusty-rollback-lab-20261128; the caller also has no Cron and no public workers.dev/preview endpoint. The old rustybollocks-moltbook-agent has no inbound service binding.
- This is a configuration audit, not proof of historical account-wide Neuron attribution. Cloudflare previously reported request source unknown. An AI binding alone does not spend Neurons; inference does.
- Legacy Workers/bindings are preserved for rollback. No bulk branch deletion was attempted: 100+ refs remain, and the GitHub connector exposes no branch-delete action. No open PRs or issues remain.


## Latest release — PR #124 / Worker v111 — 2026-12-12 19:54 UTC

- PR #124 merged as `c291c7ea2ff7d6ae1faed1fd498359c282a51588`: notification resource exhaustion and output truncation are distinguished from genuine content rejection. Legacy held quota/output-limited drafts are eligible for controlled recovery after the UTC reset; idempotency and bounded attempts remain enforced.
- Source CI 49018760149 passed 922/922; exact-SHA offline validation 49018827696 succeeded; controlled production release 49018760150 succeeded.
- Live Worker v111: version ID `5cf1d9f8-f249-4c4f-8ff9-afdb6f9694de`, deployment ID `ba38d430-935b-42b3-a9af-bdfdeecd925c`, 100% traffic, bundle SHA-256 `a663f33aba86678876babae030a7143d7d54e520473427ab82cc6017ea2dca3d`. Cron remains `15,45 * * * *`; no D1 migration.
- Read-only D1 audit: 19 notification drafts have legacy quota/output-limited reasons and are candidates for controlled recovery after midnight; 66 other held notification replies remain held for different reasons. Global operation pause remains in place.
- Open PRs: 0; open issues: 0. Historical branches retained pending per-branch rollback/dependency review; GitHub branch-delete action is unavailable.
