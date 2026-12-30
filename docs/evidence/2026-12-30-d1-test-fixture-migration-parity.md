# D1 test fixture migration parity

**Recorded:** 2026-12-30T04:22:00Z

The Worker release workflow deliberately rejects any changed file under `migrations/`; production D1 schema changes are applied separately through reviewed, guarded migration workflows. Therefore the consolidated Worker PR must not carry migration 0010 or 0011.

The in-memory runtime-factory test fixture now applies historical migrations 0001–0009, then creates the already-applied recovery indexes inline using the post-0011 key order. This keeps the fake D1 schema aligned with production without adding migration files to the Worker release PR.

The actual production schema remains managed by PR #1616 / migration 0010 and PR #1626 / migration 0011. No Cloudflare resource or production D1 schema was changed by this fixture correction.
