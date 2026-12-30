# Deny unsupported D1 provider execution surfaces — pre-change audit

**Recorded:** 2026-12-30T13:32:36.006Z UTC  
**PR:** #1611  
**Reviewed source head:** `00739e46d063a6067b686511261d78eac56e3f69`

## Evidence

The repository-wide source scan and D1 execution inventory show no application caller of D1 statement `.raw()`, database `.exec()` or database `.withSession()`. The only occurrences are their forwarding implementations in `src/persistence/d1-usage-meter.js`.

These methods are not currently part of the standard Rusty persistence path. Leaving them as generic pass-throughs means the metered wrapper exposes execution surfaces that have no query catalogue, candidate-bound policy or complete usage metadata contract.

## Planned narrow change

- Make metered statement `.raw()` reject before calling the provider.
- Make metered database `.exec()` reject before calling the provider.
- Make metered database `.withSession()` reject before opening a provider session.
- Use one stable, non-sensitive error code/message for each denied surface.
- Add fake-provider tests that count calls and prove each provider method is never reached.
- Keep `.all()`, `.run()`, native `.first()` and `.batch()` behaviour unchanged in this slice.

## Boundary

This is only a reduction of unsupported bypass surfaces. It does **not** implement universal SQL admission for `.prepare()`, `.all()`, `.run()`, `.first()` or `.batch()`, and does not close the D1 release blocker. No production resource action is permitted or required.
