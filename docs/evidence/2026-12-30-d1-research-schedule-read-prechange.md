# Research schedule read admission — pre-change record

**Recorded:** 2026-12-30T14:31:40.038Z UTC  
**Branch:** `fix/rusty-d1-governor-20261230`  
**PR:** #1611

## Decision

Admit only the existing schedule lookup through the research query catalogue before D1 provider preparation.

- Exact SQL: `SELECT next_at FROM rusty_research_schedules WHERE name = ? LIMIT 1`
- Stable query ID: `research-schedule-by-name-read`
- Bind contract: exactly one non-empty schedule name, at most 80 characters, with no ASCII control characters.
- Preserve the explicit one-row limit and current null-to-null behaviour.
- Add a provider-call-counter regression proving invalid names are rejected before provider `prepare`.

## Scope

This is one read-path slice only. It does not claim that other research reads/writes or the four-statement discovery-finalisation batch are admitted. No SQL broadening, schema change, production D1 query, migration, deployment, or public action is authorised or performed by this change.
