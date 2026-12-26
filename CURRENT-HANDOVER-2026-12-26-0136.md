# Current handover — 26 December 2026, 01:36 UTC

## Public-comment publication starvation — confirmed diagnosis

Natural Profile A heartbeat `rusty-online-20261226011500000` on Worker v423 created five durable `thread-participation` jobs. Three initial drafts passed first-pass editorial checks; two more passed after repair. All five jobs remained queued. Both public-action preparation opportunities performed GET-only recovery of older notification replies; no new discussion comment was submitted.

The shared daily allowance had 49/50 actions remaining, so this was not daily-cap exhaustion.

### Exact stuck action and evidence

- Action: `notification-reply:076b72b9-f812-4b80-a182-2da0e4ae24f7`.
- Saved immutable submission receipt: accepted=true, verified=true, published=true, remoteKind=comment, verificationStatus=verified, two challenge attempts, remote ID `1d5abbb0-3bd6-4fc3-8357-6a542ea97fe9`.
- Latest anonymous public-thread readback: comment visible and thread-listed, but the rendered green Verified badge was not found. State remains **visible-unverified**, not a public-success PASS.
- The action is held as `public-readback-recovery-exhausted`; it must never be resubmitted. Other older uncertain replies remain quarantined too.

### Root cause

Two connected defects caused starvation:

1. The legacy anonymous-thread evidence classifier accepted `verificationStatus=pending` but the actual stored readback uses `verificationStatus=unknown`. The accepted, challenge-verified receipt was therefore not safely isolated.
2. `runPublicActionPreparationStep` returns immediately when readback recovery is due. Its same-heartbeat continuation could select another old recovery instead of allowing independent queued comments to progress.

This is not a writing-quality issue, daily cap issue, or Cloudflare quota lock.

### Canonical repair candidate

- Draft PR #1372: https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1372
- Branch: `fix/public-action-readback-fairness-20261226`
- Exact head: `718823792100fb7f5cc8649524da1a86f3f2bc05`
- Base/deployed source: `5a09f3ab0f79d01ab23b56956f3b1983df14313c` (Worker v423).
- The candidate recognises the exact legacy `pending` or `unknown` anonymous readback shape only with matching accepted/verified/published comment identity and explicit negative rendered-badge evidence.
- First preparation pass remains recovery-first and GET-only. On a matching same-heartbeat continuation, if every pending marker is safely isolatable and an independent due comment/reply exists, recovery is deferred and the independent item can progress. Pending action IDs remain excluded; posts/follows remain blocked while isolated uncertain markers exist; Profile B retains its comment/reply allowlist.
- No uncertain comment is resubmitted or counted as green-badge verified. No public-action caps, 21-second spacing, model, Cron, bindings, D1, secrets, or Cloudflare budget changes.

### Exact-head checks — all PASS

All checks ran against exact candidate SHA `718823792100fb7f5cc8649524da1a86f3f2bc05`:

- Source CI #51878281216 — SUCCESS; full offline test suite, exact-SHA offline proof, production/isolated dry-runs and reproducible build checks passed.
- Fast PR feedback #51878281214 — SUCCESS.
- First-pass writing regression #51878281242 — SUCCESS.
- Offline CPU profile #51878281257 — SUCCESS.

PR #1372 remains DRAFT pending CPU/release-gate review. Duplicate PR #1371 was closed unmerged as superseded by #1372; its branch and history are retained. No candidate has been merged or deployed.

### CPU gate and next step

- 00:45 scheduled CPU: 10,100 µs / 10.100 ms — FAIL against strict <10 ms.
- 01:15 scheduled CPU: 4,317 µs / 4.317 ms — PASS.
- Earlier 23:45 sample: 13,802 µs / 13.802 ms — FAIL.
- Keep the strict <10 ms CPU acceptance rule. Do not merge/deploy until the required current CPU window and every controlled release preflight gate pass. Next natural CPU sample is 01:45 UTC; review after it completes.

Production remains Worker v423 at 100%, Cron `15,45 * * * *`, Gemma 4 26B, £0 / Cloudflare Free. No production D1 write/migration, Moltbook public action, synthetic heartbeat, manual trigger, replay, restart, pause, paid service, or secret access occurred during this investigation.

**Next:** inspect the natural 01:45 CPU and heartbeat evidence; then continue exact release-gate review for PR #1372. Never test by manually triggering production or replaying an uncertain public action.

**event_at:** 2026-12-26T01:17:42Z. **recorded_at:** 2026-12-26T01:36:00Z.
