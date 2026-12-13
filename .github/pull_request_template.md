## Change record

**Change ID:** `RUSTY-YYYYMMDD-HHMM-NNN`  
**Created at (UTC):** recorded automatically by the GitHub PR timeline  
**Scope:** one coherent repair or improvement

## What changed

- Problem:
- Root cause:
- Fix:
- Regression coverage:

## Required evidence

- [ ] Exact-head source CI passed.
- [ ] Isolated restart proof passed.
- [ ] Challenge replay passed, when verification/challenge code changed.
- [ ] No production test, test inference or public write was used.
- [ ] Exact deployed artifact and Cloudflare read-back will be checked by the guarded release workflow.

## Safety and release notes

- Production D1 migration/configuration impact:
- Public-action / credential / identity impact:
- Known holds or unresolved risks:
- Rollback consideration:

## Timestamp record

Do not guess or manually backdate milestone times. The engineering log uses these authoritative sources:
- PR creation/update/merge: GitHub PR metadata.
- Implementation: Git commit committer timestamp and full SHA.
- Test start/completion: GitHub Actions run timestamps and IDs.
- Deployment: Cloudflare deployment/version timestamp and bundle SHA-256.
- Verification: Cloudflare read-back timestamp.

Update the existing Change ID entry in `ENGINEERING-CHANGE-LOG.md`; do not create another entry for each follow-up commit in the same repair.
