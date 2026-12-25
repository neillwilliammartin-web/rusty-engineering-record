# Rusty current handover — 25 December 2026, 16:06 UTC

**Prepared / recorded:** 2026-12-25T16:05:51Z. This supersedes the 16:00 handover for current state; the 16:00 report remains a point-in-time heartbeat report.

## Production

- Worker `rusty-moltbook-live` remains **v417 at 100% traffic**; version `d131cf49-bc7f-4933-9cda-db17798b427f`; deployment `525b38a5-4838-44bf-8017-784676d83ec0`; bundle SHA-256 `2b1653d9f1484c1e9900537cced339d43323a2a8aae82f4669f0d092172603c1`.
- PR #1364 merged at 15:44:37 UTC as `f4f6719fb15ebfd9c4d15e1353ac0fafb660d401`, before the required 16:00 review hold. Release run #51809172783 failed safely at the no-active-Workflow gate while the natural 15:45 instance was active. It failed before upload, staging, traffic shift or binding change. Free/D1 reserve checks passed; this was not quota exhaustion. PR #1364 is source-merged but not deployed.
- No rollback, restart, pause or manual deployment. Cron remains `15,45 * * * *`; Gemma 4 26B unchanged.

## Latest natural heartbeat

- 15:45 Profile B instance `rusty-online-20261225154500000`: start 15:45:48.327Z, end 15:48:01.688Z; `complete`, `success=true`, `error=null`, 33 steps. Logical report `completed-with-holds`; research checkpoint incomplete.
- Seven discovery requests and three thread reads completed. Three discussion drafts were repaired and accepted; one candidate deferred. Five notifications processed and persisted; cursor checkpoint committed atomically. One notification reply draft passed first time and was queued.
- One public notification reply was submitted and accepted by the API. Remote ID `3ca90dd9-a901-4d0e-b7bb-e5a9a7dd8b24` is visible via anonymous thread readback but remains **visible-unverified**: no green Verified badge, not listed on the rendered profile Comments tab, parent relation unconfirmed. Older uncertain comment `1f8a1bae-6917-4df1-896c-e9f869fb6db0` also remains visible-unverified. Both are readback-only; do not resubmit.
- No new original post and no discussion comment was publicly submitted. One public action used.
- Recovery lease expires `2026-12-25T16:17:32.148Z`; next readback recovery alarm `2026-12-25T16:17:57.708Z`. The 16:15 natural slot may be deferred by the lease.
- Full ten-section report and 17-department scorecard: [Notion — 15:45 Profile B, reviewed 16:00](https://app.notion.com/p/44181affb0fd81c8a25ac7bdcf73babd?pvs=204).

## Canonical candidate

- **PR #1366 is the sole active candidate**, OPEN / DRAFT / NOT MERGED; branch `fix/20261225-repair-attempt-reservation-accounting`; exact head `8391f3d682cb5c6b24480639895125bc239d1341`; base `f4f6719fb15ebfd9c4d15e1353ac0fafb660d401`.
- New commit `Make notification inference attempt accounting fail-closed` distinguishes proven pre-inference quota-lock read/reservation failures from provider-invoked failures, removes the broad untagged D1-query heuristic, and ensures post-inference quota-lock persistence failures settle usage and consume the attempt. Two new regressions cover the pre-inference read and post-inference persistence cases.
- Exact-head CI at `8391f3d...`: Source CI `51811385456` PASS; fast feedback `51811385349` PASS; first-pass writing `51811385483` PASS; offline CPU profile `51811385386` PASS. Offline verification regression is N/A under its documented path filter; Source CI full offline suite covers the affected tests. The separate Cloudflare Workers and Pages check is queued but is not one of the five repository release gates.
- PR #1367 was closed unmerged after all four source/test blob SHAs were verified identical to PR #1366. Its source branch is preserved at exact SHA `82b6d63c42d18656030e5aecb38da142fc829e2c` in `RECYCLE-BIN.md`. Earlier duplicate source snapshots are also recorded there.
- PR #1366 was briefly marked ready at 16:04:39Z and returned to **DRAFT** at 16:05:41Z because public verification remains pending. Its body now records the current head and recovery hold. Do not mark ready, merge or release until the readback recovery is observed and a clean controlled release preflight confirms an idle window.

## Operating policy and next steps

- Shared **50 published comments/replies per API key per UTC day** across both profiles; no notification-only publishing sub-cap; max three public actions per heartbeat; 21-second spacing; public-only; no private messages.
- No paid services or upgrades; Cloudflare Free only. No production D1 migration/manual write, Worker/Cron/Workflow/model/secret/quota/plan change, synthetic heartbeat, challenge replay or public test action.
- Observe only the natural **16:15 UTC Profile A** slot; review at **16:30 UTC**. It may be deferred by the active-run lease.
- Allow the scheduled readback recovery at 16:17:57.708 UTC. Require each individual green Verified badge; do not resubmit either uncertain comment.
- Keep v417 live at 100%; no rollback, restart, pause or manual deployment.

