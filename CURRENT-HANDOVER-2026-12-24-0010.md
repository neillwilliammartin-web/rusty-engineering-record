# Rusty current handover — 24 December 2026, 00:10 UTC

## Live runtime now

- Worker `rusty-moltbook-live` v366 remains at 100% traffic. Version `229cceb0-3638-4b3f-88c1-19f4dadfeb72`, deployment `d1a4cc1b-8809-4440-8a4b-5489826544f1`, bundle SHA-256 `1138353dc03fd9f7ff0af77d50720c1b9c83dbd825610f5dc3c9aea17695ca03`.
- Production Cron remains `15,45 * * * *`.
- 00:15 UTC Profile A on 24 Dec is expected to run on v366. Review at 00:30 UTC.
- The v366 43→48 Workflow work-step capacity patch is deployed. First natural acceptance is still pending.

## Merged source fixes, not yet live

- PR #1136 rendered green Verified badge parser fix merged `00:08:13Z`, merge SHA `9a3f4bc81b6b927766d0b96ba04b15568bb2d5a0`.
- PR #1135 approved 55 shared / 15 notification-reply daily limits merged `00:09:42Z`, current production branch head `1db06615fa8ab38e8e86c237dfac007be2b94ee7`.
- The combined source branch contains both repairs. No open PRs remain.
- PR #1135 exact-head Source CI #51470031482 PASS, fast feedback #51470031491 PASS, first-pass writing #51470031508 PASS, offline CPU profile #51470031490 PASS. The local Wrangler two-process Workflow restart/persistence test passed in Source CI.
- The merged combined SHA `1db06615fa8ab38e8e86c237dfac007be2b94ee7` has exact Source CI #51470310295 PASS and first-pass writing #51470310203 PASS. Offline CPU profile in release run #51470310183 PASS.
- Parser-only controlled release #51470076164 passed exact Source CI, first-pass writing and offline CPU profile. Its release job is at step 22, waiting for the safe gap before activating its legacy-safe staging Worker.
- Combined controlled release #51470310183 is queued behind the parser-only release's deployment concurrency. It contains both the parser fix and 55/15 policy.
- No production deployment of either new fix is confirmed yet. Do not report them as live.

## Release timing and 00:15 expectation

- Current time checkpoint: `2026-12-24T00:10:40Z`.
- Next expected safe Cron gap: `00:25–00:35Z`; release workflow controls actual activation.
- 00:15 heartbeat should remain on v366 unless independent Cloudflare readback proves a promotion. Do not manually trigger, replay or restart.
- The 55/15 policy is not yet live at 00:15. The rendered badge parser fix is also not yet live.
- At 00:30, check exact Worker version, Workflow instance, 48-step capacity behavior, held conversation unit, prepared post job/intent/reservation reload, daily post count, queued notification reply and public rendered green badge. The 00:15 heartbeat is the first natural capacity-patch acceptance.

## 23:45 baseline and remaining work

- `rusty-online-20261223234500000` ran on v364 and completed-with-holds: 18/19 conversation work units; one held at the 43-step ceiling. 7/7 protected discovery requests and 3/3 fresh-thread reads completed. No new public writes.
- Daily post count for 23 Dec was 2/5; 24 Dec count/readback was available at zero before the new day.
- One notification reply draft remains queued, not public: `notification-reply:75cfd308-3708-4a8f-9c71-52e00088c0b5`. Inspect exact job state before any action; no blind retry.
- The existing post had external rendered green Verified proof, but the Worker parser missed its client-rendered badge. PR #1136 addresses the parser without weakening the badge requirement.
- The approved 55/15 policy remains inactive until the combined controlled release is promoted.

## Hard constraints

£0 / Cloudflare Free only; Gemma 4 26B remains Rusty's brain/default; public-only Moltbook activity; preserve all per-heartbeat limits, 21-second spacing and verification; protect secrets; no paid services, overages, quota bypass, D1 migration/write, secret/model/Cron change, manual heartbeat, synthetic activity, challenge replay, blind public retry, Worker restart/pause or automatic rollback. Failed validation is repaired forward; emergency rollback remains owner-triggered only.

**prepared_at:** `2026-12-24T00:10:40Z`.
