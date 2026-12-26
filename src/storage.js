/**
 * Client-side storage helper for API keys and provider settings.
 * Supports 'memory' (default, zero persistence), 'session' (sessionStorage),
 * and 'local' (localStorage), plus an explicit clearKeys() method.
 */

const KEYS_STORAGE_KEY = 'didactic_workbench_keys_v1';
const SETTINGS_STORAGE_KEY = 'didactic_workbench_settings_v1';

/**
 * Safely returns a Web Storage instance or null if unavailable.
 * @param {'session' | 'local'} mode
 * @returns {Storage | null}
 */
function getWebStorage(mode) {
  try {
    if (mode === 'session' && typeof sessionStorage !== 'undefined') return sessionStorage;
    if (mode === 'local' && typeof localStorage !== 'undefined') return localStorage;
  } catch {
    return null;
  }
  return null;
}

/**
 * Loads persisted API keys from sessionStorage or localStorage.
 * @returns {{ storageMode: 'memory' | 'session' | 'local', keys: Record<string, string> }}
 */
export function loadStoredKeys() {
  for (const mode of /** @type {const} */ (['session', 'local'])) {
    const store = getWebStorage(mode);
    if (!store) continue;
    try {
      const raw = store.getItem(KEYS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          return { storageMode: mode, keys: parsed };
        }
      }
    } catch {
      // Ignore malformed storage entries
    }
  }
  return { storageMode: 'memory', keys: {} };
}

/**
 * Saves API keys according to the user's chosen storage mode.
 * Always clears the other storage tier so stale keys are never left behind.
 * @param {'memory' | 'session' | 'local'} mode
 * @param {Record<string, string>} keys
 */
export function saveStoredKeys(mode, keys) {
  const session = getWebStorage('session');
  const local = getWebStorage('local');

  if (mode === 'memory') {
    try { session?.removeItem(KEYS_STORAGE_KEY); } catch { /* noop */ }
    try { local?.removeItem(KEYS_STORAGE_KEY); } catch { /* noop */ }
    return;
  }

  const target = mode === 'local' ? local : session;
  const other = mode === 'local' ? session : local;

  try { other?.removeItem(KEYS_STORAGE_KEY); } catch { /* noop */ }
  try {
    target?.setItem(KEYS_STORAGE_KEY, JSON.stringify(keys || {}));
  } catch {
    // Storage quota or privacy mode — keys remain in memory for this session
  }
}

/**
 * Immediately wipes all stored API keys from both sessionStorage and localStorage.
 */
export function clearAllStoredKeys() {
  try { getWebStorage('session')?.removeItem(KEYS_STORAGE_KEY); } catch { /* noop */ }
  try { getWebStorage('local')?.removeItem(KEYS_STORAGE_KEY); } catch { /* noop */ }
}

/**
 * Loads non-secret provider preferences (active provider, base URLs, reading level).
 * @returns {Record<string, any>}
 */
export function loadPreferences() {
  const store = getWebStorage('local') || getWebStorage('session');
  if (!store) return {};
  try {
    const raw = store.getItem(SETTINGS_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

/**
 * Saves non-secret provider preferences.
 * @param {Record<string, any>} prefs
 */
export function savePreferences(prefs) {
  const store = getWebStorage('local') || getWebStorage('session');
  if (!store) return;
  try {
    store.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(prefs || {}));
  } catch {
    // Ignore storage errors in private browsing
  }
}
