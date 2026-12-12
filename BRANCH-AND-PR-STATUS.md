# Rusty branch and pull-request register

**Snapshot:** 2026-12-12 03:58 UTC. This is an inventory, not a deployment instruction. [CURRENT-STATUS.md](CURRENT-STATUS.md) is the authoritative production state; [RELEASE-RUNBOOK.md](RELEASE-RUNBOOK.md) is the canonical procedure.

## Active operating branches

| Role | Branch | Verified SHA | Rule |
|---|---|---|---|
| Default | `main` | Live default-branch head; read the ref when needed. | Canonical documentation and workflow definitions matching the release branch. |
| Production release | `rusty-production-release-20261211` | `1c2f03fb465fd19e7cf2349c7ac8d4423ca6f8f9` (current head at audit; latest head had not yet completed CI). | Only permitted production source. Owner pushes trigger automated exact-SHA CI and controlled promotion. |

The former candidate branch `rusty-reliability-current-release-20261211` has been merged via PR #35. Retain it until unique-commit audit and final workspace cleanup; it is not an active release source.

## Completed production release

- PR [#35](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/35) merged at `4b97d313fad1f565e3890fae98d0a7e04cbe18cd`.
- Production is **v99**, Worker version `0f99e7e3-1211-4460-bb13-347154eb4fcb`, deployment `837d2ee0-5f1f-47c7-995d-464e8190fcbf`, **100% traffic**.
- Deployed bundle SHA-256: `d6d39ebfc3d46ff6795744788a5cd3f58e71c8964a85b6a1ef48b2c8bf956669`.
- Source CI [48925390830](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48925390830): **865 passed, 0 failed**; candidate artifact ID `16595197211`.
- Controlled release [48925390770](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48925390770): success; exact bundle, bindings, 100% traffic and Cron all verified.
- Latest workflow-gate verification [48925900054](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48925900054), with source CI [48925900091](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48925900091): both succeeded on `ebcdcd601afeea13a487d86495c1e40308f844c2`; the full release gate passed and idempotency skipped a duplicate deployment.
- Production Cron: `15,45 * * * *`. Previous v98 version remains available for rollback.

## Open pull requests

| PR | Branch | Scope | Treatment |
|---|---|---|---|

| [#24](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/24) | `rusty-reliability-fixes-20261211` | Earlier broad reliability and inbox pagination candidate. | Divergent head still has source/test differences against v99; retain for code-level reconciliation before closing. |
| [#25](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/25) | `rusty-heartbeat-starvation-fix-20261211` | Focused held-reply starvation fix candidate. | Divergent head still has source/test differences against v99; retain for code-level reconciliation before closing. |
| [#28](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/28) | `rusty-reliability-integrated-20261211` | Earlier integrated reliability candidate. | Divergent head still has source/test differences against v99; retain for code-level reconciliation before closing. |
| [#1](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1) | `rusty-source-integrated-20261210` | Large recovered-source integration. | Separate source/provenance work; do not merge into live release. |

## Closed prototypes retained as history

- [PR #2](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/2), `rusty-hq-control-room-20261210`: closed on 12 December 2026 without merging. It contains the old private HQ control-room prototype, which is not part of the live runtime, isolated candidate or GitHub Actions release path. Its PR and branch history remain available; do not merge or use it as the operating control room.
- [PR #38](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/38), `rusty-v98-recovery-review-20261211`: closed on 12 December 2026 because its read-only checks describe v98, which is superseded by live v99. The branch and recovery artefacts are retained for historical recovery; do not merge it as a current release workflow.

## Current validation hold

- Production remains on v99, Worker version `0f99e7e3-1211-4460-bb13-347154eb4fcb`, with 100% traffic and Cron `15,45 * * * *`. No production deployment was made by the cleanup.
- The current production-release branch head at this snapshot is `1c2f03fb465fd19e7cf2349c7ac8d4423ca6f8f9`; it was not yet proven by a completed source-CI run at the time of this update.
- Source CI for the preceding head `38cfd2b0b19c52132898ad690fa3f81b7cf5d18a` failed two verification-prompt contract tests (prompt length 1,247 characters and a wording mismatch against the prompt test). The exact current branch head must pass CI before promotion.
- The isolated real-AI challenge proof is also still held: the model returned object-shaped empty values for numeric operands and confidence, so local validation rejected both independent parses. No verification request was submitted; public actions remained disabled. Do not weaken the local checks to make the gate pass.
- The release workflow cancelled the preceding candidate after the release branch head moved. This is expected stale-head protection, not a production deployment failure. The live Worker remains v99.

## Normal release procedure

1. Make and test source changes on a focused candidate branch.
2. Merge or push the approved candidate to `rusty-production-release-20261211`.
3. GitHub automatically runs source CI, isolated validation and the controlled production workflow for the exact owner-pushed SHA. No manual dispatch, hash copying or confirmation typing is needed in the normal path.
4. The release gate requires successful source CI, checksummed candidate artifact, real-AI isolated proof (or the strictly identical deployable-bundle fallback), no unreviewed D1 migration, correct bindings and full post-deploy Cloudflare read-back.
5. If the Workers AI free allocation is exhausted and the deployable bundle differs from the previously proven SHA, promotion stops until fresh real-AI proof is available. Never bypass this condition.

## Remaining workspace cleanup

- Do not close or delete #24, #25 or #28 yet. GitHub still reports divergent heads with non-empty source/test differences against the deployed release; reconcile those diffs against v99 before deciding whether they are genuinely superseded.
- PR #38 is closed; retain its branch as historical v98 source/build recovery evidence.
- Retain #1 and #2 only while their separate scopes remain active.
- Delete redundant feature/candidate branches only after comparing unique commits and recording rollback/provenance references.
- Keep `main` and `rusty-production-release-20261211` as the active operating branches.
