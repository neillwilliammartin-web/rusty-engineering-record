# Rusty branch and pull-request register

**Snapshot:** 2026-12-12 03:03 UTC. This is an inventory, not a deployment instruction. [CURRENT-STATUS.md](CURRENT-STATUS.md) is the live release state; [RELEASE-RUNBOOK.md](RELEASE-RUNBOOK.md) is the release procedure.

## Only active release references

| Role | Branch | Verified SHA | Rule |
|---|---|---|---|
| Default branch | `main` | Read the live ref before dispatching workflows. | Canonical docs, recovered-source attestation and manually dispatched production workflow definition. |
| Production release branch | `rusty-production-release-20261211` | `428a5e849fa6d5194669de6582dfb0d0f7bd39e2` | Only permissible source ref for production promotion. |
| Current reliability candidate | `rusty-reliability-current-release-20261211` | Tested code/workflow SHA `f3442ca725e1a5a9dc314b19798a8f82f084ea23`; later commits are documentation-only. | PR #35 only; candidate, not production. Read the live branch ref before release operations. |

The isolated and production workflow definitions are synchronised byte-for-byte on `main` and the candidate. Candidate CI checks this equality. Isolated validation runs automatically after successful source CI **pushes** to the production-release branch and is pinned to that exact SHA; it also retains manual dispatch for controlled diagnostics. It is challenge-first, has no Cron, uses separate D1/KV, keeps public actions disabled, blocks outbound network and revokes its per-run diagnostic token exactly once. Production promotion remains manual-only and exact-SHA.

## Open pull requests

| PR | Branch | Scope | State / treatment |
|---|---|---|---|
| [#35](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/35) | `rusty-reliability-current-release-20261211` | Consolidated reliability candidate: scheduling fairness, retry safety, inbox continuation, profile reporting, drafting diagnostics and autonomous verification. | Active candidate; mergeable. Current ahead/behind and file counts are shown live on GitHub. Code/workflow head `f3442ca725e1a5a9dc314b19798a8f82f084ea23` passed main source-CI run [48922655678](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48922655678), candidate push run [48922644046](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48922644046) and PR run [48922648456](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48922648456): **865 passed, 0 failed**. Main and candidate source-CI workflows are identical. Exact push artifact ID `16593467737`, digest `sha256:0077e5832960fc95ad33101ff4d47a51c6bdff98776d8702ba83c410913ba94b`. Subsequent commits add README, runbook, status and branch-register documentation only; the runtime/workflow tree tested above is unchanged. Real-AI isolated proof remains outstanding; the two-reviewer bottleneck has been replaced with owner-only exact-SHA release authorization. |
| [#38](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/38) | `rusty-v98-recovery-review-20261211` | Read-only verification/archive of compiled v98 bundle and Cloudflare metadata. | Separate recovery evidence. The original source commit has now been recovered in the Vercel offline source workspace; exact tree/build attestation is recorded in `recovery-artifacts/v98/RECOVERED-SOURCE-TREE.json`. The GitHub repo still does not contain the original commit object. |
| [#28](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/28) | `rusty-reliability-integrated-20261211` | Earlier integrated reliability candidate. | Divergent and non-mergeable against the current release base. Do not merge over #35. Retain pending unique-change audit. |
| [#25](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/25) | `rusty-heartbeat-starvation-fix-20261211` | Earlier heartbeat starvation and inbox recovery attempt. | Divergent and non-mergeable. Retain pending unique-change audit. |
| [#24](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/24) | `rusty-reliability-fixes-20261211` | Earlier reliability and inbox pagination attempt. | Divergent and non-mergeable. Retain pending unique-change audit. |
| [#1](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1) | `rusty-source-integrated-20261210` | Large recovered-source integration. | Draft; separate source/provenance work. Do not assume it restores the exact annotated v98 commit. |
| [#2](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/2) | `rusty-hq-control-room-20261210` | Private HQ control-room interface. | Draft; separate product scope, not part of Rusty runtime release. |

## Retained branch policy

Dated feature, overlay, recovery and backup branches are retained as audit/recovery evidence; none is an alternative production branch. Do not delete, force-move or deploy from them during this release. The three active references above are the only operating branches. Legacy branches may be archived/deleted only after unique commits, Cloudflare recovery evidence and open-PR relationships have been reconciled.

## Required steps before production

1. Complete exact-SHA real-AI isolated validation. No additional human review is required; the repository owner alone can authorize the controlled production workflow with the exact SHA confirmation.
2. Squash-merge #35 into `rusty-production-release-20261211` after review. The release-branch push CI must build the exact merge/release SHA and upload its exact artifact.
3. The successful source-CI push automatically triggers isolated validation for that exact SHA. Require Rusty's real Workers AI challenge, saved learning record, scheduled-handler safety, D1 replay, blocked outbound network, zero public writes and diagnostic-token revocation. A provider quota error is a blocked test, never a pass.
4. Dispatch the controlled production workflow from the release branch as `neillwilliammartin-web`, confirm `DEPLOY-<exact SHA>`, and let it verify the exact artifact, source attestation, isolated proof, production bindings, 100% traffic and unchanged Cron.
5. Run the controlled production workflow only when exact source approval, exact source-CI artifact and exact isolated proof all match. Read back Cloudflare version, bundle hash, bindings, 100% traffic and Cron.
6. After a verified deployment, reconcile and close superseded #24, #25 and #28 with cross-links; retain #38 as the separate read-only v98 artifact record.
7. Archive completed experimental branches only after their unique commits, audit evidence and rollback references have been reconciled.

**Current release is still HOLD.** No candidate has been deployed to production.
