# Research schedule read admission — post-change record

**Recorded:** 2026-12-30T14:32:14.021Z UTC  
**Branch:** `fix/rusty-d1-governor-20261230`  
**PR:** #1611

## Change

- Added exact query ID `research-schedule-by-name-read` for `SELECT next_at FROM rusty_research_schedules WHERE name = ? LIMIT 1`.
- Admission requires exactly one non-empty string, no more than 80 characters, with no ASCII control characters.
- Routed `getSchedule` through `prepareAdmitted(...).all()` and retained the existing one-row result and null behaviour.
- Added a provider-call-counter regression for empty, NUL-containing and overlength names; valid `discussions` lookup is admitted.
- Corrected the validator and test escape sequences during source review before reporting validation. The final source uses the same control-character predicate as the existing research-record ID validator.

## Scope and safety

This is one read-path slice only. Other generic research reads/writes and the four-statement discovery-finalisation batch remain outstanding. This is not a universal D1 guard.

No live Cloudflare call, production D1 query, migration, Worker deployment, synthetic heartbeat, challenge replay or public Moltbook action was performed. PR #1611 remains draft and unmerged.

## Validation

The source and regression are committed. Fresh exact-head CI results are pending; no test or CI pass is claimed in this record.
