# Rusty v98 source-recovery register

**Disposition: reconstructed references only; production release remains blocked.**

This record distinguishes the exact production binary from the two editable source snapshots recovered from GitHub Actions artifacts. The recovered snapshots are useful engineering evidence, but neither is the original editable source for v98.

## Exact live production reference

- Cloudflare Worker: `rusty-balls-v1-staging-readonly`
- Live version ID: `1db9729f-c919-42e4-96b5-a154e26d651b`
- Traffic: 100%
- Cron: `15,45 * * * *`
- Recovered production bundle artifact: GitHub Actions artifact `16584827726`
- Bundle size: 838,362 bytes
- SHA-256: `3fe23ef587b15b0439e1a63f79759f1c2b0b4c8849b947fabb3de5761c1605e1`
- Cloudflare build annotation `workers/commit_sha`: `ee2262315d860d401932d92d9d2ab43258eaf85c`

The annotated commit `ee2262315d860d401932d92d9d2ab43258eaf85c` was not found as a Git commit object in the inspected repository. The recovered live artifact contained `index.js`, but no source map.

## Editable source snapshots recovered from build artifacts

| Snapshot | Artifact | Recorded source commit | Modules | Rebuilt bundle | SHA-256 |
|---|---:|---|---:|---:|---|
| Baseline reference | `16583933024` | `e2c69d9d3864db865a5f8dda8686feeea921ee22` | 55 | 808,894 bytes | `c65a32541328b0db23322fb2d31a9fc4955c1dab476d1843c85b4323874be62e` |
| Earlier candidate reference | `16584837769` | `a3287a0e9fb22ccee398f54464fd91dcd73f81b6` | 55 | 836,401 bytes | `fbc16ffe5a924bc81d5eb4efabb8eb4e8bab76e028c58768ab6c618d8060b9a7` |

Both recovered source maps are version 3 and contain 55 `sources` entries with 55 `sourcesContent` entries. Both snapshots use the same 55 module paths; 11 module contents differ between the two revisions.

Source-map SHA-256:
- Baseline map: `3ff8f90af028f958f336747cb741726a40c9fea1c28c34b091c1440a0744a63d`
- Candidate map: `bdf626f64727d2b8dca83881962e7ad1a6e3b0383289e47c80405bca1d654452`

As an independent provenance check, the embedded `src/platform/moltbook-notification-sync.js` content from each source map was converted to its Git blob SHA-1. The baseline content matched the GitHub file blob at `e2c69d9d3864db865a5f8dda8686feeea921ee22`; the candidate content matched the GitHub file blob at `a3287a0e9fb22ccee398f54464fd91dcd73f81b6`.

## What the comparison proves—and what it does not

The build-artifact comparison records link both rebuilt snapshots to the exact recovered live-v98 byte reference:

- Baseline comparison: `exactMatch: false`; rebuilt SHA `c65a3254…`; live SHA `3fe23ef5…`.
- Candidate comparison: `exactMatch: false`; rebuilt SHA `fbc16ffe…`; live SHA `3fe23ef5…`.

This proves the two editable snapshots have attributable Git provenance and were explicitly compared against the exact live v98 bundle. It also proves neither snapshot reproduces v98. The bundle-size differences (29,468 bytes for the baseline and 1,961 bytes for the earlier candidate) are not evidence of semantic equivalence.

**It does not prove which source commit produced v98, nor does it prove that either snapshot is an ancestor or complete reconstruction of v98.** The missing annotated Git object and missing live source map leave that provenance gap open.

## Release decision and recovery requirements

1. Do not call either snapshot “the v98 source”.
2. Do not promote a candidate merely because it is based on one of these snapshots or because its tests pass.
3. Keep the exact live v98 bundle and its SHA-256 as the immutable production comparison reference.
4. Re-open source recovery if the original Git object pack, build workspace, source map, or CI artifact containing the v98 build inputs is found.
5. Before production promotion, either recover and reproduce the original v98 bundle exactly, or complete a separately reviewed reconstruction dossier that explains every source/build difference, proves the required runtime and data compatibility, and has an explicit release approval. A non-matching bundle hash by itself is not a sufficient reconstruction proof.

No production Worker, deployment percentage, Cron setting, binding, D1 row, or public Moltbook content was changed during this recovery work.
