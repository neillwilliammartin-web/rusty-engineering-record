# Readback-recovery continuation fixture chronology

**Pre-change audit:** 2026-12-30T05:48:12Z UTC  
**Candidate:** PR #1611. The offline CPU profile on the preceding candidate failed three research-workflow continuation assertions.

## Evidence read

- `src/worker/research-workflow-instance.js`: continuation is intentionally allowed only when the public-action completion timestamp is at or after the heartbeat lease start and before lease expiry.
- `tests/worker/research-workflow-instance.test.js`: three recovery-continuation fixtures used a heartbeat slot at 20:15 or 20:45 but supplied the first readback completion at 20:10:20 or 20:40:20, respectively.

## Finding and correction

The production guard is correct: an action completion timestamp before the lease start cannot prove that the current heartbeat still owns the lease. The test fixtures were chronologically impossible while expecting continuation. Correct only the fixture timestamps to 20:15:20 and 20:45:20; do not weaken the lease-ownership condition or alter production public-write limits.

## Safety

Test-only correction. No production workflow, lease, heartbeat, public submission, Worker or Cloudflare resource changed.
