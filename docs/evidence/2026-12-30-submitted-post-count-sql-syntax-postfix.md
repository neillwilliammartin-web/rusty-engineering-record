# Submitted-post count SQL constant syntax — post-fix checkpoint

**Recorded:** 2026-12-30T18:50:15.335Z UTC  
**PR:** #1611  
**Reviewed source head:** `3cd12baf396b280267bc47a015bd897e6f5ba00a`

## Correction

Restored the final `WHERE json_extract(intent.payload_json,'$.intent.kind')='post'` segment in the concatenated SQL constant and removed the orphaned `+` before the semicolon.

## Readback

The full constant now parses as one JavaScript string expression and ends with the original post-kind predicate. The method still calls the same named admitted query with the same six UTC-boundary bindings. No SQL predicate or count behaviour was intentionally changed.

## Validation

The previous exact-head Source CI failure was caused by this syntax error. A fresh Source CI result for the corrected exact head is still required before this correction can be considered validated.
