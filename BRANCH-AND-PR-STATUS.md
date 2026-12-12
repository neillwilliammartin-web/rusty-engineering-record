# Rusty branch and pull-request register

**Snapshot:** 2026-12-12 02:43 UTC. This is an inventory, not a deployment instruction. [CURRENT-STATUS.md](CURRENT-STATUS.md) is the live release state; [RELEASE-RUNBOOK.md](RELEASE-RUNBOOK.md) is the release procedure.

## Only active release references

| Role | Branch | Snapshot SHA | Rule |
|---|---|---|---|
| Default branch | `main` | Current default branch; read the live ref before dispatching workflows. | Canonical docs and manually dispatched workflow definitions. |
| Production release branch | `rusty-production-release-20261211` | `428a5e849fa6d5194669de6582dfb0d0f7bd39e2` | Only permissible source ref for production promotion. |
| Current reliability candidate | `rusty-reliability-current-release-20261211` | `2fa703adb18b212d8d9c445b50bde1bcab2de6bc` | PR #35 only; candidate, not production. |

The manual isolated and production workflow definitions are synchronised on `main` and the current candidate. Candidate CI compares both files byte-for-byte with `main` and fails on drift. The isolated workflow is manual-only, challenge-first, has no Cron and revokes the diagnostic token on every exit path. Production promotion is manual-only, exact-SHA, exact-artifact and hard-blocked on missing original-v98 provenance.

## Open pull requests

| PR | Branch | Scope | State / treatment |
|---|---|---|---|
| [#35](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/35) | `rusty-reliability-current-release-20261211` | Consolidated reliability candidate: scheduling fairness, retry safety, inbox continuation, profile reporting, drafting diagnostics and autonomous verification. | Active candidate. Exact-head CI: **865 passed, 0 failed**. Exact artifact ID `16592723389`, digest `sha256:747492fe3068576eda45e70514aa8707fe1e74ba788dabb36dd62cd7b9d969f4`. Real-AI isolated proof and independent review remain outstanding. |
| [#38](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/38) | `rusty-v98-recovery-review-20261211` | Read-only verification/archive of the compiled v98 bundle and Cloudflare metadata. | Separate recovery evidence. It does not restore the missing original source commit or editable source. |
| [#28](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/28) | `rusty-reliability-integrated-20261211` | Earlier integrated reliability candidate. | Divergent and non-mergeable against the current release base. Do not merge over #35. Retain pending unique-change audit. |
| [#25](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/25) | `rusty-heartbeat-starvation-fix-20261211` | Earlier heartbeat starvation and inbox recovery attempt. | Divergent and non-mergeable. Retain pending unique-change audit. |
| [#24](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/24) | `rusty-reliability-fixes-20261211` | Earlier reliability and inbox pagination attempt. | Divergent and non-mergeable. Retain pending unique-change audit. |
| [#1](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1) | `rusty-source-integrated-20261210` | Large recovered-source integration. | Draft; separate source/provenance work. Do not assume it restores the exact annotated v98 commit. |
| [#2](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/2) | `rusty-hq-control-room-20261210` | Private HQ control-room interface. | Draft; separate product scope, not part of Rusty runtime release. |

## Retained branch policy

Dated feature, overlay, recovery and backup branches are retained as audit/recovery evidence; none is an alternative production branch. Do not delete, force-move or deploy from them during this release. The three active references above are the only operating branches. Legacy branches may be archived/deleted only after unique commits, Cloudflare recovery evidence and open-PR relationships have been reconciled.

## Required cleanup before a later release

1. Restore the original annotated v98 source commit and editable source, or establish a separately reviewed, technically valid provenance resolution. Never weaken the current release gate.
2. Run exact-SHA manual isolated validation when Workers AI capacity is available. Require Rusty's real challenge proof, scheduled-handler safety, D1 replay, blocked outbound network, zero public writes and confirmed diagnostic-secret removal.
3. Obtain independent review of PR #35.
4. Once #35 is accepted, reconcile and close superseded #24, #25 and #28 with clear cross-links; keep #38 as the separate read-only v98 artifact record.
5. Archive completed experimental branches only after their unique commits and evidence have been reconciled.

