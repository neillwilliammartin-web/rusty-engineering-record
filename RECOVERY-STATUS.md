> **Historical source-recovery snapshot — 10 December 2026.** This records the initial 688-test recovery baseline and old candidate configuration. It is not the current release or production status. Use [CURRENT-STATUS.md](CURRENT-STATUS.md), [WORK-RESUME-STATE.md](WORK-RESUME-STATE.md) and [RELEASE-RUNBOOK.md](RELEASE-RUNBOOK.md) for current facts and actions.

---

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


## Isolated scheduled-path correction — 2026-12-10

Review found the isolated entrypoint did not export a scheduled handler even though its Wrangler config declared Cron triggers. This would have made a deployment unsuitable for scheduled CPU validation. The entrypoint now wires `createScheduledHandler` through `createWorker` and the D1-only `readOperationModePreflight`, while creating the runtime with the isolated fake AI binding and outbound-fetch blocker. Public actions remain disabled.

A regression test calls the isolated scheduled entrypoint with an off-mode D1 marker and proves it returns `stay-off` with zero runtime steps and zero public writes. Latest GitHub Actions run [48572339753](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48572339753) passed:
- **689 tests passed, 0 failed, 0 skipped**.
- Production dry-run passed (725.48 KiB / 176.03 KiB gzip).
- Isolated dry-run passed (733.62 KiB / 178.09 KiB gzip); isolated D1, TEST_KV and public-actions=false were confirmed.
- No deployment occurred.

The candidate is now eligible for the next isolated-only deployment gate, subject to owner adding the `CLOUDFLARE_API_TOKEN` Actions secret and approving the manual workflow. It is not ready for live deployment. Actual scheduled CPU behaviour still requires deployment and Cloudflare telemetry.


## Cron replay event-ID collision fix — 2026-12-10

Read-only inspection of the deployed isolated D1 showed operation mode `paused` after a heartbeat recorded `heartbeat event ID conflict`. The source generated worker-run IDs deterministically from `scheduledTime`; a repeated delivery at the same scheduled time could therefore reuse event IDs even if the retry produced different event data.

The scheduled handler now adds a per-execution UUID to each worker-run ID while retaining the scheduled time and step number for correlation. A regression test invokes the same scheduled controller twice and verifies distinct worker-run IDs. This prevents the specific same-scheduled-time ID reuse pattern; the exact historical conflicting event payload is not proven from stored data.

Latest CI [48573474156](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48573474156) passed:
- **690 tests passed, 0 failed, 0 skipped**.
- Production dry-run passed (725.54 KiB / 176.05 KiB gzip).
- Isolated dry-run passed (733.68 KiB / 178.11 KiB gzip).
- Isolated config explicitly keeps observability/logs/traces/issues enabled and redacts query strings.
- Isolated D1 and TEST_KV remain separate; public actions remain false.

The isolated D1 pause state was only read, not modified. No Cloudflare deployment or production data write occurred.
