# Exact historical readback-recovery failures — post-change audit

**Recorded:** 2026-12-31T04:52:55.717Z UTC  
**Release branch candidate parent:** `b84acca5e54403cfa4328eaba6f87824f24fee52`

- Added only the five exact v48986623 readback-recovery failures to the historical incident catalogue.
- Added an explicit empty failed-step constraint for these five; the verifier now checks that the Workflow detail contains a steps array with zero failed steps.
- Added fixture coverage for all exact fields and negative mutations, plus the 49-step reserve charge for the current-day failed instance.
- No failed instance is marked successful, removed, retried, or given reduced usage. Each remains charged at 49 steps.
- The recovery lane remains 8 and the total Workflow request ceiling remains 49.
- No Cloudflare or Moltbook production operation was performed by this repository change. Fresh exact-head checks and the guarded release preflight remain mandatory.
