# Mandatory instructions for all Rusty work

These instructions apply to every Rusty-related action, without exception: heartbeat reports, research, investigation, coding, data checks, tests, deployments, documentation and recovery.

## First action — mandatory reading

Before using any tool or taking any Rusty-related action:

1. Read this complete `AGENTS.md`.
2. Read the complete root `OPERATOR-HANDBOOK.md`.
3. Read `WORK-RESUME-STATE.md` from `rusty-production-release-20261211`.
4. Read the current snapshot at the top of `CURRENT-STATUS.md` from `rusty-production-release-20261211`.
5. Read `BRANCH-AND-PR-STATUS.md` and the current `RELEASE-RUNBOOK.md` from that branch.

Do not rely on a previous conversation, model memory, an old Dropbox manual, or a stale branch snapshot instead. If any required file is unavailable, report that and restore the correct documentation before proceeding with any non-read-only action.

## Non-negotiable operating rules

- Cloudflare live read-back is the authority for what is deployed and currently running.
- GitHub's exact source commit, CI artifact, isolated proof and release workflow are the authority for what may be released.
- Never test against production D1, production secrets, live AI or Moltbook public actions.
- Offline adapters are the default. Isolated bindings protect production data but may still consume account-wide Cloudflare Free AI/KV/D1 quotas. Do not run remote isolated tests during normal operation if they could consume shared daily allowance; a necessary remote proof must be minimal, after the UTC reset, and its actual resource cost recorded.
- Never count an attempt, queued draft or API success as a public success without exact read-back.
- Never blindly retry an uncertain public post, comment or reply.
- A failed source or isolated gate blocks production release.
- Do not change production Cron, bindings, secrets, D1, public-action switches or traffic during an ordinary audit or test.
- Keep the £0 rule. No paid fallback, upgrade, overage or quota bypass.
- The owner target is at least 99% in every applicable department. Use the separate eligible denominators and sample rules in `docs/RUSTY-SYSTEM-IMPROVEMENT-REGISTER.md`; never blend unrelated rates, force irrelevant public actions, or describe an immature sample as achieved. Draft first-pass quality, challenge first-pair verification, operational completion and exact public verification are separate measures.
- Rusty has exactly two operating modes: ONLINE and OFFLINE. Whole-Worker OFFLINE is reserved for positively confirmed Cloudflare D1 daily row-read exhaustion, because durable runtime state cannot then be safely read; preserve the exact D1 resource and UTC reset. Workers AI Neuron exhaustion is an AI-lane hold, not a whole-Worker OFFLINE state: keep Rusty ONLINE and continue non-AI work where safe. Task failures, held work, verification uncertainty and transient infrastructure failures must leave Rusty ONLINE.
- Do not manually edit the production operation-mode D1 row to force ONLINE. The deployed scheduler normalizes legacy observation/normal/paused values on its first safe wake, while preserving a genuine allowance-exhaustion lock.
- A held item must not starve unrelated work or Profile A/Profile B.
- Give every coherent engineering change a unique ID and record its lifecycle using exact UTC ISO 8601 timestamps in `CHANGELOG.md`. Use GitHub commit/PR/Actions metadata and Cloudflare deployment/read-back timestamps as the sources; never estimate or backdate.
- Prepare one complete candidate branch before opening its pull request. Keep one pull request per coherent repair, avoid splitting one fix across several PRs, and do not push while exact-SHA gates are running unless fixing a failure.
- Do not rerun successful gates for an unchanged commit. For a transient workflow failure, rerun only the failed job. A source change creates a new SHA and requires fresh exact-SHA validation.
- Keep the handover current in `WORK-RESUME-STATE.md`; keep permanent decisions in `DECISION-LOG.md`.
- Keep the Markdown handbook current, regenerate the Word copy after material updates, and do not leave an old copy looking authoritative.

## Current source and release boundary

- Live Worker: `rusty-moltbook-live`.
- Isolated test Worker: `rusty-isolated-test-worker-20261209`.
- Production Cron: `15,45 * * * *` UTC.
- Profile A: `:15` UTC. Profile B: `:45` UTC.
- Research, post votes and follows share durable daily accounting across Profile A and Profile B. Either profile may carry out eligible vote/follow work when due; do not create per-profile daily allowances. Votes are limited to three per UTC day, one per research cycle, and require full-post evidence; follows are limited to three per UTC day with the documented relevance and multi-day activity evidence. Uncertain votes/follows are never blindly repeated.
- Only the controlled workflow defined in `.github/workflows/` may promote a candidate to production. Do not deploy from a feature branch or from Dropbox.
- Always compare the deployed source SHA and deployed bundle SHA-256 with the candidate. Branch head alone is not proof of deployment.

## Release workflow synchronisation gate

The default-branch and production-release copies of `.github/workflows/rusty-source-ci.yml`, `.github/workflows/deploy-isolated.yml`, `.github/workflows/deploy-isolated-runtime.yml` and `.github/workflows/deploy-live-release.yml` must match before release. The single release runtime workflow must include isolated D1, network, scheduled-handler and two-version cross-isolate restart-persistence proof, plus guaranteed cleanup of its temporary hostname and token. If workflow parity fails or restart persistence is absent, do not promote a production candidate.

## Timestamp and change-record standard

Use UTC exclusively in ISO 8601 form with a trailing `Z`; preserve the precision of the authoritative source and include milliseconds when that source supplies them (for example, `2026-12-13T03:41:10.678Z`). Never invent milliseconds or round away source precision. Every material change, fault, diagnosis, fix, test, release, operational event and documentation update records its event time and record/update time when they differ. Engineering entries identify the exact 40-character commit SHA and changed paths. Tests identify exact SHA, workflow/run ID, start/end timestamps and pass/fail/skip counts. Releases identify source SHA, artifact SHA-256, Worker version/deployment IDs, deployment time and independent live read-back time. Never backdate; mark unknown event times as unknown.

Maintain one chronological `CHANGELOG.md` entry per material change. Source CI is the sole normal-release authority for the full offline suite and four acceptance benchmarks; it attaches the validated exact-SHA proof to the immutable candidate artifact. Production promotion verifies that embedded proof and must not rerun the full suite. The separate `deploy-isolated.yml` workflow is manual-only diagnostics. `CURRENT-STATUS.md` is the latest verified production state; `WORK-RESUME-STATE.md` is the next action; `DECISION-LOG.md` contains durable decisions; the handbook/runbook contain current instructions. Preserve historical snapshots, label them historical, and never update a live-state timestamp without fresh live read-back.

## If instructions or evidence conflict

Stop. Preserve the current production state. Re-read the live Cloudflare resources, exact GitHub branch/commit/workflow evidence, and the handover. Record the discrepancy in plain English and resolve it before changing production.

## Heartbeat reporting — mandatory

For every request to check or report a Rusty heartbeat, follow the permanent ten-section procedure in `HEARTBEAT-REPORTING-STANDARD.md` and use the same visual format as the Notion Rusty Heartbeat Control Board: https://app.notion.com/p/43581affb0fd81cabaffd6faf5ac576f?pvs=204. Do not change the layout between reports. Inspect natural heartbeat records read-only; require public readback for public success; label missing metrics NOT VERIFIED/NOT AVAILABLE; do not manually trigger heartbeats or replay uncertain public actions. Record material findings in the current handover and status snapshot. Check for worthwhile public comment/reply work on every official :15/:45 heartbeat, but never manufacture a comment to satisfy a reporting target. PASS is allowed when there was no suitable contribution or work was safely deferred, provided no required verification failed and no attempted public comment is being counted as successful without exact public readback. FAIL when a verification challenge fails in a way that blocks the action, or authoritative public readback definitively confirms an attempted public comment is not visible. If readback is unavailable or inconclusive, label that action NOT VERIFIED and keep it held; do not resend it. NOT VERIFIED is an action/evidence label, never a third heartbeat outcome: the overall heartbeat result is PASS or FAIL only.