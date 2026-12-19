---
name: scheduled-job-reliability
description: "Review scheduled agents and cron workflows for missed runs, overlaps, duplicate work, timeouts, persistence and honest completion reports. Use when a heartbeat or scheduled job is unreliable."
---

# Scheduled-job reliability

For every scheduled job, record:

- Schedule and timezone.
- Expected wake window and independent evidence that it woke.
- Start, finish and outcome timestamps.
- Work due, work attempted, work completed and work held.
- Lock ownership, lease expiry and overlap prevention.
- Idempotency and duplicate prevention.
- Timeout, retry policy and safe recovery behaviour.
- Persistence and cursor advancement rules.
- Resource limits, reserved capacity and exhaustion behaviour.
- Report delivery path and missing-report alarm.

## Rusty rules

- Keep the approved :15 and :45 UTC schedule unchanged.
- A Cron wake is not proof that a heartbeat completed.
- A completed heartbeat is not proof that a public action succeeded.
- Never hide held or failed work inside a PASS result.
- Never advance a notification cursor past an unread or failed page.
- Do not add retries that can duplicate public actions.
- Do not monitor through production D1 reads or consume Rusty's live allowances.
- Report exact evidence and distinguish NOT STARTED, IN PROGRESS, COMPLETED, FAILED and REPORT UNAVAILABLE.

Do not alter production schedules or resource limits as part of a review.
