# D1 migration runner dependency-install correction

**Recorded:** 2026-12-30T04:00:00Z

The first controlled-runner attempt, GitHub Actions run [52675310926](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52675310926), stopped at dependency installation. The immutable reviewed migration commit does not contain a `package-lock.json`, so `npm ci` could not install Wrangler. The job never reached the migration staging or D1 apply steps; no production D1 schema or data was changed.

The workflow now installs Wrangler from the current repository root, where the committed lockfile is present, while still copying exactly one migration SQL file from the pinned reviewed commit. This keeps the migration source immutable and the toolchain locked. The next run must pass dependency installation and exact source verification before it can reach the D1 apply step.
