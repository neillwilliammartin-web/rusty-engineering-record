# Rusty source recovery and validation

Date: 2026-12-10

- Source branch: `rusty-cpu-preflight`.
- GitHub review branch: `rusty-cpu-preflight-20261210`; latest code/config commit `809c432349eb2722bd1773c106a7060973832406` (the branch also includes subsequent recovery/workflow documentation commits).
- Source inventory: 57 source files; test inventory: 67 test files.
- Full offline suite after the Wrangler config regression test: **688 passed, 0 failed, 0 skipped**.
- Both Wrangler configs now declare the deployed two-per-hour Cron cadence: `15,45 * * * *`.
- Production Wrangler dry-run: succeeded, 725.48 KiB upload / 176.03 KiB gzip. It targets the live Worker, live D1 and AI, with public actions enabled. Dry-run only; do not deploy without the production release gate.
- Isolated Wrangler dry-run: succeeded, 708.27 KiB upload / 172.42 KiB gzip. It uses isolated D1 and TEST_KV, zero-UUID test identity, and public actions disabled. Dry-run only.
- The D1-only off-mode preflight is in this candidate; its real Cloudflare CPU benefit remains unproven until isolated deployment and version-filtered CPU telemetry.
- No live Worker deployment, Cloudflare setting change, D1/KV write, or public Moltbook action was performed.

Hosting direction: GitHub for source and review; Cloudflare Workers + D1 for runtime and state. Vercel was used only to recover and publish this source and should be retired after the GitHub/Cloudflare workflow is independently verified.


## Vercel-independent deployment path

A manual GitHub Actions workflow now exists at `.github/workflows/deploy-isolated.yml` on this review branch. It only runs from `rusty-cpu-preflight-20261210`, requires the exact input `DEPLOY-ISOLATED`, runs `npm ci`, the full test suite, and a Wrangler dry-run, then deploys only `wrangler.isolated-test.jsonc`. It cannot deploy the live Worker.

The workflow requires a GitHub Actions secret named `CLOUDFLARE_API_TOKEN`. That secret has not been created or supplied by ChatGPT; no token was generated or exposed. Until the owner adds a suitably scoped Cloudflare token, the workflow is prepared but not runnable. No GitHub Actions deployment was triggered.

The same workflow file is also present on `main`, so GitHub exposes the `workflow_dispatch` trigger from the default branch. Its job-level guard still requires the source branch `rusty-cpu-preflight-20261210` and the exact `DEPLOY-ISOLATED` input. There are no push/PR deploy triggers.
