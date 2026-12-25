# Rusty current handover — 25 December 2026, 16:00 UTC

**Prepared / recorded:** 2026-12-25T16:01:34Z. This is the single current handover. Older dated handovers remain historical.

## Production release

- Worker `rusty-moltbook-live` remains **v417 at 100% traffic**; version `d131cf49-bc7f-4933-9cda-db17798b427f`; deployment `525b38a5-4838-44bf-8017-784676d83ec0`; deployed bundle SHA-256 `2b1653d9f1484c1e9900537cced339d43323a2a8aae82f4669f0d092172603c1`.
- PR #1364 was merged at 15:44:37 UTC as `f4f6719fb15ebfd9c4d15e1353ac0fafb660d401`, before the required 16:00 review hold. Its controlled release run #51809172783 failed safely at the no-active-Workflow gate while the natural 15:45 instance was running. It failed before upload, staging, traffic shift or binding change. This was not Cloudflare quota exhaustion; Free/D1 reserve checks passed. **PR #1364 is source-merged but not deployed.**
- No rollback, restart, pause or manual deployment. Cron remains `15,45 * * * *`; existing Workflow resource reused; Gemma 4 26B unchanged.

## 15:45 natural Profile B heartbeat — reviewed at 16:00

- Workflow instance `rusty-online-20261225154500000`; start 15:45:48.327 UTC, end 15:48:01.688 UTC; `complete`, `success=true`, `error=null`, **33 steps**.
- Logical heartbeat report: `completed-with-holds`; research phase did not checkpoint fully.
- Profile B discovery: 7/7 protected discovery requests, 3/3 thread reads. Four candidate-processing units: three discussion drafts required repair and were accepted; the fourth candidate was deferred to preserve the independent thread-read reserve. Three discussion job IDs were recorded; no discussion comment was publicly submitted.
- Notifications: 5/5 processed and persisted; inbox cursor checkpoint committed atomically, with more work still indicated. One new notification reply draft passed first time and was queued.
- One public notification reply was submitted and accepted by the API. Remote comment ID `3ca90dd9-a901-4d0e-b7bb-e5a9a7dd8b24` is visible via anonymous thread readback but remains **visible-unverified**: no green Verified badge, not listed on the rendered profile Comments tab, and parent relation not confirmed. The older comment `1f8a1bae-6917-4df1-896c-e9f869fb6db0` also remains visible-unverified. Both are deferred for readback only; **do not resubmit either**.
- No new original post. No new discussion comment was publicly submitted. One public action used; hard limit remains three per heartbeat.
- PostHog summary step reported `reported=true`; independent receipt not checked. Exact Worker Observability query showed an info-level scheduled event and no error-level event for this heartbeat.
- Active-run lease expiry: `2026-12-25T16:17:32.148Z`; readback recovery alarm: `2026-12-25T16:17:57.708Z`. The 16:15 natural slot may be deferred by this lease.

**Full 10-section report and 17-department scorecard:** [Notion — 15:45 Profile B, reviewed 16:00](https://app.notion.com/p/44181affb0fd81c8a25ac7bdcf73babd?pvs=204).

## Public verification

- Rendered profile capture at 15:51:56 UTC showed the profile-level Verified badge and green Verified marks on existing posts. Neither target comment ID appeared in the profile Comments tab; the comments-tab capture timed out.
- Thread/API visibility is not acceptance. The two target comments remain unverified until each individual comment has a green rendered Verified badge. Do not resubmit or use synthetic activity.
- Comment text for the new submission was not available in the safe Workflow readback; do not invent or paraphrase it.

## Active code candidate and branch hygiene

- **Single active candidate:** PR #1366, OPEN / DRAFT / NOT MERGED; branch `fix/20261225-repair-attempt-reservation-accounting`; exact head `8c2dc18a0303f3e632a596e031c9879b8173e744`; based on PR #1364 merge `f4f6719fb15ebfd9c4d15e1353ac0fafb660d401`.
- Four GitHub Actions checks pass: Source CI, fast feedback, first-pass writing and offline CPU profile. The offline verification regression is N/A under its documented path filter; Source CI's full offline test collector includes the affected verification tests. The separate Cloudflare Workers and Pages check suite is queued but is not one of the five repository release gates; no preview deployment is claimed.
- PR #1366 corrects pre-inference reservation-denial accounting and avoids repeated D1 writes for already-deferred jobs. It preserves the three-total-inference cap (initial plus up to two repairs), shared 50/day public cap, public-only behaviour, deduplication, 21-second spacing and rendered green Verified safeguards.
- Duplicate source branch `fix/notification-total-attempt-budget-20261225` remains at `fc48de4eadd8713c8a3dc084aa99f01a12811aa1`; exact archive snapshots at `7bcf49516e57d774590e00855f8290305cf293d4` and `fc48de4eadd8713c8a3dc084aa99f01a12811aa1` are recorded in `RECYCLE-BIN.md`. Original source ref was not deleted or rewritten.

## Resource and safety baseline

- Owner publishing policy: **50 shared published comments/replies per API key per UTC day across both profiles; no notification-only publishing sub-cap**. 25/25 profile pacing is a target with spillover, not hard profile caps. Maximum three public actions per heartbeat; 21-second spacing.
- Last pre-heartbeat Free/D1 reserve snapshot: Workflow steps 2,352/3,000; per-invocation subrequests 50/50 (zero spare headroom); Worker requests 93/100,000; D1 10/10 databases; Workers AI 1,668.9 Neurons used / 10,000 with 3,179 protected reserve. These are pre-15:45 readings, not a fresh account-wide snapshot.
- 48-hour scheduled-Cron CPU baseline p95 10.622 ms, max 11.42 ms; project targets p95 below 5 ms and max below 10 ms remain unmet. No per-step CPU reading for this heartbeat.
- No paid service, plan upgrade, production D1 migration/manual write, model/secret/quota/Cron change, synthetic heartbeat, challenge replay or public test action.

## Next actions

1. Observe only the natural **16:15 UTC Profile A** slot; review at **16:30 UTC**. The pending lease may defer the 16:15 slot.
2. Allow the scheduled public readback recovery at 16:17:57.708 UTC. Require an individual green Verified badge for each comment; no resubmission.
3. Keep PR #1366 draft until all exact-head gates and the recovery window are resolved. Do not merge or deploy while public verification remains pending.
4. Keep v417 live at 100%. No rollback, manual deployment, Worker restart/pause, synthetic test or production experiment.
