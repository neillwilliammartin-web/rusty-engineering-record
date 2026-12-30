# Remaining heartbeat test fixture mismatches — pre-change audit

**Recorded:** 2026-12-30T18:09:38.006Z UTC
**PR:** #1611
**Reviewed candidate head:** 9ed37d75403fb6b56692a446970e59d667289f4b
**Evidence:** Source CI run 52809599442 / fast feedback run 52809599437 / CPU profile run 52809599359.

## Observed test-only mismatches

- `tests/unit/heartbeat-scheduler.test.js` expects a :45 logical heartbeat ID for tests whose actual scheduled slot is :15 (15:15, 15:15 and 01:15).
- Its delayed-wake fixture places the actual invocation at 03:11:30 while the scheduled slot is 03:15, so the wake is early rather than delayed.
- `tests/persistence/d1-heartbeat-runtime.test.js` advances the stale-recovery clock by ten minutes from 18:00, producing an 18:10 wake that is no longer a natural Worker slot.
- The D1 poller remains :10/:40; those poller snapshot timestamps must not be moved when correcting Worker slot fixtures.

## Planned correction

Correct only those test expectations and scheduled-wake fixtures. Keep runtime schedule rules at :15/:45 and preserve all poller timestamps. No production or live action.
