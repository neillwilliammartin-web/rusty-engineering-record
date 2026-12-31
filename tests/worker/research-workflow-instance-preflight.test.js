import test from 'node:test';
import assert from 'node:assert/strict';
import { d1StepCostBudgetForClass, validatePreflightD1Usage } from '../../src/worker/research-workflow-instance.js';
import { d1StepClassForName } from '../../src/persistence/d1-daily-governor.js';

test('Workflow applies the full reviewed budget to public-action preparation, not the smaller generic step cap', () => {
  const publicWriteStep = 'rusty-online-20261231094500000:03:public-write:public-action:next-due';
  const publicWriteClass = d1StepClassForName(publicWriteStep);
  assert.equal(publicWriteClass, 'public-action-preparation');
  assert.deepEqual(d1StepCostBudgetForClass(publicWriteClass), {
    maxRowsRead: 150_000,
    maxRowsWritten: 7_400
  });
  assert.deepEqual(d1StepCostBudgetForClass('work-unit'), {
    maxRowsRead: 15_000,
    maxRowsWritten: 800
  });
  assert.deepEqual(d1StepCostBudgetForClass('initialization'), {
    maxRowsRead: 25_000,
    maxRowsWritten: 400
  });
  assert.equal(d1StepCostBudgetForClass('unknown-phase'), null);
});

test('preflight D1 usage validation preserves a complete bounded query-cost summary', () => {
  const value = {
    version: 1,
    rowsRead: 12,
    rowsWritten: 2,
    queryCount: 1,
    unknownMetadataCount: 0,
    status: 'complete',
    queryCostCount: 1,
    queryCostSummaryIncomplete: false,
    queryCosts: [{
      queryId: 'research-discussion-discovery-context-with-candidates-read',
      phase: 'discussion-discovery',
      workUnitKind: 'discussion-source',
      calls: 1,
      reservedRowsRead: 20,
      reservedRowsWritten: 0,
      actualRowsRead: 12,
      actualRowsWritten: 0,
      maxActualRowsRead: 12,
      maxActualRowsWritten: 0,
      maxBoundRowsRead: 20,
      maxBoundRowsWritten: 0,
      unknownMetadataCount: 0,
      overBoundCount: 0
    }]
  };
  const validated = validatePreflightD1Usage(value);
  assert.deepEqual(validated.queryCosts, value.queryCosts);
  assert.equal(validated.queryCostCount, 1);
  assert.equal(validated.queryCostSummaryIncomplete, false);
});

test('preflight D1 usage rejects query-cost summaries that hide omitted entries', () => {
  const value = {
    version: 1,
    rowsRead: 12,
    rowsWritten: 2,
    queryCount: 1,
    unknownMetadataCount: 0,
    status: 'complete',
    queryCostCount: 2,
    queryCostSummaryIncomplete: false,
    queryCosts: [{
      queryId: 'research-discussion-discovery-context-with-candidates-read',
      phase: 'discussion-discovery',
      workUnitKind: 'discussion-source',
      calls: 1,
      reservedRowsRead: 20,
      reservedRowsWritten: 0,
      actualRowsRead: 12,
      actualRowsWritten: 0,
      maxActualRowsRead: 12,
      maxActualRowsWritten: 0,
      maxBoundRowsRead: 20,
      maxBoundRowsWritten: 0,
      unknownMetadataCount: 0,
      overBoundCount: 0
    }]
  };
  assert.throws(() => validatePreflightD1Usage(value), /query-cost summary is invalid/);
});
