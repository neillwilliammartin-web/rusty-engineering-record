# Accidental default-branch evidence files — cleanup pre-change audit

**Recorded:** 2026-12-30T19:28:37.860Z UTC  
**PR:** #1611  
**Candidate branch:** `fix/rusty-d1-governor-20261230`

## Finding

Two newly created D1 cleanup evidence files were committed to the repository default branch `main` because the GitHub file-creation call omitted its branch argument:

- `docs/evidence/2026-12-30-unused-heartbeat-generic-helper-removal-postchange.md`
- `docs/evidence/2026-12-30-obsolete-heartbeat-event-batch-catalogue-postchange.md`

These files are new audit records, not original source refs or existing user documents. The intended destination is the PR #1611 candidate branch.

## Planned correction

1. Copy both exact file contents to `fix/rusty-d1-governor-20261230`.
2. Delete only these two newly created files from `main`, using their current blob SHAs.
3. Verify both files exist on the candidate branch and are absent from `main`.
4. Preserve all original refs, source files, tags, branches and other evidence.

No production resource or Cloudflare state is involved.
