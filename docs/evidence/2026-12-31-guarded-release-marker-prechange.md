# Guarded release marker — pre-change audit

**Recorded:** 2026-12-31T04:35:23.761Z UTC  
**Release branch head:** `c1ef339be63fea521d6997b3f1ef6d6de61f2144`  
**Diagnostic repair:** PR #1641, merged as `c1ef339be63fea521d6997b3f1ef6d6de61f2144`

## Why a marker-only PR is required

The production release workflow deliberately excludes changes to the D1/Workflow reserve-verifier scripts from its direct push path. PR #1641 is a repository-only diagnostic repair, not a Worker runtime change. It has exact-source validation and first-pass writing checks on the merged commit. The established `RELEASE-MARKER.txt` path is the approved owner-merged trigger for rerunning the controlled release against the exact current release-branch head.

## Release decision

Prepare one owner-authored marker-only PR, with the required `[Owner-approved release lifecycle]` title prefix. On merge, the existing controlled workflow must rerun every gate against the exact merged commit. It may promote only if all checks pass, including the now-actionable exact Workflow error reconciliation. Any unknown or unsafe Workflow failure remains a hard stop.

## Production baseline and limits

The previous controlled release attempt [52900426640](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52900426640) stopped before upload/staging/promotion. It last observed Worker version `8f5275e9-20aa-4721-89b1-2a339e3a837c` at 100% traffic. This is the last observed baseline, not a fresh independent readback. No automatic rollback.

No production Cloudflare request, Worker upload, D1 query/migration, Workflow dispatch, synthetic heartbeat, public Moltbook action, Cron/binding/secret/model/plan/quota change is part of preparing this marker. The release workflow itself must enforce the existing Free reserves, natural CPU/Cron checks, idle guard, exact artifact, staged promotion and final 100% traffic readback.
