# Terminal-job index storage preflight — safer estimate

**Recorded:** 2026-12-31T03:30:00Z UTC  
**Branch:** `fix/rusty-d1-terminal-index-storage-estimate-20261231`  
**Related merged migration:** PR #1635 / migration 0013

## Finding

The previous preflight estimated 128 bytes per terminal-job index entry. Job IDs are not schema-constrained to a fixed short length, and some internal job IDs incorporate external notification IDs. A fixed 128-byte estimate could understate the size of the `(updated_at, record_id)` index.

## Change

The existing single read-only runtime-record aggregate now also returns the maximum byte length of a terminal job's `record_id`. The preflight estimates each index entry as:

`max(256, maximum_record_id_bytes + 96)`

This uses the actual largest key in the target data, includes a 256-byte minimum for timestamp/row locator and B-tree overhead, and applies the largest observed key size to every terminal entry. The result is checked as a safe integer before the per-database and account-wide reserve gates.

The SQL change is part of the same aggregate read; it does not add a second table scan or write. Tests cover ordinary IDs, long IDs, a storage-reserve breach, missing length data and inconsistent zero-terminal counts.

## Safety

No workflow dispatch, Cloudflare API call, production D1 query, migration, Worker deployment or public Moltbook action occurred. The migration 0013 workflow remains manual-only and still requires separate explicit user approval.
