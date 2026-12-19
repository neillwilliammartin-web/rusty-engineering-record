function assertDatabase(db) {
  if (!db || typeof db.prepare !== 'function') throw new TypeError('Cloudflare D1 binding is required');
}
function compareResearchRecords(a, b) {
  const createdAtA = String(a.createdAt ?? '');
  const createdAtB = String(b.createdAt ?? '');
  const createdAtOrder = createdAtB < createdAtA ? -1 : createdAtB > createdAtA ? 1 : 0;
  if (createdAtOrder !== 0) return createdAtOrder;
  const idA = String(a.id);
  const idB = String(b.id);
  return idB < idA ? -1 : idB > idA ? 1 : 0;
}

function decode(row) {
  if (!row) return null;
  try { return JSON.parse(row.payload_json); } catch { throw new Error('research-record-json-is-invalid'); }
}

export function createD1ResearchRepository(db, { clock = () => new Date().toISOString() } = {}) {
  assertDatabase(db);
  const run = (sql, ...values) => db.prepare(sql).bind(...values).run();
  const all = async (sql, ...values) => {
    const result = await db.prepare(sql).bind(...values).all();
    return result.results ?? [];
  };
  const first = (sql, ...values) => db.prepare(sql).bind(...values).first();
  const recordCache = new Map();
  const invalidateRecordCache = () => recordCache.clear();
  const updateRecordCache = (record) => {
    const storageLane = record.lane ?? 'owner_other';
    for (const [key, cached] of recordCache) {
      const kind = cached.kind;
      const lane = cached.lane;
      let previous = null;
      const records = [];
      for (const item of cached.records) {
        if (item.id === record.id) previous = item;
        else records.push(item);
      }
      const wasPresent = previous !== null;
      const matches = (!kind || record.kind === kind) && (!lane || storageLane === lane);
      const movedOlder = wasPresent &&
        String(record.createdAt ?? '') < String(previous.createdAt ?? '');
      if (matches) {
        const nextRecord = structuredClone(record);
        let low = 0;
        let high = records.length;
        while (low < high) {
          const middle = (low + high) >>> 1;
          if (compareResearchRecords(records[middle], nextRecord) <= 0) low = middle + 1;
          else high = middle;
        }
        records.splice(low, 0, nextRecord);
      }
      const overflowed = records.length > cached.limit;
      const bounded = records.slice(0, cached.limit);
      // An incomplete top-N view cannot know which unseen older row should
      // replace a cached row that leaves the filter or moves behind its cutoff.
      if (!cached.complete && wasPresent && (!matches || movedOlder)) {
        recordCache.delete(key);
        continue;
      }
      recordCache.set(key, { ...cached, complete: cached.complete && !overflowed, records: bounded });
    }
  };
  return Object.freeze({
    async listDueJoinedConversations({ now = new Date(), limit = 100, maxFollowUps = 3 } = {}) {
      const nowIso = new Date(now).toISOString();
      const boundedLimit = Math.max(0, Math.min(200, Math.floor(Number(limit) || 0)));
      const boundedFollowUps = Math.max(1, Math.min(20, Math.floor(Number(maxFollowUps) || 3)));
      if (boundedLimit === 0) return [];
      const rows = await all(
        `SELECT payload_json
         FROM rusty_research_records
         WHERE kind = 'joined-conversation'
           AND conversation_status NOT IN ('closed', 'muted')
           AND (follow_up_count >= ? OR (follow_up_count < ? AND (next_check_at IS NULL OR next_check_at <= ?)))
         ORDER BY CASE WHEN follow_up_count >= ? THEN 0 ELSE 1 END ASC,
                  COALESCE(next_check_at, json_extract(payload_json, '$.lastCheckedAt'), json_extract(payload_json, '$.joinedAt'), created_at) ASC,
                  COALESCE(json_extract(payload_json, '$.lastCheckedAt'), json_extract(payload_json, '$.joinedAt'), created_at) ASC,
                  COALESCE(json_extract(payload_json, '$.threadId'), json_extract(payload_json, '$.subjectId'), id) ASC
         LIMIT ?`,
        boundedFollowUps,
        boundedFollowUps,
        nowIso,
        boundedFollowUps,
        boundedLimit,
      );
      return rows.map((row) => {
        try { return JSON.parse(row.payload_json); } catch { return null; }
      }).filter(Boolean);
    },
    async saveResearchRecord(record) {
      if (!record?.id || !record?.kind || !record?.createdAt) throw new TypeError('research record id, kind and createdAt are required');
      const updatedAt = clock();
      const saved = { ...record, updatedAt };
      const conversationStatus = record.kind === 'joined-conversation' ? (record.status ?? 'active') : null;
      const nextCheckAt = record.kind === 'joined-conversation' ? (record.nextCheckAt ?? null) : null;
      const followUpCount = record.kind === 'joined-conversation' ? (Number.isInteger(record.followUpCount) ? record.followUpCount : 0) : 0;
      await run('INSERT INTO rusty_research_records (id, kind, lane, subject_id, created_at, updated_at, payload_json, conversation_status, next_check_at, follow_up_count) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET kind=excluded.kind, lane=excluded.lane, subject_id=excluded.subject_id, updated_at=excluded.updated_at, payload_json=excluded.payload_json, conversation_status=excluded.conversation_status, next_check_at=excluded.next_check_at, follow_up_count=excluded.follow_up_count', record.id, record.kind, record.lane ?? 'owner_other', record.subjectId ?? null, record.createdAt, updatedAt, JSON.stringify(saved), conversationStatus, nextCheckAt, followUpCount);
      // Keep already-loaded bounded research views coherent in memory. Clearing
      // every view after each save forces repeated D1 history reads inside one
      // research cycle; the cache already has isolate-local freshness limits.
      updateRecordCache(saved);
      return saved;
    },
    async claimVoteDecision(record) {
      if (!record?.id || record.kind !== 'vote-decision' || !record.subjectId ||
          !record.createdAt || !['up', 'down'].includes(record.direction) ||
          !['post', 'comment'].includes(record.targetType)) {
        throw new TypeError('valid vote decision record is required');
      }
      const updatedAt = clock();
      const saved = { ...record, status: 'pending', updatedAt };
      const result = await run(
        'INSERT INTO rusty_research_records (id, kind, lane, subject_id, created_at, updated_at, payload_json) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO NOTHING',
        record.id, 'vote-decision', 'moltbook', record.subjectId, record.createdAt,
        updatedAt, JSON.stringify(saved)
      );
      const claimed = (result?.meta?.changes ?? result?.changes ?? 0) === 1;
      if (claimed) updateRecordCache(saved);
      return claimed;
    },
    async claimResearchRecord(id, expectedUpdatedAt, claimedRecord) {
      if (!id || !expectedUpdatedAt || claimedRecord?.id !== id || claimedRecord?.status !== 'in_progress') {
        throw new TypeError('valid research task claim is required');
      }
      const updatedAt = clock();
      const result = await run(
        "UPDATE rusty_research_records SET updated_at = ?, payload_json = ? WHERE id = ? AND updated_at = ? AND kind = ? AND (json_extract(payload_json, '$.status') = 'queued' OR (json_extract(payload_json, '$.status') = 'in_progress' AND json_extract(payload_json, '$.claimExpiresAt') <= ?))",
        updatedAt, JSON.stringify({ ...claimedRecord, updatedAt }), id, expectedUpdatedAt, 'research-task', claimedRecord.claimedAt
      );
      const changes = result?.meta?.changes ?? result?.changes ?? 0;
      const saved = { ...claimedRecord, updatedAt };
      if (changes === 1) updateRecordCache(saved);
      return changes === 1 ? saved : null;
    },
    async updateClaimedResearchRecord(id, claimToken, updatedRecord) {
      if (!id || !claimToken || updatedRecord?.id !== id) throw new TypeError('valid claimed research task update is required');
      const updatedAt = clock();
      const result = await run(
        "UPDATE rusty_research_records SET updated_at = ?, payload_json = ? WHERE id = ? AND kind = ? AND json_extract(payload_json, '$.status') = 'in_progress' AND json_extract(payload_json, '$.claimToken') = ? AND json_extract(payload_json, '$.claimExpiresAt') > ?",
        updatedAt, JSON.stringify({ ...updatedRecord, updatedAt }), id, 'research-task', claimToken, updatedRecord.updatedAt
      );
      const changes = result?.meta?.changes ?? result?.changes ?? 0;
      const saved = { ...updatedRecord, updatedAt };
      if (changes === 1) updateRecordCache(saved);
      return changes === 1 ? saved : null;
    },
    async listResearchRecords({ kind, lane, limit = 500 } = {}) {
      const clauses = [];
      const values = [];
      if (kind) { clauses.push('kind = ?'); values.push(kind); }
      if (lane) { clauses.push('lane = ?'); values.push(lane); }
      const where = clauses.length ? ' WHERE ' + clauses.join(' AND ') : '';
      const bounded = Math.max(0, Math.min(2000, Math.floor(limit)));
      if (bounded === 0) return [];
      const key = JSON.stringify([kind ?? null, lane ?? null]);
      let cached = recordCache.get(key);
      if (!cached || (!cached.complete && cached.limit < bounded)) {
        const fetchLimit = Math.max(bounded, cached?.limit ?? 0);
        const rows = await all('SELECT payload_json FROM rusty_research_records' + where + ' ORDER BY created_at DESC, id DESC LIMIT ?', ...values, fetchLimit);
        const records = rows.map(decode);
        cached = {
        records, limit: fetchLimit, complete: records.length < fetchLimit,
        kind: kind ?? null, lane: lane ?? null
      };
        recordCache.set(key, cached);
      }
      return cached.records.slice(0, bounded);
    },
    async saveLearningRecord(record) {
      if (!record?.id || !record?.postId || !record?.observedAt || !Number.isFinite(record.score)) throw new TypeError('learning record id, postId, observedAt and score are required');
      await run('INSERT INTO rusty_learning_records (id, post_id, observed_at, score, payload_json) VALUES (?, ?, ?, ?, ?)', record.id, record.postId, record.observedAt, record.score, JSON.stringify(record));
      return record;
    },
    async listLearningRecords({ limit = 500 } = {}) {
      const bounded = Math.max(0, Math.min(2000, Math.floor(limit)));
      const rows = await all('SELECT payload_json FROM rusty_learning_records ORDER BY observed_at DESC, id DESC LIMIT ?', bounded);
      return rows.map(decode);
    },
    async setSchedule(name, nextAt) {
      if (!name || !Number.isFinite(Date.parse(nextAt))) throw new TypeError('valid schedule name and nextAt are required');
      const value = new Date(nextAt).toISOString();
      await run('INSERT INTO rusty_research_schedules (name, next_at) VALUES (?, ?) ON CONFLICT(name) DO UPDATE SET next_at=excluded.next_at', name, value);
      return value;
    },
    async getSchedule(name) {
      const row = await first('SELECT next_at FROM rusty_research_schedules WHERE name = ? LIMIT 1', name);
      return row?.next_at ?? null;
    },
  });
}
