# D1 poller read-budget enforcement

**Recorded:** 2026-12-30T04:16:00Z

## Finding

The account-wide D1 poller reserved 100 rows read and 5 rows written for its snapshot operations, but only enforced the budget on the write query. The preceding snapshot read also needs to enforce its returned D1 metadata or a malformed/unexpectedly expensive read could escape the poller's own reserve.

## Correction

The poller now requires complete read metadata and rejects a snapshot read exceeding the 100-row / 5-row reserve before attempting the write. A regression test verifies that an over-budget read stops the poller after the read and does not write a snapshot.

## Validation

Exact-head source CI and offline CPU profile remain required before promotion. This is an offline code/test change; it does not run the poller or consume Cloudflare resources.
