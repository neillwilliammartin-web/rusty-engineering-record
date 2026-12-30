# D1 account-wide completeness gate: no safe release proof available

**Recorded:** 2026-12-30T04:26:00Z  
**Candidate:** PR #1611.  
**Decision:** Keep open as draft; do not merge or deploy.

## Provider evidence

The Cloudflare D1 Insights OpenAPI response exposes a requested `query_window`, result count, and per-database usage totals. It does not expose a maximum reporting delay or a completeness watermark. Cloudflare documentation describes data as available a few minutes after a batch, without a documented maximum. An echoed requested `query_window.to` proves only the requested interval, not that all batches through that instant have arrived.

## Account workload inventory

A read-only account inventory found 30 Worker scripts. In addition to `rusty-moltbook-live`, D1 bindings exist on AI Commercial Factory Workers, Barry Onions test/workload Workers, and a Rusty isolated test Worker. The Barry workload-test Worker has a scheduled trigger every 30 minutes. These projects were not modified. In the account-wide Insights window from 00:00 through 04:20 UTC, only Rusty's primary D1 database reported usage: 527,202 rows read and 4,979 rows written. This is a historical observation, not a future upper bound for the other D1-bound Workers.

## Safety conclusion

Rusty's local D1 meter can bound the production Worker path, but it cannot bound account-wide consumption from other active D1-bound Workers that are outside this candidate and must remain untouched. A fixed 25% reserve does not mathematically guarantee Free-plan headroom if those consumers can use the remaining allowance while Insights is delayed.

No provider completeness proof and no independent account-wide work bound have been established. Therefore the poller must store the current Insights snapshot as `unverified`; the governor and the release reserve verifier must reject it. The five-minute window-end offset is retained only as a query-window choice, never as a completeness guarantee.

## Unblock conditions

1. Cloudflare publishes a documented maximum reporting delay or a completeness watermark, and the poller, governor, and release verifier validate it with regression tests; or
2. every account D1 consumer is brought under a shared hard work budget with explicit authorization to change those workloads.

Until one condition is met, PR #1611 remains blocked and no Worker deployment is permitted.
