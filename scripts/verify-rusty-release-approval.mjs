import { readFileSync } from 'node:fs';

function requireCondition(condition, message) {
  if (!condition) throw new Error(message);
}

export function verifyRustyReleaseApproval({
  pullRequests,
  releaseSha,
  releaseBranch,
  authorisedOwner,
  repository
}) {
  requireCondition(Array.isArray(pullRequests),
    'GitHub did not return a valid list of pull requests.');
  requireCondition(/^[a-f0-9]{40}$/.test(releaseSha ?? ''),
    'The release merge commit must be a full 40-character SHA.');
  for (const [field, value] of Object.entries({
    releaseBranch, authorisedOwner, repository
  })) {
    requireCondition(typeof value === 'string' && value.trim().length > 0,
      `The release approval check is missing ${field}.`);
  }

  const matches = pullRequests.filter(pr =>
    pr?.merged_at != null &&
    pr?.merge_commit_sha === releaseSha &&
    pr?.merged_by?.login === authorisedOwner &&
    pr?.base?.ref === releaseBranch &&
    pr?.base?.repo?.full_name === repository &&
    pr?.head?.repo?.full_name === repository &&
    Number.isSafeInteger(pr?.number) &&
    pr.number > 0 &&
    /^[a-f0-9]{40}$/.test(pr?.head?.sha ?? '')
  );

  requireCondition(matches.length === 1,
    'The push is not the unique merge commit of a PR merged by the authorised owner into the dedicated production branch.');

  const pr = matches[0];
  return {
    pullRequestNumber: pr.number,
    pullRequestHeadSha: pr.head.sha,
    mergeCommitSha: releaseSha,
    mergedBy: authorisedOwner,
    mergedAt: pr.merged_at,
    baseBranch: releaseBranch
  };
}

if (process.argv[1]?.endsWith('verify-rusty-release-approval.mjs')) {
  const [pullRequestsPath, releaseSha, releaseBranch, authorisedOwner, repository] = process.argv.slice(2);
  if (!pullRequestsPath || !releaseSha || !releaseBranch || !authorisedOwner || !repository) {
    throw new Error('Usage: node verify-rusty-release-approval.mjs <associated-prs.json> <merge-sha> <release-branch> <owner> <repository>');
  }
  const pullRequests = JSON.parse(readFileSync(pullRequestsPath, 'utf8'));
  const result = verifyRustyReleaseApproval({
    pullRequests, releaseSha, releaseBranch, authorisedOwner, repository
  });
  process.stdout.write(JSON.stringify(result) + '\n');
}
