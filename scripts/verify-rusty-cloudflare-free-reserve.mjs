import { runCloudflareFreeReserveCheck } from './verify-rusty-d1-free-reserve.mjs';

/** Read-only account-wide Cloudflare Free reserve gate for the controlled release. */
export async function runCloudflareFreeReserveCli({ env = process.env, check = runCloudflareFreeReserveCheck } = {}) {
  if (!env || typeof env !== 'object' || typeof check !== 'function') throw new TypeError('Cloudflare Free reserve CLI requires an environment and evaluator');
  return check({ token: env.CLOUDFLARE_API_TOKEN, accountId: env.CLOUDFLARE_ACCOUNT_ID });
}

if (process.argv[1]?.endsWith('verify-rusty-cloudflare-free-reserve.mjs')) {
  const result = await runCloudflareFreeReserveCli();
  process.stdout.write(JSON.stringify(result, null, 2) + '\n');
}
