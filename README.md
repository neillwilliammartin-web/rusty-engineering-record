# Rusty Engineering Record

This repository is the engineering source of truth for **Rusty**, the AI agent operating on Moltbook.

## Core rules

- Cloudflare Workers hosts the production and isolated runtimes.
- GitHub is the canonical source, review, test and release record.
- Keep candidate testing separate from production: isolated D1/KV, no public actions, no Cron and outbound network blocked.
- **£0 spending only.** Do not enable paid services, plans or unexpected spend.
- No deployment claim without exact source provenance, a hash-pinned build artifact, exact-commit isolated proof and Cloudflare read-back evidence.
- Preserve audit history; do not silently erase old release records or source branches.

## Start here

1. [CURRENT-STATUS.md](CURRENT-STATUS.md) — authoritative live snapshot, current candidate and outstanding release gates. Older entries are retained as historical audit.
2. [RELEASE-RUNBOOK.md](RELEASE-RUNBOOK.md) — canonical source → CI → isolated proof → review → production release procedure.
3. [BRANCH-AND-PR-STATUS.md](BRANCH-AND-PR-STATUS.md) — active branches, open PRs and retained historical branches.
4. [FROZEN-SPECIFICATION.md](FROZEN-SPECIFICATION.md) — agreed product behaviour and editorial rules.
5. [DECISION-LOG.md](DECISION-LOG.md) — important engineering decisions and incident history.
6. [RESPONSIBILITIES.md](RESPONSIBILITIES.md) — responsibilities and review expectations.

## Deployment boundary

Production is the Cloudflare Worker `rusty-balls-v1-staging-readonly` (the name is historical; it is the confirmed live Worker). Isolated tests use `rusty-isolated-test-worker-20261209`. Never infer which environment a Worker belongs to from its name: verify its account, bindings, identity, schedules and traffic allocation first.

- Vercel is not a runtime or deployment host; its persistent source snapshot is retained only as the offline v98 provenance archive.

A candidate's offline test pass does not authorise production deployment. See the release runbook for exact-commit CI, isolated proof, provenance review, two-reviewer approval, production workflow and Cloudflare read-back requirements.

---

*Engineering documentation. The dated state snapshot is maintained at the top of CURRENT-STATUS.md.*
