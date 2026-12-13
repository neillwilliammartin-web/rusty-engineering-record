# Current operator checkpoint — 13 December 2026, 00:02 UTC

This is the newest verified handover and supersedes the older 22:56 checkpoint below. This audit made no production writes. Read-back shows separate system-side changes during the session: the retired full-suite runner was redeployed at 23:36 without its rollback-lab service binding, all 25 post slots were skipped by 23:37, and the operation-mode pause note was updated at 23:37.

## Fresh post-reset usage and lock check — 13 December 2026, 00:02:49 UTC

- Account-wide Cloudflare AI analytics for 00:00:00–00:02:49 UTC: **zero inference groups / zero new AI usage**.
- Worker invocation analytics in that window: one request to the Barry workload test; **zero requests** to live Rusty and the isolated test Worker. Barry has no AI binding.
- Production D1 usage ledger for `day_utc='2026-12-13'`: **zero reservation rows**, zero pending/unknown reservations.
- Production operation mode remains `paused` from `normal`, with `stopReason='allowance-exhausted'`; no automatic resume. The deployed scheduler returns `stay-off` for a paused state. No model call was used as a quota test.

## Live production — v122, paused

- Worker: `rusty-moltbook-live`, v122, version `a7a84b62-c746-48e2-9ee3-0e21b1cbc8d7`, deployment `9e73bd4b-6f4c-4c64-aa35-7357abc84c95`, 100% traffic.
- Deployed source commit `efad64a3ca6f5c06d1907d4a3da0594c9523472d`; bundle SHA-256 `57db142e74d29e51d14e28cd92e86fa71f64fa0cd30543e04840ef13a657d488`.
- Cron remains `15,45 * * * *` UTC. Production D1 remains paused with `allowance-exhausted`, operation version 622. No resume, production D1 write, deployment, secret change, public Moltbook action or AI inference was performed in this audit.
- Last saved production heartbeat remains `rusty-normal-20261212154500000`, completed-with-holds. No fresh heartbeat since the pause.

## Account-wide AI quota cause — strongest evidence now points to the historical isolated test path

- 12 December account-wide Cloudflare analytics: **514 successful inferences**, **137 quota-rejected attempts**, **11,407.7 Neurons** consumed (651 total attempts). The 514 successes comprise 390 GPT-OSS 120B and 124 Gemma 4 26B.
- Production D1 ledger: **84 AI reservations / 1,935.7 Neurons**. It therefore misses **430 successful inference records / about 9,472 Neurons**. Do not confuse the 137 rejected attempts with successful inference records.
- Historical Cloudflare version read-backs show the isolated Worker `rusty-isolated-test-worker-20261209` had a Workers AI binding on sampled versions 214 (00:39 UTC), 215, 220, 225, 250, 275, 300, 400, 425, 450, 455, 460, 465, 470 and 471 (17:20 UTC). Version 472 (18:06 UTC), 500 and current version 522 have no AI binding. The current Worker also has no Cron, and current Cloudflare settings have workers.dev and preview access disabled.
- During 00:39–17:21 UTC, account analytics recorded **643 total AI attempts / 11,254.16 Neurons**. Worker analytics recorded 609 requests to the isolated test Worker and 34 to live Rusty in that same interval. After 17:21 UTC, the isolated Worker received 71 further requests but account analytics recorded no further AI attempts. In the 00:39–17:21 window, Worker analytics also recorded 33 Barry requests; Barry had no AI binding. These are Worker request counts, not per-request AI attribution. The historical isolated AI binding and real-AI `/self-test` route are the strongest evidence for the test-path leak, but Cloudflare AI analytics has no Worker identity dimension.
- The deployed isolated-test source contained an **unaccounted AI path**: its `/self-test` route called the real account `env.AI` binding for writing/comment/reply benchmarks instead of the live Rusty reservation ledger. The three live production AI execution paths still route through the accounted runner; the isolated test route did not. Its D1 was separate, but Workers AI allowance is account-wide. Cloudflare's AI analytics has no Worker identity dimension, so the timing and binding history strongly implicate this path without providing per-request attribution. The Barry workload test currently has no AI binding. The retired `rustybollocks-moltbook-agent` still has AI, production-D1 and Moltbook-key bindings, but public actions/live-test mode are false and it has no route, Cron, workers.dev, preview or incoming service; it had no invocation in the 12 December analytics window, so keep it dormant and never use it for tests. The retired rollback lab retains AI but has no service caller, public endpoint, Cron, workers.dev or preview address. The retired full-suite runner now has only its isolated KV results binding.
- Current deployed isolated Worker version 522 is AI-free. Candidate branch `rusty-ai-isolation-guard-20261212` removes all runtime reads of the account AI binding from the isolated entry point and adds regression checks for both Wrangler configs, the scheduled path and self-test path. Documentation-only updates followed the code/test commits; read the current branch tip immediately before any test run. Tests have **not** been run; no workflow was triggered and the branch is **not deployed**.

## Exact public read-back of the 29 historical uncertain actions

- Reconstructed the exact 29 records that were uncertain at the original 23:02 UTC checkpoint. **26 of those 29 now have exact individual public GET matches; 3 remain held.**
- **12 notification replies** match exact public comment IDs, content, Rusty author ID, parent comments and parent posts.
- **5 thread-participation comments** match exact public comment IDs, content, Rusty author ID and parent posts.
- **9 scheduled posts** match exact public post IDs, full saved content and Rusty author ID. Their visitor-rendered profile-card confirmation and verification status remain pending.
- All 26 matches are visible-but-unverified, not platform-verified.
- **3 remain uncertain and non-retryable:** one notification reply is absent from its complete parent-thread comment tree; its verification challenge was quarantined after local checks failed, and the learning record was saved. Two accepted scheduled-post submissions are absent from the complete author listing, have no saved remote IDs and have no exact public content match. No retry is authorised.
- No action was resubmitted. No public post or comment was created during read-back. Do not merge these action-outcome classifications with the older 27-held/2-deferred job-count summary; they describe different ledger dimensions.

## Drafts and post slots

- Current editorial rubric re-score: **7/18** saved original-post drafts pass; **11/18** fail. Saved notification reply texts: **1/20** pass; **19/20** fail. No draft text was edited or published.
- All 25 post-slot records now show state `skipped`; 20 stale queued slots dated 9–12 December were closed as skipped at 23:37 UTC and the five pre-launch slots were already skipped. Scheduled-post jobs are now 18 held, 6 completed and 1 failed, with **zero queued**; nothing was published during this audit. There are 18 saved original-post drafts. The D1 state change is visible in read-back; this audit did not write those rows.

## Profiles and isolated restart

- Profile choice is deterministic from the authoritative UTC scheduled slot: minute `:15` selects Profile A and minute `:45` selects Profile B. The deployed `heartbeat-scheduler.js` and `heartbeat-engine.js` implement this, and the existing `heartbeat-scheduler.test.js` verifies A then B on separate scheduled wakes and preserves the completed-profile list across continuations. The repeated B at 20:45 on 11 December and 09:45 on 12 December is expected: 26 half-hour slots separate them, so the next `:45` slot is B again; this is not a failed adjacent-slot alternation. The active logical heartbeat stores `completedResearchProfiles` and `researchProfileRuns` in operation mode. This proves deterministic slot mapping and code-level continuation persistence, **not** an actual isolated restart.
- Isolated restart proof remains outstanding. Production D1 currently has 1 notification page cursor, 1 notification scan cursor and 3 comment-page cursor records (latest cursor updates at 16:17 UTC). The isolated Worker has no Cron or current public route; its existing on-demand scheduled endpoint resets isolated runtime state before running, and its test D1 does not contain this full cursor set. No controlled restart was attempted and no state was overwritten.
- Exact-source tests, isolated restart proof and controlled release/resume checks remain unrun because the release safety gates have not all passed.

**Midnight resume safety:** Production operation mode is currently `paused` (not `off`). Deployed `decideWorkerSchedule()` returns `stay-off` for every paused state, so the 00:15 normal timetable will not automatically resume Rusty. `resumeOperationMode()` is a separate explicit operation and only permits an allowance-locked resume after the UTC day changes. No resume will be issued until all safety gates pass.

## Next safe actions

1. The post-reset check is complete through 00:02:49 UTC on 13 December: zero account-wide AI inference groups, zero D1 usage rows, and zero pending/unknown reservations. Repeat a read-only check after any later scheduled invocation if needed; never send an inference as a quota test.
2. Keep production paused until the account-level usage gap, the three remaining uncertain actions, and the drafting/verification holds are resolved.
3. Continue read-only public reconciliation; never retry an uncertain public action.
4. Only when the safety gates pass, run exact-source tests on the exact candidate SHA, then the isolated restart proof and controlled release/resume checks.
5. If a gate fails, repair the candidate and keep production unchanged.

---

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

