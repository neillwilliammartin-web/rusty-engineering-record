# Workflow diagnostic sanitisation correction — pre-change audit

**Recorded:** 2026-12-31T04:29:30.528Z UTC  
**Current branch head:** `1912269bbdc723d30229cfd88795a420bbf85bee`

Review of the newly added diagnostic helper found that the generated JavaScript source contained over-escaped regular-expression backslashes. The intended redaction/control-character patterns therefore would not behave as designed. This is a source-generation defect in the new diagnostic-only helper, not a production finding.

Decision: correct the regex literals and strengthen the focused test to exercise an actual newline, bearer-like string and URL. Keep the diagnostic output bounded and fail-closed release behavior unchanged. No production or external action is involved.
