# Workflow-step governor wrapper regression — pre-change audit

**Recorded:** 2026-12-30T19:34:07.705Z UTC  
**PR:** #1611  
**Reviewed head:** `4415676c39a4bc96c1fffe7a39aca2739fa3848a`

## Finding

The Workflow-step governor wrapper was changed to supply the daily-governor catalogue at the metered database boundary. Existing daily-governor tests prove the catalogue rejects unknown IDs and invalid bindings, and the governor repository locally validates its own statements. However, there is no focused regression test proving the new Workflow wrapper itself rejects altered SQL before the provider's `prepare()` is called.

## Planned correction

- Export the small wrapper factory for direct unit testing.
- Add a provider-boundary test using the exact daily-governor latest-snapshot SQL and a deliberately altered SQL variant.
- Assert altered SQL is rejected before provider `prepare()`; assert the exact SQL with valid bindings reaches provider prepare exactly once.
- Keep runtime query SQL, bindings, accounting and Workflow behaviour unchanged.

This is testability and defence-in-depth coverage only; it does not claim a previously unvalidated governor query path.

No production D1 query/migration, live Cloudflare call, Worker deployment, Workflow dispatch, synthetic heartbeat, manual wake or public Moltbook action was performed.
