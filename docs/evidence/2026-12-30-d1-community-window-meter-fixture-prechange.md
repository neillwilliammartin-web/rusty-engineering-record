# Shared-meter community catalogue regression — pre-change record

**Recorded:** 2026-12-30T14:00:05.235Z UTC  
**Branch:** `fix/rusty-d1-governor-20261230`  
**PR:** #1611  
**Exact head reviewed:** `dda51028660edffc2a7954b50fcf08103f36bc71`

## Finding

The exact-head Source CI and fast-feedback workflows both failed in the same test: `community action budget repository reports D1 usage through the shared meter adapter`. The community repository now correctly calls `prepareAdmitted` for the two newly catalogued bounded-window reads, but the test's metered wrapper was constructed without the catalogue option. It therefore failed closed with `d1-query-catalogue-unavailable` before the provider was called.

This is a test-fixture wiring defect, not evidence that production runtime wiring is missing: the heartbeat runtime supplies the combined catalogue. The fix must make the shared-meter test fixture supply the community catalogue while retaining the same usage-meter assertions.

## Safety

Only the offline test fixture and its audit record are in scope. No production D1, Cloudflare API, Worker, migration, heartbeat or Moltbook action is authorised or performed.
