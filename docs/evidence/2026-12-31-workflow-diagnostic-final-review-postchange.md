# Workflow diagnostic final review — post-change audit

**Recorded:** 2026-12-31T04:32Z UTC  
**Branch:** `fix/rusty-workflow-error-diagnostics-20261231`

- Preserved the integration test's stable fail-closed phrase while adding exact unknown instance identity to the diagnostic output.
- Extended diagnostic redaction to credential-labelled assignments such as `api_key=`, `access_token=`, `refresh_token=`, `token=`, `secret=` and `authorization=`, in addition to bearer values, URLs, control characters and long token-like strings.
- Strengthened tests to assert that the unknown instance ID is included and short labelled credential values are not.
- No historical allowlist, resource limit, release admission condition or deployment action changed. Repository-only; no production call or mutation.
