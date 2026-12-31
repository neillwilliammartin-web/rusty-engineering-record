# Joined-conversation selection — pre-change evidence

**Observed at:** 2026-12-30 UTC
**Exact source revision:** `979508280a0ed057a1e190bac903fb936f220107`

## Existing behaviour

- `RESEARCH_NEXT_JOINED_CONVERSATION_WORK_UNIT_SQL` selected the newest 2,000 `joined-conversation` rows by `created_at DESC, id DESC` and only then filtered closed/muted state, due time and completed Workflow keys.
- `RESEARCH_DUE_JOINED_CONVERSATIONS_SQL` used the same 2,000-row source window before due filtering, then returned up to 200 due rows.
- `loadResearchSelectionContext()` called the one-row selector from the Workflow coordinator. The research-cycle legacy/no-work-unit path called the due-list query.
- The query-plan test proved the existing kind/created composite index was used, but also asserted that the joined-conversation source window was 2,000 rows. No cursor persisted a page position beyond that window.
- Consequence: a due conversation older than the newest 2,000 could be delayed indefinitely while newer joined records continued to fill the window. This was a starvation risk, not evidence of a duplicate public reply.

## Safety constraints retained

- Do not raise the per-query 2,000-row ceiling.
- Keep Profile B's protected discovery and fresh-thread budgets unchanged.
- Do not replace the durable Workflow envelope or public-action job/idempotency system.
- No synthetic reads, public writes, manual heartbeats or production changes for this audit.
