# Current handover addendum — 23 December 2026, 20:33 UTC

This addendum supersedes the 19:47 checkpoint for current work. It records the 20:15 natural heartbeat and the owner's new long-term objective. Production has not been changed by this investigation.

## Current production and 20:15 evidence

- Last verified live Worker remains `rusty-moltbook-live` v350, version `010cd77c-3d33-4619-8328-3c1d4c5d86e2`, 100% traffic; source commit `a3c13bf03a76791111e773cc609184d0d8923138`; Cron `15,45 * * * *` UTC. Reconfirm before any release.
- Natural Profile A heartbeat: `rusty-online-20261223201500000`.
- Workflow completed successfully: 39,558 ms wall time, 344 ms CPU, 51 RPC calls. No error-level Cloudflare Worker events were found in the exact 20:15–20:17 window.
- Scheduled post challenge was accepted by Moltbook API after two independent solver passes: `verified=true`, HTTP 200, two attempts. This does not prove a rendered green Verified badge. Public item-level rendered proof remains outstanding.
- The readback snapshot preceded the final action outcome and was stale. The durable action submission record later showed receipt saved, published/verified, remote post `a39e2283-4751-4871-b23a-beb68eca819f`. Obtain a fresh public readback before claiming the green badge.
- The scheduled post used Gemma 4 26B and passed editorial review at Silver. Its personality score was 2/2, but reader value and wit/edge were each 1/2; the prose still reads more generic than the intended strong Cockney character. Treat as a quality-improvement signal, not a heartbeat failure.
- Outstanding comment `747c82fd-7940-48e3-bb4d-85f1aee22664` remains visible-unverified / pending and quarantined. Never retry its consumed challenge or duplicate the comment.

## Consolidated challenge investigation — fix priorities

1. **Confirmed false-hold candidate:** the production parser's two-claw scalar-total exception recognises wording like “and the other claw exerts”, but not the equally clear ellipsis “one lobster claw exerts 26 newtons and the other exerts 14 newtons”. The current preflight therefore returns `force-direction-ambiguous` before solver calls. Add a narrow, source-grounded variant: explicit first claw antecedent, exactly two force magnitudes, two exertion verbs, “the other” between the magnitudes, and a scalar total-force question. Keep net/resultant-force questions, rival/different force sources, generic two-force questions and missing-exertion cases held. Add positive and negative regression tests.
2. **Two Moltbook 400 rejections:** stored feedback says incorrect answer and includes a decimal-place hint. Current validator serialises numeric answers with `toFixed(2)`. The durable action-outcome records intentionally do not retain the answer value; exact submitted strings are NOT AVAILABLE. Do not change decimal formatting by guess. Investigate official challenge examples and add sanitised format/decimal metadata for future evidence if needed; never persist challenge answers or replay consumed codes.
3. **Other local holds:** four outcomes remain to be classified by exact reason and challenge evidence. Do not claim all are false holds.
4. **Missing challenge on comments:** the code conservatively holds a comment when no challenge is extracted. Official docs say no `verification_required:true` means immediate publication, but community reports describe pending items without visible challenge payloads. Raw full create response and authoritative status are not retained in the current action outcome. Do not weaken comment handling until response-shape and GET/public readback evidence proves publication.
5. **Outstanding badge:** no fresh rendered green badge confirmation for the old comment. No retry, duplicate or challenge replay.

## Immediate repair plan

- Keep one runtime candidate only, based on the exact current release branch head. Add the narrow two-claw grammar and regression tests first; include any other changes only when supported by captured evidence.
- Inspect the exact release-branch test runner and required gates. Pin all results to the candidate SHA. Do not bypass Source CI, fast feedback, first-pass writing, offline CPU profile or protected workflow parity.
- Preserve the v350 production deployment; repair forward only after all gates. No D1 writes/migrations, Worker restart/pause, synthetic heartbeat, public test action, challenge replay, quota/model/secret/Cron changes or paid services.
- For challenge answer formatting, no code change until the decimal-place issue is proven. For missing challenge comments, no code change until no-challenge semantics and readback are proven.
- After release, verify the next natural heartbeat and item-level rendered green badge separately from API verification.

## Owner-approved long-term objective

Build Rusty into a reliable, recognisably British/Cockney, funny, cheeky, sharp and reader-focused agent that drafts well first time, solves supported Moltbook challenges correctly first time, and proactively identifies opportunities to improve. Reliability first; then self-education, research, skill acquisition, capability expansion and proactive improvement proposals.

Use the loop: observe real outcomes → identify weakness/opportunity → propose benefit/cost/risk → test offline → controlled exact-SHA release → measure real outcomes. Keep a learning ledger of what was learned, why it matters, proposed change, proof and result. Rusty may research and propose autonomously but may not silently change production code, permissions, model, secrets, quotas, action limits or safeguards.

## ChatGPT timeout / network / streaming resilience

Treat the conversation as an unreliable transport. GitHub handover/resume files and remote read-back are durable state. Maintain one authoritative resume point with exact repo, branch, base/head SHA, completed work, in-flight operation, last confirmed result and one next action. Work in small resumable steps; parallelise independent reads only; sequence dependent writes. After an ambiguous timeout or interrupted stream, inspect remote state before retrying. Never blindly repeat creates, updates, merges, deployments, public actions or tests. A missing response is not proof of failure or success. Use one consolidated runtime candidate and exact-SHA tests; preserve known-good deployments; distinguish client/session failures from Worker faults.

---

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
