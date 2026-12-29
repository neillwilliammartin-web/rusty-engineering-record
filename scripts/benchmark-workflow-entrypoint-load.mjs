import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [baselinePath, candidatePath] = process.argv.slice(2);
if (!baselinePath || !candidatePath) {
  throw new Error('Usage: node scripts/benchmark-workflow-entrypoint-load.mjs <baseline-entrypoint> <candidate-entrypoint>');
}

const RUNS = 15;

function measureColdImport(path) {
  const url = pathToFileURL(resolve(path)).href;
  const source = `const start = process.cpuUsage();
await import(${JSON.stringify(url)});
const usage = process.cpuUsage(start);
process.stdout.write(String(usage.user + usage.system));`;
  const child = spawnSync(process.execPath, ['--input-type=module', '-e', source], {
    encoding: 'utf8',
    timeout: 30_000
  });
  if (child.error) throw child.error;
  if (child.status !== 0) {
    throw new Error('Cold-import benchmark failed for ' + path + ': ' + (child.stderr || child.stdout));
  }
  const cpuUs = Number(child.stdout.trim());
  if (!Number.isFinite(cpuUs) || cpuUs < 0) {
    throw new Error('Cold-import benchmark returned an invalid CPU sample for ' + path);
  }
  return cpuUs / 1000;
}

function percentile(values, fraction) {
  const ordered = [...values].sort((a, b) => a - b);
  return ordered[Math.max(0, Math.ceil(fraction * ordered.length) - 1)];
}

function summarise(name, path) {
  const samples = Array.from({ length: RUNS }, () => measureColdImport(path));
  return {
    name,
    runs: RUNS,
    medianProcessCpuMs: Number(percentile(samples, 0.5).toFixed(3)),
    p95ProcessCpuMs: Number(percentile(samples, 0.95).toFixed(3)),
    maxProcessCpuMs: Number(Math.max(...samples).toFixed(3))
  };
}

const baseline = summarise('exact release baseline', baselinePath);
const candidate = summarise('candidate lazy entrypoint', candidatePath);
const reductionPercent = baseline.medianProcessCpuMs > 0
  ? Number(((baseline.medianProcessCpuMs - candidate.medianProcessCpuMs) /
    baseline.medianProcessCpuMs * 100).toFixed(1))
  : null;

process.stdout.write(JSON.stringify({
  evidenceClass: 'offline-node-cold-module-import-benchmark',
  liveCredentialsAvailable: false,
  externalNetworkUsed: false,
  productionResourcesTouched: false,
  baseline,
  candidate,
  medianCpuReductionPercent: reductionPercent,
  note: 'This compares Node process CPU spent evaluating the Workflow entrypoint module graph in fresh child processes. It is not Cloudflare CPU evidence and cannot prove the production Cron root cause; it only verifies whether the large Workflow runtime graph is deferred from entrypoint startup.'
}, null, 2) + '\n');
