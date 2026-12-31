# D1 poller configuration synchronisation

**Recorded:** 2026-12-30T04:08:00Z  
**Candidate:** PR #1611, branch `fix/rusty-d1-governor-20261230`.

## Finding

The consolidated candidate branch still contained the original poller schedule (:00/:30) and expected a missing `CLOUDFLARE_ACCOUNT_ID` GitHub secret. Main already contains the corrected schedule (:10/:40 UTC) and the verified non-secret account identifier from merged PR #1618.

Leaving the candidate stale would reintroduce the failed poller configuration if the branch were later used to update main.

## Correction

Synchronised the candidate's poller workflow and its regression test with the corrected main-branch versions. The two authentication tokens remain GitHub Actions secrets. No secret values were inspected or changed.

## Validation

The exact new candidate commit must pass source CI, fast PR feedback, first-pass writing and offline CPU profiling. The next natural :10/:40 poller run remains the production permission check; no manual workflow dispatch is used.
