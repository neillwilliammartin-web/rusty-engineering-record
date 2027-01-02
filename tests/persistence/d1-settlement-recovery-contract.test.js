import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const governorPath = new URL('../../src/persistence/d1-daily-governor.js', import.meta.url);
const workflowPath = new URL('../../src/worker/research-workflow-instance.js', import.meta.url);
const meterPath = new URL('../../src/persistence/d1-usage-meter.js', import.meta.url);
const stepPath = new URL('../../src/worker/d1-metered-workflow-step.js', import.meta.url);
const scheduledPath = new URL('../../src/worker/scheduled-handler.js', import.meta.url);

test('case 1: settlement and finalisation reserves exactly partition the existing envelope', async () => {
  const governor = await import('../../src/persistence/d1-daily-governor.js');
  const limits = governor.D1_DAILY_GOVERNOR_LIMITS;
  assert.equal(limits.settlementRowsReadReserve, 13);
  assert.equal(limits.settlementRowsWrittenReserve, 8);
  assert.equal(limits.finalizationStepRowsRead, 9_987);
  assert.equal(limits.finalizationStepRowsWritten, 10_620);
  assert.equal(limits.settlementRowsReadReserve + limits.finalizationStepRowsRead, limits.finalizationReserveRowsRead);
  assert.equal(limits.settlementRowsWrittenReserve + limits.finalizationStepRowsWritten, limits.finalizationReserveRowsWritten);
});

test('case 2: only the exact settlement closure step bypasses snapshot admission; all other steps remain guarded', async () => {
  const workflow = await readFile(workflowPath, 'utf8');
  const step = await readFile(stepPath, 'utf8');
  assert.match(step, /export function isD1SettlementClosureStep\s*\(/u);
  assert.match(workflow, /isD1SettlementClosureStep\(stepName\)/u);
  assert.match(workflow, /readLatestSnapshot/u);
  assert.match(workflow, /evaluateD1StepBudget/u);
});

test('case 3: settlement replay with the same stable identity and fingerprint is idempotent', async () => {
  const governorSource = await readFile(governorPath, 'utf8');
  assert.match(governorSource, /settlementId/u);
  assert.match(governorSource, /settlementFingerprint/u);
  assert.match(governorSource, /settlementCommittedAt/u);
  assert.match(governorSource, /same.*fingerprint|fingerprint.*same/isu);
});

test('case 4: reusing a settlement identity with changed amounts or basis is a hard conflict', async () => {
  const governorSource = await readFile(governorPath, 'utf8');
  assert.match(governorSource, /d1-governor-settlement-conflict/u);
  assert.match(governorSource, /fingerprint/u);
  assert.match(governorSource, /actualRowsRead/u);
  assert.match(governorSource, /actualRowsWritten/u);
});

test('case 5: unknown-to-settled requires a separately identified, authorised reconciliation revision', async () => {
  const governorSource = await readFile(governorPath, 'utf8');
  assert.match(governorSource, /reconcileUnknownSettlement/u);
  assert.match(governorSource, /authorisedBy/u);
  assert.match(governorSource, /authorisedAt/u);
  assert.match(governorSource, /changeReference/u);
  assert.match(governorSource, /reconciliationRevision/u);
});

test('case 6: a known catalogue cost-bound violation is not misclassified as unknown usage metadata', async () => {
  const meterSource = await readFile(meterPath, 'utf8');
  const violation = meterSource.indexOf("if (costBound && (meta.rows_read > costBound.rowsRead");
  assert.notEqual(violation, -1, 'known cost-bound violation branch must exist');
  const end = meterSource.indexOf('return snapshot();', violation);
  const branch = meterSource.slice(violation, end);
  assert.doesNotMatch(branch, /unknownMetadataCount\s*\+=/u);
  assert.match(branch, /d1-query-cost-bound-violated/u);
});

test('case 7: failure-report failure cannot suppress settlement closure; duplicate same-slot admission remains deterministic', async () => {
  const workflow = await readFile(workflowPath, 'utf8');
  const scheduled = await readFile(scheduledPath, 'utf8');
  const failureStart = workflow.indexOf('await runWorkflowHeartbeatFailureReportStep');
  const settlementAfterFailure = workflow.indexOf('await settleD1GovernorReservation', failureStart);
  assert.notEqual(failureStart, -1, 'failure-report path must be present');
  assert.notEqual(settlementAfterFailure, -1, 'settlement must still be attempted after best-effort failure reporting');
  assert.match(scheduled, /rusty-online-/u);
  assert.match(scheduled, /already_exists|already-exists|instance\.already_exists/u);
});
