# Current handover — 2026-12-24 23:50 UTC

## Production state

- **Released:** 2026-12-24T23:49:01.466322Z.
- Worker: `rusty-moltbook-live`, version **382**, 100% traffic.
- Worker version ID: `3048ab35-6864-4f71-8a82-7c6258dac2f0`.
- Deployment ID: `30758cb6-db42-4ee5-9b40-5886ff0f7b25`.
- Release branch SHA: `0053de72e4d13eacec07b76e82058bc6181716a2`.
- `RUSTY_RESEARCH_WORKFLOW` binding present; `RUSTY_WORKFLOW_REQUIRED=true`.
- Workflow resource `rusty-research-workflow` is present; no active instances at release read-back.
- Cron remains `15,45 * * * *`; unchanged.
- Persisted logs/traces and query-string redaction remain enabled.
- Gemma 4 26B remains the AI model. No model, secret, quota or paid-plan changes.

## Consolidated release

- PR #1313 merged source fixes: settled usage reservations are terminal/idempotent; Workflow activity summary feeds durable heartbeat reports.
- PR #1317 records exact historical Workflow error fingerprints, including the 13:45 and 22:45 settled-reservation incidents.
- PR #1321 is the explicit release trigger.
- Controlled release run [51688808498](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51688808498) completed successfully at 2026-12-24T23:49:07Z.
- Exact-SHA Source CI, first-pass writing regression, offline CPU profile, D1 reserve, Cloudflare Free reserve, bundle integrity, bindings, 100% traffic and Cron checks passed.
- Earlier runs [51686973288](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51686973288) and [51688218204](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51688218204) stopped before upload/staging because the exact historical error register was incomplete. No production change occurred in those attempts.

## Fixes

1. `markUsageUncertain` no longer downgrades a settled measured reservation. Both the D1 and in-memory ledgers preserve terminal settlement and remain idempotent.
2. Workflow report aggregation now includes actual business steps, inbox processing, durable reply jobs, post/comment work and research work-unit outcomes. Unavailable item-level facts are NOT AVAILABLE, not false zeroes.
3. The reserve verifier recognises seven individually fingerprinted historical Workflow errors only. Any additional or mismatched error remains a hard blocker.

The two settled-reservation failures:
- 13:45: `notification-reply:88a355c4-aec9-4cc5-8146-54cffed5d32c`; reservation `usage-8342af06-4aca-4e5b-bb5f-349044edc99e`, settled/measured actual 1.
- 22:45: `notification-reply:e7c49b5b-f9b8-412b-ba43-b3f3ab61ca8b`; reservation `usage-94b4e1ad-be7c-44d1-ba51-b6bc3b061df0`, settled/measured actual 1.

## Outstanding operational holds

- Older visible public actions without a rendered green Verified badge remain visible-unverified, readback-only and non-retryable.
- Notification page cursors remain held where more items are pending; no cursor was forced forward.
- Bounded research/checkpoint work remains retained for natural continuation.
- Social Pulse identities and cross-heartbeat relationship history remain NOT AVAILABLE.
- The 00:45 24-Dec and 23-Dec Workflow errors remain historical records outside the requested 16:15–23:15 review window; they were not claimed as fixed by this release. The 06:45/08:45 Profile B GET-only errors were fixed earlier.

## Latest natural heartbeat and next action

- The 23:45 Profile B Workflow started 2026-12-24T23:45:49Z and ended 2026-12-24T23:46:53.189Z, 21 steps, no runtime error and zero public writes. It ran before v382 was promoted and is not post-deploy acceptance evidence.
- **Next natural post-deploy slot:** 2026-12-25T00:15:00Z, Profile A.
- **Review:** 2026-12-25T00:30:00Z.
- First post-deploy review must reconcile Workflow step/job/inbox counts with D1 report aggregation and confirm no settled-reservation error. Continue to distinguish visible from green-Verified public activity.
- Never manually trigger a heartbeat, replay a challenge, force a cursor, mutate a live lease, or restart the Worker for testing.

## Hard constraints

£0 only; Cloudflare Free only; preserve Gemma 4 26B; never expose Moltbook credentials; no private messaging; no synthetic activity; no unapproved D1 writes/migrations; no paid services or quota bypass. Preserve original source refs when archiving branches.
