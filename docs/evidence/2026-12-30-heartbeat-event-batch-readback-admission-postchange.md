# Heartbeat-event batch readback admission — post-change record

**Recorded:** 2026-12-30T19:19:33.697Z UTC  
**PR:** #1611  
**Code-bearing commit:** `4d6132c2f72eedb0c8a2fe2620feebfd3f901262`

## Change

- Replaced the generated placeholder-list readback with one fixed SQL template using `json_each(?)`.
- Added catalogue admission for the JSON ID array, limited to 90 safe runtime-record IDs and the existing serialized-size ceiling.
- Routed every chunked heartbeat-event readback through `allAdmitted()`.
- Preserved the 90-ID chunks, 18-event insert chunks, duplicate-ID rejection, exact saved-row comparison and event cache update.
- Added provider-boundary tests for malformed JSON, NUL-containing IDs, 91-ID overflow, and one valid bounded read.

## Validation state

At the time of writing, the exact-head GitHub Actions checks were queued/pending. No passing CI claim is made. Re-check the exact current PR head and all five required workflows before treating this change as validated.

## Remaining D1 admission work

- Multi-row heartbeat-event INSERT still uses generated SQL and the generic write helper.
- Dynamic fresh/recovery job-candidate reads remain generic.
- The conditional usage-reservation INSERT remains generic.
- The joined comment-usage aggregate remains generic.
- Ordinary `prepare(sql)` on the metered wrapper still needs a complete deny-by-default review.

Universal D1 admission is not yet complete.

## Production CPU

This is source-level D1 admission work, not evidence that Cloudflare CPU fixes work in production. I agree with the owner's point: the meaningful CPU result comes only after an authorised deployment and observation of natural production heartbeats, including Cron CPU and direct Workflow-step CPU. Offline profiles are supporting evidence only. No live Cloudflare call, production D1 access, Worker deployment, synthetic heartbeat, manual wake, challenge replay or public Moltbook action was performed.
