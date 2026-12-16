import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

export function extractIndexJsFromMultipart(body, contentType = '') {
  const bytes = Buffer.isBuffer(body) ? body : Buffer.from(body);
  const declaredBoundary = contentType.match(/boundary="?([^";]+)"?/i)?.[1];
  const firstLineEnd = bytes.indexOf(Buffer.from('\r\n'));
  const firstLine = firstLineEnd >= 0 ? bytes.subarray(0, firstLineEnd).toString('latin1') : '';
  const boundary = declaredBoundary || (firstLine.startsWith('--') ? firstLine.slice(2) : null);
  if (!boundary) throw new Error('Cloudflare Worker content response has no multipart boundary');

  const delimiter = Buffer.from(`--${boundary}`);
  const separator = Buffer.from('\r\n\r\n');
  let cursor = 0;

  while (cursor < bytes.length) {
    const partStart = bytes.indexOf(delimiter, cursor);
    if (partStart < 0) break;
    let headerStart = partStart + delimiter.length;
    if (bytes.subarray(headerStart, headerStart + 2).toString('latin1') === '--') break;
    if (bytes.subarray(headerStart, headerStart + 2).toString('latin1') === '\r\n') headerStart += 2;

    const headerEnd = bytes.indexOf(separator, headerStart);
    if (headerEnd < 0) throw new Error('Malformed multipart Worker content headers');
    const headers = bytes.subarray(headerStart, headerEnd).toString('latin1');
    const payloadStart = headerEnd + separator.length;
    const nextBoundary = bytes.indexOf(delimiter, payloadStart);
    if (nextBoundary < 0) throw new Error('Malformed multipart Worker content part');
    let payloadEnd = nextBoundary;
    if (bytes.subarray(payloadEnd - 2, payloadEnd).toString('latin1') === '\r\n') payloadEnd -= 2;

    if (/\bname="?index\.js"?/i.test(headers) || /\bfilename="?index\.js"?/i.test(headers)) {
      return bytes.subarray(payloadStart, payloadEnd);
    }
    cursor = nextBoundary;
  }

  throw new Error('Cloudflare Worker content response did not contain index.js');
}

export function canonicalizeWorkerModuleBytes(moduleBytes) {
  const text = Buffer.from(moduleBytes).toString('utf8');
  // Cloudflare's content readback can serialize JavaScript line endings as CRLF.
  // Canonicalise only transport line endings and a leading UTF-8 BOM; preserve
  // every other source character so substantive code changes still fail SHA checks.
  const canonicalText = text.replace(/^\uFEFF/u, '').replace(/\r\n/g, '\n');
  return Buffer.from(canonicalText, 'utf8');
}

export async function verifyWorkerBundle(options) {
  const maxAttempts = 3;
  let lastError;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      return await verifyWorkerBundleOnce(options);
    } catch (error) {
      lastError = error;
      // Cloudflare's version-content endpoint can briefly return stale content
      // immediately after a deployment. Retry only a hash mismatch; never
      // retry authentication, permission, or transport failures.
      if (!/Deployed Worker bundle SHA-256 mismatch/.test(String(error?.message || error)) || attempt === maxAttempts) {
        throw error;
      }
      await new Promise((resolve) => setTimeout(resolve, attempt * 1000));
    }
  }
  throw lastError;
}

async function verifyWorkerBundleOnce({
  accountId,
  apiToken,
  workerName,
  expectedSha256,
  fetchImpl = fetch
}) {
  if (!accountId || !apiToken || !workerName || !/^[a-f0-9]{64}$/i.test(expectedSha256 || '')) {
    throw new TypeError('Cloudflare account, token, Worker name and expected SHA-256 are required');
  }

  const baseUrl = `https://api.cloudflare.com/client/v4/accounts/${accountId}/workers/scripts/${encodeURIComponent(workerName)}`;
  const urls = [`${baseUrl}/content/v2`, baseUrl];
  let response = null;
  for (let index = 0; index < urls.length; index += 1) {
    response = await fetchImpl(urls[index], {
      method: 'GET',
      headers: { Authorization: `Bearer ${apiToken}` }
    });
    if (response.ok) break;
    // Cloudflare's documented content/v2 route can return 404 for some
    // account/API-token combinations even while the script download route is
    // available. Fall back only on 404; auth and other failures stay fatal.
    if (response.status !== 404 || index === urls.length - 1) {
      throw new Error(`Cloudflare Worker content read failed with HTTP ${response.status}`);
    }
  }
  if (!response?.ok) throw new Error('Cloudflare Worker content read failed on all supported endpoints');

  const contentType = response.headers.get('content-type') || '';
  const moduleBytes = extractIndexJsFromMultipart(Buffer.from(await response.arrayBuffer()), contentType);
  const rawSha256 = createHash('sha256').update(moduleBytes).digest('hex');
  const canonicalBytes = canonicalizeWorkerModuleBytes(moduleBytes);
  const actualSha256 = createHash('sha256').update(canonicalBytes).digest('hex');
  if (actualSha256.toLowerCase() !== expectedSha256.toLowerCase()) {
    throw new Error(`Deployed Worker bundle SHA-256 mismatch: expected ${expectedSha256}, received ${actualSha256} (raw readback ${rawSha256}; ${moduleBytes.length} bytes)`);
  }
  return actualSha256;
}

async function main() {
  const actual = await verifyWorkerBundle({
    accountId: process.env.CLOUDFLARE_ACCOUNT_ID,
    apiToken: process.env.CLOUDFLARE_API_TOKEN,
    workerName: process.env.RUSTY_WORKER_NAME,
    expectedSha256: process.env.EXPECTED_WORKER_SHA256
  });
  process.stdout.write(`Verified deployed Worker index.js SHA-256: ${actual}\n`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  await main();
}
