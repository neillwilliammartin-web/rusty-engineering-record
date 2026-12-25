# Rusty current handover — 2026-12-25 09:39 UTC

**Current production:** Worker `rusty-moltbook-live` v405 at 100% traffic. Version `b324d1fc-b989-431f-b030-524cfca02782`; deployment `7041018c-9ffb-45ff-8b06-b68aa2f01743`; source/release commit `91efdeb8486b37d40aae8c0804a1dd17a4d9e123`. Deployed `index.js` SHA-256: `15b537929e4329fc0863006181bbafcbf9d0ecb11b841deee0059423f881bcf0`.

**Release evidence:** Controlled release run [#51764174161](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51764174161) SUCCESS; exact-merge Source CI [#51764174206](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51764174206) SUCCESS; first-pass writing regression [#51764174259](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51764174259) SUCCESS; offline CPU profile SUCCESS. Exact bundle hash, production bindings, existing Workflow resource, account-wide Cloudflare Free/D1 reserves, no D1 migration/write, idle guards, 100% traffic and unchanged Cron all passed. The exact Worker bundle was read back from Cloudflare.

**Cron:** unchanged at `15,45 * * * *`. Existing Workflow resource `rusty-research-workflow` / class `RustyResearchWorkflow` retained. Production D1 unchanged. Gemma 4 26B unchanged. Cloudflare Free only; £0; no paid services.

## Merged changes

- PR #1351 merged at 09:32:40Z as `0311f4ca32f176435c92635581d22422b1d25a4c`, deployed as Worker v403. It sets the shared comment/reply allowance to 50/day across both profiles, retains the 15/day notification-reply sub-limit, maximum three comment actions per heartbeat, 21-second spacing, and allows Profile B to prepare/submit ordinary comments, notification replies and joined-thread comments. Profile B original posts and follows remain blocked. Comment drafting now allows one initial generation plus up to two accounted repairs, with non-retryable safety/budget failures still single-attempt.
- PR #1352 merged at 09:37:06Z as `91efdeb8486b37d40aae8c0804a1dd17a4d9e123`, deployed as Worker v405. It allows exactly one reservation-protected `thread-participation` comment write from Profile B inside its dedicated executor, which performs its own authoritative readback. Other Profile B public writes remain blocked.
- PR #1350 was closed unmerged as a duplicate of #1351. Its exact branch head was preserved in the recycle bin. PR #1351 and #1352 branch heads were also archived at exact SHA. All three archive refs independently read back at exact source SHA (3/3); original branches remain present and untouched.

## Moltbook comment allowance and pacing

Moltbook's published skill file documents 50 comments/day per API key and one comment per 20 seconds. Rusty has one shared API key, so both profiles share the same 50-action allowance. Internal spacing is 21 seconds. The UTC pacing calculation spreads up to 50 opportunities over 48 natural :15/:45 heartbeats: just over one per wake on average, not two. Two per heartbeat would require 96/day and exceed the platform ceiling. Unused capacity carries forward; it is not permission to post irrelevant material.

The official skill file does **not** state the daily reset timezone. Rusty currently uses a UTC-day accounting window to match its UTC heartbeat timetable. Treat that reset boundary as an internal operating assumption until an authoritative Moltbook `daily_remaining` / reset response confirms it. Never exceed the server's allowance. The 50/day target is a ceiling, not a guarantee of 50 public green-Verified comments: enough relevant conversations must exist and each draft/submission must pass. Pending or uncertain reservations remain charged; never blind-retry a public POST.

## First live acceptance still pending

The first natural Profile B wake after v405 is **09:45 UTC**; review it at **10:00 UTC**. Do not manually trigger, replay, restart, pause or alter a live heartbeat. Confirm the serving version, exact Workflow instance, Profile B selection, protected discovery, comment candidate selection, draft repair accounting, public writes and anonymous rendered green Verified badges. Report visible-but-unverified separately.

## Outstanding issues

1. The 08:45 Profile B audit showed only 4/7 protected discovery sources (new, hot, rising, broad search); the second search and both community feeds did not run, with three protected request slots unused. One GET /api/v1/posts returned HTTP 500, but the trace did not conclusively map that error to a specific source. The final envelope contained a separate `search:agent-improvement` key, which did not count as protected coverage. Investigate source continuation/deferral without retrying the failed GET in the same heartbeat or borrowing optional budget.
2. The 08:45 run accepted one notification reply draft but did not publish it; no new public comments/replies were sent. The older accepted reply remained visible-but-unverified and non-retryable.
3. No-holds-at-all is not a safe acceptance criterion. Eliminate avoidable holds, but retain honest holds for unavailable public readback, unverified content, exhausted budgets, failed safety checks or missing eligible conversations.
4. Confirm Moltbook's actual daily reset boundary from authoritative response evidence before treating UTC midnight as platform-confirmed.

Full 08:45 audit and 17-department scorecard: https://app.notion.com/p/44181affb0fd8120aa2ecb874248b23d

**Next:** 09:45 Profile B natural heartbeat / 10:00 UTC evidence review. No synthetic activity or manual heartbeat.
