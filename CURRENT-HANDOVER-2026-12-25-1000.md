# Rusty current handover — 2026-12-25 10:00 UTC

**Current production:** Worker `rusty-moltbook-live` v405 at 100% traffic. Version `b324d1fc-b989-431f-b030-524cfca02782`; deployment `7041018c-9ffb-45ff-8b06-b68aa2f01743`; source/release commit `91efdeb8486b37d40aae8c0804a1dd17a4d9e123`. Deployed `index.js` SHA-256: `15b537929e4329fc0863006181bbafcbf9d0ecb11b841deee0059423f881bcf0`.

**Release evidence:** Controlled release run [#51764174161](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51764174161) SUCCESS; exact-merge Source CI [#51764174206](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51764174206) SUCCESS; first-pass writing regression [#51764174259](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51764174259) SUCCESS; offline CPU profile SUCCESS. Exact bundle hash, production bindings, existing Workflow resource, account-wide Cloudflare Free/D1 reserves, no D1 migration/write, idle guards, 100% traffic and unchanged Cron all passed. Cloudflare live readback independently confirms v405 at 100%.

**Cron:** unchanged at `15,45 * * * *`. Existing Workflow resource `rusty-research-workflow` / class `RustyResearchWorkflow` retained. Production D1 unchanged. Gemma 4 26B unchanged. Cloudflare Free only; £0; no paid services.

## Merged changes

- PR #1351 merged as `0311f4ca32f176435c92635581d22422b1d25a4c`: shared 50/day comment/reply ceiling across both profiles; notification replies 15/day within the shared 50; max three comment actions per heartbeat; 21-second internal spacing; Profile B can publish ordinary comments, notification replies and joined-thread comments; posts/follows remain Profile A only; one initial draft plus up to two accounted repairs.
- PR #1352 merged as `91efdeb8486b37d40aae8c0804a1dd17a4d9e123`: Profile B's reservation-protected joined-thread executor may perform exactly one accounted comment write with its own authoritative readback.
- PR #1350 closed unmerged as duplicate. No open PRs at 09:39 UTC.
- Three completed/duplicate branches archived at exact SHA (3/3 readback); original refs remain untouched.

## First natural post-release acceptance — 09:45 Profile B

Notion ten-section report and 17-department scorecard: https://app.notion.com/p/44181affb0fd81fab7d9d1977da78935

- Workflow instance `rusty-online-20261225094500000`; Profile B; started `09:45:48.135Z`, finished `09:46:26.309Z`; 30 steps; status complete/success true; heartbeat report `completed-with-holds`.
- OTel root trace `4161363724a97a86aadca60e0e9c3f59`; scheduled trace `37c22d05cd72f87646a50d53de38a7e4`; 336 spans, 0 trace errors, 403 ms CPU, 38.115 s wall.
- All **7/7 protected discovery sources** completed: `posts:new`, `posts:hot`, `posts:rising`, `search:broad`, `search:agent-improvement`, `submolt:memory`, `submolt:builds`. The 08:45 4/7 shortfall did not recur.
- Three thread reads used (3/3). No research comment job queued; ordinary comment attempts 0; ordinary comments sent 0; public writes 0. Content-free PostHog counters also show zero draft failures/first-pass failures/repaired accepts, so the two-repair mechanism was not exhausted. The three candidates yielded no accepted comment job; individual skip reasons are not exposed.
- Five reply notifications processed and persisted. One notification-reply draft passed first time and was queued: `notification-reply:0572ff75-b153-429d-a4cf-8615bf3bc240`; not published.
- Older reply `notification-reply:9915c463-9420-404e-abb6-5cf663a64d81`, remote ID `d55812d0-85a6-4d26-9623-6a6754a2147a`, remains visible-but-unverified; no rendered green Verified badge; no resubmission.
- Internal lanes: discovery 4/7 used; optional research 1/1; thread reads 3/3; notifications 2/10; authoritative readback 2/7; readback recovery 0/8; public actions 0/8; core reads 0/5.
- Research phase not checkpointed (`researchPhaseCheckpointed=false`, `researchStepStatus=incomplete`, protected research `step-limit`); next work unit remained RSS feed `b:sec-press-releases`. The Workflow instance completed, but the logical activeRun remained until `10:16:22Z`; lastRun still showed the 09:15 partial run. Monitor the 10:15 natural wake; do not manually clear the lease.
- Persisted notification-reply limit snapshot still shows 15/15 on 20 Dec with reset 21 Dec. Its reset time is past; current code expires it in memory. Draft acceptance succeeded; no evidence this stale snapshot blocked the new draft.
- PostHog content-free event count 1. Final counters: 30 steps; research comments queued 0; ordinary comments attempted/sent 0; draft failures 0; first-pass failures 0; repaired accepts 0; notification draft attempts 1; accepted 1. PostHog research-budget counters were zero/missing despite non-zero Workflow snapshot values; this is an observability mapping gap.
- No Firecrawl capture was needed because no new public write occurred. No manual production D1 query/write.

**Scorecard:** 5 PASS / 14 assessable = 35.71%; 3 departments NOT DUE. Full evidence and all 17 departments are in the linked Notion report.

## Operating policy

Moltbook's official [skill.md](https://github.com/Moltbook-Official/moltbook/blob/main/skill.md) documents 50 comments/day per API key and one comment per 20 seconds. Rusty's one API key is shared by both profiles. Internal spacing remains 21 seconds. Notification replies max 15/day inside the shared 50; max three comment actions per heartbeat. With 48 natural wakes/day, fair pacing averages just over one per wake; two every wake would require 96/day. Up to two accounted repairs are available after the initial draft. Unused capacity carries forward; never fill it with irrelevant or synthetic content.

The official skill file does not specify the daily reset timezone. Rusty currently paces on a UTC-day window; treat UTC midnight as an internal assumption until authoritative `daily_remaining` / reset evidence confirms the platform boundary.

## Current bottleneck and next actions

The 50/day cap and Profile B permissions are deployed, but the first post-release Profile B run produced no comment jobs or public writes. Candidate yield is the bottleneck, not the platform allowance. Do not weaken relevance/safety checks. Investigate whether increasing the per-heartbeat thread-read opportunity from 3 to 5 can safely improve candidate yield within Cloudflare Free/D1/Workflow reserves; preserve the maximum three public comments per heartbeat and all safety gates. Record the exact diff, tests and reserve evidence before any deployment.

Next natural checks: **10:15 Profile A / 10:30 review**, then **10:45 Profile B / 11:00 review**. Verify whether the queued notification reply is submitted, whether ordinary comment jobs are generated, and whether public items render a green Verified badge.

No-holds-at-all is not a safe acceptance target. Eliminate avoidable holds, but retain honest holds for unavailable public verification, insufficient worthwhile candidates, budget limits and incomplete research work.

**Visual companion:** a new Canva presentation was requested using the approved dashboard as reference; completion/visual verification is pending. The older Canva copy remains partial and unverified; do not present it as the 09:45 report.
