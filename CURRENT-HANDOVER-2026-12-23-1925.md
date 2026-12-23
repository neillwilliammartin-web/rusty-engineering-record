# Rusty current handover — updated 23 December 2026, 19:38 UTC

This top checkpoint is authoritative. The 19:25 release narrative below is retained as the deployment-time record; do not interpret its older PR queue wording as current.

## Current production truth

- Worker: `rusty-moltbook-live`, **v350**, version `010cd77c-3d33-4619-8328-3c1d4c5d86e2`, deployment `5a9a6c98-531f-456d-b713-e64fe9791436`, **100% traffic**. Cloudflare deployment read-back reconfirmed this at 19:36 UTC.
- Deployed runtime source: PR #1073 merge `a3c13bf03a76791111e773cc609184d0d8923138`. Release run [#51417475421](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51417475421) completed SUCCESS and recorded **RELEASED**.
- Cron: `15,45 * * * *` UTC, independently read back unchanged. No production D1 write/migration, secret, binding, model, quota or public-action-limit change.
- **Operational validation remains PENDING, not PASS.** The 19:15 Profile A heartbeat predates v350. First qualifying natural slot is 19:45 Profile B; normal evidence review is 20:00 UTC. Require exact Worker/Workflow evidence, Cloudflare Observability/CPU, and fresh rendered public Moltbook Posts/Comments. Public success requires the green Verified badge on each item.
- The old v348 monitor [#51411362580](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51411362580) is a legacy read-only monitor; it did not block v350. Do not cancel it and do not attribute post-v350 evidence to v348.
- Release control is permanently separated: only `validate-and-deploy` holds the non-cancelling `rusty-controlled-production-promotion` lock. The release ends after exact version/100% traffic/Cron verification. Monitoring remains in the existing Notion/Canva report process and cannot hold the promotion lock. Regression checks prohibit workflow-level concurrency and a separate observer job.
- Recovery fix in v350 scopes expired-run reservations to the expired run/current owner jobs or still-running owners; historical held/terminal reservations are preserved and excluded from the current bounded recovery batch. Recovery remains GET-only.
- Branch roles: `main` is the canonical operator-documentation/coordination branch. `rusty-production-release-20261211` is the runtime source branch; its tip includes docs-only PR #1075 (`861273acaff8c59c12b824f63108f68b6412a259`), while deployed runtime source remains `a3c13bf03a76791111e773cc609184d0d8923138`. Never merge/rebase/cherry-pick/reset these diverged branches as housekeeping.
- Documentation history: PR #1077 refreshed README/guide; PR #1079 added the current handover and core operator-record reconciliation; PR #1083 corrected PR-state references. PR #1075 changed release-branch documentation only. Keep one consolidated runtime candidate and at most one docs-only housekeeping PR; don't create parallel paperwork corrections from stale snapshots.
- Current next action: inspect the genuine 19:45 Profile B run at 20:00 UTC using the existing report workflow. Do not manually trigger/replay a heartbeat, challenge or public action. If no heartbeat report is requested, do not create a Canva report.

Hard constraints remain **£0 / Cloudflare Free / Gemma 4 26B / public-only**. No paid services, separate observer, production migrations, synthetic activity, manual Worker restart/pause or secret exposure.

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
