# Usage-reservation state updates — pre-change audit

**Recorded:** 2026-12-30T18:34:25Z UTC  
**PR:** #1611  
**Reviewed head:** `ba119e6b149fa736d6c8fe8c8d30b2d8b87672b9`

## Finding

After the reservation primary-key reads were admitted, two fixed usage-reservation state transitions still use the generic `run(sql,...values)` helper:
- settlement: update one reservation by primary ID only while its state is pending or unknown;
- uncertain marking: update one reservation by primary ID only while its state is pending.

Both are single-row primary-key writes and preserve compare-and-set state predicates. They currently bypass the query catalogue before provider preparation.

## Planned correction

- Add two exact catalogue fingerprints and strict binding validators.
- Add a small `runAdmitted(queryId,...values)` helper using the existing trusted catalogue / metered D1 wrapper.
- Route the two updates through admission before provider `prepare()`.
- Preserve the existing atomic state predicates, update values, and result-change checks.
- Add provider-boundary tests proving invalid values are rejected before provider preparation.

No schema/index changes, no broader aggregate redesign, no schedule change, and no production D1 operation.
