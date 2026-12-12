import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const sourceRoot = resolve(repositoryRoot, 'src');

function sourceFiles(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = resolve(directory, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return entry.isFile() && entry.name.endsWith('.js') ? [path] : [];
  });
}

function findRawWorkersAiCalls() {
  const callSites = [];
  for (const path of sourceFiles(sourceRoot)) {
    const source = readFileSync(path, 'utf8');
    const expression = /\b(?:ai|AI)\.run\s*\(/gu;
    for (const match of source.matchAll(expression)) {
      const line = source.slice(0, match.index).split('\n').length;
      callSites.push({
        file: relative(repositoryRoot, path).split(sep).join('/'),
        line
      });
    }
  }
  return callSites;
}

test('every Workers AI inference call remains behind a reservation-accounted gateway', () => {
  const callSites = findRawWorkersAiCalls();
  const counts = Object.fromEntries(
    [...callSites.reduce((map, call) => {
      map.set(call.file, (map.get(call.file) ?? 0) + 1);
      return map;
    }, new Map())].sort(([left], [right]) => left.localeCompare(right))
  );

  // These are the only provider invocation sites in the deployed source:
  // two inside the writing/accounting service and one inside the verification
  // solver. A new raw call in any other file fails this test.
  assert.deepEqual(counts, {
    'src/content/ai-writing-service.js': 2,
    'src/platform/moltbook-verification.js': 1
  });

  const writingService = readFileSync(resolve(sourceRoot, 'content/ai-writing-service.js'), 'utf8');
  assert.match(writingService, /export function createAccountedAiWritingService/);
  assert.match(writingService, /export function createAccountedAiRunner/);
  assert.match(writingService, /reserveUsage/);
  assert.match(writingService, /settleUsage/);
  assert.match(writingService, /persistDailyAiQuotaLock/);

  const runtimeFactory = readFileSync(resolve(sourceRoot, 'worker/runtime-factory.js'), 'utf8');
  assert.match(runtimeFactory, /createAccountedAiRunner\s*\(\s*\{\s*ai:\s*env\.AI/);
  assert.match(runtimeFactory, /createWorkersAiChallengeSolver\s*\(\s*accountedChallengeAi\s*\)/);
  assert.match(runtimeFactory, /createAccountedAiWritingService\s*\(\s*\{\s*ai:\s*env\.AI/);
});
