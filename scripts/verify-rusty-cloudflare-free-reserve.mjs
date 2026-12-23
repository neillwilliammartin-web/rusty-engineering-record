import { runCloudflareFreeReserveCheck } from './verify-rusty-d1-free-reserve.mjs';

const result = await runCloudflareFreeReserveCheck({
  token: process.env.CLOUDFLARE_API_TOKEN,
  accountId: process.env.CLOUDFLARE_ACCOUNT_ID,
  workflowActivatedOn: process.env.RUSTY_WORKFLOW_ACTIVATED_AT?.trim() || null
});

process.stdout.write(JSON.stringify(result, null, 2) + '\n');
