# Community reservation-window query admission — post-change record

**Recorded:** 2026-12-30T13:57:24.043Z UTC  
**Branch:** `fix/rusty-d1-governor-20261230`  
**PR:** #1611

## Changes made

- Added exact catalogue entries `community-reservation-window-read` and `daily-usage-reservation-window-read`.
- The community query validates a canonical UTC day, a configured bucket, and the exact bucket MAX+1 limit.
- The shared-usage query validates one canonical UTC day and uses the fixed 1,001-row sentinel.
- Both query paths now use `prepareAdmitted` on the production metered D1 wrapper. Raw test adapters locally validate the same ID and bindings before preparing the exact catalogue SQL.
- Wired both entries into the heartbeat runtime's combined catalogue.
- Added a regression that rejects unknown bucket, invalid UTC day, and wrong binding count with zero provider prepare calls; a valid community query is admitted.
- Corrected the UTC date regex after source inspection before considering the slice ready for CI.

## Preserved behaviour

The existing indexed SQL predicates, MAX+1 limits, overflow errors, cache behaviour, and reservation sequencing remain unchanged. Generic helpers and other direct query sites remain out of scope and are not claimed admitted.

## Validation

The candidate workflows are being polled. No test or full-CI pass is claimed for the current head until GitHub reports completion for that exact commit.

## Safety

No live Cloudflare, production D1, migration, Worker deployment, synthetic heartbeat, challenge replay or public Moltbook operation was performed. PR #1611 remains draft and unmerged. Universal D1 admission remains a hard release blocker.


## Later CI checkpoint

The full source CI run `52764434438` completed successfully on earlier head `e82e7fcf2953ca0e499b4e9295472f01f42ef1ed`. It includes the heartbeat research-record admission and regression test, but predates the community-window catalogue changes recorded above. First-pass writing regression `52764434427`, independent watchdog `52764434450`, and offline CPU profile `52764434379` also succeeded on that earlier head. Fast PR feedback `52764434345` was cancelled and is not counted as a pass.

The current PR head is `031c43990e1d2012fb3e0f7587496b0615edbd1b`; no workflow run or combined status has yet been returned for that exact head. Therefore the community-window change remains unvalidated by CI.
