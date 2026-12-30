# D1 governor fixture parity after migration 0011

**Recorded:** 2026-12-30T04:25:00Z

Production migration 0011 has now completed successfully in guarded workflow run 52677997669. Read-only verification confirms the pending public-action index is ordered by `record_type, created_at, record_id` and the exact bounded recovery query uses it without a temporary sort.

Updated the consolidated Worker candidate's in-memory D1 fixtures to mirror that exact post-0011 index key order. The Worker PR still contains no `migrations/**` changes; migration 0011 was applied separately and is not part of the Worker deployment.
