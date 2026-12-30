# Public-action intent history admission — pre-change audit

**Recorded:** 2026-12-30T18:29:09Z UTC  
**PR:** #1611  
**Reviewed candidate branch:** `fix/rusty-d1-governor-20261230`  
**Scope:** source, historical migration and offline test inspection only.

## Finding

`savePublicActionIntent()` reads the owning job's previous action-intent records before allowing a new intent. The current SQL reads at most 1,001 rows and fails closed with `public-action-intent-history-overflow` when more than 1,000 exist. This preserves the complete retry history rather than silently truncating it.

The query is a stable fixed shape:
`record_type='action_intent' AND parent_id=? ORDER BY attempt_number ASC LIMIT 1001`.

Historical migration `0003_persistent_heartbeat_runtime.sql` defines `idx_rusty_runtime_parent(record_type,parent_id,attempt_number)`, which matches the equality filters and requested ordering. The existing offline regression inserts 1,001 intents for one parent and confirms the operation fails closed without inserting another record.

The remaining gap is admission: the query currently runs through the generic `all(sql,...values)` helper, so it reaches provider `prepare()` without a stable catalogue ID and binding validation.

## Planned narrow correction

- Register this exact SQL shape in the shared heartbeat query catalogue.
- Validate the fixed record type, safe parent ID and exact 1,001-row MAX+1 limit.
- Route the read through `allAdmitted()`.
- Add a provider-boundary denial test for an invalid limit and an integration/query-plan check that the fixed query uses the deployed parent/attempt index.
- Preserve retry order, the 1,000-row accepted maximum, the 1,001-row overflow behaviour and all public-action safety semantics.

## Remaining limitations

This does not close the generic heartbeat `all()`, `run()` or `firstBounded()` bypasses, and does not make generic D1 `prepare()`/ `batch()` default-deny. Universal pre-execution admission remains a release blocker.

No live Cloudflare API call, production D1 query/write/migration, Worker deployment, Workflow dispatch, synthetic heartbeat, challenge replay or public Moltbook action was performed.
