# Pending usage-reservation lookup index review

**Recorded:** 2026-12-29T23:28:00Z UTC  
**Scope:** source, migration, test and release-gate review only. No live D1 or Cloudflare operation.

## Existing lookup

`src/persistence/d1-heartbeat-repository.js:getPendingUsageReservationForJob(jobId, bucketName)` searches `rusty_usage_reservations` across UTC days for the owning job and bucket where status is `pending` or `unknown`, ordered newest-first and limited to two rows. The two-row limit is intentional: it must distinguish no reservation, one recoverable reservation, and ambiguous multiple outstanding reservations. It cannot safely filter by the current day because public actions may outlive their original UTC day.

Existing indexes include day/bucket/status and day/status. They do not lead with `job_id`, so they do not directly satisfy this owner lookup.

## Candidate index considered

```sql
CREATE INDEX idx_rusty_usage_pending_job_bucket_created
ON rusty_usage_reservations(job_id, bucket, created_at DESC, id DESC)
WHERE status IN ('pending','unknown');
```

A temporary migration and a synthetic test were briefly added to the branch. The test showed SQLite could use the candidate partial index and retain the two-row ambiguity check. However, this was not a complete adoption case: it did not establish the live pending/unknown row distribution, actual D1 rows-read contribution, D1 storage/write cost, or a robust baseline-versus-candidate VM comparison.

The candidate is not required for query correctness. The current query is exact and the repository already retains the correct fail-closed ambiguity behaviour.

## Release constraint and decision

The live-release workflow explicitly stops when any D1 migration file changes, because migration work requires a separate migration review. PR #1587 is the Phase 1 metering/query-evidence candidate and must not quietly acquire an unreviewed schema migration.

**Decision: do not adopt the index in PR #1587.** The temporary migration and the test that depended on it have been removed. The original source lookup is unchanged. Revisit only with evidence of a material active-reservation scan cost and a separately reviewed migration/release plan.

## Audit trail

- Temporary migration added: `377fb10eefb4eb5c29efc54e9c27396fd358250a`.
- Temporary index-plan test added: `688088bbaaaa1f12b550a8fbbd83aa4b76aa87f5`.
- Test fixture/index-plan test removed: `55b922b9bbac264e6ab12e7ec837b76d88c3b3f7`.
- Migration removed: `17fc6638c8333783bb6132ab33b402863da9a414`.
- No production migration was applied; no Cloudflare call or D1/KV operation occurred.
