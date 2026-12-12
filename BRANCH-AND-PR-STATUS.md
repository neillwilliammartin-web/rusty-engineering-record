# Rusty branch and pull-request register

**Snapshot:** 2026-12-12 03:10 UTC. This is an inventory, not a deployment instruction. [CURRENT-STATUS.md](CURRENT-STATUS.md) is the authoritative release state; [RELEASE-RUNBOOK.md](RELEASE-RUNBOOK.md) is the canonical procedure.

## Active operating branches

| Role | Branch | Verified SHA | Rule |
|---|---|---|---|
| Default | `main` | Read live ref before dispatch. | Canonical documentation, recovered-v98 attestation and owner-only production workflow. |
| Production release | `rusty-production-release-20261211` | `6b558da626f85ef3146e6e49fc562c3480d446a8` | Only permitted source for production promotion. Exact SHA, source-CI artifact and isolated proof are pinned. |

The former candidate branch `rusty-reliability-current-release-20261211` has been merged via PR #35. Retain it until post-deployment unique-commit audit and final workspace cleanup. It is not an active release source.

## Completed release evidence

- [PR #35](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/35) merged at `4b97d313fad1f565e3890fae98d0a7e04cbe18cd`.
- Exact release-branch head: `6b558da626f85ef3146e6e49fc562c3480d446a8`.
- Source CI [48923347349](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48923347349): **865 passed, 0 failed**; exact candidate artifact ID `16594583012`, digest `sha256:24b665f0d6899058018a997cdb63c2783cab46c71010e917d6959e68c819f8c0`.
- Isolated validation [48923410300](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/48923410300): **success**; exact proof artifact ID `16594339074`, digest `sha256:4c31a6075e54446e2bc68f2a388618692377ae521e4632b3ff70a7ee9510d033`.
- Rusty's real-AI challenge, writing smoke, scheduled handler, D1 replay, network block, zero public writes and diagnostic-token revocation all passed.
- Production is still v98. No production deployment has occurred.

## Open pull requests

| PR | Branch | Scope | Treatment |
|---|---|---|---|
| [#38](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/38) | `rusty-v98-recovery-review-20261211` | Read-only v98 recovery evidence. | Retain until source/build provenance audit is fully closed. |
| [#24](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/24) | `rusty-reliability-fixes-20261211` | Earlier reliability and inbox pagination attempt. | Superseded by merged #35; close after unique-commit audit. |
| [#25](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/25) | `rusty-heartbeat-starvation-fix-20261211` | Earlier heartbeat starvation attempt. | Superseded by merged #35; close after unique-commit audit. |
| [#28](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/28) | `rusty-reliability-integrated-20261211` | Earlier integrated reliability candidate. | Divergent/non-mergeable; superseded by #35; close after unique-commit audit. |
| [#1](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1) | `rusty-source-integrated-20261210` | Large recovered-source integration. | Separate source/provenance work; do not merge into the live release. |
| [#2](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/2) | `rusty-hq-control-room-20261210` | Private HQ control-room interface. | Separate product scope; not part of Rusty runtime release. |

## Release procedure

1. Confirm the live release branch still points to the exact SHA recorded above.
2. Dispatch `.github/workflows/deploy-live-release.yml` manually from the release branch as repository owner `neillwilliammartin-web`.
3. Supply the exact 40-character SHA and confirmation `DEPLOY-<exact SHA>`. No additional human reviewers are required.
4. Require the workflow to verify the recovered-v98 attestation, exact source-CI artifact/checksums, exact-SHA isolated proof, production bindings, 100% traffic and unchanged Cron.
5. Read back Cloudflare version, bundle hash, bindings, 100% traffic and Cron. Update CURRENT-STATUS.md only from that evidence.

## Post-deployment workspace cleanup

- Close superseded #24, #25 and #28 with a short cross-reference to merged #35 after auditing any unique commits.
- Keep #38 until the v98 recovery evidence has been reconciled; retain #1 and #2 only if their separate scopes remain active.
- Delete redundant candidate/feature branches only after comparing unique commits and recording rollback/provenance references.
- Keep only `main` and `rusty-production-release-20261211` as active Rusty release branches. Preserve a compact branch register and one authoritative status document.

**Current state: production promotion is still pending owner-only manual dispatch.**