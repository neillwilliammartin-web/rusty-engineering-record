# Rusty source recovery and validation

Date: 2026-12-10

- Source branch: `rusty-cpu-preflight`, commit `f858376`.
- GitHub review branch: `rusty-cpu-preflight-20261210`, head `f85837601b12dba7974d06efb38a649e7a0c837c`.
- Source inventory: 57 source files; test inventory: 67 test files.
- Full offline suite: **687 passed, 0 failed, 0 skipped**.
- Production Wrangler dry-run: succeeded, 725.48 KiB upload / 176.03 KiB gzip. It targets live D1 and has public actions enabled. Dry-run only; do not deploy without the Cron/config release gate.
- Isolated Wrangler dry-run: succeeded, 708.27 KiB upload / 172.42 KiB gzip. It uses isolated D1 and TEST_KV, zero-UUID test identity, and public actions disabled. Dry-run only.
- The D1-only off-mode preflight is in this candidate; its real Cloudflare CPU benefit remains unproven until isolated deployment and version-filtered CPU telemetry.
- No live Worker deployment, Cloudflare setting change, D1/KV write, or public Moltbook action was performed during recovery.

Hosting direction: GitHub for source and review; Cloudflare Workers + D1 for runtime and state. Vercel was used only to recover and publish this source and should be retired after the GitHub/Cloudflare workflow is independently verified.
