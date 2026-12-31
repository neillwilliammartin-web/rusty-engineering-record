import test from 'node:test';
import assert from 'node:assert/strict';
import { verifyTerminalIndexReadback } from '../../scripts/verify-rusty-d1-terminal-index-readback.mjs';

const migration = '0013_rusty_terminal_job_updated_index.sql';
const index = 'idx_rusty_runtime_terminal_jobs_updated';
const definition = `CREATE INDEX ${index}
  ON rusty_runtime_records(updated_at DESC, record_id DESC)
  WHERE record_type = 'job'
    AND state IN ('held', 'completed', 'failed')`;

function response(results, meta = { rows_written: 0 }) {
  return { success: true, result: [{ success: true, results, meta }] };
}

const goodSchema = response([
  { kind: 'migration', value: migration },
  { kind: 'index', value: index },
  { kind: 'definition', value: definition }
]);
const goodPlan = response([
  { id: 5, parent: 0, notused: 0, detail: `SEARCH rusty_runtime_records USING INDEX ${index} (updated_at>?)` }
]);

test('readback accepts the exact migration, partial index and indexed query plan', () => {
  assert.deepEqual(verifyTerminalIndexReadback({
    schemaResponse: goodSchema,
    planResponse: goodPlan
  }), {
    migration,
    index,
    definitionMatches: true,
    queryPlanUsesIndex: true
  });
});

test('readback rejects a missing migration ledger entry', () => {
  assert.throws(() => verifyTerminalIndexReadback({
    schemaResponse: response(goodSchema.result[0].results.filter(row => row.kind !== 'migration')),
    planResponse: goodPlan
  }), /does not contain exactly the expected migration/u);
});

test('readback rejects a wrong or missing index definition', () => {
  const rows = goodSchema.result[0].results.map(row =>
    row.kind === 'definition' ? { ...row, value: definition.replace("'failed'", "'running'") } : row);
  assert.throws(() => verifyTerminalIndexReadback({
    schemaResponse: response(rows),
    planResponse: goodPlan
  }), /does not exactly match/u);
});

test('readback rejects a query plan that does not name the reviewed index', () => {
  assert.throws(() => verifyTerminalIndexReadback({
    schemaResponse: goodSchema,
    planResponse: response([{ detail: 'SCAN rusty_runtime_records' }])
  }), /does not show an indexed search/u);
});

test('readback fails closed on malformed or unsuccessful provider responses', () => {
  assert.throws(() => verifyTerminalIndexReadback({
    schemaResponse: { success: false, result: [] },
    planResponse: goodPlan
  }), /Schema D1 readback response is incomplete/u);
});


test('readback rejects a query plan that names the index without using it for SEARCH', () => {
  assert.throws(() => verifyTerminalIndexReadback({
    schemaResponse: goodSchema,
    planResponse: response([{ detail: `SCAN rusty_runtime_records USING INDEX ${index}` }])
  }), /does not show an indexed search/u);
});

test('readback rejects a query plan that also scans the runtime table', () => {
  assert.throws(() => verifyTerminalIndexReadback({
    schemaResponse: goodSchema,
    planResponse: response([
      { detail: `SEARCH rusty_runtime_records USING INDEX ${index} (updated_at>?)` },
      { detail: 'SCAN rusty_runtime_records' }
    ])
  }), /still scans/u);
});

test('readback fails closed when a D1 query omits or reports non-zero writes', () => {
  const missingMeta = { success: true, result: [{ success: true, results: goodSchema.result[0].results }] };
  assert.throws(() => verifyTerminalIndexReadback({
    schemaResponse: missingMeta,
    planResponse: goodPlan
  }), /zero-write counter/u);

  const writes = response(goodSchema.result[0].results, { rows_written: 1 });
  assert.throws(() => verifyTerminalIndexReadback({
    schemaResponse: writes,
    planResponse: goodPlan
  }), /zero-write counter/u);
});
