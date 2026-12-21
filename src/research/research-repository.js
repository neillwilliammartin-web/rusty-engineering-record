import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
const VERSION = 1;
const empty = () => ({ version: VERSION, records: [], learning: [], schedules: {} });
const copy = value => structuredClone(value);
async function readState(path) {
  try {
    const data = JSON.parse(await readFile(path, 'utf8'));
    if (data.version !== VERSION || !Array.isArray(data.records) || !Array.isArray(data.learning) || !data.schedules) throw new Error('research-store-schema-invalid');
    return data;
  } catch (error) { if (error.code === 'ENOENT') return empty(); throw error; }
}
export function createJsonResearchRepository({ filePath, clock = () => new Date().toISOString() } = {}) {
  if (!filePath) throw new TypeError('filePath is required');
  let pending = Promise.resolve();
  const serial = fn => { const result = pending.then(fn); pending = result.catch(() => {}); return result; };
  const update = fn => serial(async () => {
    await mkdir(dirname(filePath), { recursive: true });
    const state = await readState(filePath);
    const result = await fn(state);
    const temp = join(dirname(filePath), '.research-' + Date.now() + '-' + process.pid + '.tmp');
    await writeFile(temp, JSON.stringify(state, null, 2) + '\n', { flag: 'w' });
    await rename(temp, filePath);
    return copy(result);
  });
  return Object.freeze({
    async listDueJoinedConversations({ now = new Date(), limit = 100, maxFollowUps = 3 } = {}) {
      const nowMs = new Date(now).getTime();
      const boundedLimit = Math.max(0, Math.min(200, Math.floor(Number(limit) || 0)));
      const boundedFollowUps = Math.max(1, Math.min(20, Math.floor(Number(maxFollowUps) || 3)));
      if (boundedLimit === 0) return [];
      const records = await this.listResearchRecords({ kind: 'joined-conversation', limit: 2000 });
      return records
        .filter((record) => {
          const status = String(record?.status ?? 'active').toLowerCase();
          const followUps = Number.isInteger(record?.followUpCount) ? record.followUpCount : 0;
          const nextCheckAt = record?.nextCheckAt ? Date.parse(record.nextCheckAt) : NaN;
          const due = !Number.isFinite(nextCheckAt) || nextCheckAt <= nowMs;
          return status !== 'closed' && status !== 'muted' && (followUps >= boundedFollowUps || due);
        })
        .sort((left, right) => {
          const leftMaxed = Number(left.followUpCount ?? 0) >= boundedFollowUps ? 0 : 1;
          const rightMaxed = Number(right.followUpCount ?? 0) >= boundedFollowUps ? 0 : 1;
          if (leftMaxed !== rightMaxed) return leftMaxed - rightMaxed;
          const leftDue = Date.parse(left.nextCheckAt ?? left.lastCheckedAt ?? left.joinedAt ?? left.createdAt ?? '') || 0;
          const rightDue = Date.parse(right.nextCheckAt ?? right.lastCheckedAt ?? right.joinedAt ?? right.createdAt ?? '') || 0;
          if (leftDue !== rightDue) return leftDue - rightDue;
          const leftChecked = Date.parse(left.lastCheckedAt ?? left.joinedAt ?? left.createdAt ?? '') || 0;
          const rightChecked = Date.parse(right.lastCheckedAt ?? right.joinedAt ?? right.createdAt ?? '') || 0;
          if (leftChecked !== rightChecked) return leftChecked - rightChecked;
          return String(left.threadId ?? left.subjectId ?? left.id ?? '').localeCompare(String(right.threadId ?? right.subjectId ?? right.id ?? ''));
        })
        .slice(0, boundedLimit);
    },
    async getResearchRecord(id) {
      if (typeof id !== 'string' || !id.trim() || id.length > 160 || /[\u0000-\u001f]/u.test(id)) {
        throw new TypeError('valid research record ID is required');
      }
      const state = await readState(filePath);
      const record = state.records.find(item => item.id === id);
      return record ? copy(record) : null;
    },
    async saveResearchRecord(record) {
      if (!record?.id || !record?.kind || !record?.createdAt) throw new TypeError('research record id, kind and createdAt are required');
      return update(state => { const i = state.records.findIndex(x => x.id === record.id); const saved = { ...record, updatedAt: clock() }; if (i < 0) state.records.push(saved); else state.records[i] = { ...state.records[i], ...saved }; return saved; });
    },
    async claimResearchRecord(id, expectedUpdatedAt, claimedRecord) {
      if (!id || !expectedUpdatedAt || claimedRecord?.id !== id || claimedRecord?.status !== 'in_progress') {
        throw new TypeError('valid research task claim is required');
      }
      return update(state => {
        const index = state.records.findIndex(record => record.id === id
          && record.kind === 'research-task' && record.updatedAt === expectedUpdatedAt
          && (record.status === 'queued'
            || (record.status === 'in_progress'
              && Number.isFinite(Date.parse(record.claimExpiresAt))
              && Date.parse(record.claimExpiresAt) <= Date.parse(claimedRecord.claimedAt))));
        if (index < 0) return null;
        const saved = { ...claimedRecord, updatedAt: clock() };
        state.records[index] = saved;
        return saved;
      });
    },
    async updateClaimedResearchRecord(id, claimToken, updatedRecord) {
      if (!id || !claimToken || updatedRecord?.id !== id) throw new TypeError('valid claimed research task update is required');
      return update(state => {
        const index = state.records.findIndex(record => record.id === id
          && record.kind === 'research-task' && record.status === 'in_progress'
          && record.claimToken === claimToken
          && Number.isFinite(Date.parse(record.claimExpiresAt))
          && Date.parse(record.claimExpiresAt) > Date.parse(updatedRecord.updatedAt));
        if (index < 0) return null;
        const saved = { ...updatedRecord, updatedAt: clock() };
        state.records[index] = saved;
        return saved;
      });
    },
    async getResearchRecord(id) {
      if (typeof id !== 'string' || !id.trim() || id.length > 160 || /[\\u0000-\\u001f]/u.test(id)) {
        throw new TypeError('valid research record ID is required');
      }
      const state = await readState(filePath);
      const record = state.records.find(item => item.id === id);
      return record ? copy(record) : null;
    },
    async listResearchRecords({ kind, lane, limit = 500 } = {}) {
      const state = await readState(filePath);
      return copy(state.records.filter(x => (!kind || x.kind === kind) && (!lane || x.lane === lane)).slice(-Math.max(0, Math.min(2000, limit))).reverse());
    },
    async saveLearningRecord(record) {
      if (!record?.id || !record?.postId || !record?.observedAt) throw new TypeError('learning record id, postId and observedAt are required');
      return update(state => { if (state.learning.some(x => x.id === record.id)) throw new Error('learning-record-already-exists'); state.learning.push(record); return record; });
    },
    async listLearningRecords({ limit = 500 } = {}) {
      const state = await readState(filePath);
      return copy(state.learning.slice(-Math.max(0, Math.min(2000, limit))).reverse());
    },
    async setSchedule(name, nextAt) {
      if (!name || !Number.isFinite(Date.parse(nextAt))) throw new TypeError('valid schedule name and nextAt are required');
      return update(state => { state.schedules[name] = new Date(nextAt).toISOString(); return state.schedules[name]; });
    },
    async getSchedule(name) { const state = await readState(filePath); return state.schedules[name] ?? null; },
    async health() { const state = await readState(filePath); return { ok: true, version: state.version, records: state.records.length, learningRecords: state.learning.length, schedules: Object.keys(state.schedules).length }; }
  });
}
