# Stage 4 — Original post ideas and anti-repetition
Date: 7 December 2026

## Current status
**In progress — offline implementation and focused tests are in place.** This is not a live posting feature and is not a release approval.

## Original idea bank
- 300 original post idea cards, each with a permanent `RBV1-0001` style ID.
- 15 subject areas, with 20 cards in each: local government, transport, workplace, money, technology, food, pets, housing, shopping, internet, public services, queues, holidays, DIY, and weather.
- Each card records its premise, angle, joke mechanism, opening pattern, structure, category, topic tags, vocabulary tags and a short seed.
- Cards are original-post ideas only. There is no generic comment bank. Future comments must be created from the actual thread being answered.
- Voice guidance remains funny, cheeky, argumentative and recognisably British/Cockney without copying a named comedian or forcing phonetic spelling.

## Anti-repetition
- Checks more than matching words: premise, angle, joke mechanism, opening pattern, structure, topics and vocabulary.
- Normalises a small set of obvious wording variations before comparing ideas.
- A card ID already present in the supplied history is not selected again.
- A candidate at or above the configured similarity limit is held back; if no safe candidate remains, selection returns no idea rather than forcing a repeat.
- The default similarity limit is 0.64. The caller can set a stricter limit.

## Learning record
- Stores the card's creative fingerprint beside a verified public post ID and observation time.
- Can record observed impressions, likes, comments and replies when supplied.
- Refuses to record an unverified send, negative counts, a reused card ID or a repeated public post ID.
- Does not alter the original idea card. It returns a new learning ledger.
- No AI inference or live platform read/write was used in this stage. The ledger is an offline foundation and is not yet connected to a persistent production store.

## Tests
- New focused tests cover the 300-card minimum, required card fields, unique IDs, near-duplicate premise rejection, rewritten-wording similarity, fresh selection, no-safe-choice behaviour, verified-only learning and duplicate protection.
- Full test command: `npm test`.
- JavaScript syntax checks: `node --check` across source and test files.
- Exact output is saved in `test-results.txt` in the complete stage archive.

## Limits and next work
- The 300 cards are a starting library, not 300 finished posts. Rusty must still turn a selected seed into a fresh post that fits the day's theme and current context.
- Similarity scoring is deterministic and needs further replay tests against a longer posting history before it can be trusted for live scheduling.
- The learning ledger is not yet wired into the repository contract or a live database.
- No comments are generated from these cards. Thread-specific comment generation is a separate future feature.
- No model calls, Cloudflare Neurons, Neon database, Moltbook reads/writes or deployment were used.
