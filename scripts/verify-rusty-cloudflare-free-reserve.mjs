import { pathToFileURL } from 'node:url';
import { runCloudflareFreeReserveCheck } from './verify-rusty-d1-free-reserve.mjs';

export function withWorkflowResourceVerification(result, workflowActivatedOn = null) {
  const workflowResourceVerified = result?.expectedWorkflowPresent === true;
  // Resource registration is only a preflight prerequisite; the exact Worker promotion timestamp is the sole activation boundary.
  const workflowActivationPhase = workflowActivatedOn ? 'post-activation' : 'pre-activation';
  if (workflowActivatedOn && !workflowResourceVerified) {
    throw new Error('Post-activation Cloudflare Free reserve readback did not verify the exact Rusty Workflow resource.');
  }
  return { ...result, workflowResourceVerified, workflowActivationPhase };
}

// The reserve verifier emits progress diagnostics through console.info. Keep those
// diagnostics on stderr so callers can safely parse the JSON report from stdout.
export async function withConsoleInfoOnStderr(callback, stderr = process.stderr) {
  const originalInfo = console.info;
  console.info = (...args) => {
    const line = args.map(value =>
      typeof value === 'string' ? value : JSON.stringify(value)
    ).join(' ');
    stderr.write(line + '\\n');
  };
  try {
    return await callback();
  } finally {
    console.info = originalInfo;
  }
}

export function getCloudflareAccountAnalyticsToken(env = process.env) {
  const token = env.CLOUDFLARE_ACCOUNT_ANALYTICS_TOKEN?.trim();
  if (!token) {
    throw new Error(
      'CLOUDFLARE_ACCOUNT_ANALYTICS_TOKEN is required. Add a separate account-owned Cloudflare token with Account Analytics: Read; the deployment token is not reused for analytics.'
    );
  }
  return token;
}

async function main() {
  const workflowActivatedOn = process.env.RUSTY_WORKFLOW_ACTIVATED_AT?.trim() || null;
  const result = await withConsoleInfoOnStderr(() => runCloudflareFreeReserveCheck({
    token: process.env.CLOUDFLARE_API_TOKEN,
    analyticsToken: getCloudflareAccountAnalyticsToken(),
    accountId: process.env.CLOUDFLARE_ACCOUNT_ID,
    workflowActivatedOn
  }));
  process.stdout.write(JSON.stringify(
    withWorkflowResourceVerification(result, workflowActivatedOn),
    null,
    2
  ) + '\\n');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(error => {
    process.stderr.write(error.message + '\\n');
    process.exitCode = 1;
  });
}
