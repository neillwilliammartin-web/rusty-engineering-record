import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createD1QueryCatalogue,
  createD1UsageMeter,
  createMeteredD1Database
} from '../../src/persistence/d1-usage-meter.js';
import { getD1QueryCostBound } from '../../src/persistence/d1-query-cost-policy.js';

test('D1 query cost policy explicitly covers all reservation insert variants and refuses unknown IDs', () => {
  for (let chainDepth = 1; chainDepth <= 3; chainDepth += 1) {
    for (let legacy = 0; legacy <= 1; legacy += 1) {
      for (let shared = 0; shared <= 1; shared += 1) {
        const id = 'heartbeat-usage-reservation-insert-' + chainDepth + '-' + legacy + '-' + shared;
        assert.deepEqual(getD1QueryCostBound(id), {
          rowsRead: 5000,
          rowsWritten: 5,
          basis: 'bounded-daily-ledger-row-plus-primary-and-three-secondary-indexes'
        });
      }
    }
  }
  assert.deepEqual(getD1QueryCostBound('heartbeat-events-by-ids-read'), {
    rowsRead: 2000,
    rowsWritten: 0,
    basis: 'validated-2000-id-array'
  });
  assert.deepEqual(getD1QueryCostBound('heartbeat-action-submission-state-update-write'), {
    rowsRead: 2,
    rowsWritten: 3,
    basis: 'submission-row-state-index-pending-index-and-authority-fence-trigger-lookup'
  });
  assert.deepEqual(getD1QueryCostBound('heartbeat-lease-acquire-write'), {
    rowsRead: 2,
    rowsWritten: 1,
    basis: 'local-wrangler-d1-update-measured-two-rows-read-one-written'
  });
  assert.deepEqual(getD1QueryCostBound('heartbeat-lease-complete-write'), {
    rowsRead: 2,
    rowsWritten: 1,
    basis: 'local-wrangler-d1-update-measured-two-rows-read-one-written'
  });
  assert.equal(getD1QueryCostBound('unclassified-read'), null,
    'unknown query IDs must not inherit a generic fallback budget');
});

function providerResult(rowsRead, rowsWritten, results = []) {
  return {
    results,
    meta: { rows_read: rowsRead, rows_written: rowsWritten }
  };
}

function fakeD1({ all = [], run = [], first = [], batch = null } = {}) {
  const calls = [];
  return {
    calls,
    prepare(sql) {
      let values = [];
      const statement = {
        bind(...nextValues) {
          values = nextValues;
          return statement;
        },
        async all() {
          calls.push({ method: 'all', sql, values: [...values] });
          if (all.length === 0) return providerResult(0, 0, []);
          const next = all.shift();
          if (next instanceof Error) throw next;
          return next;
        },
        async run() {
          calls.push({ method: 'run', sql, values: [...values] });
          if (run.length === 0) return providerResult(0, 0, []);
          const next = run.shift();
          if (next instanceof Error) throw next;
          return next;
        },
        async first(columnName) {
          calls.push({ method: 'first', columnName, sql, values: [...values] });
          if (first.length === 0) return null;
          const next = first.shift();
          if (next instanceof Error) throw next;
          if (columnName !== undefined && next !== null && typeof next === 'object') {
            return next[columnName] ?? null;
          }
          return next;
        }
      };
      return statement;
    },
    async batch(statements) {
      calls.push({ method: 'batch', count: statements.length });
      if (batch instanceof Error) throw batch;
      return batch ?? statements.map(() => providerResult(0, 0, []));
    }
  };
}

test('research record upsert reserves the observed conflict-read and trigger-write envelope', async () => {
  const expectedBound = {
    rowsRead: 2,
    rowsWritten: 7,
    basis: 'primary-key conflict lookup and update row; research-row indexes and old-new generation trigger writes'
  };
  assert.deepEqual(getD1QueryCostBound('research-record-upsert'), expectedBound);

  const sql = 'INSERT INTO rusty_research_records (id, kind, lane, subject_id, created_at, updated_at, payload_json) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET kind=excluded.kind, lane=excluded.lane, subject_id=excluded.subject_id, updated_at=excluded.updated_at, payload_json=excluded.payload_json';
  const values = [
    'research-record-1', 'discussion-candidate', 'discussion', 'subject-1',
    '2026-12-31T10:16:00.000Z', '2026-12-31T10:16:00.000Z', '{}'
  ];
  const db = fakeD1({ run: [providerResult(2, 4)] });
  const catalogue = createD1QueryCatalogue([{
    id: 'research-record-upsert',
    sql,
    validateBindings: bindings => bindings.length === 7
  }], { requireCostBounds: true });
  const meter = createD1UsageMeter({ maxRowsRead: 2, maxRowsWritten: 7 });
  const metered = createMeteredD1Database(db, meter, { queryCatalogue: catalogue });

  await metered.prepareAdmitted('research-record-upsert', ...values).run();

  const usage = meter.snapshot({ includeQueryCosts: true });
  assert.equal(usage.status, 'complete');
  assert.equal(usage.rowsRead, 2);
  assert.equal(usage.rowsWritten, 4);
  assert.equal(usage.unknownMetadataCount, 0);
  assert.equal(usage.queryCosts[0].reservedRowsRead, 2);
  assert.equal(usage.queryCosts[0].reservedRowsWritten, 7);
});

test('research record upsert remains fail-closed above its corrected read bound', async () => {
  const sql = 'INSERT INTO rusty_research_records (id, kind, lane, subject_id, created_at, updated_at, payload_json) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET kind=excluded.kind, lane=excluded.lane, subject_id=excluded.subject_id, updated_at=excluded.updated_at, payload_json=excluded.payload_json';
  const values = [
    'research-record-1', 'discussion-candidate', 'discussion', 'subject-1',
    '2026-12-31T10:16:00.000Z', '2026-12-31T10:16:00.000Z', '{}'
  ];
  const db = fakeD1({ run: [providerResult(3, 4)] });
  const catalogue = createD1QueryCatalogue([{
    id: 'research-record-upsert',
    sql,
    validateBindings: bindings => bindings.length === 7
  }], { requireCostBounds: true });
  const meter = createD1UsageMeter({ maxRowsRead: 2, maxRowsWritten: 7 });
  const metered = createMeteredD1Database(db, meter, { queryCatalogue: catalogue });

  await assert.rejects(
    metered.prepareAdmitted('research-record-upsert', ...values).run(),
    /d1-query-cost-bound-violated/u
  );
  const usage = meter.snapshot({ includeQueryCosts: true });
  assert.equal(usage.status, 'complete');
  assert.equal(usage.rowsRead, 3);
  assert.equal(usage.rowsWritten, 4);
  assert.equal(usage.unknownMetadataCount, 0);
  assert.equal(usage.queryCosts[0].overBoundCount, 1);
});


test('strict D1 catalogues require an explicit defensible cost bound', () => {
  assert.throws(() => createD1QueryCatalogue([{
    id: 'unbounded-query',
    sql: 'SELECT value FROM test_records',
    validateBindings: values => values.length === 0
  }], { requireCostBounds: true }), /d1 query cost bound is missing or invalid: unbounded-query/iu);
});

test('D1 cost budget rejects a query before provider prepare when its bound will not fit', () => {
  const db = fakeD1();
  const catalogue = createD1QueryCatalogue([{
    id: 'heartbeat-runtime-record-by-type-id-read',
    sql: 'SELECT payload_json FROM rusty_runtime_records WHERE record_type=? AND record_id=? LIMIT 1',
    validateBindings: values => values.length === 2
  }], { requireCostBounds: true });
  const meter = createD1UsageMeter({ maxRowsRead: 0, maxRowsWritten: 0 });
  const metered = createMeteredD1Database(db, meter, { queryCatalogue: catalogue });

  assert.throws(() => metered.prepareAdmitted('heartbeat-runtime-record-by-type-id-read', 'job', 'job-1'),
    /d1-query-cost-budget-exhausted/u);
  assert.equal(db.calls.length, 0, 'budget rejection must happen before provider prepare');
});

test('D1 write execution verifies actual provider usage against its admitted cost bound', async () => {
  const db = fakeD1({ run: [providerResult(0, 2)] });
  const catalogue = createD1QueryCatalogue([{
    id: 'heartbeat-lease-acquire-write',
    sql: 'UPDATE rusty_runtime_records SET payload_json=? WHERE record_type=? AND record_id=?',
    validateBindings: values => values.length === 3
  }], { requireCostBounds: true });
  const meter = createD1UsageMeter({ maxRowsRead: 1, maxRowsWritten: 1 });
  const metered = createMeteredD1Database(db, meter, { queryCatalogue: catalogue });
  const statement = metered.prepareAdmitted('heartbeat-lease-acquire-write', '{}', 'lease', 'singleton');

  await assert.rejects(statement.run(), /d1-query-cost-bound-violated/u);
  assert.equal(db.calls.filter(call => call.method === 'run').length, 1);
  const usage = meter.snapshot({ includeQueryCosts: true });
  assert.equal(usage.status, 'complete');
  assert.equal(usage.rowsWritten, 2);
  assert.equal(usage.unknownMetadataCount, 0);
  assert.equal(usage.queryCosts[0].overBoundCount, 1);
});

test('failed D1 run retains its query ID and worst-case reservation in unknown-cost evidence', async () => {
  const failure = new Error('provider write failed');
  const db = fakeD1({ run: [failure] });
  const catalogue = createD1QueryCatalogue([{
    id: 'heartbeat-lease-acquire-write',
    sql: 'UPDATE rusty_runtime_records SET payload_json=? WHERE record_type=? AND record_id=?',
    validateBindings: values => values.length === 3
  }], { requireCostBounds: true });
  const meter = createD1UsageMeter({ maxRowsRead: 1, maxRowsWritten: 1 });
  meter.setContext({ phase: 'public-write', workUnitKind: 'public-action' });
  const metered = createMeteredD1Database(db, meter, { queryCatalogue: catalogue });

  await assert.rejects(
    metered.prepareAdmitted('heartbeat-lease-acquire-write', '{}', 'lease', 'singleton').run(),
    error => error === failure
  );
  const usage = meter.snapshot({ includeQueryCosts: true });
  assert.equal(usage.status, 'unknown');
  assert.equal(usage.queryCosts.length, 1);
  assert.equal(usage.queryCosts[0].queryId, 'heartbeat-lease-acquire-write');
  assert.equal(usage.queryCosts[0].reservedRowsWritten, 1);
  assert.equal(usage.queryCosts[0].calls, 1);
  assert.equal(usage.queryCosts[0].unknownMetadataCount, 1);
  assert.equal(usage.queryCostSummaryIncomplete, true);
});

test('D1 query catalogue rejects unknown IDs and invalid bindings before provider prepare', async () => {
  const providerCalls = [];
  const db = {
    prepare(sql) {
      providerCalls.push({ method: 'prepare', sql });
      return {
        bind(...values) {
          providerCalls.push({ method: 'bind', values });
          return this;
        },
        async all() {
          providerCalls.push({ method: 'all' });
          return providerResult(1, 0, [{ payload_json: '{}' }]);
        }
      };
    }
  };
  const catalogue = createD1QueryCatalogue([{
    id: 'operation-mode-preflight',
    sql: 'SELECT payload_json FROM rusty_runtime_records WHERE record_type=? AND record_id=? LIMIT 1',
    validateBindings: values => values.length === 2 &&
      values[0] === 'operation_mode' && values[1] === 'singleton'
  }]);
  const meter = createD1UsageMeter();
  const metered = createMeteredD1Database(db, meter, { queryCatalogue: catalogue });

  assert.throws(() => metered.prepareAdmitted('unknown-query', 'x'),
    /d1-query-not-admitted:unknown-query/u);
  assert.throws(() => metered.prepareAdmitted('operation-mode-preflight', 'operation_mode'),
    /d1-query-bindings-not-admitted:operation-mode-preflight/u);
  assert.deepEqual(providerCalls, []);

  const statement = metered.prepareAdmitted('operation-mode-preflight', 'operation_mode', 'singleton');
  assert.throws(() => statement.bind('changed', 'binding'),
    /d1-admitted-statement-already-bound/u);
  const result = await statement.all();
  assert.deepEqual(result.results, [{ payload_json: '{}' }]);
  assert.deepEqual(providerCalls.map(call => call.method), ['prepare', 'bind', 'all']);
  assert.equal(meter.snapshot().rowsRead, 1);
});

test('D1 query catalogue rejects a mixed unsafe batch before any provider call', async () => {
  const providerCalls = [];
  const db = {
    prepare(sql) {
      providerCalls.push({ method: 'prepare', sql });
      return {
        bind(...values) {
          providerCalls.push({ method: 'bind', values });
          return this;
        }
      };
    },
    async batch(statements) {
      providerCalls.push({ method: 'batch', count: statements.length });
      return statements.map(() => providerResult(0, 1));
    }
  };
  const catalogue = createD1QueryCatalogue([
    {
      id: 'counter-init',
      sql: 'INSERT OR IGNORE INTO rusty_runtime_records(record_type,record_id) VALUES (?,?)',
      validateBindings: values => values.length === 2 && values.every(value => typeof value === 'string')
    },
    {
      id: 'counter-increment',
      sql: 'UPDATE rusty_runtime_records SET amount=amount+1 WHERE record_type=? AND record_id=?',
      validateBindings: values => values.length === 2 && values.every(value => typeof value === 'string')
    }
  ]);
  const meter = createD1UsageMeter();
  const metered = createMeteredD1Database(db, meter, { queryCatalogue: catalogue });

  await assert.rejects(metered.batchAdmitted([
    { queryId: 'counter-init', values: ['usage', '2026-12-30'] },
    { queryId: 'unlisted-write', values: ['usage', '2026-12-30'] }
  ]), /d1-query-not-admitted:unlisted-write/u);
  assert.deepEqual(providerCalls, []);

  const results = await metered.batchAdmitted([
    { queryId: 'counter-init', values: ['usage', '2026-12-30'] },
    { queryId: 'counter-increment', values: ['usage', '2026-12-30'] }
  ]);
  assert.equal(results.length, 2);
  assert.deepEqual(providerCalls.map(call => call.method),
    ['prepare', 'bind', 'prepare', 'bind', 'batch']);
  assert.equal(providerCalls.at(-1).count, 2);
  assert.equal(meter.snapshot().rowsWritten, 2);
});

test('D1 query catalogue rejects malformed and duplicate entries', () => {
  assert.throws(() => createD1QueryCatalogue([]), /entries are required/u);
  assert.throws(() => createD1QueryCatalogue([
    { id: 'same', sql: 'SELECT 1', validateBindings: values => values.length === 0 },
    { id: 'same', sql: 'SELECT 2', validateBindings: values => values.length === 0 }
  ]), /invalid or duplicated/u);
});

test('D1 cost-bound catalogue reserves worst-case cost before provider prepare', async () => {
  const providerCalls = [];
  const db = {
    prepare(sql) {
      providerCalls.push(sql);
      return {
        bind() { return this; },
        async all() { return providerResult(1, 0, [{ payload_json: '{}' }]); }
      };
    }
  };
  const catalogue = createD1QueryCatalogue([{
    id: 'operation-mode-preflight',
    sql: 'SELECT payload_json FROM rusty_runtime_records WHERE record_type=? AND record_id=? LIMIT 1',
    validateBindings: values => values.length === 2 &&
      values[0] === 'operation_mode' && values[1] === 'singleton'
  }], { requireCostBounds: true });
  const meter = createD1UsageMeter({ maxRowsRead: 1, maxRowsWritten: 0 });
  const metered = createMeteredD1Database(db, meter, { queryCatalogue: catalogue });

  const statement = metered.prepareAdmitted('operation-mode-preflight', 'operation_mode', 'singleton');
  assert.equal(providerCalls.length, 1, 'provider prepare occurs only after cost reservation');
  await statement.all();
  assert.deepEqual(meter.snapshot(), {
    version: 1, rowsRead: 1, rowsWritten: 0, queryCount: 1,
    unknownMetadataCount: 0, status: 'complete'
  });

  assert.throws(
    () => metered.prepareAdmitted('operation-mode-preflight', 'operation_mode', 'singleton'),
    error => error?.code === 'd1-query-cost-budget-exhausted'
  );
  assert.equal(providerCalls.length, 1, 'an over-budget query must be denied before provider prepare');
});

test('D1 cost-bound catalogue rejects a query without an explicit reviewed policy', () => {
  assert.throws(() => createD1QueryCatalogue([{
    id: 'unclassified-read',
    sql: 'SELECT payload_json FROM rusty_runtime_records',
    validateBindings: values => values.length === 0
  }], { requireCostBounds: true }), /query cost bound is missing or invalid/u);
});


test('D1 read-window cost bounds require a real SQL LIMIT keyword', () => {
  const costBound = { rowsRead: 10, rowsWritten: 0, basis: 'validated-catalogue-read-window' };
  assert.doesNotThrow(() => createD1QueryCatalogue([{
    id: 'bounded-read',
    sql: 'SELECT payload_json FROM rusty_runtime_records WHERE record_type=? LIMIT ?',
    validateBindings: values => values.length === 2,
    costBound
  }], { requireCostBounds: true }));
  assert.throws(() => createD1QueryCatalogue([{
    id: 'unbounded-read',
    sql: 'SELECT payload_json FROM rusty_runtime_records WHERE record_type=?',
    validateBindings: values => values.length === 1,
    costBound
  }], { requireCostBounds: true }), /requires a SQL LIMIT/u);
});

test('metered D1 denies raw, exec and withSession before reaching provider methods', async () => {
  const providerCalls = [];
  const db = {
    prepare() {
      return {
        bind() { return this; },
        async raw() { providerCalls.push('raw'); return []; }
      };
    },
    async exec() { providerCalls.push('exec'); return { count: 1 }; },
    withSession() { providerCalls.push('withSession'); return this; }
  };
  const meter = createD1UsageMeter();
  const metered = createMeteredD1Database(db, meter);

  await assert.rejects(
    metered.prepare('SELECT 1').raw(),
    /d1-operation-not-admitted:raw/u
  );
  await assert.rejects(metered.exec('DELETE FROM items'), /d1-operation-not-admitted:exec/u);
  assert.throws(() => metered.withSession('first-primary'), /d1-operation-not-admitted:withSession/u);
  assert.deepEqual(providerCalls, []);
  assert.deepEqual(meter.snapshot(), {
    version: 1,
    rowsRead: 0,
    rowsWritten: 0,
    queryCount: 0,
    unknownMetadataCount: 0,
    status: 'complete'
  });
});

test('D1 query-cost ledger preserves known actual usage and records over-bound evidence', () => {
  const meter = createD1UsageMeter({ maxRowsRead: 20, maxRowsWritten: 0 });
  const cost = {
    queryId: 'research-records-read',
    rowsRead: 10,
    rowsWritten: 0,
    basis: 'bounded-indexed-history-window'
  };
  meter.setContext({ phase: 'research-discovery', workUnitKind: 'discussion-discovery' });
  meter.reserveCost(cost);
  assert.throws(() => meter.recordResult(providerResult(11, 0), cost),
    error => error.code === 'd1-query-cost-bound-violated');
  const usage = meter.snapshot({ includeQueryCosts: true });
  assert.equal(usage.status, 'complete', 'valid provider counters remain known even when they exceed the estimate');
  assert.equal(usage.rowsRead, 11);
  assert.equal(usage.queryCostSummaryIncomplete, true, 'the violated estimate remains explicitly flagged');
  assert.equal(usage.queryCosts[0].overBoundCount, 1);
  assert.equal(usage.queryCosts[0].maxBoundRowsRead, 10);

  meter.reset();
  meter.setContext({ phase: 'research-discovery', workUnitKind: 'discussion-discovery' });
  meter.reserveCost(cost);
  assert.throws(() => meter.recordResult({}, cost),
    error => error.code === 'd1-query-usage-metadata-unknown');
  const unknown = meter.snapshot({ includeQueryCosts: true });
  assert.equal(unknown.status, 'unknown');
  assert.equal(unknown.queryCosts[0].unknownMetadataCount, 1);
  assert.equal(unknown.queryCosts[0].actualRowsRead, 0);
});

test('D1 usage meter adds provider row counters without conflating reads and writes', () => {
  const meter = createD1UsageMeter();
  meter.recordResult(providerResult(17, 4));
  meter.recordResult(providerResult(3, 2));

  assert.deepEqual(meter.snapshot(), {
    version: 1,
    rowsRead: 20,
    rowsWritten: 6,
    queryCount: 2,
    unknownMetadataCount: 0,
    status: 'complete'
  });
});

test('D1 usage meter accepts zero usage as a measured result', () => {
  const meter = createD1UsageMeter();
  meter.recordResult(providerResult(0, 0));

  assert.deepEqual(meter.snapshot(), {
    version: 1,
    rowsRead: 0,
    rowsWritten: 0,
    queryCount: 1,
    unknownMetadataCount: 0,
    status: 'complete'
  });
});

test('D1 usage meter marks missing or invalid metadata unknown instead of treating it as zero', () => {
  const cases = [
    {},
    { rows_read: 4 },
    { rows_read: null, rows_written: 0 },
    { rows_read: -1, rows_written: 0 },
    { rows_read: 1.5, rows_written: 0 },
    { rows_read: Number.MAX_SAFE_INTEGER + 1, rows_written: 0 }
  ];

  for (const meta of cases) {
    const meter = createD1UsageMeter();
    meter.recordResult({ results: [], meta });
    assert.equal(meter.snapshot().status, 'unknown');
    assert.equal(meter.snapshot().unknownMetadataCount, 1);
  }
});

test('D1 usage meter reset starts a new independent measurement interval', () => {
  const meter = createD1UsageMeter();
  meter.recordResult(providerResult(12, 1));
  meter.reset();

  assert.deepEqual(meter.snapshot(), {
    version: 1,
    rowsRead: 0,
    rowsWritten: 0,
    queryCount: 0,
    unknownMetadataCount: 0,
    status: 'complete'
  });
});

test('metered D1 all and run preserve provider results while counting metadata', async () => {
  const db = fakeD1({
    all: [providerResult(9, 0, [{ id: 'one' }])],
    run: [providerResult(2, 3)]
  });
  const meter = createD1UsageMeter();
  const metered = createMeteredD1Database(db, meter);

  const selected = await metered.prepare('SELECT id FROM items').bind('x').all();
  const saved = await metered.prepare('UPDATE items SET value=?').bind('y').run();

  assert.deepEqual(selected.results, [{ id: 'one' }]);
  assert.equal(saved.meta.changes, undefined);
  assert.deepEqual(meter.snapshot(), {
    version: 1,
    rowsRead: 11,
    rowsWritten: 3,
    queryCount: 2,
    unknownMetadataCount: 0,
    status: 'complete'
  });
});

test('metered D1 first preserves native row, optional-column and null shapes without fetching all rows', async () => {
  const db = fakeD1({
    first: [
      { id: 'first', label: 'Rusty' },
      { id: 'column-row', label: 'Neill' },
      null
    ]
  });
  const meter = createD1UsageMeter();
  const metered = createMeteredD1Database(db, meter);

  const row = await metered.prepare('SELECT * FROM items').bind(1).first();
  const column = await metered.prepare('SELECT label FROM items').first('label');
  const missing = await metered.prepare('SELECT * FROM missing').first();

  assert.deepEqual(row, { id: 'first', label: 'Rusty' });
  assert.equal(column, 'Neill');
  assert.equal(missing, null);
  assert.equal(db.calls.filter(call => call.method === 'first').length, 3);
  assert.equal(db.calls.filter(call => call.method === 'all').length, 0);
  assert.equal(db.calls[1].columnName, 'label');
  assert.deepEqual(meter.snapshot(), {
    version: 1,
    rowsRead: 0,
    rowsWritten: 0,
    queryCount: 3,
    unknownMetadataCount: 3,
    status: 'unknown'
  });
});

test('metered D1 native first errors are marked unknown and rethrown unchanged', async () => {
  const failure = new Error('D1 first failed');
  const db = fakeD1({ first: [failure] });
  const meter = createD1UsageMeter();
  const metered = createMeteredD1Database(db, meter);

  await assert.rejects(metered.prepare('SELECT * FROM items').first(), error => error === failure);
  assert.equal(db.calls.filter(call => call.method === 'first').length, 1);
  assert.equal(db.calls.filter(call => call.method === 'all').length, 0);
  assert.deepEqual(meter.snapshot(), {
    version: 1,
    rowsRead: 0,
    rowsWritten: 0,
    queryCount: 1,
    unknownMetadataCount: 1,
    status: 'unknown'
  });
});

test('metered D1 records a failed statement as unknown and rethrows the original error', async () => {
  const failure = new Error('D1 operation failed');
  const db = fakeD1({ all: [failure] });
  const meter = createD1UsageMeter();
  const metered = createMeteredD1Database(db, meter);

  await assert.rejects(metered.prepare('SELECT * FROM items').all(), error => error === failure);
  assert.equal(meter.snapshot().status, 'unknown');
  assert.equal(meter.snapshot().queryCount, 1);
  assert.equal(meter.snapshot().unknownMetadataCount, 1);
});

test('metered D1 batch counts each provider result once and preserves the batch response', async () => {
  const first = providerResult(7, 1, []);
  const second = providerResult(4, 2, []);
  const db = fakeD1({ batch: [first, second] });
  const meter = createD1UsageMeter();
  const metered = createMeteredD1Database(db, meter);

  const response = await metered.batch([
    metered.prepare('INSERT INTO items VALUES (?)').bind(1),
    metered.prepare('UPDATE items SET value=?').bind(2)
  ]);

  assert.deepEqual(response, [first, second]);
  assert.equal(meter.snapshot().rowsRead, 11);
  assert.equal(meter.snapshot().rowsWritten, 3);
  assert.equal(meter.snapshot().queryCount, 2);
});

test('metered D1 batch failure is marked unknown and the provider error is preserved', async () => {
  const failure = new Error('D1 batch failed');
  const db = fakeD1({ batch: failure });
  const meter = createD1UsageMeter();
  const metered = createMeteredD1Database(db, meter);

  await assert.rejects(metered.batch([metered.prepare('SELECT 1')]), error => error === failure);
  assert.equal(meter.snapshot().status, 'unknown');
  assert.equal(meter.snapshot().unknownMetadataCount, 1);
});

test('metered D1 batch receives the bound statement returned by bind()', async () => {
  const submitted = [];
  const db = {
    prepare(sql) {
      const createStatement = values => ({
        sql,
        values,
        bind(...nextValues) {
          return createStatement(nextValues);
        }
      });
      return createStatement([]);
    },
    async batch(statements) {
      submitted.push(...statements);
      return statements.map(() => providerResult(1, 0, []));
    }
  };
  const meter = createD1UsageMeter();
  const metered = createMeteredD1Database(db, meter);
  const statement = metered.prepare('SELECT ? AS value').bind('bound-value');

  await metered.batch([statement]);

  assert.deepEqual(submitted[0].values, ['bound-value']);
  assert.equal(meter.snapshot().rowsRead, 1);
});

test('D1 usage meter aggregates a validated durable-step snapshot', () => {
  const meter = createD1UsageMeter();
  meter.addSnapshot({
    version: 1,
    rowsRead: 18,
    rowsWritten: 3,
    queryCount: 4,
    unknownMetadataCount: 0,
    status: 'complete'
  });

  assert.deepEqual(meter.snapshot(), {
    version: 1,
    rowsRead: 18,
    rowsWritten: 3,
    queryCount: 4,
    unknownMetadataCount: 0,
    status: 'complete'
  });
});

test('D1 usage meter treats malformed durable-step snapshots as unknown', () => {
  const meter = createD1UsageMeter();
  meter.addSnapshot({
    version: 1,
    rowsRead: 18,
    rowsWritten: 3,
    queryCount: 4,
    unknownMetadataCount: 0,
    status: 'unknown'
  });

  assert.equal(meter.snapshot().status, 'unknown');
  assert.equal(meter.snapshot().unknownMetadataCount, 1);
});


test('catalogue SQL admission validates exact SQL and bindings', () => {
  const sql = 'SELECT value FROM test_records WHERE record_id=?';
  const catalogue = createD1QueryCatalogue([{
    id: 'test-record-read',
    sql,
    validateBindings: values => values.length === 1 &&
      typeof values[0] === 'string' && /^[a-z0-9-]{1,64}$/u.test(values[0])
  }]);

  assert.equal(catalogue.admitSql(sql, ['record-1']), sql);
  assert.throws(() => catalogue.admitSql('SELECT 1', []), /d1-sql-not-admitted/u);
  assert.throws(() => catalogue.admitSql(sql, ['bad id']), /d1-sql-bindings-not-admitted/u);
});

test('catalogued ordinary prepare defers provider prepare until exact SQL bindings are admitted', async () => {
  const providerCalls = [];
  const db = {
    prepare(sql) {
      providerCalls.push({ method: 'prepare', sql });
      return {
        bind(...values) {
          providerCalls.push({ method: 'bind', values });
          return this;
        },
        async all() {
          providerCalls.push({ method: 'all' });
          return providerResult(1, 0, [{ value: 'ok' }]);
        },
        async run() {
          providerCalls.push({ method: 'run' });
          return providerResult(0, 1);
        }
      };
    },
    async batch(statements) {
      providerCalls.push({ method: 'batch', count: statements.length });
      return statements.map(() => providerResult(0, 1));
    }
  };
  const sql = 'SELECT value FROM test_records WHERE record_id=?';
  const catalogue = createD1QueryCatalogue([{
    id: 'test-record-read',
    sql,
    validateBindings: values => values.length === 1 &&
      typeof values[0] === 'string' && /^[a-z0-9-]{1,64}$/u.test(values[0])
  }]);
  const metered = createMeteredD1Database(db, createD1UsageMeter(), { queryCatalogue: catalogue });

  assert.throws(() => metered.prepare(sql).bind('bad id'),
    /d1-sql-bindings-not-admitted/u);
  await assert.rejects(metered.prepare('SELECT 1').all(),
    /d1-sql-not-admitted/u);
  assert.deepEqual(providerCalls, [],
    'unknown SQL and invalid bindings must fail before provider prepare');

  const result = await metered.prepare(sql).bind('record-1').all();
  assert.deepEqual(result.results, [{ value: 'ok' }]);
  assert.deepEqual(providerCalls.map(call => call.method), ['prepare', 'bind', 'all']);
});

test('catalogued ordinary batch rejects unbound or unadmitted statements before provider batch', async () => {
  const providerCalls = [];
  const db = {
    prepare(sql) {
      providerCalls.push({ method: 'prepare', sql });
      return {
        bind(...values) {
          providerCalls.push({ method: 'bind', values });
          return this;
        }
      };
    },
    async batch(statements) {
      providerCalls.push({ method: 'batch', count: statements.length });
      return statements.map(() => providerResult(0, 1));
    }
  };
  const sql = 'UPDATE test_records SET value=? WHERE record_id=?';
  const catalogue = createD1QueryCatalogue([{
    id: 'test-record-update',
    sql,
    validateBindings: values => values.length === 2 &&
      typeof values[0] === 'string' && typeof values[1] === 'string'
  }]);
  const metered = createMeteredD1Database(db, createD1UsageMeter(), { queryCatalogue: catalogue });

  await assert.rejects(metered.batch([metered.prepare(sql)]),
    /d1-batch-statement-not-admitted/u);
  assert.deepEqual(providerCalls, []);

  const statement = metered.prepare(sql).bind('value', 'record-1');
  const results = await metered.batch([statement]);
  assert.equal(results.length, 1);
  assert.deepEqual(providerCalls.map(call => call.method), ['prepare', 'bind', 'batch']);
});


test('research discovery without candidates reserves all three 2,001-row source windows', () => {
  assert.deepEqual(getD1QueryCostBound('research-discussion-discovery-context-without-candidates-read'), {
    rowsRead: 6003,
    rowsWritten: 0,
    basis: 'three-bounded-2001-history-windows-including-overflow-sentinels'
  });
});


test('D1 usage meter records reserved and actual costs by workflow phase and work-unit kind', () => {
  const meter = createD1UsageMeter({ maxRowsRead: 20, maxRowsWritten: 5 });
  meter.setContext({ phase: 'discussion-discovery', workUnitKind: 'discussion-source' });
  const cost = {
    queryId: 'research-discussion-discovery-context-with-candidates-read',
    rowsRead: 10,
    rowsWritten: 0,
    basis: 'four-bounded-history-windows'
  };
  meter.reserveCost(cost);
  meter.recordResult(providerResult(7, 0), cost);

  const stepUsage = meter.snapshot({ includeQueryCosts: true });
  assert.equal(stepUsage.queryCostCount, 1);
  assert.equal(stepUsage.queryCostSummaryIncomplete, false);
  assert.deepEqual(stepUsage.queryCosts[0], {
    queryId: cost.queryId,
    phase: 'discussion-discovery',
    workUnitKind: 'discussion-source',
    calls: 1,
    reservedRowsRead: 10,
    reservedRowsWritten: 0,
    actualRowsRead: 7,
    actualRowsWritten: 0,
    maxActualRowsRead: 7,
    maxActualRowsWritten: 0,
    maxBoundRowsRead: 10,
    maxBoundRowsWritten: 0,
    unknownMetadataCount: 0,
    overBoundCount: 0
  });

  const aggregate = createD1UsageMeter();
  aggregate.addSnapshot(stepUsage);
  aggregate.addSnapshot(stepUsage);
  const combined = aggregate.snapshot({ includeQueryCosts: true });
  assert.equal(combined.rowsRead, 14);
  assert.equal(combined.queryCount, 2);
  assert.equal(combined.queryCosts[0].calls, 2);
  assert.equal(combined.queryCosts[0].reservedRowsRead, 20);
  assert.equal(combined.queryCosts[0].actualRowsRead, 14);
  assert.equal(combined.queryCosts[0].maxActualRowsRead, 7);
  assert.equal(combined.queryCostSummaryIncomplete, false);
});

test('D1 admitted batches retain each query cost instead of only the aggregate batch ceiling', async () => {
  const db = {
    prepare(sql) {
      return { sql, bind(...values) { return { sql, values }; } };
    },
    async batch() {
      return [providerResult(2, 1), providerResult(3, 2)];
    }
  };
  const catalogue = createD1QueryCatalogue([
    {
      id: 'test-query-one',
      sql: 'SELECT * FROM one WHERE id=?',
      validateBindings: values => values.length === 1,
      costBound: { rowsRead: 5, rowsWritten: 1, basis: 'bounded-test-query-one' }
    },
    {
      id: 'test-query-two',
      sql: 'UPDATE two SET value=? WHERE id=?',
      validateBindings: values => values.length === 2,
      costBound: { rowsRead: 6, rowsWritten: 3, basis: 'bounded-test-query-two' }
    }
  ]);
  const meter = createD1UsageMeter({ maxRowsRead: 11, maxRowsWritten: 4 });
  meter.setContext({ phase: 'public-write', workUnitKind: 'public-action' });
  const metered = createMeteredD1Database(db, meter, { queryCatalogue: catalogue });

  await metered.batchAdmitted([
    { queryId: 'test-query-one', values: ['one'] },
    { queryId: 'test-query-two', values: ['value', 'two'] }
  ]);
  const summary = meter.snapshot({ includeQueryCosts: true });
  assert.equal(summary.rowsRead, 5);
  assert.equal(summary.rowsWritten, 3);
  assert.equal(summary.queryCostCount, 2);
  assert.deepEqual(summary.queryCosts.map(item => item.queryId).sort(), ['test-query-one', 'test-query-two']);
  const first = summary.queryCosts.find(item => item.queryId === 'test-query-one');
  const second = summary.queryCosts.find(item => item.queryId === 'test-query-two');
  assert.deepEqual(
    [first.reservedRowsRead, first.reservedRowsWritten, first.actualRowsRead, first.actualRowsWritten],
    [5, 1, 2, 1]
  );
  assert.deepEqual(
    [second.reservedRowsRead, second.reservedRowsWritten, second.actualRowsRead, second.actualRowsWritten],
    [6, 3, 3, 2]
  );
});

test('D1 query-cost history is visibly incomplete when it exceeds the bounded summary size', () => {
  const meter = createD1UsageMeter({ maxRowsRead: 100, maxRowsWritten: 0 });
  for (let index = 0; index < 33; index += 1) {
    const cost = {
      queryId: 'test-query-' + index,
      rowsRead: 1,
      rowsWritten: 0,
      basis: 'bounded-test'
    };
    meter.reserveCost(cost);
    meter.recordResult(providerResult(1, 0), cost);
  }
  const summary = meter.snapshot({ includeQueryCosts: true });
  assert.equal(summary.queryCostCount, 33);
  assert.equal(summary.queryCosts.length, 32);
  assert.equal(summary.queryCostSummaryIncomplete, true);
});


test('D1 per-query history marks missing metadata and bound violations incomplete', () => {
  const meter = createD1UsageMeter({ maxRowsRead: 20, maxRowsWritten: 5 });
  meter.setContext({ phase: 'public-write', workUnitKind: 'public-action' });
  const cost = {
    queryId: 'community-reservation-insert',
    rowsRead: 5,
    rowsWritten: 2,
    basis: 'bounded-test-query'
  };
  meter.reserveCost(cost);
  assert.throws(() => meter.recordResult(providerResult(6, 2), cost), error =>
    error.code === 'd1-query-cost-bound-violated'
  );
  const summary = meter.snapshot({ includeQueryCosts: true });
  assert.equal(summary.queryCostSummaryIncomplete, true);
  assert.equal(summary.queryCosts[0].overBoundCount, 1);
  assert.equal(summary.queryCosts[0].maxActualRowsRead, 6);
  assert.equal(summary.queryCosts[0].maxBoundRowsRead, 5);
});
