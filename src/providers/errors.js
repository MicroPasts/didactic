/**
 * Shared provider error types and helpers for client-side LLM adapters.
 */

export class ProviderError extends Error {
  /**
   * @param {string} message
   * @param {{ code?: string, status?: number, hint?: string, cause?: unknown }} [details]
   */
  constructor(message, details = {}) {
    super(message);
    this.name = 'ProviderError';
    this.code = details.code || 'PROVIDER_ERROR';
    this.status = details.status || null;
    this.hint = details.hint || '';
    if (details.cause !== undefined) {
      this.cause = details.cause;
    }
  }
}

/**
 * Checks whether an error is a user/system AbortError.
 * @param {unknown} err
 * @returns {boolean}
 */
export function isAbortError(err) {
  if (!err || typeof err !== 'object') return false;
  return (
    err.name === 'AbortError' ||
    err.code === 'ABORT_ERR' ||
    (typeof DOMException !== 'undefined' &&
      err instanceof DOMException &&
      err.name === 'AbortError')
  );
}

/**
 * Classifies HTTP status errors into clear, actionable ProviderError messages.
 * @param {string} providerLabel
 * @param {number} status
 * @param {string} bodyText
 * @returns {ProviderError}
 */
export function classifyHttpError(providerLabel, status, bodyText = '') {
  let detail = '';
  try {
    const parsed = JSON.parse(bodyText);
    detail =
      parsed?.error?.message ||
      parsed?.message ||
      (typeof parsed?.error === 'string' ? parsed.error : '');
  } catch {
    detail = bodyText.slice(0, 220).trim();
  }

  if (status === 401 || status === 403) {
    return new ProviderError(
      `${providerLabel} rejected the API key (HTTP ${status}).${detail ? ` ${detail}` : ''}`,
      {
        code: 'AUTH_ERROR',
        status,
        hint: 'Double-check your API key in Provider Settings or generate a new key with your provider.',
      }
    );
  }

  if (status === 429) {
    return new ProviderError(
      `${providerLabel} rate limit or quota exceeded (HTTP 429).${detail ? ` ${detail}` : ''}`,
      {
        code: 'RATE_LIMIT',
        status,
        hint: 'Wait a moment before retrying, switch to a lighter model, or use local Ollama for unlimited offline drafts.',
      }
    );
  }

  if (status === 400 && /multimodal|does not support.*image|vision|image.*not supported/i.test(detail)) {
    return new ProviderError(
      `${providerLabel}: the selected model does not support image inputs (HTTP 400).`,
      {
        code: 'MODEL_NO_VISION',
        status,
        hint: 'Switch to a vision-capable model (e.g. `ollama pull gemma3:4b`, `llama3.2-vision`, `qwen2.5vl`, or `llava`), or click "Remove image" to draft from curatorial metadata only.',
      }
    );
  }

  if (status === 404) {
    return new ProviderError(
      `${providerLabel} endpoint or model not found (HTTP 404).${detail ? ` ${detail}` : ''}`,
      {
        code: 'NOT_FOUND',
        status,
        hint: 'Verify the selected model name and base URL in Provider Settings.',
      }
    );
  }

  if (status >= 500 && /token repeat limit|prediction aborted/i.test(detail)) {
    return new ProviderError(
      `${providerLabel}: model hit a token repetition limit (HTTP ${status}).`,
      {
        code: 'REPEAT_LIMIT',
        status,
        hint: 'Try regenerating an individual card, shortening curatorial notes, or switching to another vision model such as gemma3:4b or qwen2.5vl:7b.',
      }
    );
  }

  return new ProviderError(
    `${providerLabel} request failed (HTTP ${status}).${detail ? ` ${detail}` : ''}`,
    {
      code: 'HTTP_ERROR',
      status,
      hint: 'Check your network connection, model selection, and provider status.',
    }
  );
}

/**
 * Wraps fetch network/CORS failures with actionable browser diagnostics.
 * @param {string} providerLabel
 * @param {unknown} err
 * @param {{ isLocalOllama?: boolean, baseUrl?: string }} [opts]
 * @returns {ProviderError}
 */
export function classifyNetworkError(providerLabel, err, opts = {}) {
  if (isAbortError(err)) {
    return new ProviderError('Generation cancelled.', {
      code: 'ABORTED',
      cause: err,
    });
  }

  if (err instanceof ProviderError) return err;

  if (opts.isLocalOllama) {
    return new ProviderError(
      `Could not reach local Ollama at ${opts.baseUrl || 'http://localhost:11434'}.`,
      {
        code: 'OLLAMA_UNREACHABLE',
        hint: 'Make sure Ollama is running (`ollama serve`) and allows browser CORS requests by setting OLLAMA_ORIGINS="*" (or this page\'s origin) before starting Ollama.',
        cause: err,
      }
    );
  }

  return new ProviderError(
    `Network or CORS error contacting ${providerLabel}.`,
    {
      code: 'NETWORK_OR_CORS',
      hint: 'Check your internet connection and confirm the endpoint supports browser CORS requests.',
      cause: err,
    }
  );
}
