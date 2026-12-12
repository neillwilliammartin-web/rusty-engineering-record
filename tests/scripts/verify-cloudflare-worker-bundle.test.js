import assert from 'node:assert/strict';
import test from 'node:test';
import { createHash } from 'node:crypto';
import { extractIndexJsFromMultipart, verifyWorkerBundle } from '../../scripts/verify-cloudflare-worker-bundle.mjs';

test('extracts the exact index.js bytes from Cloudflare multipart content', () => {
  const boundary = 'rusty-test-boundary';
  const source = 'export default { fetch() { return new Response("ok"); } };\n';
  const body = Buffer.from(
    `--${boundary}\r\nContent-Disposition: form-data; name="index.js"; filename="index.js"\r\nContent-Type: application/javascript+module\r\n\r\n${source}\r\n--${boundary}--\r\n`,
    'utf8'
  );
  const extracted = extractIndexJsFromMultipart(body, `multipart/mixed; boundary=${boundary}`);
  assert.deepEqual(extracted, Buffer.from(source));
});

test('verifies the deployed Worker bundle against the approved SHA-256', async () => {
  const boundary = 'rusty-verification-boundary';
  const source = 'export default { fetch() { return new Response("approved"); } };\n';
  const body = Buffer.from(
    `--${boundary}\r\nContent-Disposition: form-data; name="index.js"; filename="index.js"\r\nContent-Type: application/javascript+module\r\n\r\n${source}\r\n--${boundary}--\r\n`,
    'utf8'
  );
  const expected = createHash('sha256').update(Buffer.from(source)).digest('hex');
  const fetchImpl = async () => new Response(body, {
    status: 200,
    headers: { 'content-type': `multipart/mixed; boundary=${boundary}` }
  });
  const actual = await verifyWorkerBundle({
    accountId: 'account',
    apiToken: 'token',
    workerName: 'rusty-worker',
    expectedSha256: expected,
    fetchImpl
  });
  assert.equal(actual, expected);
});
