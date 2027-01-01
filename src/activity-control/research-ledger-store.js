function rows(sql, statement, ...bindings) {
  return Array.from(sql.exec(statement, ...bindings));
}

function one(sql, statement, ...bindings) {
  return rows(sql, statement, ...bindings)[0] ?? null;
}

function requiredString(value, field, max = 256) {
  if (typeof value !== 'string' || value.length < 1 || value.length > max ||
      value.trim() !== value || /[\u0000-\u001f]/u.test(value)) {
    throw new Error('invalid-research-ledger-' + field);
  }
  return value;
}

function timestamp(value, field) {
  if (typeof value !== 'string' || !Number.isFinite(Date.parse(value)) ||
      new Date(Date.parse(value)).toISOString() !== value) {
    throw new Error('invalid-research-ledger-' + field);
  }
  return value;
}

function validateStateJson(value) {
  if (typeof value !== 'string' || value.length > 65_536) {
    throw new Error('invalid-research-ledger-state-json');
  }
  let parsed;
  try { parsed = JSON.parse(value); } catch { throw new Error('invalid-research-ledger-state-json'); }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('invalid-research-ledger-state-shape');
  }
  return value;
}

function sameRow(left, right, keys) {
  return keys.every(key => left[key] === right[key]);
}

function changed(result) {
  return Number(result?.rowsWritten ?? result?.meta?.changes ?? result?.changes ?? 0);
}

/**
 * Durable, D1-shape-compatible research ledger storage.
 *
 * This store preserves research scheduling and scan state independently of
 * the UTC activity-day seed. It does not create public-action or AI authority.
 */
export class ResearchLedgerStore {
  constructor(storage) {
    if (!storage?.sql || typeof storage.sql.exec !== 'function' ||
        typeof storage.transactionSync !== 'function') {
      throw new Error('sqlite-durable-object-storage-required');
    }
    this.storage = storage;
    this.sql = storage.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS rusty_activity_research_schedules (name TEXT PRIMARY KEY, next_at TEXT NOT NULL)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS rusty_activity_learning_records (id TEXT PRIMARY KEY, post_id TEXT NOT NULL UNIQUE, observed_at TEXT NOT NULL, score REAL NOT NULL, payload_json TEXT NOT NULL)');
    this.sql.exec("CREATE TABLE IF NOT EXISTS rusty_activity_research_scan_cursors (cursor_id TEXT PRIMARY KEY, scan_type TEXT NOT NULL, version INTEGER NOT NULL DEFAULT 0 CHECK(version >= 0), status TEXT NOT NULL CHECK(status IN ('scanning','complete','deferred')), claim_token TEXT, claim_expires_at TEXT, state_json TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL)");
    this.sql.exec('CREATE TABLE IF NOT EXISTS rusty_activity_research_history_generations (kind TEXT PRIMARY KEY, generation INTEGER NOT NULL CHECK(generation >= 0))');
    for (const kind of ['joined-discussion','joined-conversation','muted-discussion','discussion-candidate']) {
      this.sql.exec('INSERT OR IGNORE INTO rusty_activity_research_history_generations(kind,generation) VALUES(?,0)', kind);
    }
  }

  getSchedule(name) {
    const key = requiredString(name, 'schedule-name', 200);
    const row = one(this.sql, 'SELECT next_at FROM rusty_activity_research_schedules WHERE name=?', key);
    return row?.next_at ?? null;
  }

  setSchedule(name, nextAt) {
    const key = requiredString(name, 'schedule-name', 200);
    const dueAt = timestamp(nextAt, 'schedule-next-at');
    this.storage.transactionSync(() => {
      this.sql.exec('INSERT INTO rusty_activity_research_schedules(name,next_at) VALUES(?,?) ON CONFLICT(name) DO UPDATE SET next_at=excluded.next_at', key, dueAt);
    });
    return dueAt;
  }

  seedSchedule(name, nextAt) {
    const key = requiredString(name, 'schedule-name', 200);
    const dueAt = timestamp(nextAt, 'schedule-next-at');
    return this.storage.transactionSync(() => {
      this.sql.exec('INSERT OR IGNORE INTO rusty_activity_research_schedules(name,next_at) VALUES(?,?)', key, dueAt);
      const saved = this.getSchedule(key);
      if (saved !== dueAt) throw new Error('research-ledger-schedule-conflict');
      return saved;
    });
  }

  getLearningRecord(id) {
    const key = requiredString(id, 'learning-id', 200);
    const row = one(this.sql, 'SELECT id,post_id,observed_at,score,payload_json FROM rusty_activity_learning_records WHERE id=?', key);
    if (!row) return null;
    let payload;
    try { payload = JSON.parse(row.payload_json); } catch { throw new Error('research-ledger-learning-payload-corrupt'); }
    if (!payload || payload.id !== row.id || payload.postId !== row.post_id ||
        payload.observedAt !== row.observed_at || payload.score !== Number(row.score)) {
      throw new Error('research-ledger-learning-row-mismatch');
    }
    return payload;
  }

  saveLearningRecord(record) {
    if (!record || typeof record !== 'object' || Array.isArray(record)) {
      throw new Error('invalid-research-ledger-learning-record');
    }
    const id = requiredString(record.id, 'learning-id', 200);
    const postId = requiredString(record.postId, 'learning-post-id', 200);
    const observedAt = timestamp(record.observedAt, 'learning-observed-at');
    if (!Number.isFinite(record.score)) throw new Error('invalid-research-ledger-learning-score');
    const payloadJson = JSON.stringify(record);
    if (payloadJson.length > 32_768) throw new Error('research-ledger-learning-record-too-large');
    const proposed = { id, post_id: postId, observed_at: observedAt, score: record.score, payload_json: payloadJson };
    return this.storage.transactionSync(() => {
      const existing = one(this.sql, 'SELECT id,post_id,observed_at,score,payload_json FROM rusty_activity_learning_records WHERE id=? OR post_id=? LIMIT 1', id, postId);
      if (existing) {
        if (!sameRow(existing, proposed, ['id','post_id','observed_at','score','payload_json'])) {
          throw new Error('research-ledger-learning-record-conflict');
        }
        return this.getLearningRecord(id);
      }
      this.sql.exec('INSERT INTO rusty_activity_learning_records(id,post_id,observed_at,score,payload_json) VALUES(?,?,?,?,?)', id, postId, observedAt, record.score, payloadJson);
      return structuredClone(record);
    });
  }

  listLearningRecords(limit = 500) {
    if (!Number.isSafeInteger(limit) || limit < 1 || limit > 2000) {
      throw new Error('invalid-research-ledger-learning-limit');
    }
    return rows(this.sql, 'SELECT id FROM rusty_activity_learning_records ORDER BY observed_at DESC,id DESC LIMIT ?', limit)
      .map(row => this.getLearningRecord(row.id));
  }

  getScanCursor(cursorId) {
    const key = requiredString(cursorId, 'cursor-id', 200);
    const row = one(this.sql, 'SELECT cursor_id,scan_type,version,status,claim_token,claim_expires_at,state_json,created_at,updated_at FROM rusty_activity_research_scan_cursors WHERE cursor_id=?', key);
    if (!row) return null;
    return {
      cursorId: row.cursor_id, scanType: row.scan_type, version: Number(row.version),
      status: row.status, claimToken: row.claim_token, claimExpiresAt: row.claim_expires_at,
      stateJson: row.state_json, createdAt: row.created_at, updatedAt: row.updated_at
    };
  }

  createScanCursor(cursor) {
    if (!cursor || typeof cursor !== 'object' || Array.isArray(cursor)) throw new Error('invalid-research-ledger-scan-cursor');
    const value = {
      cursorId: requiredString(cursor.cursorId, 'cursor-id', 200),
      scanType: requiredString(cursor.scanType, 'scan-type', 100),
      version: cursor.version,
      status: cursor.status,
      claimToken: cursor.claimToken ?? null,
      claimExpiresAt: cursor.claimExpiresAt ?? null,
      stateJson: validateStateJson(cursor.stateJson),
      createdAt: timestamp(cursor.createdAt, 'cursor-created-at'),
      updatedAt: timestamp(cursor.updatedAt, 'cursor-updated-at')
    };
    if (!Number.isSafeInteger(value.version) || value.version < 0 ||
        !['scanning','complete','deferred'].includes(value.status) ||
        ((value.claimToken === null) !== (value.claimExpiresAt === null))) {
      throw new Error('invalid-research-ledger-scan-cursor-fields');
    }
    if (value.claimToken !== null) requiredString(value.claimToken, 'claim-token', 200);
    if (value.claimExpiresAt !== null) timestamp(value.claimExpiresAt, 'claim-expiry');
    return this.storage.transactionSync(() => {
      this.sql.exec('INSERT OR IGNORE INTO rusty_activity_research_scan_cursors(cursor_id,scan_type,version,status,claim_token,claim_expires_at,state_json,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?)',
        value.cursorId,value.scanType,value.version,value.status,value.claimToken,value.claimExpiresAt,value.stateJson,value.createdAt,value.updatedAt);
      const saved = this.getScanCursor(value.cursorId);
      const expected = {
        cursor_id:value.cursorId,scan_type:value.scanType,version:value.version,status:value.status,
        claim_token:value.claimToken,claim_expires_at:value.claimExpiresAt,state_json:value.stateJson,
        created_at:value.createdAt,updated_at:value.updatedAt
      };
      const actual = {
        cursor_id:saved.cursorId,scan_type:saved.scanType,version:saved.version,status:saved.status,
        claim_token:saved.claimToken,claim_expires_at:saved.claimExpiresAt,state_json:saved.stateJson,
        created_at:saved.createdAt,updated_at:saved.updatedAt
      };
      if (!sameRow(actual, expected, Object.keys(expected))) throw new Error('research-ledger-scan-cursor-conflict');
      return saved;
    });
  }

  claimScanCursor({ cursorId, expectedVersion, claimToken, claimExpiresAt, now }) {
    const key = requiredString(cursorId, 'cursor-id', 200);
    const token = requiredString(claimToken, 'claim-token', 200);
    const at = timestamp(now, 'claim-now');
    const expiry = timestamp(claimExpiresAt, 'claim-expiry');
    if (!Number.isSafeInteger(expectedVersion) || expectedVersion < 0 || Date.parse(expiry) <= Date.parse(at)) {
      throw new Error('invalid-research-ledger-scan-claim');
    }
    return this.storage.transactionSync(() => {
      const result = this.sql.exec(
        'UPDATE rusty_activity_research_scan_cursors SET version=version+1,claim_token=?,claim_expires_at=?,updated_at=? WHERE cursor_id=? AND version=? AND (claim_token IS NULL OR claim_expires_at IS NULL OR claim_expires_at<=?)',
        token,expiry,at,key,expectedVersion,at
      );
      return changed(result) === 1 ? this.getScanCursor(key) : null;
    });
  }

  checkpointScanCursor({ cursorId, expectedVersion, claimToken, now, status, stateJson }) {
    const key = requiredString(cursorId, 'cursor-id', 200);
    const token = requiredString(claimToken, 'claim-token', 200);
    const at = timestamp(now, 'checkpoint-now');
    const nextState = validateStateJson(stateJson);
    if (!Number.isSafeInteger(expectedVersion) || expectedVersion < 1 ||
        !['scanning','deferred'].includes(status)) throw new Error('invalid-research-ledger-scan-checkpoint');
    return this.storage.transactionSync(() => {
      const result = this.sql.exec(
        'UPDATE rusty_activity_research_scan_cursors SET version=version+1,status=?,state_json=?,claim_token=NULL,claim_expires_at=NULL,updated_at=? WHERE cursor_id=? AND version=? AND claim_token=? AND claim_expires_at>?',
        status,nextState,at,key,expectedVersion,token,at
      );
      return changed(result) === 1 ? this.getScanCursor(key) : null;
    });
  }

  completeScanCursor({ cursorId, expectedVersion, claimToken, now, stateJson, generationKind, expectedGeneration }) {
    const key = requiredString(cursorId, 'cursor-id', 200);
    const token = requiredString(claimToken, 'claim-token', 200);
    const at = timestamp(now, 'complete-now');
    const nextState = validateStateJson(stateJson);
    const kind = requiredString(generationKind, 'generation-kind', 100);
    if (!Number.isSafeInteger(expectedVersion) || expectedVersion < 1 ||
        !Number.isSafeInteger(expectedGeneration) || expectedGeneration < 0) {
      throw new Error('invalid-research-ledger-scan-completion');
    }
    return this.storage.transactionSync(() => {
      const result = this.sql.exec(
        "UPDATE rusty_activity_research_scan_cursors SET version=version+1,status='complete',state_json=?,claim_token=NULL,claim_expires_at=NULL,updated_at=? WHERE cursor_id=? AND version=? AND claim_token=? AND claim_expires_at>? AND (SELECT generation FROM rusty_activity_research_history_generations WHERE kind=?)=?",
        nextState,at,key,expectedVersion,token,at,kind,expectedGeneration
      );
      return changed(result) === 1 ? this.getScanCursor(key) : null;
    });
  }

  getHistoryGeneration(kind) {
    const key = requiredString(kind, 'generation-kind', 100);
    const row = one(this.sql, 'SELECT generation FROM rusty_activity_research_history_generations WHERE kind=?', key);
    return row ? Number(row.generation) : null;
  }

  seedHistoryGeneration(kind, generation) {
    const key = requiredString(kind, 'generation-kind', 100);
    if (!Number.isSafeInteger(generation) || generation < 0) throw new Error('invalid-research-ledger-generation');
    return this.storage.transactionSync(() => {
      this.sql.exec('INSERT OR IGNORE INTO rusty_activity_research_history_generations(kind,generation) VALUES(?,?)', key,generation);
      const saved = this.getHistoryGeneration(key);
      if (saved !== generation) throw new Error('research-ledger-generation-conflict');
      return saved;
    });
  }

  advanceHistoryGeneration(kind, expectedGeneration) {
    const key = requiredString(kind, 'generation-kind', 100);
    if (!Number.isSafeInteger(expectedGeneration) || expectedGeneration < 0) throw new Error('invalid-research-ledger-generation');
    return this.storage.transactionSync(() => {
      const result = this.sql.exec('UPDATE rusty_activity_research_history_generations SET generation=generation+1 WHERE kind=? AND generation=?', key,expectedGeneration);
      return changed(result) === 1 ? expectedGeneration + 1 : null;
    });
  }
}
