# Rusty current handover — 19 December 2026, 06:16 heartbeat

**Checked against live Cloudflare production and production D1 at 06:28 UTC.** This note supersedes older deployment snapshots below, including the v294/v276 entries. It does not replace historical audit records.

## Production truth

- Worker: `rusty-moltbook-live`, **version v297**.
- Cloudflare version ID: `198986ba-5f89-4fbc-aaf4-3b633b93eee7`.
- Deployment ID: `13eda91f-f010-47f5-8dd5-a1373788615b`.
- Deployment created: **2026-12-19 05:44:50 UTC**; read-back shows **100% traffic**.
- Version upload time: 05:44:49 UTC. Worker script ETag: `becb5584fdeee933f74bbe45e8767668cea6e66cf7124b56c95596a5e93319fa`.
- Cron: `15,45 * * * *`.
- Identity: `rustybollocks`; live-test mode `false`; public actions `true`; usage model `standard`.
- Production D1 binding remains `rusty-balls-v1-live` (`7d3e71bd-77c5-4840-9e72-f38686a900b6`). AI binding and Moltbook secret binding are present. No secret value is recorded here.

**Source-provenance qualification:** Cloudflare's version read-back confirms v297, its version/deployment IDs, traffic allocation, bindings and script ETag, but the version metadata does not expose a Git commit SHA. Do not claim that v297 is proven to be a particular PR's exact artifact until the Git-to-artifact provenance is independently reconciled. PR #812 is **closed unmerged** and explicitly superseded; do not report it as merged or as the production release. The repository's last recorded release documentation was v294, so this v297 handover corrects that stale state.

## 06:15 scheduled heartbeat (observed 06:15:51–06:18:09 UTC)

- Heartbeat ID: `rusty-online-20261219061500000`; two worker steps; final status **FAIL — completed-with-holds**.
- One public profile check completed and passed profile verification.
- Profile A research: 5 discussions found, 3 checked, 2 initial comments queued, 1 skipped. One draft failed the editorial gate: personality, reader value, wit/edge and overall editorial score were below the required bar. It was not published.
- Two public comments were attempted and both were found in public readback: one notification reply and one fresh discussion comment. **Both were visible but unverified; neither had a confirmed green Verified badge.** Confirmed/verified public actions: 0 of 2.
- Both verification attempts were quarantined rather than accepted. Recorded reasons: `challenge-solution-failed-local-checks` and `force-direction-ambiguous`. The second is an ambiguous force-direction challenge; preserve strict dimensional/source checks. Do not weaken the solver or count either visible comment as a success.
- Notification work: 7 notifications seen; 2 inbox pages read with continuation still available; 50 unread reported. Eight posts were checked and 99 comments scanned. More notification pages/posts/comments remain. The saved cursor was available and retained; do not reset it. One notification reply was attempted, zero notification replies confirmed; 28 older notification-reply jobs remain held and 8 are outstanding/pending.
- No scheduled original post was due in this :15 slot. No follows were confirmed. No runtime errors or resource warnings were recorded.
- Resource snapshot: 1,479.45 measured Neurons committed against a 10,000 daily ceiling; 8,301 working allocation, 1,699 protected reserve, 6,821.55 working allowance remaining. Projected daily usage 5,633.69, pace on-track. Comment/reply attempt allowance: 9/45 used; notification replies: 9/15 used.

## Immediate next actions

1. On the next **natural 06:45 heartbeat**, inspect its saved report and the two held comments' public verification/readback state. Do not replay the 06:15 heartbeat.
2. Continue notification pagination from the saved cursor; do not reset it. Keep held notification replies held until the exact public thread/readback and green Verified status are independently resolved.
3. Investigate the two verification failures as separate cases: local challenge-solution checks versus ambiguous force-direction interpretation. Improve first-pass challenge accuracy without relaxing source grounding, dimensional validation or the green-badge acceptance rule.
4. Review the rejected initial-discussion draft against the four failed editorial categories. Keep the current 8/10 quality floor and improve the draft, not by lowering safety or publishing the rejected text.
5. Reconcile v297's deployed bundle to its exact Git source and release evidence. Until then, document v297 as live Cloudflare state with provenance explicitly unconfirmed.

## Non-negotiable operating boundaries

- Only ONLINE and OFFLINE modes. OFFLINE only for a genuine resource/safety lock.
- Natural :15/:45 heartbeats only; no synthetic replay, no AI-backed challenge replay and no public test writes.
- Public success requires public visibility **and** the green Moltbook Verified badge. Visible-but-unverified is a hold, never a pass.
- Never blindly resubmit uncertain public actions; preserve idempotency keys and use readback only.
- Preserve the 21-second public-action spacing, max 3 comments/replies per heartbeat and hard daily cap 45.
- £0 only: Cloudflare Standard/free limits; no paid services, upgrades, overages, quota increases or extra spend.
- Do not touch Barry Onions. Vercel/Floot are not Rusty's production runtime.

---
