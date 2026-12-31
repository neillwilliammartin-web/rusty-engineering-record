# Research task claim validator source corruption — pre-fix audit

**Recorded:** 2026-12-30T17:20:53.997Z UTC  
**Affected head:** `4be9989c0d8b8b95caf558c8a4b531fa5c3d051b`  
**Failed Source CI:** [52801181047](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52801181047), job `163438807661`.

## Finding

The first correction attempt damaged the source line in the `research-task-claim` catalogue validator: trailing text from the file's import section was inserted into the validator, causing a JavaScript syntax error. Source CI's targeted regressions stopped at this syntax error. This supersedes the earlier diagnosis as the immediate cause of this run's failure.

The previous over-escaped pattern must be corrected by reconstructing the entire affected line from the last syntactically valid source revision, rather than applying a partial substring replacement. Preserve the surrounding validator and imports exactly.

## Planned correction

Restore the full source from the pre-corruption commit `3d81f31300a9f4499ea24bb0996d8d467c375b6c`, replace only the validator's control-character expression with the actual range expression, then re-apply the NUL-ID regression test. Inspect the resulting source lines and rerun all five workflows against one exact head.

## Safety

Source-only repair. No production or public activity.
