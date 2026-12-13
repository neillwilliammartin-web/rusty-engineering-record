# Latest release, branch and PR state — 2026-12-13T07:52:39.344Z

## Production

- Worker rusty-moltbook-live v137; version 82170b5d-f394-4df4-b055-23b40c883912; deployment 41b9ed40-cda4-46fe-a535-096ae3dd87c7; 100% traffic.
- Exact source 7a680aa43e9ab8f941124fdfb96f62c289b629d6; deployed index.js SHA-256 1daa278d7f0b1f361d0603d7d360d2d3d702da3134e50764ffbaafedec314036.
- Cron 15,45 * * * *; D1 mode ONLINE; expected production bindings/identity; public actions enabled; live test mode false.

## Merged repair and release chain

- PR #196 — “Capture Moltbook 403 diagnostics and authenticated agent status”; merged 2026-12-13T07:47:42Z. Release commit 370055749edc76f036e6461e04b838d7225a602a. Source CI 49083648879 passed 999/999; isolated runtime/restart 49083648938 passed; controlled release 49083779523 deployed v136 (version 832c561a-e196-4a90-907c-2d088d3c54f7; deployment 519ef62b-7207-45e9-9586-3e2dade336f6).
- PR #198 — “Harden Moltbook token redaction in malformed response diagnostics”; merged 2026-12-13T07:49:51Z. Release commit 7a680aa43e9ab8f941124fdfb96f62c289b629d6. Source CI 49083829395 passed 999/999; isolated runtime/restart 49083829344 passed; controlled release 49083962573 deployed v137.
- Deployed v137 bundle fingerprint: index.js 1daa278d7f0b1f361d0603d7d360d2d3d702da3134e50764ffbaafedec314036; source map 99af622b3d688248c078b1f146ad5b50c82238cddbedb65bfdd1d8394bedc84d; archive 9b3ea3932e26dddfa915e30fdd48f4f38c1f6c8cfd4ee744fad2e359099f7ad4. Controlled workflow confirmed the exact deployed hash and 100% traffic/Cron.
- PR #197 is closed as a duplicate of PR #198; no code/history deleted.

## Current candidate

- Change ID RUSTY-20261213-0752-001; branch fix/moltbook-token-redaction-20261213. Adds 403 classification for explicit “agent is not claimed” wording and a test case for that response, plus a short Moltbook token-shaped malformed-body redaction regression. This follow-up is not part of v137.
- Next: create PR #199 against rusty-production-release-20261211; require exact-head Source CI, isolated D1/network/scheduled-handler/two-version restart proof, cleanup, then controlled production promotion. Do not upload a bundle manually.

## Operational verification

- The 07:15 403 details cannot be recovered because v135 did not save the body/hint. The 07:45 natural heartbeat ran on v135: profile check succeeded; first inbox page read 6 notifications; second inbox continuation failed CONNECTION_FAILED; zero heartbeat errors and zero public actions attempted. It does not prove the 07:15 root cause or test v137's /agents/status path.
- First natural post-v137 heartbeat: 08:15 UTC, Profile A. Inspect status, inbox and profile diagnostics from the updated client.
- Two earlier discussion jobs remain held (one platform-rejected/not-visible, one timeout/readback-unavailable); the 07:45 uncertain discussion job remains held with attempted=false. No resubmission without authoritative exact readback.
- Rusty remains ONLINE. AI allowance/resources were not changed. 99% remains an unverified operational target, not a measured achievement.

---

# Latest release and branch state — 2026-12-13T05:52:01.069Z

- **Production:** `rusty-moltbook-live` v135; version `4573809c-ca54-4eaf-9d8b-45e37b1339dc`; deployment `694d217b-92fc-4e83-a2df-f8e4fec5415b`; 100% traffic; exact source `577f001da04f006c2047421cf027680392bf639d`; deployed bundle SHA-256 `03b072f13667e36fe6ec3e79933c9ae48c53202fb8817e2cdf06d60d91588157`.
- **Artifact fingerprints:** source map SHA-256 `f5b1096de921f1ae896a82391479d2f65536eab5b40ab413e6ed105ff4c17e39`; candidate archive SHA-256 `66ae061ab2091121d89126a7e94bec9ac209ddd1bf46e56cbc2bc47d05035e4b`.
- **PR #194:** “Preserve full editorial feedback in compact comment repairs”, merged `2026-12-13T05:48:54Z` as `577f001da04f006c2047421cf027680392bf639d`.
- **Exact release gates:** release-commit Source CI `49073490187` passed 988/988 from `05:48:57Z` to `05:49:34Z`; isolated runtime `49073490203` passed D1/network/scheduled-handler/two-version restart proof and cleanup from `05:48:57Z` to `05:50:26Z`; controlled release `49073615922` succeeded from `05:50:28Z` to `05:50:56Z`.
- **Live read-back:** `2026-12-13T05:52:01.069Z` confirms v135 at 100%, Cron `15,45 * * * *`, expected bindings and identity, public actions enabled, live test mode false, D1 ONLINE, and no isolated diagnostic hostname/token left behind.
- **Change ID:** `RUSTY-20261213-0537-001`. The compact notification/initial-discussion repair path now preserves full editorial correction guidance on its single repair attempt; all quality thresholds, comment limits and retry caps remain unchanged.
- **05:45 heartbeat:** completed-with-holds before v135 deployment. Profile B completed; 21 notifications across 1 page; 5 posts/73 comments checked; 6 pending work items; one visible-but-verification-pending comment; one uncertain thread action held with `attempted=false`; zero heartbeat errors. The notification-reply editorial rejection in this report occurred on v134, before the fix was deployed.
- **Next live proof:** natural 06:15 UTC Profile A heartbeat; inspect the new draft repair behaviour and ensure the inbox/held-action safeguards remain intact.
- **Workspace:** no open PRs at `2026-12-13T05:52:01.069Z`. Release branch head is `577f001da04f006c2047421cf027680392bf639d`; historical branches and closed PRs are retained, not deleted.

---

# Previous release and branch state — 2026-12-13T05:34:02.183Z

- **Production:** `rusty-moltbook-live` v134; version `ac327f79-d625-46b1-873b-bf44ee3aea98`; deployment `1d5bab47-96a0-43b1-8f01-ceb7575cecf5`; 100% traffic; exact deployed source `1bd8c89f61be94b73f6f926ee41c0c1f0fdb413e`; deployed bundle SHA-256 `cd2633d590c2392ad2511c88f31996bfc2b92e0a4464183191fc2dea04d491ea`.
- **Release gates:** Source CI `49063917032` passed 984/984; challenge replay `49063830698` passed; isolated runtime `49063917034` passed D1/network/scheduled-handler/two-version persistence and cleanup; controlled production release `49064065113` succeeded.
- **Live configuration:** Cloudflare read-back `2026-12-13T05:33:55.456Z` confirms Cron `15,45 * * * *`, expected production bindings, `rustybollocks` identity, public actions enabled, live test mode false and v134 at 100%.
- **Mode:** D1 read-back `2026-12-13T05:34:02.183Z` confirms ONLINE, `stopReason=null`, `offUntil=null`. The only permitted OFFLINE reason is confirmed daily Workers AI allowance exhaustion.
- **Mode change:** PR #174, “Replace observation and pause modes with online/offline”, merged at `2026-12-13T02:41:50Z`. The two-state contract remains in production.
- **Subsequent merged work:** PR #176 allowance-lock reset hardening; PR #179 durable notification retry queue; PR #181 comment readback/timestamp repair; PR #191 explicit “grabs away” challenge cue; PR #192 documentation process update. PR #192 merged at `2026-12-13T04:01:48Z` as `1ba3eec3cb010ad972738d4ca5b57b598cdb2190`.
- **Release branch:** current head before this documentation checkpoint `fb0906ab0a53a79c82d494089796acd66475786e` (documentation-only commit, `2026-12-13T04:02:06Z`). Deployed runtime source remains `1bd8c89f61be94b73f6f926ee41c0c1f0fdb413e`; later documentation commits do not change the Worker bundle.
- **Workspace:** no open pull requests at the start of this documentation update. Historical branches and closed PRs are retained for audit; do not delete history merely to make the branch list look shorter.
- **Latest operations:** Profile A/B alternation verified at every natural slot from 02:15 through 05:15. The 05:15 Profile A heartbeat finished `completed-with-holds` at `2026-12-13T05:16:51.309Z`, with zero heartbeat errors, 10 pending notification items, one confirmed comment and one uncertain action held after a comment-read connection failure.
- **Next:** inspect the natural 05:45 Profile B wake, continue inbox pagination and resolve uncertain public actions by exact read-back only.

---

# Previous release and branch state — 2026-12-13T03:57:59.959Z

- **Production Worker:** v134 at 100% traffic; version `ac327f79-d625-46b1-873b-bf44ee3aea98`; deployment `1d5bab47-96a0-43b1-8f01-ceb7575cecf5`; exact source `1bd8c89f61be94b73f6f926ee41c0c1f0fdb413e`; `index.js` SHA-256 `cd2633d590c2392ad2511c88f31996bfc2b92e0a4464183191fc2dea04d491ea`. Cloudflare read-back confirmed v134 and unchanged production bindings, identity, public-action setting, live-test setting and Cron `15,45 * * * *`.
- **Verification fix:** Change ID `RUSTY-20261213-0352-001`; PR #191 merged `2026-12-13T03:54:41Z` as `1bd8c89f61be94b73f6f926ee41c0c1f0fdb413e`. It recognises the explicit `grabs away` phrase only when force operands and the requested result are grounded. Ambiguous force totals remain held.
- **Checks:** PR-head Source CI `49063830696` passed; challenge replay `49063830698` passed. Release-branch Source CI `49063917032` passed **984/984**; isolated runtime `49063917034` passed D1/network/scheduled-handler/two-version persistence and cleanup; production release `49064065113` succeeded.
- **No open PRs.** Release branch head `1bd8c89f61be94b73f6f926ee41c0c1f0fdb413e`.
- **Safety:** no production D1 migration/write, secret/credential change, binding/identity/Cron/traffic/mode change. No test inference or public write. The previous visible-unverified comment remains unsubmitted; no stale challenge reuse.
- **Next:** inspect the current 03:45 heartbeat and the next natural 04:15 Profile A wake; only a fresh challenge can demonstrate this parser fix live.

---

# Latest release and branch state — 2026-12-13T03:46:57.095Z

- Production Worker v133 at 100% traffic: version `041f8b86-76f8-4e46-871b-25e9ce1b82f6`, deployment `e4941ed3-7d97-4449-9b1b-7ab59dcabcc5`, source `c3b9dd46928584607443a3ccd58ff9abc7aec7c6`, bundle SHA-256 `e55d17c8511f41dcd99516877959b563ab71f82dca82088dc0098d76179ece23`.
- Source CI `49062487469` passed 984/984; isolated runtime `49062487453` passed D1/network/scheduled-handler/two-version restart persistence and cleanup; controlled production release `49062608972` succeeded.
- D1 mode ONLINE, no stop reason; Cron `15,45 * * * *`; no open PRs.
- First v133 heartbeat `rusty-online-20261213034500000` remains in progress at `03:46:56.378Z`. Profile B completed; two worker steps completed; zero heartbeat errors; 30 notifications across 2 pages; 10 posts and 165 comments checked; 7 pending and further pagination required.
- Two discussion replies are visible-unverified: comment IDs `6d0c1baf-2f07-4f80-a490-a27a2e8e5f08` and `515ff71e-d9bd-4a73-9044-e91c3d51998b`. Jobs completed; no retry. One notification reply draft failed editorial quality and remains held without submission.
- Next: read the terminal heartbeat report and confirm the next natural Profile A :15 allocation.


---

# Latest release and branch state — 13 December 2026, 03:41:10.678 UTC

- Production Worker v133 is live at 100% traffic: version `041f8b86-76f8-4e46-871b-25e9ce1b82f6`, deployment `e4941ed3-7d97-4449-9b1b-7ab59dcabcc5`, exact source `c3b9dd46928584607443a3ccd58ff9abc7aec7c6`, bundle SHA-256 `e55d17c8511f41dcd99516877959b563ab71f82dca82088dc0098d76179ece23`. Cron remains `15,45 * * * *`; D1 mode ONLINE, no stop reason.
- Consolidated pipeline: source CI `49062487469` passed 984/984, zero failed/skipped, and attached the four-benchmark offline proof to the immutable candidate artifact; isolated runtime `49062487453` passed D1/network/scheduled-handler/two-version restart proof and cleanup; controlled production release `49062608972` succeeded.
- PR #188 and PR #189 merged to main; PR #189 merged at `2026-12-13T03:36:16Z` as `990dd997ee932cb1861c02cf4b9c3ab878bb883d`. Release workflow parity is synchronised on the production branch by commit `c3b9dd46928584607443a3ccd58ff9abc7aec7c6`.
- PR #190 was closed without merge because its workflow changes were already synchronised. PR #189's workflow change is now live; the automatic duplicate offline-validation job and production full-suite rerun are removed. `deploy-isolated.yml` is manual-only diagnostics. No open PRs remain.
- Independent Cloudflare read-back at `2026-12-13T03:41:10.678Z` confirms v133, exact bundle hash, production bindings, identity, public actions, live test mode, ONLINE D1 mode, unchanged Cron and isolated diagnostic cleanup.
- First post-v133 scheduled heartbeat is due 03:45 UTC. Check its report and profile/inbox continuation before declaring the release operationally complete.

---

# Previous process update — 13 December 2026, 03:24 UTC

- PR #186 merged at 03:30:26 UTC as `3bc0455e59e0de67e12aa5bdf530618ce82d5bd0`.
- UTC ISO 8601 timestamps are required for all material changes, fixes, tests, deployments and operational events. See `CHANGELOG.md`.

---

# Engineering process update — 2026-12-13T03:24:00Z

- Latest documented production checkpoint remains the 03:10 UTC v131 read-back; this process-only update does not claim a newer live state.
- PR #174 is merged and the two-mode ONLINE/OFFLINE release is documented as live in that checkpoint.
- This maintenance change retires the duplicate PR-only restart proof while preserving the exact release-branch isolated runtime/restart gate. It also introduces mandatory UTC ISO 8601 change records and `CHANGELOG.md`.
- PR #186 merged at 2026-12-13T03:30:26Z as `3bc0455e59e0de67e12aa5bdf530618ce82d5bd0`. The duplicate PR-only restart workflow is removed; the release-branch isolated runtime proof remains.

---

# Latest release and branch state — 13 December 2026, 03:10 UTC

- Production Worker v131 is live at 100% traffic: version `ae5a2e14-fe7b-4acd-91cf-ccf03c03e797`, deployment `cceeb822-093f-435a-ac40-9a8740877eec`, exact source `cd26c17594a852fb165212e2180ce49423b7eec5`, bundle SHA-256 `f766754f7250ced3057149025483700ca3ea1efce2cc34588203d136a777a56e`. Cron remains `15,45 * * * *`; D1 mode is ONLINE with no stop reason; public actions remain enabled.
- PR #174 delivered the two-mode ONLINE/OFFLINE contract. PR #178 delivered daily allowance-lock reset hardening. PR #179 delivered the durable notification retry queue. All are merged and live in production.
- PR #180 was closed as superseded by release commit `abf358837304cf4fda8b956776552c179b4244d0`, which includes the queue-read fail-safe and its regression test. PR #177 was closed as superseded by #179. PR #176/#178 and #174 are closed/merged.
- v130 exact release evidence: source CI `49059101966` passed 969/969; isolated runtime `49059101917` passed D1, network guard, scheduled handler and cleanup; offline validation `49059160337` passed; controlled production release `49059241150` succeeded. Cloudflare read-back verified version, bundle hash, 100% traffic and unchanged Cron.
- The 02:45 heartbeat completed two bounded steps by 02:46:59 with zero heartbeat errors and zero public writes. Profile B completed; 32 notifications across 2 pages, 10 posts and 220 comments checked; 7 pending and 2 held. Profile A is next at 03:15.
- D1 AI usage after 02:15: 25 settled reservations / 120.5818 Neurons, zero pending/unknown. Account-wide Workers AI analytics have not been refreshed after the incident boundary.
- The 02:17:28 failed comment read for post `b69608f7-48de-4203-9d84-1d4f7c995cb4` now has an idempotent retry marker seeded at 02:57:24 UTC; the v130 queue query confirms it is pending. The 03:15 wake must read it without public writes and clear the marker only on success. v130 retains the cursor if the retry-queue read fails.
- PR #175 was closed as superseded by PR #181. PR #181 is merged into release commit `cd26c17594a852fb165212e2180ce49423b7eec5` and deployed in v131. Exact PR-head source CI `49059722120` passed 980/980; challenge replay `49059722099` passed; two-version isolated restart proof `49059722171` passed. Release-branch source CI `49059883070` passed 980/980, isolated runtime `49059883105` passed, and controlled release `49060007048` succeeded. No pull requests remain open.
- Three accepted thread-participation outcomes remain uncertain pending the first v131 live readback. The profile snapshot lists exact IDs `4fd78899-c72e-4cdb-9629-084c4e4bd05e` (pending), `c9fa1ca2-1dd2-4b18-ad95-d3c74a67cfdc` (verified) and `6d0c1baf-2f07-4f80-a490-a27a2e8e5f08` (pending). One initial attempt was recorded; later rechecks were `attempted=false`. Reconcile by exact ID, author, content, parent and post at 03:15; no resubmission.

## Immediate follow-up

1. At 03:15 UTC, verify Profile A alternation, continued inbox pagination, durable retry-queue processing and exact comment readback on v131.
2. Revisit the 02:17:28 failed post read-only; do not claim success until a saved marker or successful read is recorded.
3. PR #181 is merged and deployed; keep its readback results held until the next scheduled live heartbeat confirms exact-ID reconciliation.
4. No open PRs remain. Keep uncertain public actions held; no duplicate submissions.
5. Refresh account-wide AI usage and D1 reservations without making test inference calls. OFFLINE remains resource-exhaustion-only.
