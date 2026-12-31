# Exact-history negative tests — post-change review

**Recorded:** 2026-12-31T04:55:30Z UTC

- Restored the older fixture's assertion to the current-day instance failure message.
- Updated the newer fixture's assertion to the earlier active/errored inventory guard.
- Both negative cases still prove that one missing exact identity blocks release.
- No production logic, allowlist entry, 49-step reserve, or release gate changed. Fresh exact-head CI is required.
