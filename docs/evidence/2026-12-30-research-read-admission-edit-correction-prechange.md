# Research read-admission patch correction — pre-fix audit

**Recorded:** 2026-12-30T18:39:07.389Z UTC  
**PR:** #1611  
**Known-good source base:** `69401388a08524a4d309cbcdfe47e361244e915b`

## Finding

The first automated edit attempt used source offsets captured before inserting large SQL constants. Those offsets shifted, so the resulting candidate source became malformed: query text and helper calls were spliced into catalogue entries, and several generic callsites remained. The candidate must not be accepted or tested as a valid implementation in that state.

## Recovery

Rebuild the change from the known-good source base `69401388a08524a4d309cbcdfe47e361244e915b`, replacing each complete callsite by a fresh marker lookup after every edit. Verify the complete catalogue block and every affected method by readback before running CI.

No production D1, Cloudflare API, Worker deployment, Workflow dispatch or Moltbook action was performed.
