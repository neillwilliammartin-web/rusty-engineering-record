# Usage-reservation primary-key reads — pre-change audit

**Recorded:** 2026-12-30T18:31:20Z UTC  
**PR:** #1611  
**Reviewed head:** `310e2f40703fc9e6380fbe41bb8bb256ebbce2d1`

## Finding

The heartbeat repository still has generic `firstBounded(sql, ...values)` calls that prepare SQL directly. Three production callsites read a usage reservation by its primary ID:
- public-action preparation: `SELECT id,bucket,job_id,status ... WHERE id=? LIMIT 1`;
- public-action start revalidation: `SELECT id ... WHERE id=? AND job_id=? AND bucket=? AND status=? LIMIT 1`;
- usage settlement / uncertain-state handling: `SELECT * ... WHERE id=?` (the latter is normalised to explicit `LIMIT 1` for the admitted template).

The `rusty_usage_reservations.id` column is the reservation identity used by insert, settlement and lookup callsites. These are exact-key reads, not broad history scans. The two public-action checks additionally bind the expected owning job, bucket and pending state.

## Narrow correction

- Register exact fixed SQL fingerprints for the reservation-by-ID read and the reservation-by-ID/owner/bucket/status validation read.
- Validate non-empty bounded IDs and the exact expected bucket/status values.
- Route these three reads through the query catalogue before provider preparation.
- Preserve all state checks and return shapes. No new index, schema, migration, query range, or schedule change.

## Explicit limits

This slice does not close the remaining generic `firstBounded`, `all` or `run` paths. It does not prove universal D1 pre-execution admission, aggregate scan bounds, account-wide Insights completeness, or production CPU acceptance.

**CPU acceptance remains a live deployment measurement:** offline Node profiles cannot establish Cloudflare Cron or Workflow CPU p95/max. No production deployment or production D1 operation is authorised or performed by this source-only change.

No production Cloudflare API call, D1 query/write/migration, Worker deployment, Workflow dispatch, synthetic heartbeat, challenge replay or public Moltbook action was performed.
