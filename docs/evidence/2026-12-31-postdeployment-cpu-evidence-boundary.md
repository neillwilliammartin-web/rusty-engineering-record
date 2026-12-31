# Post-deployment CPU evidence boundary

**Recorded:** 2026-12-31T05:06:38Z UTC

The current production Worker is `d9035d8e-8cb4-4d2d-844d-a649979ecad5`, verified at 100% traffic. Its bundle SHA-256 is `5d4a5fbf28f5fda314ccc1d061a8dceb7639026bce0312b97a236b9c3fa59d83`. The natural Cron schedule remains `15,45 * * * *`.

The 11.203 ms p95 / 12.364 ms maximum CPU observation was collected before the first deployment from the previous Worker version `8f5275e9-20aa-4721-89b1-2a339e3a837c`. It is not a measurement of either deployed candidate. No natural Cron slot occurred between the two deployments, so post-deployment Cron CPU remains pending.

No direct Workflow-step CPU measurement has been retrieved. Do not infer it from Cron CPU or mark the direct Workflow-step gate as passed. Preserve the strict below-10-ms acceptance for both Cron and complete direct Workflow steps; do not revive the old 5-ms preference.

The next natural evidence slots are 05:15 and 05:45 UTC. Do not synthesize or manually dispatch a heartbeat or Workflow instance. Direct production Observability/heartbeat log reads remain unperformed pending fresh explicit user approval.
