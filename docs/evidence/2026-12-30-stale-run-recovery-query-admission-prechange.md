# Stale-run recovery read admission — pre-change audit

**Recorded:** 2026-12-30T18:42:34.473Z UTC  
**PR:** #1611  
**Reviewed head:** `07f6e4e1af317bb7fec19eb56c484ae08740805b`

## Finding

`inspectStaleRun()` already uses finite source windows and overflow sentinels for four recovery reads, but the following four SQL shapes still pass through generic `all(sql)` without catalogue admission:

1. running jobs, fixed `LIMIT 2000`;
2. pending/unknown usage reservation candidate window, fixed `LIMIT 2001`;
3. pending/uncertain community reservation candidate window, fixed `LIMIT 2001`;
4. action-intent owner join, using three JSON ID arrays and two timestamps, with each source owner set bounded at 2,000.

The candidate windows and overflow handling are already implemented; this audit does not propose changing their size or recovery decisions. The gap is that the exact SQL and binding shape are not admitted before provider `prepare()`.

## Planned correction

- Register exact SQL constants and named query IDs for all four operations.
- Require zero bindings for the three fixed candidate windows.
- For the owner join, validate the three JSON arrays as bounded arrays of safe IDs (maximum 2,000 each) and validate both timestamps.
- Replace the four generic calls with `allAdmitted(queryId,...values)`.
- Add provider-boundary regressions that reject malformed owner arrays/timestamps and prove provider `prepare()` is not called.

No change to query windows, indexes, recovery ordering, overflow behaviour, or lease-release safety. No production D1, Cloudflare, Worker, Workflow or Moltbook action.
