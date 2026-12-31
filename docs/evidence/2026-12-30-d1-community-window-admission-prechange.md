# Community reservation-window query admission — pre-change review

**Reviewed:** 2026-12-30T13:56:26.128Z UTC  
**Branch:** `fix/rusty-d1-governor-20261230`  
**PR:** #1611

The community-action budget repository has two direct, fixed SQL statements that establish MAX+1 candidate-window proofs before reservation aggregates or JSON expansion:

1. `assertCommunityReservationWindow`: filters the exact UTC day, one allowlisted community bucket, and active statuses using `idx_rusty_community_budget_day_bucket_status`; its bound limit is the bucket's configured daily limit plus one.
2. `assertDailyUsageReservationWindow`: filters the exact UTC day using `idx_rusty_usage_day_status`; its SQL has a fixed 1,001-row sentinel.

Both statements are bounded and have exact stable SQL shapes. They are suitable for explicit catalogue admission, provided the binding validator checks the canonical UTC date, allowlisted bucket and exact MAX+1 limit. The existing generic `firstBounded` and `run` helpers remain out of scope because they serve multiple SQL shapes.

Planned change: export catalogue entries for these two reads, use `prepareAdmitted` in the production metered wrapper, and use the same local catalogue admission before exact SQL prepare in raw test adapters. Wire the entries into the heartbeat runtime's combined catalogue. Add regression coverage proving invalid bindings are rejected before provider prepare. Preserve existing indexes, MAX+1 overflow errors, caching and concurrency behaviour.

No production D1 or Cloudflare action is involved.
