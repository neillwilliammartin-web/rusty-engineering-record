import assert from 'node:assert/strict';
import test from 'node:test';
import { createHash } from 'node:crypto';
import { extractIndexJsFromMultipart, verifyWorkerBundle, verifyWorkflowBinding } from '../../scripts/verify-cloudflare-worker-bundle.mjs';

test('verifies the deployed Worker has the fail-closed Workflow binding and exact class resource', async () => {
  const calls = [];
  const fetchImpl = async (url) => {
    calls.push(url);
    if (url.endsWith('/workers/scripts/rusty-worker/settings')) {
      return Response.json({
        success: true,
        result: { bindings: [
          { type: 'workflow', name: 'RUSTY_RESEARCH_WORKFLOW', workflow_name: 'rusty-research-workflow' },
          { type: 'plain_text', name: 'RUSTY_WORKFLOW_REQUIRED', text: 'true' }
        ] }
      });
    }
    return Response.json({
      success: true,
      result: {
        name: 'rusty-research-workflow',
        script_name: 'rusty-worker',
        class_name: 'RustyResearchWorkflow',
        script_deleted: false,
        schedules: []
      }
    });
  };
  const result = await verifyWorkflowBinding({ accountId: 'account', apiToken: 'token', workerName: 'rusty-worker', fetchImpl });
  assert.equal(result.workflowName, 'rusty-research-workflow');
  assert.equal(result.className, 'RustyResearchWorkflow');
  assert.equal(result.workflowHasNoNativeSchedule, true);
  assert.equal(result.workerCronRemainsAuthoritative, undefined);
  assert.equal(calls.length, 2);
});

test('fails closed when the Workflow API omits the schedules inventory', async () => {
  let calls = 0;
  await assert.rejects(verifyWorkflowBinding({
    accountId: 'account',
    apiToken: 'token',
    workerName: 'rusty-worker',
    fetchImpl: async () => {
      calls += 1;
      if (calls === 1) return Response.json({
        success: true,
        result: { bindings: [
          { type: 'workflow', name: 'RUSTY_RESEARCH_WORKFLOW', workflow_name: 'rusty-research-workflow' },
          { type: 'plain_text', name: 'RUSTY_WORKFLOW_REQUIRED', text: 'true' }
        ] }
      });
      return Response.json({
        success: true,
        result: {
          name: 'rusty-research-workflow',
          script_name: 'rusty-worker',
          class_name: 'RustyResearchWorkflow',
          script_deleted: false
        }
      });
    }
  }), /omitted schedules/);
  assert.equal(calls, 2);
});

test('fails closed when the deployed Worker lacks the required Workflow binding or launcher flag', async () => {
  await assert.rejects(verifyWorkflowBinding({
    accountId: 'account',
    apiToken: 'token',
    workerName: 'rusty-worker',
    fetchImpl: async () => Response.json({ success: true, result: { bindings: [] } })
  }), /missing the required Rusty Workflow binding/);
});

test('fails closed when the Workflow resource has a duplicate native schedule', async () => {
  let calls = 0;
  await assert.rejects(verifyWorkflowBinding({
    accountId: 'account',
    apiToken: 'token',
    workerName: 'rusty-worker',
    fetchImpl: async () => {
      calls += 1;
      if (calls === 1) return Response.json({
        success: true,
        result: { bindings: [
          { type: 'workflow', name: 'RUSTY_RESEARCH_WORKFLOW', workflow_name: 'rusty-research-workflow' },
          { type: 'plain_text', name: 'RUSTY_WORKFLOW_REQUIRED', text: 'true' }
        ] }
      });
      return Response.json({
        success: true,
        result: {
          name: 'rusty-research-workflow',
          script_name: 'rusty-worker',
          class_name: 'RustyResearchWorkflow',
          script_deleted: false,
          schedules: [{ cron: '15,45 * * * *', next_instance: '2026-12-22T04:15:00.000Z' }]
        }
      });
    }
  }), /duplicate native schedule/);
});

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
  const approved = 'export default { fetch() { return new Response("approved"); } };\n';
  const body = Buffer.from(
    `--${boundary}\r\nContent-Disposition: form-data; name="index.js"; filename="index.js"\r\nContent-Type: application/javascript+module\r\n\r\n${approved}\r\n--${boundary}--\r\n`,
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
