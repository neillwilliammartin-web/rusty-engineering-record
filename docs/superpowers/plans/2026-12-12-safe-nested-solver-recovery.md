# Safe recovery of uniquely wrapped verification values

## Historical evidence
The 2026-12-12 15:17 live challenge was quarantined after the model returned operand and confidence values as nested objects. The historical D1 record preserved the fact that these fields were objects but did not retain their exact nested keys. The 16:17 force challenge remains independently unsafe because the source does not establish force direction or a supported operation.

## Recovery rule
- Keep the existing explicit wrapper-key normaliser as the first choice.
- If no recognised wrapper key exists, traverse a bounded object/array for numeric leaves.
- Accept only exactly one numeric leaf. More than one candidate is ambiguous and rejected.
- If a container exceeds the depth, array-size or object-key limits, reject the entire fallback rather than treating uninspected values as absent.
- Normalise confidence percentages only for confidence fields.
- Regardless of scalar extraction, require the existing independent parses, source-grounded evidence, unit compatibility, operation checks, arithmetic agreement and public verification response before any answer can be submitted.

## Regression cases
- The captured 15:17 centimetres-per-second speed puzzle uses unknown nested wrappers and verifies only when both operands resolve to the source-matching unit signatures.
- The captured 16:17 two-claw force puzzle uses unknown nested wrappers but remains quarantined because the source does not establish direction/operation.
- Unknown wrappers with multiple numeric leaves remain quarantined.
- Deep or oversized wrappers remain quarantined rather than being partially scanned and misclassified as unique.

## Safety
All tests use deterministic mock model responses and fake submission endpoints. No Workers AI inference, remote D1/KV writes, Moltbook calls or public submissions occur in tests. Production remains paused pending the independent safety hold.
