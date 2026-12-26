/**
 * Sanitization, safe text rendering, and strict filename/URL helpers.
 * Zero external dependencies.
 */

const HTML_ESCAPE_MAP = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
  '`': '&#96;',
};

/**
 * Escapes HTML special characters for safe interpolation into markup.
 * @param {unknown} value
 * @returns {string}
 */
export function escapeHtml(value) {
  if (value === null || value === undefined) return '';
  return String(value).replace(/[&<>"'`]/g, (ch) => HTML_ESCAPE_MAP[ch]);
}

/**
 * Strips ASCII control characters (except tab/newline) and trims a string.
 * @param {unknown} value
 * @returns {string}
 */
export function cleanText(value) {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim();
}

/**
 * Converts a string into a safe download filename stem (no path separators or reserved chars).
 * @param {unknown} raw
 * @param {string} [fallback='museum-object']
 * @returns {string}
 */
export function sanitizeFilename(raw, fallback = 'museum-object') {
  const cleaned = cleanText(raw)
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/^[-._]+|[-._]+$/g, '')
    .slice(0, 80);
  return cleaned || fallback;
}

/**
 * Validates and normalizes an external URL, permitting only http: and https: protocols.
 * Returns null if the URL is invalid or uses a disallowed scheme (e.g. javascript:, data:).
 * @param {unknown} raw
 * @param {{ allowLocalhost?: boolean }} [options]
 * @returns {string | null}
 */
export function sanitizeUrl(raw, options = {}) {
  const { allowLocalhost = true } = options;
  const trimmed = cleanText(raw);
  if (!trimmed) return null;

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    if (!allowLocalhost) {
      const host = parsed.hostname.toLowerCase();
      if (host === 'localhost' || host === '127.0.0.1' || host === '::1') {
        return null;
      }
    }
    return parsed.href;
  } catch {
    return null;
  }
}

/**
 * Removes trailing slashes from an API base URL after validating it.
 * @param {unknown} raw
 * @returns {string | null}
 */
export function normalizeBaseUrl(raw) {
  const valid = sanitizeUrl(raw, { allowLocalhost: true });
  if (!valid) return null;
  return valid.replace(/\/+$/, '');
}
