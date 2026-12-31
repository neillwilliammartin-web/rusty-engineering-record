# Heartbeat repository research-record ID read — pre-change audit

**Recorded:** 2026-12-30T18:28:20.942Z UTC
**PR:** #1611
**Reviewed code-bearing head:** `fa2d0cfc638f617912096d8a0b7cd3ec49a76c83`

## Operation

`createD1HeartbeatRepository.getResearchRecord(id)` still uses the generic `firstBounded` helper for:

`SELECT payload_json FROM rusty_research_records WHERE id = ? LIMIT 1`

The same exact SQL and validator already exist in the shared research catalogue as `research-record-by-id-read` (non-empty ID, maximum 160 characters, no control characters). The production metered wrapper already receives the research catalogue entries; the heartbeat repository's local fallback catalogue currently does not include them.

## Planned correction

- Include the shared research catalogue entries in the heartbeat repository's local fallback catalogue.
- Route `getResearchRecord` through `firstAdmitted('research-record-by-id-read', id)`.
- Add a provider-boundary test proving a NUL-containing ID is rejected before provider prepare and a valid missing ID prepares once.
- Do not duplicate the query definition or weaken the existing research ID validator.

No production D1 query, migration, schema change or live action.
