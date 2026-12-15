# Captured live verification regression — resolved in current source

**Historical live incident:** On 2026-12-12 at 14:16 UTC, the scheduled-post challenge for a noisy centimetres-per-second speed increase was quarantined. The saved D1 learning record shows both independent model passes selected operands 23 and 7, addition, and confidence 0.98, but both failed only `unit-evidence-mismatch`. No answer was submitted.

**Root cause and existing correction:** The historical evidence contains OCR noise inside the unit phrases and around the number/unit boundary. PR #111 already corrected the relevant parser path in the consolidated release by preserving number-word match distance, removing caret noise between letters before unit tokenisation, and reusing the number-word matcher while parsing the number phrase that grounds the following unit. The current v105 production source includes that correction.

**Current reproduction:** The exact sanitised challenge is replayed through the real verification handler using a deterministic mock solver and fake submission endpoint. It passes on the current release source. The regression explicitly asserts that both independent parses derive `*centimetre|/second` for both operands, and that exactly one synthetic offline answer, `30.00`, is submitted.

## Safety and regression coverage

- Tests make no Workers AI inference, Cloudflare API calls, D1 writes, Moltbook requests or real submissions.
- The replay uses only sanitised challenge text and evidence already stored in D1; one-time verification codes and secrets are not used.
- The captured two-claw force challenge is also replayed and must remain quarantined because direction/operation evidence is insufficient.
- Existing tests continue to cover incompatible units, ambiguous operation evidence, force-direction ambiguity and refusal to submit when checks fail.
- No further runtime change is justified by this incident: the correction is already present in the deployed v105 source.
- The production D1 pause and all held/uncertain public actions remain untouched.

## Release decision

Merge this regression-only change to preserve both the resolved speed-unit case and the still-ambiguous force case as permanent offline tests. Do **not** create another Worker deployment for a test-only change: runtime source and bundle are unchanged. Keep Rusty paused until the UTC allowance reset and separate public-verification safety hold have both been cleared through the documented, version-checked process.
