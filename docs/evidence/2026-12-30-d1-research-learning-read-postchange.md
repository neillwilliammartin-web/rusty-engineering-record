# Research learning-record read admission — post-change record

**Recorded:** 2026-12-30T14:56:25.901Z UTC  
**Branch:** `fix/rusty-d1-governor-20261230`  
**PR:** #1611

## Change

- Added exact query ID `research-learning-records-read` for the existing `rusty_learning_records` query.
- Admission requires exactly one integer LIMIT in the existing 0–2,000 range.
- Routed `listLearningRecords` through `prepareAdmitted(...).all()`; retained the existing SQL, ordering, clamping, decoding, and return shape.
- Added a provider-call-counter regression for negative, fractional, over-limit, string and NaN values; invalid values must reject before provider prepare.
- Added an SQLite query-plan regression against the deployed migration set, checking use of `idx_rusty_learning_observed` and the exact stable-order query.

## Scope and safety

This admits one learning-history read only. Other generic research SQL callsites and diagnostic/test entrypoints remain outstanding. This is not a universal D1 pre-execution guard.

No live Cloudflare call, production D1 query, migration, Worker deployment, synthetic heartbeat, challenge replay or public Moltbook action was performed. PR #1611 remains draft and unmerged.

## Validation

Source and regression commits:
- Source: `c88e47f57c1d0c0d4dd878bc47e2cdf3631cdd5f`
- Test: `83ce4fda8e7d96ad0839ae9fbc73fb4dcd57cf34`

Fresh exact-head CI is pending. No pass is claimed in this record.
