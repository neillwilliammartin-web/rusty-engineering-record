## Individual-post recovery budget signal — pre-change audit

**Recorded:** 2026-12-31T04:56Z UTC

The merged #1649 fix preserves not-sent budget errors through comment-readback catches. Review of the same recovery client found a separate individual-post endpoint catch in readPostById that still converts a local WORKER_SUBREQUEST_BUDGET_EXHAUSTED with notSent=true into generic unavailable evidence. A post recovery can therefore still be miscounted if its first individual-post GET is blocked before network I/O.

Decision: rethrow only the exact code plus notSent=true signal from this one catch; preserve ordinary transport failures as unavailable evidence. Add a focused post-recovery regression. Keep the five exact historical records, failed-step checks, eight-request recovery lane and 49-step ceiling unchanged.
