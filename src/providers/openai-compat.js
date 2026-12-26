/**
 * Generic OpenAI-compatible client-side adapter.
 * Works with OpenAI, OpenRouter, LM Studio, local vLLM, or any /v1/chat/completions endpoint.
 */

import { normalizeBaseUrl } from '../sanitize.js';
import { ProviderError, classifyHttpError, classifyNetworkError } from './errors.js';

export const DEFAULT_OPENAI_BASE_URL = 'https://api.openai.com/v1';

export const OPENAI_DEFAULT_MODELS = [
  { id: 'gpt-4o-mini', label: 'gpt-4o-mini (vision)', vision: true },
  { id: 'gpt-4o', label: 'gpt-4o (vision)', vision: true },
  { id: 'gpt-4.1-mini', label: 'gpt-4.1-mini (vision)', vision: true },
];

export class OpenAICompatProvider {
  /**
   * @param {{ apiKey?: string, baseUrl?: string, model?: string, fetchImpl?: typeof fetch }} [config]
   */
  constructor(config = {}) {
    this.id = 'openai-compat';
    this.label = 'OpenAI-Compatible';
    this.apiKey = (config.apiKey || '').trim();
    this.baseUrl =
      normalizeBaseUrl(config.baseUrl || DEFAULT_OPENAI_BASE_URL) || DEFAULT_OPENAI_BASE_URL;
    this.model = config.model || OPENAI_DEFAULT_MODELS[0].id;
    this.fetchImpl = config.fetchImpl || globalThis.fetch.bind(globalThis);
  }

  _isLocalEndpoint() {
    return /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?/i.test(this.baseUrl);
  }

  _headers() {
    const headers = { 'Content-Type': 'application/json' };
    if (this.apiKey) {
      headers.Authorization = `Bearer ${this.apiKey}`;
    }
    return headers;
  }

  /**
   * Lists models from GET {baseUrl}/models.
   * @param {{ signal?: AbortSignal }} [options]
   */
  async listModels({ signal } = {}) {
    if (!this.apiKey && !this._isLocalEndpoint()) {
      throw new ProviderError('API key is required for remote OpenAI-compatible endpoints.', {
        code: 'MISSING_API_KEY',
        hint: 'Enter your API key in Provider Settings, or point Base URL to a local server (e.g. LM Studio at http://localhost:1234/v1).',
      });
    }

    let response;
    try {
      response = await this.fetchImpl(`${this.baseUrl}/models`, {
        method: 'GET',
        headers: this._headers(),
        signal,
      });
    } catch (err) {
      throw classifyNetworkError(this.label, err);
    }

    if (!response.ok) {
      const text = await response.text().catch(() => '');
      throw classifyHttpError(this.label, response.status, text);
    }

    const data = await response.json();
    const raw = Array.isArray(data?.data) ? data.data : [];
    const models = raw
      .map((m) => ({
        id: m.id,
        label: m.id,
        vision: /gpt-4|gpt-5|vision|vl|claude|gemini|pixtral|llava|o1|o3|o4/i.test(m.id || ''),
      }))
      .filter((m) => m.id)
      .sort((a, b) => Number(b.vision) - Number(a.vision) || a.id.localeCompare(b.id));

    return models.length > 0 ? models : OPENAI_DEFAULT_MODELS;
  }

  /**
   * Generates text via POST {baseUrl}/chat/completions.
   * @param {{
   *   systemPrompt: string,
   *   userPrompt: string,
   *   imageBase64?: string | null,
   *   mimeType?: string | null,
   *   model?: string,
   *   jsonMode?: boolean,
   *   signal?: AbortSignal
   * }} params
   */
  async generate({
    systemPrompt,
    userPrompt,
    imageBase64 = null,
    mimeType = 'image/jpeg',
    model,
    jsonMode = false,
    signal,
  }) {
    if (!this.apiKey && !this._isLocalEndpoint()) {
      throw new ProviderError('API key is required for remote OpenAI-compatible endpoints.', {
        code: 'MISSING_API_KEY',
        hint: 'Enter your API key in Provider Settings, or use a local endpoint such as LM Studio or vLLM.',
      });
    }

    const targetModel = model || this.model || OPENAI_DEFAULT_MODELS[0].id;
    let userContent;

    if (imageBase64) {
      userContent = [
        { type: 'text', text: userPrompt },
        {
          type: 'image_url',
          image_url: {
            url: `data:${mimeType || 'image/jpeg'};base64,${imageBase64}`,
          },
        },
      ];
    } else {
      userContent = userPrompt;
    }

    const body = {
      model: targetModel,
      temperature: 0.4,
      messages: [
        ...(systemPrompt ? [{ role: 'system', content: systemPrompt }] : []),
        { role: 'user', content: userContent },
      ],
      ...(jsonMode ? { response_format: { type: 'json_object' } } : {}),
    };

    let response;
    try {
      response = await this.fetchImpl(`${this.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: this._headers(),
        body: JSON.stringify(body),
        signal,
      });
    } catch (err) {
      throw classifyNetworkError(this.label, err);
    }

    if (!response.ok) {
      const text = await response.text().catch(() => '');
      throw classifyHttpError(this.label, response.status, text);
    }

    const data = await response.json();
    const choiceContent = data?.choices?.[0]?.message?.content;
    const text = Array.isArray(choiceContent)
      ? choiceContent.map((p) => p.text || '').join('').trim()
      : String(choiceContent || '').trim();

    if (!text) {
      throw new ProviderError('Provider returned an empty response.', {
        code: 'EMPTY_RESPONSE',
        hint: 'Try regenerating or selecting another model.',
      });
    }

    return { text, model: targetModel, provider: this.id };
  }
}
