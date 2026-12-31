# Due-job latest-intent CTE syntax correction — pre-change audit

**Recorded:** 2026-12-31T02:57:52.606Z UTC  
**PR:** #1611  
**Branch:** `fix/rusty-d1-governor-20261230`  
**Reviewed head:** `84908179ea96289587eda3ccff4a714628730869`

## Finding

The due-job latest-intent CTE source edit omitted the terminating semicolon after the JavaScript template-literal assignment for `jobCandidateCte`. The SQL text itself and its intended joins are unchanged; this is a JavaScript source syntax defect introduced by the candidate patch.

## Planned correction

Restore the semicolon between the closing template literal and the following `readbackReasonPlaceholders` declaration. No SQL semantics, binding order, cost policy or production behavior should change. Re-read the exact source after the correction and rely on fresh exact-head CI; any cancelled run from a superseded head is not validation.

## Safety

The change is candidate-only. No production D1 query, migration, Cloudflare API call, Worker deployment, Workflow dispatch, synthetic heartbeat or public Moltbook action was performed.
