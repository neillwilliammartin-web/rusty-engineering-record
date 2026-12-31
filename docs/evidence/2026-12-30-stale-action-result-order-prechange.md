# Stale-action result ordering — pre-change audit

**Recorded:** 2026-12-30T19:07:10Z UTC  
**PR:** #1611  
**Reviewed head:** `0844b54fa5eb6ecb26bd8fc8e3988d47a2490653`

## Finding

The bounded stale-action owner query now uses a 2,001-row action sentinel and a 2,001-owner sentinel. To make the action-result read stop early, its inner `action_rows` CTE no longer orders rows. The previous query returned rows ordered by `intent.created_at ASC, intent.record_id ASC`. The caller currently maps the returned rows directly to `actions` without sorting, so this change silently alters the order in which stale actions are reconciled.

## Planned correction

After the overflow checks, sort the bounded action rows in JavaScript by the parsed `intentCreatedAt` ascending and then `actionId` ascending. This restores the former deterministic SQL ordering for non-overflow results while retaining the 2,001-row early-stop sentinel. Overflow results remain held and are not processed.

No public action is submitted or retried by this change; no production D1, Cloudflare API, Worker, Workflow or Moltbook operation is performed.
