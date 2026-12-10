function assertDatabase3(db) {
  if (!db || typeof db.prepare !== "function") throw new TypeError("Cloudflare D1 binding is required");
}
__name(assertDatabase3, "assertDatabase");
function decode2(row) {
  if (!row) return null;
  try {
    return JSON.parse(row.payload_json);
  } catch {
    throw new Error("research-record-json-is-invalid");
  }
}
__name(decode2, "decode");
function createD1ResearchRepository(db, { clock = /* @__PURE__ */ __name(() => (/* @__PURE__ */ new Date()).toISOString(), "clock") } = {}) {
  assertDatabase3(db);
  const run = /* @__PURE__ */ __name((sql, ...values) => db.prepare(sql).bind(...values).run(), "run");
  const all = /* @__PURE__ */ __name(async (sql, ...values) => {
    const result = await db.prepare(sql).bind(...values).all();
    return result.results ?? [];
  }, "all");
  const first = /* @__PURE__ */ __name((sql, ...values) => db.prepare(sql).bind(...values).first(), "first");
  const recordCache = /* @__PURE__ */ new Map();
  const invalidateRecordCache = /* @__PURE__ */ __name(() => recordCache.clear(), "invalidateRecordCache");
  return Object.freeze({
    async saveResearchRecord(record) {
      if (!record?.id || !record?.kind || !record?.createdAt) throw new TypeError("research record id, kind and createdAt are required");
      const updatedAt = clock();
      await run("INSERT INTO rusty_research_records (id, kind, lane, subject_id, created_at, updated_at, payload_json) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET kind=excluded.kind, lane=excluded.lane, subject_id=excluded.subject_id, updated_at=excluded.updated_at, payload_json=excluded.payload_json", record.id, record.kind, record.lane ?? "owner_other", record.subjectId ?? null, record.createdAt, updatedAt, JSON.stringify({ ...record, updatedAt }));
      invalidateRecordCache();
      return { ...record, updatedAt };
    },
    async claimVoteDecision(record) {
      if (!record?.id || record.kind !== "vote-decision" || !record.subjectId || !record.createdAt || !["up", "down"].includes(record.direction) || !["post", "comment"].includes(record.targetType)) {
        throw new TypeError("valid vote decision record is required");
      }
      const updatedAt = clock();
      const result = await run(
        "INSERT INTO rusty_research_records (id, kind, lane, subject_id, created_at, updated_at, payload_json) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO NOTHING",
        record.id,
        "vote-decision",
        "moltbook",
        record.subjectId,
        record.createdAt,
        updatedAt,
        JSON.stringify({ ...record, status: "pending", updatedAt })
      );
      const claimed = (result?.meta?.changes ?? result?.changes ?? 0) === 1;
      if (claimed) invalidateRecordCache();
      return claimed;
    },
    async claimResearchRecord(id, expectedUpdatedAt, claimedRecord) {
      if (!id || !expectedUpdatedAt || claimedRecord?.id !== id || claimedRecord?.status !== "in_progress") {
        throw new TypeError("valid research task claim is required");
      }
      const updatedAt = clock();
      const result = await run(
        "UPDATE rusty_research_records SET updated_at = ?, payload_json = ? WHERE id = ? AND updated_at = ? AND kind = ? AND (json_extract(payload_json, '$.status') = 'queued' OR (json_extract(payload_json, '$.status') = 'in_progress' AND json_extract(payload_json, '$.claimExpiresAt') <= ?))",
        updatedAt,
        JSON.stringify({ ...claimedRecord, updatedAt }),
        id,
        expectedUpdatedAt,
        "research-task",
        claimedRecord.claimedAt
      );
      const changes = result?.meta?.changes ?? result?.changes ?? 0;
      if (changes === 1) invalidateRecordCache();
      return changes === 1 ? { ...claimedRecord, updatedAt } : null;
    },
    async updateClaimedResearchRecord(id, claimToken, updatedRecord) {
      if (!id || !claimToken || updatedRecord?.id !== id) throw new TypeError("valid claimed research task update is required");
      const updatedAt = clock();
      const result = await run(
        "UPDATE rusty_research_records SET updated_at = ?, payload_json = ? WHERE id = ? AND kind = ? AND json_extract(payload_json, '$.status') = 'in_progress' AND json_extract(payload_json, '$.claimToken') = ? AND json_extract(payload_json, '$.claimExpiresAt') > ?",
        updatedAt,
        JSON.stringify({ ...updatedRecord, updatedAt }),
        id,
        "research-task",
        claimToken,
        updatedRecord.updatedAt
      );
      const changes = result?.meta?.changes ?? result?.changes ?? 0;
      if (changes === 1) invalidateRecordCache();
      return changes === 1 ? { ...updatedRecord, updatedAt } : null;
    },
    async listResearchRecords({ kind, lane, limit = 500 } = {}) {
      const clauses = [];
      const values = [];
      if (kind) {
        clauses.push("kind = ?");
        values.push(kind);
      }
      if (lane) {
        clauses.push("lane = ?");
        values.push(lane);
      }
      const where = clauses.length ? " WHERE " + clauses.join(" AND ") : "";
      const bounded = Math.max(0, Math.min(2e3, Math.floor(limit)));
      if (bounded === 0) return [];
      const key = JSON.stringify([kind ?? null, lane ?? null]);
      let cached = recordCache.get(key);
      if (!cached || !cached.complete && cached.limit < bounded) {
        const fetchLimit = Math.max(bounded, cached?.limit ?? 0);
        const rows = await all("SELECT payload_json FROM rusty_research_records" + where + " ORDER BY created_at DESC, id DESC LIMIT ?", ...values, fetchLimit);
        const records = rows.map(decode2);
        cached = { records, limit: fetchLimit, complete: records.length < fetchLimit };
        recordCache.set(key, cached);
      }
      return cached.records.slice(0, bounded);
    },
    async saveLearningRecord(record) {
      if (!record?.id || !record?.postId || !record?.observedAt || !Number.isFinite(record.score)) throw new TypeError("learning record id, postId, observedAt and score are required");
      await run("INSERT INTO rusty_learning_records (id, post_id, observed_at, score, payload_json) VALUES (?, ?, ?, ?, ?)", record.id, record.postId, record.observedAt, record.score, JSON.stringify(record));
      return record;
    },
    async listLearningRecords({ limit = 500 } = {}) {
      const bounded = Math.max(0, Math.min(2e3, Math.floor(limit)));
      const rows = await all("SELECT payload_json FROM rusty_learning_records ORDER BY observed_at DESC, id DESC LIMIT ?", bounded);
      return rows.map(decode2);
    },
    async setSchedule(name, nextAt) {
      if (!name || !Number.isFinite(Date.parse(nextAt))) throw new TypeError("valid schedule name and nextAt are required");
      const value = new Date(nextAt).toISOString();
      await run("INSERT INTO rusty_research_schedules (name, next_at) VALUES (?, ?) ON CONFLICT(name) DO UPDATE SET next_at=excluded.next_at", name, value);
      return value;
    },
    async getSchedule(name) {
      const row = await first("SELECT next_at FROM rusty_research_schedules WHERE name = ? LIMIT 1", name);
      return row?.next_at ?? null;
    }
  });
}
__name(createD1ResearchRepository, "createD1ResearchRepository");