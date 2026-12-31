# Readback-recovery budget failure — pre-change audit

**Recorded:** 2026-12-31T04:43Z UTC  
**Release head:** `40615a164d5d3e04744e029c3a73cced23044aac`  
**Controlled release run:** [52902416794](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52902416794)

## Exact production evidence

The improved release verifier identified five unapproved retained natural Workflow failures. All report:

`RangeError: Workflow request-budget lane is exhausted: readback-recovery`

Exact instances:
- `rusty-online-20261231041500000` — Profile A, 04:15 UTC.
- `rusty-online-20261231014500000` — Profile B, 01:45 UTC.
- `rusty-online-20261230214500000` — Profile B, 21:45 UTC.
- `rusty-online-20261230184500000` — Profile B, 18:45 UTC.
- `rusty-online-20261230164500000` — Profile B, 16:45 UTC.

The diagnostics show no failed durable steps, a retained error after readback work, and no detail-fetch/verification error. All five use the same Workflow version. The controlled release stopped at preflight before any upload, staging, Workflow/Cron mutation or traffic promotion.

## Root-cause finding

Both recovery readback adapters deliberately rethrow hard Worker request-budget exhaustion from their inner fallback steps, but their outer catch blocks then swallow that same error and return an ordinary `available:false` result:

- `src/platform/moltbook-community-action-client.js`
- `src/platform/moltbook-heartbeat-platform.js`

The heartbeat recovery engine sets `readbackPerformed = true` before calling those adapters. It can only classify a blocked-before-send read as not performed when the exact `WORKER_SUBREQUEST_BUDGET_EXHAUSTED` error with `notSent:true` reaches its catch. Because the adapters swallow it, the Workflow coordinator sees `readbackPerformed:true` while the budget snapshot shows no new request. It then tries to charge a logical request on an already exhausted 8/8 lane and throws a second RangeError.

This matches the existing 2026-12-29 readback accounting record, but the remaining defect is at the two adapter outer catches, not a need to enlarge the lane.

## Decision

In recovery mode only, rethrow hard Worker subrequest-budget errors from the adapter outer catch. Preserve current safe unavailable-result handling for ordinary transport failures and for non-recovery readbacks. Let `reconcileUncertainPublicAction` classify an exact `notSent:true` rejection as not performed, keep the uncertain job held/deferred, and issue no POST or extra GET.

Keep the readback-recovery lane limit at exactly 8. Do not change request caps, retry counts, public-action rules or historical Workflow allowlists. Add focused adapter regressions and run exact-head CI.

## Trigger correction disposition

The marker-only owner PR #1643 has already merged and triggered the controlled release. The additional path-filter PR #1648 is therefore unnecessary and will be closed unmerged to preserve the repository's single-candidate rule. This does not undo the user's approval; it records that the approved trigger problem has already been solved by the established marker route.

No production state changed in this investigation.
