import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ClaudeProvider,
  GeminiProvider,
  OllamaProvider,
  OpenAICompatProvider,
  ProviderError,
} from '../src/providers/index.js';
import { isLikelyVisionModel } from '../src/providers/ollama.js';

test('GeminiProvider rejects missing API key with clear actionable ProviderError', async () => {
  const gemini = new GeminiProvider({ apiKey: '' });
  await assert.rejects(
    () => gemini.generate({ systemPrompt: 's', userPrompt: 'u' }),
    (err) => {
      assert.ok(err instanceof ProviderError);
      assert.equal(err.code, 'MISSING_API_KEY');
      assert.match(err.hint, /Provider Settings/);
      return true;
    }
  );
});

test('ClaudeProvider sends anthropic-dangerous-direct-browser-access header and handles 429 rate limits', async () => {
  let capturedHeaders = null;
  const mockFetch = async (_url, init) => {
    capturedHeaders = init.headers;
    return new Response(JSON.stringify({ error: { message: 'Rate limit reached' } }), {
      status: 429,
      headers: { 'Content-Type': 'application/json' },
    });
  };

  const claude = new ClaudeProvider({ apiKey: 'sk-ant-test', fetchImpl: mockFetch });
  await assert.rejects(
    () => claude.generate({ systemPrompt: 'sys', userPrompt: 'usr' }),
    (err) => {
      assert.ok(err instanceof ProviderError);
      assert.equal(err.code, 'RATE_LIMIT');
      assert.equal(err.status, 429);
      return true;
    }
  );

  assert.equal(capturedHeaders['anthropic-dangerous-direct-browser-access'], 'true');
  assert.equal(capturedHeaders['x-api-key'], 'sk-ant-test');
});

test('OllamaProvider handles offline server and CORS 403 errors gracefully', async () => {
  const offlineOllama = new OllamaProvider({
    fetchImpl: async () => {
      throw new TypeError('Failed to fetch');
    },
  });

  await assert.rejects(
    () => offlineOllama.listModels(),
    (err) => {
      assert.ok(err instanceof ProviderError);
      assert.equal(err.code, 'OLLAMA_UNREACHABLE');
      assert.match(err.hint, /OLLAMA_ORIGINS/);
      return true;
    }
  );

  const corsOllama = new OllamaProvider({
    fetchImpl: async () => new Response('Forbidden', { status: 403 }),
  });

  await assert.rejects(
    () => corsOllama.listModels(),
    (err) => {
      assert.ok(err instanceof ProviderError);
      assert.equal(err.code, 'CORS_BLOCKED');
      assert.match(err.hint, /OLLAMA_ORIGINS/);
      return true;
    }
  );
});

test('OpenAICompatProvider cleanly aborts in-flight fetch via AbortController', async () => {
  const controller = new AbortController();
  let abortedInFetch = false;

  const slowFetch = (_url, init) =>
    new Promise((_resolve, reject) => {
      init.signal.addEventListener('abort', () => {
        abortedInFetch = true;
        const abortErr = new DOMException('Aborted', 'AbortError');
        reject(abortErr);
      });
    });

  const provider = new OpenAICompatProvider({
    apiKey: 'sk-test',
    fetchImpl: slowFetch,
  });

  const promise = provider.generate({
    systemPrompt: 'sys',
    userPrompt: 'usr',
    signal: controller.signal,
  });

  controller.abort();

  await assert.rejects(
    () => promise,
    (err) => {
      assert.ok(err instanceof ProviderError);
      assert.equal(err.code, 'ABORTED');
      return true;
    }
  );

  assert.equal(abortedInFetch, true);
});

test('OllamaProvider classifies HTTP 400 non-multimodal model errors with actionable guidance', async () => {
  assert.equal(isLikelyVisionModel('gemma3:1b'), false);
  assert.equal(isLikelyVisionModel('gemma3:4b'), true);
  assert.equal(isLikelyVisionModel('llama3.2-vision:latest'), true);
  assert.equal(isLikelyVisionModel('llama3.1:8b'), false);

  const textOnlyOllama = new OllamaProvider({
    model: 'llama3.1:8b',
    fetchImpl: async () =>
      new Response(
        JSON.stringify({
          error: 'Multimodal data provided, but model does not support multimodal requests.',
        }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      ),
  });

  await assert.rejects(
    () =>
      textOnlyOllama.generate({
        systemPrompt: 'sys',
        userPrompt: 'usr',
        imageBase64: 'AAAA',
      }),
    (err) => {
      assert.ok(err instanceof ProviderError);
      assert.equal(err.code, 'MODEL_NO_VISION');
      assert.equal(err.status, 400);
      assert.match(err.hint, /Remove image/i);
      assert.match(err.hint, /gemma3:4b/i);
      return true;
    }
  );
});

test('OllamaProvider.pullModel streams NDJSON progress and finishes cleanly', async () => {
  const ndjson = [
    JSON.stringify({ status: 'pulling manifest' }),
    JSON.stringify({ status: 'downloading', completed: 500, total: 1000 }),
    JSON.stringify({ status: 'success', completed: 1000, total: 1000 }),
  ].join('\n');

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    start(controller) {
      controller.enqueue(encoder.encode(ndjson));
      controller.close();
    },
  });

  const ollama = new OllamaProvider({
    fetchImpl: async (url, init) => {
      assert.match(url, /\/api\/pull$/);
      assert.equal(JSON.parse(init.body).model, 'gemma3:4b');
      return new Response(stream, { status: 200 });
    },
  });

  const updates = [];
  const result = await ollama.pullModel('gemma3:4b', {
    onProgress: (p) => updates.push(p),
  });

  assert.equal(result.model, 'gemma3:4b');
  assert.equal(result.status, 'success');
  assert.equal(updates.length, 3);
  assert.equal(updates[1].percent, 50);
  assert.equal(updates[2].percent, 100);
});

test('OllamaProvider sends anti-repetition options and classifies HTTP 500 repeat limit errors', async () => {
  let sentBody = null;
  const repeatOllama = new OllamaProvider({
    model: 'gemma3:4b',
    fetchImpl: async (_url, init) => {
      sentBody = JSON.parse(init.body);
      return new Response(
        JSON.stringify({ error: 'prediction aborted, token repeat limit reached' }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      );
    },
  });

  await assert.rejects(
    () => repeatOllama.generate({ systemPrompt: 'sys', userPrompt: 'usr' }),
    (err) => {
      assert.ok(err instanceof ProviderError);
      assert.equal(err.code, 'REPEAT_LIMIT');
      assert.equal(err.status, 500);
      assert.match(err.message, /repetition limit/i);
      assert.match(err.hint, /individual card/i);
      return true;
    }
  );

  assert.equal(sentBody.options.repeat_penalty, 1.15);
  assert.equal(sentBody.options.repeat_last_n, 128);
});
