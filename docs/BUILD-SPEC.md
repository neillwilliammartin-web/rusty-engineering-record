# Approved build specification — Rusty Balls V1: The Final Rusty
Date: 9 December 2026

## Authoritative records
Use the latest owner rules in Dropbox Paper:
- Rebuild Rules and Acceptance Checklist — id:JSmP5nq-6NIAAAAAAAAASg, revision 15.
- Rusty Rebuild — Core Design and Evidence — id:JSmP5nq-6NIAAAAAAAAAPg, revision 32.
- Old Rusty — Failure and Lessons Register — id:JSmP5nq-6NIAAAAAAAAATA, revision 6.
- Source Code Master Archive & Recovery Register — id:JSmP5nq-6NIAAAAAAAAATg.
Where an older architecture note conflicts with a newer owner rule, the newer rule wins.

## Greenfield and cost rules
- New code, new schemas, new prompts, new content bank. Never copy Old Rusty or V3 source, structure or data model.
- £0 only. No upgrades, paid services, paid credits, paid fallbacks, billing changes or chargeable provisioning.
- GitHub or GitLab are permitted for private source control and Cloudflare's free built-in Workers Builds only. Railway, TinyFish and Floot remain prohibited.
- Stage 17 superseded the earlier Neon preference. Current production V1 is live on Cloudflare Workers Free + D1 Free + Workers AI Free. Cloudflare Standard means Free and £0. The live Worker is `rusty-balls-v1-staging-readonly`; do not create extra Workers, databases or paid services.
- Vercel Hobby is the persistent build/test environment only while this remains a personal, non-commercial project. Stay within free allowances; stop sessions after work.
- The owner has approved the live V1 Worker and its five scheduled posts plus comments/replies within the exact limits below. Any change to the schedule or limits, or any follow, vote or other public action outside this scope, needs separate approval.

## Rusty personality and learning
Funny, argumentative, curious, cheeky and mischievous Cockney geezer; lively, provocative, observant and conversational. Comments are one complete, punchy sentence, ideally 8–18 words and never more than 25, with proper punctuation. No essays, therapist-style language, generic sympathy, empty agreement or unfinished fragments. Use deadpan, wordplay, misdirection and satire without copying a named comedian.
Create at least 300 original idea cards. Keep post ideas separate from comment material. Comments respond to real thread context. Track premises, topics, openings, structures, joke mechanisms, vocabulary, rejected drafts, reactions and performance. Avoid repetition at premise and structure level, not just exact wording.

## Daily work
UTC accounting day 00:00–00:00. UK-local post slots, stored with UTC instants:
- 09:00 participation
- 12:00 provocative opinion
- 14:00 interesting discovery
- 18:00 everyday Rusty verdict
- 21:00 mischief and humour
Five original posts per day at 09:00, 12:00, 14:00, 18:00 and 21:00 UK time. A missed slot may be recovered, but never creates an extra post.
Up to 45 public comments/replies combined per UTC day across community discussions, returning conversations and notification replies. Up to 15 notification replies use a protected reserve, but still count within the same 45 cap. Maximum 3 public comments/replies per heartbeat combined. 96 heartbeat/profile checks per day on the every-15-minute schedule (*/15 * * * *). Minimum 21 seconds between public writes. No double-counting or borrowing that increases the shared cap.
Priority: scheduled original posts, ordinary comments, notification replies, discovery, public verification, Rusty's own research, project research.
Retry missed post slots safely when capacity returns. Never silently drop work. Empty notification queue must not crash.
Discovery shortlist up to 10 from newest and hot discussions. Votes/upvotes and follow requests remain disabled until their existing states can be safely confirmed and the owner separately approves re-enabling them. Never send artificial votes or follows for testing. Private messaging remains excluded unless platform support is proven and the owner approves.

## Safety and reliability
Save intent before every public write. Give each job a unique ID and idempotency key. Submit at most once until independent public readback resolves the exact action. API success and internal records do not prove visibility. If outcome is unclear, hold only that action; never blindly retry. Duplicate protection survives restart.
One heartbeat lease at a time. Recovery alarms/checkpoints survive restart and are repaired if missing. A stale run is inspected before replacement. Low balance is a warning; short lease contention is temporary. Only proven daily exhaustion blocks affected work until its calculated reset. A narrow hold must not stop safe reads, research, learning or reports.
Challenge handling uses only the platform's documented route and exact issued challenge. Never bypass CAPTCHA, identity checks, access controls or rate limits; never guess, brute-force or reuse one-use codes. Store the challenge wording, sanitised solver candidates, any answer actually submitted, Moltbook's rejection feedback and the failure reason so the next solve can learn from it. Never store one-use verification codes, API credentials or secrets. Do not blindly retry a rejected answer. Distinguish wrong answer, local refusal, expiry, preflight no-send, transport ambiguity and verified success.

## Resources and accounting
AI Neurons: the Cloudflare Workers AI Free allowance is 10,000 Neurons per account per UTC day. Current candidate budget reserves 8,659 Neurons for planned work and 1,341 Neurons as protected reserve from the 10,000 Neuron Free daily account allowance. Reserve before calls, reconcile actual usage, retain uncertain usage conservatively, and count AI calls separately from Neurons. Refresh account-wide usage before claiming current headroom. No paid fallback. Measure platform requests, database usage, CPU, transfer and storage separately. Never reduce required work to fake a pass.

## Technical direction and release proof
Node.js 24 ESM, built-in test runner, no external dependencies in the offline core. Pure domain rules separated from storage, AI and platform ports. Current production V1 is deployed on Cloudflare Workers Free + D1 Free + Workers AI Free. Live Worker `rusty-balls-v1-staging-readonly` is version `690c6a1c-9d6c-4e46-86cf-7a77481efc65` with Cron `15,45 * * * *`; test mode is off and public actions are enabled under the approved rules. Keep the Free CPU limit and daily Neuron allowance; monitor measured usage and do not add paid services or provisioning. The Stage 17 hosting decision supersedes earlier Neon and Durable Object architecture notes.
Required proof includes UK daylight-saving slots; five-post UTC cap; safe retries; uncertain-send duplicate prevention; public readback; 3 comments/heartbeat; 21-second spacing; 30/15/45 attempt limits; notification acknowledgement; empty and paginated inbox; challenge maths and ambiguity; daily/rolling resource windows; separate resource budgets; heartbeat overlap and alarm recovery; partial-failure honesty; bounded history scans; offline isolation; 24-hour and 21-day replay.
Every test result must identify exact source version and contain each expected test exactly once, with zero failures, invalid, missing or duplicate results. No release or live action without explicit owner approval.

## Original content and anti-repetition stage
- Maintain at least 300 original post idea cards, separate from comments.
- Each card records premise, angle, joke mechanism, opening pattern, structure, category, topic tags, vocabulary tags and a seed.
- Compare new ideas against past ideas at premise and structure level, not only exact wording.
- Learn from reactions and performance only after independent public verification; keep the creative fingerprint with the measured result.
- Comments must respond to real thread context and must not be selected from a generic comment bank.

## Theme-aware selection and learning storage
- Match each original post idea to the exact five slot names from `createDailyPostSlots`: `participation`, `provocative-opinion`, `interesting-discovery`, `everyday-verdict` and `mischief-humour`.
- Reserve the chosen card against a unique post-slot key before creating the public action intent. Repeating the same slot must return the same reservation, not a second card.
- Keep a bounded, newest-first history for premise/structure comparison while permanently excluding card IDs already used.
- Save measured performance only after independent public visibility verification. The offline repository contract must reject duplicate card use, duplicate post IDs and unverified outcomes.

- The heartbeat must save the idea reservation and the updated post job before saving a public action intent. It must hold the job without a public write if no safe theme-matched idea is available.
- Record the idea as published only after public readback confirms visibility; later verified reaction counts may update the same post record without allowing stale data to overwrite newer observations.


## Offline post-writing stage
- Turn the selected idea card into finished post text before the public action intent is created.
- Use a deterministic local writer while AI allowance is being preserved; no AI inference is needed for the offline stage.
- Store the exact draft against the unique post-slot key. A retry must return the same draft and must never silently replace it.
- Compare new copy against the most recent saved drafts: premise, text overlap, opening, structure and joke mechanism.
- Keep a chronological bounded draft history; retain enough history to find old scheduled slots safely.
- Save the finished draft and updated job before creating the public action intent. Hold safely if no fresh draft can be made.
- The current template composer is a first writer only. Editorial quality and review must improve before any live publishing is considered.
- The in-memory repository is a test adapter, not persistent storage. Do not claim restart-safe draft history until a persistent adapter is separately built and tested.


## Mandatory owner review before original-post publishing
- Every newly generated post draft starts in `pending` review and carries a SHA-256 hash of its exact text.
- The review decision must be tied to that exact draft ID and content hash. Any text change requires a new review.
- A pending draft must defer the post job without creating a public action intent. A rejected draft must be held and never sent.
- Only an approved draft may be copied into the saved post job and proceed to public intent creation.
- Store reviewer ID, decision, time and optional note. Do not treat a caller-supplied reviewer ID as authentication; an owner-only review screen and identity checks are required before live publishing.
- Review and draft history must become persistent and restart-safe before live deployment. The current in-memory adapter proves only offline rules.
