## 2026-12-27T17:05:00Z UTC — PR #1503 consolidation confirmed; midnight release preparation

- Current candidate: PR #1503, branch `release/after-d1-reset-20261228`, DRAFT/open/unmerged/mergeable; exact head `a8342528e35d63c305a106224c3dc1de90bf5ebf`, base `2973b54d8572ef17714c18c74b250a92eaef9c69`, 14 changed files. This supersedes earlier 14:12 handover wording that called #1503 marker-only.
- The single candidate contains the runtime and regression changes for first-pass-only public writing, terminal handling of failed editorial drafts, one-pass challenge solving with ambiguous/failed candidates skipped, stale unsubmitted comment-job expiry in bounded batches, correct daily capacity accounting that excludes old held/deferred/recovery backlog, notification drafting without historical open-queue capacity scans, and GET-only recovery for uncertain public actions. Existing scheduler-priority and release-checker fixes are already in the release base.
- Exact current-head CI is green: Source CI 2,514/2,514; fast feedback 2,514/2,514; first-pass writing 154/154; offline verification PASS; offline CPU/component profile PASS (40 profiles). Offline checks do not prove live Moltbook success.
- D1 efficiency remains a partial follow-up: the notification-side historical open-queue scan is removed. The separate heartbeat open-job refresh remains because a previous once-per-heartbeat cache optimization could miss late-arriving public-intent/readback reservations. Do not reintroduce that optimization or weaken safety; a narrower indexed reservation/readback query needs separate offline design and tests.
- Fresh read-only D1 Insights at 17:05Z: `rusty-balls-v1-live` 3,926,410 reads / 10,006 writes / 10,850 queries. Hard headroom: 1,073,590 reads / 89,994 writes. Protected working ceilings: 3.75m reads / 75k writes; reads exceed the working ceiling by 176,410, writes remain 64,994 below. This is not hard-quota exhaustion.
- Hold merge until after 2026-12-28T00:00:00Z. Re-read account-wide D1 usage after reset; require reads <3.75m and writes <75k. Then recheck exact PR/head/base/owner/only-open-candidate guards and let the normal controlled release workflow run. Any failed natural Cron, D1 reserve, exact artifact, no-write/migration, Workflow/binding, staging or final bundle/100% traffic gate stops before promotion.
- Production remains Worker v477 / 100% traffic. No production upload, staging, Workflow activation, D1/KV write, migration, manual heartbeat, challenge replay or public Moltbook action was performed in this review. Canva remains UNVERIFIED.
- Audit correction: earlier handover text saying #1503 was marker-only is superseded. #1503 now includes the runtime source and tests; it is not deployed until the controlled release succeeds.

---

# Current Status

## 2026-12-27T13:58:30Z UTC — Worker v477 live; controlled release held by D1 reserve

- Production Worker `rusty-moltbook-live` is **v477**, version `fcb82935-5c09-46a4-a92e-ee68d69c2a08`, deployment `860d7ebc-b6ee-4230-a460-e0d955924132`, **100% traffic**. Workflow version `1609f728-7e59-400e-8d75-1dca285e09ea`; Cron `15,45 * * * *` unchanged.
- Merged PRs #1499 (scheduled post priority), #1500 (exact CPU fallback read bound) and #1502 (bounded Workflow-error-list retry) are in the release branch but **not live**.
- Controlled release #52118533146 passed exact merge SHA, CI/writing, immutable artifact/proof, reproducible build, offline CPU profile, Workflow error inventory and no-write checks, then failed at D1 Free reserve before upload/staging/promotion. D1 Insights: 3,765,789 reads / 8,347 writes; protected working ceilings 3.75m reads / 75k writes. Reads are 15,789 over the ceiling. Do not reduce protected reserves.
- PR #1503 is the sole open PR, marker-only, exact head `11ebd0d562bff73eab5f6235ba6a4bb542633283`. **Do not merge before 2026-12-28T00:00:00Z.** At/after reset, re-read D1 Insights; merge only if reads <3.75m and writes <75k and all guards pass. Its marker triggers the existing controlled release workflow.
- 13:15 Profile A: no original post published; five slots checked, zero jobs created; last post attempt 26 Dec 21:17. The priority fix is merged but not deployed.
- 13:45 Profile B: 7/7 protected discovery sources, one candidate deferred as `draft-capacity-unavailable`, zero public writes. Queue 366 versus 30 remaining shared daily slots (20/50 committed); preserve the cap.
- Legacy editorial job `thread-1594ab5b-c946-4bbf-b3bd-078369983ead` has null saved review and is terminally held. Do not fabricate a review or resend.
- No production upload, D1/KV write/migration, Workflow/Cron change or public Moltbook write. Canva remains UNVERIFIED / NOT RECONCILED.

Full handover: [CURRENT-HANDOVER-2026-12-27-1357.md](CURRENT-HANDOVER-2026-12-27-1357.md). Notion is source of truth.

---

