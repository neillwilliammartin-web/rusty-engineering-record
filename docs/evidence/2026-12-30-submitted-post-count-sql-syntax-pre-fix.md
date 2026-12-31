# Submitted-post count SQL constant syntax failure — pre-fix audit

**Recorded:** 2026-12-30T18:50:00.820Z UTC  
**PR:** #1611  
**Failing exact head:** `61d7f98df4c6ca2ad249447644c1b409e41c15db`  
**Evidence:** Source CI run `52816862012`, job `163492402239`

## Finding

The first source-CI run after cataloguing the submitted-post daily count query failed before the test file could load. Node reported a syntax error at line 116 of `src/persistence/d1-heartbeat-repository.js`: an orphaned string-concatenation operator immediately before the semicolon in `HEARTBEAT_SUBMITTED_POST_ATTEMPT_COUNT_READ_SQL`.

The constant extraction omitted the final SQL predicate string `WHERE json_extract(intent.payload_json,'$.intent.kind')='post'` and left the preceding concatenation operator. The intended query is therefore incomplete and the module cannot parse.

## Planned correction

Restore the exact final predicate as the final concatenated string segment and terminate the constant normally. Re-read the complete constant and the method callsite, then wait for a fresh exact-head Source CI run. No query semantics or bindings should change.

No production D1, Cloudflare, Worker, Workflow or Moltbook action occurred.
