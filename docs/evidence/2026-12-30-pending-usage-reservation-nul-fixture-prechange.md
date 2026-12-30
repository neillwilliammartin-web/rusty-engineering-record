# Pending reservation lookup NUL fixture — pre-change audit

**Recorded:** 2026-12-30T19:11:28.064Z UTC  
**PR:** #1611  
**Branch:** `fix/rusty-d1-governor-20261230`

## Finding

The newly added regression `pending usage reservation lookup validates job and bucket bindings before provider prepare` currently spells its invalid job ID as `'bad\\\\u0000job'` in the JavaScript source. That is a printable backslash-u sequence, not an actual NUL character, so it does not exercise the intended control-character rejection.

## Planned correction

Change only this fixture to the single-escaped JavaScript literal `'bad\\u0000job'`, which evaluates to an actual NUL-containing string. Keep the expected catalogue rejection and provider-prepare count assertions unchanged.

No production source or live data is changed by this fixture correction.
