const API_BASE = 'https://api.cloudflare.com/client/v4';
const APPROVED_ACCOUNT_ID = '48715944d273f5e3af3b714c0004de1f';
const token = process.env.CLOUDFLARE_API_TOKEN;
const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;

if (!token) throw new Error('CLOUDFLARE_API_TOKEN is not available to this diagnostic.');
if (!accountId) throw new Error('CLOUDFLARE_ACCOUNT_ID is not available to this diagnostic.');

const headers = {
  authorization: `Bearer ${token}`,
  'content-type': 'application/json'
};

async function cloudflareRequest(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: { ...headers, ...(options.headers ?? {}) }
  });
  const body = await response.json().catch(() => null);
  return { httpStatus: response.status, ok: response.ok, body };
}

function safeErrors(body) {
  return (body?.errors ?? []).map(error => ({
    code: error.code ?? null,
    message: String(error.message ?? '').slice(0, 240)
  }));
}

function safePolicySummary(result) {
  return (result?.policies ?? []).map(policy => ({
    effect: policy.effect ?? null,
    permissionGroups: (policy.permission_groups ?? []).map(group => ({
      name: group.name ?? null,
      label: group.meta?.label ?? null,
      scope: group.meta?.scopes ?? null
    })),
    resourceKeys: Object.keys(policy.resources ?? {})
  }));
}

console.log(JSON.stringify({
  diagnostic: 'read-only Cloudflare release-token check',
  accountIdMatchesApproved: accountId.trim() === APPROVED_ACCOUNT_ID,
  accountIdLength: accountId.trim().length
}));

if (accountId.trim() !== APPROVED_ACCOUNT_ID) {
  throw new Error('The configured Cloudflare account ID does not match the approved production account.');
}

const verification = await cloudflareRequest('/user/tokens/verify');
if (verification.ok && verification.body?.success === true) {
  console.log(JSON.stringify({
    tokenVerification: 'success',
    tokenStatus: verification.body.result?.status ?? 'unknown',
    tokenIdPresent: Boolean(verification.body.result?.id),
    expiresOn: verification.body.result?.expires_on ?? null
  }));
  const tokenId = verification.body.result?.id;
  if (tokenId) {
    const details = await cloudflareRequest(`/user/tokens/${encodeURIComponent(tokenId)}`);
    if (details.ok && details.body?.success === true) {
      console.log(JSON.stringify({
        tokenPolicyMetadata: 'available',
        tokenName: details.body.result?.name ?? null,
        tokenStatus: details.body.result?.status ?? null,
        policies: safePolicySummary(details.body.result)
      }));
    } else {
      console.log(JSON.stringify({
        tokenPolicyMetadata: 'not available to this token',
        httpStatus: details.httpStatus,
        errors: safeErrors(details.body)
      }));
    }
  }
} else {
  console.log(JSON.stringify({
    tokenVerification: 'not available',
    httpStatus: verification.httpStatus,
    errors: safeErrors(verification.body)
  }));
}

const queryFor = (limit, orderBy) => `query($accountTag: String!, $cpuStart: Time!, $cpuUntil: Time!) {
  viewer {
    accounts(filter: { accountTag: $accountTag }) {
      workersInvocationsScheduled(
        limit: ${limit},
        filter: {
          scriptName: "rusty-moltbook-live",
          datetime_geq: $cpuStart,
          datetime_lt: $cpuUntil
        },
        orderBy: [${orderBy}]
      ) {
        cpuTimeUs
        datetime
        scheduledDatetime
        scriptName
        status
        cron
      }
    }
  }
}`;

const cases = [
  {
    name: 'second-24-hour-partition-ascending',
    from: '2026-12-26T09:18:00.000Z',
    until: '2026-12-27T09:18:00.000Z',
    limit: 1000,
    orderBy: 'datetime_ASC'
  },
  {
    name: 'one-hour-target-ascending',
    from: '2026-12-27T07:15:00.000Z',
    until: '2026-12-27T08:15:00.000Z',
    limit: 1000,
    orderBy: 'datetime_ASC'
  },
  {
    name: 'one-hour-target-descending-limit-one',
    from: '2026-12-27T07:15:00.000Z',
    until: '2026-12-27T08:15:00.000Z',
    limit: 1,
    orderBy: 'datetime_DESC'
  },
  {
    name: 'exact-minute-target-ascending',
    from: '2026-12-27T07:45:00.000Z',
    until: '2026-12-27T07:46:00.000Z',
    limit: 1000,
    orderBy: 'datetime_ASC'
  },
  {
    name: 'exact-minute-target-descending-limit-one',
    from: '2026-12-27T07:45:00.000Z',
    until: '2026-12-27T07:46:00.000Z',
    limit: 1,
    orderBy: 'datetime_DESC'
  }
];

for (const item of cases) {
  const result = await cloudflareRequest('/graphql', {
    method: 'POST',
    body: JSON.stringify({
      query: queryFor(item.limit, item.orderBy),
      variables: {
        accountTag: accountId.trim(),
        cpuStart: item.from,
        cpuUntil: item.until
      }
    })
  });
  const rows = result.body?.data?.viewer?.accounts?.[0]?.workersInvocationsScheduled ?? [];
  console.log(JSON.stringify({
    query: item.name,
    httpStatus: result.httpStatus,
    graphqlErrors: safeErrors(result.body),
    returnedRows: rows.length,
    rows: rows.map(row => ({
      datetime: row.datetime ?? null,
      scheduledDatetime: row.scheduledDatetime ?? null,
      status: row.status ?? null,
      cron: row.cron ?? null,
      cpuTimeUs: row.cpuTimeUs ?? null,
      scriptName: row.scriptName ?? null
    }))
  }));
}

console.log('Read-only diagnostic complete. No Cloudflare resources were changed.');
