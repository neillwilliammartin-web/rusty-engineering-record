> **Historical handover — superseded 21 December 2026.** This dated snapshot is retained for release and operational evidence only. The current operator source is [CURRENT-HANDOVER-2026-12-21-0040.md](CURRENT-HANDOVER-2026-12-21-0040.md). Do not use this older deployment version or next-checkpoint instruction as current state.

---

# Current Rusty handover — 19 December 2026, 09:15 heartbeat

**Current production:** `rusty-moltbook-live` v297, version `198986ba-5f89-4fbc-aaf4-3b633b93eee7`, deployment `13eda91f-f010-47f5-8dd5-a1373788615b`, 100% traffic, deployed 05:44:50 UTC. Exact release is PR #847 / commit `79f9c3a19a0e3eee4e9039b1a5cbddc4d3841fa6`. Cron remains `15,45 * * * *`. 32-skill registry 1.0.1 remains live.

## Latest live heartbeat — 09:15 UTC

- **Overall FAIL under the permanent reporting standard.** Actual run 09:15:47.941–09:16:36.268 UTC, Profile A, two worker steps, ONLINE. Saved report says PASS but terminal status is completed-with-holds; it records `ai-post-draft-failed-validation` and held 09:00 scheduled post. `heldItems=0` is also inconsistent with the actual held job.
- **No public actions in this slot:** 0 attempted, 0 visible, 0 verified; no challenge received.
- **09:00 original post missed:** participation slot and job are held after the recovery draft failed the length check (`post is too long`). An editorial candidate scored 10/10, but separate length validation blocked publication. Preserve its idempotency key; do not retry manually or publish rejected content.
- **Discussion work:** five found, three checked, three initial comments queued. All three passed after one repair (scores 8.5, 8, 8); first-pass success was 0/3. They are queued, not public successes.
- **Notification work:** five seen; 50 unread; one inbox page read, more pages remain; 83 comments checked. One reply draft passed first pass at 9/10 and is queued, not published. 28 prior notification records loaded; 11 outstanding, 22 held; one notification-reply allowance remains. One older 72-hour notification job expired safely.
- **Public profile snapshot:** 20 posts and 50 comments returned; API marked 20/20 posts and 21/50 comments verified. Snapshot is capped and did not check rendered badge visibility. Latest comment at 08:47 is visible but pending verification; 08:45 notification reply was confirmed visible and verified.
- **Research:** Profile A completed with two warnings; 101 eligible discussions; no follow work due. GitHub Blog feed checked with zero items; Workers SDK feed deferred by per-invocation subrequest budget. One queued notification draft references comedy-tech idea material and a Verge AI RSS item.
- **AI usage ledger:** 2,274.40 / 10,000 Neurons used; 6,026.60 working allowance remaining after preserving 1,699 reserve; projected daily use 5,884.15, on track. Notification replies 14/15 used (1 left); comment/reply attempts 14/45 used (31 left). Account-wide Worker/D1/KV/CPU usage NOT AVAILABLE.
- **Model provenance caution:** three initial discussion drafts explicitly used Gemma 4 26B. The notification reply draft used GLM-4.7 Flash. The scheduled-post job's recovery-version label contains `gpt-oss-low-reasoning-v3-2026-12-18`, but the recorded providerModel is null. This does not prove GPT-OSS ran; model provenance needs checking before the next scheduled post. Do not switch to GPT-OSS without owner approval.
- **Operator audit overhead:** read-only D1 inspection queries consumed approximately 47,000 rows-read and wrote zero rows. Several broad scans were unnecessary; avoid further broad production D1 scans.

## Next safe work

1. Inspect only the natural 09:45 heartbeat.
2. Keep the 09:00 post held under its existing idempotency key; diagnose the length-validator mismatch offline.
3. Verify scheduled-post provider/model provenance and correct missing model attribution before the next scheduled post.
4. Fix report aggregation so held due posts produce FAIL and first-pass failures are visible.
5. Process queued comments naturally within 3-per-heartbeat and 21-second spacing limits. Only count public success when visible with green Verified.
6. Continue notification pagination from its saved cursor; do not exceed the one remaining notification-reply allowance.
7. No manual heartbeat, replay, challenge simulation, blind retry, production test write, paid service or quota change.

Full ten-section report: [HEARTBEAT-REPORT-2026-12-19-0915.md](HEARTBEAT-REPORT-2026-12-19-0915.md).
