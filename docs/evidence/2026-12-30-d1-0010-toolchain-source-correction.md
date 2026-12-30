# D1 migration runner toolchain-source correction

**Recorded:** 2026-12-30T04:01:00Z

The second controlled-runner attempt, GitHub Actions run [52675461734](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52675461734), also stopped before any D1 API call. The repository's main branch does not contain a package manifest or lockfile, so running `npm ci` from the root was invalid. No migration staging or production D1 write occurred.

The correct locked toolchain is in the exact production release branch commit `b5e0248095ff46fc4933b48b5b759b023c206d50`: it pins Wrangler `4.172.1` and includes its npm lockfile. The runner now checks out that immutable toolchain source separately, installs from its lockfile, and applies the immutable migration SQL from the independently pinned reviewed migration commit `43050f803f7639f5cb6d918b2866274b2ad2ecdb`.

The migration still targets only Rusty's existing production D1 database. The next workflow run must pass dependency installation and exact-source checks before it can reach the migration apply step.
