# D1 Workflow initialisation step classification — pre-change audit

**Recorded:** 2026-12-31T08:44:00Z UTC  
**Production observation:** 2026-12-31 05:45 UTC  
**Workflow:** `rusty-online-20261231054500000`

The production Workflow's first durable step failed with `D1DailyGovernorError`. Its name is `rusty-research:rusty-online-20261231054500000:initialize`. The D1 governor's `d1StepClassForName()` required at least four colon-separated parts for generic research names, but the real initialization name has three. It therefore returned an unknown class and admission failed closed.

The reservation was present and had a fresh preflight snapshot at initialisation. The subsequent failure-report step recorded `heartbeat-lease-not-owned-or-expired`; this followed initialization failing before normal lease completion and is not evidence that the reservation was absent. The exact instance detail and prior production inspection remain the source evidence.

**Correction:** Recognise only the exact three-part `rusty-research:<17-digit rusty-online heartbeat id>:initialize` shape as initialization. Keep all other unknown/short names rejected. Add positive and negative regression tests.

**Safety:** No D1 query/migration, production Cloudflare mutation, Workflow dispatch, manual/synthetic heartbeat, challenge replay, public Moltbook action, secret access or production restart was performed. The failed instance remains in history.