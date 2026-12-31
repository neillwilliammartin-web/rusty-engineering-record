# Due joined-conversation selector index — follow-up pre-change audit

**Recorded:** 2026-12-31T03:28:00Z UTC  
**PR:** #1611  
**Reviewed source head:** `b3ff2debd6721e451c064b03f25d435e80d84f4d`

## Finding

The first source patch added the composite index hint to the discussion-discovery joined-conversation CTE and the single-work-unit selector, but the due-list selector remained unmodified because its SQL uses the same source fragment earlier in the file. The newly added plan regression executes both due-list and single-work-unit methods, so the due-list statement also needs the explicit hint to satisfy the intended contract.

## Planned correction

Add `INDEXED BY idx_rusty_research_kind_created_id` specifically inside `RESEARCH_DUE_JOINED_CONVERSATIONS_SQL`. Keep the exact two-method SQLite plan regression; do not weaken its index or no-table-scan assertions.

## Safety

Repository-only source correction. No production database or Cloudflare action.
