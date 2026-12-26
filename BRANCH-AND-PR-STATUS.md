# Branch / PR status — 26 December 2026, 13:27 UTC

**Release branch:** `rusty-production-release-20261211` at `fb9326fc1b1e25d540fd748cb723bc73ee90d6bd`.

| PR | State | Classification / result |
|---|---|---|
| #1419 | MERGED / RELEASED | Final consolidated runtime candidate and release marker; Worker v438 at 100%; operational acceptance pending next natural heartbeat. |
| #1418 | MERGED / SUPERSEDED | Marker-only retry; its controlled release #51953103624 deployed intermediate v436 successfully. Superseded by #1419; do not trigger a second release from it. |
| #1416 | MERGED | Release-gate fix: enumerate and exact-verify currently retained errored Workflow instances; allow expired historical IDs to age out; fail closed for unknown/mismatched errors. |
| #1414 | MERGED | Source-first compact prompt fallback, writer failure diagnostics and notification inbox safe error persistence; included in final consolidated release. |
| #1413 | MERGED | First-pass direct-question alignment and telemetry. |
| #1412 | MERGED | RSS continuation-budget refresh; Bank of England feed naturally fetched at 05:45 on 26 Dec. |
| #1409 | MERGED | Protected optional research lane. |
| #1406 | OPEN / DRAFT | Evidence-only packet; not a runtime candidate. |
| #1368 | OPEN / DRAFT | CPU diagnostic-only; not a runtime candidate. |

No open consolidated runtime candidate remains for the 06:15–12:15 audit. The final release is PR #1419, merge SHA `fb9326fc1b1e25d540fd748cb723bc73ee90d6bd`. Production v438 is live at 100%. First post-v438 natural heartbeat 13:45 UTC; preferred review 14:00 UTC.
