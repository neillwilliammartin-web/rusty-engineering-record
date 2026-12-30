# Research-record create-if-absent admission — pre-change record

**Recorded:** 2026-12-30T15:00:30.001Z UTC  
**Branch:** `fix/rusty-d1-governor-20261230`  
**PR:** #1611  
**Pre-change head:** `1a1193ff04c39e2b81eafb87371f44f25e1d8275`  
**Source blob:** `82b1ee3139bd841a4ac8473ac06063dda1352e4d`  
**Test blob:** `97b6f5f863bef59c32eb782a9530bca4729a5682`

## Existing behaviour reviewed

- `createResearchRecordIfAbsent` inserts one row into `rusty_research_records` using a seven-binding `INSERT ... ON CONFLICT(id) DO NOTHING`.
- The deployed `migrations/0001_research_history.sql` schema defines `id` as the primary key; `kind`, `lane`, `created_at`, `updated_at` and `payload_json` are NOT NULL; `subject_id` is nullable.
- The method currently routes this write through the generic `run(sql, ...values)` helper. The SQL therefore reaches provider `prepare()` without admission through the closed query catalogue.
- Existing behaviour on an ID conflict is to return the already-stored record after a bounded ID lookup; this must remain unchanged.

## Intended narrow change

Add one exact catalogue entry for the unchanged INSERT. Validate all seven bindings before provider prepare, including safe bounded identifiers, timestamps, nullable subject ID and JSON payload identity. Route only `createResearchRecordIfAbsent` through `prepareAdmitted()`. Add deny-before-provider-call regressions and an SQLite integration test proving create/conflict/readback semantics are unchanged.

## Safety

Source-only work on draft PR #1611. No live Cloudflare call, production D1 query/write/migration, Worker deployment, synthetic heartbeat, challenge replay or public Moltbook action was performed.
