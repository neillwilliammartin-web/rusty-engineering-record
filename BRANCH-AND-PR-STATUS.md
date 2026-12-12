# Rusty branch and pull-request register

**Snapshot:** 2026-12-12 02:40 UTC. This is an inventory, not a deployment instruction. [CURRENT-STATUS.md](CURRENT-STATUS.md) is the live release state; [RELEASE-RUNBOOK.md](RELEASE-RUNBOOK.md) is the release procedure.

## Only active release references

| Role | Branch | Snapshot SHA | Rule |
|---|---|---|---|
| Default branch | `main` | `dd53b0f5a8f1eb5b4084ee9a9de387468413e71d` | Canonical docs and manually-dispatched workflow definitions. |
| Production release branch | `rusty-production-release-20261211` | `428a5e849fa6d5194669de6582dfb0d0f7bd39e2` | Only permissible source ref for production promotion. |
| Current reliability candidate | `rusty-reliability-current-release-20261211` | `2fa703adb18b212d8d9c445b50bde1bcab2de6bc` | Current PR #35 only; candidate, not production. |

The manual isolated and production workflow definitions are synchronised from the reviewed candidate to `main`. Candidate CI now compares these workflow files with `main` and fails on drift. The isolated workflow is manual-only, candidate-branch-selectable, challenge-first, and revokes the diagnostic secret on every exit path. Production promotion remains manual-only, exact-SHA, and hard-blocked on missing original-v98 provenance.

## Open pull requests

| PR | Branch | Scope | State / treatment |
|---|---|---|---|
| [#35](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/35) | `rusty-reliability-current-release-20261211` | Consolidated reliability candidate: scheduling fairness, retry safety, inbox continuation, profile reporting, drafting diagnostics and autonomous verification. | Current candidate. 865 tests pass; exact real-AI isolated proof and review still outstanding. |
| [#38](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/38) | `rusty-v98-recovery-review-20261211` | Read-only verification/archive of the compiled v98 bundle and Cloudflare metadata. | Independent recovery evidence. It does not restore the missing source commit or provide editable source. |
| [#28](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/28) | `rusty-reliability-integrated-20261211` | Earlier integrated reliability candidate. | Divergent and non-mergeable against current release base. Do not merge over #35. Review for unique changes before closing. |
| [#25](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/25) | `rusty-heartbeat-starvation-fix-20261211` | Earlier heartbeat starvation and inbox recovery attempt. | Divergent and non-mergeable. Retain for audit until unique changes are reconciled. |
| [#24](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/24) | `rusty-reliability-fixes-20261211` | Earlier reliability and inbox pagination attempt. | Divergent and non-mergeable. Retain for audit until unique changes are reconciled. |
| [#1](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1) | `rusty-source-integrated-20261210` | Large recovered-source integration. | Draft, separate source/provenance work. Do not assume it restores the exact annotated v98 commit. |
| [#2](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/2) | `rusty-hq-control-room-20261210` | Private HQ control-room interface. | Draft and separate product scope. Not part of Rusty runtime release. |

## Retained branch policy

The repository contains additional dated feature, overlay, recovery and backup branches from earlier attempts. They are kept as audit/recovery evidence; none is an alternative production branch. Do not delete, force-move or deploy from them during this release. The three active references above are the only current operating branches. Legacy branches may be archived or deleted only after their unique commits, Cloudflare recovery evidence and open-PR relationships have been reconciled.

## Required cleanup before a later release

1. Obtain an exact-commit isolated real-AI verification proof for the final release-branch SHA.
2. Restore the original v98 Git commit object and original editable source, or document a separately approved and valid provenance resolution. The current release gate must not be weakened.
3. Obtain the required independent reviews.
4. Once #35 is accepted, reconcile and close superseded #24, #25 and #28 with clear cross-links; keep #38 as the separate read-only v98 artifact record.
5. Archive completed experimental branches only after their contents have been compared with the merged release and evidence is retained.

