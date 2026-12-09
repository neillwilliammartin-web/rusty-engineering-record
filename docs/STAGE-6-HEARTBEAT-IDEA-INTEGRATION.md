# Stage 6 — Official themes, 60-day replay and heartbeat integration
Date: 7 December 2026

## Status
**Passed — offline integration and replay.** No live Moltbook action or production database integration has been performed.

## Official schedule alignment
The selector now uses the exact five slot names from `src/domain/post-slots.js`:
- `participation`
- `provocative-opinion`
- `interesting-discovery`
- `everyday-verdict`
- `mischief-humour`

The theme test reads the real daily slots and checks that their names match the selector. Every card is assigned one primary theme. Across the 300-card bank, this provides 60 cards for each scheduled theme, with every subject area represented across the themes.

## 60-day replay
- The replay starts on 1 March 2026 and crosses the UK spring clock change.
- It uses the actual five daily slots produced by `createDailyPostSlots`.
- 60 days × 5 themes = 300 saved idea reservations.
- All 300 card IDs and all 300 premises are unique.
- Exactly 60 ideas are selected for each theme.
- No card is reused and no slot is left without a suitable idea.
- The replay uses only the offline in-memory repository and fake clock. No network or AI inference is used.

## Heartbeat integration
When the idea-bank feature is supplied to the heartbeat:
1. A due original-post job must include its real post-slot name and unique slot key.
2. The heartbeat reserves an unused, theme-matched idea in the repository.
3. It adds the card ID, premise, seed, theme and repetition score to the job and saves that job.
4. Only after the reservation and updated job are saved does it create the public action intent and submit the post.
5. If the repository, slot theme or fresh idea is missing, the post job is held without creating an intent or submitting a public write.
6. After public readback confirms the post is visible, the repository records the idea as `published_and_verified`.

The same slot retry returns its original reservation. It cannot silently take another card or change theme.

## Learning updates
- The first verified public readback records the post ID and observation time.
- Later verified performance observations can add or update impressions, likes, comments and replies.
- Older observations cannot overwrite newer ones; duplicate post IDs cannot be assigned to another idea.
- Learning is recorded only after public visibility is confirmed. A failed learning write does not cause the public post to be sent again.

## Tests
- Full command: `npm test`.
- Result: **78 passed, 0 failed, 0 skipped**.
- All JavaScript source and test files pass `node --check`.
- The 60-day replay and heartbeat integration tests are included in the full suite.
- Exact test output is saved in `test-results.txt` in the v7 archive.

## Important limits
- The in-memory repository is a fake test adapter, not Neon. Persistent database behaviour is not proven.
- The heartbeat attaches the idea seed to the post job; it does not generate the final post wording. A separate writing step must turn the seed into finished Cockney Rusty copy before live posting is enabled.
- The feature is opt-in through the heartbeat ports. No production scheduler has been switched on.
- No Cloudflare AI inference, Neon database, Moltbook API, public post, comment, reply, follow, vote or deployment was used.
- Shared Cloudflare AI headroom and live Neon free capacity remain unverified.
