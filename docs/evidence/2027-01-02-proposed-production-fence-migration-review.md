# 2027-01-02 — proposed production public-action fence migration review

**Status: DESIGN ONLY — NOT A MIGRATION.** This document specifies review and acceptance requirements for a possible next migration after canonical migration 0013. It must not be copied into the production migrations directory or applied without separate review and explicit authorisation.

## Why this migration is needed

The candidate's local-only fixture proves that a one-way D1 authority fence can prevent new submission markers, prepared→started transitions and the legacy community sender's pre-POST running transition. The fixture is not production enforcement. Production needs the same invariant in a separately numbered migration, after the canonical 0010–0013 source lineage.

The candidate currently has two explicit POST transport implementations:

- Community action client: called by `executeCommunityActionJob` for follow-agent and thread-participation.
- Heartbeat platform client: called only by `submitPublicActionWorkUnit` after the durable submission start marker is authorised.

The scheduled Worker config in the repository requires the durable Workflow, but the source retains a direct scheduled fallback when `RUSTY_WORKFLOW_REQUIRED` is false. Deployed versions and existing Workflow instances must be inventoried before cutover.

## Required fence semantics

A production migration must implement one atomic, one-way fence generation and the following rules.

1. **Dormant schema installation and separate activation**
   - The proposed migration creates the fence table and enforcement triggers but deliberately inserts no singleton row. Until activation, the triggers remain dormant.
   - After all cutover preconditions pass, a separate explicitly authorised activation transaction inserts exactly one row with a non-empty immutable generation and activation timestamp.
   - Reject duplicate insert, update and delete. Never provide a normal application API to clear or replace it.
   - Migration installation and fence activation are distinct approvals and distinct operations; installing the dormant schema must not unexpectedly block live traffic.

2. **Block new submissions**
   - Reject every new `action_submission` insert after activation.
   - Reject every transition into `started` unless it was already started before the fence. In particular, `prepared → started` is forbidden.
   - Cover both insert and update aliases, including attempts to change `record_type` into `action_submission` or to mutate a prepared row through a different update statement.

3. **Block every legacy D1 public-action job start**
   - Reject inserting any public-action job already in `running` after activation: `post`, `ordinary-comment`, `notification-reply`, `follow-agent` and `thread-participation`.
   - Reject any update that moves a non-running row into `running` for those job kinds, regardless of whether the old sender uses an `action_submission` marker or a community reservation key.
   - Evaluate both old and new payload kinds so stripping or relabelling the job in the same update cannot bypass the trigger.
   - A prepared marker is not a send permit. All D1-backed public-action starts are blocked after activation; any pre-fence running jobs and started sends must be drained/quarantined before activation. Same-state progress on already-running rows remains possible only for drain/readback evidence.

4. **Preserve pre-fence evidence**
   - Never delete an `action_submission` row or change its record identity after activation.
   - Allow only the explicitly required terminal receipt/readback/no-send transitions for already-started or already-prepared records.
   - Preserve immutable owner, intent, idempotency, reservation, attempt, profile, scheduling, day and creation fields.
   - Allow mutable receipt/readback fields only; reject any other payload mutation.

5. **Keep readback separate from send authority**
   - Existing `started`, `receipt-saved` and `readback-saved` markers may be reconciled by GET/readback only.
   - An `already-started` result must never authorise a second POST.
   - A definitive pre-send no-send result may be closed through the narrowly defined no-send/readback transition; it must not become a new send permit.

## Cutover preconditions — all must pass before activation

- Canonical migration source 0001–0013 is verified and the production ledger is independently confirmed to have 0010–0013 applied. The current candidate source files 0010–0013 match canonical `main` blobs exactly; no SQL was run during this reconciliation.
- A complete, immutable, fingerprinted D1 snapshot is captured and all relevant action-submission, intent, job, outcome, reservation and owner rows are classified. Unknown, malformed, truncated or conflicting rows block activation.
- Every pre-fence `started` submission is reconciled by GET/readback or explicitly quarantined with immutable evidence. Unknown transport outcomes are never POST-replayed.
- Every deployed Worker version/configuration and every active Workflow instance is enumerated. Old code paths that can send without the new marker are drained, stopped or quarantined. A repository config file is not evidence of the deployed version.
- The new shared Activity-Control authority and D1→DO target parity are independently proven, including durable import acknowledgement, restart/readback, ownership, reservation chain and all relevant runtime types.
- Current account-wide D1, AI and all five Durable Object quota dimensions are proven within the 75% working ceilings, retaining the 25% reserve.
- The exact migration is reviewed offline against the real production schema and trigger-order behaviour. Trigger errors, transaction rollback, D1 billing bounds and permitted terminal updates are tested in a disposable fixture matching the production schema.

## Required offline test matrix

| Case | Expected result |
|---|---|
| Insert new action_submission after fence | Abort |
| Insert action_submission already started | Abort |
| Update prepared marker to started | Abort |
| Change another record_type to action_submission | Abort |
| Change prepared marker's owner/intent/reservation/attempt/profile/schedule fields | Abort |
| Change only approved receipt/readback fields on a pre-fence started marker | Allow |
| Complete a pre-fence started marker by authoritative readback | Allow |
| Close a prepared marker with definitive not-sent/no-visible evidence | Allow only through the explicit no-send transition |
| Delete or relabel action_submission after fence | Abort |
| Insert any public-action job already running after fence | Abort |
| Update queued/held/deferred public-action job to running | Abort |
| Start legacy post/comment/reply without any submission marker | Abort |
| Start marker-backed community job with a prepared marker | Abort |
| Strip or relabel job kind in the same running update | Abort |
| Persist same-state progress for an already-running pre-fence job | Allow only for drain evidence |
| Persist GET-only terminal recovery of a pre-fence started action | Allow |
| Crash during migration before fence singleton insertion | Entire migration rolls back; fence is not partially active |
| Exact migration replay / already-applied migration ID | Migration runner must not reapply it |

## Draft SQL review notes — 2027-01-02 01:10 UTC

The evidence-only SQL draft now adds two terminal-evidence checks:

- A transition to `receipt-saved` must contain a JSON receipt object and a non-null `receiptSavedAt` timestamp.
- A transition to `readback-saved` must contain a non-null completion time, an allowed `visible` / `not-visible` resolution, and a linked `action_outcome` whose resolution state matches the submission row. This closes the earlier gap where a prepared marker could be moved to `readback-saved` without a matching durable outcome.

Offline tests now cover: new prepared and already-started inserts after activation; prepared→started denial; record_type alias conversion into `action_submission`; immutable SQL identity/ownership fields; receipt and readback evidence; prepared no-send closure only with matching outcome; legacy community job start denial; and GET-only terminal recovery. Both actual-D1 executor regressions apply the same proposed SQL.

**Still-open design review risks:**

- The draft now blocks every transition into `running` for all five public-action job kinds, even when a prepared marker exists or a legacy sender omits markers entirely. The actual-D1 tests cover community reservation-key stripping/relabel attempts, prepared-marker starts, already-running same-state drain progress, direct post/comment/reply job starts and GET-only terminal updates.
- A job already `running` before activation is not stopped by the fence; same-state progress is deliberately allowed. All such jobs and active Workflow instances must be drained/quarantined before activation. The fence cannot cancel an in-flight POST.
- The current SQL draft still does not prove all possible SQLite write aliases, trigger ordering, migration transaction rollback, D1 billed read/write attribution, or authoritative provenance of an `action_outcome`. These remain mandatory review/test items; the draft is not approved.
- The SQL file remains under `docs/evidence/`, not `migrations/`. No migration was created or applied and no fence singleton row was inserted in production.

## Explicit non-goals

- The fence does not stop a POST that an old Worker has already authorised by persisting a started marker before activation. Those sends must be drained or quarantined before activation.
- The fence does not prove that a deployed Worker is running the candidate code.
- The fence does not create a Durable Object binding, seed an Activity-Control object, prove provider AI usage, or establish quota headroom.
- The fence is not a substitute for production D1→DO import acknowledgement or old Workflow drain.

## Proposed SQL artefact and decision

- The current proposal is retained at `docs/evidence/proposed-0014_public_action_authority_fence.sql`, outside the production `migrations/` directory. It creates the table and dormant triggers only; it does not insert the fence singleton and is not deployable through the migration runner in its current location.
- **Do not move it into `migrations/` or apply it yet.** First finish the deployed Worker/Workflow inventory and started-send reconciliation, prove target authority parity and complete the full review/test matrix. If approved, the eventual schema migration should be numbered after 0013 only after the production ledger and source lineage are reverified. Fence activation remains a separate, later, explicitly authorised transaction after the drain gates pass.
- Production migration, fence activation, binding/seed and Worker deployment each require separate explicit authorisation.

## Evidence links within the candidate

- Local-only fence fixture: `tests/fixtures/d1/public-action-authority-fence.sql`
- Proposed SQL draft (evidence-only; deliberately outside `migrations/`): `docs/evidence/proposed-0014_public_action_authority_fence.sql`
- Actual-D1 SQL tests apply that proposed draft directly; they do not install a production migration or activate a live fence.
- Earlier local-only fixture retained as historical reference: `tests/fixtures/d1/public-action-authority-fence.sql`
- Actual-D1 repository/executor regressions: `tests/persistence/d1-heartbeat-repository.test.js` and `tests/persistence/d1-public-action-authority-fence.test.js`
- Current sender-path and Worker/Workflow entrypoint audit: `docs/evidence/2027-01-02-legacy-public-action-send-path-audit.md`
- Canonical migration source lineage: `docs/evidence/2027-01-02-migration-source-lineage-reconciliation.md`

No production D1/KV/DO/AI/Workflow resource, migration, fence activation, binding, seed, deployment, heartbeat or public Moltbook action was used or changed. Barry Onions remains untouched.


## 2027-01-02T01:06:00Z UTC — proposed SQL retained outside migration directory

- Draft SQL is retained at `docs/evidence/proposed-0014_public_action_authority_fence.sql`, not under `migrations/`. It creates the singleton table and dormant triggers but inserts no activation row.
- Offline D1 tests now apply this proposed SQL directly, rather than the earlier local-only fixture. This validates the draft's trigger behaviour while keeping the migration unnumbered/unapplied and outside the production migration sequence.
- The draft is not approved for production. It still needs full migration review, test-matrix completion, schema/billing analysis and cutover preconditions. No migration was executed, no fence was activated and no production resource was accessed.


## 2027-01-02T01:15:00Z UTC — generic public-action start fence tightened

- The proposed SQL now blocks all five D1 public-action job kinds (`post`, `ordinary-comment`, `notification-reply`, `follow-agent`, `thread-participation`) from entering `running` after activation. The guard no longer depends on a community reservation key or the existence of a prepared marker, closing the prepared-marker and unmarked legacy-send bypasses at the job-start boundary.
- The guard also blocks inserting an already-running public-action job. Same-state progress on a job already running before activation remains possible for drain/readback evidence; this is why all active Workflows and started sends must be drained or quarantined first.
- The community executor now catches the fence error, persists a held state and returns zero public writes. Actual-D1 tests cover the prepared-marker bypass and no-marker post/comment/reply starts.
- This is still evidence-only SQL under `docs/evidence/`; no production migration was created or applied and no fence was activated.


## 2027-01-02T01:17:00Z UTC — running-job relabel alias closed

- The generic public-action start trigger now also blocks a row that was already running as a non-public job and is relabelled into a public-action kind in the same update. It checks both old and new kind values, with null-safe handling for missing old kinds.
- Actual-D1 coverage seeds an already-running `discovery` job and verifies it cannot be changed into a `post` job after activation. Existing pre-fence public-action jobs may still persist same-state drain progress; all such jobs must be drained/quarantined before activation.
- This is still a proposed SQL draft outside `migrations/`; exact-head CI is pending and no production fence/migration was activated.


## 2027-01-02T01:27:00Z UTC — SQLite write-alias and migration rollback tests added

- Added offline actual-SQL tests for `INSERT OR REPLACE` against a pre-fence prepared submission, queued→running public-job UPSERT, already-running public-job REPLACE, and attempts to reset the activated fence by REPLACE or UPSERT.
- Added a transaction test that installs the proposed table/triggers inside a SQLite transaction, forces a fence-table CHECK failure, rolls back, and verifies the table is absent. This is fixture-only SQLite rollback evidence, not proof of production D1 billing or migration runner behavior.
- The tests have not yet run on the new candidate SHA. Keep Job 9 at **80% offline / 0% production** until exact-head validation passes. Provider billing attribution, full deployed Worker/Workflow inventory, pre-fence started-send drain/quarantine and D1→DO parity remain open.
- Proposed SQL remains under `docs/evidence/`; no production migration was created or applied.


## 2027-01-02T01:34:00Z UTC — SQL alias, rollback and no-send checks passed

- All five required workflows passed on exact candidate `2b1f9d6f52a6708194aa913dd403071aac74a872`: Source CI `53229885725`, fast feedback `53229885747`, offline verification `53229885768`, first-pass writing `53229885780`, CPU profile `53229885826`. Source CI full suite 3,304/3,304 passed, plus one-day AI replay and reproducible/isolated build proof.
- New actual-SQL tests passed for submission/job/fence `REPLACE` and `UPSERT` aliases, and rollback of the proposed fence schema/triggers when a forced constraint failure occurs inside the fixture transaction.
- Proposed fence now requires a prepared→readback terminal outcome to carry `transportOutcome` of `not-sent` or `disabled`. A matching `not-visible` resolution alone is insufficient; an accepted or ambiguous transport cannot be reclassified as no-send.
- Job 9 is **85% offline / 0% production**. Still open: append-only provenance/integrity for mutable `action_outcome` history, provider D1 billing attribution, deployed Worker/Workflow inventory, pre-fence started-send drain/quarantine, immutable snapshot/import acknowledgement and D1→DO target parity. No production resource or public action was used.


## 2027-01-02T01:36:00Z UTC — action_outcome provenance hardening added to the draft

- Identified that the submission fence trusted a matching `action_outcome` row but did not protect that row from later replacement, deletion or top-level mutation. A prepared marker could therefore be paired with a forged `not-sent` outcome unless outcome history itself was constrained.
- Proposed SQL now allows a new outcome only when it belongs to a pre-fence submission marker in an eligible state. A prepared marker may receive only a `not-sent` or `disabled` / `not-visible` outcome. New outcome payloads must contain one history entry whose top-level fields match exactly.
- Existing outcome updates must append exactly one history entry, preserve every prior entry and match the new top-level outcome to the appended entry. SQL identity/owner fields are immutable. Existing outcomes cannot be replaced through INSERT OR REPLACE / UPSERT or deleted after activation.
- Added offline actual-SQL tests for valid append-only recovery updates, direct top-level rewrite, previous-history tampering, delete, REPLACE and orphan outcome insertion. The tests have not yet run on the new candidate SHA.
- Legacy outcome rows without an append-only `_history` array will fail closed on post-fence update; these must be classified and drained/quarantined before activation. This is a cutover precondition, not an invitation to fabricate history.
- Keep Job 9 at **85% offline / 0% production** until exact-head tests pass. No production migration or fence activation is involved.


## 2027-01-02T01:39:00Z UTC — action_outcome append-only provenance test matrix passed

- Proposed SQL now blocks new `action_outcome` rows unless a matching pre-fence submission marker exists. Prepared markers accept only explicit not-sent/disabled outcomes with not-visible resolution.
- Existing outcome rows can be updated only by appending exactly one history entry, preserving all prior entries and keeping top-level fields identical to the latest history entry. SQL identity fields are immutable; delete and replacement are blocked. This closes the forged-outcome route where an accepted/uncertain transport could be rewritten to not-sent.
- Actual-SQL tests pass for valid append-only update, top-level rewrite, previous-history tampering, delete, REPLACE and orphan insert. Exact-head CI passed all five workflows on `1931b07f6af6c0b4a4cc918316023ef38eb10c16`; Source CI full suite 3,305/3,305.
- Remaining: provider D1 billing attribution, and production cutover preconditions. Legacy outcome rows without `_history` must be classified and drained/quarantined before activation. No production migration/fence activation was performed.
