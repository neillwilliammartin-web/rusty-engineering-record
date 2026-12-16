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

test('canonicalises Cloudflare CRLF content readback without accepting source changes', async () => {
  const boundary = 'rusty-crlf-boundary';
  const approved = 'export default { fetch() { return new Response("approved"); } };\n';
  const cloudflareReadback = approved.replace(/\n/g, '\r\n');
  const body = Buffer.from(
    '--' + boundary + '\r\n' +
    'Content-Disposition: form-data; name="index.js"; filename="index.js"\r\n' +
    'Content-Type: application/javascript+module\r\n\r\n' +
    cloudflareReadback + '\r\n--' + boundary + '--\r\n',
    'utf8'
  );
  const expected = createHash('sha256').update(Buffer.from(approved)).digest('hex');
  const actual = await verifyWorkerBundle({
    accountId: 'account',
    apiToken: 'token',
    workerName: 'rusty-worker',
    expectedSha256: expected,
    fetchImpl: async () => new Response(body, {
      status: 200,
      headers: { 'content-type': 'multipart/mixed; boundary=' + boundary }
    })
  });
  assert.equal(actual, expected);
});

test('retries a transient stale Worker-content hash before accepting the exact deployed bundle', async () => {
  const boundary = 'rusty-transient-boundary';
  const approved = 'export default { fetch() { return new Response("approved"); } };\n';
  const stale = 'export default { fetch() { return new Response("stale"); } };\n';
  const responseFor = (source) => new Response(Buffer.from(
    `--${boundary}\r\nContent-Disposition: form-data; name="index.js"; filename="index.js"\r\nContent-Type: application/javascript+module\r\n\r\n${source}\r\n--${boundary}--\r\n`,
    'utf8'
  ), { status: 200, headers: { 'content-type': `multipart/mixed; boundary=${boundary}` } });
  const expected = createHash('sha256').update(Buffer.from(approved)).digest('hex');
  let calls = 0;
  const fetchImpl = async () => {
    calls += 1;
    return responseFor(calls === 1 ? stale : approved);
  };

  const actual = await verifyWorkerBundle({
    accountId: 'account',
    apiToken: 'token',
    workerName: 'rusty-worker',
    expectedSha256: expected,
    fetchImpl
  });
  assert.equal(actual, expected);
  assert.equal(calls, 2);
});

test('retries a transient post-deploy Worker content 404 before verifying the exact bundle', async () => {
  const boundary = 'rusty-post-deploy-404-boundary';
  const approved = 'export default { fetch() { return new Response("approved"); } };\\n';
  const body = Buffer.from(
    `--${boundary}\\r\\nContent-Disposition: form-data; name="index.js"; filename="index.js"\\r\\nContent-Type: application/javascript+module\\r\\n\\r\\n${approved}\\r\\n--${boundary}--\\r\\n`,
    'utf8'
  );
  const expected = createHash('sha256').update(Buffer.from(approved)).digest('hex');
  let calls = 0;
  const fetchImpl = async () => {
    calls += 1;
    if (calls === 1) return new Response('not propagated yet', { status: 404 });
    return new Response(body, {
      status: 200,
      headers: { 'content-type': `multipart/mixed; boundary=${boundary}` }
    });
  };
  const actual = await verifyWorkerBundle({
    accountId: 'account',
    apiToken: 'token',
    workerName: 'rusty-worker',
    expectedSha256: expected,
    fetchImpl
  });
  assert.equal(actual, expected);
  assert.equal(calls, 2);
});

test('does not retry permission failures when reading deployed Worker content', async () => {
  let calls = 0;
  await assert.rejects(
    verifyWorkerBundle({
      accountId: 'account',
      apiToken: 'token',
      workerName: 'rusty-worker',
      expectedSha256: 'a'.repeat(64),
      fetchImpl: async () => {
        calls += 1;
        return new Response('forbidden', { status: 403 });
      }
    }),
    /Cloudflare Worker content read failed with HTTP 403/
  );
  assert.equal(calls, 1);
});
