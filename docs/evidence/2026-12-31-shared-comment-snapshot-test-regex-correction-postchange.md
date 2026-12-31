# Shared comment/reply snapshot regression — regex correction post-change

**Recorded:** 2026-12-31T02:49:00Z UTC  
**PR:** #1611  
**Branch:** `fix/rusty-d1-governor-20261230`  
**Test correction commit:** `ee5acfa61b58f8fdfcdb58de912868f3226a6251`

- Replaced the over-escaped SQL text regexes with direct string assertions.
- Replaced the index-plan regex fragments with exact plan-detail string checks, retaining all required usage, community, job and intent index assertions.
- Retained the negative assertion against temporary ORDER BY B-trees and unindexed community-reservation scans.
- No production source changed in this correction; the shared snapshot source repair remains unchanged.
- The prior source CI run had 2,823 passing tests and one failed assertion; fast feedback failed on the same assertion. The four other required workflows passed.
- All six required workflows must pass again on the new exact head. No passing claim is made yet.

No production D1 query, migration, Cloudflare API call, Worker deployment, Workflow dispatch, synthetic heartbeat or public Moltbook action occurred.
