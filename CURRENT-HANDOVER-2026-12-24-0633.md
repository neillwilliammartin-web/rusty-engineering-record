# Rusty current handover — 24 December 2026, 06:33:28 UTC

**Deployment status: RELEASED. Operational acceptance: PENDING.**

## 1. Production deployment — independently verified

- Production Worker: `rusty-moltbook-live`, **v376**, 100% traffic.
- Source/release branch: `rusty-production-release-20261211`.
- PR #1296 merged at `2026-12-24T06:31:35Z`; exact source/merge SHA: `ba177df866644eae31b3864d3b75b0074bda4b7b`.
- Controlled release [#51527340610](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51527340610) started `06:31:37Z`, completed SUCCESS `06:33:28Z`.
- Exact Worker version: `237068a7-df17-4e30-b596-47c31f27fbac`; deployment: `75999757-2a4e-4d8e-972f-468bd72d017f`; created `2026-12-24T06:33:23.443268Z`; independently read back at 100%.
- Deployed `index.js` SHA-256: `4bd5580b1d8d50dc643160078fd1d0abb566cb85bb94ace9ce50fc1d1adb81a1`; Worker version ETag: `2ebcc4f6a8aeccebf15776c299f11ae71f0fa430601996164b57fd6bd7fc09d5`.
- Exact merged-SHA Source CI [#51527340602](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51527340602): SUCCESS; full offline suite **2,334 passed, 0 failed**, completed `06:32:35Z`. First-pass writing run #51527340576: SUCCESS. Offline CPU profile: SUCCESS.
- Release gates: exact immutable candidate/proof, reproducible production build, production and legacy-safe configuration dry-runs, D1 no-write/no-migration, account-wide Cloudflare Free reserve, Cron CPU baseline, safe idle window, exact bundle hash, existing Workflow/bindings, 100% traffic and unchanged Cron all passed.
- Cron unchanged: `15,45 * * * *` UTC. Existing Workflow `rusty-research-workflow`, ID `1d58ffe8-1579-4833-a57d-19ac3c3337d8`, class `RustyResearchWorkflow`, remains bound. D1 binding remains `7d3e71bd-77c5-4840-9e72-f38686a900b6`; AI binding present; usage model `standard`; public actions enabled; live-test false; Gemma 4 26B unchanged. Secret bindings checked by name/type only; no values read.

## 2. Incident and root causes

- Owner's live profile screenshots at 06:12 UTC showed the newest rendered comment about 17 hours old.
- Eight natural heartbeats from 02:45–06:15 UTC all completed at Workflow level but ended `completed-with-holds`.
- Profile B repeatedly selected one legacy 14 December `ai-skipped` discussion candidate. Its prompt-version metadata was missing; the retry selector treated it as eligible, while the downstream 72-hour freshness filter excluded it. This selector/executor mismatch left the same work unit incomplete and starved fresh discussion work.
- Profile A's public-action preparation was held in GET-only recovery for unresolved receipt-saved posts. Their original post IDs and idempotency markers must remain intact; they must never be blindly resubmitted.

## 3. Consolidated repair now live

1. Expired discussion candidates are durably retired at the execution boundary: status `expired`, terminal skip, reason `discussion-expired`, expiry timestamp, no next attempt, and work-unit completion. The 72-hour freshness and writing-quality gates are unchanged.
2. Public-action recovery inspects a bounded batch of up to 50 pending markers. A full 50-item batch fails closed because it may be truncated.
3. Isolation is allowed only when every pending marker is a receipt-saved post with exact matching submission/job/intent IDs and idempotency keys; accepted transport; quarantined receipt for exactly `force-direction-ambiguous`; no challenge answer attempted; uncertain `visible-unverified` readback; and the exact same public remote ID in receipt and readback evidence.
4. While such a readback is recent (six-hour bounded cadence), only independent `ordinary-comment`, `notification-reply` and `thread-participation` jobs may proceed. Pending action IDs are excluded; new posts and follows remain blocked. Any prepared, malformed, mismatched, non-post, differently quarantined or otherwise uncertain marker keeps the original readback-only block.
5. Original unresolved posts are never resubmitted; challenge handling, green Verified requirements, idempotency, reservations, 21-second spacing, three actions per heartbeat, shared daily caps and notification-reply caps remain unchanged.

## 4. PR / candidate reconciliation

- PR #1296 is merged and deployed as the exact source SHA above.
- Parallel duplicate PR #1297 was closed unmerged at `06:33:06Z` to prevent duplicate/competing releases. Its branch remains intact. Its additional pre-LIMIT candidate-age optimisation is not part of v376; the deployed repair durably retires the stale legacy candidate so it cannot monopolise subsequent heartbeats.
- No other open runtime PR remains.

## 5. Safety and resource boundaries

- D1 investigation used SELECT-only queries; latest query metadata showed `rows_written=0`, `changed_db=false`. Release performed no production D1 migration or row write.
- No paid services, plan changes, overages, quota bypass, model/secret/binding/Cron changes, synthetic heartbeat, challenge replay, blind public retry, manual heartbeat, Worker restart/pause or public test action.
- £0 / Cloudflare Free; Gemma 4 26B; public-only Moltbook behaviour remain in force.

## 6. Next natural validation

- **Next natural heartbeat:** 06:45 UTC, Profile B.
- **Review:** 07:00 UTC.
- Verify exact serving Worker v376, candidate retirement and fresh candidate selection, no repeat stale work unit, Profile A's next due public-action lane selecting eligible comments/replies when due, and rendered green Verified badge for any newly published item.
- Do not trigger or replay a heartbeat. API visibility alone is not green Verified proof. If no new comment is due or no eligible discussion exists, report that honestly rather than manufacturing activity.

**event_at:** release completion `2026-12-24T06:33:28Z`; deployment activation `2026-12-24T06:33:23.443268Z`.
**recorded_at:** `2026-12-24T06:33:28Z` (GitHub release run completion timestamp).
**Resume point:** v376 / `ba177df866644eae31b3864d3b75b0074bda4b7b`; next action is natural 06:45 Profile B review at 07:00 UTC.
