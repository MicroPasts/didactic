/**
 * Google Gemini API client-side adapter.
 * Supports multimodal base64 image input and optional structured JSON output.
 */

import { ProviderError, classifyHttpError, classifyNetworkError } from './errors.js';

export const GEMINI_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta';

export const GEMINI_DEFAULT_MODELS = [
  { id: 'gemini-3.5-flash-lite', label: 'Gemini 3.5 Flash-Lite (vision)', vision: true },
  { id: 'gemini-3.5-flash', label: 'Gemini 3.5 Flash (vision)', vision: true },
  { id: 'gemini-3.5-pro', label: 'Gemini 3.5 Pro (vision)', vision: true },
];

export class GeminiProvider {
  /**
   * @param {{ apiKey?: string, model?: string, baseUrl?: string, fetchImpl?: typeof fetch }} [config]
   */
  constructor(config = {}) {
    this.id = 'gemini';
    this.label = 'Google Gemini';
    this.apiKey = (config.apiKey || '').trim();
    this.model = config.model || GEMINI_DEFAULT_MODELS[0].id;
    this.baseUrl = (config.baseUrl || GEMINI_BASE_URL).replace(/\/+$/, '');
    this.fetchImpl = config.fetchImpl || globalThis.fetch.bind(globalThis);
  }

  /**
   * Lists available Gemini models using the user's API key, falling back to curated defaults.
   * @param {{ signal?: AbortSignal }} [options]
   */
  async listModels({ signal } = {}) {
    if (!this.apiKey) {
      throw new ProviderError('Gemini API key is required.', {
        code: 'MISSING_API_KEY',
        hint: 'Open Provider Settings and enter your Google AI Studio API key.',
      });
    }

    let response;
    try {
      response = await this.fetchImpl(
        `${this.baseUrl}/models?key=${encodeURIComponent(this.apiKey)}`,
        { method: 'GET', signal }
      );
    } catch (err) {
      throw classifyNetworkError(this.label, err);
    }

    if (!response.ok) {
      const text = await response.text().catch(() => '');
      throw classifyHttpError(this.label, response.status, text);
    }

    const data = await response.json();
    const models = (data?.models || [])
      .filter((m) => Array.isArray(m.supportedGenerationMethods) && m.supportedGenerationMethods.includes('generateContent'))
      .map((m) => {
        const id = String(m.name || '').replace(/^models\//, '');
        return {
          id,
          label: `${m.displayName || id} (vision)`,
          vision: true,
        };
      })
      .filter((m) => m.id.startsWith('gemini-'))
      .sort((a, b) => b.id.localeCompare(a.id, undefined, { numeric: true }));

    return models.length > 0 ? models : GEMINI_DEFAULT_MODELS;
  }

  /**
   * Generates text via Gemini generateContent endpoint.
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
    if (!this.apiKey) {
      throw new ProviderError('Gemini API key is required.', {
        code: 'MISSING_API_KEY',
        hint: 'Open Provider Settings and enter your Gemini API key.',
      });
    }

    const targetModel = model || this.model || GEMINI_DEFAULT_MODELS[0].id;
    const parts = [];

    if (imageBase64) {
      parts.push({
        inlineData: {
          mimeType: mimeType || 'image/jpeg',
          data: imageBase64,
        },
      });
    }
    parts.push({ text: userPrompt });

    const body = {
      ...(systemPrompt
        ? { systemInstruction: { parts: [{ text: systemPrompt }] } }
        : {}),
      contents: [{ role: 'user', parts }],
      generationConfig: {
        temperature: 0.4,
        ...(jsonMode ? { responseMimeType: 'application/json' } : {}),
      },
    };

    let response;
    try {
      response = await this.fetchImpl(
        `${this.baseUrl}/models/${encodeURIComponent(targetModel)}:generateContent?key=${encodeURIComponent(this.apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
          signal,
        }
      );
    } catch (err) {
      throw classifyNetworkError(this.label, err);
    }

    if (!response.ok) {
      const text = await response.text().catch(() => '');
      throw classifyHttpError(this.label, response.status, text);
    }

    const data = await response.json();
    const text = (data?.candidates?.[0]?.content?.parts || [])
      .map((p) => p.text || '')
      .join('')
      .trim();

    if (!text) {
      throw new ProviderError('Gemini returned an empty response.', {
        code: 'EMPTY_RESPONSE',
        hint: 'The response may have been filtered or empty. Try adjusting the curatorial notes or regenerating.',
      });
    }

    return { text, model: targetModel, provider: this.id };
  }
}
