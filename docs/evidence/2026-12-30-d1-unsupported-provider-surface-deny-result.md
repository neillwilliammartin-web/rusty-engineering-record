# Deny unsupported D1 provider execution surfaces — post-change audit

**Recorded:** 2026-12-30T13:33:05.345Z UTC  
**PR:** #1611  
**Source commit:** `d433722560c1844d0436e67621b72800107246b6`  
**Test commit:** `259eba9a9d2fd83883bd486ff39a8b55daec48f3`

## Change made

- Metered statement `.raw()` now rejects with `d1-operation-not-admitted:raw` before calling the provider.
- Metered database `.exec()` now rejects with `d1-operation-not-admitted:exec` before calling the provider.
- Metered database `.withSession()` now rejects with `d1-operation-not-admitted:withSession` before opening a provider session.
- Added a fake-provider regression asserting all three provider methods receive zero calls and the meter remains unchanged.
- Kept `.all()`, `.run()`, native `.first()` and `.batch()` behaviour unchanged.

## Validation boundary

- Source and test patch were re-read at exact head `259eba9a9d2fd83883bd486ff39a8b55daec48f3`.
- A fresh CI run is still required; this patch is not called validated until the exact-head source CI passes.
- This closes three unsupported provider surfaces only. It does not provide universal deny-before-execution admission for `.prepare()`, `.all()`, `.run()`, native `.first()` or `.batch()`. That remains a hard release blocker.
- No production D1 access, Cloudflare API call, migration, Worker deployment, synthetic heartbeat or Moltbook public action occurred.
