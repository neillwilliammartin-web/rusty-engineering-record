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
    async getResearchRecord(id) {
      if (typeof id !== 'string' || !id.trim()) throw new TypeError('research record id is required');
      const state = await readState(filePath);
      return copy(state.records.find(record => record.id === id.trim()) ?? null);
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
