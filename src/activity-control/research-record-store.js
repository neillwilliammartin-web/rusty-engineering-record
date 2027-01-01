function rows(sql, statement, ...bindings) {
  return Array.from(sql.exec(statement, ...bindings));
}
function one(sql, statement, ...bindings) {
  return rows(sql, statement, ...bindings)[0] ?? null;
}
function required(value, field, max = 256) {
  if (typeof value !== 'string' || !value.length || value.length > max ||
      value.trim() !== value || /[\u0000-\u001f]/u.test(value)) {
    throw new Error('invalid-research-record-' + field);
  }
  return value;
}
function timestamp(value, field) {
  if (typeof value !== 'string' || !Number.isFinite(Date.parse(value)) ||
      new Date(Date.parse(value)).toISOString() !== value) {
    throw new Error('invalid-research-record-' + field);
  }
  return value;
}
function affected(result) {
  return Number(result?.rowsWritten ?? result?.meta?.changes ?? result?.changes ?? 0);
}
const HISTORY_KINDS = Object.freeze([
  'joined-discussion','joined-conversation','muted-discussion','discussion-candidate'
]);

/**
 * Independent research-record storage with D1-equivalent mutation generations.
 * Import mode suppresses mutation triggers only inside a caller-owned atomic
 * transaction and restores the exact source generation snapshot before commit.
 */
export class ResearchRecordStore {
  constructor(storage) {
    if (!storage?.sql || typeof storage.sql.exec !== 'function' ||
        typeof storage.transactionSync !== 'function') {
      throw new Error('sqlite-durable-object-storage-required');
    }
    this.storage = storage;
    this.sql = storage.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS rusty_activity_research_records (id TEXT PRIMARY KEY, kind TEXT NOT NULL, lane TEXT NOT NULL, subject_id TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL, payload_json TEXT NOT NULL)');
    this.sql.exec('CREATE INDEX IF NOT EXISTS idx_activity_research_kind_created_id ON rusty_activity_research_records(kind,created_at DESC,id DESC)');
    this.sql.exec('CREATE INDEX IF NOT EXISTS idx_activity_research_lane_created_id ON rusty_activity_research_records(lane,created_at DESC,id DESC)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS rusty_activity_research_import_mode (singleton INTEGER PRIMARY KEY CHECK(singleton=1), active INTEGER NOT NULL CHECK(active IN (0,1)))');
    this.sql.exec('INSERT OR IGNORE INTO rusty_activity_research_import_mode(singleton,active) VALUES(1,0)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS rusty_activity_research_history_generations (kind TEXT PRIMARY KEY, generation INTEGER NOT NULL CHECK(generation>=0))');
    for (const kind of HISTORY_KINDS) {
      this.sql.exec('INSERT OR IGNORE INTO rusty_activity_research_history_generations(kind,generation) VALUES(?,0)', kind);
    }
    this.sql.exec('CREATE TABLE IF NOT EXISTS rusty_activity_research_imports (fingerprint TEXT PRIMARY KEY, source_json TEXT NOT NULL, imported_at TEXT NOT NULL)');
    const guard = 'NOT EXISTS (SELECT 1 FROM rusty_activity_research_import_mode WHERE singleton=1 AND active=1)';
    this.sql.exec(`CREATE TRIGGER IF NOT EXISTS rusty_activity_research_generation_insert AFTER INSERT ON rusty_activity_research_records WHEN ${guard} AND NEW.kind IN ('joined-discussion','joined-conversation','muted-discussion','discussion-candidate') BEGIN INSERT INTO rusty_activity_research_history_generations(kind,generation) VALUES(NEW.kind,1) ON CONFLICT(kind) DO UPDATE SET generation=generation+1; END`);
    this.sql.exec(`CREATE TRIGGER IF NOT EXISTS rusty_activity_research_generation_update_same AFTER UPDATE ON rusty_activity_research_records WHEN ${guard} AND NEW.kind=OLD.kind AND NEW.kind IN ('joined-discussion','joined-conversation','muted-discussion','discussion-candidate') BEGIN INSERT INTO rusty_activity_research_history_generations(kind,generation) VALUES(NEW.kind,1) ON CONFLICT(kind) DO UPDATE SET generation=generation+1; END`);
    this.sql.exec(`CREATE TRIGGER IF NOT EXISTS rusty_activity_research_generation_update_kind AFTER UPDATE ON rusty_activity_research_records WHEN ${guard} AND NEW.kind IS NOT OLD.kind BEGIN INSERT INTO rusty_activity_research_history_generations(kind,generation) SELECT OLD.kind,1 WHERE OLD.kind IN ('joined-discussion','joined-conversation','muted-discussion','discussion-candidate') ON CONFLICT(kind) DO UPDATE SET generation=generation+1; INSERT INTO rusty_activity_research_history_generations(kind,generation) SELECT NEW.kind,1 WHERE NEW.kind IN ('joined-discussion','joined-conversation','muted-discussion','discussion-candidate') ON CONFLICT(kind) DO UPDATE SET generation=generation+1; END`);
    this.sql.exec(`CREATE TRIGGER IF NOT EXISTS rusty_activity_research_generation_delete AFTER DELETE ON rusty_activity_research_records WHEN ${guard} AND OLD.kind IN ('joined-discussion','joined-conversation','muted-discussion','discussion-candidate') BEGIN INSERT INTO rusty_activity_research_history_generations(kind,generation) VALUES(OLD.kind,1) ON CONFLICT(kind) DO UPDATE SET generation=generation+1; END`);
  }

  decode(row) {
    if (!row) return null;
    let payload;
    try { payload = JSON.parse(row.payload_json); } catch { throw new Error('research-record-payload-corrupt'); }
    if (!payload || Array.isArray(payload) || typeof payload !== 'object' ||
        (payload.id !== undefined && payload.id !== row.id) ||
        (payload.kind !== undefined && payload.kind !== row.kind) ||
        (payload.createdAt !== undefined && payload.createdAt !== row.created_at) ||
        (payload.updatedAt !== undefined && payload.updatedAt !== row.updated_at)) {
      throw new Error('research-record-row-payload-mismatch');
    }
    return payload;
  }

  get(id) {
    return this.decode(one(this.sql,'SELECT id,kind,lane,subject_id,created_at,updated_at,payload_json FROM rusty_activity_research_records WHERE id=?',required(id,'id',200)));
  }

  list({ kind, lane, limit = 2000 } = {}) {
    if (!Number.isSafeInteger(limit) || limit < 1 || limit > 2000) throw new Error('invalid-research-record-limit');
    if (kind !== undefined) required(kind,'kind',80);
    if (lane !== undefined) required(lane,'lane',80);
    const where = kind !== undefined && lane !== undefined ? 'WHERE kind=? AND lane=?' :
      kind !== undefined ? 'WHERE kind=?' : lane !== undefined ? 'WHERE lane=?' : '';
    const bindings = kind !== undefined && lane !== undefined ? [kind,lane,limit] :
      kind !== undefined ? [kind,limit] : lane !== undefined ? [lane,limit] : [limit];
    return rows(this.sql,`SELECT id,kind,lane,subject_id,created_at,updated_at,payload_json FROM rusty_activity_research_records ${where} ORDER BY created_at DESC,id DESC LIMIT ?`,...bindings).map(row=>this.decode(row));
  }

  save(record, { updatedAt } = {}) {
    if (!record || typeof record !== 'object' || Array.isArray(record)) throw new Error('invalid-research-record');
    const id=required(record.id,'id',200), kind=required(record.kind,'kind',80);
    const lane=required(record.lane ?? 'owner_other','lane',80);
    const subjectId=record.subjectId == null ? null : required(record.subjectId,'subject-id',200);
    const createdAt=timestamp(record.createdAt,'created-at');
    const changedAt=timestamp(updatedAt ?? record.updatedAt ?? createdAt,'updated-at');
    const payload={...record,updatedAt:changedAt};
    const payloadJson=JSON.stringify(payload);
    if (payloadJson.length>65_536) throw new Error('research-record-too-large');
    this.storage.transactionSync(()=>{
      this.sql.exec('INSERT INTO rusty_activity_research_records(id,kind,lane,subject_id,created_at,updated_at,payload_json) VALUES(?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET kind=excluded.kind,lane=excluded.lane,subject_id=excluded.subject_id,updated_at=excluded.updated_at,payload_json=excluded.payload_json',
        id,kind,lane,subjectId,createdAt,changedAt,payloadJson);
    });
    return this.get(id);
  }

  seed(record) {
    if (!record || typeof record !== 'object' || Array.isArray(record)) throw new Error('invalid-research-record');
    const id=required(record.id,'id',200), kind=required(record.kind,'kind',80);
    const lane=required(record.lane ?? 'owner_other','lane',80);
    const subjectId=record.subjectId == null ? null : required(record.subjectId,'subject-id',200);
    const createdAt=timestamp(record.createdAt,'created-at');
    const updatedAt=timestamp(record.updatedAt ?? record.createdAt,'updated-at');
    const payload={...record};
    const payloadJson=JSON.stringify(payload);
    const expected={id,kind,lane,subject_id:subjectId,created_at:createdAt,updated_at:updatedAt,payload_json:payloadJson};
    return this.storage.transactionSync(()=>{
      this.sql.exec('INSERT OR IGNORE INTO rusty_activity_research_records(id,kind,lane,subject_id,created_at,updated_at,payload_json) VALUES(?,?,?,?,?,?,?)',
        id,kind,lane,subjectId,createdAt,updatedAt,payloadJson);
      const row=one(this.sql,'SELECT id,kind,lane,subject_id,created_at,updated_at,payload_json FROM rusty_activity_research_records WHERE id=?',id);
      if (!row || Object.keys(expected).some(key=>row[key]!==expected[key])) throw new Error('research-record-seed-conflict');
      return this.decode(row);
    });
  }

  delete(id) {
    const key=required(id,'id',200);
    return this.storage.transactionSync(()=>affected(this.sql.exec('DELETE FROM rusty_activity_research_records WHERE id=?',key))===1);
  }

  getGeneration(kind) {
    const key=required(kind,'generation-kind',100);
    const row=one(this.sql,'SELECT generation FROM rusty_activity_research_history_generations WHERE kind=?',key);
    return row ? Number(row.generation) : null;
  }

  snapshotGenerations() {
    return Object.fromEntries(rows(this.sql,'SELECT kind,generation FROM rusty_activity_research_history_generations ORDER BY kind').map(row=>[row.kind,Number(row.generation)]));
  }

  /** Import all research rows + exact source generations in one transaction. */
  importSnapshot({ records, generations, fingerprint }) {
    if (!Array.isArray(records) || !generations || typeof generations!=='object' ||
        Array.isArray(generations) || typeof fingerprint!=='string' || !/^[a-f0-9]{64}$/u.test(fingerprint)) {
      throw new Error('invalid-research-record-import-snapshot');
    }
    // Reject duplicate source identities before validating or normalizing any
    // individual row, so malformed duplicate rows cannot hide the identity conflict.
    const sourceIds = new Set();
    for (const record of records) {
      if (!record || typeof record !== 'object' || Array.isArray(record) ||
          typeof record.id !== 'string' || !record.id.length) {
        throw new Error('invalid-research-record-import-row');
      }
      if (sourceIds.has(record.id)) throw new Error('duplicate-research-record-import-id');
      sourceIds.add(record.id);
    }
    const normalized=records.map(record=>{
      if (!record || typeof record!=='object' || Array.isArray(record)) throw new Error('invalid-research-record-import-row');
      const id=required(record.id,'id',200),kind=required(record.kind,'kind',80);
      const lane=required(record.lane,'lane',80);
      const subjectId=record.subject_id==null?null:required(record.subject_id,'subject-id',200);
      const createdAt=timestamp(record.created_at,'created-at');
      const updatedAt=timestamp(record.updated_at,'updated-at');
      if (typeof record.payload_json!=='string' || record.payload_json.length>65_536) throw new Error('invalid-research-record-import-payload');
      let payload;
      try { payload=JSON.parse(record.payload_json); } catch { throw new Error('invalid-research-record-import-payload'); }
      if (!payload || typeof payload!=='object' || Array.isArray(payload)) throw new Error('invalid-research-record-import-payload');
      return {id,kind,lane,subjectId,createdAt,updatedAt,payloadJson:record.payload_json};
    });
        const identities=new Set();
    for (const row of normalized) {
      if (identities.has(row.id)) throw new Error('duplicate-research-record-import-id');
      identities.add(row.id);
    }
    for (const kind of HISTORY_KINDS) if (!Number.isSafeInteger(generations[kind]) || generations[kind]<0) {
      throw new Error('invalid-research-record-import-generation');
    }
    if (Object.keys(generations).some(kind=>!HISTORY_KINDS.includes(kind))) throw new Error('unknown-research-record-import-generation');
    const digestRows=normalized.map(({id,kind,lane,subjectId,createdAt,updatedAt,payloadJson})=>[id,kind,lane,subjectId,createdAt,updatedAt,payloadJson]);
    const sourceJson=JSON.stringify({fingerprint,records:digestRows,generations});
    return this.storage.transactionSync(()=>{
      const existing=one(this.sql,'SELECT fingerprint,source_json FROM rusty_activity_research_imports WHERE fingerprint=?',fingerprint);
      if (existing) {
        if (existing.source_json!==sourceJson) throw new Error('research-record-import-fingerprint-conflict');
        const actualRows=rows(this.sql,'SELECT id,kind,lane,subject_id,created_at,updated_at,payload_json FROM rusty_activity_research_records ORDER BY id');
        if (actualRows.length!==normalized.length) throw new Error('research-record-import-replay-row-count-mismatch');
        for (const row of normalized) {
          const saved=one(this.sql,'SELECT id,kind,lane,subject_id,created_at,updated_at,payload_json FROM rusty_activity_research_records WHERE id=?',row.id);
          if (!saved || saved.id!==row.id || saved.kind!==row.kind || saved.lane!==row.lane || saved.subject_id!==row.subjectId || saved.created_at!==row.createdAt || saved.updated_at!==row.updatedAt || saved.payload_json!==row.payloadJson) throw new Error('research-record-import-replay-tamper');
        }
        const actual=this.snapshotGenerations();
        for (const kind of HISTORY_KINDS) if (actual[kind]!==generations[kind]) throw new Error('research-record-import-replay-generation-tamper');
        return {status:'already-imported',fingerprint};
      }
      const targetCount=Number(one(this.sql,'SELECT COUNT(*) AS count FROM rusty_activity_research_records')?.count ?? 0);
      if (targetCount!==0) throw new Error('research-record-import-target-not-empty');
      this.sql.exec('INSERT INTO rusty_activity_research_imports(fingerprint,source_json,imported_at) VALUES(?,?,?)',fingerprint,sourceJson,new Date().toISOString());
      this.sql.exec('UPDATE rusty_activity_research_import_mode SET active=1 WHERE singleton=1');
      for (const row of normalized) this.sql.exec('INSERT OR IGNORE INTO rusty_activity_research_records(id,kind,lane,subject_id,created_at,updated_at,payload_json) VALUES(?,?,?,?,?,?,?)',row.id,row.kind,row.lane,row.subjectId,row.createdAt,row.updatedAt,row.payloadJson);
      const importedRows=rows(this.sql,'SELECT id,kind,lane,subject_id,created_at,updated_at,payload_json FROM rusty_activity_research_records ORDER BY id');
      if (importedRows.length!==normalized.length) throw new Error('research-record-import-row-count-mismatch');
      for (const row of normalized) {
        const saved=one(this.sql,'SELECT id,kind,lane,subject_id,created_at,updated_at,payload_json FROM rusty_activity_research_records WHERE id=?',row.id);
        if (!saved || saved.id!==row.id || saved.kind!==row.kind || saved.lane!==row.lane || saved.subject_id!==row.subjectId || saved.created_at!==row.createdAt || saved.updated_at!==row.updatedAt || saved.payload_json!==row.payloadJson) throw new Error('research-record-import-row-conflict');
      }
      for (const kind of HISTORY_KINDS) this.sql.exec('INSERT INTO rusty_activity_research_history_generations(kind,generation) VALUES(?,?) ON CONFLICT(kind) DO UPDATE SET generation=excluded.generation',kind,generations[kind]);
      this.sql.exec('UPDATE rusty_activity_research_import_mode SET active=0 WHERE singleton=1');
      const actual=this.snapshotGenerations();
      for (const kind of HISTORY_KINDS) if (actual[kind]!==generations[kind]) throw new Error('research-record-import-generation-mismatch');
      return {status:'imported',fingerprint,recordCount:normalized.length,generations:actual};
    });
  }
}
