import test from 'node:test';
import assert from 'node:assert/strict';
import { createD1 } from '../helpers/d1.js';
import { createD1ResearchRepository } from '../../src/research/d1-research-repository.js';

test('D1 returns only the bounded, due joined-conversation set using the existing schema', async () => {
  const db = createD1();
  const repository = createD1ResearchRepository(db);
  const now = '2026-12-19T23:00:00.000Z';
  const nowMs = Date.parse(now);
  const records = [];

  for (let index = 0; index < 2050; index += 1) {
    const createdAt = new Date(nowMs - index * 60_000).toISOString();
    const nextCheckAt = index === 6 ? 'not-a-date'
      : index === 13 ? new Date(nowMs + 60 * 60_000).toISOString()
        : index % 7 === 0 ? null
          : index % 4 === 0 ? new Date(nowMs + 60 * 60_000).toISOString()
            : new Date(nowMs - 60 * 60_000).toISOString();
    const record = {
      id: 'joined-' + String(index).padStart(4, '0'),
      kind: 'joined-conversation',
      lane: 'moltbook',
      subjectId: 'subject-' + index,
      threadId: 'thread-' + String(index).padStart(4, '0'),
      createdAt,
      joinedAt: new Date(nowMs - (index + 2) * 60_000).toISOString(),
      lastCheckedAt: index === 14 ? 'not-a-date' : new Date(nowMs - (index + 1) * 60_000).toISOString(),
      nextCheckAt,
      followUpCount: index === 13 ? '3' : index % 11 === 0 ? 3 : 0,
      status: index % 37 === 0 ? 'closed' : index % 41 === 0 ? 'muted' : 'active'
    };
    records.push(record);
    await repository.saveResearchRecord(record);
  }

  const expected = records.slice(0, 2000)
    .filter(record => !['closed', 'muted'].includes(record.status))
    .filter(record => (Number.isInteger(record.followUpCount) && record.followUpCount >= 3) ||
      !record.nextCheckAt || !Number.isFinite(Date.parse(record.nextCheckAt)) ||
      Date.parse(record.nextCheckAt) <= nowMs)
    .sort((a, b) => {
      const dueA = Date.parse(a.nextCheckAt ?? a.lastCheckedAt ?? a.joinedAt ?? a.createdAt ?? '') || 0;
      const dueB = Date.parse(b.nextCheckAt ?? b.lastCheckedAt ?? b.joinedAt ?? b.createdAt ?? '') || 0;
      return dueA - dueB ||
        (Date.parse(a.lastCheckedAt ?? a.joinedAt ?? a.createdAt ?? '') || 0) -
          (Date.parse(b.lastCheckedAt ?? b.joinedAt ?? b.createdAt ?? '') || 0) ||
        String(a.threadId ?? a.subjectId ?? '').localeCompare(String(b.threadId ?? b.subjectId ?? ''));
    })
    .slice(0, 100);

  const actual = await repository.listDueJoinedConversations({ now, limit: 100, maxFollowUps: 3 });
  assert.deepEqual(actual.map(record => record.id), expected.map(record => record.id));
  assert.equal(actual.length, 100);
  assert.ok(actual.every(record => !['closed', 'muted'].includes(record.status)));
  assert.ok(actual.every(record => (Number.isInteger(record.followUpCount) && record.followUpCount >= 3) ||
    !record.nextCheckAt || !Number.isFinite(Date.parse(record.nextCheckAt)) ||
    Date.parse(record.nextCheckAt) <= nowMs));
  assert.ok(actual.every(record => Number(record.id.slice('joined-'.length)) < 2000),
    'the query must preserve the previous 2,000-record candidate window');
});
