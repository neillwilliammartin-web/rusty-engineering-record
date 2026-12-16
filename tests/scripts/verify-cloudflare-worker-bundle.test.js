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

test('falls back to the script download endpoint when content/v2 returns 404', async () => {
  const boundary = 'rusty-endpoint-fallback-boundary';
  const source = 'export default { fetch() { return new Response("approved fallback"); } };\\n';
  const body = Buffer.from(
    `--${boundary}\\r\\nContent-Disposition: form-data; name="index.js"\\r\\n\\r\\n${source}\\r\\n--${boundary}--\\r\\n`,
    'utf8'
  );
  const expected = createHash('sha256').update(Buffer.from(source)).digest('hex');
  const urls = [];
  const fetchImpl = async (url) => {
    urls.push(url);
    if (url.endsWith('/content/v2')) return new Response('not available', { status: 404 });
    return new Response(body, {
      status: 200,
      headers: { 'content-type': `multipart/form-data; boundary=${boundary}` }
    });
  };
  const actual = await verifyWorkerBundle({
    accountId: 'account', apiToken: 'token', workerName: 'rusty-worker', expectedSha256: expected, fetchImpl
  });
  assert.equal(actual, expected);
  assert.equal(urls.length, 2);
  assert.ok(urls[0].endsWith('/content/v2'));
  assert.ok(urls[1].endsWith('/workers/scripts/rusty-worker'));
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
