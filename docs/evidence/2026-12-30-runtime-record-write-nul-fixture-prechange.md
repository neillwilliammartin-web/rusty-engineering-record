# Runtime-record write admission fixture — pre-change audit

**Recorded:** 2026-12-30T18:57:19Z UTC  
**PR:** #1611  
**Reviewed branch head:** `cf9df8d0f7ae370f983440dbde6563bfd920b694`

## Finding

The new provider-boundary regression for generic runtime-record insert/replace writes uses the JavaScript string literal `'bad\\u0000id'`. That represents the literal backslash-u characters, not an actual NUL control character. The runtime-record ID validator correctly accepts that printable string, so the intended invalid-ID assertion does not exercise the control-character rejection path.

## Planned correction

Change only the fixture literal to `'bad\u0000id'` so JavaScript constructs an actual NUL-containing string. Preserve the test's zero-provider-prepare assertion and all other malformed binding cases.

No production code, D1 data, Cloudflare API, Worker, Workflow or Moltbook state is changed by this correction.
