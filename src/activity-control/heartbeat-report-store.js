function rows(sql, statement, ...bindings) {
  return Array.from(sql.exec(statement, ...bindings));
}

function one(sql, statement, ...bindings) {
  return rows(sql, statement, ...bindings)[0] ?? null;
}

function required(value, field, max = 256) {
  if (typeof value !== 'string' || value.length < 1 || value.length > max ||
      value.trim() !== value || /[\\u0000-\\u001f]/u.test(value)) {
    throw new Error('invalid-heartbeat-report-' + field);
  }
  return value;
}

function timestamp(value, field) {
  if (typeof value !== 'string' || !Number.isFinite(Date.parse(value)) ||
      new Date(Date.parse(value)).toISOString() !== value) {
    throw new Error('invalid-heartbeat-report-' + field);
  }
  return value;
}

function clone(value) {
  return structuredClone(value);
}

/**
 * Dedicated non-authorising heartbeat report persistence.
 *
 * This store intentionally owns only report payloads and their source
 * timestamps. It does not create heartbeat leases, jobs, public-action
 * permissions, AI allowances, or Workflow authority.
 */
export class HeartbeatReportStore {
  constructor(storage) {
    if (!storage?.sql || typeof storage.sql.exec !== 'function' ||
        typeof storage.transactionSync !== 'function') {
      throw new Error('sqlite-durable-object-storage-required');
    }
    this.storage = storage;
    this.sql = storage.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS rusty_activity_heartbeat_reports (heartbeat_id TEXT PRIMARY KEY, started_at TEXT NOT NULL, updated_at TEXT NOT NULL, payload_json TEXT NOT NULL)');
    this.sql.exec('CREATE INDEX IF NOT EXISTS idx_activity_heartbeat_reports_started_id ON rusty_activity_heartbeat_reports(started_at DESC,heartbeat_id DESC)');
  }

  decode(row) {
    if (!row) return null;
    let payload;
    try { payload = JSON.parse(row.payload_json); }
    catch { throw new Error('heartbeat-report-payload-corrupt'); }
    if (!payload || typeof payload !== 'object' || Array.isArray(payload) ||
        payload.heartbeatId !== row.heartbeat_id ||
        payload.startedAt !== row.started_at ||
        payload.updatedAt !== row.updated_at) {
      throw new Error('heartbeat-report-row-payload-mismatch');
    }
    return payload;
  }

  get(heartbeatId) {
    const id = required(heartbeatId, 'heartbeat-id', 200);
    return this.decode(one(this.sql,
      'SELECT heartbeat_id,started_at,updated_at,payload_json FROM rusty_activity_heartbeat_reports WHERE heartbeat_id=?',
      id));
  }

  save(report) {
    if (!report || typeof report !== 'object' || Array.isArray(report)) {
      throw new Error('invalid-heartbeat-report');
    }
    const heartbeatId = required(report.heartbeatId, 'heartbeat-id', 200);
    const startedAt = timestamp(report.startedAt, 'started-at');
    const updatedAt = timestamp(report.updatedAt, 'updated-at');
    const value = clone(report);
    const payloadJson = JSON.stringify(value);
    if (typeof payloadJson !== 'string') throw new Error('invalid-heartbeat-report-json');
    const saved = this.storage.transactionSync(() => {
      this.sql.exec(
        'INSERT INTO rusty_activity_heartbeat_reports(heartbeat_id,started_at,updated_at,payload_json) VALUES(?,?,?,?) ON CONFLICT(heartbeat_id) DO UPDATE SET updated_at=excluded.updated_at,payload_json=excluded.payload_json',
        heartbeatId, startedAt, updatedAt, payloadJson);
      const row = one(this.sql,
        'SELECT heartbeat_id,started_at,updated_at,payload_json FROM rusty_activity_heartbeat_reports WHERE heartbeat_id=?',
        heartbeatId);
      const decoded = this.decode(row);
      if (!decoded || JSON.stringify(decoded) !== payloadJson) {
        throw new Error('heartbeat-report-save-not-confirmed');
      }
      return decoded;
    });
    return { saved: true, report: clone(saved) };
  }

  list(limit = 100) {
    if (!Number.isSafeInteger(limit) || limit < 1 || limit > 2000) {
      throw new Error('invalid-heartbeat-report-limit');
    }
    return rows(this.sql,
      'SELECT heartbeat_id,started_at,updated_at,payload_json FROM rusty_activity_heartbeat_reports ORDER BY started_at DESC,heartbeat_id DESC LIMIT ?',
      limit).map(row => this.decode(row));
  }
}
