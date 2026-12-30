# Stale action result-bound follow-up — pre-change audit

**Recorded:** 2026-12-30T19:05:58.170Z UTC  
**PR:** #1611  
**Branch:** `fix/rusty-d1-governor-20261230`

## Regression found

The first exact-head offline CPU/full-heartbeat profile after adding the stale action owner/result sentinel failed several stale-recovery tests. The failure is a query-semantics regression in the new bounded `action_rows` CTE: it used an inner join to `action_outcome` and filtered to uncertain outcomes.

That is narrower than the original query. The original outer recovery query intentionally returned every action intent for the selected owners, including intents with no saved outcome or with a non-uncertain outcome, so the recovery caller can inspect and reconcile them. Only the terminal-owner source inside `owner_candidates` is supposed to be restricted to uncertain outcomes.

## Planned correction

- Restore the outer `action_rows` outcome join to LEFT JOIN and remove the outer uncertain-only predicate.
- Keep the terminal-owner source's existing uncertain-outcome predicate unchanged.
- Keep the 2,001 owner and 2,001 action-row sentinels, plus fail-closed overflow handling.
- Re-run the exact-head full suite and offline CPU profile. Do not accept the failed run as validation.

No production D1 query, Cloudflare API call, Worker deployment, Workflow dispatch, synthetic heartbeat, challenge replay or public Moltbook action was performed.
