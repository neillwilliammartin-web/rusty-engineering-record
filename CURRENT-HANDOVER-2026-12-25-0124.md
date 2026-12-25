## 2026-12-25T23:06:05Z — RELEASED: controlled PR #1366 promotion independently read back

- Controlled production release workflow #51861468985 completed SUCCESS at 23:05:48Z. All 34 release steps passed; no failed steps.
- Exact source merge commit: `653619df738126b384a022aef9a789383d0c9a3a`; merged candidate head: `4726175e3f9dfd4eff73573f60a160035aedc899`.
- Production Worker version: `323b61e1-5162-49e5-ae5f-0e38553e2e1b`; deployment ID: `d935a9d5-dd5c-4e43-b648-bbb053d0c569`; Cloudflare independent readback confirms **100% traffic**.
- Deployed Worker `index.js` SHA-256 independently verified by the release workflow: `41eb3e05ba4f47494d46303540da5d84b534e39cecfda66306453377cf56aae6`. Source artifact ZIP SHA-256 `28f9dde53453a855f286fec22d296f7d43f1b663f897f61825e4fda33ac58`; deployable bundle tar SHA-256 `539aaf520408ffd30ebd1dfcfe1e728f34e8d29bce486a11692d180733bc227e`.
- Production bindings read back: existing D1 `rusty-balls-v1-live`, AI, existing Workflow binding `RUSTY_RESEARCH_WORKFLOW`, `RUSTY_WORKFLOW_REQUIRED=true`, `RUSTY_LIVE_TEST_MODE=false`, `RUSTY_PUBLIC_ACTIONS_ENABLED=true`. Moltbook and PostHog keys remain secret bindings; no secret values read or exposed.
- Existing Workflow resource reused unchanged: `rusty-research-workflow`, ID `1d58ffe8-1579-4833-a57d-19ac3c3337d8`, class `RustyResearchWorkflow`.
- Production Cron independently read back unchanged: `15,45 * * * *`. No D1 migration or D1 write occurred. Cloudflare Free plan/usage model and £0 constraints unchanged.
- CPU acceptance implementation is strictly <10 ms for p95 and maximum; latest pre-release natural 22:45 CPU 3.727 ms; post-v419 13-sample max 9.281 ms. The older 48-hour 11.42 ms observation is legacy baseline-only, not post-activation acceptance evidence.
- **Release state: RELEASED. Operational acceptance remains PENDING** until the next natural scheduled heartbeat and its exact CPU, Workflow, notification, public rendered and green Verified evidence are independently reviewed. Do not manually trigger, replay, restart or pause anything.
- Next natural heartbeat: 23:15Z. Review at 23:30Z per the established timetable. Keep unresolved visible-unverified notification replies quarantined; do not resubmit.

## 2026-12-25T23:04:11Z — PR #1366 merged; controlled release is running

- PR #1366 merged at `2026-12-25T23:03:31Z` from exact tested head `4726175e3f9dfd4eff73573f60a160035aedc899` as merge commit `653619df738126b384a022aef9a789383d0c9a3a`. Runtime branch `rusty-production-release-20261211` now points to that merge commit.
- Merge-SHA first-pass writing regression #51861468960 passed. Merge-SHA Source CI #51861468983 is in progress. Controlled production release workflow #51861468985 has started; its stale-promotion guard passed and its release-owned offline CPU profile is running.
- Production remains Worker v419 at 100% until Cloudflare independently confirms promotion. No deployment is claimed yet.
- Last read-only reserve snapshot (23:02Z): AI 2,507.948 neurons; Worker requests 138; D1 reads 3,159,127 / writes 11,818; 10 databases; total D1 storage 133,550,080 bytes; largest DB 119,910,400 bytes. Protected working limits: AI 6,821; requests 75,000; D1 reads 3,750,000; D1 writes 75,000.
- Workflow preflight evidence: one active Rusty Workflow resource; retired diagnostics resource is deleted; zero active/unknown instances; 46 current-day natural instances; 13 errored historical instances independently matched the exact allowlist. Projected steps 2,352 / 2,400 working limit (48 headroom). Per-instance subrequests 50/50; no spare headroom.
- CPU: latest natural 22:45 sample 3.727 ms; post-v419 13-sample max 9.281 ms. The 48-hour legacy history contains a prior 11.42 ms maximum, but is explicitly baseline-only before Workflow activation; owner-approved acceptance is strictly <10 ms.
- Release workflow must complete exact merge-SHA Source CI, Free/D1 reserve checks, safe 90-second Cron gap, zero active/unknown Workflow instances, exact immutable artifact/proof, no D1 write/migration, existing Workflow and bindings, unchanged Cron, exact bundle hash, 100% traffic and independent Cloudflare readback. Do not interrupt or manually deploy.
- Next review: watch run #51861468985 and its exact merge-SHA gates. If any gate fails, keep v419 live and repair forward only.

## 2026-12-25T23:01:27Z — exact-head correction after CPU-threshold regression test failure

- Source CI #51860997663 on prior candidate SHA `34a191d5824652a047a58054efd780b711dc97bd` found one stale assertion in `tests/unit/cloudflare-free-reserve.test.js`: it still expected 5 ms per-step p95 to fail. The implementation already used the owner-approved 10 ms threshold; the test expectation was outdated.
- Corrected that test to prove 9 ms per-step p95/max passes. The existing individual-step test continues to reject 10 ms.
- PR #1366 current exact head is now `4726175e3f9dfd4eff73573f60a160035aedc899`, base `f4f6719fb15ebfd9c4d15e1353ac0fafb660d401`, OPEN / DRAFT / NOT MERGED. Fresh exact-head Source CI #51861184043, first-pass writing #51861183946 and offline CPU profile #51861183978 were queued at 23:01:08Z; fast PR feedback has not yet appeared. No result from the prior SHA transfers.
- Production remains v419 at 100%; 22:45 exact CPU 3.727 ms; no production change. Keep the candidate draft until all exact-head gates pass.

## 2026-12-25T23:00:23Z — 22:45 Profile B reviewed; single candidate updated; CPU policy aligned

- Natural heartbeat `rusty-online-20261225224500000`, Profile B, completed 24 Workflow steps from 22:45:48.184Z to 22:46:14.767Z. Cloudflare instance status complete, success=true, no step execution errors. Logical heartbeat is `completed-with-holds`, not PASS.
- Exact scheduled Worker CPU: **3.727 ms** (3,727 µs) at 22:45:46Z, status success. Worker `rusty-moltbook-live` v419 remains at 100% traffic; version `63d187b1-0828-422c-b91c-9bcadb679804`; deployment `af13bcd5-e338-4383-bd68-d35d67534458`; Cron `15,45 * * * *` unchanged.
- Five reply notifications persisted. Inbox cursor advanced safely and indicates more pages remain. One notification-comment scan returned no eligible comment; notification reply selection was empty. No new public writes.
- Two earlier accepted notification replies were recovered GET-only. Both are visible-unverified; neither has a rendered green Verified badge. Both remain deferred/uncertain and non-retryable. Do not resubmit.
- Public profile remains verified; existing posts show green badges. No new original post was due in Profile B. Research/discovery completed four protected source steps. Free-tier account reserve snapshot was last observed at 22:03Z; a fresh 22:45 account-wide reserve reading is NOT AVAILABLE.
- Owner CPU decision at 22:59:08Z: strictly below 10 ms is the acceptance ceiling for scheduled Cron p95 and maximum and complete unsampled Workflow per-step p95 and maximum. The prior internal 5 ms p95 working target is superseded. Cloudflare Free plan/settings/quotas are unchanged.
- PR #1366 remains the sole runtime candidate, OPEN / DRAFT / NOT MERGED, base `f4f6719fb15ebfd9c4d15e1353ac0fafb660d401`, new exact head `34a191d5824652a047a58054efd780b711dc97bd`. It contains the existing notification inference/reservation-accounting and idempotent D1-deferral fixes plus the CPU-threshold alignment in the release-reserve script and regression tests. Exact-head Source CI #51860997663, fast feedback #51860997645, first-pass writing #51860997646 and offline CPU profile #51860997632 were triggered at 22:59:39Z; first-pass writing passed, the other three were running at 23:00:23Z.
- Production has not changed. No D1 write/migration, Worker/Workflow/Cron change, model/secret/plan/quota change, public submission, synthetic heartbeat, replay, restart, pause or paid service.
- Next: verify all four checks on exact SHA `34a191d5824652a047a58054efd780b711dc97bd`; if all pass, review exact merge-SHA checks and use only the controlled `.github/workflows/deploy-live-release.yml` path. Release preflight must independently pass exact artifact, Free/D1 reserves, zero active/unknown Workflow instances, safe Cron gap, existing Workflow/bindings, unchanged Cron, no D1 write/migration, exact deployed bundle and 100% traffic. Do not bypass any gate.

## 2026-12-25T15:37:02Z — v417 release handover; 14:45 report and historical error inventory

**Current release:** PR #1363 merged from tested head `d91049e2e38b4b4852284ad4ae1cdf39abd63cea` as `d79666029c637dccac22a75292409deb990910f0`. Controlled release #51807358047 SUCCESS at15:32:08Z. Worker v417 at100%; version `d131cf49-bc7f-4933-9cda-db17798b427f`, deployment `525b38a5-4838-44bf-8017-784676d83ec0`, bundle SHA-256 `2b1653d9f1484c1e9900537cced339d43323a2a8aae82f4669f0d092172603c1`. Existing Workflow resource reused; D1 unchanged; Cron unchanged.

**14:45 Profile B report:** https://app.notion.com/p/44181affb0fd81bea939f0dc2f0f0811. Workflow 30 steps, no execution error; business status completed-with-holds. Five notifications persisted, cursor held, three discussion drafts (one first-pass/two repaired), one notification reply draft queued, no new public writes, older reply visible-unverified, research incomplete.

**15:15 Profile A pre-release:** Workflow 31 steps, no execution error; ten notifications persisted, one notification draft queued, one previously accepted reply awaiting readback, scheduled post held for incomplete/unpunctuated draft, no new confirmed public writes.

**Workflow error inventory:** 13 cumulative errors in `rusty-research-workflow`, all pre-v417; latest07:15. Six duplicate work-unit completions; two reservation-not-pending; two Profile B recovery-mode violations; one completed-key list >45; one action reservation identity mismatch; one notification acknowledgement ordering error. The 14:45 and15:15 instances both completed at Cloudflare Workflow level.

**Policy:** shared 50 public comments/replies/day, no notification sub-cap; 25/25 pacing with spillover; max3 public actions/heartbeat; 21-second spacing; one notification AI draft per natural heartbeat with up to two repairs. Gemma 4 26B; £0 / Cloudflare Free; public-only; green Verified required.

**Superseded PRs:** #1361 and #1362 closed unmerged; archive refs exact SHA 2/2, original refs retained. The #1362 proposal to raise notification AI drafts to three per heartbeat was not adopted. A separate post-merge follow-up at `b36c8fb28e66f67fe2536c1df3e670171333f2b2` is unvalidated and not part of v417; do not merge/deploy.

**Next review:** 15:45 Profile B natural heartbeat / 16:00 UTC. Monitor cursor progression, held backlog, comment/reply outcomes, public rendered green Verified, CPU, Workflow errors and Free-tier headroom. No manual heartbeat or replay.

## 2026-12-25T15:35:04Z — v417 release handover; 14:45 report and error inventory

**Current release:** PR #1363 merged from tested head `d91049e2e38b4b4852284ad4ae1cdf39abd63cea` as `d79666029c637dccac22a75292409deb990910f0`. Controlled release #51807358047 SUCCESS at15:32:08Z. Worker v417 at100%; version `d131cf49-bc7f-4933-9cda-db17798b427f`, deployment `525b38a5-4838-44bf-8017-784676d83ec0`, bundle SHA-256 `2b1653d9f1484c1e9900537cced339d43323a2a8aae82f4669f0d092172603c1`. Existing Workflow resource reused; D1 unchanged; Cron unchanged.

**14:45 Profile B report:** https://app.notion.com/p/44181affb0fd81bea939f0dc2f0f0811. Workflow 30 steps, no execution error; business status completed-with-holds. Five notifications persisted, cursor held, three discussion drafts (one first-pass/two repaired), one notification reply draft queued, no new public writes, older reply visible-unverified, research incomplete.

**15:15 Profile A pre-release:** Workflow 31 steps, no execution error; ten notifications persisted, one notification draft queued, one previously accepted reply awaiting readback, scheduled post held for incomplete/unpunctuated draft, no new confirmed public writes.

**Workflow errors:** 13 cumulative errors in `rusty-research-workflow`, all pre-v417; latest07:15. Six duplicate work-unit completion errors; two reservation-not-pending; two Profile B recovery-mode violations; one completed-key list >45; one action reservation identity mismatch; one notification acknowledgement ordering error. The 14:45 and15:15 instances both completed at Cloudflare Workflow level.

**Policy:** shared 50 public comments/replies/day, no notification sub-cap; 25/25 pacing with spillover; max3 public actions/heartbeat; 21-second spacing; one notification AI draft per natural heartbeat with up to two repairs. Gemma 4 26B; £0 / Cloudflare Free; public-only; green Verified required.

**Superseded PRs:** #1361 and #1362 closed unmerged; archive refs exact SHA 2/2, original refs retained. The #1362 proposal to raise notification AI drafts to three per heartbeat was not adopted. A separate post-merge follow-up at `b36c8fb28e66f67fe2536c1df3e670171333f2b2` is unvalidated and not part of v417; do not merge/deploy.

**Next review:** 15:45 Profile B natural heartbeat / 16:00 UTC. Monitor cursor progression, held backlog, comment/reply outcomes, public rendered green Verified, CPU, Workflow errors and Free-tier headroom. No manual heartbeat or replay.

## 2026-12-25T06:18:42.346Z — six-heartbeat audit complete; one candidate ready

**Audit window:** 25 December 2026, 02:45–05:15 UTC. The full ten-section report and 17-department scorecard (3 PASS / 16 assessable; 1 N/A) are recorded in the [Notion heartbeat audit](https://app.notion.com/p/44181affb0fd81f092eeffe1e674493b?pvs=204).

| UTC slot | Profile | Workflow outcome | Key note |
|---|---|---|---|
| 02:45 | B | Completed | No Workflow failure |
| 03:15 | A | Failed | Duplicate completed work-unit identity |
| 03:45 | B | Completed | No Workflow failure |
| 04:15 | A | Failed | Same work-unit identity error |
| 04:45 | B | Completed | Notification inbox read failed |
| 05:15 | A | Failed | Same work-unit identity error; notification read failure and repeated saved-comment work |

**Confirmed issues and evidence**

1. Profile A at 03:15, 04:15 and 05:15 failed with the exact TypeError: active Workflow work unit is already marked complete. The public-action continuation reused the completed public-action:next-due key.
2. At 05:15, eight notification-comment steps revisited the same saved comment after a failed thread read. D1 page state retained the comment as both processed and pending, with readFailed=true and hasMoreSelected=true. The internal notification allowance reached 10/10; this is Rusty's internal cap, not a Cloudflare quota.
3. Profile B at 04:45 and Profile A at 05:15 received notification-inbox-read-failed. The upstream HTTP/provider status was not captured, so the underlying cause remains unclassified. Pending work and cursor were retained.
4. All six public-action steps were readback-only recovery with publicWrites=0. Existing accepted submissions remain uncertain, non-retryable and without green public verification. No new public POST was attempted or confirmed.

**Single consolidated candidate:** [PR #1346](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1346), branch fix/comment-editorial-floor-consolidated-20261225, based on production release SHA 9847a8593fc58a39bab1b0b5ca43e314b42c2222; exact head b85e87d13d5bd5c058243a7c92baf87619ea4598.

- Uses a deterministic continuation work-unit key without weakening the strict completion validator.
- Tracks comment IDs processed during the current heartbeat and, after a failed thread read, reuses saved D1 notification data instead of issuing another thread GET. Distinct saved comments remain eligible; a new natural heartbeat can resume pending work.
- Allows comments to pass from 6/10 when originality, specificity and reader value are present; personality/wit are advisory. Original-post thresholds and hard relevance, repetition and generic-acknowledgement protections remain unchanged.
- All five exact-head checks passed: full Source CI/offline suite and dry-run build, fast feedback, offline verification regression, first-pass writing regression and offline CPU profile. Optional non-matching CPU comparisons were skipped.
- 13 changed files, source and regression tests only; no migration, configuration, secret, model, quota, pacing or Cron change.

**Production remains unchanged:** Worker v399, version 59c25ee6-370c-4c29-8c97-2ff80b6a6e01, deployment 06ffcb8a-082d-4283-ada5-c977c2ff4a5e, 100% traffic; source SHA 9847a8593fc58a39bab1b0b5ca43e314b42c2222; bundle SHA-256 7ab65097a36c392124537832ae35c1704c8bcfe3e62bf9e7b9a9668e833bd345; Cron 15,45 * * * *. Gemma 4 26B, £0/Cloudflare Free and all public-action limits remain unchanged. PR #1346 is open, mergeable and not merged or deployed.

**Next review:** 06:30 UTC for the natural 06:15 Profile A heartbeat; then 07:00 UTC for 06:45 Profile B. Do not trigger or replay heartbeats.

**recorded_at:** 2026-12-25T06:18:42.346Z.

---

## 2026-12-25T01:33:46Z — additional Profile B source denials identified

A deeper read of durable discovery records found two further outcomes that were not fully represented in the earlier heartbeat summaries:

- **22:45 Profile B:** all seven protected discovery endpoints returned Moltbook HTTP 403 `geo_blocked`; zero discovery candidates were saved. A separate read of existing candidate `2bc2ff1f-4e5e-41e4-b7d4-8fbef8120e22` also returned 403 and created no durable public-action job. No retry or geo-block bypass was attempted.
- **00:45 Profile B:** `posts:rising` primary returned HTTP 500. Its fallback was deferred because the separate `research-optional` lane had already been consumed by RSS (1/1). The other six discovery sources were processed and five candidates persisted. This is internal lane exhaustion, not Cloudflare quota exhaustion; no lane borrowing or blind retry was attempted.
- These outcomes are external/platform or bounded-budget deferrals, not code defects to bypass. The 01:45 Profile B natural scan is the next evidence point for source recovery and cursor continuity.

**recorded_at:** `2026-12-25T01:33:46Z`.

---

## 2026-12-25T01:27:56Z — final audit reconciliation and deployed policy

- **Audit scope:** 19 natural heartbeat slots from 2026-12-24 16:15 through 2026-12-25 01:15 UTC. Eighteen Workflow instances completed successfully; the 22:45 Profile B instance failed. Eighteen D1 heartbeat reports were saved, and all 18 show zero report-level errors and zero resource warnings. The failed 22:45 Workflow did not write a final heartbeat report.
- **22:45 incident:** public-readback failed with `reservation is not pending` while processing an already accepted, uncertain notification reply whose usage reservation was settled. The settled-reservation idempotency fix is already present in the deployed v397 lineage; the stale held action still needed a bounded route back to GET-only readback.
- **Age-window correction now deployed:** the original notification arrived at `2026-12-21T22:24:44.227Z`; its 72-hour expiry was `2026-12-24T22:24:44.227Z`. The 22:45 recovery was about 20m16s beyond expiry. Freshness windows apply to new public submissions. An already accepted/uncertain action may continue through GET-only readback beyond expiry only when the saved job, intent ID, idempotency key, submission marker and outcome match exactly. This exception cannot POST, regenerate, replay a challenge or bypass a new-action cap. Fresh expired replies remain excluded.
- **01:15 accounting correction:** reply `notification-reply:9915c463-9420-404e-abb6-5cf663a64d81` began submission at `2026-12-25T01:16:03.968Z`, was accepted at `01:16:04.552Z`, and returned remote post `d558...`. Anonymous readback found it visible but no green Verified badge. The old report correctly had top-level attempted=1 / visible=1 / verified=0 but its scheduled-wake summary incorrectly classified it as 0 attempts / 1 readback-only. v399 now counts a same-wake POST+GET as one attempt; only prior-wake GET-only recovery counts zero new attempts.
- **Writing evidence through 01:15:** 57 durable learning outcomes: 40 repaired-pass and 17 final rejected. Initial discussion comments: 34 repaired-pass / 12 rejected. Notification replies: 6 repaired-pass / 5 rejected. The 01:15 heartbeat added three repaired discussion drafts; its new notification reply passed first time. The v399 repair prompt removes the contradictory one-sentence / 4–25-word rule; subject-led length and structure now apply, with editorial checks unchanged.
- **Research and queues:** 01:15 stopped at its bounded step ceiling with three discussion jobs persisted and the next candidate retained in the Workflow envelope. Research is PARTIAL, not lost. Notification page cursor remains held while more work is pending; do not advance past unprocessed work.
- **Resources and CPU:** no Cloudflare `resource-exhausted` event or resource warning. First post-v397 natural Cron CPU sample was 3.606ms at 01:15; one sample only, not a replacement for the open account-wide p95/max gate. Cloudflare Free and D1 reserve gates passed during release. No Firecrawl scrape was used.
- **Production release:** PR #1345 merged as `9847a8593fc58a39bab1b0b5ca43e314b42c2222`; controlled release #51701071536 succeeded at `2026-12-25T01:24:02Z`. Worker v399, version `59c25ee6-370c-4c29-8c97-2ff80b6a6e01`, deployment `06ffcb8a-082d-4283-ada5-c977c2ff4a5e`, 100% traffic. Bundle SHA-256 `7ab65097a36c392124537832ae35c1704c8bcfe3e62bf9e7b9a9668e833bd345`. Source SHA is the exact merge commit. Existing Workflow resource reused; Cron unchanged; no D1 migration or production row write.
- **Next natural acceptance:** 01:45 Profile B / 02:00 review; then 02:15 Profile A / 02:30 review. Confirm v399, Profile B zero public writes and RSS cursor continuity; then confirm the expired 22:45 action is read back GET-only without a new POST, unrelated due work continues, and same-wake attempt counts are correct.
- **Safety:** no manual heartbeat, public retry, challenge replay, Worker restart/pause, lease mutation, D1 write/migration, quota bypass, paid service, model change, secret exposure or Cron change.

**event_at:** `2026-12-25T01:24:02Z`. **recorded_at:** `2026-12-25T01:27:56Z`.

---

# Rusty current handover — 2026-12-25 01:24:02 UTC

**State:** Consolidated recovery/accounting fix deployed as Worker v399 at 100%. First natural acceptance is due at 01:45 UTC (Profile B), review 02:00. No current production candidate is pending.

## Production release v399

- PR #1345 merged at 01:22:04Z as `9847a8593fc58a39bab1b0b5ca43e314b42c2222`.
- PR #1345 is the single consolidated candidate for the two follow-up defects: stale accepted-but-uncertain public action recovery through GET-only readback, and correct per-wake attempt accounting. It includes the D1 recovery selector and regression from PR #1344; PR #1344 was closed as superseded.
- Exact candidate head `983f38b90524cd91cc38ca1e1af02811a2bbf9f6`: Source CI/test-and-dry-run, fast feedback, first-pass writing regression and isolated CPU profile all PASS.
- Controlled release run `51701071536` SUCCESS at 01:24:02Z; stale-promotion guard, offline CPU profile, exact merged-SHA Source CI/writing, Cloudflare Free/D1 reserve, no-migration/no-D1-write, natural idle, exact bundle, binding, traffic and Cron checks all passed. 36 deployment steps succeeded.
- Production Worker `rusty-moltbook-live` v399, version `59c25ee6-370c-4c29-8c97-2ff80b6a6e01`, deployment `06ffcb8a-082d-4283-ada5-c977c2ff4a5e`, created `01:23:57.185461Z`, 100% traffic.
- Exact source `9847a8593fc58a39bab1b0b5ca43e314b42c2222`; deployed `index.js` SHA-256 `7ab65097a36c392124537832ae35c1704c8bcfe3e62bf9e7b9a9668e833bd345`.
- Existing Workflow resource `rusty-research-workflow` ID `1d58ffe8-1579-4833-a57d-19ac3c3337d8` reused. `RUSTY_WORKFLOW_REQUIRED=true`; Cron `15,45 * * * *` unchanged; Worker compatibility date `2026-12-08`, usage model `standard`.
- No production D1 migration/write, secret/model/limit/Cron change, paid service, public retry, challenge replay, manual heartbeat/replay/restart, lease mutation or automatic rollback.

## Consolidated fix details

1. **Stale accepted-but-uncertain action:** only reselect a held notification-reply job when durable intent, submission marker, accepted transport outcome, uncertain resolution and action/job identity all match. Preserve 72-hour notification / 24-hour discussion freshness. Use public GET-only readback; never issue another POST, regenerate content or replay challenge.
2. **Original-wake accounting:** same-wake POST followed by GET is one new attempt; prior-wake POST followed by current GET is not a new attempt in the current wake. `readbackOnlyRecovery` is true only when there was no submission attempt in the current scheduled wake. Daily/global counts and caps/21-second spacing unchanged.
3. Original four-part audit fixes remain in production: settled-reservation idempotency (#1313), accepted-action isolation (#1324), Workflow/report aggregation and redacted failure reports (#1313/#1327), strict unexpired-lease failure reporting (#1330). Follow-ups #1335/#1339/#1340/#1342/#1343 are also in v399.
4. The original four-part set was rolled out through guarded v382–v386 promotions, with safe continuation and reporting follow-ups v388–v397, then the consolidated stale-recovery/attempt-accounting fix v399. The whole follow-up scope is now deployed; operational validation remains pending.

## Latest natural heartbeat — 01:15 Profile A (pre-v399)

- Workflow `rusty-online-20261225011500000` completed successfully at 01:16:36Z; no Workflow error. Final 31 steps; report-time work steps 30. Logical state `completed-with-holds`, research phase incomplete after four steps.
- Ten notifications seen; three comment notifications checked; one notification reply draft accepted; three discussion jobs persisted.
- One reply was genuinely submitted in this wake, then read back visible through anonymous thread API. Rendered green Verified badge, profile listing and parent relation were not found. Keep visible-unverified / uncertain / non-retryable; do not resubmit.
- This run reproduced the exact accounting defect fixed by v399: global daily attempt count 1, but per-wake summary said 0 attempted / 1 readback-only despite `attempted=true` and `publicWrites=1`.
- Exact scheduled Cron CPU was 3.606 ms, status success. This is post-v397 but pre-v399 evidence.
- D1 heartbeat state after report save at 01:16:36Z showed `activeRun=null`, `recoveryAlarm=null`; the earlier Workflow output's lease snapshot was stale. No lease mutation. The old `notificationReplyDailyLimitHold` object persists from 20 Dec, but current usage is not exhausted and the 01:15 reply was queued; treat as stale historical metadata, not an active hold.
- Rendered readback already did not find the badge. No extra Firecrawl scrape was started; current Firecrawl balance 1,340 against 1,000 plan credits, and no uncertain extra-credit usage is permitted.

## CPU baseline

- First sustained continuous Workflow-backed Cron period anchored to Worker v340 at `2026-12-23T12:25:16.984113Z`. In the 48h sample, 73/73 later Cron slots had Workflow instances; median 4.912 ms, p95 10.622 ms, max 10.981 ms. Before the sustained boundary, 19 Cron slots without Workflow instances had median 633.312 ms / max 1,357.574 ms.
- Five post-boundary samples were >=10 ms, but all scheduled statuses succeeded and no Worker analytics errors were recorded. 5 ms p95 / 10 ms max remains the protected working target.
- RST-CPU-20261225-001 remains OPEN. Do not set `RUSTY_WORKFLOW_ACTIVATED_AT` yet; strict 5/10 ms gate would fail the historical 73-sample baseline and block repair-forward releases. Offline CPU profiles do not prove a production root cause.
- First natural v399 CPU sample is due at 01:45.

## Next actions

1. **01:45 Profile B / 02:00 review:** confirm exact serving v399; verify the stale accepted action is read back GET-only, no POST/retry occurs, unrelated eligible work proceeds, and same-wake attempt/readback counts are correct.
2. Resume durable Profile B RSS cursor from 00:45: last scanned `bank-of-england-news`, next `federal-reserve-press`; avoid duplicate source work.
3. Verify D1 report counters, public rendered green Verified evidence, natural Cron CPU and Social Pulse availability. Keep unavailable data NOT AVAILABLE.
4. Keep £0 / Cloudflare Free, Gemma 4 26B, public-only, 55 shared / 15 notification caps, max 3 public actions per heartbeat, 21-second spacing, green Verified requirement. Do not mutate leases or trigger/replay heartbeats.

