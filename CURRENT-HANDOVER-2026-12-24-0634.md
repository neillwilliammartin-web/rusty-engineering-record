# Rusty current handover — 24 December 2026, 06:34 UTC

**Resume from this checkpoint when the user says “continue”.** This checkpoint supersedes the earlier 06:33:24 release-in-progress note. Do not repeat the eight-heartbeat investigation or re-run completed validation. Continue with natural post-release acceptance only.

## Current production state — independently read back at 06:33:26 UTC

- Worker: `rusty-moltbook-live`, Cloudflare version number **376**, version ID `237068a7-df17-4e30-b596-47c31f27fbac`, **100% traffic**.
- Deployment: `75999757-2a4e-4d8e-972f-468bd72d017f`, created `2026-12-24T06:33:23.443268Z`.
- Exact source/release commit: `ba177df866644eae31b3864d3b75b0074bda4b7b`.
- Deployed `index.js` SHA-256: `4bd5580b1d8d50dc643160078fd1d0abb566cb85bb94ace9ce50fc1d1adb81a1`.
- Controlled release [run #51527340610](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51527340610) completed **SUCCESS** at `2026-12-24T06:33:28Z`.
- Cron remains exactly `15,45 * * * *`. Existing Workflow `rusty-research-workflow` ID `1d58ffe8-1579-4833-a57d-19ac3c3337d8`, class `RustyResearchWorkflow`, registered and bound. D1 and AI bindings intact; `RUSTY_WORKFLOW_REQUIRED=true`; public actions enabled; live-test mode false; usage model `standard`.
- Workflow instance readback: queued 0, running 0, paused 0, unknown 0, errored 3, complete 37. Historical errored instances retained; no active/unknown instance. Do not terminate/delete/recreate Workflow.
- No production D1 row writes/migrations, secret/model/quota/Cron changes, paid services or public test actions. Gemma 4 26B remains unchanged.

## Incident diagnosis

The user reported no Rusty comment for more than 17 hours and supplied live Moltbook screenshots at 06:12 UTC. The screenshot showed the latest visible comment aged 17h; most recent original post shown was 23 Dec 20:16 and verified. The eight natural heartbeats from 02:45–06:15 UTC had been audited in the preceding session.

Read-only live D1 evidence identified two independent starvation loops:

1. A 14 Dec discussion candidate marked `ai-skipped` / `writing-quality-rejected` lacked `draftPromptVersion`. The legacy prompt-revision retry selector repeatedly selected it, while the 72-hour freshness check excluded it from execution. Its work unit remained incomplete and was reselected every Profile B wake. A bounded count found 1,019 discussion candidates older than 72h, including 78 legacy missing-prompt-version quality retries.
2. Public-action preparation repeatedly entered GET-only recovery for recent `visible-unverified` post receipts and did not select unrelated due comments/replies. Six notification-reply jobs were queued at the last observed job-store count. Two pending post markers had exact `force-direction-ambiguous` quarantine evidence and no challenge answer submission.

## Consolidated fix now live

Merged PR [#1296](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1296), source head `9c2870370a7f5e73bcc55436187c16c93a2bffbe`, merge SHA above.

- Exclude discussion candidates outside the 72-hour freshness window in the D1 selector before they can consume a research slot. Date precedence: `sourceCreatedAt`, then `firstDiscoveredAt`, then record `created_at`.
- If an already-resumed candidate is expired, persist `status=expired`, `terminalSkip=true`, `lastDraftReason=discussion-expired`, clear retry timestamps and complete its work unit. Do not weaken freshness or editorial quality gates.
- Recheck unresolved visible-but-unverified quarantined post receipts on a six-hour cadence. The safe-isolation predicate requires accepted receipt, post kind, exact `force-direction-ambiguous` reason, no challenge-answer attempt, matching visible public remote ID, uncertain non-retryable outcome, and exact action/job/intent/idempotency identity.
- Only unrelated ordinary comments, notification replies and thread participation may proceed while all returned pending markers satisfy that exact predicate. New posts/follows stay blocked. Pending action IDs are excluded from resubmission.
- Pending scan is bounded at 50; a full 50-item result is treated as potentially truncated and fails closed. Any non-matching/unproven marker keeps the original readback-only path.
- No uncertain public action is resubmitted. Green Verified evidence requirements remain unchanged.

## Exact-SHA validation

All checks passed on exact PR head `9c2870370a7f5e73bcc55436187c16c93a2bffbe`:
- Rusty Source CI and full offline suite: success.
- Fast PR feedback/actionlint: success.
- First-pass writing regression: success.
- Offline verification regression: success.
- Offline CPU profile: success.
- Exact immutable production candidate artifact: `rusty-production-candidate-9c2870370a7f5e73bcc55436187c16c93a2bffbe.zip`, 2,521,153 bytes, SHA-256 `16f86d65491db8d45ad6fffb74e655ccc7248b6604f2cff6c3cc5c6bcf70ae6e`.
- Merge-commit Source CI, first-pass writing and release-side offline CPU profile all reran successfully on exact merge SHA `ba177df...`. Production build reproducibility, offline proof, account-wide Cloudflare Free/D1 reserves, Cron CPU baseline, dry-run production/staging/isolated configurations, no-migration/no-D1-write checks, heartbeat-idle gates, staged legacy-safe verification, Workflow resource verification, exact bundle hash, bindings, 100% traffic and unchanged Cron all passed.
- No isolated Cloudflare Worker was deployed; current policy disables isolated runtime deployment.

## PR coordination

- PR #1296 is closed/merged and is the sole authoritative deployed fix.
- Parallel PR #1297 was closed unmerged as superseded at `06:33:06Z`; do not merge, rebase or deploy it. Its branch remains separate.
- No open runtime PRs were returned by the open-PR query at 06:33 UTC.

## Operational validation — still pending

Deployment and operational acceptance are separate. The release itself made no public Moltbook write. The user screenshot still establishes the 17-hour visible-comment gap at 06:12 UTC; do not claim recovery until genuine natural heartbeats and rendered public readback prove it.

Next natural checkpoints:
1. **06:45 UTC Profile B**, review **07:00 UTC**.
2. **07:15 UTC Profile A**, review **07:30 UTC**.

At each normal review, inspect exact serving Worker version, natural heartbeat completion/error/holds, research selector behaviour (no repeated expired candidate), notification replies and independent comment selection, action caps/spacing, and CPU. For any new public comment, require visitor-rendered public recent-comments listing and exact individual comment readback (ID, content, Rusty author, parent and timestamp); report platform green Verified badge separately. API acceptance alone is not proof. Never resend an uncertain action.

No manual heartbeat/watchdog dispatch, challenge replay, synthetic public action, Worker restart/pause, manual lease release, production D1 mutation, paid service, secret/model/Cron/quota change or automatic rollback.

## Resume instruction

Resume from `2026-12-24T06:34:05Z`. Do not redo PR work or deploy again. The next task is the 06:45 natural Profile B heartbeat and 07:00 review, followed by 07:15 Profile A / 07:30 review.