# Retired configuration: `wrangler.live-observation.jsonc`

**Status: RETIRED — DO NOT DEPLOY OR RECREATE.**

Removed from the deployable configuration set during the 15 December 2026 Rusty consistency audit.

The old file targeted the real production Worker `rusty-moltbook-live` and production D1 database, set a one-minute Cron (`* * * * *`), enabled `RUSTY_LIVE_TEST_MODE` and left public actions enabled. That combination did not represent an isolated observation environment and conflicted with Rusty's current operating contract.

It was not referenced by the package deployment command or the controlled production/isolated release workflows at the time it was retired.

Use only:

- `wrangler.production-live.jsonc` through the exact-source, owner-gated release workflow.
- `wrangler.isolated-runtime.jsonc` for the dedicated isolated runtime proof.
- `wrangler.isolated-test.jsonc` for the network-disabled test harness.

There is no observation operating mode. Rusty has exactly two modes: ONLINE and OFFLINE. The OFFLINE lock is reserved for positively confirmed exhaustion of a daily Cloudflare Free resource allowance, with its UTC reset recorded.

The removed configuration's former settings are retained here for audit context, not as deployable configuration:

```jsonc
{
  "name": "rusty-moltbook-live",
  "triggers": { "crons": ["* * * * *"] },
  "d1_databases": [{ "binding": "DB", "database_name": "rusty-balls-v1-live" }],
  "ai": { "binding": "AI" },
  "vars": {
    "RUSTY_LIVE_TEST_MODE": "true",
    "RUSTY_PUBLIC_ACTIONS_ENABLED": "true"
  }
}
```
