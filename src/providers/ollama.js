/**
 * Local Ollama REST adapter — zero-key, offline, data-sovereign default.
 * Communicates with http://localhost:11434 (configurable) via /api/tags and /api/chat.
 */

import { normalizeBaseUrl } from '../sanitize.js';
import { ProviderError, classifyHttpError, classifyNetworkError, isAbortError } from './errors.js';

export const DEFAULT_OLLAMA_BASE_URL = 'http://localhost:11434';

export const RECOMMENDED_OLLAMA_VISION_MODELS = [
  { id: 'gemma3:4b', label: 'gemma3:4b (~3.3 GB · recommended)' },
  { id: 'moondream:latest', label: 'moondream:latest (~1.7 GB · lightweight)' },
  { id: 'qwen2.5vl:7b', label: 'qwen2.5vl:7b (~6.0 GB · high detail)' },
  { id: 'llava:7b', label: 'llava:7b (~4.7 GB)' },
  { id: 'llama3.2-vision:11b', label: 'llama3.2-vision:11b (~7.9 GB)' },
];

const VISION_HINTS = [
  'vision',
  'llava',
  'bakllava',
  'moondream',
  'minicpm-v',
  'qwen2-vl',
  'qwen2.5vl',
  'qwen2.5-vl',
  'qwen3-vl',
  'gemma3',
  'llama3.2-vision',
  'llama4',
  'mistral-small3.1',
  'pixtral',
  'granite3.2-vision',
];

/**
 * Heuristically determines whether an Ollama model supports image inputs.
 * @param {string} modelName
 * @param {string[]} [families]
 * @returns {boolean}
 */
export function isLikelyVisionModel(modelName, families = []) {
  const name = String(modelName || '').toLowerCase();
  // gemma3:1b is text-only; gemma3:4b / 12b / 27b are multimodal
  if (/^gemma3:1b\b/.test(name)) return false;
  if (VISION_HINTS.some((hint) => name.includes(hint))) return true;
  const fams = Array.isArray(families) ? families.map((f) => String(f).toLowerCase()) : [];
  return fams.some((f) => f.includes('clip') || f.includes('vision') || f.includes('mllama'));
}

export class OllamaProvider {
  /**
   * @param {{ baseUrl?: string, model?: string, fetchImpl?: typeof fetch }} [config]
   */
  constructor(config = {}) {
    this.id = 'ollama';
    this.label = 'Ollama (Local)';
    this.baseUrl = normalizeBaseUrl(config.baseUrl || DEFAULT_OLLAMA_BASE_URL) || DEFAULT_OLLAMA_BASE_URL;
    this.model = config.model || '';
    this.fetchImpl = config.fetchImpl || globalThis.fetch.bind(globalThis);
  }

  /**
   * Lists locally installed Ollama models from /api/tags.
   * @param {{ signal?: AbortSignal }} [options]
   * @returns {Promise<Array<{ id: string, label: string, vision: boolean, size?: number }>>}
   */
  async listModels({ signal } = {}) {
    const url = `${this.baseUrl}/api/tags`;
    let response;
    try {
      response = await this.fetchImpl(url, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        signal,
      });
    } catch (err) {
      throw classifyNetworkError(this.label, err, {
        isLocalOllama: true,
        baseUrl: this.baseUrl,
      });
    }

    if (!response.ok) {
      const text = await response.text().catch(() => '');
      if (response.status === 403) {
        throw new ProviderError(
          'Ollama blocked this browser origin (HTTP 403).',
          {
            code: 'CORS_BLOCKED',
            status: 403,
            hint: 'Restart Ollama with OLLAMA_ORIGINS="*" (or this site\'s exact origin) to allow browser access.',
          }
        );
      }
      throw classifyHttpError(this.label, response.status, text);
    }

    const data = await response.json();
    const rawModels = Array.isArray(data?.models) ? data.models : [];

    const models = rawModels.map((m) => {
      const id = m.name || m.model || '';
      const families = m.details?.families || [];
      const vision = isLikelyVisionModel(id, families);
      return {
        id,
        label: vision ? `${id} (vision)` : `${id} (text-only)`,
        vision,
        size: m.size,
      };
    });

    // Sort vision-capable models first for museum image workflows
    models.sort((a, b) => Number(b.vision) - Number(a.vision) || a.id.localeCompare(b.id));
    return models;
  }

  /**
   * Generates text via Ollama /api/chat.
   * @param {{
   *   systemPrompt: string,
   *   userPrompt: string,
   *   imageBase64?: string | null,
   *   mimeType?: string | null,
   *   model?: string,
   *   jsonMode?: boolean,
   *   signal?: AbortSignal
   * }} params
   * @returns {Promise<{ text: string, model: string, provider: string }>}
   */
  async generate({
    systemPrompt,
    userPrompt,
    imageBase64 = null,
    model,
    jsonMode = false,
    signal,
  }) {
    const targetModel = model || this.model;
    if (!targetModel) {
      throw new ProviderError('No Ollama model selected.', {
        code: 'NO_MODEL',
        hint: 'Click "Detect" in the Provider Bar or run `ollama pull gemma3` / `ollama pull llama3.2-vision`.',
      });
    }

    const userMessage = {
      role: 'user',
      content: userPrompt,
    };
    if (imageBase64) {
      userMessage.images = [imageBase64];
    }

    const body = {
      model: targetModel,
      stream: false,
      messages: [
        ...(systemPrompt ? [{ role: 'system', content: systemPrompt }] : []),
        userMessage,
      ],
      options: {
        temperature: 0.4,
        repeat_penalty: 1.15,
        repeat_last_n: 128,
        num_predict: jsonMode ? 1400 : 600,
      },
      ...(jsonMode ? { format: 'json' } : {}),
    };

    let response;
    try {
      response = await this.fetchImpl(`${this.baseUrl}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal,
      });
    } catch (err) {
      if (isAbortError(err)) {
        throw classifyNetworkError(this.label, err, { isLocalOllama: true, baseUrl: this.baseUrl });
      }
      throw classifyNetworkError(this.label, err, {
        isLocalOllama: true,
        baseUrl: this.baseUrl,
      });
    }

    if (!response.ok) {
      const text = await response.text().catch(() => '');
      throw classifyHttpError(this.label, response.status, text);
    }

    const data = await response.json();
    const text = data?.message?.content?.trim() || '';
    if (!text) {
      throw new ProviderError('Ollama returned an empty response.', {
        code: 'EMPTY_RESPONSE',
        hint: 'Try regenerating or choosing a different local model.',
      });
    }

    return { text, model: targetModel, provider: this.id };
  }

  /**
   * Pulls a model into the local Ollama instance via POST /api/pull (NDJSON stream).
   * @param {string} modelName
   * @param {{
   *   onProgress?: (info: { status: string, completed?: number, total?: number, percent: number | null }) => void,
   *   signal?: AbortSignal
   * }} [options]
   * @returns {Promise<{ model: string, status: string }>}
   */
  async pullModel(modelName, { onProgress, signal } = {}) {
    const target = String(modelName || '').trim();
    if (!target) {
      throw new ProviderError('Specify a model name to pull into Ollama.', {
        code: 'NO_MODEL',
      });
    }

    let response;
    try {
      response = await this.fetchImpl(`${this.baseUrl}/api/pull`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: target, stream: true }),
        signal,
      });
    } catch (err) {
      throw classifyNetworkError(this.label, err, {
        isLocalOllama: true,
        baseUrl: this.baseUrl,
      });
    }

    if (!response.ok) {
      const text = await response.text().catch(() => '');
      throw classifyHttpError(this.label, response.status, text);
    }

    let lastStatus = 'pulling';
    const handleLine = (line) => {
      const trimmed = line.trim();
      if (!trimmed) return;
      let chunk;
      try {
        chunk = JSON.parse(trimmed);
      } catch {
        return;
      }
      if (chunk.error) {
        throw new ProviderError(`Ollama pull failed: ${chunk.error}`, {
          code: 'PULL_FAILED',
          hint: 'Check the model tag name and your internet connection.',
        });
      }
      if (chunk.status) lastStatus = chunk.status;
      const completed = typeof chunk.completed === 'number' ? chunk.completed : undefined;
      const total = typeof chunk.total === 'number' && chunk.total > 0 ? chunk.total : undefined;
      const percent =
        completed !== undefined && total !== undefined
          ? Math.min(100, Math.round((completed / total) * 100))
          : null;
      if (typeof onProgress === 'function') {
        onProgress({ status: lastStatus, completed, total, percent });
      }
    };

    if (response.body && typeof response.body.getReader === 'function') {
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';
          for (const line of lines) handleLine(line);
        }
        if (buffer.trim()) handleLine(buffer);
      } catch (err) {
        if (isAbortError(err)) {
          throw classifyNetworkError(this.label, err, { isLocalOllama: true, baseUrl: this.baseUrl });
        }
        throw err;
      } finally {
        try { reader.releaseLock(); } catch { /* noop */ }
      }
    } else {
      const text = await response.text();
      for (const line of text.split('\n')) handleLine(line);
    }

    return { model: target, status: lastStatus };
  }
}
