 # Readback adapter propagation — pre-change audit

Recorded: 2026-12-31T04:44Z UTC

The controlled release diagnostics from run 52902416794 identified five retained natural Workflow failures in the readback-recovery lane. The lane limit is 8 and must remain unchanged.

Code-path inspection confirmed both adapters swallow hard budget errors at their outer catch:
- Community-action recovery explicitly rethrows hard resource errors from each endpoint fallback, then the outer catch turns them into an ordinary unavailable result.
- Heartbeat-platform recovery does the same in its read helpers, then the outer readPublic catch turns the error into public-readback-failed.

The heartbeat engine only sets readbackPerformed=false when the exact WORKER_SUBREQUEST_BUDGET_EXHAUSTED / notSent:true error reaches it. Swallowing the error leaves that flag true, so the coordinator attempts a one-request accounting charge even though the budget snapshot did not increase. At 8/8 that raises the observed RangeError.

Decision: in recovery mode only, rethrow hard budget exhaustion from each outer adapter catch. Preserve ordinary unavailable handling for network/HTTP errors and preserve existing non-recovery semantics. Add adapter-level regressions. No increase to limits or retries.
