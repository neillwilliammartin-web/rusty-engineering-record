# Heartbeat research-record fallback SQL identity — pre-change audit

**Recorded:** 2026-12-30T19:33:19.532Z UTC  
**PR:** #1611  
**Reviewed branch head:** `c270438906ee8409db6db651df02ab469a0887ea`

## Finding

The heartbeat repository's non-metered fallback for `saveResearchRecord()` calls the local catalogue validator, then prepares the separately referenced `HEARTBEAT_RESEARCH_RECORD_SAVE_SQL` constant. Those values currently originate from the same fixed SQL definition, so the path is admitted, but the admitted SQL string is discarded.

Using the exact string returned by catalogue admission makes the provider-boundary invariant explicit and prevents future drift between the catalogue entry and the fallback prepare argument.

## Planned correction

Store the return value from `localQueryCatalogue.admit('heartbeat-research-record-save', values)` and pass that exact admitted SQL string to `db.prepare()`. Do not change bindings, SQL text, result handling or repository behaviour.

No production D1 query, Cloudflare API call, Worker deployment, Workflow dispatch, synthetic heartbeat or public Moltbook action was performed.
