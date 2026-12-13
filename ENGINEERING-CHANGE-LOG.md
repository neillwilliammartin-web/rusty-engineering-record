# Rusty Engineering Change Log

**Timestamp format:** UTC ISO 8601 with milliseconds, always ending in `Z`.  
**Rule:** one entry per coherent repair/change. Keep the same Change ID from initial work through deployment verification. Do not backdate or estimate timestamps.

## Timestamp sources

| Event | Source of truth |
|---|---|
| Change created / PR updated / PR merged | GitHub pull-request `created_at`, `updated_at`, `merged_at` |
| Code implemented | Git commit `committer.date` and full commit SHA |
| Test started / completed | GitHub Actions run `created_at`, `updated_at`, run ID and conclusion |
| Worker deployed | Cloudflare deployment/version `created_on`, version ID and bundle SHA-256 |
| Deployment verified | Timestamp of the successful Cloudflare read-back |

If a value is not yet available, write `pending`. If a milestone does not apply, write `not applicable`. If an old timestamp cannot be recovered, write `not captured`; never invent one. GitHub, Actions, Cloudflare and D1 metadata take precedence over prose.

## Active and recent changes

### RUSTY-20261213-0331-001 — Streamline engineering workflow and standardise timestamps

- **Status:** in progress; documentation/process change only.
- **Created at (UTC):** `2026-12-13T03:31:25.667Z`
- **Last updated at (UTC):** `2026-12-13T03:32:24.322Z`
- **Working branch:** `candidate/engineering-workflow-timestamps-20261213`
- **Base release commit:** `265a81867fc3b4073d6347b60075c246d92a361a`
- **Pull request:** [#187](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/187), created `2026-12-13T03:31:46Z`
- **Implementation commit:** `21af09263e870e425d0e9f6d6976ca7db264e9a9` (initial commit; branch rebased onto latest release head below)
- **Rebased commit:** pending
- **Tests:** documentation-only review; no runtime code, tests, production D1 or Worker configuration changed in this change.
- **Deployment:** not applicable; this change does not deploy Rusty.
- **Scope:** one-PR repair workflow, exact-SHA retry rules, timestamp source standard, PR template and lifecycle log.
- **Follow-up:** remove duplicated offline-suite execution only through a separate reviewed workflow refactor. Until then, all existing gates remain mandatory.

## New entry template

Copy this shape for the next coherent change and assign the next unused Change ID:

```text
### RUSTY-YYYYMMDD-HHMM-NNN — Short change title
- Status:
- Created at (UTC):
- Last updated at (UTC):
- Working branch:
- Pull request:
- Implementation commit:
- Source CI run:
- Isolated proof run:
- Challenge replay run (if applicable):
- Merged at (UTC):
- Deployed at (UTC):
- Cloudflare Worker version / deployment:
- Deployed bundle SHA-256:
- Verified at (UTC):
- Outcome / remaining holds:
```
