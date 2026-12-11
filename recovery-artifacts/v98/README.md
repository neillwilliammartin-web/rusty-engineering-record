# Rusty v98 compiled recovery artefact

This is the compiled Worker module retrieved read-only from Cloudflare's isolated Rusty Worker after the Vercel build sandbox stopped.

- Original candidate commit annotation: `ee2262315d860d401932d92d9d2ab43258eaf85c`
- Cloudflare Worker: `rusty-isolated-test-worker-20261209`
- Cloudflare version: `852fbe4e-0f3b-491b-951e-216754e737d4` (version 193)
- Isolated deployment: `02861b23-7af3-408e-bab4-1e02b85ac654` (100%)
- Build tag: `ci-v98-fix-20261211`
- Module: `isolated-test-entry.js`
- Size: 848320 bytes
- SHA-256: `2faf0c6e9d9b1a36aee6ff3d5c37efc085ca4f474e0b9e70a8890e1c7d6c07f9`

The SHA-256 and byte length match the original recorded v98 bundle exactly. Cloudflare metadata also records the exact source commit annotation.

**Important:** this is a compiled Worker bundle, not the original source tree or tests. Use it as a forensic/recovery artefact only; do not treat it as a replacement for rebuilding and validating the source. The Worker from which it was recovered uses isolated D1 and TEST_KV, a zero-UUID test identity, public actions disabled, and outbound networking blocked. This file does not authorise a production deployment.
