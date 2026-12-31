# Notification expiry batch catalogue migration — post-change evidence

**Recorded:** 2026-12-30T13:46:34.219Z UTC  
**PR:** #1611  
**Reviewed head:** `35a540685742684d8e5099f6a4c44b1c2cf4aa5f`

## Change

- `src/persistence/d1-heartbeat-repository.js` blob: `74d9e8494ed2c7aebc7252869d0320901935fb9d`.
- Added two fixed query entries for conditional notification expiry and optional reply-job failure updates.
- Validators check exact binding counts, nullable field types, permitted reply-job states, timestamps, non-empty record IDs and JSON-object payloads.
- `expireNotifications` now collects query specifications and uses `batchAdmitted()` for each existing chunk.
- Preserved the 500-entry input limit, 200-notification chunk size, maximum 400 statements per batch, job-before-notification order, result indexes and outcome mapping.

## Tests and validation

- `tests/persistence/d1-heartbeat-repository.test.js` blob: `bba564c66bcfd20545693af7880ac835879b7055`.
- Added direct valid/invalid catalogue binding tests. Existing 149-notification integration test continues to exercise a mixed batch containing optional reply-job updates.
- The previous fixture correction was covered by Source CI run `52762519431` at commit `6cdbad21b5f147a259b6d8130915e80be0464b49`; this predates the notification checkpoint and expiry catalogue changes.
- Workflow lookup for current head `35a540685742684d8e5099f6a4c44b1c2cf4aa5f` returned no runs. Neither notification catalogue slice is CI-verified yet.

## Remaining scope

Other heartbeat repository SQL helpers, research/community repositories, Worker and diagnostic entrypoints still need inventory/migration. Legacy `prepare()` and `batch()` remain available. Universal default-deny remains a release blocker.

No production D1 calls, Cloudflare API calls, migration, Worker deployment, synthetic heartbeat or public Moltbook action.
