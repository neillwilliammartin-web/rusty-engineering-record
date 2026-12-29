# Offline scan-bound review: recent public-comment history

**Recorded:** 2026-12-29T22:29:36Z UTC  
**Source audited:** `src/persistence/d1-heartbeat-repository.js:listRecentPublicComments` and `src/research/research-cycle.js:loadCreativeHistory`.  
**Method:** Local SQLite 3.46.1, synthetic runtime records. No production data or Cloudflare services.

## Call path

`loadCreativeHistory` calls `listRecentPublicComments(10)` when discussion-candidate writing needs recent public comments. The result is held in the cycle's `discussionCreativeHistory` variable, so this is one read per relevant research-cycle call, not one read per candidate.

The current query scans `action_intent` rows in descending creation order, filters to comment-like intent kinds, joins each matching intent to its outcome, and then filters for a visible outcome with public-readback visibility evidence. It returns the newest 10 qualifying rows.

The existing `idx_rusty_runtime_type_created_id(record_type,created_at DESC,record_id DESC)` preserves order, but the LIMIT does not bound how many intent rows must be checked before 10 visible comments are found.

## Candidate experiments

Synthetic fixture: 50,000 action intents plus 50,000 action outcomes; 5,000 comment-kind intents; only 10 visible comment outcomes placed at the oldest end. Original query returned the same 10 rows in about **635,000 SQLite VM steps**.

1. **Partial index on comment-kind intents.** A narrow index over action-intent creation order, partial on the four comment-like kinds, reduced work to about **45,090 steps** (about 92.9% fewer) with identical result/order. However, in a separate 100,000-record insert fixture it added about 266 KB and median local insert time increased from 0.814 s to 1.105 s (+35.8%). This is not D1 write billing or latency evidence.
2. **Partial index on visible outcomes + outcome-first CROSS JOIN.** When only 10 outcomes were visible, this used about **288 steps** and returned the same 10 rows. But in a second fixture where 45,000 posts were also visible while only 10 comments were visible, it used about **675,000 steps**, worse than the original, because it scanned many visible outcomes and sorted the comment subset. The planner also reordered a normal JOIN; CROSS JOIN was required to preserve outcome-first traversal.
3. **Differential correctness.** The outcome-first query matched the original result set/order across 50 randomized fixtures at limits 1, 10, 50 and 200 (200 comparisons), including missing outcomes, visible/not-visible/uncertain states, both public-readback evidence paths and all supported action kinds.

## Decision

**No source or migration change.** Both index approaches have workload-sensitive trade-offs. The intent-kind index gives a steadier scan reduction but a material synthetic write penalty. The visible-outcome index is tiny and very fast when visible outcomes are sparse, but can be slower when many visible non-comment actions exist. There is no measured live distribution to justify selecting either.

A safe follow-up would need representative non-sensitive workload distribution evidence and a write-cost-aware design. Do not add an early LIMIT before outcome filtering: it could omit the newest visible comments and change the history supplied to writing.

## Safety

Offline SQLite only. No Cloudflare, D1, KV, Worker, Workflow, production or Moltbook operation. No migration or runtime source change.
