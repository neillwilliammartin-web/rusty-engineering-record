import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

function sourcePath(url) {
  if (typeof url !== 'string' || !url) return null;
  for (const marker of ['/src/', '/tests/']) {
    const index = url.indexOf(marker);
    if (index >= 0) return url.slice(index + 1).replaceAll('\\', '/');
  }
  return null;
}

function formatMs(microseconds) {
  return (microseconds / 1_000).toFixed(1) + ' ms';
}

export function summarizeCpuProfile(profile, fileName = 'profile.cpuprofile') {
  const nodes = new Map((profile?.nodes ?? []).map(node => [node.id, node]));
  const totals = new Map();
  let totalSampleUs = 0;
  let activeSampleUs = 0;
  for (let index = 0; index < (profile?.samples ?? []).length; index += 1) {
    const delta = Number(profile.timeDeltas?.[index]) || 0;
    if (delta <= 0) continue;
    totalSampleUs += delta;
    const node = nodes.get(profile.samples[index]);
    const frame = node?.callFrame ?? {};
    const functionName = frame.functionName || '(anonymous)';
    if (functionName !== '(idle)') activeSampleUs += delta;
    const url = frame.url || '';
    const source = sourcePath(url);
    if (!source || !source.startsWith('src/')) continue;
    const line = Number.isInteger(frame.lineNumber) ? frame.lineNumber + 1 : null;
    const key = [functionName, source, line].join('|');
    const existing = totals.get(key) ?? { functionName, source, line, selfUs: 0 };
    existing.selfUs += delta;
    totals.set(key, existing);
  }
  const group = String(fileName).split(/[\\/]/u)[0] || 'other';
  return {
    fileName: String(fileName).replaceAll('\\', '/'),
    group,
    totalSampleUs,
    activeSampleUs,
    topApplicationFunctions: [...totals.values()].sort((a, b) => b.selfUs - a.selfUs).slice(0, 8)
  };
}

export function buildCpuProfileSummary(profiles) {
  const perProfile = profiles.map(item => summarizeCpuProfile(item.profile, item.fileName));
  const combined = new Map();
  for (const profile of perProfile) {
    for (const item of profile.topApplicationFunctions) {
      const key = [item.functionName, item.source, item.line].join('|');
      const current = combined.get(key) ?? { ...item, selfUs: 0, groups: new Set() };
      current.selfUs += item.selfUs;
      current.groups.add(profile.group);
      combined.set(key, current);
    }
  }
  return {
    profileCount: perProfile.length,
    totalSampleUs: perProfile.reduce((sum, item) => sum + item.totalSampleUs, 0),
    activeSampleUs: perProfile.reduce((sum, item) => sum + item.activeSampleUs, 0),
    profiles: perProfile,
    topApplicationFunctions: [...combined.values()]
      .map(item => ({ ...item, groups: [...item.groups].sort() }))
      .sort((a, b) => b.selfUs - a.selfUs)
      .slice(0, 12)
  };
}

export function formatCpuProfileSummary(summary) {
  const lines = [
    '# Offline CPU profile summary',
    '',
    'These profiles come from isolated unit tests with live credentials absent. They do not measure Cloudflare CPU time and do not prove the cause of production Cron overruns. No production heartbeat or challenge was replayed.',
    '',
    '## Test areas',
    '',
    '| Test area | Active sampled CPU | Top application function |',
    '|---|---:|---|'
  ];
  for (const profile of summary.profiles) {
    const top = profile.topApplicationFunctions[0];
    lines.push('| ' + profile.group + ' | ' + formatMs(profile.activeSampleUs) + ' | ' +
      (top ? top.functionName + ' (' + top.source + (top.line ? ':' + top.line : '') + ', ' + formatMs(top.selfUs) + ')' : 'No application function sampled') + ' |');
  }
  lines.push('', '## Largest application functions in the offline tests', '');
  if (!summary.topApplicationFunctions.length) {
    lines.push('No application source functions were sampled.');
  } else {
    for (const item of summary.topApplicationFunctions) {
      lines.push('- ' + item.functionName + ' — ' + item.source + (item.line ? ':' + item.line : '') +
        ': ' + formatMs(item.selfUs) + ' self time; test areas: ' + item.groups.join(', ') + '.');
    }
  }
  lines.push(
    '',
    '## How to interpret this',
    '',
    '- “Self time” is time sampled inside that function, not time spent waiting for a website or AI response.',
    '- A function that is hot in a challenge-heavy test may not run during an ordinary heartbeat.',
    '- Treat these as places to investigate, not a production root-cause finding. Confirm any proposed optimisation with a focused offline regression test before changing the live Worker.',
    '',
    'Profiles analysed: ' + summary.profileCount + '.',
    'Total sampled time: ' + formatMs(summary.totalSampleUs) + '.',
    'Active sampled time excluding idle: ' + formatMs(summary.activeSampleUs) + '.'
  );
  return lines.join('\n') + '\n';
}

function collectProfiles(root) {
  const output = [];
  const visit = directory => {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      const path = join(directory, entry.name);
      if (entry.isDirectory()) visit(path);
      else if (entry.isFile() && entry.name.endsWith('.cpuprofile')) {
        output.push({
          fileName: relative(root, path).split(sep).join('/'),
          profile: JSON.parse(readFileSync(path, 'utf8'))
        });
      }
    }
  };
  visit(root);
  return output;
}

function main() {
  const root = process.argv[2] ?? 'profile';
  const output = process.argv[3] ?? join(root, 'CPU-PROFILE-SUMMARY.md');
  const summary = buildCpuProfileSummary(collectProfiles(root));
  writeFileSync(output, formatCpuProfileSummary(summary), 'utf8');
  process.stdout.write('Summarised ' + summary.profileCount + ' offline CPU profiles to ' + output + '\n');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
