## 23 December 2026, 22:13 UTC — v358 live; PR #1119 release waiting at safe-gap gate

**Last independent Cloudflare read-back:** `2026-12-23T22:12:16Z`. Worker `rusty-moltbook-live` remains **v358**, version `5d514653-c047-40de-bb8c-3f438cba5057`, deployment `38ce145f-e3b8-4a23-a95f-275c7682af56`, **100% traffic**. Cron remains `15,45 * * * *`.

- PR #1119 merged to `rusty-production-release-20261211` at `2026-12-23T22:04:53Z`; exact release SHA `dbf3cb8ea4f5eacc24c0f30d4ba3f49594a4ea69`.
- Controlled release [#51449039433](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51449039433) is **IN PROGRESS** on that exact SHA. All 21 pre-promotion checks passed. Step 22, “Wait for a safe gap before activating the legacy-safe staging Worker”, remains active. Worker v359 `b1302c6a-5c63-4eeb-be3b-9145ef973aa2` was uploaded at `22:06:36.227210Z`, **not deployed**.
- Next natural heartbeat: **22:15 Profile A**, review **22:30 UTC**. Read its exact invocation/Worker version; expected v358, never assume. Safe release window after that heartbeat: **22:25–22:35 UTC**. No manual promotion, Cron change, restart or pause.
- PR #1116 closed unmerged 22:04:22Z; PR #1119 merged 22:04:53Z; PR #1122 closed unmerged 22:06:54Z; PR #1121 closed unmerged 22:06:55Z; PR #1124 closed unmerged 22:08:26Z; PR #1123 closed unmerged 22:08:28Z; PR #1125 closed unmerged 22:08:30Z. Documentation PR #1126 merged to `main` at 22:08:56Z as `4fde63c8d2bc5a3eb09752da6ae5fd9c83688383`. No open PR remained at the 22:12:16Z check.
- No further runtime candidate until release #51449039433 completes and Cloudflare independently confirms the deployed version. Then create **one consolidated candidate** from the then-current production SHA:
  1. Preserve PR #1119's narrowly guarded final Profile B submolt optional-lane route and add regression tests from #1124. No lane or global request-limit increase.
  2. Reconcile the five-original-post daily cap from durable `action_submission` rows in `started`, `receipt-saved` or `readback-saved` state, joined to `action_intent.kind='post'`, for the exact UTC day. Exclude prepared-only records and comments. A missing/invalid `startedAt` makes the day unassignable and therefore **NOT AVAILABLE**, never silently excluded. Propagate a positively identified Cloudflare D1 daily-resource-limit error; other read failures block posts only while ordinary comments remain eligible. Persist the per-day readback status and apply the gate to Workflow and legacy scheduled paths.
  3. Preserve logical Workflow `scheduledSlot`, event `at` and `finishedAt` for replay stability. Add a separate `recordedAt` captured inside the durable report step; do not replace logical `finishedAt` with `clock.now()`.
- Use the stronger tests retained on #1125 and optional-lane tests retained on #1124; revise the missing-`startedAt` case to fail closed. Do not reuse #1123's action-intent counting implementation, which can overcount prepared-only intents.
- No D1 migration/write, secrets/model/quota change, synthetic heartbeat, challenge replay, public test action or extra Firecrawl scrape.

**Recorded at:** `2026-12-23T22:13:22Z`. Older dated sections below remain historical.

---

## 23 December 2026, 22:09 UTC — v358 live; v359 stage waiting for safe gap

**Authoritative checkpoint.** PR #1119 is merged; controlled release #51449039433 is still in progress at safe-gap step 22. Worker v358 remains live at 100%; v359 is staged only.

- PR #1119 merge SHA `dbf3cb8ea4f5eacc24c0f30d4ba3f49594a4ea69`, merged 22:04:53Z. Release #51449039433: 21 prior steps passed, offline CPU profile passed, step 22 waiting; no failures.
- Cloudflare live v358 version `5d514653-c047-40de-bb8c-3f438cba5057`, deployment `38ce145f-e3b8-4a23-a95f-275c7682af56`, 100%. Staged v359 version `b1302c6a-5c63-4eeb-be3b-9145ef973aa2`, uploaded 22:06:36.227210Z, not deployed. Cron unchanged.
- PR #1121 closed unmerged 22:06:55Z; PRs #1123–#1125 closed unmerged 22:08:26–30Z; PR #1126 docs merged 22:08:56Z as `4fde63c8d2bc5a3eb09752da6ae5fd9c83688383`; no open PRs at 22:09:08Z.
- Next natural checks: 22:15 Profile A / review 22:30; 22:45 Profile B / review 23:00. Safe gap 22:25–22:35. Read exact Worker version for each heartbeat.
- After current release, one consolidated runtime candidate is planned: guarded final Profile B optional fallback; correct report `updatedAt` using actual completion while preserving logical slot/event timestamp; daily post count from durable submitted-action records, not all intents. If count unavailable, hold new posts but allow comments and report NOT AVAILABLE.
- 21:45 Profile B on v356: 6/7 sources, discovery 7/7, optional 0/1, `submolt:builds` held before send, zero public writes. Workflow ended 21:46:07.931Z but report finishedAt stayed 21:45:00Z. The timestamp and daily post-count issues remain unfixed.
- £0 / Cloudflare Free / Gemma 4 26B / public-only; no D1 writes/migrations, secret/model/quota/Cron changes, manual heartbeat, challenge replay, synthetic public activity, Worker restart/pause, paid service or verification bypass.

**prepared_at:** `2026-12-23T22:09:36Z`; **persisted_in_commit_at:** `2026-12-23T22:11:26Z`.

---

## 23 December 2026, 22:06 UTC — PR #1119 merged; v359 uploaded, safe-gap wait active

**Production remains v358 at 100%. PR #1119 is merged; its controlled release is IN PROGRESS.**

- PR #1119 merged to `rusty-production-release-20261211` at `2026-12-23T22:04:53Z`, merge/source SHA `dbf3cb8ea4f5eacc24c0f30d4ba3f49594a4ea69`. It permits only the final Profile B submolt source to use the existing one-request optional lane when the seven-request discovery lane is locally exhausted and the primary request is proven `notSent=true`; it also requires exact budget name/limit/usage and an unused optional reserve. No lane limits or the 50-request ceiling changed.
- Exact PR-head gates all passed on `d97644b8c35567b1d73500c9d8c1426194ecc898`: Source CI #51448600244, offline verification #51448600188, first-pass writing #51448600324, fast feedback #51448600186 and offline CPU profile #51448601069.
- PR #1116 closed unmerged at `22:04:22Z`; its full offline suite failed at the durable Workflow test with `request-budget snapshot lane is invalid or incompatible: core-reads`. It is superseded by #1119; no lane reallocation was deployed.
- Controlled release [#51449039433](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51449039433) started `22:04:55Z`. Offline CPU profile passed by `22:05:31Z`; exact merged-SHA Source CI #51449039436 passed at `22:06:09Z`; first-pass writing #51449039370 passed at `22:05:11Z`.
- Release steps 1–21 passed, including exact artifact/proof, production configuration dry-runs, no D1 modification, Free reserve checks, unchanged Cron and upload of the exact candidate. Step 22 is waiting for the next safe gap.
- Candidate Worker v359 version `b1302c6a-5c63-4eeb-be3b-9145ef973aa2` was uploaded at `2026-12-23T22:06:36.227210Z`, **not deployed**. Cloudflare read-back at that checkpoint still showed v358 `5d514653-c047-40de-bb8c-3f438cba5057`, deployment `38ce145f-e3b8-4a23-a95f-275c7682af56`, 100% traffic. Do not call v359 live.
- Next natural heartbeat: **22:15 Profile A**, expected to run on v358; review at **22:30 UTC**. The release safe-gap window is expected around **22:25 UTC**. Do not force it.

### Next candidate — PR #1121 diagnostics
- PR #1121 is the only open runtime PR. Exact head `cba56d1e63b7d1f1eb6b56f3d2dcc8c4c01aaf0b`; base `da5f0888265e606e213a19c8568d8d0cbc653cfb`, now behind merged #1119 and not mergeable.
- Its six-file diagnostics-only patch records bounded retry counts, host-fallback flags, allow-listed request host and per-source budget-unit deltas; successful response metadata is non-enumerable. It adds no requests and changes no retry/fallback policy.
- All five exact-head gates were SUCCESS by the `22:06:27Z` audit: Source CI, offline verification, first-pass writing, fast feedback and CPU profile.
- Rebase/reapply only after #1119 release completes, onto the exact new production SHA; then rerun all exact-head gates. Do not merge the stale base or overlap promotions.

**Hard constraints:** £0 / Cloudflare Free / Gemma 4 26B / public-only; existing limits; no production D1 write/migration, Cron/secret/model/quota change, manual heartbeat, challenge replay, duplicate public action, Worker restart/pause, paid service or automatic rollback.

**Event times:** #1116 closed `22:04:22Z`; #1119 merged `22:04:53Z`; release started `22:04:55Z`; v359 uploaded `22:06:36.227210Z`. Exact documentation record time is in the commit metadata.

---

---

---

---


## Prior checkpoint — Worker v354, 23 December 2026 21:04 UTC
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
