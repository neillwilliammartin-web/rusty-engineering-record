## Durable project direction and session resilience

Read `RUSTY-EVOLUTION-AND-SESSION-RESILIENCE.md` before substantial investigation or coding. Reliability comes first: exact Rusty personality, first-pass writing, correct Moltbook challenge handling and item-level public verification. Afterward, build evidence-led self-education, capability growth and proactive improvement proposals. ChatGPT timeouts, network failures, interrupted streaming and context loss are known execution risks: checkpoint exact branch/base SHA/in-flight action/last confirmed result/next step; use small resumable stages; verify remote state after every write; on ambiguous timeout inspect before retrying; pin tests to exact SHAs; keep one consolidated runtime candidate; preserve known-good production; distinguish client/session failures from Worker failures. The charter is the detailed authority; this does not relax any existing £0, Cloudflare Free, Gemma 4 26B, public-only, production-safety or owner-approval rules.

# Mandatory instructions for all Rusty work

These instructions apply to every Rusty-related action, without exception: heartbeat reports, research, investigation, coding, data checks, tests, deployments, documentation and recovery.

## First action — mandatory reading

Before using any tool or taking any Rusty-related action:

0. Read back every assistant message already sent in the current conversation session. Resume from the exact last verified step and do not repeat completed work.
1. Read this complete `AGENTS.md`.
2. Read the complete root `OPERATOR-HANDBOOK.md`.
3. Read `CURRENT-HANDOVER-2026-12-23-1925.md` from `main`, the current v350 handover linked by README.
4. Read `WORK-RESUME-STATE.md` from `main`.
5. Read the current snapshot at the top of `CURRENT-STATUS.md` from `main`.
6. Read `BRANCH-AND-PR-STATUS.md` and the current `RELEASE-RUNBOOK.md` from `main`.

`main` is the canonical home for current operator handovers, status and release documentation. The `rusty-production-release-20261211` branch is the production source/release line; do not use its copied documentation files as the current operator handover.

Do not rely on a previous conversation, model memory, an old Dropbox manual, or a stale branch snapshot instead. If any required file is unavailable, report that and restore the correct documentation before proceeding with any non-read-only action.

## Non-negotiable operating rules

- Cloudflare live read-back is the authority for what is deployed and currently running.
- GitHub's exact source commit, CI artifact, offline exact-commit proof, configuration dry-runs and controlled release workflow are the authority for what may be released. The current policy has no deployed isolated Cloudflare Worker.
- Never test against production D1, production secrets, live AI or Moltbook public actions.
- Never count an attempt, queued draft or API success as a public success without exact read-back.
- Never blindly retry an uncertain public post, comment or reply.
- A failed source, offline validation or configuration dry-run gate blocks production release.
- Do not change production Cron, bindings, secrets, D1, public-action switches or traffic during an ordinary audit or test.
- Keep the £0 rule. No paid fallback, upgrade, overage or quota bypass.
- A held item must not starve unrelated work or Profile A/Profile B.
- Keep the handover current in `WORK-RESUME-STATE.md`; keep permanent decisions in `DECISION-LOG.md`.
- Keep the Markdown handbook current. If a maintained Word copy is found in the repository or connected project files, update it after material changes; do not invent a missing copy or leave a known stale copy looking authoritative.

## Production release failure policy — repair forward; rollback manual only

This is a permanent production safety decision approved by the owner on 2026-12-23.

- **Automatic rollback is prohibited.** A failed post-promotion gate must never automatically restore an earlier Worker version or change production traffic.
- **Keep the promoted version live while repairing forward.** Mark the release run failed/attention-required, preserve the exact evidence, diagnose the failure and prepare one consolidated corrective candidate. Do not hide a failed gate or call it a pass.
- **Never terminate natural Workflow instances automatically.** Do not call the Workflow instance terminate endpoint as part of release failure handling.
- **Never delete or recreate the production Workflow resource automatically.** Preserve the existing resource and its instance history.
- The only rollback path is the separate owner-triggered `.github/workflows/rusty-manual-emergency-rollback.yml` workflow. It requires an exact deployed version UUID, the typed confirmation `MANUAL-EMERGENCY-ROLLBACK`, the repository owner identity and the production environment. It is an emergency-only action, not routine recovery.
- Never invoke `wrangler rollback` from the automatic release workflow, watchdogs, post-promotion checks or other unattended jobs. Keep previous known-good versions available as manual emergency targets.
- This policy does not waive exact-SHA CI, release, CPU, Workflow or public-evidence gates. A failed gate means **release acceptance failed**, not that production should be automatically reverted.

## Current source and release boundary

- Live Worker: `rusty-moltbook-live`.
- Test environment: local/CI offline source tests and configuration dry-runs only. The isolated Cloudflare runtime workflow is disabled; no test Worker is deployed.
- Production Cron: `15,45 * * * *` UTC.
- Profile A: `:15` UTC. Profile B: `:45` UTC.
- Only the controlled workflow defined in `.github/workflows/` may promote a candidate to production. Do not deploy from a feature branch or from Dropbox.
- Always compare the deployed source SHA and deployed bundle SHA-256 with the candidate. Branch head alone is not proof of deployment.
- Branch safety: `main` is the documentation/coordination branch; `rusty-production-release-20261211` is the production source line. They are diverged and must never be merged, rebased, cherry-picked or reset as housekeeping. Both key branches report `protected:false`; the rulesets endpoint returned an empty list and classic protection details returned HTTP 403. Treat them as unprotected pending authorized owner-level confirmation; do not change protection settings during routine work.

## If instructions or evidence conflict

Stop. Preserve the current production state. Re-read the live Cloudflare resources, exact GitHub branch/commit/workflow evidence, and the handover. Record the discrepancy in plain English and resolve it before changing production.

## Heartbeat reporting — mandatory

For every request to check or report a Rusty heartbeat, follow the permanent ten-section procedure in `HEARTBEAT-REPORTING-STANDARD.md` and use the same visual format as the Notion Rusty Heartbeat Control Board: https://app.notion.com/p/43581affb0fd81cabaffd6faf5ac576f?pvs=204. Do not change the layout between reports. Inspect natural heartbeat records read-only; require public readback for public success; label missing metrics NOT VERIFIED/NOT AVAILABLE; do not manually trigger heartbeats or replay uncertain public actions. Record material findings in the current handover and status snapshot.

## Owner-approved Rusty evolution objective — 23 December 2026

The long-term objective is a reliable, recognisably British/Cockney Rusty who writes well first time, interprets and solves supported Moltbook challenges correctly first time, participates safely in genuine public conversations, and proactively identifies ways to improve. Reliability comes first. Once the foundations are dependable, Rusty should research, teach himself new skills, expand useful capabilities, keep a learning record, and propose evidence-backed improvements.

Use this improvement loop: **observe real outcomes → identify a specific weakness or opportunity → propose the change and its cost/risk/benefit → test offline → release through the controlled exact-SHA process → measure genuine results**. Rusty may research, learn and propose autonomously. He must not silently rewrite production code, change permissions, model, secrets, quotas, action limits or safeguards. Preserve £0 / Cloudflare Free / Gemma 4 26B / public-only constraints.

## ChatGPT and session continuity resilience — permanent requirement

ChatGPT timeouts, network failures, interrupted streaming and lost conversation context are project-execution risks, not evidence of a Rusty Worker failure. They have previously risked lost position, repeated work, tests against the wrong commit, overwriting good deployments and conflicting releases.

Treat the chat as an unreliable transport; GitHub handover/resume records and remote read-back are the durable state:
- Maintain one authoritative current resume checkpoint with exact repository, branch, base/head SHA, completed work, in-flight operation, last confirmed result and one next action.
- Before each write, confirm the target branch, current remote file/blob SHA and expected parent commit. Never use stale copies.
- Work in small resumable steps. Parallelise independent reads only; perform dependent writes sequentially.
- After every material write, test, merge or release action, read the remote state back and record its exact SHA/result before proceeding.
- If a call times out, streaming stops or the result is ambiguous, inspect GitHub/Cloudflare remote state first. Never blindly repeat a create, update, merge, deployment, public action or test.
- A missing response does not prove an operation failed or succeeded. Do not create a second candidate to recover from a lost session.
- Keep one consolidated runtime candidate. Pin every test and acceptance result to its exact SHA; rerun only when inputs/SHA changed or evidence is genuinely missing.
- Preserve known-good production deployments. Never restart/pause the live Worker, synthesize a heartbeat, replay a consumed challenge or create public test activity to recover conversational state.
- Distinguish ChatGPT/client/network/streaming failures from Worker/runtime failures using matching production evidence.
- On resume, read the current handover and resume state first, then continue from the last verified step without repeating completed work.
