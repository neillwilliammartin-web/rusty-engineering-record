# Research task claim validator — failure diagnosis and pre-fix evidence

**Recorded:** 2026-12-30T17:19:50.517Z UTC  
**Affected source/test head:** `3d81f31300a9f4499ea24bb0996d8d467c375b6c`  
**Workflow evidence:** Source CI [52800925745](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52800925745); offline CPU profile [52800925472](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52800925472).

## Finding

The new `research-task-claim` validator contains an over-escaped control-character regular expression. The source currently contains two literal backslashes before each `u` escape in `/[\\u0000-\\u001f]/u`, so it does not express the intended NUL-through-unit-separator range. This is a source defect in the latest claim change and requires correction before validation can pass.

The source CI targeted research/editorial regressions passed, but the full offline test suite failed. The offline CPU profile also failed at its full offline heartbeat/fake-D1 regression stage; all earlier profiling stages passed. Later profiling steps were skipped. No claim is made that the workflow failure is independently diagnosed beyond the validator defect identified in the exact source.

## Planned correction

Replace the over-escaped pattern with the actual control-character range `/[\u0000-\u001f]/u`. Add an explicit regression proving an ID containing an actual NUL is rejected before provider preparation. Preserve the six-binding claim SQL, compare-and-swap predicate, claim expiry semantics and cache behaviour. Re-run all five workflows on the corrected exact head.

## Safety

Source-only investigation. No live Cloudflare API, production D1, Worker deployment, Moltbook public action, synthetic heartbeat or challenge replay was performed.
