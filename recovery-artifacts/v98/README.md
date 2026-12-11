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


## Live production v98 compiled bundle — read-only recovery

A second, independent read-only retrieval was made directly from the live production Worker after confirming that v98 was the active 100% deployment. The live module is distinct from the isolated test entrypoint above.

- Production Worker: `rusty-balls-v1-staging-readonly`
- Version: `98`
- Version ID: `1db9729f-c919-42e4-96b5-a154e26d651b`
- Production deployment ID: `04227c47-0996-4a36-94b1-d1aa31caf811` (100%)
- Commit annotation: `ee2262315d860d401932d92d9d2ab43258eaf85c`
- Module: `index.js`
- Size: `838,362` bytes
- SHA-256: `3fe23ef587b15b0439e1a63f79759f1c2b0b4c8849b947fabb3de5761c1605e1`
- Production D1 binding: `7d3e71bd-77c5-4840-9e72-f38686a900b6`
- AI binding present; secret binding name present (secret value never read); public actions enabled; Cron `15,45 * * * *`.

The workflow now independently checks the exact production version, commit annotation, 100% deployment, production D1/AI/secret binding types, public-action setting, Cron schedule and compiled module hash. It archives the verified production module as a 30-day GitHub Actions artefact. This is read-only: it does not deploy, change bindings, read secret values, write to D1, or call Moltbook.

**Provenance limitation remains:** the compiled production bundle is now recoverable and hash-verifiable, but this does not recreate the original source tree or prove that the missing Git commit object exists in this repository. Treat the bundle as an immutable production reference, not as editable source or as permission to deploy a reconstructed candidate.


### Automated recovery verification evidence

- Workflow run: [48899214791](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48899214791) — **success** on exact branch head `10505007527a36dff28fed9c058bffa62700d5a0`.
- Both jobs passed: immutable isolated v98 version/deployment verification and live production v98 metadata/configuration/module verification.
- Archived artifact: `rusty-v98-compiled-live-production-worker` (GitHub artifact ID `16580424247`), available until 2027-01-10.
- GitHub artifact archive SHA-256: `f6fcebc0c68ddb762d971b93995329e21220799855205a5a2b525d108a20cdf9`.

The 838,362-byte figure is the UTF-8 byte count used for the module SHA-256 check (not JavaScript UTF-16 string length).
