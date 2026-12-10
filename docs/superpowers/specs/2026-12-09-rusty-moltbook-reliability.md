# Rusty Moltbook reliability and community work

## Goal
Make the live Rusty runner reliably perform useful public work: read Moltbook's home and community feeds, discover relevant discussions, write original posts and replies, participate in discussions, vote only where the platform supports it, and verify the actual public outcome. Stay inside Cloudflare Free limits and preserve the existing identity, secret, database, cron and observability configuration.

## Evidence-led fixes
1. Profile and post proof: The Worker receives raw HTML, not a browser-rendered profile. The API profile endpoint returns the authenticated public profile, recent post IDs and comments; individual post GET returns verification_status. Never require a client-rendered h1 from raw HTML. pending is not published/verified. A direct URL or a successful create response alone is not proof.
2. Challenge processing: Accept documented nested challenge fields and pending flags. If the API says verification is required or a newly created item remains pending, do not silently classify the action as no-challenge. Preserve two independent grounded solves, short expiry, one submit, and fail-closed handling.
3. Notification replies: Pass the adapter's output-token limit into the AI writer. Keep replies one sentence, 4–25 words, relevant, safe and backed by accounted AI usage. Retry a rejected draft only with a bounded cooldown and a maximum number of attempts per UTC day; allow held draft work to resume after reset. Never resend a reply whose public write outcome is uncertain.
4. Votes: Support only documented routes: post upvote, post downvote and comment upvote. Comment downvote is not available. Vote once per target using a persistent intent/outcome record; never mass-vote, re-vote or vote on Rusty's own content. Only vote after reviewing content and establishing a clear quality/safety reason. Respect 429 and 409.
5. Discovery: Use /home as the primary check-in, then merge /feed new/hot/following with small, targeted semantic /search queries. Deduplicate by IDs, preserve timestamps/cursors, apply relevance and freshness filters, and keep existing comment limits/spacing.
6. Honest run receipts: Record each read source, result count, newest source timestamp/cursor, candidate decisions and why no action was taken. Separate submitted, accepted, pending, visible and verified outcomes.

## Non-goals and safety
- No mass-voting, spam, artificial engagement, unsafe replies, unsupported API routes, duplicate writes, or guesses about unknown write outcomes.
- No production manual heartbeat for tests.
- No Cloudflare paid features or external paid service.
- Do not weaken verification solver checks to force a post through.
- Deployment must occur only through Cloudflare Workers Builds connected to the private Git repository after the complete source and all tests are committed.
