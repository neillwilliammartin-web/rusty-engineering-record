import { getD1QueryCostBound } from './d1-query-cost-policy.js';

// Phase 1 records D1 usage made through this Worker binding only.
// It is not an account-wide governor: delayed D1 Insights and activity outside this binding
// must be reconciled separately before account-wide reserve enforcement can be claimed.
const VERSION = 1;

function validCounter(value) {
  return Number.isSafeInteger(value) && value >= 0;
}

export function createD1UsageMeter({ maxRowsRead = null, maxRowsWritten = null } = {}) {
  if ((maxRowsRead !== null && !validCounter(maxRowsRead)) ||
      (maxRowsWritten !== null && !validCounter(maxRowsWritten))) {
    throw new TypeError('D1 query cost budget is invalid');
  }
  const baseBudget = Object.freeze({ maxRowsRead, maxRowsWritten });
  let budget = baseBudget;
  let reservedRowsRead = 0;
  let reservedRowsWritten = 0;
  let rowsRead = 0;
  let rowsWritten = 0;
  let queryCount = 0;
  let unknownMetadataCount = 0;
  const queryCosts = new Map();
  let queryCostSummaryIncomplete = false;
  let stepContext = { phase: 'unscoped', workUnitKind: 'none' };

  function policyError(code, details = null) {
    const error = new Error(details ? code + ':' + details : code);
    error.code = code;
    return error;
  }

  function queryCostKey(cost) {
    if (typeof cost?.queryId !== 'string' || !/^[a-z0-9][a-z0-9-]{0,95}$/u.test(cost.queryId)) {
      queryCostSummaryIncomplete = true;
      return null;
    }
    return [stepContext.phase, stepContext.workUnitKind, cost.queryId].join('|');
  }

  function ensureQueryCost(cost) {
    const key = queryCostKey(cost);
    if (!key) return null;
    let entry = queryCosts.get(key);
    if (!entry) {
      entry = {
        queryId: cost.queryId, phase: stepContext.phase, workUnitKind: stepContext.workUnitKind,
        calls: 0, reservedRowsRead: 0, reservedRowsWritten: 0,
        actualRowsRead: 0, actualRowsWritten: 0, maxActualRowsRead: 0,
        maxActualRowsWritten: 0, maxBoundRowsRead: 0, maxBoundRowsWritten: 0,
        unknownMetadataCount: 0, overBoundCount: 0
      };
      queryCosts.set(key, entry);
    }
    return entry;
  }

  function recordQueryReservation(cost) {
    if (!cost) return;
    const entry = ensureQueryCost(cost);
    if (!entry) return;
    entry.reservedRowsRead += cost.rowsRead;
    entry.reservedRowsWritten += cost.rowsWritten;
    entry.maxBoundRowsRead = Math.max(entry.maxBoundRowsRead, cost.rowsRead);
    entry.maxBoundRowsWritten = Math.max(entry.maxBoundRowsWritten, cost.rowsWritten);
  }

  function recordQueryUnknown(costBound = null, count = 1) {
    const increment = Number.isSafeInteger(count) && count > 0 ? count : 1;
    const entry = costBound ? ensureQueryCost(costBound) : null;
    if (entry) {
      entry.calls += increment;
      entry.unknownMetadataCount += increment;
    } else {
      queryCostSummaryIncomplete = true;
    }
  }

  function recordUnknown(count = 1, costBound = null) {
    const increment = Number.isSafeInteger(count) && count > 0 ? count : 1;
    queryCount += increment;
    unknownMetadataCount += increment;
    recordQueryUnknown(costBound, increment);
  }

  function setContext({ phase = 'unscoped', workUnitKind = 'none' } = {}) {
    stepContext = {
      phase: typeof phase === 'string' && /^[a-z0-9][a-z0-9-]{0,63}$/u.test(phase) ? phase : 'unknown',
      workUnitKind: typeof workUnitKind === 'string' &&
        /^[a-z0-9][a-z0-9-]{0,63}$/u.test(workUnitKind) ? workUnitKind : 'none'
    };
  }

  function queryCostSnapshot() {
    const entries = [...queryCosts.values()].map(entry => ({ ...entry }));
    entries.sort((a, b) =>
      (b.reservedRowsRead + b.reservedRowsWritten + b.actualRowsRead + b.actualRowsWritten) -
      (a.reservedRowsRead + a.reservedRowsWritten + a.actualRowsRead + a.actualRowsWritten) ||
      a.queryId.localeCompare(b.queryId)
    );
    return Object.freeze({
      queryCosts: Object.freeze(entries.slice(0, 32).map(entry => Object.freeze(entry))),
      queryCostCount: entries.length,
      queryCostSummaryIncomplete: queryCostSummaryIncomplete || entries.length > 32 ||
        entries.some(entry => entry.unknownMetadataCount > 0 || entry.overBoundCount > 0)
    });
  }

  function reserveCost(cost) {
    if (!cost || !validCounter(cost.rowsRead) || !validCounter(cost.rowsWritten) ||
        typeof cost.basis !== 'string' || !cost.basis.trim()) {
      throw policyError('d1-query-cost-bound-invalid');
    }
    if (budget.maxRowsRead === null || budget.maxRowsWritten === null) {
      throw policyError('d1-query-cost-budget-unconfigured');
    }
    const nextRead = reservedRowsRead + cost.rowsRead;
    const nextWrite = reservedRowsWritten + cost.rowsWritten;
    if (!Number.isSafeInteger(nextRead) || !Number.isSafeInteger(nextWrite) ||
        nextRead > budget.maxRowsRead || nextWrite > budget.maxRowsWritten) {
      throw policyError('d1-query-cost-budget-exhausted');
    }
    reservedRowsRead = nextRead;
    reservedRowsWritten = nextWrite;
    if (cost.queryId) recordQueryReservation(cost);
  }

  function setCostBudget(nextBudget) {
    if (!nextBudget || !validCounter(nextBudget.maxRowsRead) || !validCounter(nextBudget.maxRowsWritten) ||
        reservedRowsRead > nextBudget.maxRowsRead || reservedRowsWritten > nextBudget.maxRowsWritten) {
      throw policyError('d1-query-cost-budget-invalid');
    }
    budget = Object.freeze({
      maxRowsRead: nextBudget.maxRowsRead,
      maxRowsWritten: nextBudget.maxRowsWritten
    });
  }

  function reservedCostSnapshot() {
    return Object.freeze({ rowsRead: reservedRowsRead, rowsWritten: reservedRowsWritten });
  }

  function recordResult(result, costBound = null) {
    queryCount += 1;
    const queryCost = costBound ? ensureQueryCost(costBound) : null;
    if (!costBound) queryCostSummaryIncomplete = true;
    if (queryCost) queryCost.calls += 1;
    const meta = result?.meta;
    if (!meta || !validCounter(meta.rows_read) || !validCounter(meta.rows_written)) {
      unknownMetadataCount += 1;
      if (queryCost) queryCost.unknownMetadataCount += 1;
      if (costBound) throw policyError('d1-query-usage-metadata-unknown');
      return snapshot();
    }

    const nextRowsRead = rowsRead + meta.rows_read;
    const nextRowsWritten = rowsWritten + meta.rows_written;
    if (!Number.isSafeInteger(nextRowsRead) || !Number.isSafeInteger(nextRowsWritten)) {
      unknownMetadataCount += 1;
      if (queryCost) queryCost.unknownMetadataCount += 1;
      if (costBound) throw policyError('d1-query-usage-metadata-unknown');
      return snapshot();
    }

    rowsRead = nextRowsRead;
    rowsWritten = nextRowsWritten;
    if (queryCost) {
      queryCost.actualRowsRead += meta.rows_read;
      queryCost.actualRowsWritten += meta.rows_written;
      queryCost.maxActualRowsRead = Math.max(queryCost.maxActualRowsRead, meta.rows_read);
      queryCost.maxActualRowsWritten = Math.max(queryCost.maxActualRowsWritten, meta.rows_written);
    }
    if (costBound && (meta.rows_read > costBound.rowsRead || meta.rows_written > costBound.rowsWritten)) {
      // Provider metadata is valid: retain the exact actual usage so the daily
      // governor can settle within the reservation, while this error still
      // stops further business work and records the under-bound query.
      if (queryCost) queryCost.overBoundCount += 1;
      throw policyError('d1-query-cost-bound-violated', [
        'query=' + (costBound.queryId ?? 'unidentified'),
        'read=' + meta.rows_read + '/' + costBound.rowsRead,
        'written=' + meta.rows_written + '/' + costBound.rowsWritten
      ].join(','));
    }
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
    if (value.status !== expectedStatus) recordUnknown();
    if (Array.isArray(value.queryCosts)) {
      for (const item of value.queryCosts) {
        if (!item || typeof item.queryId !== 'string' ||
            !/^[a-z0-9][a-z0-9-]{0,95}$/u.test(item.queryId) ||
            typeof item.phase !== 'string' || !/^[a-z0-9][a-z0-9-]{0,63}$/u.test(item.phase) ||
            typeof item.workUnitKind !== 'string' || !/^[a-z0-9][a-z0-9-]{0,63}$/u.test(item.workUnitKind) ||
            !['calls', 'reservedRowsRead', 'reservedRowsWritten', 'actualRowsRead',
              'actualRowsWritten', 'maxActualRowsRead', 'maxActualRowsWritten',
              'maxBoundRowsRead', 'maxBoundRowsWritten', 'unknownMetadataCount',
              'overBoundCount'].every(key => validCounter(item[key]))) {
          queryCostSummaryIncomplete = true;
          continue;
        }
        const key = [item.phase, item.workUnitKind, item.queryId].join('|');
        const current = queryCosts.get(key) ?? {
          queryId: item.queryId, phase: item.phase, workUnitKind: item.workUnitKind,
          calls: 0, reservedRowsRead: 0, reservedRowsWritten: 0,
          actualRowsRead: 0, actualRowsWritten: 0, maxActualRowsRead: 0,
          maxActualRowsWritten: 0, maxBoundRowsRead: 0, maxBoundRowsWritten: 0,
          unknownMetadataCount: 0, overBoundCount: 0
        };
        for (const keyName of ['calls', 'reservedRowsRead', 'reservedRowsWritten',
          'actualRowsRead', 'actualRowsWritten', 'unknownMetadataCount', 'overBoundCount']) {
          current[keyName] += item[keyName];
        }
        for (const keyName of ['maxActualRowsRead', 'maxActualRowsWritten',
          'maxBoundRowsRead', 'maxBoundRowsWritten']) {
          current[keyName] = Math.max(current[keyName], item[keyName]);
        }
        queryCosts.set(key, current);
      }
      if (value.queryCostSummaryIncomplete !== false ||
          !Number.isSafeInteger(value.queryCostCount) || value.queryCostCount < value.queryCosts.length ||
          value.queryCostCount > value.queryCosts.length ||
          (value.queryCount > 0 && value.queryCosts.length === 0)) queryCostSummaryIncomplete = true;
    } else if (value.queryCount > 0) {
      queryCostSummaryIncomplete = true;
    }
    return snapshot();
  }

  function snapshot({ includeQueryCosts = false } = {}) {
    const value = {
      version: VERSION, rowsRead, rowsWritten, queryCount, unknownMetadataCount,
      status: unknownMetadataCount === 0 ? 'complete' : 'unknown'
    };
    if (includeQueryCosts) Object.assign(value, queryCostSnapshot());
    return Object.freeze(value);
  }

  function reset() {
    rowsRead = 0;
    rowsWritten = 0;
    queryCount = 0;
    unknownMetadataCount = 0;
    queryCosts.clear();
    queryCostSummaryIncomplete = false;
    stepContext = { phase: 'unscoped', workUnitKind: 'none' };
    reservedRowsRead = 0;
    reservedRowsWritten = 0;
    budget = baseBudget;
    return snapshot();
  }

  return Object.freeze({
    recordResult, recordUnknown, addSnapshot, snapshot, reset, setContext, queryCostSnapshot,
    recordQueryReservation, reserveCost, setCostBudget, reservedCostSnapshot
  });
}

export function createD1QueryCatalogue(entries, { requireCostBounds = false } = {}) {
  if (!Array.isArray(entries) || entries.length === 0) {
    throw new TypeError('D1 query catalogue entries are required');
  }
  const byId = new Map();
  const bySql = new Map();
  for (const entry of entries) {
    if (!entry || typeof entry.id !== 'string' || !entry.id.trim() ||
        typeof entry.sql !== 'string' || !entry.sql.trim() ||
        typeof entry.validateBindings !== 'function' || byId.has(entry.id)) {
      throw new TypeError('D1 query catalogue entry is invalid or duplicated');
    }
    const costBound = entry.costBound ?? (requireCostBounds ? getD1QueryCostBound(entry.id) : null);
    if (requireCostBounds && (!costBound || !validCounter(costBound.rowsRead) ||
        !validCounter(costBound.rowsWritten) || typeof costBound.basis !== 'string' ||
        !costBound.basis.trim())) {
      throw new TypeError('D1 query cost bound is missing or invalid: ' + entry.id);
    }
    if (costBound?.basis === 'validated-catalogue-read-window' && !/\bLIMIT\b/i.test(entry.sql)) {
      throw new TypeError('D1 query cost bound requires a SQL LIMIT or explicit override: ' + entry.id);
    }
    const admittedCostBound = costBound ? Object.freeze({ ...costBound, queryId: entry.id }) : null;
    const admittedEntry = Object.freeze({
      id: entry.id,
      sql: entry.sql,
      validateBindings: entry.validateBindings,
      costBound: admittedCostBound
    });
    byId.set(entry.id, admittedEntry);
    const sqlEntries = bySql.get(entry.sql) ?? [];
    sqlEntries.push(admittedEntry);
    bySql.set(entry.sql, sqlEntries);
  }

  function validEntry(id, values) {
    const entry = byId.get(id);
    if (!entry) throw new Error('d1-query-not-admitted:' + String(id));
    if (!Array.isArray(values) || entry.validateBindings(values) !== true) {
      throw new Error('d1-query-bindings-not-admitted:' + id);
    }
    return entry;
  }

  function matchingSqlEntry(sql, values) {
    if (typeof sql !== 'string' || !Array.isArray(values)) {
      throw new Error('d1-sql-bindings-not-admitted');
    }
    const candidates = bySql.get(sql);
    if (!candidates) throw new Error('d1-sql-not-admitted');
    for (const entry of candidates) {
      try {
        if (entry.validateBindings(values) === true) return entry;
      } catch {
        // A validator must not make another same-SQL catalogue entry unusable.
      }
    }
    throw new Error('d1-sql-bindings-not-admitted');
  }

  return Object.freeze({
    admit(id, values) {
      return validEntry(id, values).sql;
    },
    cost(id, values) {
      return validEntry(id, values).costBound;
    },
    admitSql(sql, values) {
      return matchingSqlEntry(sql, values).sql;
    },
    costSql(sql, values) {
      return matchingSqlEntry(sql, values).costBound;
    },
    hasCostBounds: requireCostBounds
  });
}

export function createMeteredD1Database(db, meter, { queryCatalogue = null } = {}) {
  if (!db || typeof db.prepare !== 'function') {
    throw new TypeError('D1 database binding is required');
  }
  if (!meter || typeof meter.recordResult !== 'function' ||
      typeof meter.recordUnknown !== 'function' || typeof meter.snapshot !== 'function') {
    throw new TypeError('D1 usage meter is required');
  }

  const rawStatements = new WeakMap();
  const statementCosts = new WeakMap();
  const reserveCost = cost => {
    if (!cost) return;
    if (typeof meter.reserveCost !== 'function') throw new Error('d1-query-cost-budget-unavailable');
    meter.reserveCost(cost);
  };
  const isMeterPolicyError = error => ['d1-query-cost-bound-violated', 'd1-query-usage-metadata-unknown'].includes(error?.code);

  function wrapStatement(initialStatement, { alreadyBound = false, costBound = null } = {}) {
    let statement = initialStatement;
    const wrapped = {
      bind(...values) {
        if (alreadyBound) throw new Error('d1-admitted-statement-already-bound');
        statement = statement.bind(...values);
        rawStatements.set(wrapped, statement);
        return wrapped;
      },
      async all(...args) {
        try {
          const result = await statement.all(...args);
          meter.recordResult(result, costBound);
          return result;
        } catch (error) {
          if (!isMeterPolicyError(error)) meter.recordUnknown(1, costBound);
          throw error;
        }
      },
      async run(...args) {
        try {
          const result = await statement.run(...args);
          meter.recordResult(result, costBound);
          return result;
        } catch (error) {
          if (!isMeterPolicyError(error)) meter.recordUnknown(1, costBound);
          throw error;
        }
      },
      async first(columnName) {
        try {
          // Preserve D1's native one-row execution semantics. The provider
          // first() response omits row counters, so never infer usage from it.
          const row = await statement.first(columnName);
          meter.recordUnknown(1, costBound);
          return row;
        } catch (error) {
          meter.recordUnknown(1, costBound);
          throw error;
        }
      },
      async raw() {
        throw new Error('d1-operation-not-admitted:raw');
      }
    };
    rawStatements.set(wrapped, statement);
    if (costBound) statementCosts.set(wrapped, costBound);
    return wrapped;
  }

  const metered = {
    prepare(sql) {
      if (!queryCatalogue) return wrapStatement(db.prepare(sql));
      if (typeof queryCatalogue.admitSql !== 'function') {
        throw new Error('d1-query-catalogue-sql-admission-unavailable');
      }
      // Defer the provider prepare until the complete binding set is available.
      // This prevents ordinary prepare(sql).bind(...) calls from bypassing the
      // same pre-provider catalogue checks used by prepareAdmitted().
      const prepareBound = values => {
        const admittedSql = queryCatalogue.admitSql(sql, values);
        const costBound = typeof queryCatalogue.costSql === 'function' ? queryCatalogue.costSql(sql, values) : null;
        reserveCost(costBound);
        const statement = db.prepare(admittedSql);
        const bound = values.length > 0 ? statement.bind(...values) : statement;
        return wrapStatement(bound, { alreadyBound: true, costBound });
      };
      return {
        bind(...values) {
          return prepareBound(values);
        },
        async all(...args) {
          return prepareBound([]).all(...args);
        },
        async run(...args) {
          return prepareBound([]).run(...args);
        },
        async first(columnName) {
          return prepareBound([]).first(columnName);
        },
        async raw() {
          throw new Error('d1-operation-not-admitted:raw');
        }
      };
    },
    prepareAdmitted(queryId, ...values) {
      if (!queryCatalogue || typeof queryCatalogue.admit !== 'function') {
        throw new Error('d1-query-catalogue-unavailable');
      }
      const sql = queryCatalogue.admit(queryId, values);
      const costBound = typeof queryCatalogue.cost === 'function' ? queryCatalogue.cost(queryId, values) : null;
      reserveCost(costBound);
      const statement = db.prepare(sql).bind(...values);
      return wrapStatement(statement, { alreadyBound: true, costBound });
    },
    async batchAdmitted(specifications) {
      if (!queryCatalogue || typeof queryCatalogue.admit !== 'function') {
        throw new Error('d1-query-catalogue-unavailable');
      }
      if (!Array.isArray(specifications) || specifications.length === 0) {
        throw new TypeError('D1 admitted batch requires a non-empty statement list');
      }
      // Validate every member before preparing even the first provider statement.
      const admitted = specifications.map(specification => {
        if (!specification || typeof specification.queryId !== 'string' ||
            !Array.isArray(specification.values)) {
          throw new Error('d1-batch-member-not-admitted');
        }
        return {
          sql: queryCatalogue.admit(specification.queryId, specification.values),
          values: specification.values,
          costBound: typeof queryCatalogue.cost === 'function'
            ? queryCatalogue.cost(specification.queryId, specification.values)
            : null
        };
      });
      const presentCosts = admitted.map(entry => entry.costBound).filter(Boolean);
      if (presentCosts.length > 0) {
        reserveCost({
          rowsRead: presentCosts.reduce((sum, cost) => sum + cost.rowsRead, 0),
          rowsWritten: presentCosts.reduce((sum, cost) => sum + cost.rowsWritten, 0),
          basis: 'admitted-batch-sum'
        });
        if (typeof meter.recordQueryReservation !== 'function') {
          throw new Error('d1-query-cost-ledger-unavailable');
        }
        presentCosts.forEach(cost => meter.recordQueryReservation(cost));
      }
      const statements = admitted.map(({ sql, values, costBound }) =>
        wrapStatement(db.prepare(sql).bind(...values), { alreadyBound: true, costBound }));
      return metered.batch(statements);
    },
    async batch(statements) {
      if (typeof db.batch !== 'function') {
        throw new TypeError('D1 database batch() is unavailable');
      }
      if (!Array.isArray(statements)) {
        throw new TypeError('D1 batch requires a statement array');
      }
      if (queryCatalogue && statements.some(statement => !rawStatements.has(statement))) {
        throw new Error('d1-batch-statement-not-admitted');
      }
      const raw = statements.map(statement => rawStatements.get(statement) ?? statement);
      try {
        const results = await db.batch(raw);
        if (!Array.isArray(results)) {
          for (const statement of statements) {
            meter.recordUnknown(1, statementCosts.get(statement) ?? null);
          }
          return results;
        }
        let policyError = null;
        for (let index = 0; index < results.length; index += 1) {
          try {
            meter.recordResult(results[index], statementCosts.get(statements[index]) ?? null);
          } catch (error) {
            if (isMeterPolicyError(error)) policyError ??= error;
            else throw error;
          }
        }
        if (results.length < statements.length) {
          for (let index = results.length; index < statements.length; index += 1) {
            meter.recordUnknown(1, statementCosts.get(statements[index]) ?? null);
          }
        }
        if (policyError) throw policyError;
        return results;
      } catch (error) {
        if (!isMeterPolicyError(error)) {
          for (const statement of statements) {
            meter.recordUnknown(1, statementCosts.get(statement) ?? null);
          }
        }
        throw error;
      }
    },
    async exec() {
      throw new Error('d1-operation-not-admitted:exec');
    },
    withSession() {
      throw new Error('d1-operation-not-admitted:withSession');
    }
  };

  return Object.freeze(metered);
}
