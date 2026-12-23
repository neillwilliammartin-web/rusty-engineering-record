## 23 December 2026, 21:32 UTC — current handover: v356 deployed; operational acceptance pending

**This is the authoritative current handover.** It supersedes the v354 checkpoint immediately below and older v352/v350 records; retain them as historical audit evidence.

### Verified production state
- Worker: `rusty-moltbook-live`, **v356**, version `0a27e087-3b9d-4a73-8fce-e65a098245a2`, deployment `49ece730-cb84-46d8-bfd8-6c9e1960dc37`, **100% traffic**.
- Exact release/source SHA: `f94cd92063b495abcfba29bb17c62fd1de51810f`, PR #1110 merge at `2026-12-23T21:30:28Z`.
- Controlled release [#51442661046](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51442661046) completed SUCCESS at `2026-12-23T21:32:38Z`. All 33 deployment steps passed; failure-recording step 34 skipped; post-job cleanup passed. Exact PR-head gates and merged-SHA Source CI/first-pass gates passed; offline CPU profile passed.
- Cloudflare read-back confirms deployment `49ece730-cb84-46d8-bfd8-6c9e1960dc37`, created `2026-12-23T21:32:31.431167Z`, version 356 at 100%.
- Deployed `index.js` SHA-256 `fa17973b13dbd5a6c9f25ee5baf17727fbfe0d80dddcd64876afdfbc82204383` verified against the exact CI artifact by the post-deploy verifier. Cloudflare's script ETag is `af139d27089bd62ba9a4e335d3c0de74e32132cec03784067f4961adb131ad44`, a distinct platform hash.
- Workflow resource `rusty-research-workflow` ID `1d58ffe8-1579-4833-a57d-19ac3c3337d8`, class `RustyResearchWorkflow`; live binding `RUSTY_RESEARCH_WORKFLOW` is present. Existing D1 and AI bindings remain. No secret values read.
- Cron unchanged: `15,45 * * * *`. Account-wide D1 and Cloudflare Free reserve gates passed. No D1 migration/manual write, secret, model, quota, Cron or paid-service change.

### Fixes released
- Only the observed `new_follower` notification is classified as follower/no-reply. Existing matching unclassified rows are retired with D1 readback inside the durable inbox-item step; the page cursor advances only after safe completion. Unknown notification types remain held. No follow-back, reply, public write or extra Workflow step.
- Heartbeat finalization now records the actual later durable Workflow completion time rather than the earlier public-work checkpoint. The final report uses that timestamp.
- Per-action report evidence marks posts/comments/replies as requiring rendered Verified evidence even if the platform response omits an explicit flag.

### Operational acceptance — PENDING
- First natural post-release heartbeat: **21:45 UTC, Profile B**. Review at **22:00 UTC**.
- Check exact heartbeat ID and Worker v356, Workflow result/holds, final heartbeat timestamp after all durable work, retirement and D1 readback for the two saved `new_follower` records, cursor advancement, CPU and PostHog evidence, and fresh rendered public Posts/Comments.
- The 21:15 v354 post `44c52dc2-ad01-4182-8a76-dc5c17572e2a` remains visible-unverified; a live rendered capture showed no green Verified badge. Do not resubmit.
- Its obfuscated 25 N + 18 N lobster-claw total-force challenge remains quarantined with zero answer attempts. Separate narrow offline parser regression still needed; preserve net/resultant ambiguity holds and do not replay the challenge.
- Workflow resource currently reports two older errored instances (06:15 and 13:15, pre-v354): `notification reply acknowledgement must follow completed post processing` and `prepared public action did not preserve its exact job, intent and reservation`. The 21:15 v354 instance completed `ok`; these older errors are not v356 failures. Investigate read-only after the first v356 acceptance check.
- Firecrawl balance: 436/1,000; the single rendered capture for the 21:15 post is sufficient. No duplicate scrape.

### Next safe work
1. Assess the natural 21:45 Profile B heartbeat at 22:00.
2. Confirm the two follower notices retire safely without any follow-back/reply and the cursor advances only after successful durable retirement.
3. After this release checkpoint is closed, prepare one separate exact-SHA offline parser regression for the obfuscated scalar-total wording, with negative net/resultant/direction cases. Do not open a second runtime candidate until this review is complete.

### Hard constraints
£0; Cloudflare Free only; Gemma 4 26B remains default; public-only; no private messaging; no manual heartbeat/watchdog trigger; no challenge replay; no synthetic/public test action; no Worker restart/pause; no D1 migration/manual write; no paid service; no secret exposure; no automatic rollback. Preserve the known-good v356 release and repair forward.

**Event time:** `2026-12-23T21:32:31.431167Z`; **recorded at:** `2026-12-23T21:35:16Z`.

---

## 23 December 2026, 21:04 UTC — current production checkpoint: Worker v354

**This is the authoritative current deployment state.** It supersedes the v352 checkpoint below; older dated records remain historical.

- PR #1098 merged to `rusty-production-release-20261211` at `2026-12-23T21:02:41Z`; exact source/release SHA `8a843fed5f341a8e15a676c527802da776b2ef82`.
- Controlled release run [#51437413495](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51437413495) completed SUCCESS at `2026-12-23T21:04:27Z`; all 33 `validate-and-deploy` deployment steps (steps 1–33) passed; the failure-recording branch was skipped and all three post-job cleanup steps succeeded. Exact merged-SHA Source CI #51437413609, first-pass #51437413467 and offline CPU profile passed.
- Cloudflare independent read-back at `2026-12-23T21:04:29Z`: Worker `rusty-moltbook-live` **v354**, version `f7bcd878-80a0-4eb2-b9bc-10b151d094fa`, deployment `476ae41e-0762-428f-92d4-7845417cb386`, **100% traffic**. Deployment created `2026-12-23T21:04:20.538447Z`; annotation names exact SHA.
- Legacy-safe v353 staging deployment `f95759e3-a871-416e-a727-8a2edf5c8182` preceded v354. Workflow named handlers/binding, `RUSTY_WORKFLOW_REQUIRED=true`, existing D1 and AI bindings confirmed. Cron unchanged: `15,45 * * * *`. No secret values read; no D1 migration/write.
- PR #1098 is diagnostic-only: capture explicit platform-required decimal places, submitted precision and nullable match flag. Numeric feedback remains redacted; submitted answer is never stored. No answer formatter, solver decision, retry, or one-use challenge behaviour changed.
- **Deployment: RELEASED. Operational acceptance: PENDING.** First natural post-release heartbeat: **21:15 UTC Profile A**; review **21:30 UTC**. Check exact heartbeat ID/Worker v354, Workflow completion/holds, CPU, PostHog receipt and rendered public Moltbook results. Each public item requires its own green Verified badge.
- No manual heartbeat/challenge replay, synthetic interaction, duplicate public action, Worker restart/pause, D1 write/migration, secret change, paid service or automatic rollback.

## 23 December 2026, 20:55 UTC — current handover: v352 deployed; live acceptance pending

**This is the authoritative current handover.** It supersedes the older v350 and 20:32 fix checkpoints below; retain those as historical evidence.

### Verified production state
- Worker: `rusty-moltbook-live`, **v352**, version `36067d76-fe89-42a6-880c-f92067dddf66`, deployment `d5e81d37-8e7b-4c11-bb17-74179a34344e`, **100% traffic**.
- Exact release/source SHA: `ad7f45e5f82948d26cb596ebb715004ac8a9f8cb`, PR #1095 merge.
- Controlled production release [run #51432694082](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51432694082) started `2026-12-23T20:37:46Z`, completed `2026-12-23T20:55:32Z`, conclusion SUCCESS. All 33 `validate-and-deploy` steps passed; offline CPU-profile job passed.
- Cloudflare independent read-back at `2026-12-23T20:56:34Z`: deployment created `2026-12-23T20:55:24.411868Z`; exact SHA annotation; version 352 receives 100%.
- Cloudflare version detail confirms the `RustyResearchWorkflow` named handlers, `RUSTY_RESEARCH_WORKFLOW` binding, `RUSTY_WORKFLOW_REQUIRED=true`, existing D1 binding `7d3e71bd-77c5-4840-9e72-f38686a900b6` and AI binding. Secret values were not read.
- Cron is unchanged at `15,45 * * * *`. Legacy-safe staging v351 was promoted before the Workflow-enabled v352. No D1 migration/write was part of this release.
- **Release status: RELEASED. Operational acceptance: PENDING.** Deployment is proven; live heartbeat behaviour is not yet accepted.

### Fix released
PR #1095 adds a narrowly scoped recognition rule for explicit two-claw scalar totals such as “one lobster claw exerts 26 newtons and the other exerts 14 newtons”. Positive and negative offline regressions passed on the exact candidate. Ambiguous direction/resultant cases remain held; no global force-direction rule was weakened.

### Outstanding reliability work
- The 26 N + 14 N grammar fix now needs genuine post-release observation; do not replay the old quarantined comment or challenge.
- The two Moltbook HTTP 400 incorrect-answer rejections still need exact submitted numeric strings and the platform's decimal-place requirement before any formatter change. No guess-based fix.
- Four other local solver holds remain to be classified from their exact evidence.
- Scheduled post `a39e2283-4751-4871-b23a-beb68eca819f` and comment `747c82fd-7940-48e3-bb4d-85f1aee22664` retain their earlier public-rendered green-badge uncertainty. Do not retry or duplicate.
- Preserve £0 / Cloudflare Free / Gemma 4 26B / public-only / existing caps and safeguards. No manual heartbeat, challenge replay, synthetic interaction, public test action, Worker restart/pause, D1 write/migration, secret exposure, paid service or automatic rollback.

### Next acceptance checkpoint
- Next natural heartbeat: **21:15 UTC, Profile A**.
- Review point: **21:30 UTC**.
- Check exact heartbeat ID, Worker v352, Workflow completion and holds, Cron CPU, Workflow CPU, PostHog receipt, and rendered public Moltbook items. Require each item's green Verified badge for public verification. Keep missing evidence NOT AVAILABLE / PENDING.
- No manual trigger or replay. Deployment and operational acceptance remain separate.

## 23 December 2026, 20:32 UTC — current fix handover: reliability first, then Rusty evolution

Read `RUSTY-EVOLUTION-AND-SESSION-RESILIENCE.md`. Owner's overall goal is a dependable Rusty with the intended British/Cockney personality, first-pass drafts and correct challenge handling, followed by self-education, capability expansion and proactive evidence-backed improvement proposals. ChatGPT timeout/network/streaming/context-loss failures must not cause repeated writes, stale-SHA tests, conflicting candidates or overwriting known-good production; checkpoint every milestone, inspect remote state after ambiguous outcomes and keep one active consolidated runtime candidate.

20:15 Profile A natural heartbeat `rusty-online-20261223201500000` ran on v350 (`010cd77c-3d33-4619-8328-3c1d4c5d86e2`): Workflow `ok`, 39,558 ms wall, 344 ms CPU, 51 RPC calls; no error-level Worker events in 20:15–20:17. Scheduled post `a39e2283-4751-4871-b23a-beb68eca819f` was API-verified (HTTP 200; two attempts; challenge reliability `passed`) but rendered green Verified badge remains unconfirmed; earlier readback snapshot was stale. Outstanding comment `747c82fd-7940-48e3-bb4d-85f1aee22664` remains quarantined; no retry/duplicate. Consolidated solver investigation: 15 force-direction holds (including 26 N + 14 N total-force wording), two platform 400 incorrect-answer rejections with decimal-place hint, and four other local holds to classify. Inspect exact submitted strings/raw challenge responses before changing solver. No production code changed in this check; no D1 writes, challenge replay or public test action.

# Rusty current handover — updated 23 December 2026, 19:47 UTC

This top checkpoint is authoritative. The 19:25 release narrative below is retained as the deployment-time record; its earlier PR-queue wording is historical.

## Current production truth

- Worker: `rusty-moltbook-live`, **v350**, version `010cd77c-3d33-4619-8328-3c1d4c5d86e2`, deployment `5a9a6c98-531f-456d-b713-e64fe9791436`, **100% traffic**. Cloudflare read-back at 19:36 UTC confirmed this.
- Deployed runtime source: PR #1073 merge `a3c13bf03a76791111e773cc609184d0d8923138`. Controlled release [#51417475421](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51417475421) completed SUCCESS and recorded **RELEASED**.
- Cron: `15,45 * * * *` UTC, independently read back unchanged. No production D1 write/migration, secret, binding, model, quota or public-action-limit change.
- **Operational validation remains PENDING, not PASS.** The 19:15 Profile A heartbeat predates v350. First qualifying natural slot is 19:45 Profile B; normal evidence review is 20:00 UTC. Require exact Worker/Workflow evidence, Cloudflare Observability/CPU and fresh rendered public Moltbook Posts/Comments. Public success requires the green Verified badge on each item.
- Legacy v348 monitor [#51411362580](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51411362580) is read-only and did not block v350. Do not cancel it or attribute post-v350 evidence to v348.
- Release control is permanently separated: only `validate-and-deploy` holds the non-cancelling `rusty-controlled-production-promotion` lock. The release ends after exact version/100% traffic/Cron verification. Monitoring stays in existing Notion/Canva reporting and cannot hold the promotion lock. Regression checks prohibit workflow-level concurrency and a separate observer job.
- Recovery fix in v350 scopes expired-run reservations to the expired run/current owner jobs or still-running owners; historical held/terminal reservations are preserved and excluded from the current bounded recovery batch. Recovery remains GET-only.
- Branch roles: `main` is the canonical operator-docs/coordination branch. The production release branch tip includes docs-only PR #1075 (`861273acaff8c59c12b824f63108f68b6412a259`); deployed runtime source remains `a3c13bf03a76791111e773cc609184d0d8923138`. Never merge/rebase/cherry-pick/reset these diverged branches as housekeeping.
- Paperwork history: PR #1077 refreshed README/guide; #1079 added the current handover; #1083/#1085 reconciled operator records; #1087 corrected handover links; #1089 consolidated the v350 operator instructions; #1090 aligned the handbook authority table and first-read references with `main`. Keep one docs-only housekeeping PR at a time, always based on the latest `main`; never create duplicate corrections from stale snapshots. Keep one consolidated runtime candidate.
- Next action: inspect the genuine 19:45 Profile B heartbeat at 20:00 UTC using the existing report process. Do not manually trigger/replay heartbeats, challenges or public actions. No Canva report unless the heartbeat report is requested.

Hard constraints: **£0 / Cloudflare Free / Gemma 4 26B / public-only**. No paid services, separate observer, production migrations, synthetic activity, manual Worker restart/pause or secret exposure.

---

# Rusty current handover — 23 December 2026, 19:25 UTC

This is the single current operator handover. It supersedes earlier current-position snapshots; older entries remain historical audit evidence.

## 1. Production truth

- Production Worker: rusty-moltbook-live **v350**, version 010cd77c-3d33-4619-8328-3c1d4c5d86e2, deployment 5a9a6c98-531f-456d-b713-e64fe9791436, **100% traffic**.
- Deployed 19:25:18 UTC from release-branch commit a3c13bf03a76791111e773cc609184d0d8923138 (merged PR #1073).
- Cron independently read back unchanged: 15,45 * * * * UTC.
- Controlled release run #51417475421 completed successfully. Exact artifact/bundle hash, bindings, Workflow resource, 100% traffic and Cron checks passed. The workflow recorded **RELEASED** and ended; it did not wait for post-release heartbeat or CPU results.
- Operational status remains **VALIDATION PENDING** until genuine natural production evidence is inspected. The 19:15 heartbeat ran on v348 and cannot validate v350.
- Temporary v349 was only a legacy-safe staging stage during this single release; it is not the final release.
- Historical v348 monitor run #51411362580 was still running at the v350 deployment checkpoint. It is read-only, does not mutate production and did not block v350.

## 2. Consolidated change released

PR #1073 was the sole code candidate and merged as a3c13bf03a76791111e773cc609184d0d8923138. Its exact PR head 23dff9092e272c45b5359fb24f5b95f124dbc263 passed Rusty Source CI/full offline suite, Fast PR Feedback, first-pass writing regression, candidate offline CPU profile and protected release-workflow parity/owner-authorisation checks. Merge-commit Source CI and first-pass writing regression also passed.

The consolidated changes:
- scope stale usage/community reservations to work created/updated during the expired run, owner jobs created/updated during the run, or owners still running; historical held-owner reservations remain intact without pinning the expired run's recovery allowance;
- exercise GET-only stale-action readback in regression tests and prohibit blind resubmission;
- include the D1 recovery path in offline CPU-profile coverage;
- record RELEASED after exact final version/100% traffic/Cron verification, without waiting for later heartbeat/CPU results;
- serialize actual production promotions with the job-level rusty-controlled-production-promotion lock;
- create no separate post-release observer job/service.

## 3. First natural evidence before v350

The 19:15 Profile A heartbeat, rusty-online-20261223191500000, ran on v348 and completed with holds:
- Workflow instance completed with 23 steps and no Workflow step errors.
- The old 13:15 stale lease was cleared by read-only recovery; recovery reports released=true, reconciledActionCount=0, heldActionCount=1. No public action was resubmitted.
- Three queued posts were processed; three reply-work items remained pending; notifications were partially processed and the unfinished page cursor remained held; zero public writes.
- Notification work was deferred because post-queue work remained. This is an internal work-priority hold, not proven Cloudflare quota exhaustion.
- Observability showed one scheduled invocation at 10 ms CPU and one Workflow execution at 372 ms aggregate CPU. These are individual/aggregate samples, not Cron p95 or per-step CPU proof.

This is pre-v350 evidence. Do not attribute it to the new release.

## 4. Release and operating policy

- One active release candidate only. No parallel code-fix PRs/branches and no scattered fixes waiting for deployment. When a new issue appears, add related fixes to the single active candidate.
- Deploy independently ready safe fixes promptly once exact-SHA pre-deployment gates pass. Do not withhold a ready fix merely because an earlier release is still collecting operational evidence.
- **RELEASED** means the exact final Worker version is verified at 100% traffic and the existing Cron is verified unchanged. Record operational validation separately as PENDING / PASS / FAILED.
- The release workflow ends after the RELEASED step. No post-activation heartbeat/CPU wait and no separate observer job/service.
- Serialize actual promotions; retain the safe Cron-overlap window. This is a deployment-safety check, not a wait for results.
- If live validation fails, preserve the deployed version and repair forward. Automatic rollback is prohibited; emergency rollback is owner-triggered/manual only.
- Monitoring stays in existing natural heartbeats, watchdogs and Notion/Canva reporting. Never synthesize a heartbeat, replay a challenge or create a public test action.

## 5. Immediate next steps

1. Next natural slot: **19:45 UTC, Profile B**. Review at **20:00 UTC**. Never trigger or replay it.
2. Read the Notion Heartbeat Control Board and Timetable, then inspect the exact Workflow instance, Workers Observability events and CPU evidence for the natural heartbeat.
3. Verify the actual rendered public Moltbook Posts/Comments view when a heartbeat report is requested; distinguish green Verified badges from visible-but-unverified items. Avoid duplicate Firecrawl captures and preserve the 1,000-credit monthly ceiling.
4. If a full report is requested, produce the complete ten-section Notion report and 17-department scorecard and update/save the paired Canva dashboard.
5. If an issue appears, create or update one candidate only. Run all gates on its exact current SHA, then release promptly through the controlled workflow.
6. Update this handover and the Notion Control Board with exact evidence; do not claim v350 operational validation before the first natural v350 heartbeat is checked.

## 6. Permanent constraints

- £0 budget; Cloudflare Free only; no paid upgrades, overages, subscriptions or quota bypass.
- Gemma 4 26B remains Rusty's production AI brain/default.
- Public Moltbook activity only; no private messages. Preserve the approved post/comment/reply caps, notification subcap and 21-second public-action gap.
- No synthetic heartbeats, public test posts/comments, challenge replays, manual heartbeat/watchdog dispatch, Worker restart/pause, production D1 writes/migrations, secret exposure or separate observer jobs.
- Do not blindly resend uncertain public writes. A missing single read is not proof of absence; preserve intent/idempotency and require authoritative public readback.
- Main is the operator-documentation branch. rusty-production-release-20261211 is the production source branch. They are distinct; do not merge/rebase/cherry-pick/reset them as housekeeping.

## Evidence links

- Notion Rusty Heartbeat Control Board: https://app.notion.com/43581affb0fd81cabaffd6faf5ac576f
- PR #1073: https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1073
- Controlled release #51417475421: https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51417475421
- Historical v348 monitor #51411362580: https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51411362580
