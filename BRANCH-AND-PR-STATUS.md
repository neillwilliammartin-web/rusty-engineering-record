# Rusty branch and pull-request register

**Snapshot:** 2026-12-12 03:34 UTC. This is an inventory, not a deployment instruction. [CURRENT-STATUS.md](CURRENT-STATUS.md) is the authoritative production state; [RELEASE-RUNBOOK.md](RELEASE-RUNBOOK.md) is the canonical procedure.

## Active operating branches

| Role | Branch | Verified SHA | Rule |
|---|---|---|---|
| Default | `main` | `667d1a82fd7c434d3d205a5b9a7376696439761b` | Canonical documentation and matching release-workflow definitions. |
| Production release | `rusty-production-release-20261211` | `1c182b987a7f9791f6819983c15de6c470fe4459` | Only permitted source for production promotion. Owner push triggers the controlled pipeline automatically. |

The deployed production bundle was built from `af169613c6e809b066c747def1382e48771e9687`; the current release-branch head contains only workflow/CI control changes and builds the same production `index.js` SHA-256 `d6d39ebfc3d46ff6795744788a5cd3f58e71c8964a85b6a1ef48b2c8bf956669`.

## Completed deployment evidence

- PR [#35](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/35) remains merged and is the reliability implementation.
- Current exact-SHA source CI [48925715239](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48925715239): **865 passed, 0 failed**; candidate artifact ID `16595452493`, digest `sha256:188403cb699ac0d8a9f98ffe9796a777bc7701e5e0821171a99d034e156861d6`.
- Production release [48925390770](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48925390770): **success**; Worker version #99 `0f99e7e3-1211-4460-bb13-347154eb4fcb`, deployment `837d2ee0-5f1f-47c7-995d-464e8190fcbf`, 100% traffic, expected bindings, unchanged Cron.
- Deployed Worker SHA-256 `d6d39ebfc3d46ff6795744788a5cd3f58e71c8964a85b6a1ef48b2c8bf956669`; candidate archive SHA-256 `8fa93374b2eb2cbff7f358a70deeb2e9dd260a05d9aa550cc7221cb415aef37e`.
- Real-AI proof reused from successful isolated run [48923410300](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48923410300) only because the production Worker bytes were identical to the previously proven candidate. Cloudflare settings were independently read back to confirm the isolated diagnostic-token binding is absent.
- Cloudflare's free Workers AI daily allocation was exhausted (error 4006) during fresh isolated attempts. No paid upgrade was made. The exact-byte proof reuse is not permitted for a changed runtime bundle.

## Open pull requests

| PR | Branch | Scope | Current treatment |
|---|---|---|---|
| [#38](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/38) | `rusty-v98-recovery-review-20261211` | Read-only v98 recovery evidence. | Retain; separate recovery/provenance scope. |
| [#24](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/24) | `rusty-reliability-fixes-20261211` | Earlier heartbeat fairness, retry and inbox pagination attempt. | Superseded by #35; close only after unique-commit audit. |
| [#25](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/25) | `rusty-heartbeat-starvation-fix-20261211` | Earlier heartbeat starvation and inbox coverage attempt. | Superseded by #35; close only after unique-commit audit. |
| [#28](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/28) | `rusty-reliability-integrated-20261211` | Earlier integrated reliability candidate. | Superseded by #35; close only after unique-commit audit. |
| [#1](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1) | `rusty-source-integrated-20261210` | Large recovered-source integration. | Separate source/provenance scope; not part of this runtime release. |
| [#2](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/2) | `rusty-hq-control-room-20261210` | Private HQ control-room interface. | Separate product scope; not part of this runtime release. |

## Automatic release procedure

1. Make and review source changes on a focused candidate branch.
2. Merge the reviewed candidate into `rusty-production-release-20261211`.
3. The owner push automatically starts exact-SHA source CI and the controlled production release. The release waits for successful source CI and its immutable artifact.
4. The isolated proof workflow runs after source CI completes. The production workflow requires exact-commit proof, or the tightly constrained previously proven proof only when the deployable Worker SHA is identical and the diagnostic token is independently confirmed absent.
5. The production workflow checks for unreviewed D1 migrations, dry-runs the exact artifact, avoids duplicate uploads if the live bundle already matches, deploys when needed, and verifies the deployed hash, bindings, 100% traffic and Cron.
6. No manual dispatch, copied SHA, confirmation string or user-operated technical hand-off is required for normal releases.

## Post-deployment workspace cleanup

- Audit unique commits in #24, #25 and #28, then close them with a cross-reference to merged #35 if no unique unmerged work remains.
- Keep #38 until v98 recovery evidence is reconciled.
- Keep #1 and #2 only while their separate scopes remain active.
- Delete redundant feature branches only after unique commits, rollback references and evidence are recorded.
- Keep `main` and `rusty-production-release-20261211` as the active release branches.
- Do not remove v98 or its release artifacts; they remain the rollback/provenance record.

**Current state: production is deployed on v99. The first post-deploy scheduled heartbeat is still awaiting its 03:45 UTC check.**
