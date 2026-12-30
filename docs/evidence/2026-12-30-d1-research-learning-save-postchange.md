# Research learning-record save admission — post-change record

**Recorded:** 2026-12-30T14:58:09.202Z UTC  
**Branch:** `fix/rusty-d1-governor-20261230`  
**PR:** #1611

## Change

- Added exact query ID `research-learning-record-save` for the existing five-binding INSERT into `rusty_learning_records`.
- Admission checks binding count and types, bounded non-empty record/post IDs, parseable observation time, finite score, valid JSON, and exact identity agreement between SQL bindings and serialized record fields.
- Routed `saveLearningRecord` through `prepareAdmitted(...).run()`; preserved the SQL, uniqueness constraints, conflict behaviour, and returned record object.
- Added provider-call-counter regressions proving malformed bindings and payloads reject before provider prepare.
- Added an SQLite integration regression that saves and reads the same record through the repository.

## Scope and safety

This admits one learning-record write only. Other generic research SQL callsites and diagnostic/test entrypoints remain outstanding. This is not a universal D1 pre-execution guard.

No live Cloudflare call, production D1 query, migration, Worker deployment, synthetic heartbeat, challenge replay or public Moltbook action was performed. PR #1611 remains draft and unmerged.

## Validation

Source commits:
- Catalogue and repository routing: `32da9e0e8f64c863669abbb7c53e53d8f5182d7b`
- Control-character validator correction: `cc39a35c9a175edd9960b04ad61f121dccdaf87a`
- Regression tests: `965204660f415270fd9820c2cc2c1260f7c5047e`

Fresh exact-head CI is pending. No test or CI pass is claimed in this record.
