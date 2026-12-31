# Notification admission test-fixture failure — pre-change audit

**Recorded:** 2026-12-30T19:10:30.354Z UTC  
**PR:** #1611  
**Reviewed candidate head:** `685757f62e3744506564e00bd020aa138d95df1c`

## Finding

Source CI run `52820312112` failed two provider-boundary tests:
- `notification ID and heartbeat-event reads reject invalid bindings before provider prepare`
- `notification cursor delete writes reject invalid bindings before provider prepare`

Both failures are caused by test fixtures that use a double-escaped JavaScript Unicode sequence (`\\u0000`). That constructs the literal six-character text rather than a runtime NUL, so the identifier validator correctly accepts it. The production validator is not shown to be defective by these failures.

## Planned correction

Change only the two test fixture literals to a single JavaScript Unicode escape (`\u0000`), which creates an actual NUL in the runtime string. Keep the production validation unchanged. Re-run exact-head Source CI and all candidate checks.

No production D1 query, Cloudflare API call, Worker deployment, Workflow dispatch, synthetic heartbeat, challenge replay or public Moltbook action was performed.
