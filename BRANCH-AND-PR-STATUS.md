# Candidate update — 13 December 2026, 02:43 UTC

- PR #174 is the active ONLINE/OFFLINE candidate. Current branch head is `1725c65e7d5ee4f56943725d4836f396ae0bd0a7`.
- Prior exact head `e72fad0b3aaecff9e9bda5d3586d980c2d2a846b` passed source CI `49057493325` and isolated restart proof `49057493312`, including cross-isolate D1 marker readback and successful cleanup.
- The current head adds a stricter resource-lock reset rule: a valid exhaustion start timestamp determines the UTC reset; a stale or malformed stored `offUntil` cannot unlock a current-day lock early. Regression tests cover this case. Re-run exact-head source CI and isolated proof before merge.
- The notification retry repair remains included: persist the per-post retry marker before advancing the cursor, and retain the previous cursor if the marker cannot be saved.
- Production remains Worker v126, D1 mode `observation`, operation version 637, no resource stop reason. No production change has occurred.
- Only post-02:15 UTC events are active triage.

---
