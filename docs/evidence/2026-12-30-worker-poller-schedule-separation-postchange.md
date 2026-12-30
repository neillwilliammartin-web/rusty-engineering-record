# Worker and poller schedule separation — post-change checkpoint

**Recorded:** 2026-12-30T17:59:57.212Z UTC
**PR:** #1611
**Reviewed head before this evidence note:** 42a881b04b85eeab94e5b3665e9db829ecf34a4f

## Rationale reconciliation

The source history documents a concrete reason for moving the **account-wide D1 usage poller** from :00/:30 to :10/:40: a naturally scheduled poller run had been delayed by nearly 18 minutes, and a :00/:30 result could then be about 27 minutes old at the next :15/:45 Worker heartbeat, exceeding the governor's 25-minute freshness threshold. The poller was moved to :10/:40 to collect closer to each heartbeat, five minutes before it, without increasing its 48 daily runs.

The candidate later moved the **Worker itself** to :10/:40 and aligned Workflow, operation-mode, governor, watchdog and release checks. Its reconciliation note describes a consistency/coordination decision, but the reviewed evidence does not establish an independent operational need to move the Worker. In fact, moving both poller and Worker to the same minute removes the intended five-minute lead and can create a race between snapshot collection and heartbeat admission.

The separate schedule model is therefore:
- Account-wide D1 poller: :10/:40 UTC.
- Natural Worker / Workflow heartbeat: :15/:45 UTC.
- Public activity observation remains a separate :00/:30 cadence where enabled.

## Source correction

The candidate Worker Cron and Profile A/B mapping are restored to :15/:45. The independent watchdog queries :15/:45. The two Workflow launcher fixtures have been moved to :15/:45 and their deterministic ID expectation updated. The stale scheduler unit-test wording is also aligned. The legacy non-Workflow handler profile mapping was corrected to :15/:45.

## Validation state

On the preceding head `853103f19090ef6b21a74e6a4dcb805649ac792c`, the offline CPU profile identified two Workflow launcher fixtures still using :10/:40. Those fixtures and the remaining legacy handler mapping have now been corrected. A new exact-head CI cycle was triggered on the current branch head; no result is claimed until it completes.

The earlier two failing Workflow tests were rejected by the existing :15/:45 payload validator because their test times were :10/:40. They did not establish that the natural Worker should move to :10/:40.

## Safety

No live Cloudflare Cron was read or changed. No poller dispatch, D1 operation, Worker deployment, heartbeat or public Moltbook action occurred. PR remains draft/open/unmerged/undeployed.
