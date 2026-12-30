# Research finalisation admission correction — post-change audit

**Recorded:** 2026-12-30T14:40:39.716Z UTC  
**Branch:** `fix/rusty-d1-governor-20261230`  
**PR:** #1611  
**Read-back head:** `e5bb50dfe41fc494663f2620079ac8209c406c86`  
**Source blob:** `ac1e5a0e2346b9c156c74a9daaf71df44bdb4ede`  
**Test blob:** `388c6a7c488a109a4c3bbfa28afeab71313c0663`

## Correction verified

- Plan cleanup now validates the persisted `discussion-source-plan:<heartbeatId>` identifier.
- The malformed-binding regression now supplies a genuinely invalid plan identifier prefix.
- The repository-level batch admission additionally checks that the finalisation record heartbeat, source cleanup range and plan ID all identify the same heartbeat before calling either the production metered batch or local provider prepare.
- Exact four-query order remains enforced.

## Validation

GitHub source and test readback confirms the correction. CI for the corrected head has not yet been inspected; no passing test claim is made.

## Safety

Offline source/test/evidence only. No live Cloudflare, production D1, migration, Worker deployment or public Moltbook action.
