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
  // Allow up to 31 seconds for Cloudflare's post-deploy content readback to propagate.
  const maxAttempts = 6;
  let lastError;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      return await verifyWorkerBundleOnce(options);
    } catch (error) {
      lastError = error;
      // Cloudflare can briefly return HTTP 404 or stale content from the
      // version-content endpoint immediately after a deployment. Retry only
      // that bounded propagation window and hash mismatches; never retry
      // authentication, permission, or other transport failures.
      const message = String(error?.message || error);
      const retryable = /Deployed Worker bundle SHA-256 mismatch/.test(message)
        || /Cloudflare Worker content read failed with HTTP 404/.test(message);
      if (!retryable || attempt === maxAttempts) {
        throw error;
      }
      const delayMs = Math.min(1000 * (2 ** (attempt - 1)), 16_000);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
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

  const url = `https://api.cloudflare.com/client/v4/accounts/${accountId}/workers/scripts/${encodeURIComponent(workerName)}/content/v2`;
  const response = await fetchImpl(url, {
    method: 'GET',
    headers: { Authorization: `Bearer ${apiToken}` }
  });
  if (!response.ok) throw new Error(`Cloudflare Worker content read failed with HTTP ${response.status}`);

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

export async function verifyWorkflowBinding({ accountId, apiToken, workerName, fetchImpl = fetch }) {
  if (!accountId || !apiToken || !workerName) {
    throw new TypeError('Cloudflare account, token and Worker name are required for Workflow binding verification');
  }
  const root = `https://api.cloudflare.com/client/v4/accounts/${accountId}`;
  const headers = { Authorization: `Bearer ${apiToken}` };
  const settingsUrl = `${root}/workers/scripts/${encodeURIComponent(workerName)}/settings`;
  const workflowUrl = `${root}/workflows/rusty-research-workflow`;

  let lastError;
  for (let attempt = 1; attempt <= 6; attempt += 1) {
    try {
      const settingsResponse = await fetchImpl(settingsUrl, { method: 'GET', headers });
      if (!settingsResponse.ok) {
        if (settingsResponse.status === 404 && attempt < 6) throw new Error('Cloudflare Worker settings read failed with HTTP 404');
        throw new Error(`Cloudflare Worker settings read failed with HTTP ${settingsResponse.status}`);
      }
      const settings = await settingsResponse.json();
      if (settings?.success !== true || !Array.isArray(settings?.result?.bindings)) {
        throw new Error('Cloudflare Worker settings response is incomplete; Workflow binding cannot be verified');
      }
      const workflowBinding = settings.result.bindings.some(binding =>
        binding?.type === 'workflow' &&
        binding?.name === 'RUSTY_RESEARCH_WORKFLOW' &&
        binding?.workflow_name === 'rusty-research-workflow'
      );
      const requiredFlag = settings.result.bindings.some(binding =>
        binding?.type === 'plain_text' &&
        binding?.name === 'RUSTY_WORKFLOW_REQUIRED' &&
        binding?.text === 'true'
      );
      if (!workflowBinding || !requiredFlag) {
        throw new Error('Deployed Worker is missing the required Rusty Workflow binding or fail-closed launcher flag');
      }

      const workflowResponse = await fetchImpl(workflowUrl, { method: 'GET', headers });
      if (!workflowResponse.ok) {
        if (workflowResponse.status === 404 && attempt < 6) throw new Error('Cloudflare Rusty Workflow resource read failed with HTTP 404');
        throw new Error(`Cloudflare Rusty Workflow resource read failed with HTTP ${workflowResponse.status}`);
      }
      const workflow = await workflowResponse.json();
      if (workflow?.success !== true || workflow?.result?.name !== 'rusty-research-workflow' ||
          workflow?.result?.script_name !== workerName ||
          workflow?.result?.class_name !== 'RustyResearchWorkflow' ||
          workflow?.result?.script_deleted === true ||
          (Array.isArray(workflow?.result?.schedules) && workflow.result.schedules.length !== 0)) {
        throw new Error('Deployed Rusty Workflow resource is missing, misbound, or has a duplicate native schedule');
      }
      return Object.freeze({
        workerName,
        workflowName: workflow.result.name,
        className: workflow.result.class_name,
        workflowBinding: 'RUSTY_RESEARCH_WORKFLOW',
        workerCronRemainsAuthoritative: true
      });
    } catch (error) {
      lastError = error;
      const message = String(error?.message || error);
      const retryable = /HTTP 404/.test(message);
      if (!retryable || attempt === 6) throw error;
      await new Promise(resolve => setTimeout(resolve, Math.min(1000 * (2 ** (attempt - 1)), 16_000)));
    }
  }
  throw lastError;
}

async function main() {
  const options = {
    accountId: process.env.CLOUDFLARE_ACCOUNT_ID,
    apiToken: process.env.CLOUDFLARE_API_TOKEN,
    workerName: process.env.RUSTY_WORKER_NAME,
    expectedSha256: process.env.EXPECTED_WORKER_SHA256
  };
  const actual = await verifyWorkerBundle(options);
  const workflow = await verifyWorkflowBinding(options);
  process.stdout.write(`Verified deployed Worker index.js SHA-256: ${actual}\\n`);
  process.stdout.write(`Verified deployed Workflow ${workflow.workflowName} (${workflow.className}) through ${workflow.workflowBinding}.\\n`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  await main();
}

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
