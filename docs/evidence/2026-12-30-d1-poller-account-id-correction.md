# D1 poller account-ID configuration correction

**Recorded:** 2026-12-30T03:55:00Z  
**Scope:** GitHub Actions configuration correction only. No token values were read, displayed, or changed. No Cloudflare resource, D1 schema, Worker, Workflow instance, or Moltbook public state was modified.

## Observed failure

Scheduled GitHub Actions run [52669861553](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52669861553) failed at 2026-12-30T03:18:47Z before making any Cloudflare API request. The reconciler reported that required account reconciliation credentials were unavailable.

The job log showed that `CLOUDFLARE_ACCOUNT_ID` was empty. The two token environment values were masked and were not inspected. The workflow read the account ID from a GitHub Actions secret that was not configured.

## Correction

The Cloudflare account ID is an identifier, not an authentication secret. The workflow now supplies the already verified account ID directly as a non-secret workflow setting. The two authentication tokens remain in GitHub Actions secrets and are not changed.

A regression test checks that the workflow contains the account ID and no longer expects a missing account-ID secret.

## Safety and next check

The next naturally scheduled :00/:30 reconciliation must complete successfully before the Worker governor candidate is released. The poller performs account-wide D1 Insights reads and one bounded write to Rusty's existing production D1 record table. No manual run is used to manufacture a heartbeat or public activity.
