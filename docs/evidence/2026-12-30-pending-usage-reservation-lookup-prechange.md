# Pending usage reservation lookup — pre-change audit

**Recorded:** 2026-12-30T19:10:00.947Z UTC  
**PR:** #1611  
**Branch:** `fix/rusty-d1-governor-20261230`  
**Reviewed candidate branch:** current PR #1611 head at audit time

## Finding

`getPendingUsageReservationForJob(jobId, bucketName)` uses the generic `all(sql,...values)` helper. The query is a fixed CTE that reads at most 2,000 newest open reservations, filters by exact job ID and bucket, then returns at most two rows so the repository can fail closed if ownership is ambiguous. It currently bypasses catalogue admission despite its fixed SQL and bounded result window.

## Planned correction

- Give the exact CTE a stable catalogue ID and fixed SQL constant.
- Validate exactly two bindings: a safe runtime job ID and one of the supported reservation bucket names.
- Route the lookup through `allAdmitted()`.
- Add provider-boundary coverage for invalid IDs/buckets being rejected before provider prepare and valid lookup preparing once.
- Preserve the 2,000-row candidate window, deterministic newest-first order, two-row ambiguity detection and returned reservation shape.

This is a narrow read-path correction. The remaining generic D1 helpers and ordinary metered `prepare(sql)` still mean universal pre-execution admission is not complete.

No production D1 query, Cloudflare API call, Worker deployment, Workflow dispatch, synthetic heartbeat, challenge replay or public Moltbook action was performed.
