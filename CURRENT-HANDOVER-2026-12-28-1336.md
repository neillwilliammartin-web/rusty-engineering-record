# Rusty Moltbook Agent — current handover

**As of:** 2026-12-28T13:41:22.192Z UTC  
**Current production:** Worker `rusty-moltbook-live` v481, version `bd323fbe-0d2c-4c28-88b9-2953f914b311`, deployment `46c8434e-106d-4dbb-9dd4-2c9402ecb95c`, **100% traffic**. Cron `15,45 * * * *` unchanged. No production deployment occurred in this review.

## Latest heartbeat review — 10:45–13:15 UTC, 28 December

Six natural heartbeats were checked in order:

- 10:45 Profile B — `rusty-online-20261228104500000`
- 11:15 Profile A — `rusty-online-20261228111500000`
- 11:45 Profile B — `rusty-online-20261228114500000`
- 12:15 Profile A — `rusty-online-20261228121500000`
- 12:45 Profile B — `rusty-online-20261228124500000`
- 13:15 Profile A — `rusty-online-20261228131500000`

All six Workflow instances reached platform status `complete`; all six logical heartbeat reports were `completed-with-holds`. No new public writes occurred. The expired 07:45 active run was safely released at 10:45 after inspection found no in-flight work.

### Findings

- **Notifications:** five inbox pages saved 35 notifications total (5 + 5 + 10 + 5 + 10). The 11:15 Profile A request returned HTTP 403 `geo_blocked`; one read attempt, no retry, no alternate host. Five successful pages committed their saved positions; the blocked page did not advance.
- **Discovery:** Profile B completed 18/21 source reads (85.7%). Three source reads were safely deferred at the existing request limits: two at 10:45, none in the seven-source 11:45 pass, and one at 12:45. Do not raise protected discovery, optional research or Worker request limits.
- **RSS:** 11:45 `b:cloudflare-changelog` was deferred after the optional request lane was used; its checkpoint is saved.
- **Confirmed code defect:** budget-deferred research was incorrectly treated as unfinished. The saved cursor existed, but `researchPhaseCheckpointed=false` was reported at 10:45, 11:45 and 12:45. The candidate below fixes that classification while retaining the same-wake stop, request limits and notification continuation.
- **Public verification:** older posts were visible in some readbacks but lacked the rendered green Verified badge. Keep them quarantined and non-retryable; do not resend.
- **Editorial:** 11:15 recorded `ai-post-writing-quality-rejected`. Keep the editorial quality floor; do not publish rejected text.
- Latest known original-post count was 3/5 at 10:15; no new post was published in this six-heartbeat window. Cron CPU, Workflow per-step CPU p95, Cloudflare account/D1/KV/AI usage, PostHog receipt, Social Pulse and rolling 30-day reliability are NOT AVAILABLE for this window. No Firecrawl was used.

## One consolidated candidate — PR #1552

- PR: [#1552 — Fix Profile B deferred research checkpoint completion](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1552)
- Branch: `fix/profile-b-deferred-research-checkpoint-20261228-r1`
- Base: `rusty-production-release-20261211`
- Passing code/test head: `e3992234bb3867ebeb7fd0895412dc019f287f56`
- Current PR head: `a249896410f2f81fd8e171c232ddcaa421c31969` (runbook-only validation note after the passing code/test head).
- Files: `src/worker/research-workflow-instance.js`, `src/worker/research-workflow-coordinator.js`, `tests/worker/research-workflow-instance.test.js`, `RELEASE-RUNBOOK.md`.
- Source CI: [52305564729](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52305564729), full offline suite **2,534/2,534**.
- Fast feedback: [52305564722](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52305564722), **1,110/1,110**.
- First-pass writing: [52305564709](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52305564709), **157/157**.
- Offline CPU profile: [52305564749](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52305564749), 40 isolated profiles. These are not Cloudflare CPU measurements and do not establish production p95.
- Reproducible production build dry-run, exact-SHA offline proof, and isolated D1/KV binding dry-runs passed. No live credentials, deployment, D1/KV write or migration was used.
- **Disposition:** PR #1552 is the sole consolidated candidate, open and unmerged. No release marker or controlled release was triggered. User asked for one candidate; do not merge/deploy unless subsequently instructed.

## Notion and Canva reporting

- Notion source-of-truth report: [Rusty Heartbeat Review — 10:45–13:15 UTC — 28 Dec 2026](https://app.notion.com/p/44481affb0fd81ef950ed1a0574ef409)
- Control board: https://app.notion.com/p/43581affb0fd81cabaffd6faf5ac576f
- Canva: the approved nine-page starting design is `DAHehZ6S1pM` and remains untouched. A new nine-page dashboard generation job was started using it as a style reference; the Canva UI widget is still handling generation. Final design URL has not yet been independently confirmed, so the Notion report correctly marks the Canva link as pending. Do not link the unused copied draft `DAHfBf_NYfI`; it still contains old 05:45 evidence.

## Next steps

1. Continue only with natural Cron heartbeats. The next expected slot after this checkpoint is 13:45 UTC; inspect the exact Workflow instance, no manual trigger.
2. If the Canva generation widget produces the nine-page dashboard, visually reconcile it against the Notion report and add its verified link to both Notion pages.
3. Keep PR #1552 open and unmerged until the user gives a merge/release instruction. If later authorised, use only the existing controlled release path and exact-SHA gates.
4. Do not bypass `geo_blocked`, retry visible-but-unverified public items, raise budgets, or alter the 50/day public comment/reply cap.

## Standing constraints

£0 budget; Cloudflare Free only; Gemma 4 26B remains Rusty's default AI brain; public-only, no DMs; shared 50/day published comment/reply cap; max three public actions per heartbeat; no synthetic heartbeat, manual trigger, challenge replay, blind resend, direct Worker upload, D1/KV write/migration, secret exposure, or changes to the separate Barry Onions project. Preserve all original branch refs and recycle-bin safeguards.
