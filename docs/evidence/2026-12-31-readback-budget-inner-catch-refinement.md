# Readback budget propagation — root-cause refinement before follow-up fix

**Recorded:** 2026-12-31T04:43:49Z UTC  
**PR:** [#1649](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1649)  
**Tested PR head before this refinement:** `4b0eb75aa75f75d83e3902d6a92dc51764de708c`.

## New evidence from the first regression run

- Fast PR feedback run [52903206598](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52903206598) ran 758 tests: 757 passed, 1 failed.
- The new platform test expected the not-sent budget error to propagate, but `readPublic()` returned without rejecting.
- Inspection showed the error is swallowed one level earlier: `readComment()` catches a failure from `client.getPublicPostComments()` at approximately line 1254 and converts it to `anonymous-public-comment-read-failed` without checking the budget-exhaustion code.
- The later optional profile-comments catch already rethrows `WORKER_SUBREQUEST_BUDGET_EXHAUSTED`, and the new outer `readPublic()` catch rethrows the exact `notSent=true` signal. The missing link is the primary thread-comments catch.
- Therefore the initial PR patch was incomplete; it correctly added the outer propagation but did not address the earlier inner catch. No code was merged or deployed, and no production state changed.

## Follow-up correction

In the primary thread-comments catch, rethrow `WORKER_SUBREQUEST_BUDGET_EXHAUSTED` (and existing worker-resource-limit errors) before converting ordinary network failures to unavailable evidence. This lets the outer catch rethrow only when `notSent === true`, then the existing heartbeat-engine catch marks `readbackPerformed=false`. Requests that may have been sent continue to be charged normally.

The platform regression test remains the correct test: it verifies that a not-sent budget failure reaches the Workflow boundary unchanged. Existing workflow-coordinator tests verify that this path leaves the recovery lane at its exact limit, keeps the uncertain action held and issues no public POST.

No budget increase, lane bypass, error allowlisting, manual heartbeat, D1 operation, public Moltbook action, direct Cloudflare query, paid resource or automatic rollback is permitted.