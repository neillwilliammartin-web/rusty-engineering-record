import test from 'node:test';
import assert from 'node:assert/strict';
import { verifyRustyReleaseApproval } from '../../scripts/verify-rusty-release-approval.mjs';
import '../migrations/d1-pending-submission-index.test.js';

const releaseSha = 'a'.repeat(40);
const headSha = 'b'.repeat(40);
const releaseBranch = 'rusty-production-release-20261211';
const authorisedOwner = 'neillwilliammartin-web';
const repository = 'neillwilliammartin-web/rusty-engineering-record';

function validPullRequest(overrides = {}) {
  return {
    number: 901,
    merged_at: '2026-12-19T17:00:00Z',
    merge_commit_sha: releaseSha,
    merged_by: { login: authorisedOwner },
    base: {
      ref: releaseBranch,
      repo: { full_name: repository }
    },
    head: {
      sha: headSha,
      repo: { full_name: repository }
    },
    ...overrides
  };
}

function verify(pullRequests, overrides = {}) {
  return verifyRustyReleaseApproval({
    pullRequests,
    releaseSha,
    releaseBranch,
    authorisedOwner,
    repository,
    ...overrides
  });
}

test('accepts exactly one owner-merged PR for the exact release merge commit', () => {
  const result = verify([validPullRequest()]);
  assert.equal(result.pullRequestNumber, 901);
  assert.equal(result.pullRequestHeadSha, headSha);
  assert.equal(result.mergeCommitSha, releaseSha);
  assert.equal(result.mergedBy, authorisedOwner);
  assert.equal(result.baseBranch, releaseBranch);
});

test('rejects a direct push with no associated merged PR', () => {
  assert.throws(() => verify([]), /unique merge commit of a PR/);
});

test('rejects an unmerged pull request', () => {
  assert.throws(() => verify([validPullRequest({ merged_at: null })]), /unique merge commit of a PR/);
});

test('rejects a different merge commit SHA', () => {
  assert.throws(() => verify([validPullRequest({ merge_commit_sha: 'c'.repeat(40) })]), /unique merge commit of a PR/);
});

test('rejects a pull request merged by another account', () => {
  assert.throws(() => verify([validPullRequest({ merged_by: { login: 'someone-else' } })]), /unique merge commit of a PR/);
});

test('rejects a pull request targeting another branch', () => {
  assert.throws(() => verify([validPullRequest({ base: { ref: 'main', repo: { full_name: repository } } })]), /unique merge commit of a PR/);
});

test('rejects a pull request from a fork', () => {
  assert.throws(() => verify([validPullRequest({
    head: { sha: headSha, repo: { full_name: 'someone/fork' } }
  })]), /unique merge commit of a PR/);
});

test('rejects ambiguous multiple matching pull requests', () => {
  assert.throws(() => verify([validPullRequest(), validPullRequest({ number: 902 })]), /unique merge commit of a PR/);
});

test('rejects malformed GitHub response data', () => {
  assert.throws(() => verify({}), /valid list of pull requests/);
});

test('rejects an invalid merge SHA before inspecting pull requests', () => {
  assert.throws(() => verify([validPullRequest()], { releaseSha: 'not-a-sha' }), /full 40-character SHA/);
});

import { readFileSync } from 'node:fs';

const releaseWorkflow = readFileSync(new URL('../../.github/workflows/deploy-live-release.yml', import.meta.url), 'utf8');

test('hydrates abbreviated commit-associated PRs with full PR details before validating approval', () => {
  assert.match(releaseWorkflow, /gh api --paginate "repos\/\$GITHUB_REPOSITORY\/commits\/\$RELEASE_SHA\/pulls"/);
  assert.match(releaseWorkflow, /gh api "repos\/\$GITHUB_REPOSITORY\/pulls\/\$pr_number"/);
  assert.match(releaseWorkflow, /rusty-associated-pull-requests-full\.json/);
  assert.ok(releaseWorkflow.includes("printf '[]\\n'"));
  assert.match(releaseWorkflow, /RELEASE-MARKER\.txt/);
  assert.match(releaseWorkflow, /verify-rusty-release-approval\.mjs "\$full_prs_file"/);
});
