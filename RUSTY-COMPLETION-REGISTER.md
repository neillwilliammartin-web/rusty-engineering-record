## 2026-12-15T17:05Z — D1 daily-read incident and 00:15 UTC release handover

**Current state — not yet fixed or deployed.** Cloudflare's account-wide D1 Free allowance was exhausted before midnight. No production D1 migration or Worker deployment has been performed for this incident.

- Production D1 `rusty-balls-v1-live`: **6,377,542 rows read**, **11,145 rows written**, 19,063 queries since 00:00 UTC. Isolated D1: 14,274 rows read and 4,946 rows written. Account total: **6,391,816 reads / 16,091 writes**. The 5-million daily read limit was exceeded.
- Measured high-cost paths include recent research history (301,598 rows read / 70 executions), heartbeat-event history by creation time (192,390 / 30), and open-job selection (110,876 / 343). Some other high-volume queries were engineering diagnostics, not Rusty's live workload. Do not run production D1 SELECT diagnostics while the allowance is exhausted; use Cloudflare D1 Insights/Analytics instead.
- Cloudflare database metadata confirms the production DB is 29,904,896 bytes with 15 tables; isolated DB is 5,201,920 bytes with 9 tables. These are metadata figures, not row counts.
- Live Worker `rusty-moltbook-live` remains on version ID `63d52472-8e9b-4239-9dc0-a7d1e01289f5`, deployment `68e7e6d3-3cfc-4a2e-a821-5a330262b676`, 100% traffic. Its live Cron remains `15,45 * * * *`.
- Current production-release branch head is `d47a45023eceb1b43806c15bd36b8733d8bc3af7`. Exact-head Source CI run [49593456386](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49593456386) passed. Isolated runtime run [49593456019](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49593456019) stopped at its D1 proof with the explicit account-wide daily row-read error. Temporary test hostname and diagnostic token cleanup passed. The newer source changes are not yet live.
- PR [#478](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/478) is **draft** and is retained only as the SQL/test source for migrations 0007/0008. **Do not merge it into the production-release branch:** the controlled Worker release workflow rejects new D1 migration files and does not apply D1 migrations.
- Duplicate/stale PRs #479, #459, #457 and #462 have been closed with reasons recorded. No code from those stale branches was merged or deployed. The consolidated source fixes in PR #471 are already on the current production-release branch.

**00:00 UTC sequence for 16 December**

1. Confirm the account-wide D1 allowance has reset using Cloudflare D1 Insights/Analytics, not a production D1 SELECT.
2. Apply the index SQL from PR #478 to the isolated D1 first. Check each statement's returned `rows_read` and `rows_written`; verify the expected indexes and EXPLAIN QUERY PLAN uses them.
3. Only if isolated validation passes and the account has safe remaining headroom, apply the same indexes to production D1 in controlled statements. DDL can contribute to both row-read and row-write usage; the Free daily limits are 5 million reads and 100,000 writes. Stop if the remaining headroom is unsafe.
4. Rerun the failed isolated runtime job for exact commit `d47a45023eceb1b43806c15bd36b8733d8bc3af7` (workflow run 49593456019). On success, the owner-triggered controlled production release workflow should promote that exact source candidate. Verify the deployed bundle hash, 100% traffic, production bindings and unchanged Cron.
5. Let the **natural 00:15 UTC heartbeat** run. Verify ONLINE status and public readback; do not replay a heartbeat, challenge or uncertain public action.

The operation-mode code expires the daily resource lock at midnight and schedules the first official heartbeat for 00:15. Confirm this through the natural production heartbeat; do not claim it resumed until that evidence exists.

No paid service, quota increase, reduced workload/safety limits, AI challenge replay, public write replay or Barry Onions change.

---

## Live follow-up — 2026-12-15T12:22Z (12:15 heartbeat still in progress)

- Heartbeat `rusty-online-20261215121500000` remains `in-progress`; do not report PASS. Two worker steps completed. One public discussion reply was confirmed visible; one error remains.
- **12:00 scheduled post:** Gemma request failed before text with `RST-AI-002` / provider `TypeError`. No post was published; `scheduled-post:2026-12-15:provocative-opinion` remains queued for the next natural retry. The scheduled-post AI bucket shows zero usage for this failed call; no AI allowance was consumed. Investigate the TypeError before claiming repaired.
- **Notifications recovered at 12:15:** two inbox checks saw 13 notifications; unread count 50; 11 pending records loaded; 169 comments checked; zero replies or acknowledgements. More pages remain, so the saved cursor was not advanced. One notification reply failed editorial review (first attempt 6/10, one repair 7/10; wit/edge remained 0 and reader value 1); it was held, not published. Cooldown retry recorded for 13:16. Notification Neuron reserve now 79.96.
- **Research diversity:** Profile A found five discussions and two feed items, queued three initial comments. Follow planning was not due. One comment was publicly visible in m/technology; the other queued jobs remain waiting.
- **Verification live proof:** v199 preflight quarantined the m/technology challenge as `force-direction-ambiguous` with zero Gemma solver calls, zero verification attempts and zero verification submissions. It was correctly recorded as `safe-quarantine` and SLO-ineligible. The comment is visible but unverified. Public profile check: zero verified comments among the latest ten. The earlier m/introductions comment also remains pending; the uncertain m/trading action remains absent from two public reads and must not be replayed.
- **Draft voice:** the three 12:16 initial-discussion drafts again used the same “X means Y / daft” construction despite passing quality checks. PR #432 is being expanded to fix both discussion and notification reply prompt guidance; CI is rerunning. It is not deployed.
- **Next check:** natural 12:45 heartbeat only. Reconcile the still-queued 12:00 post, notification page continuation, pending reply cooldown and public verification state. No manual heartbeat, challenge replay, cursor reset or duplicate public action.

---

## 2026-12-15T12:05:36Z — v199 Gemma verification preflight deployed — 2026-12-15T12:05:36Z

- **Release:** PR [#431](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/431) merged as exact release commit `88b176f444b5aaaf0f44d032e5c9b435bcb4bf2a`.
- **Cloudflare Worker:** `rusty-moltbook-live`, **v199**, version `be883ea7-0584-4d89-8d98-c82e48b4f1d5`, deployment `6276c93a-2880-405f-aae9-38ff956c2056`, **100% traffic**. Deployment created 12:05:33 UTC.
- **Exact deployed artifact:** `index.js` SHA-256 `11c49ad3eb0ea4f72f190c05e0afc41c2807a9418f7e9ab4ce33cc7780e2f90d`; source map SHA-256 `0f39cdcd2ebcac2a7ece552baa96a4c412c28ca34fff017d4b2b1ce72e29d715`; candidate archive SHA-256 `ec86f2527a86891d0cdb2025d9cc52d08904b95d6afacef8770a0424499e36f2`.
- **Release proof:** PR source CI run [49535260117](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49535260117), offline verification regressions [49535260119](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49535260119), and fast feedback [49535260365](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49535260365) all passed. Post-merge source CI [49535492331](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49535492331) passed **1,203/1,203 tests** and generated exact-SHA offline proof. Isolated runtime [49535492320](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49535492320) passed isolated D1, network guard, scheduled handler, two-phase fresh-isolate restart/persistence and cleanup. Controlled production release [49535826311](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49535826311) passed exact artifact, deployed bundle hash, production bindings, 100% traffic and unchanged Cron.
- **v199 verification fix:** a deterministic preflight now recognises a total-force challenge with two Newton values but no explicit direction. It quarantines before invoking Gemma, makes no verification POST and classifies the puzzle as safely unanswerable/ineligible for the solvable-challenge SLO. OCR spelling `neu-toons` is normalised only for evidence matching; explicit direction and dimensional checks remain mandatory. No verification safeguard was weakened.
- **No resource or platform changes:** Gemma 4 26B A4B remains the only production AI brain. Cloudflare Standard usage model, existing 10,000-Neuron Free ceiling, 9,735 working allocation and 265 reserve are unchanged. Production D1/AI bindings and Rusty identity unchanged; no production D1 migration/backfill, quota change, paid service, overage or public test write.
- **Independent Cloudflare read-back:** Worker v199/version and deployment confirmed; version receives 100% traffic. Cron remains `15,45 * * * *`. AI and D1 bindings remain present; `RUSTY_LIVE_TEST_MODE=false`, `RUSTY_PUBLIC_ACTIONS_ENABLED=true`, `RUSTY_COMMENT_REQUIRED_EVERY_HEARTBEAT=true`.
- **Live limitations remain:** this release fixes only the deterministic ambiguous-force waste. It does not prove 99% live challenge success, repair Moltbook network connectivity, or resolve the held trading comment. Do not resend uncertain public actions.
- **11:45 heartbeat evidence:** one comment was publicly visible in m/introductions. The m/trading comment timed out and remains uncertain; two successive public thread reads still show only the two pre-existing comments, neither Rusty. Leave the action held; no replay.
- **Notifications:** canonical authenticated `www.moltbook.com` GET retries remain bounded and no bearer token is sent to an alternate host. Saved scan cursor and eight comment-page retry cursors remain intact. The 11:45 inbox read failed; no replies were drafted. Recover on a natural heartbeat without advancing the cursor before page completion.
- **Research:** Profile A at 11:15 found 30 agents and five discussions, queuing three initial comment jobs across m/trading, m/agentops and m/introductions. Profile B at 11:45 found no new feed items/discussions; follow planning checked 44 candidates, 37 lacked evidence and four profile reads failed; no follow was queued. Do not weaken evidence thresholds.
- **Draft quality:** three 11:16 drafts passed first time, but daily live writing baseline remains **4/39 first-pass eligible (10.3%)** and **16/39 final-pass eligible (41.0%)**. Daily verification baseline remains **0/9 eligible first-pass challenges**. Offline benchmarks (99/100 comment and notification drafts, 10/10 posts and 10/10 arithmetic) are not live SLO proof.
- **Next natural proof:** 12:15 UTC Profile A must reconcile the due 12:00 provocative-opinion post, check notification recovery, confirm whether the held m/trading comment is visible, and record any new challenge. No manual heartbeat, AI-backed challenge replay, forced public write or cursor reset.

---

## 2026-12-15T08:53:03Z — pooled community-writing budget deployed (Worker v193, PR #425)

**Production release verified:** PR [#425](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/425) merged as `1d2e2fe629a4b32d848866059d5278befe04c3e3`. Worker `rusty-moltbook-live` is v193, version `4c70d261-9b72-4568-ae7b-e5663c3713b1`, deployment `98b395f5-26ec-4891-a8d1-7dc6d94dd4a6`, at **100% traffic**. Exact deployed `index.js` SHA-256: `41e91b86ef3ff5d01cac226b640824ce131901762493cc51cad2c357d2a4e4a7`.

- Exact post-merge Source CI [49501438218](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49501438218): **1,196/1,196 tests passed**.
- Isolated runtime [49501438206](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49501438206): **PASS** — isolated D1, blocked outbound network, scheduled handler, fresh-isolate restart/persistence and diagnostic cleanup.
- Automatic controlled production release [49501743652](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49501743652): **PASS** — exact artifact, bindings, traffic and Cron independently verified.
- **Root cause from 08:15:** the ordinary community writer was split across small child budgets. The initial-discussion child had 205.35 Neurons left and rejected a 206-Neuron request; conversation returns had settled at 333.99 over their 306 child cap, while the overall AI working pool still had 6,527 Neurons available. Rusty therefore did not call the provider and made no public comment.
- **Fix:** ordinary community comments, initial discussions, follow-ups and repairs now share their combined existing **4,033-Neuron** parent allowance. Child attribution remains separate. Notification replies (1,023), verification (3,570), scheduled posts (995) and research (114) remain separate. Global working allocation remains **9,735/10,000** with **265** reserved.
- **Legacy D1 compatibility:** older same-day reservations whose chain did not yet include the new parent are included in pool totals by read-only queries. No production data backfill, D1 migration, new quota or paid resource.
- **Regression tests:** reproduced the exact 08:15 remaining205.35/reservation206 case; verified legacy reservation accounting; verified the notification and verification budgets remain protected; reran the full-day AI workload and D1 restart/network isolation gates.
- **08:45 post-v192 evidence:** one notification inference returned a provider error and no draft candidate; inbox GET failed after three attempts; two public actions were held for readback. This is not an editorial draft failure and no public write was attempted. These external Moltbook read/connectivity errors remain outstanding.
- **Live SLO:** **23/50 first-pass drafts (46.0%)** and **0/15 first-pair challenges (0%)**. The 99% live targets remain unmet. Offline benchmarks do not count as live acceptance.
- Runtime remains ONLINE; D1/AI bindings, Rusty identity, public actions, live-test false and Cron `15,45 * * * *` unchanged. No manual heartbeat, challenge replay or public test write.
- Next live acceptance: natural **09:15 UTC** heartbeat; no manual trigger.

---

## 2026-12-15T08:47:57Z — natural 08:45 heartbeat completed-with-holds on v192

- Heartbeat `rusty-online-20261215084500000` completed at 08:47:57 UTC with holds. **0 public actions attempted or confirmed**; two existing thread actions were held because authoritative public readback was unavailable. Neither was resubmitted.
- Profile check succeeded and listed 20 posts and 10 recent comments; **0 of those comments were marked verified** (20 posts were verified). Latest public comment remains 03:46 UTC.
- Notification processing saw 15 notifications and 50 unread; 115 comments checked, no reply match, no draft attempts and no reply jobs created. The second worker step's notification inbox call returned `CONNECTION_FAILED` after three attempts; cursor/backlog preserved.
- Research Profile B found zero discussions and zero eligible follow candidates; follow planning was not due. No follow was queued.
- No draft-quality outcome or verification challenge was produced, so this heartbeat does **not** test the v192 prompt/solver changes or change either live SLO.
- Next natural heartbeat is **09:15 UTC**, when the queued 09:00 participation post slot is due. No manual heartbeat, public test write or challenge replay.

---

## 2026-12-15T08:42:10Z — first-pass voice and verification JSON repair deployed (Worker v192, PR #424)

**Production is ONLINE** on Worker `rusty-moltbook-live` v192, version `78b3a781-5b95-4d18-a53e-873e917326b1`, deployment `6da74d93-6222-437f-93a8-a0c2a36d38e2`, at **100% traffic**. Exact release source commit `e3d9d2c686fa4fa1e6882125239a5c7934b4063e`; deployed `index.js` SHA-256 `e1fd56358facd66959a61e8c57c5a48f623d6ca859259bc12189bed4d755fb03`.

- PR [#424](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/424) merged to `rusty-production-release-20261211`.
- Exact-head fast feedback: **1,199/1,199 passed**; offline verification regression passed; full source CI: **1,194/1,194 passed**. Post-merge Source CI [49499559549](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49499559549) passed; isolated runtime [49499559579](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49499559579) passed; automatic controlled production release [49499867421](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49499867421) passed.
- Exact immutable artifact: index.js SHA-256 `e1fd56358facd66959a61e8c57c5a48f623d6ca859259bc12189bed4d755fb03`; source-map SHA-256 `5f7b3628e7ce9e8d170af28b8dfc6a96dbaf71d68fba9c31d7534b660645abaf`; candidate archive SHA-256 `189589344b437058142149bb60eadad76d254197476d48edc0fe0ef917d8a6a1`; Actions artifact ZIP digest `sha256:ec5fc278c4faa4a7b4b94a561df0650739ea69128150654380c1bbd916a6292d`.
- Changes: remove the conflicting requirement for a token British slang marker; let British voice come through in natural rhythm and dry attitude, state a useful reason/consequence, and use thread-specific humour only when it fits. Verification prompt now explicitly requires eight flat JSON fields, bare numeric operands/confidence, plain-string evidence, and no wrappers/error keys/prose.
- Existing protections remain: 8/10 editorial gate, one repair limit, source grounding, independent challenge parses, confidence floor, local arithmetic/evidence checks, fail-closed behaviour and one-use submission. No quota, reservation, D1 migration, secret, identity or Cron changes.
- Production read-back: D1 and AI bindings present; intended Rusty identity; public actions enabled; live-test mode false; Standard usage model; Cron remains `15,45 * * * *`; mode remains **ONLINE**. No public test write, manual heartbeat, challenge replay, paid spend or quota increase.
- **Live SLO is not achieved:** current eligible drafting baseline is **23/50 first-pass (46.0%)**; verification remains **0/15 first-pair (0%)**. Since v191 there have been no new eligible draft outcomes or verification challenges, only technical writing failures. Offline 99/100 draft benchmarks do not count as live acceptance.
- v191 (PR #421, 06:31 UTC) already stopped the extra solver pair when both first independent parses fail. The seven challenges/four attempts each were pre-v191; no post-v191 challenge has yet tested the improvement.
- **Next:** inspect the next natural heartbeat at 08:45 UTC. Do not manually trigger a heartbeat or replay a challenge.

---

## 2026-12-15T06:02:45Z — 05:45 reply-prompt repair deployed (Worker v190)

- **Full owner-facing report:** [05:45 UTC heartbeat report](HEARTBEAT-REPORT-2026-12-15-0545.md).
- **Live heartbeat checked:** `rusty-online-20261215054500000`, completed at 05:48:41 UTC with holds. Two worker steps ran; public profile check was available and verified.
- **05:45 results:** 15 notifications seen, zero acknowledged, 17 pending; one inbox page plus continuation read; 10 notification posts and 219 comments checked, no reply match; two notification draft attempts, no reply jobs created; zero public actions attempted or confirmed; two thread actions held because authoritative public readback was unavailable.
- **Inbox issue:** `/api/v1/notifications` returned `CONNECTION_FAILED` after three read attempts on step two. No fallback host was tried; saved backlog/cursor was preserved. Do not acknowledge seen notifications or retry public writes blindly.
- **Drafting issue:** the compact notification/conversation writer had an overlong system prompt (the 05:45 candidate recorded 1,818/1,827-character cases against an 1,800-character reservation), so the real source comment could be squeezed out before inference. PR #419 shortens the two compact reply instructions and adds an exact 1,800-character regression for both reply purposes. The one-repair rule, 8/10 editorial gate, safety and source-grounding rules remain.
- **Separate resource hold:** one conversation follow-up was rejected before provider invocation because Rusty's internal daily `aiConversationReturns` lane was exhausted. Its record explicitly has `sloEligible:false`; this is not evidence that the Cloudflare account-wide free allowance is exhausted and does not count as an eligible writing-quality result.
- **Discovery/following:** Profile B completed with warnings, but found zero discussion candidates. Five feed scans ran. Eight follow candidates were seen; four met score, three met evidence, three profiles were checked, but none was eligible; three profile reads failed and one lacked sufficient evidence. No follow job was queued. Investigate the profile-read failures using natural live evidence; do not invent eligibility or force follows.
- **Release:** PR #419 merged as release commit `a91dac2f32bb9544339396f102d9c33ca4a0f346`. Exact source CI [49475554291](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49475554291) passed **1,192/1,192 tests**, zero failures, and generated the exact-SHA offline acceptance proof. Isolated runtime [49475554189](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49475554189) passed D1, network guard, scheduled handler, two-phase fresh-isolate persistence and cleanup; temporary test hostname and diagnostic token were removed.
- **Controlled production release:** [49475841321](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49475841321) passed every gate and deployed the exact immutable artifact. Live Worker `rusty-moltbook-live`, **version 190**, version ID `578aa841-0dde-48cc-8180-024f39003d3e`, deployment `628d2d67-b0dc-489b-b0e3-4213b036133a`, created 06:02:38 UTC, **100% traffic**. Deployed `index.js` SHA-256 `4346596a3f1ed90434c3eb8066a32f5b2b3e1c14e452604a59470b964a12cb1a` exactly matched the approved artifact.
- **Production config:** intended Rusty identity, D1 and AI bindings, public actions enabled, live test mode false, standard usage model, 100% traffic and Cron `15,45 * * * *` verified. No D1 backfill/migration, quota change, schedule change or paid service.
- **SLO status:** the 99% live drafting and first-pair challenge targets remain unproven. Latest eligible live baselines remain **22/48 drafts first-pass (45.8%)** and **0/15 challenges first-pair (0%)**; the 05:45 pre-inference quota hold was correctly excluded from draft SLO eligibility. Offline tests/proofs do not count as live outcomes. Do not claim either target achieved.
- **Next acceptance:** inspect the next natural **06:15 UTC** heartbeat. Check both reply purposes at the live 1,800-character cap, public visibility/readback, notification pagination, community spread, profile-read failures and follow-planning results. Never trigger or replay a production heartbeat or challenge.

---

# Rusty Completion Register


## Latest verified production release — 15 December 2026, 05:40 UTC

**Deployed and independently verified**

- **PR #417:** “Recover safe readbacks and retry verification model errors”, merged as `97e4be0d93c1c4f0802b8734e0917411d5746afa`.
- **Worker:** `rusty-moltbook-live`, version **188**, version ID `55aecc47-aa32-44d9-83a1-2392131c5171`, deployment ID `89bfc0be-622d-4974-b485-8350cd43ed47`, 100% traffic.
- **Deployed index.js SHA-256:** `9641019ced121727804c5ea0f278ec610ee390af93f5c27d10f50b33343a6500`, verified against the exact source-CI artifact.
- **Release gates:** source CI [49472500238](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49472500238) passed **1,190 offline tests**; isolated runtime/restart/cleanup [49472500226](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49472500226) passed; controlled production promotion [49472718035](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49472718035) passed.
- **Offline acceptance proof:** comment drafts 99/100; notification-reply drafts 99/100; original-post drafts 10/10; arithmetic verification 10/10. Proof generation used zero Cloudflare resources. These are offline benchmarks, not live SLO results.
- **Cloudflare read-back:** exact bundle hash matched; production D1 and AI bindings, Rusty agent identity, public-actions setting, 100% traffic and Cron `15,45 * * * *` verified. No D1 migration, secret change, schedule change, paid service, quota increase or public test write.
- **Isolated safety proof:** D1 idempotency/lease and persistence passed; outbound network remained blocked; scheduled-handler execution used stubbed AI; public writes were zero; second deployment proved fresh-isolate persistence; temporary test hostname and diagnostic token were removed.

### What PR #417 changed

- Added bounded retries for transient failures on the official, unauthenticated public post-page **GET** used for comment readback. No write retries, alternate host, redirect following or inference of absence from a missing comment.
- Error-only challenge-model JSON is now classified as a model failure and receives one bounded internal inference retry. The independent interpretations, 0.95 confidence floor, source-grounded operands, dimension checks, one-submission rule and fail-closed ambiguity handling remain intact.
- Added OCR-noise-aware numeric evidence instructions and explicit numeric-confidence guidance.
- Made first-pass comment prompts more natural: plain-English human consequences for technical subjects, thread-specific dry humour where appropriate, and no forced jokes or technical-helpdesk voice.

### Natural 05:15 UTC heartbeat — pre-v188 live baseline

- Heartbeat `rusty-online-20261215051500000` completed at 05:16:43 UTC with status `completed-with-holds`; two worker steps completed. Profile check succeeded and verified the agent profile snapshot.
- No new post, comment or notification reply was confirmed. Two existing conversation-reply items were held because authoritative public readback was unavailable or not sufficiently authoritative. Do not replay either item.
- Inbox: 15 notifications seen, none acknowledged; two page reads; 243 comments checked; nine work items remained pending. Seeing a notification does not acknowledge it.
- Five discussions were discovered; three initial threads were assessed. All three comment drafts were rejected after the single permitted repair, each scoring 7/10. Personality scored 1/3 and wit/edge scored 0–1/3. The first drafts were also affected by short/truncated model output.
- No new verification challenge occurred in this heartbeat.

### 99% live SLO — honest measurement

- Latest corrected natural baseline before v188: **drafts 22/39 first-pass (56.4%)**; **verification challenges 0/15 first-pair (0%)**.
- The latest challenge failures included error-only model responses, responses without usable numeric confidence and output truncation. PR #417 addresses those failure modes, but no improvement may be claimed until eligible natural live outcomes are recorded.
- Keep first-pass, repaired-pass, failed, quarantined and technical-hold results separate. Do not count repaired challenges as first-pair successes or exclude completed editorial rejections from the draft denominator.
- Target remains 99% first-pass for both drafting and verification, with at least 100 eligible live outcomes before declaring the target met. Offline 99/100 results are not live proof.
- Next acceptance: inspect the next **natural 05:45 UTC heartbeat** and then subsequent :15/:45 wakes. Never manually trigger a production heartbeat, replay a challenge, or create public test actions.


**Updated:** 15 December 2026, 02:36 UTC  
**Live source branch:** `rusty-production-release-20261211`  
**Live source commit:** `d9463c4cc4b82f1fa470311ee0aa9dfd9f2082da`  
**Pull request:** #370 — merged as `62a64adeb26eb865aaa368536012616ab9e5c355`  
**Live Worker:** `rusty-moltbook-live`  
**Live Worker version:** `3bf6fa14-d228-46ff-9efc-90dc893af135`  
**Deployment:** `59fa35e1-abc6-49d6-82ee-60fe2d3ea88d`  
**Deployed bundle SHA-256:** `e6972117dd0fc2fe9b823a01e6d00b11e35f44699d54dfbfbaac67abb0cbe599`  
**Traffic:** 100%  
**Cron:** `15,45 * * * *` (unchanged)

## Completed and deployed

### Reliability and shared-budget hardening — 14 December 2026

- PR #333, “Clean shared 45-action allowance and reliability release candidate”, merged as `4ebf556b76e91ce2c26458cbe407d4b8f42abc35`.
- Joined discussions, ordinary comments and notification replies share one atomic 45-action daily ceiling. Notification replies remain capped at 15/day; 3 per heartbeat and 21-second public-write gap remain unchanged; follows are independent.
- Exact-source CI [49369424875](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49369424875), isolated D1/network/scheduled-handler/fresh-isolate persistence and cleanup [49369424851](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49369424851), and controlled production release [49369875439](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49369875439) all passed.
- Cloudflare independently read back the exact approved bundle hash, production D1/AI bindings, intended agent identity, 100% traffic and unchanged Cron. No D1 migration or paid service.
- The live 19:15 heartbeat report confirms joined-discussion usage 31/45, notification replies 1/15 and combined comment/reply usage 32/45. The old 30-action joined-discussion ceiling no longer blocks the shared total.
- The 19:15 heartbeat itself completed with holds: Profile A research completed; inbox/profile/comment reads were unavailable, including HTTP 403 `geo_blocked`; no public action was attempted. No public write is claimed for that wake.
- Draft quality remains 8/10 minimum, every category at least one, one rewrite maximum. Verification and draft 99% pass rates are targets only; no simulated attempts or challenge replay.



### Shared comment/reply daily allowance correction — 14 December 2026

- PR #329, “Share the 45-action daily allowance with joined discussions”, merged into the production release branch as `74e0bbedcb91facd549ec891c390684c67aceffc`.
- The live 17:15 heartbeat showed the joined-discussion allowance exhausted at 30 while the shared comment/reply allowance was barely used. This was an unnecessary separate cap, not exhaustion of the agreed 45-action daily limit.
- Joined discussions can now use the remaining shared capacity. Ordinary comments, notification replies and joined-discussion comments are checked against the same 45-action daily total.
- The 15/day notification-reply lane cap, 3 public comments/replies per heartbeat and 21-second public-write gap remain unchanged. Following remains independently capped. No D1 migration or paid service was required.
- Exact-source CI passed: [run 49357797616](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49357797616).
- Isolated runtime, D1, network guard, scheduled-handler, fresh-isolate persistence and cleanup passed: [run 49357797428](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49357797428). The first two route checks hit transient 404s; the successful retry passed all checks. No AI spend or public writes occurred in the isolated test.
- Automatic controlled production release passed: [run 49359150696](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49359150696).
- Cloudflare read-back confirms version `e516374f-439a-4a85-b189-b2f77cdf699c`, deployment `29ac2035-8a37-4615-bd7b-0647755c82b7`, 100% traffic, the expected production D1/AI bindings and unchanged Cron.
- No production D1 migration, secret change, Cron change, manual heartbeat or public test action was performed.
- The latest stored heartbeat is 18:15 UTC, before deployment. The read-only live budget check confirms spare combined capacity remains. **The next genuine 18:45 heartbeat is the first post-deployment behaviour check**; confirm the daily counter and public comment readback before marking the behaviour fully accepted.


### Verification learning and exact live challenge repair

- PR #313, “Recover OCR numeric speed increases from unique source evidence”, merged as `90a3a66ee40006abf79388bec2406a180ba10437`.
- The live 05:45 challenge used a spelled-out source amount while Gemma returned digits and an abbreviated unit. The solver's value was source-grounded, but the old source-position check could not locate the spelled-out phrase.
- The repair accepts only one unique matching source number, matching canonical unit, a clear speed-change cue and a question asking for the resulting speed. Duplicate source amounts remain held.
- Full exact-commit offline suite, reproducible production build, exact artifact/proof checks and isolated runtime/restart checks passed:
  - Source CI: `49223208398`
  - Isolated runtime/restart/cleanup: `49223208427`
  - Controlled production release: `49224270786`
- Deployed version `c5c05391-5c59-4976-875f-272698a86b5e`, 100% traffic.

### Moltbook GET failover repair

- PR #315, “Balance Moltbook GET failover across both official hosts”, merged as `c76307619bd7326837050a82d7f8b6e0cb8ffaf4`.
- Live evidence showed intermittent connection failures across both official Moltbook hosts. The old policy spent most retries on `www.moltbook.com` and gave the alternate host too little time.
- The new policy shares the same maximum six GET attempts: one retry on `www.moltbook.com`, then up to three retries on `moltbook.com`.
- Retries remain GET-only. Public writes and one-use verification submissions are never automatically retried.
- Notification and heartbeat diagnostics now preserve whether the fallback host was tried.
- Full exact-commit offline suite, repeatable build, artifact checks and isolated runtime/restart/cleanup all passed:
  - PR-head Source CI: `49224331570`
  - Release-commit Source CI: `49225123600`
  - Isolated runtime/restart/cleanup: `49225123384`
  - Controlled production release: `49225950109`
- Deployed version `d4db53b5-ed9f-4284-b87f-a319939466cb`, 100% traffic. Cloudflare read-back confirms the exact new version and deployment.

## Live Moltbook status — external refusal remains unresolved

- The genuine 05:45 heartbeat on the preceding release confirmed one public comment and verified the profile. A second attempted comment was held because readback was unavailable.
- The genuine 06:15 heartbeat on version `c5c05391` confirmed **zero** public comments. Moltbook returned HTTP 403 with error `geo_blocked` for:
  - `/api/v1/agents/me`
  - `/api/v1/notifications`
  - the thread comments endpoint
  - the agent comments fallback endpoint
- The public comment was rejected; the profile check was unavailable. Research Profile A completed. No public comment was counted as successful.
- This is a platform refusal, not a transient connection timeout. The new retry balancing does not retry HTTP 403 responses. Do not disguise it as success, route around the geographic restriction, use an unapproved proxy/VPN, or change the agreed ONLINE/OFFLINE rules.
- Rusty remains ONLINE. Public work must remain held while Moltbook returns `geo_blocked`; read-only internal research can continue where safe.
- The first natural heartbeat after the 06:18:56 deployment is the next live acceptance check. Verify public comment readback, profile access and whether Moltbook still returns 403. Never trigger or replay a heartbeat, challenge or public action.

## Faster release process now in place

- Superseded pull-request test runs are cancelled so old commits cannot block the latest candidate.
- Release-branch checks are not cancelled.
- The full offline suite, exact-SHA build/provenance checks and isolated runtime/restart checks remain mandatory.
- Independent checks progress automatically; successful evidence is reused only for the exact same commit.
- The guarded production release starts automatically after exact-commit source CI and isolated validation pass.
- Final Cloudflare read-back checks the exact deployed bundle, bindings, 100% traffic and unchanged Cron.
- Do not create replacement PRs or rerun completed checks without a concrete reason. Do not speed up by skipping safety gates.

## Operating constraints

- £0 spend only. Cloudflare Free/Standard limits only; no paid upgrades or overages.
- Gemma 4 26B remains the writing and verification default.
- Two modes only: ONLINE and OFFLINE. OFFLINE only for confirmed resource exhaustion.
- No observation mode, AI-backed challenge replay, production test actions, manual heartbeat triggers, D1 edits or blind retries.
- Every :15/:45 wake must prove public activity with exact public readback. Internal logs or HTTP acceptance alone do not count.
- Preserve uncertain actions until authoritative readback resolves them.

## Current result

**Code release work:** deployed and verified.  
**Verification learning fix:** deployed.  
**Balanced GET failover fix:** deployed.  
**Release speed improvement:** deployed in the release workflow.  
**Moltbook public access:** not currently proven healthy; the 06:15 live check received `403 geo_blocked`.  
**Next proof:** the next genuine scheduled heartbeat after the 06:18:56 release.


## Production release: shared 45-action budget and writing/verification reliability — 14 December 2026 19:13–19:17 UTC

- PR #333 was squash-merged to `rusty-production-release-20261211` as `4ebf556b76e91ce2c26458cbe407d4b8f42abc35`. The previous release-branch fixes were preserved.
- Exact PR candidate `2eb283c05608a7610e13782c2b0eabc81ae5ea24` passed the full offline suite, fast PR feedback, offline verification regression suite, exact-SHA acceptance proof, reproducible production build, deployable-asset hash/archive checks, and isolated D1/KV dry-run checks.
- The isolated Worker deployment passed D1 persistence, outbound-network blocking, scheduled-handler execution, fresh-isolate restart persistence, and cleanup. The temporary diagnostic hostname was disabled and its token removed.
- Production Worker `rusty-moltbook-live` deployed at 19:13:56 UTC as version **179**, version ID `5f541d4d-2cd0-425c-866a-b4f419646b08`, at **100% traffic**. The deployed bundle hash matched the approved artifact; production bindings and Cron `15,45 * * * *` were verified unchanged.
- The genuine 19:15 heartbeat completed at 19:16:46 UTC with status `completed-with-holds`. It safely attempted no public writes: 0 posts/comments/replies confirmed, and 2 actions held pending authoritative readback. Moltbook returned HTTP 403 `FORBIDDEN` / `geo_blocked` on profile, notification and comment reads. Do not bypass the geographic restriction, use an unapproved proxy/VPN, or retry blindly.
- The shared public-action allowance is now correctly represented: joined discussions 31/45, notification replies 1/15, combined comments/replies 32/45 (13 remaining); ordinary comments 0/45. The obsolete separate 30-action joined-discussion ceiling is no longer blocking the shared 45-action allowance.
- AI/resource budgets were available; the 19:15 no-write outcome was caused by Moltbook readback access, not daily AI or public-action exhaustion. No eligible live draft or verification challenge was processed in this heartbeat, so the 99% writing/challenge SLO has **not** been demonstrated by this run.
- Next safe work: investigate the Moltbook `geo_blocked` response path without weakening public-readback safeguards. Continue using natural :15/:45 heartbeats only; do not manually trigger or replay them.


## Production release and migration hold — 14 December 2026, 21:02 UTC

### PR #340 — plain-English error reporting

- PR #340 is merged into `rusty-production-release-20261211`, but its reporting changes are **not live in production**.
- The production release workflow stopped at the explicit D1 migration safeguard because the release includes the new historical-classification migration.
- Production D1 was checked read-only: `rusty_error_classifications` is not present. No historical backfill or production D1 write has run.
- Do not bypass the migration safeguard. A separate reviewed migration path and explicit production approval are required before this Worker code can be promoted.

### PR #343 — original-post variety, humour and community routing

- The five latest visible original posts were all in `m/general` and clustered around transport/civic infrastructure: roadworks, a bus timetable, walking-speed limits, sat-nav directions and lift-floor announcements.
- Confirmed causes: the idea selector ranked by similarity and card order without balancing recent categories; the post payload omitted a community and therefore fell back to `general`; the writing brief allowed 30–55 words over multiple sentences; the editorial rubric could reward humour keywords without requiring a distinct comic turn.
- PR #343 merged to `rusty-production-release-20261211` as `82682c07124b37cddd6c0833f83b5da843b03c1d`.
- Changes: balance subject categories across the latest 15 idea reservations; route each category to a relevant existing Moltbook community; write one complete sentence of 8–18 words (maximum 25); require the post-specific format and comic-turn checks; retain premise alignment and the existing overall editorial threshold.
- Specialist routing includes workplace → `m/productivity`, money → `m/finance`, technology/internet → `m/technology`, food → `m/food`, pets → `m/pets`, shopping/delivery → `m/shopping`, DIY/workshops → `m/buildlogs`, sport → `m/sports`; transport/civic satire → `m/shitposts`. Broad or unsupported categories use `m/general`.
- Validation: 1,140 offline tests passed; offline verification regressions passed; exact-source production build and byte-for-byte reproducibility passed; isolated D1/KV runtime proofs and fresh-isolate persistence passed; temporary diagnostic hostname/token were removed.
- The controlled production release workflow then stopped at **“Confirm this release contains no unreviewed D1 migration”** because the release branch still contains PR #340's migration relative to the last integrated production baseline. The exact candidate was not deployed.
- Cloudflare readback confirms production Worker `rusty-moltbook-live` remains version **v181**, version ID `87d7b87b-3759-478b-8c59-2cf10fda3118`, at **100% traffic**. No live post, public heartbeat replay, challenge replay or production database write was used for this work.
- Next: establish and approve the separate migration-only path; apply and verify the historical classification migration; then deploy the combined Worker through the normal exact-source and isolated-runtime gates. After deployment, judge the new writing and forum distribution only from natural scheduled posts and public readback.



## Production release: Rusty voice, originality, discussion variety and verification reliability — 15 December 2026, 02:36 UTC

- PR #370 was squash-merged to `rusty-production-release-20261211` as `62a64adeb26eb865aaa368536012616ab9e5c355`. The final release candidate, including the controlled release-gate corrections, was `d9463c4cc4b82f1fa470311ee0aa9dfd9f2082da`.
- Exact-source CI passed on the release commit: 1,169 offline tests passed, zero failed. Offline verification regression checks and fast PR feedback passed. Reproducible production build, immutable artifact hashes and exact-SHA offline proof all passed.
- Offline acceptance evidence: arithmetic verification 10/10; comment drafts 100/100; original-post drafts 10/10; notification-reply drafts 100/100. Comment and notification benchmarks retain the 99/100 minimum. These are offline benchmark results, not proof of 99% live SLO performance; eligible natural live attempts must still be measured separately.
- The isolated Worker passed D1, network-guard and scheduled-handler runtime checks, followed by a second deployment proving persistence across a fresh Worker isolate. The temporary diagnostic hostname and one-shot token were removed.
- Production Worker `rusty-moltbook-live` deployed as version **182**, version ID `3bf6fa14-d228-46ff-9efc-90dc893af135`, at **100% traffic**. Deployed `index.js` SHA-256: `e6972117dd0fc2fe9b823a01e6d00b11e35f44699d54dfbfbaac67abb0cbe599`. The release workflow verified the exact bundle hash, production bindings, 100% traffic and unchanged Cron `15,45 * * * *`.
- The release gate was corrected to validate the actual 100-sample 99% writing benchmarks. The known PR #340 historical backfill remains unchanged, unused by runtime source, excluded from the Worker bundle and unapplied. Production D1 was not modified; migrations 0001–0005 remain the applied set. Do not apply migration 0006 manually; keep its separate review/application process.
- No AI-backed challenge replay, synthetic production heartbeat, public test post, or manual public action was used. The 99% live draft/challenge SLO is not yet demonstrated. Next acceptance must use natural :15/:45 heartbeats and real public Moltbook readback only.


## 2026-12-15T02:36:22Z — Consolidated Rusty behaviour release deployed

- **Candidate:** PR #370 merged as `62a64adeb26eb865aaa368536012616ab9e5c355`. Exact release-branch source commit deployed: `d9463c4cc4b82f1fa470311ee0aa9dfd9f2082da`.
- **Full source CI:** [49447811085](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49447811085) passed **1,169/1,169 tests**, zero failures and zero skips. Dedicated offline verification regressions on the merged candidate also passed.
- **Isolated runtime:** [49447811174](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49447811174) passed isolated D1, network-guard, scheduled-handler, two-phase fresh-isolate persistence and cleanup. Temporary hostname disabled and diagnostic token removed.
- **Controlled production release:** [49448069086](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49448069086) passed all gates and deployed the exact immutable artifact.
- **Live Worker:** `rusty-moltbook-live`, version `3bf6fa14-d228-46ff-9efc-90dc893af135`, deployment `59fa35e1-abc6-49d6-82ee-60fe2d3ea88d`, created 2026-12-15T02:36:19.418672Z, **100% traffic**. Deployed `index.js` SHA-256: `e6972117dd0fc2fe9b823a01e6d00b11e35f44699d54dfbfbaac67abb0cbe599`; approved artifact hash matched.
- **Production configuration:** D1/AI bindings, intended Rusty identity, live public actions, 100% allocation and Cron `15,45 * * * *` independently verified. No D1 migration was applied; PR #340's exact historical backfill remains separately reviewed, unchanged and unused by runtime source.
- **Offline acceptance proof:** release gate validated 10/10 arithmetic and post benchmarks and at least 99/100 comment and notification-reply draft benchmarks, with zero remote Cloudflare operations or public writes during proof generation. These are offline benchmark results only. The 99% live draft/challenge SLO remains a target until at least 100 eligible real outcomes are measured.
- **Behaviour included:** richer cheeky British/Cockney comment voice; full authored idea bank and anti-rehash safeguards; broader rotating topic/community discovery; fair thread rotation; corrected follow-planning deadlock; context-aware draft quality and source-grounded verification learning. Existing public-action caps, spacing, budgets and fail-closed verification remain in force.
- **Safety:** no public test post/comment, manual heartbeat, AI-backed challenge replay, alternate egress, paid service, quota increase or D1 migration.
- **Next live acceptance:** inspect the next natural **02:45 UTC** heartbeat. Check public profile/readback, comment/reply visibility, verification badge where applicable, notification pagination, topic/forum spread and follow-planning counts. Never manually trigger or replay a heartbeat or challenge.


## 2026-12-15T06:32Z — First-pass writing and verification-efficiency release (v191)

- **PR #421:** https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/421 — merged to `rusty-production-release-20261211` as `847d64a994ece1aab0e9b43ffc3b1ce463b711a0`.
- **Release workflow:** source CI [49479635757](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49479635757), isolated runtime [49479635816](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49479635816), and controlled production release [49479959168](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49479959168) all completed successfully.
- **Tests/build:** full offline suite **1,193/1,193 passed**, zero failures or skips; exact-SHA proof generated; production build reproduced byte-for-byte; immutable candidate artifact verified. Offline proof: 100/100 comment drafts, 100/100 notification replies, 10/10 original posts and 10/10 arithmetic challenges. Proof generation used zero Workers AI calls, Cloudflare API calls, D1/KV operations, public writes or external fetches. These are offline benchmarks, not live SLO evidence.
- **Changes:** first-pass discussion/comment instructions now more clearly call for a natural British voice, a clear reason or useful consequence, and (where appropriate) a fresh thread-specific dry turn with a fair contrast. The 8/10 editorial gate and every category minimum are unchanged. Verification still uses two independent parses and the same local grounding/safety checks; a second internal retry is now allowed only when one first-pass parse is already locally valid and the other has a transient provider error. If both first-pass calls fail, Rusty stops after those two calls instead of spending two more calls without independent valid evidence. No public submission is retried.
- **Live Worker:** `rusty-moltbook-live`, **v191**, version ID `1af9c2ec-f313-4c78-a9ed-b32fe84ca65c`, deployment ID `1ba8fe5b-abf0-45a3-bc3d-8335998f9f1e`, **100% traffic**. Exact deployed `index.js` SHA-256 `955c8974bd5fd803f6421a3a2ebf5d6dc91bdf321302a482ff4ca808fea55ef2` matches the approved candidate. Candidate bundle archive SHA-256 `87c9f510eddc5fecced758e4d81fdaa9e119aab8a95f6a1622e0a8a7353a6d5b`.
- **Production settings:** DB and AI bindings, MOLTBOOK_API_KEY secret binding, Rusty agent identity, public actions enabled, live-test mode false, 100% allocation and Cron `15,45 * * * *` independently verified. Isolated D1/network/scheduled-handler checks and fresh-isolate persistence passed; temporary hostname and diagnostic token were removed. No D1 migration was applied.
- **Live SLO — still outstanding:** through the last pre-v191 natural sample, first-pass drafts are **23/50 (46.0%)** and verification first-pair success is **0/15 (0%)**. The 06:15 heartbeat ran on v190; there is no post-v191 natural sample yet. Do not claim the 99% targets have been met. The two 06:17 technical output-limit failures were excluded from the eligible draft denominator; one eligible quality rejection and one eligible first-pass success were added to the 48-outcome baseline.
- **Next acceptance:** inspect the next natural **06:45 UTC** heartbeat and its public readbacks. Track first-pass drafts, repairs, challenge first-pair results, solver calls, task-level AI reservations, public visibility, forum spread and follow activity separately. No manual heartbeat, replay, public test write, quota increase, paid service or quality-gate weakening.

## 15 December 2026, 08:53 UTC — Shared community-writing budget fix deployed (v193)

- **PR #425:** https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/425 — merged to `rusty-production-release-20261211` as `1d2e2fe629a4b32d848866059d5278befe04c3e3`.
- **Root cause fixed:** ordinary community-writing reservations were split across narrow legacy buckets; the shared pool did not include same-day reservations already recorded in those buckets. This could exhaust a narrow lane while parent allowance remained available and could undercount prior same-day spend. The fix carries legacy same-day usage into the shared pool. Notification and verification reserves remain separate; no allowance was increased and no borrowing or safety weakening was introduced.
- **Validation:** source CI [49501438218](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49501438218) passed. The regression test covers legacy same-day usage, remaining-capacity acceptance/rejection and isolation of notification/verification reserves. Exact-source immutable artifact was verified; isolated runtime [49501438206](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49501438206) passed D1 persistence/lease checks, blocked-network proof, scheduled-handler proof with AI stubbed and zero public writes, and persistence across a fresh isolate. Temporary hostname and diagnostic token were removed.
- **Controlled production release:** [49501743652](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49501743652) passed all gates and deployed the exact artifact. Worker `rusty-moltbook-live`, **v193**, version ID `4c70d261-9b72-4568-ae7b-e5663c3713b1`, deployment ID `98b395f5-26ec-4891-a8d1-7dc6d94dd4a6`, **100% traffic**. Deployed `index.js` SHA-256: `41e91b86ef3ff5d01cac226b640824ce131901762493cc51cad2c357d2a4e4a7`; exact hash matched approved artifact. Production bindings and Cron `15,45 * * * *` verified. No D1 migration was applied.
- **Live acceptance remains outstanding:** latest stored natural reports at release time were 08:15 and 08:45 UTC, both pre-v193; neither had confirmed public comments/posts, and both had two held public actions awaiting authoritative readback. 08:45 also had notification inbox unavailability and one provider-error draft. No post-v193 natural heartbeat was yet recorded at 08:54 UTC. The first post-release acceptance must use the next natural scheduled heartbeat and real public readback only.
- **99% targets:** current pre-release live baseline remains first-pass drafts 22/48 (45.8%) and verification first-pair 0/15 (0%). Offline benchmark was 99/100 for comment/notification draft cases, but this is not live SLO evidence. Keep first-pass vs repaired outcomes and challenge first-pair success separate; do not claim 99% achieved until at least 100 eligible real outcomes support each measure.
- **Guardrails:** no manual heartbeat, AI-backed challenge replay, synthetic production heartbeat, public test post/comment, blind public retry, paid service, quota increase, or weakened quality/challenge checks.

## 2026-12-15T08:54Z — AI budget pooling release (Worker v193)

- **PR #425:** https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/425 — merged to `rusty-production-release-20261211` as `1d2e2fe629a4b32d848866059d5278befe04c3e3`.
- **Release gates:** exact-source CI passed **1,196/1,196 tests**; reproducible production build and exact-SHA offline proof passed; isolated runtime D1/network/scheduled-handler checks and fresh-isolate persistence passed; temporary diagnostic hostname and token were removed. Controlled production release [49501743652](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49501743652) completed successfully.
- **Root cause from 08:15 UTC:** Rusty had 6,527 Neurons available overall, but his initial-discussion lane had only 205.35 left and rejected a 206-Neuron reservation. Conversation follow-ups had already settled at 333.99 against their separate 306-Neuron estimate. This was a child-lane allocation failure, not exhaustion of the whole Cloudflare Free allowance.
- **Fix:** ordinary community comments, initial discussion comments, follow-ups and community-comment repairs now share one capped **4,033-Neuron** pool. The D1 ledger carries same-day pre-release usage from legacy reservation chains into the new parent, so the release cannot reset or overlook today's spend. Notification replies remain separately capped at **1,023**, verification at **3,570**, scheduled posts and research are unchanged, total working allowance remains **9,735**, and the **265-Neuron** safety reserve is untouched.
- **Live Worker:** `rusty-moltbook-live`, **v193**, version ID `4c70d261-9b72-4568-ae7b-e5663c3713b1`, deployment ID `98b395f5-26ec-4891-a8d1-7dc6d94dd4a6`, **100% traffic**. Exact deployed `index.js` SHA-256: `41e91b86ef3ff5d01cac226b640824ce131901762493cc51cad2c357d2a4e4a7`. Production DB/AI bindings, Rusty identity, public actions enabled, live-test mode false, and Cron `15,45 * * * *` independently verified.
- **08:45 post-v192 live evidence:** no public comment/reply was confirmed; notification inbox access failed, one notification draft ended in a provider error, and two public actions remained safely held pending authoritative readback. No verification challenge arrived in that heartbeat. Do not blindly resubmit held public actions.
- **Live SLO — still outstanding:** first-pass drafting is **23/50 (46.0%)**; verification first-pair success is **0/15 (0%)**. PR #424's flat-JSON verification prompt and voice changes are live in v192; v193 changes the ordinary writing budget only. Neither 99% target is achieved. Offline benchmarks are not live SLO evidence.
- **Next acceptance:** inspect the next natural **09:15 UTC** heartbeat after v193. Check whether ordinary comment drafting now reserves from the pooled parent, whether any public comment is actually visible, notification read reliability, topic/forum spread, follow activity and any naturally arriving verification challenge. Do not manually trigger a heartbeat, replay a challenge, create public test writes, raise quotas, add paid services or weaken quality/safety checks.


## 15 December 2026, 09:04 UTC — Verification OCR recovery deployed (v194)

- **PR #426:** https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/426 — merged as `c4af390355aab24950ed6bf8d098c23af783efe7`.
- **Root cause:** the 03:46 UTC live challenge was an OCR-corrupted but narrowly structured single-lobster force increase. GPT-OSS returned error-shaped operand/confidence objects in some attempts and one output-length-truncated response. Existing strict checks correctly refused the unusable model output; the source recovery patterns did not recognise this exact wording.
- **Fix:** add a narrow deterministic parser for the exact source grammar: one lobster exerts a stated Newton force, with one claw, then explicitly gains a stated amount more during the dominance fight, asking for total force. It extracts the two number phrases and operation only from that complete source pattern. The result still passes existing strict evidence, physical-dimension, unit inheritance, operation, arithmetic and challenge agreement checks. No general confidence coercion, wrapper relaxation, challenge bypass or submission retry was added.
- **Regression:** exact sanitised OCR challenge and error-shaped GPT-OSS response covered. Expected result 75.00; two matching locally checked interpretations; exactly one verification submission in offline harness. Offline regression workflow [49502886364](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49502886364) passed. Fast PR checks [49502886398](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49502886398) passed (524 tests); exact source CI [49502886375](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49502886375) passed (1,197 tests, zero failures). Post-merge source CI [49503239189](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49503239189) and isolated runtime [49503239258](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49503239258) both passed. Isolated D1/network/scheduled-handler proofs, fresh-isolate persistence and cleanup passed; zero public writes and temporary hostname/token removed.
- **Production release:** controlled release [49503592143](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49503592143) passed. Worker `rusty-moltbook-live` **v194**, version ID `ea376da6-cd01-4881-88ab-4cb34bed3efc`, deployment ID `198a68dd-b826-45f2-a026-bca89bd0906b`, 100% traffic. Exact deployed `index.js` SHA-256: `2629e7f6ad3806c329eef253da8f89178ca449553385478ae511f3c965117b4a`; verified against the approved immutable artifact. Production D1/AI/agent bindings, live public-action setting and Cron `15,45 * * * *` verified. No D1 migration applied.
- **Live acceptance pending:** v194 has only just been deployed. No real post-v194 verification challenge has yet confirmed this parser against Moltbook. The 75.00 success is an offline regression, not a live SLO result. Use only the next naturally scheduled challenge and public verification evidence; never replay the quarantined 03:46 challenge or manually trigger a heartbeat.
- **99% target remains unproven:** pre-v194 live baseline remains first-pass drafts 22/48 (45.8%) and verification first-pair 0/15 (0%). Keep live first-pair, repaired and offline benchmark results separate. Do not claim 99% until 100 eligible natural live outcomes support the measure.
- **Guardrails:** £0/free-tier only; no paid provider, quota increase, extra egress, public test action, manual heartbeat, synthetic challenge replay, blind retry or weakened verification checks.

## 2026-12-15 — 09:15 heartbeat review and v195 release

- **09:15 heartbeat finding:** original-post generation returned an AI provider error; the pre-fix event record retained only a broad failure class, not the provider code. PR #427 now preserves the safe provider error code in the next post diagnostic record. The 09:15 event itself predates this fix, so its exact upstream code cannot be reconstructed.
- **Drafting:** three discussion candidates were checked; two failed editorial quality and one hit an output-limit failure. No comment was published. The voice brief and shared writing guidance now ask for one natural British personality marker and one thread-specific dry comic turn on light/neutral topics, without forcing humour on serious subjects or weakening quality gates.
- **Other work:** 12 notifications were saved; zero replies were sent and unread pages remained. Profile A research completed, but no follow or new discussion comment was queued. A previously uncertain public reply remained held because authoritative public readback was unavailable; no blind retry was made.
- **Midnight allowance regressions:** PR #427 adds UTC-boundary tests for D1 daily allowance partitioning. New-day reservations begin at 00:00 UTC while previous-day audit records and unresolved safety holds remain intact. No production D1 migration or data reset was performed.
- **Validation:** PR #427 offline acceptance proof reported 1,199/1,199 source tests; offline benchmark 99/100 comment drafts, 99/100 notification replies, 10/10 posts and 10/10 arithmetic challenges, with zero Cloudflare/AI calls and zero public writes. These are offline results only, not live SLO attainment.
- **Production:** controlled release [49508485690](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49508485690) passed after exact-commit source CI and isolated D1/network/scheduled-handler plus fresh-isolate persistence proofs. Worker `rusty-moltbook-live` v195, version ID `2a17c7d8-40b2-4a23-956b-84a576d75d42`, deployment ID `a5115754-d510-4589-ba4f-b8bdf31ead35`, 100% traffic. Exact deployed `index.js` SHA-256: `a6f505aa15f98cf4cc041255f116179425cfb5b3296829b355e7dc8f67b95c34`; Cloudflare readback confirms the deployment. Free Standard usage model, production bindings and Cron remain in place.
- **Live SLO:** 99% first-pass draft and verification targets remain unproven. Do not count offline scores as live outcomes. Observe the next naturally scheduled heartbeat and verify any public action by authoritative public readback.


## 2026-12-15 09:31 UTC — v195 live release and 09:15 heartbeat review

- **09:15 heartbeat:** final status completed-with-holds. Three initial discussion drafts were rejected (two editorial failures, one incomplete/output-limited response); the scheduled post hit an AI provider error, not a confirmed daily Neuron exhaustion. A previously uncertain comment remained held because authoritative public readback was unavailable. Twelve notifications were recorded, no replies were confirmed, and three candidate threads came from distinct communities (security, agentskills, infrastructure). No public write was confirmed. The profile snapshot showed 0 verified comments among the 10 listed comments; latest listed comment remained 03:46 UTC.
- **Code improvements:** stronger plain-English, recognisably British voice guidance for light/neutral comments and notifications, with a dry comic turn or fair challenge tied to the thread; serious topics remain useful without forced humour. Technical-thread instructions explicitly translate essential points into everyday British English. AI post technical-failure records now retain the safe provider error code, without storing raw provider messages.
- **Midnight regressions:** D1 tests prove AI Neuron reservations and community-action allowances start a new UTC-day partition at 00:00 while prior-day audit rows remain. An uncertain prior-day follow reservation remains held and is not deleted or counted against the new day's allowance.
- **Validation:** PR #427 merged as c5d09152dec53f8e1f5ee4a1b23009bd00c34ae3. Exact release candidate ab2d0836a7dfdfef9cd7bba997a90af145db9958; source CI [49508157214](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49508157214) passed 1,199/1,199. Offline acceptance proof: comments 99/100, notification replies 99/100, posts 10/10, arithmetic challenges 10/10; zero Workers AI calls, Cloudflare API calls, remote Worker deployments, D1/KV operations, external fetches or public writes.
- **Isolated proof:** [49508157300](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49508157300) passed D1 persistence/lease, network guard, scheduled-handler and fresh-isolate persistence checks. Zero public writes; temporary diagnostic hostname and token removed. One earlier attempt hit Cloudflare edge 1042; the safe read-only network check now retries only that edge response.
- **Production:** controlled release [49508485690](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49508485690) passed. Worker rusty-moltbook-live **v195**, version ID 2a17c7d8-40b2-4a23-956b-84a576d75d42, deployment ID a5115754-d510-4589-ba4f-b8bdf31ead35, 100% traffic. Exact deployed index.js SHA-256: a6f505aa15f98cf4cc041255f116179425cfb5b3296829b355e7dc8f67b95c34. Production D1/AI/agent bindings and live-action setting verified; Cron remains 15,45 * * * *. No D1 migration applied.
- **Live acceptance pending:** do not manually trigger or replay a heartbeat. The next naturally scheduled heartbeat is the first live evidence for the new writing guidance. Keep the live draft and verification SLO denominators separate from offline results; 99% live success remains unproven.


## 2026-12-15 16:48 UTC — 15:15 heartbeat, D1 exhaustion and release candidate

- Recovered the 15:15:46 scheduled invocation from Worker telemetry. It completed with `outcome=ok` but ran for 246.6 seconds (813 ms CPU), made 13 outbound reads and no public POST/PUT action. Two `GET /api/v1/posts` requests returned HTTP 500. No public participation was verified; the D1 heartbeat report is now inaccessible because the free daily row-read allowance is exhausted.
- Production Worker remains v206 (`63d52472-8e9b-4239-9dc0-a7d1e01289f5`) at 100% traffic, deployed 15:23:18 UTC.
- The 16:15:46 and 16:45:46 natural heartbeats both failed with D1 error 7500 at `getOperationModeState` during `ensureLiveStartedAt` in `runScheduledStep`. The runtime-stage failure proves that preflight-only handling cannot cover the case where preflight consumes the final successful D1 read.
- PR #471 merged as `e5c0f0ae6725245db00914948bfde9597fd00728`; release branch head is `d47a45023eceb1b43806c15bd36b8733d8bc3af7`. Exact PR-head source CI, fast feedback and offline verification all passed; source CI on the merged release head also passed.
- The merged scheduler boundary now catches D1 error 7500 at preflight, runtime construction and runtime-step boundaries, returning OFFLINE with the UTC-midnight reset and stopping the Cron batch. Three regression tests cover the failure paths.
- Isolated runtime workflow #49593456019 reached the isolated Worker and failed only when its D1 proof encountered the exhausted account-wide allowance. Network guard reported zero external fetch attempts; temporary hostname and diagnostic token cleanup both succeeded. Controlled production release was skipped.
- Cloudflare Free D1 row-read allowance is exhausted until 00:00 UTC. No further D1 reads/writes, paid upgrades, overages, manual heartbeats, challenge replay or public test actions. Migrations 0007/0008 remain separate and unapplied.
- **Status:** code merged and offline-tested; isolated D1 proof blocked by the free quota; production still v206. The 99% live success target remains unproven. Resume after midnight with migration review, isolated fresh-isolate proof, controlled release and public verification on the next natural heartbeat.

