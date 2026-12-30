// Phase 1 records D1 usage made through this Worker binding only.
// It is not an account-wide governor: delayed D1 Insights and activity outside this binding
// must be reconciled separately before account-wide reserve enforcement can be claimed.
const VERSION = 1;

function validCounter(value) {
  return Number.isSafeInteger(value) && value >= 0;
}

export function createD1UsageMeter() {
  let rowsRead = 0;
  let rowsWritten = 0;
  let queryCount = 0;
  let unknownMetadataCount = 0;

  function recordUnknown(count = 1) {
    const increment = Number.isSafeInteger(count) && count > 0 ? count : 1;
    queryCount += increment;
    unknownMetadataCount += increment;
  }

  function recordResult(result) {
    queryCount += 1;
    const meta = result?.meta;
    if (!meta || !validCounter(meta.rows_read) || !validCounter(meta.rows_written)) {
      unknownMetadataCount += 1;
      return snapshot();
    }

    const nextRowsRead = rowsRead + meta.rows_read;
    const nextRowsWritten = rowsWritten + meta.rows_written;
    if (!Number.isSafeInteger(nextRowsRead) || !Number.isSafeInteger(nextRowsWritten)) {
      unknownMetadataCount += 1;
      return snapshot();
    }

    rowsRead = nextRowsRead;
    rowsWritten = nextRowsWritten;
    return snapshot();
  }

  function addSnapshot(value) {
    if (!value || typeof value !== 'object' || Array.isArray(value) ||
        value.version !== VERSION ||
        !validCounter(value.rowsRead) ||
        !validCounter(value.rowsWritten) ||
        !validCounter(value.queryCount) ||
        !validCounter(value.unknownMetadataCount) ||
        value.unknownMetadataCount > value.queryCount) {
      recordUnknown();
      return snapshot();
    }

    const expectedStatus = value.unknownMetadataCount === 0 ? 'complete' : 'unknown';
    const nextRowsRead = rowsRead + value.rowsRead;
    const nextRowsWritten = rowsWritten + value.rowsWritten;
    const nextQueryCount = queryCount + value.queryCount;
    const nextUnknownCount = unknownMetadataCount + value.unknownMetadataCount;
    if (!Number.isSafeInteger(nextRowsRead) || !Number.isSafeInteger(nextRowsWritten) ||
        !Number.isSafeInteger(nextQueryCount) || !Number.isSafeInteger(nextUnknownCount)) {
      recordUnknown();
      return snapshot();
    }

    rowsRead = nextRowsRead;
    rowsWritten = nextRowsWritten;
    queryCount = nextQueryCount;
    unknownMetadataCount = nextUnknownCount;
    if (value.status !== expectedStatus) {
      recordUnknown();
    }
    return snapshot();
  }

  function snapshot() {
    return Object.freeze({
      version: VERSION,
      rowsRead,
      rowsWritten,
      queryCount,
      unknownMetadataCount,
      status: unknownMetadataCount === 0 ? 'complete' : 'unknown'
    });
  }

  function reset() {
    rowsRead = 0;
    rowsWritten = 0;
    queryCount = 0;
    unknownMetadataCount = 0;
    return snapshot();
  }

  return Object.freeze({ recordResult, recordUnknown, addSnapshot, snapshot, reset });
}

export function createMeteredD1Database(db, meter) {
  if (!db || typeof db.prepare !== 'function') {
    throw new TypeError('D1 database binding is required');
  }
  if (!meter || typeof meter.recordResult !== 'function' ||
      typeof meter.recordUnknown !== 'function' || typeof meter.snapshot !== 'function') {
    throw new TypeError('D1 usage meter is required');
  }

  const rawStatements = new WeakMap();

  function wrapStatement(initialStatement) {
    let statement = initialStatement;
    const wrapped = {
      bind(...values) {
        statement = statement.bind(...values);
        rawStatements.set(wrapped, statement);
        return wrapped;
      },
      async all(...args) {
        try {
          const result = await statement.all(...args);
          meter.recordResult(result);
          return result;
        } catch (error) {
          meter.recordUnknown();
          throw error;
        }
      },
      async run(...args) {
        try {
          const result = await statement.run(...args);
          meter.recordResult(result);
          return result;
        } catch (error) {
          meter.recordUnknown();
          throw error;
        }
      },
      async first(columnName) {
        try {
          // D1 first() returns only a row and drops meta. all() provides the
          // same selected row plus the metadata required for exact accounting.
          const result = await statement.all();
          meter.recordResult(result);
          const row = result?.results?.[0] ?? null;
          if (row === null || columnName === undefined) return row;
          return row[columnName] ?? null;
        } catch (error) {
          meter.recordUnknown();
          throw error;
        }
      },
      async raw(...args) {
        if (typeof statement.raw !== 'function') {
          throw new TypeError('D1 prepared statement raw() is unavailable');
        }
        try {
          // D1 raw() does not expose row counters. Keep its original behaviour
          // but mark this interval unknown rather than silently undercounting.
          const result = await statement.raw(...args);
          meter.recordUnknown();
          return result;
        } catch (error) {
          meter.recordUnknown();
          throw error;
        }
      }
    };
    rawStatements.set(wrapped, statement);
    return wrapped;
  }

  const metered = {
    prepare(sql) {
      return wrapStatement(db.prepare(sql));
    },
    async batch(statements) {
      if (typeof db.batch !== 'function') {
        throw new TypeError('D1 database batch() is unavailable');
      }
      if (!Array.isArray(statements)) {
        throw new TypeError('D1 batch requires a statement array');
      }
      const raw = statements.map(statement => rawStatements.get(statement) ?? statement);
      try {
        const results = await db.batch(raw);
        if (!Array.isArray(results)) {
          meter.recordUnknown(Math.max(1, statements.length));
          return results;
        }
        for (const result of results) meter.recordResult(result);
        if (results.length < statements.length) {
          meter.recordUnknown(statements.length - results.length);
        }
        return results;
      } catch (error) {
        meter.recordUnknown(Math.max(1, statements.length));
        throw error;
      }
    },
    async exec(query) {
      if (typeof db.exec !== 'function') {
        throw new TypeError('D1 database exec() is unavailable');
      }
      try {
        const result = await db.exec(query);
        if (result?.meta) meter.recordResult(result);
        else meter.recordUnknown();
        return result;
      } catch (error) {
        meter.recordUnknown();
        throw error;
      }
    },
    withSession(...args) {
      if (typeof db.withSession !== 'function') {
        throw new TypeError('D1 database withSession() is unavailable');
      }
      return createMeteredD1Database(db.withSession(...args), meter);
    }
  };

  return Object.freeze(metered);
}
