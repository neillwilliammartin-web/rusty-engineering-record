import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createD1UsageMeter,
  createMeteredD1Database
} from '../../src/persistence/d1-usage-meter.js';

function providerResult(rowsRead, rowsWritten, results = []) {
  return {
    results,
    meta: { rows_read: rowsRead, rows_written: rowsWritten }
  };
}

function fakeD1({ all = [], run = [], batch = null } = {}) {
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
        async first() {
          calls.push({ method: 'first', sql, values: [...values] });
          return { id: 'provider-first-must-not-be-used' };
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

test('metered D1 first preserves row and optional-column return shapes while collecting metadata', async () => {
  const db = fakeD1({
    all: [
      providerResult(5, 0, [{ id: 'first', label: 'Rusty' }, { id: 'second', label: 'Other' }]),
      providerResult(1, 0, [{ id: 'column-row', label: 'Neill' }]),
      providerResult(0, 0, [])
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
  assert.equal(db.calls.filter(call => call.method === 'first').length, 0);
  assert.equal(meter.snapshot().rowsRead, 6);
  assert.equal(meter.snapshot().queryCount, 3);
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


test('heartbeat D1 budget blocks the next query before it can exceed the reserved allowance', async () => {
  const { D1UsageBudgetExceededError, createD1UsageMeter, createMeteredD1Database } = await import('../../src/persistence/d1-usage-meter.js');
  const budget = createD1UsageMeter({ limits: { rowsRead: 10, rowsWritten: 5 } });
  const stepMeter = createD1UsageMeter({ budgetMeter: budget });
  let executed = 0;
  const db = {
    prepare() {
      return {
        bind() { return this; },
        async all() {
          executed += 1;
          return { results: [], meta: { rows_read: 10, rows_written: 0 } };
        }
      };
    }
  };
  const metered = createMeteredD1Database(db, stepMeter);
  await metered.prepare('SELECT 1').all();
  assert.equal(executed, 1);
  await assert.rejects(() => metered.prepare('SELECT 2').all(), D1UsageBudgetExceededError);
  assert.equal(executed, 1);
  assert.equal(budget.snapshot().rowsRead, 10);
});

test('settlement budget bypass permits only the reserved accounting step and does not spend work budget', async () => {
  const { createD1UsageMeter, createMeteredD1Database } = await import('../../src/persistence/d1-usage-meter.js');
  const budget = createD1UsageMeter({ limits: { rowsRead: 10, rowsWritten: 5 } });
  const stepMeter = createD1UsageMeter({ budgetMeter: budget });
  const db = {
    prepare() {
      return {
        bind() { return this; },
        async all() { return { results: [], meta: { rows_read: 1, rows_written: 0 } }; }
      };
    }
  };
  const metered = createMeteredD1Database(db, stepMeter);
  const previous = stepMeter.setBudgetBypass(true);
  try {
    await metered.prepare('SELECT settlement').all();
  } finally {
    stepMeter.setBudgetBypass(previous);
  }
  assert.equal(stepMeter.snapshot().rowsRead, 1);
  assert.equal(budget.snapshot().rowsRead, 0);
});


test('D1 heartbeat budget includes the already-consumed Cron preflight allowance', async () => {
  const { D1UsageBudgetExceededError, createD1UsageMeter, createMeteredD1Database } = await import('../../src/persistence/d1-usage-meter.js');
  const budget = createD1UsageMeter({ limits: { rowsRead: 100, rowsWritten: 5 } });
  budget.addSnapshot({
    version: 1, rowsRead: 100, rowsWritten: 0, queryCount: 2,
    unknownMetadataCount: 0, status: 'complete'
  });
  const stepMeter = createD1UsageMeter({ budgetMeter: budget });
  let executed = 0;
  const db = {
    prepare() {
      return {
        bind() { return this; },
        async all() {
          executed += 1;
          return { results: [], meta: { rows_read: 1, rows_written: 0 } };
        }
      };
    }
  };
  await assert.rejects(
    () => createMeteredD1Database(db, stepMeter).prepare('SELECT 1').all(),
    D1UsageBudgetExceededError
  );
  assert.equal(executed, 0);
});
