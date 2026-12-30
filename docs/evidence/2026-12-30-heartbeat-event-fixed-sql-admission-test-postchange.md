# Heartbeat-event fixed SQL admission test — post-change evidence

**Recorded:** 2026-12-30T19:32:12.397Z UTC  
**PR:** #1611  
**Branch:** `fix/rusty-d1-governor-20261230`  
**Exact test-bearing commit:** `0c741df448cfa20738e28f80df636467747e2ae4`

## Change made

Added a direct regression for the production heartbeat-event bulk-insert SQL through ordinary metered `prepare(sql).bind(payload).run()`. The test uses the exact fixed `json_each(?)` INSERT shape registered in the shared catalogue, verifies one provider prepare and one provider run, then alters the SQL predicate and proves the modified shape is rejected with `d1-sql-not-admitted` before another provider prepare.

The existing query-ID admission tests remain unchanged. This is test-only; no production SQL, event chunking, idempotency or readback behaviour changed.

## Validation status

This exact test-bearing commit must receive fresh Source CI and required workflow results. No earlier run is carried forward as proof for this commit.

No production D1 query, Cloudflare API call, Worker deployment, Workflow dispatch, synthetic heartbeat, challenge replay or public Moltbook action was performed.
