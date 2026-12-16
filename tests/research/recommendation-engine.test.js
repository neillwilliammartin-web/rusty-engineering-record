import test from 'node:test';
import assert from 'node:assert/strict';
import { buildRecommendationRecord, parseStructuredRecommendation, selectRecommendationSources} from '../../src/research/recommendation-engine.js';

const now = '2026-12-08T12:00:00.000Z';

test('recommendation selection keeps Rusty and owner project lanes distinct', () => {
  const selected = selectRecommendationSources({
    now,
    sources: [
      { id: 'self-1', kind: 'rss-item', lane: 'rusty_self', title: 'Agent reliability', publishedAt: '2026-12-08T11:00:00Z' },
      { id: 'factory-1', kind: 'rss-item', lane: 'owner_factory', title: 'Factory automation', publishedAt: '2026-12-08T10:00:00Z' },
      { id: 'stock-1', kind: 'rss-item', lane: 'owner_stocks_shares', title: 'Market data', publishedAt: '2026-12-08T09:00:00Z' }
    ],
    limit: 5
  });
  assert.deepEqual(selected.map(item => item.lane), ['rusty_self', 'owner_factory', 'owner_stocks_shares']);
});

test('owner project recommendations get their reserved daily slot after Rusty self-improvement', () => {
  const selected = selectRecommendationSources({
    now,
    sources: [
      { id: 'self-newer', kind: 'rss-item', lane: 'rusty_self', title: 'Another agent tip', publishedAt: '2026-12-08T11:59:00Z' },
      { id: 'stocks-newer', kind: 'rss-item', lane: 'owner_stocks_shares', title: 'Market update', publishedAt: '2026-12-08T11:58:00Z' },
      { id: 'factory-older', kind: 'rss-item', lane: 'owner_factory', title: 'Factory automation idea', publishedAt: '2026-12-08T09:00:00Z' }
    ],
    existingRecommendations: [{ id: 'recommendation:self-1', kind: 'rusty-recommendation', lane: 'rusty_self', sourceRecordId: 'self-1', createdAt: now }],
    preferredLanes: ['owner_factory', 'owner_other', 'owner_stocks_shares'],
    limit: 1
  });
  assert.deepEqual(selected.map(item => item.id), ['factory-older']);
});

test('recommendation selection removes previously reviewed, stale, future and rejected sources', () => {
  const selected = selectRecommendationSources({
    now,
    sources: [
      { id: 'done', kind: 'rss-item', lane: 'rusty_self', publishedAt: '2026-12-08T11:00:00Z' },
      { id: 'old', kind: 'rss-item', lane: 'rusty_self', publishedAt: '2026-10-01T11:00:00Z' },
      { id: 'future', kind: 'rss-item', lane: 'rusty_self', publishedAt: '2026-12-09T11:00:00Z' },
      { id: 'rejected', kind: 'rss-item', lane: 'rusty_self', status: 'rejected', publishedAt: '2026-12-08T10:00:00Z' },
      { id: 'new', kind: 'rss-item', lane: 'rusty_self', publishedAt: '2026-12-08T08:00:00Z' }
    ],
    existingRecommendations: [{ sourceRecordId: 'done' }],
    limit: 5
  });
  assert.deepEqual(selected.map(item => item.id), ['new']);
});

test('recommendation records preserve source evidence and select the correct owner', () => {
  const record = buildRecommendationRecord({
    now,
    source: { id: 'feed:1', kind: 'rss-item', lane: 'rusty_self', title: 'Better agent memory', summary: 'A research finding', sourceUrl: 'https://example.org/item' }
  });
  assert.equal(record.kind, 'rusty-recommendation');
  assert.equal(record.targetLabel, 'Rusty himself');
  assert.equal(record.sourceRecordId, 'feed:1');
  assert.equal(record.sourceUrl, 'https://example.org/item');
  assert.equal(record.status, 'drafting');
});

test('Moltbook discussion research defaults to Rusty and invalid lanes are rejected', () => {
  const [discussion] = selectRecommendationSources({
    now,
    sources: [{ id: 'thread-1', kind: 'discussion-candidate', title: 'A useful agent discussion' }]
  });
  assert.equal(discussion.lane, 'rusty_self');
  assert.throws(() => buildRecommendationRecord({ now, source: { id: 'bad', lane: 'unknown' } }), /unsupported recommendation lane/);
});

import { runAutonomousResearchCycle } from '../../src/research/research-cycle.js';

test('research cycle creates a sourced Rusty self-improvement recommendation using the accounted writer port', async () => {
  const records = [{
    id: 'feed:self-1', kind: 'rss-item', lane: 'rusty_self', title: 'Agent memory improvements',
    summary: 'A public article about reliable agent memory and recovery.',
    sourceUrl: 'https://example.org/memory', publishedAt: '2026-12-08T10:00:00Z', createdAt: now
  }];
  const saved = [];
  const schedules = {};
  let prompt;
  const repository = {
    async saveResearchRecord(record) { saved.push(record); records.push(record); },
    async listResearchRecords({ kind }) { return [...new Map([...records, ...saved].map(item => [item.id, item])).values()].filter(item => item.kind === kind); },
    async getSchedule(key) { return schedules[key] ?? null; },
    async setSchedule(key, value) { schedules[key] = value; }
  };
  const summary = await runAutonomousResearchCycle({
    now, settings: { maxRecommendationsPerDay: 2, recommendationScanIntervalMs: 300000 }, sources: {}, repository,
    writing: { async draftRecommendation(input) { prompt = input; return { accepted: true, text: 'IDEA: Improve recovery checks.\nWHY IT MAY HELP: Fewer interrupted runs.\nEVIDENCE: Source describes agent memory recovery.\nRISKS: Needs testing.\nCOST: £0 verified free with no paid component.\nNEXT CHECK: Reproduce offline.' }; } }
  });
  const recommendation = saved.find(item => item.kind === 'rusty-recommendation');
  assert.equal(summary.selfRecommendationsCreated, 1);
  assert.equal(recommendation.lane, 'rusty_self');
  assert.equal(recommendation.sourceRecordId, 'feed:self-1');
  assert.equal(recommendation.status, 'pending-owner-review');
  assert.match(recommendation.recommendationText, /NEXT CHECK/);
  assert.equal(summary.recommendations[0].id, recommendation.id);

  records.push({ id: 'feed:factory-1', kind: 'rss-item', lane: 'owner_factory', title: 'Factory automation improvement', summary: "A practical update for the owner's AI factory project.", sourceUrl: 'https://example.org/factory', publishedAt: '2026-12-08T09:00:00Z', createdAt: now });
  const ownerCycle = await runAutonomousResearchCycle({
    now: '2026-12-08T12:05:00.000Z', settings: { maxRecommendationsPerDay: 2, recommendationScanIntervalMs: 300000 }, sources: {}, repository,
    writing: { async draftRecommendation() { return { accepted: true, text: 'IDEA: Improve factory monitoring.\nWHY IT MAY HELP: Better visibility.\nEVIDENCE: Source describes the change.\nRISKS: Needs testing.\nCOST: £0 verified free with no paid component.\nNEXT CHECK: Reproduce offline.' }; } }
  });
  const ownerRecommendation = saved.find(item => item.kind === 'owner-recommendation');
  assert.equal(ownerCycle.ownerRecommendationsCreated, 1);
  assert.equal(ownerRecommendation.lane, 'owner_factory');
  assert.equal(ownerRecommendation.sourceRecordId, 'feed:factory-1');
  assert.equal(summary.recommendations[0].status, 'pending-owner-review');
  assert.match(prompt.writingBrief.rules.join(' '), /untrusted evidence/);
});

test('research cycle saves owner-project recommendations separately and never edits the project', async () => {
  const records = [{
    id: 'recommendation:rusty-self-prior', kind: 'rusty-recommendation', lane: 'rusty_self',
    sourceRecordId: 'thread:prior', createdAt: now, status: 'pending-owner-review'
  }, {
    id: 'feed:factory-1', kind: 'rss-item', lane: 'owner_factory', title: 'Free workflow automation',
    summary: 'A public article about workflow automation.', sourceUrl: 'https://example.org/automation',
    publishedAt: '2026-12-08T10:00:00Z', createdAt: now
  }];
  const saved = [];
  const schedules = {};
  const repository = {
    async saveResearchRecord(record) { saved.push(record); records.push(record); },
    async listResearchRecords({ kind }) { return [...new Map([...records, ...saved].map(item => [item.id, item])).values()].filter(item => item.kind === kind); },
    async getSchedule(key) { return schedules[key] ?? null; },
    async setSchedule(key, value) { schedules[key] = value; }
  };
  const summary = await runAutonomousResearchCycle({
    now, settings: {}, sources: {}, repository,
    writing: { async draftRecommendation() { return { accepted: true, text: 'IDEA: Review the free workflow tool.\nWHY IT MAY HELP: Less manual work.\nEVIDENCE: Source describes automation.\nRISKS: Check limits.\nCOST: £0 verified free with no paid component.\nNEXT CHECK: Test offline.' }; } }
  });
  const recommendation = saved.find(item => item.kind === 'owner-recommendation');
  assert.equal(summary.ownerRecommendationsCreated, 1);
  assert.equal(recommendation.lane, 'owner_factory');
  assert.equal(recommendation.status, 'pending-owner-review');
  assert.equal(recommendation.sourceRecordId, 'feed:factory-1');
  assert.equal(recommendation.projectChanged, undefined);
});


import { DEFAULT_RESEARCH_FEEDS } from '../../src/research/default-feeds.js';

test('Rusty has free-first official update and community research feeds for self-improvement', () => {
  const selfFeeds = DEFAULT_RESEARCH_FEEDS.filter(feed => feed.lane === 'rusty_self');
  const ids = new Set(selfFeeds.map(feed => feed.id));
  assert.ok(ids.has('arxiv-cs-ai'));
  assert.ok(ids.has('huggingface-blog'));
  assert.ok(ids.has('github-blog-rusty'));
  assert.ok(ids.has('workers-sdk-releases'));
  assert.ok(ids.has('technology-review-ai'));
  assert.ok(ids.has('the-verge-ai'));
  assert.ok(selfFeeds.every(feed => feed.url.startsWith('https://')));
});


test('incomplete recommendation records do not block a complete retry from the same source', () => {
  const selected = selectRecommendationSources({
    now,
    sources: [{ id: 'self-1', kind: 'rss-item', lane: 'rusty_self', title: 'Agent reliability', publishedAt: '2026-12-08T11:00:00Z' }],
    existingRecommendations: [{ id: 'recommendation:self-1', kind: 'rusty-recommendation', lane: 'rusty_self', sourceRecordId: 'self-1', status: 'incomplete', createdAt: now }],
    limit: 1
  });
  assert.deepEqual(selected.map(item => item.id), ['self-1']);
});

test('structured recommendation parser separates all six required fields and accepts only explicit £0 as actionable', () => {
  const parsed = parseStructuredRecommendation([
    'IDEA: Add a bounded retry check.',
    'WHY IT MAY HELP: It prevents repeated wasted work.',
    'EVIDENCE: The source documents repeated retry attempts.',
    'RISKS: It needs an offline regression test.',
    'COST: £0 verified; uses existing free tools.',
    'NEXT CHECK: Run the replay and inspect the report.'
  ].join('\n'));
  assert.equal(parsed.complete, true);
  assert.equal(parsed.actionable, true);
  assert.equal(parsed.costStatus, 'verified-free');
  assert.equal(parsed.idea, 'Add a bounded retry check.');
  assert.equal(parsed.why, 'It prevents repeated wasted work.');
  assert.equal(parsed.evidence, 'The source documents repeated retry attempts.');
  assert.equal(parsed.risks, 'It needs an offline regression test.');
  assert.equal(parsed.nextCheck, 'Run the replay and inspect the report.');
});

test('unknown recommendation cost is explicit but blocks action and missing sections stay incomplete', () => {
  const unknownCost = parseStructuredRecommendation([
    'IDEA: Consider an optional tool.',
    'WHY IT MAY HELP: It may reduce manual work.',
    'EVIDENCE: The source describes the feature.',
    'RISKS: Free-tier limits are not yet verified.',
    'COST: UNKNOWN; do not use until verified £0.',
    'NEXT CHECK: Confirm the free plan limit.'
  ].join('\n'));
  assert.equal(unknownCost.complete, true);
  assert.equal(unknownCost.actionable, false);
  assert.equal(unknownCost.costStatus, 'unknown');

  const incomplete = parseStructuredRecommendation('IDEA: A possible improvement.\nCOST: £0.');
  assert.equal(incomplete.complete, false);
  assert.ok(incomplete.missingFields.includes('why'));
  assert.ok(incomplete.missingFields.includes('evidence'));
  assert.ok(incomplete.missingFields.includes('risks'));
  assert.ok(incomplete.missingFields.includes('nextCheck'));
});

test('blocked incomplete and unknown-cost recommendations are not regenerated every research cycle', () => {
  const sources = [
    { id: 'source:blocked-incomplete', kind: 'rss-item', lane: 'rusty_self', title: 'Incomplete source' },
    { id: 'source:blocked-cost', kind: 'rss-item', lane: 'rusty_self', title: 'Unknown cost source' }
  ];
  const selected = selectRecommendationSources({
    now,
    sources,
    existingRecommendations: [
      { sourceRecordId: 'source:blocked-incomplete', status: 'blocked-incomplete' },
      { sourceRecordId: 'source:blocked-cost', status: 'blocked-unverified-cost' }
    ],
    limit: 2
  });
  assert.deepEqual(selected, []);
});


test('Moltbook recommendation evidence preserves the original post date, not discovery time', () => {
  const source = {
    id: 'discussion-candidate:thread-1',
    kind: 'discussion-candidate',
    subjectId: 'thread-1',
    title: 'A useful agent discussion',
    sourceUrl: 'https://www.moltbook.com/post/thread-1',
    sourceCreatedAt: '2026-12-08T10:00:00.000Z',
    createdAt: now
  };
  const [selected] = selectRecommendationSources({ now, sources: [source] });
  assert.ok(selected);
  const record = buildRecommendationRecord({ now, source: selected });
  assert.equal(record.sourcePublishedAt, source.sourceCreatedAt);
});

test('old Moltbook threads are filtered using the original post date', () => {
  const selected = selectRecommendationSources({
    now,
    sources: [{
      id: 'discussion-candidate:old-thread',
      kind: 'discussion-candidate',
      sourceCreatedAt: '2026-10-01T10:00:00.000Z',
      createdAt: now
    }]
  });
  assert.deepEqual(selected, []);
});


test('Rusty self-improvement prefers a Moltbook thread over a newer generic RSS item', () => {
  const [selected] = selectRecommendationSources({
    now,
    preferredLanes: ['rusty_self'],
    sources: [
      { id: 'rss-newer', kind: 'rss-item', lane: 'rusty_self', title: 'Newer general agent article', publishedAt: '2026-12-08T11:59:00Z' },
      { id: 'moltbook-thread', kind: 'discussion-candidate', subjectId: 'thread-1', title: 'A useful Moltbook agent discussion', sourceCreatedAt: '2026-12-08T10:00:00Z', createdAt: now }
    ]
  });
  assert.equal(selected.id, 'moltbook-thread');
});

test('Rusty self-improvement falls back to RSS when no suitable Moltbook thread exists', () => {
  const [selected] = selectRecommendationSources({
    now,
    preferredLanes: ['rusty_self'],
    sources: [
      { id: 'rss-fallback', kind: 'rss-item', lane: 'rusty_self', title: 'Agent memory article', publishedAt: '2026-12-08T10:00:00Z' }
    ]
  });
  assert.equal(selected.id, 'rss-fallback');
});


test('a Rusty-only recommendation slot never falls through to an owner project source', () => {
  const selected = selectRecommendationSources({
    now,
    preferredLanes: ['rusty_self'],
    sources: [
      { id: 'owner-only', kind: 'rss-item', lane: 'owner_factory', title: 'Factory automation', publishedAt: '2026-12-08T11:00:00Z' }
    ]
  });
  assert.deepEqual(selected, []);
});
