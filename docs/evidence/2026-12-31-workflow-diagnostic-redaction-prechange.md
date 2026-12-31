# Credential-label redaction correction — pre-change audit

**Recorded:** 2026-12-31T04:33:08.930Z UTC  
**Current branch head:** `4f97a00d2b71b363ec7367efbab669f8fff2b01e`

A final source review found that the added credential-label redaction pattern was over-escaped: it matched literal backslash sequences instead of word boundaries and whitespace. The earlier test fixture contained short labelled secrets but did not assert that they were removed.

Decision: replace the pattern with actual JavaScript regex escapes and add assertions for `api_key=` and `token=` values. Preserve the stable fail-closed error wording and exact unknown heartbeat ID assertion. No release-gate or production behavior is to be relaxed.
