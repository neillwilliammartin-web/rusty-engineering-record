# D1 initialisation classifier — correction and validation follow-up

**Recorded:** 2026-12-31T08:46:00Z UTC  
**Candidate PR:** #1665  
**Previous candidate head:** `284135e35815ee1c560d2d4766198bff705f27db`  
**Corrected candidate head:** `7325dbbbc4269ab3fb6c059b24f536d3f8f56903`

## Validation failure observed

The full offline suite ran 2,694 tests: 2,693 passed and one failed. The failing test was the new positive regression for the production three-part initialisation name. The implementation's regular expression contained an extra escaping layer, so the literal `\d` was matched rather than decimal digits and the classifier returned null. The fast-feedback workflow independently failed at the same classifier regression.

## Correction

The matcher now uses the intended single regex escape for exactly 17 decimal digits in the heartbeat identifier. The existing positive production-shape test and negative unknown-name test remain unchanged. This is a narrow matcher correction; no D1 allowance, reservation, lease, public-action, retry or deployment behaviour was changed.

## Next validation

Require new exact-head CI to rerun the targeted regression and full offline suite, then the proof/build/reproducibility stages. No release approval is inferred from the previous failed run.

## Safety

No production Cloudflare changes, D1 queries/migrations, Workflow dispatches, manual/synthetic heartbeats, challenge replays or public Moltbook actions were performed. The failed production Workflow remains untouched in history.