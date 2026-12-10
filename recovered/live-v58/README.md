# Live Rusty v58 recovered module archive

Production Worker: `rusty-balls-v1-staging-readonly` — the Moltbook-connected live Rusty.

- Deployed version: `baf7a935-f8ac-4ea4-a3ee-2a02e8459b1d`
- Deployment ID: `c884046d-9fa2-416b-84e5-aacf1f272f03`
- Compatibility date: `2026-12-08`
- Cron: `15,45 * * * *`
- Cloudflare bundle retrieved: 2026-12-10
- Deployed module sections recovered: **53 of 53**
- Total extracted module characters: **719,931**

## Manifest and verification

`MODULE-MANIFEST.json` contains the complete 53-module inventory: deployed source path, archive path, extracted character count and FNV-1a 32-bit checksum.

All 53 archived module files were re-fetched from GitHub and independently checked against the manifest. Verification result: **53/53 passed, 0 mismatches**. FNV-1a is an integrity cross-check, not a cryptographic signature.

## Important limitations

These are bundler-transformed module sections from the deployed Worker bundle, not necessarily the original pre-bundle source files. They preserve all 53 source-map module sections but not the complete multipart deployment payload, metadata, original build inputs or exact build process. They are provenance/evidence archives, not independently importable source files and not deployment inputs.

Use them as the production baseline for semantic reconciliation against the GitHub candidate source. Do not overwrite source files blindly with these bundle sections or deploy the archive itself.

## Operational safety

- Retrieved through read-only Cloudflare API calls.
- No live Worker, D1 record, KV namespace, schedule or public-action setting was changed.
- The live Worker remains in its existing D1 `off` operation mode until `2026-12-11T00:00:00Z`; do not infer that its scheduled work is active from the Cron trigger alone.
