# D1 preflight three-attempt carryover retry bound

**Recorded:** 2026-12-31T02:27:30Z UTC  
**Candidate before change:** PR #1611, `7e43092cfa3e69f5573b3faabf7ea4f6808b1635`  
**Scope:** offline source and regression correction only

## Verified control flow

The governor allows three reservation attempts. Each insert reserves five D1 writes including index maintenance; each compare-and-swap update reserves one. A failed current-day save immediately continues before any next-day save. Once the current-day reservation is saved, a later attempt enters the existing-reservation branch and only repairs the next-day carryover; it does not save today's state again.

The maximum three-attempt path is therefore:

1. Attempt 1: current-day insert succeeds (5); next-day insert loses a concurrent insert race (5).
2. Attempt 2: existing-reservation branch performs a next-day CAS update that loses a concurrent update race (1).
3. Attempt 3: existing-reservation branch performs a next-day CAS update that succeeds (1).

Total reserved cost: 5 + 5 + 1 + 1 = **12 writes**. The previous 11-write reserve could fail closed before the final repair; 14 was an earlier overestimate because it incorrectly counted current-day updates after the code had already switched to the existing-reservation branch.

## Correction

- Preflight write reserve: 11 → 12.
- Whole-heartbeat write ceiling: 18,439 → 18,440, preserving the one-row preflight increase.
- Per-step and daily working ceilings remain unchanged.
- Added a regression using the actual D1 query-cost bounds: the four-operation retry sequence is rejected at 11 and admitted at 12.
- Updated full-sequence arithmetic and D1 query-cost evidence.

## Safety boundary

Offline source correction only. No production D1 query or migration, Worker deployment, Workflow dispatch, heartbeat, or public Moltbook action.
