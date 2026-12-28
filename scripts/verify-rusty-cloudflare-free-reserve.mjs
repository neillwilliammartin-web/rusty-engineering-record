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

async function main() {
  const workflowActivatedOn = process.env.RUSTY_WORKFLOW_ACTIVATED_AT?.trim() || null;
  const result = await runCloudflareFreeReserveCheck({
    token: process.env.CLOUDFLARE_API_TOKEN,
    accountId: process.env.CLOUDFLARE_ACCOUNT_ID,
    workflowActivatedOn,
    skipCpuChecks: process.env.RUSTY_SKIP_CPU_CHECKS === '1'
  });
  process.stdout.write(JSON.stringify(
    withWorkflowResourceVerification(result, workflowActivatedOn),
    null,
    2
  ) + '\n');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(error => {
    process.stderr.write(error.message + '\n');
    process.exitCode = 1;
  });
}
