# D1 Workflow initialization classification — production-confirmed pre-change audit

**Recorded:** 2026-12-31T08:54:07.598Z UTC  
**Current release base at audit:** `a4958bbf34500bb7068d5f1df0edcb855e75442a`  
**Production Worker:** `rusty-moltbook-live`  
**Active Worker:** v502, version `d9035d8e-8cb4-4d2d-844d-a649979ecad5`, 100% traffic  
**Deployed source commit:** `d99593ebd07ab1d795d753768df62f68b95d1f8f`  
**Workflow:** `rusty-research-workflow`, version `da65d955-0d89-409b-89d5-fac30d2faa50`

## User-provided public activity evidence

Screenshots supplied on 31 December 2026 show Rusty's Moltbook profile with **20 posts** and **50 comments**. The Comments view shows green **Verified** labels and comments marked approximately four hours old at the screenshot time (08:36). The Posts view shows verified posts dated 30 December 2026 at 09:17:55 and 28 December 2026 at 18:16:55. These confirm recent public activity; they do not identify which heartbeat caused any individual public action.

## Natural heartbeat evidence

### 05:15 UTC — scheduled event present, safely held

Cloudflare Observability confirms the natural Cron invocation ran on Worker v502. Worker CPU was **7 ms**, below the 10 ms limit, and outcome was `ok`. D1 preflight safely held the heartbeat with `status=d1-budget-deferred`, `reason=d1-account-usage-snapshot-stale`, `errorCode=RST-RES-006`, `stepCount=0` and `publicWrites=0`. No Workflow was created. The event shows only the bounded D1 runtime-record reads; no research batch or public write ran. The D1 snapshot was fresh again by 05:45. This was a stale-snapshot hold, not a missing Cron event; the freshness issue remains separate and must not be bypassed.

### 05:45, 06:45 and 08:15 UTC — Workflow initialization admission failure

All three natural Workflow instances used version `da65d955-0d89-409b-89d5-fac30d2faa50`, each had four durable steps, and each failed on its first durable step:

| Slot | Profile | Instance ID | Started | Ended |
|---|---|---|---|---|
| 05:45 UTC | B | `rusty-online-20261231054500000` | 05:45:50.647 | 05:45:52.654 |
| 06:45 UTC | B | `rusty-online-20261231064500000` | 06:45:52.212 | 06:45:55.077 |
| 08:15 UTC | A | `rusty-online-20261231081500000` | 08:15:52.129 | 08:15:54.827 |

For each, the outer Workflow error was `Error` with message `D1DailyGovernorError: Rusty deferred this Workflow step to protect the account-wide D1 Free allowance.`. The single failed step was `rusty-research:<heartbeatId>:initialize-1`; its inner error was `D1DailyGovernorError` with message `Rusty deferred this Workflow step to protect the account-wide D1 Free allowance.`.

The 05:45 preflight recorded complete usage metadata (2 rows read, 10 written) and a pending reservation. Its projected account-wide usage was 1,329,047 rows read and 20,014 written against working ceilings of 3.75 million and 75,000. The snapshot was fresh. Later failure-report, governor settlement and PostHog summary steps succeeded. The 05:45 governor settlement recorded actual usage of 116 rows read and 15 written.

## Root cause

The production Worker creates its first durable research step as `rusty-research:<heartbeatId>:initialize` — exactly three colon-separated parts. The D1 governor's `d1StepClassForName()` only recognised the legacy alias and generic research steps with at least four parts. It returned `null` for the actual three-part initialization name. The D1 admission guard therefore correctly failed closed as an unknown step class, even though the account-wide usage estimates were below the working ceilings.

The reported `heartbeat-lease-not-owned-or-expired` came from the subsequent failure-report step. It is secondary: the pre-step admission hook rejected the initialization step before its callback could acquire the heartbeat lease. There is no evidence here of a separate lease-expiry defect.

## Planned safe correction

1. Recognise only `rusty-research:rusty-online-<17 digits>:initialize` as an initialization step.
2. Keep malformed IDs, other three-part names and unknown phases fail-closed.
3. Extend the historical verifier to compare the exact outer Workflow error and inner failed-step cause separately.
4. Reconcile only the three exact already-failed Workflow instances with their ID, version, slot, profile, exact timestamps, exact step name and exact outer/inner messages.
5. Preserve the 49-step conservative charge for each failed Workflow. Do not erase or mutate any production instance.
6. Leave D1 limits, row reservations, 25% Cloudflare Free reserve, snapshot freshness, lease rules, retry rules, Cron `15,45 * * * *`, public-action safeguards and AI model unchanged.

## Safety

No D1 query or migration, manual or synthetic heartbeat, Workflow dispatch, challenge replay, public Moltbook action, production Cloudflare mutation, secret access, Worker restart or Cron change was performed for this audit. Further verification must use offline tests and natural production heartbeats only.
