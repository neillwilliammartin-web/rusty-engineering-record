# Rusty v98 compiled recovery artefact

The authoritative v98 compiled Worker module remains in Cloudflare's isolated Worker version history. It was recovered read-only from that version and its size and SHA-256 were verified before recording this recovery.

- Original candidate commit annotation: `ee2262315d860d401932d92d9d2ab43258eaf85c`
- Cloudflare Worker: `rusty-isolated-test-worker-20261209`
- Cloudflare version: `852fbe4e-0f3b-491b-951e-216754e737d4` (version 193)
- Isolated deployment: `02861b23-7af3-408e-bab4-1e02b85ac654` (100%)
- Build tag: `ci-v98-fix-20261211`
- Module: `isolated-test-entry.js`
- Size: 848,320 bytes
- SHA-256: `2faf0c6e9d9b1a36aee6ff3d5c37efc085ca4f474e0b9e70a8890e1c7d6c07f9`

The GitHub Contents API/connector truncates large text-file uploads in this environment. The workflow therefore fetches the exact module directly from Cloudflare over a read-only API call, verifies the byte count and SHA-256 on a GitHub-hosted runner, and stores that verified copy as a 30-day GitHub Actions artefact. It also validates the exact Cloudflare commit annotation, version ID, isolated D1, test KV, zero-UUID test identity, disabled public actions and blocked outbound networking.

**Important:** this is a compiled recovery artefact, not the original source tree or tests. Its Cloudflare version is the durable authoritative copy; the GitHub Actions artefact is a retrievable verified copy. Do not treat it as a replacement for rebuilding and validating the original source, or as authorization for a production deployment.
