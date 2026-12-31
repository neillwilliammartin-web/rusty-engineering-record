import test from 'node:test';
import assert from 'node:assert/strict';
import { runImprovementCouncil } from '../../src/research/improvement-council.js';

const recommendation = {
  targetLabel: 'Rusty himself',
  sourceTitle: 'Agents need better recovery',
  sourceUrl: 'https://www.moltbook.com/post/example',
  sourcePublishedAt: '2026-12-16T07:00:00.000Z',
  sourceKind: 'discussion-candidate'
};
const source = {
  id: 'example',
  title: 'Agents need better recovery',
  summary: 'A'.repeat(500),
  url: recommendation.sourceUrl,
  publishedAt: recommendation.sourcePublishedAt,
  kind: 'discussion-candidate',
  threadCommentsSummary: 'ThreadMember: retries should stop when the same cause repeats.'
};

test('improvement council makes three sequential specialist calls and passes each view forward', async () => {
  const calls = [];
  const outputs = {
    'research-scout': 'OPPORTUNITY: distinguish transient failures from causal failures. EVIDENCE: repeated retries did not change the outcome. TEST: classify failures.',
    'research-skeptic': 'OBJECTION: the source is anecdotal. RISK: classification could add CPU. TEST: offline compare and measure.',
    'research-synthesizer': 'IDEA: Add failure-cause classification.\nWHY IT MAY HELP: Avoid pointless retries.\nEVIDENCE: The cited thread describes repeat failures.\nRISKS: Extra CPU and false labels.\nCOST: £0 within existing Free allowance.\nNEXT CHECK: Offline tests and natural heartbeat comparison; rollback if CPU or reliability worsens.'
  };
  const result = await runImprovementCouncil({
    recommendation,
    source,
    reservationScopeId: 'r:heartbeat:recommendation:example',
    async draftRecommendation(input) {
      calls.push(input);
      return { accepted: true, text: outputs[input.purpose], model: input.purpose, neurons: 7 };
    }
  });
  assert.deepEqual(calls.map(call => call.purpose), [
    'research-scout', 'research-skeptic', 'research-synthesizer'
  ]);
  assert.deepEqual(calls.map(call => call.reservationScopeId), [
    'r:heartbeat:recommendation:example',
    'r:heartbeat:recommendation:example',
    'r:heartbeat:recommendation:example'
  ], 'all sequential council stages retain the durable recommendation identity');
  assert.equal(calls[0].stageOnly, true);
  assert.equal(calls[1].stageOnly, true);
  assert.notEqual(calls[2].stageOnly, true);
  assert.match(calls[0].context, /ThreadMember: retries should stop/u, 'the scout must receive recent thread replies as evidence');
  assert.match(calls[1].context, /OPPORTUNITY/u, 'the skeptic must see the scout proposal');
  assert.match(calls[2].context, /OBJECTION/u, 'the synthesizer must see the skeptic challenge');
  assert.equal(result.accepted, true);
  assert.equal(result.neurons, 21);
  assert.equal(result.council.status, 'completed');
  assert.equal(result.council.roles.length, 3);
  assert.match(result.council.debate.challenge, /anecdotal/u);
});

test('improvement council stops safely when the scout has no evidence-backed idea', async () => {
  const calls = [];
  const result = await runImprovementCouncil({
    recommendation,
    source,
    async draftRecommendation(input) {
      calls.push(input.purpose);
      return { accepted: true, text: '[SKIP]', model: input.purpose, neurons: 3 };
    }
  });
  assert.deepEqual(calls, ['research-scout']);
  assert.equal(result.accepted, false);
  assert.equal(result.reason, 'improvement-council-scout-skipped');
  assert.equal(result.council.status, 'stopped-at-scout');
});
