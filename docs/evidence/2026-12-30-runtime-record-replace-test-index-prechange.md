# Runtime-record replace admission test — pre-change audit

**Recorded:** 2026-12-30T18:58:31Z UTC  
**PR:** #1611  
**Reviewed head:** `e4ebaae68bbb563d93933da253a8f88bfaf0ffaf`

## Finding

The new provider-boundary test mutates `replaceValues[15]` to `'unknown-type'`. The fixed UPDATE binding order is 16 values: indexes 0–13 are the mutable fields, index 14 is `record_type`, and index 15 is `record_id`. The catalogue validator checks `RUNTIME_RECORD_TYPES.has(values[14])` and `validRuntimeRecordId(values[15])`. Therefore the current test changes a valid ID, not the record type, and does not exercise the intended invalid-type rejection.

## Planned correction

Change only the malformed replace fixture to mutate index 14. Preserve the invalid-ID, timestamp, payload and parameter-count cases, and the assertion that no provider `prepare()` call occurs for any invalid binding.

No production code or live data is changed.
