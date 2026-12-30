# Daily usage-reservation window read — pre-change audit

**Recorded:** 2026-12-30T18:51:17.409Z UTC  
**PR:** #1611  
**Reviewed branch:** `fix/rusty-d1-governor-20261230`

## Finding

`assertDailyUsageReservationWindow(dayUtc)` still runs a fixed, bounded D1 query through the generic `all(sql,...values)` helper. It reads at most 1,001 reservation IDs and a 513-character prefix of each chain, then validates the existing 1,000-row cap and maximum chain depth of three.

The SQL already forces `idx_rusty_usage_day_status`; the limit is a fixed MAX+1 sentinel. The only binding is the canonical UTC day. This is a suitable narrow catalogue entry without changing query shape or safety semantics.

## Planned correction

- Register the exact SQL as `heartbeat-daily-usage-reservation-window-read`.
- Require one real canonical UTC date binding and the fixed 1,001-row sentinel.
- Replace the generic `all()` call with `allAdmitted()`.
- Add provider-boundary tests proving malformed dates and non-fixed limits are rejected before provider prepare, plus a valid binding test.

Preserve chain-prefix size checks, JSON parsing, maximum chain depth, overflow rejection and the existing once-per-day cache. No production D1, Cloudflare, Worker, Workflow or Moltbook action.
