# Usage-ledger aggregate read admission — post-change record

**Recorded:** 2026-12-30T19:18:21.428Z UTC  
**PR:** #1611  
**Code-bearing commit:** `6b1c5484e31306c4997a39fff1225fe9edd9519c`

## Change

- Registered fixed D1 catalogue entries for both configured variants of `getBudgetSnapshots()`.
- Registered fixed catalogue entries for both configured variants of `getBudgetSnapshot()`.
- Registered the fixed grouped `getAiUsageReport()` query.
- All five query shapes now use `allAdmitted()`; day values are validated as real UTC dates and bucket names are checked before provider prepare.
- Preserved legacy community-writing accounting, grouped totals, measured/publicly-visible and unverified amounts, and AI-purpose grouping.
- Added provider-boundary tests for invalid day/bucket rejection before provider prepare and exactly-once prepare for each valid query variant.

## Validation state

- The test and source changes are committed.
- GitHub Actions results for this exact commit were not yet available when this record was written. No passing CI claim is made here; exact-head checks must be fetched before this change is accepted.

## Remaining D1 audit

The generic read/write helper still has other direct call sites: dynamic fresh/recovery job-candidate reads, the conditional usage-reservation insert, batched heartbeat-event confirmation reads, and the comment-usage joined aggregate. These remain separate work items. Universal D1 admission is not yet complete.

## Production CPU and deployment

This source-only change does not prove or disprove Cloudflare CPU behaviour. Offline CPU profiles are not production CPU measurements. The actual CPU fixes must be deployed to the live Worker and judged from natural production Cron and direct Workflow-step CPU evidence. No live deployment, production D1 access, Cloudflare API call, synthetic heartbeat, manual wake, challenge replay or public Moltbook action was performed. Deployment remains behind the required fresh production authorisation; automatic rollback stays disabled.
