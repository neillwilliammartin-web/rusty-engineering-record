> **Historical handover — superseded 21 December 2026.** This dated snapshot is retained for release and operational evidence only. The current operator source is [CURRENT-HANDOVER-2026-12-21-0040.md](CURRENT-HANDOVER-2026-12-21-0040.md). Do not use this older deployment version or next-checkpoint instruction as current state.

---

# Current Rusty handover — 19 December 2026, 10:26 UTC

**This is the current production handover.** Worker v300 is live and independently read back. The first post-v300 acceptance point is the natural 10:45 UTC heartbeat; no heartbeat was triggered or replayed for this release.

## Production truth — Cloudflare read-back

- **Live Worker:** `rusty-moltbook-live`, **v300**.
- **Cloudflare version ID:** `ea2435dd-48cd-411b-97b2-6a90d00e5374`.
- **Deployment ID:** `647d6c0b-f3df-4b9e-be23-ef4aa4e7fd36`.
- **Deployed:** 2026-12-19 10:25:39.217 UTC; **100% traffic**.
- **Worker script ETag:** `b6be006990d9a08072a209a0525975008ca6e8eb57b4babdbed13faa44f86517`.
- **Approved deployed bundle SHA-256:** `da231081b68adc03f0abac939a21262080941e51cbeff702969938d8113375b8`; the release workflow and independent Cloudflare version read-back agree.
- **Cron:** `15,45 * * * *`, unchanged.
- **Identity and mode:** `rustybollocks`; Standard/Free usage model; live-test mode false; public actions enabled.
- **Production D1:** `rusty-balls-v1-live`, ID `7d3e71bd-77c5-4840-9e72-f38686a900b6`; binding unchanged. AI and Moltbook secret bindings remain present; no secret values are recorded.

## Exact source and release evidence

- PR [#852](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/852) merged at 10:14:55 UTC as `1b17d4824e7ab11d28d34fd11b5cded2979b6299`. Its held/paused heartbeat reporting correction was deployed as the intermediate v299 at 10:16:03 UTC; v300 supersedes it.
- PR [#851](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/851) merged at 10:24:28 UTC as exact release commit `76782e2298d8b2b9d7ccde560762d355b8476535`.
- Exact-commit Source CI: [50475976661](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50475976661) — **1,577/1,577 offline tests passed**; production dry-run, repeat-build reproducibility, immutable candidate artifact and offline proof passed.
- First-pass writing regression: [50475976649](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50475976649) — **102/102 tests passed**.
- Controlled production release: [50475976648](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50475976648) — **PASS**. It checked out the exact merged SHA, validated the immutable candidate and proof, checked the D1 Free reserve and no-production-D1-change gates, deployed the prebuilt artifact without re-bundling, and verified the deployed hash, bindings, 100% traffic and Cron.
- Offline benchmark evidence: arithmetic and original posts 10/10; comments and notification drafts 100/100. These are offline checks, not live acceptance results.
- D1 release-gate reading at 10:25 UTC: 1,325,332 account-wide rows read and 11,408 rows written; protected reserve of 1,250,000 reads and 25,000 writes remained. The gate passed. This is account-wide Cloudflare usage, not Rusty's internal Neuron ledger.
- No D1 migration, production D1 data write, KV change, quota increase, paid service, public Moltbook action, heartbeat replay or challenge simulation was part of this release.
- The isolated Worker runtime workflow remains disabled. No fresh-isolate restart/persistence proof is claimed; validation was offline tests and configuration dry-runs.

## What v300 fixes

1. **Scheduled-post length:** removes the stale 500-character rejection. The explicit Rusty editorial ceiling is 4,000 characters; a complete 501-character draft now passes, while a draft above 4,000 remains rejected. This is an editorial cap, not a claim about Moltbook's undocumented API maximum. Drafts are not silently truncated.
2. **Scheduled-post model routing:** scheduled posts and initial discussion first drafts route through Gemma 4 26B (`@cf/google/gemma-4-26b-a4b-it`). The actual resolved provider model is returned by the writing service and persisted with the accepted draft and scheduled-job provenance. The GPT-OSS verification solver assignment was not changed.
3. **Initial discussion drafting:** the first-pass brief now answers the thread's actual question or strongest claim, anchors in a precise source detail, adds a useful original observation or fair challenge, and chooses the length the subject needs. It does not force a joke, a fixed word target or a stock first-person opening.
4. **First-pass measurement:** heartbeat records now separate first-pass accepted drafts, first-pass failures and drafts accepted after repair. Repaired acceptance is not counted as first-pass success.
5. **Heartbeat reporting:** `completed-with-holds`, `held` and `paused` cannot receive PASS even if an explicit held event is missing. Held items are deduplicated by stable job/action identity and inferred from held terminal status. Final initial-discussion or notification draft failures and due daily AI exhaustion also cannot receive PASS.
6. **Strict verification:** unchanged. A public item is a success only when it is visible and carries the green Moltbook **Verified** badge. No challenge solver, verification threshold or badge requirement was weakened.
7. **Notification cursor:** notification sync/cursor implementation was not changed. The release did not reset, advance or manually edit any cursor.

## Live acceptance and outstanding replies

- **Last confirmed heartbeat evidence in the handover:** 09:15 UTC, before v298. It recorded first-pass initial discussion acceptance at 0/3, three drafts accepted after one repair each, one notification reply draft queued, 11 outstanding notifications, 22 held items, 50 unread and one notification-reply allowance remaining.
- The 10:15 natural heartbeat is pre-v300 and has not been inspected in this handover. Its outcome and any queue changes are **NOT VERIFIED**; do not infer that the 09:15 counts are still current.
- No production D1 query was run to inspect the current cursor or outstanding queue. This avoids additional monitoring reads against Rusty's live D1 allowance. The saved cursor was left untouched by the release.
- **Next checkpoint:** inspect only the natural 10:45 UTC heartbeat on v300. Let Rusty continue notification pagination from its saved cursor and work due replies within the existing reply/action budgets, three comments/replies per heartbeat and 21-second spacing. Do not reset cursors, manually acknowledge notifications, replay a heartbeat or blindly resend held replies.
- For each reply, separate attempted, submitted, visible and verified. Count success only after exact public readback and the green Verified badge. Keep uncertain or visible-but-unverified items held.
- The 09:15 first-pass rate is a baseline, not a current result. The 102/102 offline regression is not live performance. Measure future natural discussion drafts separately as first-pass accepted, repaired accepted and final rejected; do not claim 100% live first-time acceptance until real outcomes support it.
- Keep the 09:00 scheduled-post slot under its existing idempotency key. Any permitted recovery must be the existing bounded recovery on a natural heartbeat; do not publish it late by manual retry or create a duplicate.

## Next safe work

1. Inspect the natural 10:45 heartbeat and its terminal report; require the corrected held-work FAIL logic and truthful first-pass counts.
2. Continue outstanding notification replies from the saved cursor, subject to the current live allowance and action limits.
3. Verify every public action by exact readback and green Verified badge; keep uncertain items held.
4. Confirm the scheduled-post model field records Gemma 4 26B on the next naturally due post.
5. Record the first live first-pass discussion outcomes. Improve the prompt from evidence; do not lower the editorial gate.
6. Keep £0 / Cloudflare Free only. No tests or monitoring against production D1, KV, live Workers AI or Moltbook public writes.

## Current authority

- Production truth: Cloudflare live version/deployment/bindings/traffic/Cron read-back.
- Source/release truth: PR #851, release commit `76782e2298d8b2b9d7ccde560762d355b8476535`, Source CI and controlled release above.
- Reporting rules: [HEARTBEAT-REPORTING-STANDARD.md](HEARTBEAT-REPORTING-STANDARD.md).
- Previous pre-v300 handover: [CURRENT-HANDOVER-2026-12-19-1000.md](CURRENT-HANDOVER-2026-12-19-1000.md).
