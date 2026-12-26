/**
 * Provider registry and factory for client-side LLM adapters.
 */

import {
  OllamaProvider,
  DEFAULT_OLLAMA_BASE_URL,
  RECOMMENDED_OLLAMA_VISION_MODELS,
} from './ollama.js';
import { GeminiProvider, GEMINI_DEFAULT_MODELS } from './gemini.js';
import { ClaudeProvider, CLAUDE_DEFAULT_MODELS } from './claude.js';
import { OpenAICompatProvider, DEFAULT_OPENAI_BASE_URL, OPENAI_DEFAULT_MODELS } from './openai-compat.js';
import { ProviderError, isAbortError } from './errors.js';

export {
  OllamaProvider,
  GeminiProvider,
  ClaudeProvider,
  OpenAICompatProvider,
  ProviderError,
  isAbortError,
  DEFAULT_OLLAMA_BASE_URL,
  RECOMMENDED_OLLAMA_VISION_MODELS,
  DEFAULT_OPENAI_BASE_URL,
  GEMINI_DEFAULT_MODELS,
  CLAUDE_DEFAULT_MODELS,
  OPENAI_DEFAULT_MODELS,
};

export const PROVIDER_META = {
  ollama: {
    id: 'ollama',
    label: 'Ollama (Local)',
    shortLabel: 'Ollama',
    requiresKey: false,
    supportsBaseUrl: true,
    defaultBaseUrl: DEFAULT_OLLAMA_BASE_URL,
    defaultModels: [],
    sovereigntyNote: '100% local & offline — no data leaves your machine.',
  },
  gemini: {
    id: 'gemini',
    label: 'Google Gemini',
    shortLabel: 'Gemini',
    requiresKey: true,
    supportsBaseUrl: false,
    defaultBaseUrl: '',
    defaultModels: GEMINI_DEFAULT_MODELS,
    sovereigntyNote: 'Sent directly from your browser to Google Gemini API.',
  },
  claude: {
    id: 'claude',
    label: 'Anthropic Claude',
    shortLabel: 'Claude',
    requiresKey: true,
    supportsBaseUrl: false,
    defaultBaseUrl: '',
    defaultModels: CLAUDE_DEFAULT_MODELS,
    sovereigntyNote: 'Sent directly from your browser to Anthropic API.',
  },
  'openai-compat': {
    id: 'openai-compat',
    label: 'OpenAI-Compatible',
    shortLabel: 'OpenAI / Local',
    requiresKey: true,
    supportsBaseUrl: true,
    defaultBaseUrl: DEFAULT_OPENAI_BASE_URL,
    defaultModels: OPENAI_DEFAULT_MODELS,
    sovereigntyNote: 'Sent directly from your browser to your configured endpoint (OpenAI, OpenRouter, LM Studio, or vLLM).',
  },
};

/**
 * Instantiates a provider adapter by ID.
 * @param {string} providerId
 * @param {Record<string, any>} [config]
 */
export function createProvider(providerId, config = {}) {
  switch (providerId) {
    case 'ollama':
      return new OllamaProvider(config);
    case 'gemini':
      return new GeminiProvider(config);
    case 'claude':
      return new ClaudeProvider(config);
    case 'openai-compat':
      return new OpenAICompatProvider(config);
    default:
      throw new ProviderError(`Unsupported provider: ${providerId}`, {
        code: 'UNKNOWN_PROVIDER',
      });
  }
}
