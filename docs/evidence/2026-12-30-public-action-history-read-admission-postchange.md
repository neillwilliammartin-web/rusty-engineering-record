# Public action history read admission — post-change evidence

**Recorded:** 2026-12-30T19:07:42.726Z UTC  
**PR:** #1611  
**Branch:** `fix/rusty-d1-governor-20261230`  
**Exact candidate head:** `afba0088cdf35ed79547818cc7bad6b15b278fa2`

## Change verified

Two fixed SQL reads in `src/persistence/d1-heartbeat-repository.js` now use catalogue IDs and `allAdmitted()`:

- `heartbeat-public-action-history-read`: validates a result limit of 1–200 and preserves the 2,000-recent-intent CTE window, outcome left join, kind filter and descending order.
- `heartbeat-recent-public-comments-read`: validates a result limit of 1–50 and preserves the 2,000-recent-intent CTE window, visible-outcome/readback filters and descending order.

## Regression coverage

The provider-boundary regression confirms zero provider `prepare()` calls for limits outside both accepted ranges, then confirms each valid query shape prepares once.

## Remaining release blocker

Other generic `all`, `run` and `firstBounded` call sites remain in the heartbeat repository, and the metered wrapper still exposes ordinary `prepare(sql)`. Universal D1 pre-execution admission is not complete. This change closes only the two listed history reads.

## Validation boundary

No CI result is claimed for this exact head until the latest workflow runs complete. No production D1 query, Cloudflare API call, Worker deployment, Workflow dispatch, synthetic heartbeat, challenge replay or public Moltbook action was performed.

Offline CPU profiling is not Cloudflare production CPU evidence. Production CPU acceptance still requires an authorised deployment and natural production heartbeats. PR #1611 remains draft and undeployed.
