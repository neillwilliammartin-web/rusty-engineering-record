# Single heartbeat-event write NUL fixture — pre-change audit

**Recorded:** 2026-12-30T19:13:12.997Z UTC  
**PR:** #1611  
**Branch:** `fix/rusty-d1-governor-20261230`

## Finding

The newly added provider-boundary regression `single heartbeat event and report writes reject invalid bindings before provider prepare` contains a double-escaped event ID fixture `'bad\\\\u0000id'`. That evaluates to printable backslash-u text rather than a NUL-containing ID, so it does not test the intended control-character rejection.

The shared `validRuntimeRecordId` source currently contains the correct single-escaped JavaScript control-character range. The correction is to the test fixture only; production validation must not be weakened or changed.

## Planned correction

Change this one fixture to `'bad\\u0000id'` (one backslash in the JavaScript source), leaving the other event/report identity and timestamp cases unchanged.
