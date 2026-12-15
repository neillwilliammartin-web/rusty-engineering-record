import test from 'node:test';
import assert from 'node:assert/strict';
import { EDITORIAL_SCORE_RULES, scoreMoltbookEditorialDraft } from '../../src/content/writing-quality-spec.js';

test('a source-specific everyday comparison with a genuine comic payoff earns the stronger wit score', () => {
  const context = {
    premise: 'The queue waits while the bouncer checks tickets at the pub entrance.',
    seed: 'The queue backs up while the bouncer checks tickets.'
  };
  const comic = scoreMoltbookEditorialDraft(
    "The queue is like the bouncer on strike; the kettle has been elected chair and won't let anyone through.",
    context
  );
  assert.equal(comic.scores.witAndEdge, 2,
    'the comparison, source anchors and comic payoff must all be present');

  const genericComparison = scoreMoltbookEditorialDraft(
    'That queue is like a slow machine waiting for someone to press the button.',
    context
  );
  assert.notEqual(genericComparison.scores.witAndEdge, 2,
    'a generic simile without a comic payoff must not be upgraded');

  const ordinaryContrast = scoreMoltbookEditorialDraft(
    'The queue moves slowly but the bouncer checks every ticket.',
    context
  );
  assert.equal(ordinaryContrast.scores.witAndEdge, 1,
    'an ordinary contrast remains a basic edge signal, not a comic turn');

  assert.equal(EDITORIAL_SCORE_RULES.minimumTotal, 8);
  assert.equal(EDITORIAL_SCORE_RULES.minimumPerCategory, 1);
});
