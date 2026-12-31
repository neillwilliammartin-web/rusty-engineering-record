# Workflow reserve-gate diagnostic — post-change audit

**Recorded:** 2026-12-31T04:28Z UTC  
**Branch:** `fix/rusty-workflow-error-diagnostics-20261231`  
**Base release commit:** `48170e90ad8e813b96bd565d10c91461ec95a318`

## Change

- Added a bounded diagnostic summary for an unknown errored Workflow instance.
- When the existing exact historical allowlist rejects an instance, the checker now performs a read-only detail GET for that exact instance ID.
- The failure output identifies the heartbeat/instance ID, status, Worker version, scheduled slot, profile, error class and a short sanitised error message. URLs, bearer-like values, control characters and long token-like strings are removed; the message is capped at 240 characters.
- Detail-read failure is recorded as a diagnostic field and does not permit the release.
- Exact historical allowlist verification is unchanged. Unknown, malformed, duplicate or unverified errors still fail closed.

## Regression tests

- Added a test for exact identity and safe sanitisation.
- Added a test for an unavailable detail response, ensuring the checker reports only known identity and does not invent an error cause.

## Production effect

Repository-only change. No Worker upload, staging, promotion, Cloudflare direct request, D1 operation, migration, Workflow dispatch, Cron change, synthetic heartbeat or public Moltbook action was performed. The prior failed release made no production change. The controlled release must be rerun only after this exact candidate is validated and merged; the unknown Workflow error remains a release blocker until diagnosed and resolved.

## 2026-12-31T04:29Z UTC — sanitisation regex correction

- A source review caught over-escaped regex literals in the first generated patch. Added a pre-change audit before correction.
- Corrected control-character, bearer-like, URL, long-token and whitespace handling to use actual JavaScript regular expressions.
- Strengthened the unit fixture to include a real newline and asserts that bearer-like content and URL are removed.
- No release gate or production behavior changed. Exact-head tests remain required.

## 2026-12-31T04:33Z UTC — credential-label redaction correction

- Corrected the over-escaped credential-label regex so it recognises actual word boundaries and whitespace.
- Added assertions that short `api_key=` and `token=` values are removed, in addition to bearer-like values and URLs.
- The release gate's established failure phrase and exact unknown heartbeat ID assertion are preserved. No allowlist or release admission condition changed.
