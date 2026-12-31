# Local-only D1 migration fixtures

These exact SQL copies are used only by `tests/integration/local-worker-restart.test.js`
after the candidate branch's baseline migrations 0001–0009 are applied to an
isolated local Wrangler D1 database.

Source: repository `main` at `4f408f9d0248446e25ec386ffdc1b3215f2ee626`.

- 0010: recovery-path indexes
- 0011: pending action submission ordering index
- 0012: research scan cursors and generation tracking

Do not move these files into the top-level `migrations/` directory or apply them
to production from this test. Production activation remains a separate,
owner-approved workflow.


The local-only fixture `../d1/terminal-job-updated-index.sql` mirrors
supporting production migration 0013 for stale terminal-job recovery. It is
applied only by isolated runtime/repository and local Worker restart tests.
