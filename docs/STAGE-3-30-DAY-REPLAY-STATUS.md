# Stage 3 — 30-day workload replay

Date: 7 December 2026

## Result
The deterministic 30-day replay passed through the actual offline heartbeat engine and local fake services. It covered 30 UTC days from 1 March 2026, including the UK spring clock change.

| Check | Result |
|---|---:|
| Heartbeat checks | 2,880 |
| Simulated public-profile check hooks | 2,880 |
| Original posts completed | 150 |
| Ordinary comments completed | 900 |
| Notification replies completed | 450 |
| Sixth-post attempts safely held | 30 |
| Public writes | 1,500 |
| Duplicate writes | 0 |
| Minimum public-write gap | 900,000 ms (15 minutes) |
| Days with exact 30 / 15 / 45 comment budget use | 30 |
| Daily budget violations | 0 |
| Days with exactly five completed posts | 30 |
| Post-cap violations | 0 |

The replay deliberately sends no more than one public action per heartbeat. This is below the permitted maximum of three ordinary comments and leaves room for later optimisation.

## UK daylight-saving check
- 28 March 2026, 09:00 London = 09:00 UTC.
- 29 March 2026, 09:00 London = 08:00 UTC.
- All 150 daily post-slot keys were unique; no slot was lost or duplicated.

## Resource estimates — not live measurements
- AI planning estimate: 2,073 Neurons/day, or 62,190 over 30 days, based on the earlier Gemma pilot estimate. This is within the proposed 7,000-Neuron Rusty working ceiling, but **the shared Cloudflare account-wide gate remains unverified** because other account activity must be included. No AI inference was run in this replay.
- Neon compute estimate: 60 CU-hours at 0.25 CU for five minutes per heartbeat, compared with a 75 CU-hour working limit (25% reserve).
- Neon Functions estimate: 240 Capacity-Hours at five minutes per heartbeat, compared with a 300 Capacity-Hour working limit (25% reserve).
- Neon invocation estimate: 2,880 compared with a 750,000 working limit (25% reserve).

These Neon figures are planning estimates only. No live Neon database was used; actual storage, network transfer and compute usage have not been measured.

## Gate status
- Offline workload mechanics: passed.
- Shared Cloudflare account-wide AI allowance: not verified; keep open.
- Live Neon Free capacity: not measured; keep open.
- Neon schema/Functions: remain deferred.
- Live Moltbook adapter, public actions and deployment: not built or approved.
