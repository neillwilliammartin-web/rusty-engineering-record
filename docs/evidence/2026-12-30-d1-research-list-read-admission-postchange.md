# Research history-list admission — post-change record

**Recorded:** 2026-12-30T17:55:00.071Z UTC
**PR:** #1611 (draft, open, unmerged, undeployed)
**Candidate head at record time:** `514261ceff725ad39fce6030d8e32c53fb760c70`
**Source change:** `e4af2f474ad5fcb34e35b9db6ef0325477dd4253`
**Provider-boundary test:** `514261ceff725ad39fce6030d8e32c53fb760c70`

## Change made

- Added fixed catalogue entries for unfiltered, kind-only, lane-only and kind+lane research-history reads.
- Added binding validation for filter values and bounded integer limits.
- Routed each `listResearchRecords()` read through `prepareAdmitted()` before provider `prepare()`.
- Preserved the kind-indexed materialised 2,001-row source window, lane filtering, descending created_at/id ordering, overflow rejection and cache behaviour.
- Added a provider-boundary regression covering malformed query shapes, filter values and limits. It asserts that all invalid inputs are rejected before any provider prepare call and that each valid shape prepares once.
- Kept the strict timestamp validation. Corrected the test clock and both record `createdAt` fixtures to canonical millisecond ISO strings.

## Validation state

The exact-head GitHub Actions workflows were created for head `514261ceff725ad39fce6030d8e32c53fb760c70`:
- Source CI run `52807261276` — queued at last check.
- Fast PR feedback run `52807261067` — in progress at last check.
- Offline CPU profile run `52807261162` — in progress at last check.
- First-pass writing run `52807261263` — in progress at last check.
- Independent Cron watchdog run `52807261222` — in progress at last check.

No passing result is claimed until these exact-head runs complete. Earlier failures on prior heads are not treated as current-head results.

## Safety

No live Cloudflare/D1 operation, migration, Worker/Workflow/Cron change, deployment, heartbeat, public Moltbook action or challenge replay. The separate schedule discrepancy remains open and is not changed by this D1 slice.
