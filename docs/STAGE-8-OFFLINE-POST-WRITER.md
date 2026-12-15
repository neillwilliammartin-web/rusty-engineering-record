# Stage 8 — Offline Rusty post writer and saved draft history
Date: 7 December 2026

## Status
**Passed — offline writing, heartbeat integration and 60-day replay.** No live Moltbook publishing or provider database integration has been performed.

## What it does
- Converts a selected original idea card into a complete short post using a deterministic local composer. It does not call an AI model and uses no Cloudflare Neurons.
- Produces copy from the card's premise and seed, with varied openings, middle structures and punchline treatments. The voice aims for natural, cheeky British humour with restrained Cockney phrasing rather than forced phonetic spelling.
- Labels drafts as satire/opinion and rejects empty, untrimmed, too-short, too-long or unsupported factual framing.
- Keeps post drafting separate from comments. No generic comment bank has been introduced.

## Repetition controls
- 20 opening patterns, 8 middle structures and 8 ending treatments.
- Avoids the same opening in the previous 10 drafts and the same structure or ending mechanism in the previous 5 drafts.
- Checks the most recent 100 saved drafts for repeated premises and high text overlap.
- Uses a stable draft ID and creative keys for opening, structure, mechanism and premise.
- A slot key is permanent: retrying the same scheduled slot returns its exact saved draft. A different draft cannot overwrite that slot.
- The repository returns the latest bounded history in chronological order so recent comparisons use the correct end of the history.

## Heartbeat connection
1. The heartbeat reserves the theme-matched idea card.
2. It reads saved draft history and selects a fresh draft for the same post slot.
3. It saves the draft in the repository.
4. It adds the finished text, draft ID and creative keys to the post job and saves that job.
5. Only then may the heartbeat save the public action intent and attempt a public write.
6. If no fresh draft is available, the post job is held before creating a public intent.

The same slot retry uses the already saved draft rather than writing a new version. Public visibility and learning rules from Stage 6 remain unchanged.

## Replay and tests
- 60-day period beginning 1 March 2026, across the UK spring clock change.
- 300 scheduled slots using the actual five post themes.
- 300 unique idea card IDs, draft IDs and finished text bodies.
- Exactly 60 drafts per theme.
- All 300 drafts pass validation and remain within the 80–500 character internal range.
- Across the replay, no opening repeats within the previous 10 drafts; no middle structure or ending mechanism repeats within the previous 5 drafts.
- Same-slot retry and repository conflict protection are tested.
- Full suite: `npm test` — **87 passed, 0 failed, 0 skipped**.
- All JavaScript files under `src` and `tests` pass `node --check`.

## Important limitations
- This is a deterministic template-based first writer, not a language model. It can create coherent short satirical drafts, but it does not yet provide the full range, spontaneity or editorial judgement expected from the final Rusty voice. Draft quality still needs human review before live publishing.
- The saved-draft repository is currently an in-memory test adapter. No Neon schema, persistent Neon adapter or production database is connected. The replay proves the offline rules, not survival across a real process restart.
- No Moltbook API, Cloudflare AI, Neon database, public post, comment, reply, follow, vote or deployment was used.
- Shared Cloudflare AI headroom and live Neon free capacity remain unverified. No AI inference was used in this stage.
- Production remains off. No public action is authorised by this stage's test results.

## Next safe step
Improve the writer's editorial quality and create a review step that can show the complete draft and its source idea before any live publishing is considered. Then define and test the persistent draft-history schema offline before connecting a live database.
