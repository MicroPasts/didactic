/**
 * Anthropic Claude API client-side adapter.
 * Uses `anthropic-dangerous-direct-browser-access: true` for direct browser calls
 * and supports multimodal base64 image blocks.
 */

import { ProviderError, classifyHttpError, classifyNetworkError } from './errors.js';

export const CLAUDE_BASE_URL = 'https://api.anthropic.com/v1';

export const CLAUDE_DEFAULT_MODELS = [
  { id: 'claude-sonnet-5-6', label: 'Claude Sonnet 5.6 (vision)', vision: true },
  { id: 'claude-haiku-5-5', label: 'Claude Haiku 5.5 (vision)', vision: true },
  { id: 'claude-opus-5-6', label: 'Claude Opus 5.6 (vision)', vision: true },
];

export class ClaudeProvider {
  /**
   * @param {{ apiKey?: string, model?: string, baseUrl?: string, fetchImpl?: typeof fetch }} [config]
   */
  constructor(config = {}) {
    this.id = 'claude';
    this.label = 'Anthropic Claude';
    this.apiKey = (config.apiKey || '').trim();
    this.model = config.model || CLAUDE_DEFAULT_MODELS[0].id;
    this.baseUrl = (config.baseUrl || CLAUDE_BASE_URL).replace(/\/+$/, '');
    this.fetchImpl = config.fetchImpl || globalThis.fetch.bind(globalThis);
  }

  /**
   * Lists Anthropic models via /v1/models (verifying the API key), with fallback to curated defaults.
   * @param {{ signal?: AbortSignal }} [options]
   */
  async listModels({ signal } = {}) {
    if (!this.apiKey) {
      throw new ProviderError('Anthropic API key is required.', {
        code: 'MISSING_API_KEY',
        hint: 'Open Provider Settings and enter your Anthropic API key.',
      });
    }

    let response;
    try {
      response = await this.fetchImpl(`${this.baseUrl}/models`, {
        method: 'GET',
        headers: {
          'x-api-key': this.apiKey,
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true',
        },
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
    const models = (data?.data || [])
      .map((m) => ({
        id: m.id,
        label: `${m.display_name || m.id} (vision)`,
        vision: true,
      }))
      .filter((m) => m.id);

    return models.length > 0 ? models : CLAUDE_DEFAULT_MODELS;
  }

  /**
   * Generates text via Anthropic /v1/messages.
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
    signal,
  }) {
    if (!this.apiKey) {
      throw new ProviderError('Anthropic API key is required.', {
        code: 'MISSING_API_KEY',
        hint: 'Open Provider Settings and enter your Anthropic API key.',
      });
    }

    const targetModel = model || this.model || CLAUDE_DEFAULT_MODELS[0].id;
    const content = [];

    if (imageBase64) {
      const safeMime = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'].includes(mimeType)
        ? mimeType
        : 'image/jpeg';
      content.push({
        type: 'image',
        source: {
          type: 'base64',
          media_type: safeMime,
          data: imageBase64,
        },
      });
    }

    content.push({ type: 'text', text: userPrompt });

    const body = {
      model: targetModel,
      max_tokens: 1400,
      ...(systemPrompt ? { system: systemPrompt } : {}),
      messages: [{ role: 'user', content }],
    };

    let response;
    try {
      response = await this.fetchImpl(`${this.baseUrl}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': this.apiKey,
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true',
        },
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
    const text = (data?.content || [])
      .filter((block) => block.type === 'text')
      .map((block) => block.text || '')
      .join('')
      .trim();

    if (!text) {
      throw new ProviderError('Claude returned an empty response.', {
        code: 'EMPTY_RESPONSE',
        hint: 'Try regenerating or switching models.',
      });
    }

    return { text, model: targetModel, provider: this.id };
  }
}
