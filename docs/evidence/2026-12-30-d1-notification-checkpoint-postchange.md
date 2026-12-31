# Notification checkpoint batch catalogue migration — post-change evidence

**Recorded:** 2026-12-30T13:45:49.422Z UTC  
**PR:** #1611  
**Reviewed head:** `5438001250ab89a06982dae1c309a483c7101227`

## Change

- `src/persistence/d1-heartbeat-repository.js` blob: `0e541f958abe4630a884ee958775055c2b2d1b78`.
- Added one exact INSERT/UPSERT template with two stable IDs, one for each permitted singleton record type.
- Validators require exactly four bindings, the correct record-type identity, matching timestamps, and a JSON object payload.
- `setNotificationContinuationCheckpoint` now uses `batchAdmitted()` for the page and scan checkpoint statements in the original order.
- Existing result-count/change checks and post-write readback verification are unchanged.
- `tests/persistence/d1-heartbeat-repository.test.js` blob: `33d18c8484b90f5b1db130aa2acc0c1f7a7bf04a`. Added direct catalogue acceptance and invalid record-type/timestamp binding tests. Existing integration test continues to exercise the atomic two-record checkpoint through the common metered fixture.

## CI evidence and limitations

- The previous test-fixture correction was included in exact source-CI run `52762519431` at commit `6cdbad21b5f147a259b6d8130915e80be0464b49`; job `163306631809` completed successfully. That run predates the notification checkpoint catalogue changes and does not validate this new slice.
- Workflow lookup for the new head `5438001250ab89a06982dae1c309a483c7101227` returned no runs yet. This change is not CI-verified.
- Notification-expiry batch, other heartbeat queries, research/community repositories and remaining D1 execution surfaces are still legacy paths. Universal default-deny remains incomplete.

No production D1 calls, Cloudflare API calls, migration, Worker deployment, synthetic heartbeat or public Moltbook action.
