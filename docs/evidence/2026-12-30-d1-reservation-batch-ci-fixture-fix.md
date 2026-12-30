# Daily reservation batch CI failure and fixture correction

**Recorded:** 2026-12-30T13:44:06.349Z UTC  
**PR:** #1611  
**Failing CI head:** `4c085d1febdd55ebdf9e20bcaf5790e7e7e7b37c`  
**Fix commit:** `be751926068ff11d721277de5cf31df317282b6c`

## Observed failure

The exact-head Source CI run `52762298098`, job `163305854410`, reported 2,703 passing and 1 failing test. Failure:

- `tests/persistence/d1-heartbeat-repository.test.js:1769`
- `combined comment budget snapshot reads uncertain joined actions and notification use consistently`
- `TypeError: db.batchAdmitted is not a function`

## Cause and correction

The common repository test fixture had been updated to attach the metered `batchAdmitted` method, but this test creates its own SQLite D1 instance directly and bypassed that fixture. The test setup now creates the same metered wrapper with `createD1HeartbeatReservationQueryCatalogue()` and attaches its `batchAdmitted` method before creating the repository.

Current test file blob: `d3fbaa9e04c05e1c256d09ef9bdd6eb5233a9da0`.

## Validation

- The correction is committed, but no workflow run was yet visible for the fix commit when this record was written.
- Do not claim the fix passes until exact-head CI completes.
- This failure is a test-fixture wiring gap; it does not validate production universal D1 admission.
- No production D1 calls, Cloudflare API calls, migrations, Worker deployment, synthetic heartbeat or Moltbook action.
