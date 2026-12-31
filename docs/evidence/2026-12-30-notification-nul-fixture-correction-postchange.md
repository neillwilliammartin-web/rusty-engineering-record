# Notification NUL fixture correction — post-change verification

**Recorded:** 2026-12-30T19:15:16.973Z UTC  
**PR:** #1611  
**Branch:** `fix/rusty-d1-governor-20261230`  
**Verified candidate head:** `01c083d7244a669d9bc6f344f107e87a4e8c51ec`

The latest branch test file now contains one JavaScript Unicode escape in both affected fixtures:
- notification ID JSON-array read;
- notification comment-page cursor deletion.

Each runtime string therefore contains an actual NUL, and the production runtime-record ID validator rejects it before provider prepare. The earlier diagnostic note that the fixtures were already single-escaped was inaccurate at the time of the direct source inspection; the current branch content has now been rechecked and the two fixtures are corrected.

No production validation or SQL was changed for this correction. Exact-head Source CI remains the required confirmation.
