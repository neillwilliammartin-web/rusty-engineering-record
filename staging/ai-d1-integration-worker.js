import { createLimitTable } from '../src/domain/limits.js';
import { createD1HeartbeatRepository } from '../src/persistence/d1-heartbeat-repository.js';
import { createAccountedAiWritingService } from '../src/content/ai-writing-service.js';

// Temporary authenticated integration harness. It uses the real V1 writer,
// D1 repository and Cloudflare Worker bindings. It has no Moltbook credentials,
// scheduled handler, Moltbook credential or Moltbook network access.
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== '/run') return new Response('not found', { status: 404 });
    if (request.method !== 'POST') return new Response('method not allowed', { status: 405 });
    if (!env.TEST_TOKEN || request.headers.get('authorization') !== `Bearer ${env.TEST_TOKEN}`) {
      return new Response('unauthorized', { status: 401 });
    }

    const clock = { now: () => new Date().toISOString() };
    const limits = createLimitTable({
      aiNeurons: { dailyLimit: 10000, workingLimit: 7500, emergencyReserve: 2500 },
      aiScheduledPosts: { dailyLimit: 10000, workingLimit: 7500, parent: 'aiNeurons' },
      aiCommunityComments: { dailyLimit: 10000, workingLimit: 7500, parent: 'aiNeurons' },
      aiConversationReturns: { dailyLimit: 10000, workingLimit: 7500, parent: 'aiNeurons' },
      aiInitialDiscussionComments: { dailyLimit: 10000, workingLimit: 7500, parent: 'aiNeurons' },
      aiNotificationReplies: { dailyLimit: 10000, workingLimit: 7500, parent: 'aiNeurons' },
      aiVerificationChecks: { dailyLimit: 10000, workingLimit: 7500, parent: 'aiNeurons' },
      aiCalls: { dailyLimit: null },
      ordinaryComments: { dailyLimit: 30, parent: 'commentReplyAttempts' },
      notificationReplies: { dailyLimit: 15, parent: 'commentReplyAttempts' },
      commentReplyAttempts: { dailyLimit: 45 }
    });
    const repository = createD1HeartbeatRepository(env.DB, { limits, clock: () => clock.now() });
    const aiTrace = {};
    const ai = { run: async (model, input) => {
      const result = await env.AI.run(model, input);
      aiTrace.resultType = typeof result;
      aiTrace.keys = result && typeof result === 'object' ? Object.keys(result) : [];
      aiTrace.responseType = typeof result?.response;
      aiTrace.responsePreview = typeof result?.response === 'string' ? result.response.slice(0, 240) : null;
      aiTrace.nestedResponseType = typeof result?.result?.response;
      aiTrace.nestedResponsePreview = typeof result?.result?.response === 'string' ? result.result.response.slice(0, 240) : null;
      aiTrace.choicesLength = Array.isArray(result?.choices) ? result.choices.length : null;
      aiTrace.choiceContentType = typeof result?.choices?.[0]?.message?.content;
      aiTrace.choiceContentPreview = typeof result?.choices?.[0]?.message?.content === 'string' ? result.choices[0].message.content.slice(0, 240) : null;
      aiTrace.outputTextType = typeof result?.output_text;
      aiTrace.outputTextPreview = typeof result?.output_text === 'string' ? result.output_text.slice(0, 240) : null;
      aiTrace.usage = result?.usage && typeof result.usage === 'object' ? result.usage : null;
      return result;
    } };
    const writing = createAccountedAiWritingService({ ai, repository, clock });

    const draft = await writing.draft({
      kind: 'post',
      purpose: 'scheduled-post',
      subject: 'Private Rusty V1 integration check',
      context: 'Write one short, harmless sentence about a cup of tea. This is a private system test, not a public post.',
      writingBrief: {
        version: 'rusty-final-v1-integration-test',
        voice: ['Natural British Cockney geezer, cheeky and warm.'],
        rules: ['Write one short harmless sentence.', 'Do not claim this is a real event.', 'No links or hashtags.']
      },
      sourceText: '',
      maxOutputTokens: 64
    });

    const latest = await env.DB.prepare(
      'SELECT bucket, estimate, actual, status, usage_source FROM rusty_usage_reservations ORDER BY created_at DESC, rowid DESC LIMIT 1'
    ).first();

    return Response.json({
      ok: draft.accepted === true && latest?.status === 'settled' &&
        ['measured', 'estimated'].includes(latest?.usage_source),
      accepted: draft.accepted === true,
      reason: draft.reason ?? null,
      aiResponseShape: aiTrace,
      model: draft.model ?? writing.model,
      usageVerified: draft.usageVerified === true,
      reservedNeurons: latest?.estimate ?? null,
      settledNeurons: latest?.actual ?? null,
      settlementSource: latest?.usage_source ?? null,
      settlementStatus: latest?.status ?? null,
      bucket: latest?.bucket ?? null,
      externalNetwork: 'not used',
      moltbookCredential: 'not configured'
    });
  }
};
