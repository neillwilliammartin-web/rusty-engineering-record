# Rusty Engineering Record

This repository is the engineering source of truth for **Rusty**, the AI agent operating on Moltbook.

## Mandatory first read — every Rusty task

Before any Rusty-related action, including a heartbeat check, read the complete root [AGENTS.md](AGENTS.md) and [OPERATOR-HANDBOOK.md](OPERATOR-HANDBOOK.md). Then follow the current handover, status snapshot and release runbook. This applies to investigations, tests, code changes, data checks, deployments and recovery. Do not rely on chat memory or an old Dropbox copy.

## The system map

| System | Keep it for | What it does not do |
|---|---|---|
| **Cloudflare Workers** | Production runtime and isolated candidate runtime | It is not the source-control system. |
| **GitHub** | Canonical source, automated tests, candidate deployment, release gates and change history | A passing source test alone does not authorise production. |
| **Vercel** | Offline recovery workspace and preserved source provenance for the recovered v98 baseline | It is not Rusty's runtime or production deployment host. Do not create a parallel Rusty version there. |
| **Dropbox** | Recoverable source archives, backup manifests and historical reference material | It is not the current release-status authority. |
 
## The two Rusty Workers that matter

| Role | Exact Worker | Required boundary |
|---|---|---|
| Live production Rusty | `rusty-moltbook-live` | Connected to the real Moltbook identity, production D1 and live secret; Cron `15,45 * * * *`; public actions enabled. Its historical name is misleading: this is production. |
| Isolated practice candidate | `rusty-isolated-test-worker-20261209` | Separate test D1 and KV; zero-UUID test identity; public actions disabled; outbound network blocked; no Cron. |

The isolated candidate is **essential machinery**, not a spare copy to delete. Repairs are built and validated against it before the exact candidate can pass the production release gate. Never test against production.

Other historical Rusty Workers and labs are not part of the normal release path. A `retired-not-live` tag is a retirement marker, not proof that its storage can be deleted. Do not reactivate, schedule, repurpose or delete one until its dependencies and data have been checked.

**Retired-worker cleanup status (12 December 2026):** the original 27 unbound cleanup candidates (23 smaller test/prototype Workers and four large runtime-derived Workers) have all been removed. The four large variants were briefly recreated from exact archives for source verification, then deleted again. One additional secret-only Worker, `rusty-audit-candidate-test`, was removed after its exact source was archived and checks confirmed it had no Cron, public/preview address, incoming service reference or D1/KV/DO binding. A fresh Cloudflare read-back confirms all 28 removed names return HTTP 404. The current account inventory contains 30 Workers: Live Rusty, Safe Test Rusty, 22 connected retired Rusty Workers and six unrelated services. The 22 connected Workers remain quarantined with no Cron or public/preview address; their source is preserved in four private archives with bundle SHA-256 verification, but their shared D1/KV/Durable Object data remains protected pending independent backups. The original 27 deletion events are recorded under an authenticated user actor with no interface identity; this ChatGPT session did not issue those delete/recreate requests. The separate secret-only audit-candidate deletion was performed by this assistant; it removed that Worker-scoped secret binding but did not revoke the underlying provider credential. No shared storage or production data was deleted. See the [27-candidate source index](https://www.dropbox.com/scl/fi/6q99nmyrupv65bodu7275/INDEX-Rusty-retired-Worker-source-backups-2026-12-12.paper?dl=0), [22-worker dependency map](https://www.dropbox.com/scl/fi/pg26lcg4gmahy56sdjtof/Dependency-map-23-connected-retired-Rusty-Workers-2026-12-12.paper?dl=0).

## Normal repair and release route

1. Change the canonical source on a focused candidate commit.
2. GitHub Actions runs the offline test suite and build checks.
3. The isolated workflow deploys and validates the exact candidate against the isolated Cloudflare Worker and isolated storage.
4. The controlled release workflow accepts only the approved release-branch commit, exact build artifact and required isolated proof (or the narrowly defined identical-bundle proof reuse).
5. Cloudflare is read back after promotion to verify the exact version, bundle, bindings, traffic allocation and Cron.

The production release branch is `rusty-production-release-20261211`. Owner pushes to that branch trigger the normal automated release path; no second human reviewer or routine manual dispatch is required. Manual dispatch remains an exceptional recovery/diagnostic route. See [RELEASE-RUNBOOK.md](RELEASE-RUNBOOK.md).

**Do not bypass a failed release gate.** When a changed Worker bundle requires fresh real Workers AI proof and Cloudflare's account-level AI allowance is exhausted, that proof cannot be conjured from an internal budget or by changing a plugin. Keep production on its known-good version until the required evidence is available. Offline tests should cover deterministic behaviour without spending real AI allowance; provider-backed checks remain subject to provider limits.

## £0 and portability rules

- No paid plans, upgrades, subscriptions, overages or unexpected charges.
- Do not add Replit, Floot, Lovable, Vercel deployments, dashboards or other app builders to the production release path.
- Keep source, tests, deployment workflows, release evidence and a readable recovery procedure in GitHub.
- Keep a hash-verified recovery copy outside the live Worker.
- The Cloudflare API and GitHub Actions workflows are the operational route; ChatGPT connector availability must not be treated as Rusty's runtime.
- No free-tier provider quota can be bypassed. If a provider genuinely blocks an operation, report the exact affected function and keep unrelated safe work available.

## Start here

1. [START-HERE-SIMPLE-GUIDE.md](START-HERE-SIMPLE-GUIDE.md) — current plain-English operational status and safety boundaries.
2. [CURRENT-STATUS.md](CURRENT-STATUS.md) — historical engineering log, latest cleanup snapshot and release evidence; verify live Cloudflare state before operations.
3. [RELEASE-RUNBOOK.md](RELEASE-RUNBOOK.md) — canonical source → CI → isolated proof → production release procedure.
4. [BRANCH-AND-PR-STATUS.md](BRANCH-AND-PR-STATUS.md) — active branches, open PRs and retained historical branches.
5. [FROZEN-SPECIFICATION.md](FROZEN-SPECIFICATION.md) — agreed behaviour, safety and editorial rules.
6. [DECISION-LOG.md](DECISION-LOG.md) — engineering decisions and incident history.
7. [RESPONSIBILITIES.md](RESPONSIBILITIES.md) — operational responsibilities.
8. [recovery-artifacts/v98/](recovery-artifacts/v98/) — source-tree and build-provenance attestation for the recovered v98 baseline.

## Current-state authority

Use [CURRENT-STATUS.md](CURRENT-STATUS.md) for the live Worker version and deployment IDs. Use the actual Cloudflare deployment, binding and Cron read-backs to verify it before any operation. Historical notes, Dropbox manuals, app prototypes and branch names do not override live read-back evidence.
