# Research finalisation admission failure — pre-fix audit

**Recorded:** 2026-12-30T14:40:17.950Z UTC  
**Failed head:** `daa512eb4f6ac539703fb62dc6f4a07b52ee3405`  
**Evidence:** Source CI run `52772021539`; offline CPU profile run `52772021508`.

## Failure

Four tests failed because the new finalisation-plan cleanup validator expected the ID prefix `discussion-discovery-plan:`, while the existing repository creates `discussion-source-plan:<heartbeatId>`. The new invalid-binding test also used a different but otherwise valid heartbeat ID, which the single-statement validator correctly could not identify as a mismatch without cross-statement context.

## Corrective action

Correct the plan ID prefix to match the existing persisted schema. Change the invalid-member regression to use an actually invalid plan ID prefix. Preserve the existing four-statement order and atomic admission. Then add or retain explicit cross-statement heartbeat consistency validation if needed to prove plan/source/marker identity is the same heartbeat.

## Safety

This is an offline source/test correction only. No live production operation was performed.
