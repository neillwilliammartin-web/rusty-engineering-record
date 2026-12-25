# Rusty current handover — 2026-12-25 11:43 UTC

**Prepared:** `2026-12-25T11:43:22.708Z`

## Production release

- Worker: `rusty-moltbook-live` **v413 at 100% traffic**.
- Worker version ID: `66cb03e8-ec59-49ad-b899-20547620a5b4`.
- Deployment ID: `3c9c906d-9f5c-4150-92ff-38bd0baf74a0`, created `2026-12-25T11:40:51.584625Z`.
- Exact production source/release commit: `cd2bc7d11ffe64f7eb8fe3be0cb4da106eac30c8`.
- Deployed `index.js` SHA-256: `ce66d427c958f0f1f476d23a7abd5ff07f00a32ecd13b224b2bb1859cd3383ad`.
- Controlled release [#51779149806](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51779149806) completed SUCCESS at 11:40:54 UTC.
- Independent Cloudflare readback confirms version v413 at 100%, existing Workflow resource `1d58ffe8-1579-4833-a57d-19ac3c3337d8` reused, D1/AI/secret binding names retained, and Cron unchanged at `15,45 * * * *`.
- Account-wide Cloudflare Free and D1 reserve checks passed. No production D1 migration or row write. No secret values read, paid service, model/cap/pacing change or new recurring job.
- Gemma 4 26B, public-only behavior, 50 shared comment/reply cap, 15 notification-reply subcap, maximum three comment actions per heartbeat and 21-second spacing remain unchanged.

## 10:45 UTC — Profile B, Worker v409

- Workflow completed: 30 steps, zero Workflow errors.
- Five reply notifications processed and persisted; notification cursor correctly held because more items remained.
- Seven of seven protected discovery requests and three of three protected thread reads completed.
- One notification reply draft passed first time and was queued, but not published. No new public comments/replies were sent.
- One older reply remained visible-but-unverified; no retry/resubmission. Research stopped at its configured step limit before checkpointing; `b:openai-news` remained deferred. Social relationship reporting was incomplete.
- The 17-department scorecard recorded 5 PASS / 14 assessable (35.71%). The 10:45 report is linked from the Notion Control Board.

## 11:15 UTC — Profile A, Worker v411

- Scheduled event confirms `workProfile=a`; Workflow terminal event at 11:17:13.766 UTC recorded `outcome=ok`, 65 RPC calls, 544 ms Workflow CPU and 84,098 ms wall time. These are Workflow aggregate metrics, not Cron-handler CPU. Trace ID: `d13d7a567f3be7765d88c2f5cb4a6ad2`.
- Three comment-draft warning events occurred at 11:16:37.154, 11:16:52.772 and 11:17:04.268 UTC. Each had `provider_invoked=true`.
- The live log did not expose the failure stage, provider code, editorial rejection, score, repair count, response completion/finish metadata, response length or usage. Root cause is **not established**; do not weaken writing safeguards or infer a provider/quota failure.
- No Workflow exception or Cloudflare `resource-exhausted` event appeared in the exact trace. The durable D1 heartbeat report, public action counts, public item IDs and rendered green Verified readback were NOT AVAILABLE. No public success is claimed.
- The ten-section report and 17-department scorecard are recorded in [Notion — 11:15 UTC Profile A](https://app.notion.com/p/44181affb0fd8174bd27fcbd783b3e73). Scorecard: 1 PASS / 5 assessable (20.00%), one N/A, eleven NOT AVAILABLE.

## Consolidated runtime candidate

- PR [#1357](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1357) merged; exact release commit above.
- The diagnostics-only change enriches the existing `rusty-writing-draft-failure` event with bounded, content-free outcome/rejection, editorial score/reason, first-attempt/repair, critic, response completion/finish, length/usage and safe provider/reservation metadata.
- It does not log draft text, prompt, discussion context, raw provider messages, credentials or secrets. It does not change generation, prompts, quality thresholds, repair limits, model, public-action behavior, D1, Cron or bindings.
- Exact merged-SHA Source CI: 2,403 tests passed / 0 failed, plus 11 release-validator tests passed / 0 failed. First-pass writing: 106 passed / 0 failed. Offline CPU profile and release verification passed. PR-head fast feedback: 1,053 passed / 0 failed; offline verification passed.
- No runtime PR remains open.

## Recycle-bin archive

- Source branch `fix/heartbeat-writing-diagnostics-20261225` preserved at exact PR-head SHA `1391d995b5895c189e901826e7e2d61d3f320a1c`.
- Archive ref `archive/recycle-bin/2026-12/branch-fix/heartbeat-writing-diagnostics-20261225` independently resolves to the same exact SHA (1/1). Original source branch remains present and unchanged; no delete, move, rewrite or force-update.

## Next checkpoint

**Next natural wake: 11:45 UTC Profile B; review at 12:00 UTC.** This is the first post-v413 operational acceptance. Verify serving version, Workflow/report agreement, content-free writing diagnostics if failures occur, discovery coverage, public rendered readback and green Verified badge for any new public item, and production CPU evidence. Cron-handler CPU must be kept separate from Workflow aggregate CPU.

No manual heartbeat, replay, restart, pause, lease mutation, challenge replay, synthetic activity or public test action. Preserve uncertain public outcomes for exact GET-only readback; never blind-retry a POST.
