# D1 Insights completeness contract audit

**Recorded:** 2026-12-30T05:42:08Z  
**Candidate:** PR #1611, head reviewed: `df058401f2e0899ef95f26d1adea27073e40c5e9`  
**Scope:** Documentation/source review only before candidate change. No live Cloudflare API or D1 request was made.

## Evidence reviewed

- Cloudflare API reference, **List D1 Databases by Usage**: documents `result_info.count`, `order_by`, and `query_window.from/to`. It says usage is available a few minutes after a batch completes. It does not document `result_info.completeness_watermark` or a maximum reporting delay.
- Cloudflare API reference, **List Top D1 Queries**: documents the same result-window fields and notes per-statement values are sampled estimates; it also says usage is available a few minutes after a query completes.
- Candidate `scripts/reconcile-rusty-d1-account-usage.mjs`: accepted `result_info.completeness_watermark` if present and marked the snapshot complete.
- Candidate `tests/scripts/reconcile-rusty-d1-account-usage.test.js`: a synthetic fixture supplied this undocumented field and expected a complete snapshot.

## Finding

The API's documented response contract does not contain a completeness watermark. The fact that a test fixture can inject an extra JSON property does not establish that Cloudflare returns it or guarantees its semantics. The documented phrase “a few minutes” is not a maximum delay. An echoed `query_window.to` identifies the requested window, not the latest fully ingested point.

## Decision before change

Treat every account-wide Insights snapshot as unverified unless Cloudflare publishes an authoritative completeness field/maximum-delay contract or a separately validated completeness mechanism. Do not promote an undocumented response property to a release safety guarantee.

## Planned candidate-only correction

- Remove trust in the undocumented `result_info.completeness_watermark`.
- Persist `status: unverified`, `completenessStatus: unverified`, and a null watermark.
- Replace the synthetic “watermark makes it complete” test with a regression proving an undocumented extra field is ignored.
- Keep the governor and release reserve verifier fail-closed.
- Keep PR #1611 draft. No live action or production change.


## Candidate change — 2026-12-30T05:42:24Z

- `scripts/reconcile-rusty-d1-account-usage.mjs` no longer trusts `result_info.completeness_watermark`; it explicitly stores unverified status and a null watermark.
- The previous test that promoted a synthetic undocumented watermark to complete was replaced with a regression proving the extra property is ignored.
- Candidate commits: `1c0b1105ea7cbf7761b3fc9cec433a21331f35a2` (poller) and `620a2a6188a603e57f4e2c7d2faced9425318551` (test).
- This intentionally keeps the governor closed. It does not create a completeness guarantee; it prevents a fabricated/uncontracted one.
- Exact-head CI is still required. No live API call, D1 operation, poller dispatch, migration or production deployment was performed.
