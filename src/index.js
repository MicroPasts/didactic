/**
 * MuseumLabelWorkbench — Thin public orchestrator for the client-side
 * Museum Label, Alt-Text & Extended Description Workbench.
 *
 * Framework-agnostic ES module with AbortController guards, Object URL cleanup,
 * and clean destroy() lifecycle.
 */

import './style.css';
import {
  ARTIFACT_DEFINITIONS,
  ARTIFACT_IDS,
  READING_LEVELS,
  buildAllArtifactsJsonPrompt,
  buildArtifactPrompt,
  getDefaultPromptMap,
  parseAllArtifactsJson,
} from './prompts.js';
import {
  DEFAULT_OLLAMA_BASE_URL,
  DEFAULT_OPENAI_BASE_URL,
  PROVIDER_META,
  ProviderError,
  createProvider,
  isAbortError,
} from './providers/index.js';
import { analyzeText } from './readability.js';
import {
  copyToClipboard,
  downloadFile,
  toCSV,
  toIIIFPresentation3,
  toJSON,
  toMarkdown,
} from './export.js';
import { importFromUrl, resizeImageBlob } from './media.js';
import { escapeHtml, sanitizeFilename } from './sanitize.js';
import {
  clearAllStoredKeys,
  loadPreferences,
  loadStoredKeys,
  savePreferences,
  saveStoredKeys,
} from './storage.js';
import { renderWorkbenchTemplate } from './template.js';

export {
  ARTIFACT_DEFINITIONS,
  READING_LEVELS,
  analyzeText,
  toMarkdown,
  toCSV,
  toJSON,
  toIIIFPresentation3,
  createProvider,
  ProviderError,
};

let instanceCounter = 0;

const SAMPLE_IIIF_URL =
  'https://micropasts.github.io/iiif-viewer/examples/caryatid-manifest.json';

const SAMPLE_OBJECT = {
  title: 'Tin-glazed earthenware albarello (apothecary jar)',
  date: 'c. 1520–1540',
  medium: 'Tin-glazed earthenware (maiolica) with cobalt blue and ochre pigments',
  provenance: 'Faenza, Emilia-Romagna, Italy; acquired 1908',
  dimensions: 'H. 24.5 cm; Diam. 12.2 cm',
  accessionNumber: 'CER-1908-042',
  curatorialNotes:
    'Waisted cylindrical pharmacy jar designed to be gripped easily with one hand on an apothecary shelf. A scroll band across the belly carries the Latin inscription "UNG. ROSATUM" (rose ointment), used in Renaissance medicine to soothe inflammation and burns. Minor glaze chips around the rim and foot show regular workshop handling.',
};

export class MuseumLabelWorkbench {
  /**
   * @param {HTMLElement | string} target - Container element or CSS selector.
   * @param {{
   *   defaultProvider?: 'ollama' | 'gemini' | 'claude' | 'openai-compat',
   *   ollamaBaseUrl?: string,
   *   openaiBaseUrl?: string,
   *   readingLevel?: 'ks2' | 'ks3' | 'general' | 'specialist',
   *   autoDetectOllama?: boolean,
   *   showThemeToggle?: boolean,
   *   maxImageDimension?: number,
   *   fetchImpl?: typeof fetch,
   *   onChange?: (state: Record<string, any>) => void
   * }} [options]
   */
  constructor(target, options = {}) {
    const container =
      typeof target === 'string' ? document.querySelector(target) : target;
    if (!container || !(container instanceof HTMLElement)) {
      throw new Error('MuseumLabelWorkbench requires a valid DOM container element or selector.');
    }

    this.container = container;
    this.instanceId = `mlw-${++instanceCounter}`;
    this._destroyed = false;

    const savedPrefs = loadPreferences();
    const { storageMode, keys } = loadStoredKeys();

    this.options = {
      defaultProvider: options.defaultProvider || savedPrefs.provider || 'ollama',
      ollamaBaseUrl: options.ollamaBaseUrl || savedPrefs.ollamaBaseUrl || DEFAULT_OLLAMA_BASE_URL,
      openaiBaseUrl: options.openaiBaseUrl || savedPrefs.openaiBaseUrl || DEFAULT_OPENAI_BASE_URL,
      readingLevel: options.readingLevel || savedPrefs.readingLevel || 'general',
      autoDetectOllama: options.autoDetectOllama !== false,
      showThemeToggle: options.showThemeToggle !== false,
      maxImageDimension: options.maxImageDimension || 1280,
      sampleIiifUrl: options.sampleIiifUrl || SAMPLE_IIIF_URL,
      fetchImpl: options.fetchImpl || undefined,
      onChange: typeof options.onChange === 'function' ? options.onChange : null,
    };

    this.state = {
      provider: PROVIDER_META[this.options.defaultProvider] ? this.options.defaultProvider : 'ollama',
      storageMode,
      apiKeys: {
        gemini: keys.gemini || '',
        claude: keys.claude || '',
        'openai-compat': keys['openai-compat'] || '',
      },
      baseUrls: {
        ollama: this.options.ollamaBaseUrl,
        'openai-compat': this.options.openaiBaseUrl,
      },
      modelsByProvider: {
        ollama: [],
        gemini: [...PROVIDER_META.gemini.defaultModels],
        claude: [...PROVIDER_META.claude.defaultModels],
        'openai-compat': [...PROVIDER_META['openai-compat'].defaultModels],
      },
      selectedModels: {
        ollama: savedPrefs.models?.ollama || '',
        gemini:
          savedPrefs.models?.gemini &&
          !/^gemini-(1\.5|2\.0|2\.5)-/.test(savedPrefs.models.gemini)
            ? savedPrefs.models.gemini
            : PROVIDER_META.gemini.defaultModels[0].id,
        claude:
          savedPrefs.models?.claude &&
          !/^claude-(3-|sonnet-4-20250514|opus-4-20250514)/.test(savedPrefs.models.claude)
            ? savedPrefs.models.claude
            : PROVIDER_META.claude.defaultModels[0].id,
        'openai-compat':
          savedPrefs.models?.['openai-compat'] || PROVIDER_META['openai-compat'].defaultModels[0].id,
      },
      customModels: {
        ollama: '',
        gemini: '',
        claude: '',
        'openai-compat': '',
      },
      readingLevel: READING_LEVELS[this.options.readingLevel] ? this.options.readingLevel : 'general',
      prompts: getDefaultPromptMap(),
      metadata: {
        title: '',
        date: '',
        medium: '',
        provenance: '',
        dimensions: '',
        accessionNumber: '',
        curatorialNotes: '',
        imageUrl: '',
      },
      image: null, // { base64, mimeType, width, height, previewUrl, byteSize }
      outputs: {
        altText: '',
        extendedDescription: '',
        galleryLabel: '',
        familyAudio: '',
      },
      connectionStatus: 'idle', // 'idle' | 'checking' | 'connected' | 'needs-key' | 'error'
      connectionLabel: 'Not checked',
      isGenerating: false,
      generatingCard: null,
    };

    /** @type {AbortController | null} */
    this._activeGenerationController = null;
    /** @type {AbortController | null} */
    this._activeDetectController = null;
    /** @type {AbortController | null} */
    this._activeImportController = null;
    /** @type {AbortController | null} */
    this._activePullController = null;
    /** @type {Array<() => void>} */
    this._cleanups = [];

    this._mount();
    if (this.options.autoDetectOllama && this.state.provider === 'ollama') {
      void this.detectModels({ silent: true });
    } else {
      this._syncConnectionBadgeForProvider();
    }
  }

  _mount() {
    this.container.innerHTML = renderWorkbenchTemplate({
      instanceId: this.instanceId,
      showThemeToggle: this.options.showThemeToggle,
    });

    this.root = this.container.querySelector('.mlw-root');
    this._bindEvents();
    this._syncAllUI();
  }

  _on(el, event, handler, opts) {
    if (!el) return;
    el.addEventListener(event, handler, opts);
    this._cleanups.push(() => el.removeEventListener(event, handler, opts));
  }

  _q(selector) {
    return this.root?.querySelector(selector) || null;
  }

  _qa(selector) {
    return this.root ? Array.from(this.root.querySelectorAll(selector)) : [];
  }

  _bindEvents() {
    // Delegated click handler
    this._on(this.root, 'click', (e) => {
      const btn = e.target.closest('[data-action]');
      if (!btn || !this.root.contains(btn)) return;
      const action = btn.dataset.action;

      switch (action) {
        case 'select-provider':
          this.setProvider(btn.dataset.provider);
          break;
        case 'test-provider':
          void this.detectModels({ silent: false });
          break;
        case 'toggle-settings':
          this._toggleDrawer('settings-drawer', btn);
          break;
        case 'toggle-prompts':
          this._toggleDrawer('prompts-drawer', btn);
          break;
        case 'toggle-theme':
          this._toggleTheme();
          break;
        case 'clear-keys':
          this.clearKeys();
          break;
        case 'toggle-key-visibility':
          this._toggleKeyVisibility(btn);
          break;
        case 'reset-prompts':
          this.state.prompts = getDefaultPromptMap();
          this._syncPromptsUI();
          this._announce('Prompt templates reset to defaults.');
          break;
        case 'dismiss-error':
          this._clearError();
          break;
        case 'pull-ollama-model':
          void this.pullOllamaModel();
          break;
        case 'cancel-pull':
          this.cancelPull();
          break;
        case 'quick-pull-vision': {
          const settingsDrawer = this._q('[data-role="settings-drawer"]');
          const settingsBtn = this._q('[data-action="toggle-settings"]');
          if (settingsDrawer && settingsDrawer.hidden) {
            settingsDrawer.hidden = false;
            settingsBtn?.setAttribute('aria-expanded', 'true');
          }
          void this.pullOllamaModel('gemma3:4b');
          break;
        }
        case 'remove-image':
          this._clearImage();
          break;
        case 'import-url':
          void this._handleUrlImport();
          break;
        case 'load-sample-iiif':
          void this._loadSampleIiif();
          break;
        case 'load-sample':
          this._loadSampleObject();
          break;
        case 'generate-all':
          void this.generateAll();
          break;
        case 'cancel-generation':
          this.cancelGeneration();
          break;
        case 'reset-workbench':
          this.reset();
          break;
        case 'regenerate-card':
          void this.generateCard(btn.dataset.artifact);
          break;
        case 'copy-card':
          void this._copyArtifact(btn.dataset.artifact, btn);
          break;
        case 'export':
          void this._handleExport(btn.dataset.format, btn);
          break;
        default:
          break;
      }
    });

    // Model select
    const modelSelect = this._q('[data-role="model-select"]');
    this._on(modelSelect, 'change', () => {
      this.state.selectedModels[this.state.provider] = modelSelect.value;
      this._persistPreferences();
    });

    // Custom model override
    const customModelInput = this._q('[data-role="custom-model-input"]');
    this._on(customModelInput, 'input', () => {
      this.state.customModels[this.state.provider] = customModelInput.value.trim();
    });

    // API key input
    const apiKeyInput = this._q('[data-role="api-key-input"]');
    this._on(apiKeyInput, 'input', () => {
      const p = this.state.provider;
      if (PROVIDER_META[p]?.requiresKey) {
        this.state.apiKeys[p] = apiKeyInput.value.trim();
        saveStoredKeys(this.state.storageMode, this.state.apiKeys);
        this._syncConnectionBadgeForProvider();
      }
    });

    // Base URL input
    const baseUrlInput = this._q('[data-role="base-url-input"]');
    this._on(baseUrlInput, 'input', () => {
      const p = this.state.provider;
      if (PROVIDER_META[p]?.supportsBaseUrl) {
        this.state.baseUrls[p] = baseUrlInput.value.trim();
        this._persistPreferences();
      }
    });

    // Key storage mode
    const storageSelect = this._q('[data-role="storage-mode"]');
    this._on(storageSelect, 'change', () => {
      this.state.storageMode = storageSelect.value;
      saveStoredKeys(this.state.storageMode, this.state.apiKeys);
      this._announce(`Key storage mode set to ${this.state.storageMode}.`);
    });

    // Reading level
    const readingSelect = this._q('[data-role="reading-level"]');
    this._on(readingSelect, 'change', () => {
      this.state.readingLevel = readingSelect.value;
      this._persistPreferences();
    });

    // Metadata inputs
    for (const el of this._qa('[data-meta]')) {
      this._on(el, 'input', () => {
        this.state.metadata[el.dataset.meta] = el.value;
        this._emitChange();
      });
    }

    // Prompt editor inputs
    for (const el of this._qa('[data-prompt-field]')) {
      this._on(el, 'input', () => {
        this.state.prompts[el.dataset.promptField] = el.value;
      });
    }

    // Output textareas (live editing + readability metrics)
    for (const el of this._qa('[data-output]')) {
      this._on(el, 'input', () => {
        const id = el.dataset.output;
        this.state.outputs[id] = el.value;
        this._updateCardMetrics(id);
        this._emitChange();
      });
    }

    // File input & Drag-and-drop
    const fileInput = this._q('[data-role="file-input"]');
    this._on(fileInput, 'change', () => {
      const file = fileInput.files?.[0];
      if (file) void this._handleImageFile(file);
      fileInput.value = '';
    });

    const dropzone = this._q('[data-role="dropzone"]');
    this._on(dropzone, 'dragover', (e) => {
      e.preventDefault();
      dropzone.dataset.dragActive = 'true';
    });
    this._on(dropzone, 'dragleave', () => {
      dropzone.dataset.dragActive = 'false';
    });
    this._on(dropzone, 'drop', (e) => {
      e.preventDefault();
      dropzone.dataset.dragActive = 'false';
      const file = e.dataTransfer?.files?.[0];
      if (file) void this._handleImageFile(file);
    });

    // Keyboard shortcuts: Cmd/Ctrl+Enter to generate, Escape to close drawers
    this._on(this.root, 'keydown', (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
        e.preventDefault();
        void this.generateAll();
      } else if (e.key === 'Escape') {
        this._closeDrawers();
      }
    });
  }

  _toggleDrawer(role, triggerBtn) {
    const drawer = this._q(`[data-role="${role}"]`);
    if (!drawer) return;
    const willOpen = drawer.hidden;
    drawer.hidden = !willOpen;
    if (triggerBtn) triggerBtn.setAttribute('aria-expanded', String(willOpen));
  }

  _closeDrawers() {
    for (const [role, action] of [
      ['settings-drawer', 'toggle-settings'],
      ['prompts-drawer', 'toggle-prompts'],
    ]) {
      const drawer = this._q(`[data-role="${role}"]`);
      const btn = this._q(`[data-action="${action}"]`);
      if (drawer && !drawer.hidden) {
        drawer.hidden = true;
        btn?.setAttribute('aria-expanded', 'false');
      }
    }
  }

  _toggleTheme() {
    const target = document.documentElement;
    const isDark = target.classList.toggle('dark');
    this._syncThemeButton(isDark);
    this._announce(isDark ? 'Dark mode enabled.' : 'Light mode enabled.');
  }

  _syncThemeButton(isDark = document.documentElement.classList.contains('dark')) {
    const btn = this._q('[data-action="toggle-theme"]');
    if (!btn) return;
    const label = isDark ? 'Switch to light mode' : 'Switch to dark mode';
    btn.setAttribute('aria-label', label);
    btn.setAttribute('title', label);
    btn.setAttribute('aria-pressed', String(isDark));
  }

  _toggleKeyVisibility(btn) {
    const input = this._q('[data-role="api-key-input"]');
    if (!input) return;
    const showing = input.type === 'text';
    input.type = showing ? 'password' : 'text';
    btn.textContent = showing ? 'Show' : 'Hide';
  }

  _syncAllUI() {
    this._syncProviderUI();
    this._syncPromptsUI();
    this._syncMetadataUI();
    this._syncOutputsUI();
    const readingSelect = this._q('[data-role="reading-level"]');
    if (readingSelect) readingSelect.value = this.state.readingLevel;
    const storageSelect = this._q('[data-role="storage-mode"]');
    if (storageSelect) storageSelect.value = this.state.storageMode;
    this._syncThemeButton();
  }

  _syncProviderUI() {
    const p = this.state.provider;
    const meta = PROVIDER_META[p];

    for (const btn of this._qa('[data-action="select-provider"]')) {
      btn.setAttribute('aria-pressed', String(btn.dataset.provider === p));
    }

    const note = this._q('[data-role="sovereignty-note"]');
    if (note) note.textContent = meta.sovereigntyNote;

    const apiKeyGroup = this._q('[data-role="api-key-group"]');
    const apiKeyInput = this._q('[data-role="api-key-input"]');
    const apiKeyLabel = this._q('[data-role="api-key-provider-label"]');
    if (apiKeyGroup) apiKeyGroup.hidden = !meta.requiresKey;
    if (apiKeyLabel) apiKeyLabel.textContent = `(${meta.label})`;
    if (apiKeyInput) {
      apiKeyInput.value = this.state.apiKeys[p] || '';
      apiKeyInput.type = 'password';
      const toggleBtn = this._q('[data-action="toggle-key-visibility"]');
      if (toggleBtn) toggleBtn.textContent = 'Show';
    }

    const baseUrlGroup = this._q('[data-role="base-url-group"]');
    const baseUrlInput = this._q('[data-role="base-url-input"]');
    if (baseUrlGroup) baseUrlGroup.hidden = !meta.supportsBaseUrl;
    if (baseUrlInput && meta.supportsBaseUrl) {
      baseUrlInput.value = this.state.baseUrls[p] || meta.defaultBaseUrl;
      baseUrlInput.placeholder = meta.defaultBaseUrl;
    }

    const ollamaHelp = this._q('[data-role="ollama-cors-help"]');
    if (ollamaHelp) ollamaHelp.hidden = p !== 'ollama';

    const ollamaPullPanel = this._q('[data-role="ollama-pull-panel"]');
    if (ollamaPullPanel) ollamaPullPanel.hidden = p !== 'ollama';

    const customModelInput = this._q('[data-role="custom-model-input"]');
    if (customModelInput) {
      customModelInput.value = this.state.customModels[p] || '';
    }

    this._syncModelDropdown();
  }

  _syncModelDropdown() {
    const p = this.state.provider;
    const select = this._q('[data-role="model-select"]');
    if (!select) return;

    const models = this.state.modelsByProvider[p] || [];
    const current = this.state.selectedModels[p] || '';

    if (models.length === 0) {
      select.innerHTML = `<option value="">${
        p === 'ollama' ? 'No local models detected' : 'No models loaded'
      }</option>`;
      return;
    }

    select.innerHTML = models
      .map(
        (m) =>
          `<option value="${escapeHtml(m.id)}">${escapeHtml(m.label || m.id)}</option>`
      )
      .join('');

    if (current && models.some((m) => m.id === current)) {
      select.value = current;
    } else {
      this.state.selectedModels[p] = models[0].id;
      select.value = models[0].id;
    }
  }

  _syncPromptsUI() {
    for (const el of this._qa('[data-prompt-field]')) {
      el.value = this.state.prompts[el.dataset.promptField] || '';
    }
  }

  _syncMetadataUI() {
    for (const el of this._qa('[data-meta]')) {
      el.value = this.state.metadata[el.dataset.meta] || '';
    }
    const urlInput = this._q('[data-role="iiif-url-input"]');
    if (urlInput && this.state.metadata.imageUrl) {
      urlInput.value = this.state.metadata.imageUrl;
    }
  }

  _syncOutputsUI() {
    for (const id of ARTIFACT_IDS) {
      const textarea = this._q(`[data-output="${id}"]`);
      if (textarea) textarea.value = this.state.outputs[id] || '';
      this._updateCardMetrics(id);
    }
  }

  _updateCardMetrics(artifactId) {
    const footer = this._q(`[data-metrics="${artifactId}"]`);
    if (!footer) return;

    const def = ARTIFACT_DEFINITIONS.find((d) => d.id === artifactId);
    const text = this.state.outputs[artifactId] || '';
    const m = analyzeText(text);

    if (m.wordCount === 0) {
      footer.innerHTML = '<span>0 words · 0 chars</span>';
      return;
    }

    const metricVal = def?.targetUnit === 'chars' ? m.charCount : m.wordCount;
    const inTarget =
      def && metricVal >= def.targetMin && metricVal <= def.targetMax;
    const countBadgeClass = inTarget
      ? 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-200 border-emerald-300 dark:border-emerald-800'
      : 'bg-stone-200/80 dark:bg-stone-800 text-stone-700 dark:text-stone-300 border-stone-300 dark:border-stone-700';

    const pills = [
      `<span class="px-2 py-0.5 rounded-full border font-medium ${countBadgeClass}">${m.wordCount} words · ${m.charCount} chars</span>`,
      `<span class="px-2 py-0.5 rounded-full bg-stone-200/60 dark:bg-stone-800 text-stone-700 dark:text-stone-300">~${escapeHtml(m.readingTimeFormatted)} read</span>`,
      `<span class="px-2 py-0.5 rounded-full bg-stone-200/60 dark:bg-stone-800 text-stone-700 dark:text-stone-300" title="Flesch-Kincaid Grade ${m.fleschKincaidGrade}">FRE ${m.fleschReadingEase} · ${escapeHtml(m.readingLevelLabel)}</span>`,
    ];

    if (m.passiveVoiceFlags.length > 0) {
      const phrases = m.passiveVoiceFlags.map((f) => f.phrase).join(', ');
      pills.push(
        `<span class="px-2 py-0.5 rounded-full border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200" title="Passive constructions: ${escapeHtml(phrases)}">${m.passiveVoiceFlags.length} passive</span>`
      );
    }

    if (m.jargonFlags.length > 0) {
      const tips = m.jargonFlags
        .map((j) => `${j.term} → ${j.suggestion}`)
        .join('; ');
      pills.push(
        `<span class="px-2 py-0.5 rounded-full border border-indigo-300 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-900 dark:text-indigo-200" title="Consider plain language: ${escapeHtml(tips)}">${m.jargonFlags.length} jargon</span>`
      );
    }

    footer.innerHTML = pills.join('');
  }

  _setConnectionBadge(status, text) {
    this.state.connectionStatus = status;
    this.state.connectionLabel = text;
    const dot = this._q('[data-role="connection-dot"]');
    const label = this._q('[data-role="connection-text"]');
    if (label) label.textContent = text;
    if (!dot) return;

    const colorMap = {
      connected: 'bg-emerald-500',
      checking: 'bg-amber-500 mlw-generating',
      'needs-key': 'bg-amber-500',
      error: 'bg-rose-500',
      idle: 'bg-stone-400',
    };
    dot.className = `w-2 h-2 rounded-full ${colorMap[status] || colorMap.idle}`;
  }

  _syncConnectionBadgeForProvider() {
    const p = this.state.provider;
    const meta = PROVIDER_META[p];
    if (p === 'ollama') {
      const count = this.state.modelsByProvider.ollama.length;
      if (count > 0) {
        this._setConnectionBadge('connected', `Ollama (${count} models)`);
      } else {
        this._setConnectionBadge('idle', 'Click Detect');
      }
      return;
    }

    if (meta.requiresKey && !this.state.apiKeys[p]) {
      const isLocalOpenAI =
        p === 'openai-compat' &&
        /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])/i.test(this.state.baseUrls[p] || '');
      if (!isLocalOpenAI) {
        this._setConnectionBadge('needs-key', 'API key needed');
        return;
      }
    }

    this._setConnectionBadge('connected', `${meta.shortLabel} ready`);
  }

  _showError(message, hint = '', opts = {}) {
    const banner = this._q('[data-role="error-banner"]');
    const msgEl = this._q('[data-role="error-message"]');
    const hintEl = this._q('[data-role="error-hint"]');
    const actionsEl = this._q('[data-role="error-actions"]');
    if (!banner || !msgEl) return;
    msgEl.textContent = message;
    if (hintEl) {
      hintEl.textContent = hint;
      hintEl.hidden = !hint;
    }
    if (actionsEl) {
      actionsEl.hidden = !(opts.showQuickPullVision && this.state.provider === 'ollama');
    }
    banner.hidden = false;
    this._announce(`Error: ${message}`);
  }

  _clearError() {
    const banner = this._q('[data-role="error-banner"]');
    if (banner) banner.hidden = true;
  }

  _announce(text) {
    const live = this._q('[data-role="live-status"]');
    if (live) {
      live.textContent = '';
      // Force screen reader re-announcement on identical messages
      requestAnimationFrame(() => {
        if (!this._destroyed && live) live.textContent = text;
      });
    }
  }

  _setStatusLabel(text) {
    const el = this._q('[data-role="status-label"]');
    if (el) el.textContent = text;
  }

  _persistPreferences() {
    savePreferences({
      provider: this.state.provider,
      ollamaBaseUrl: this.state.baseUrls.ollama,
      openaiBaseUrl: this.state.baseUrls['openai-compat'],
      readingLevel: this.state.readingLevel,
      models: this.state.selectedModels,
    });
  }

  _emitChange() {
    if (this.options.onChange) {
      this.options.onChange({
        metadata: { ...this.state.metadata },
        outputs: { ...this.state.outputs },
        provider: this.state.provider,
        model: this.getActiveModel(),
        readingLevel: this.state.readingLevel,
      });
    }
  }

  /**
   * Switches the active LLM provider.
   * @param {'ollama' | 'gemini' | 'claude' | 'openai-compat'} providerId
   */
  setProvider(providerId) {
    if (!PROVIDER_META[providerId]) return;
    this.state.provider = providerId;
    this._clearError();
    this._syncProviderUI();
    this._persistPreferences();

    if (providerId === 'ollama' && this.state.modelsByProvider.ollama.length === 0) {
      void this.detectModels({ silent: true });
    } else {
      this._syncConnectionBadgeForProvider();
    }
  }

  /**
   * Returns the currently active model ID (custom override or dropdown selection).
   * @returns {string}
   */
  getActiveModel() {
    const p = this.state.provider;
    return this.state.customModels[p] || this.state.selectedModels[p] || '';
  }

  /**
   * Creates a configured provider adapter instance for the current state.
   */
  getProviderInstance() {
    const p = this.state.provider;
    return createProvider(p, {
      apiKey: this.state.apiKeys[p] || '',
      baseUrl: this.state.baseUrls[p] || PROVIDER_META[p].defaultBaseUrl,
      model: this.getActiveModel(),
      fetchImpl: this.options.fetchImpl,
    });
  }

  /**
   * Pulls a vision model directly into the local Ollama instance via /api/pull
   * with live streaming progress and automatic model selection on completion.
   * @param {string} [modelName]
   */
  async pullOllamaModel(modelName) {
    if (this._destroyed) return null;
    if (this.state.provider !== 'ollama') {
      this.setProvider('ollama');
    }

    const select = this._q('[data-role="ollama-pull-select"]');
    const targetModel = String(modelName || select?.value || 'gemma3:4b').trim();
    if (select && modelName) {
      const hasOpt = Array.from(select.options).some((o) => o.value === targetModel);
      if (hasOpt) select.value = targetModel;
    }

    if (this._activePullController) {
      this._activePullController.abort();
    }
    const controller = new AbortController();
    this._activePullController = controller;

    const pullBtn = this._q('[data-action="pull-ollama-model"]');
    const cancelBtn = this._q('[data-action="cancel-pull"]');
    const progressWrap = this._q('[data-role="ollama-pull-progress"]');
    const statusEl = this._q('[data-role="ollama-pull-status"]');
    const pctEl = this._q('[data-role="ollama-pull-percent"]');
    const barEl = this._q('[data-role="ollama-pull-bar"]');

    this._clearError();
    if (pullBtn) pullBtn.disabled = true;
    if (cancelBtn) cancelBtn.hidden = false;
    if (progressWrap) progressWrap.hidden = false;
    if (statusEl) statusEl.textContent = `Starting pull for ${targetModel}...`;
    if (pctEl) pctEl.textContent = '';
    if (barEl) barEl.style.width = '5%';
    this._setStatusLabel(`Pulling ${targetModel} into Ollama...`);
    this._announce(`Pulling vision model ${targetModel} into local Ollama.`);

    try {
      const provider = this.getProviderInstance();
      await provider.pullModel(targetModel, {
        signal: controller.signal,
        onProgress: ({ status, completed, total, percent }) => {
          if (this._destroyed || controller.signal.aborted) return;
          if (statusEl) {
            const sizeText =
              completed && total
                ? ` (${(completed / 1e9).toFixed(2)} / ${(total / 1e9).toFixed(2)} GB)`
                : '';
            statusEl.textContent = `${status}${sizeText}`;
          }
          if (percent !== null) {
            if (pctEl) pctEl.textContent = `${percent}%`;
            if (barEl) barEl.style.width = `${percent}%`;
          }
        },
      });

      if (this._destroyed || controller.signal.aborted) return null;

      if (barEl) barEl.style.width = '100%';
      if (pctEl) pctEl.textContent = '100%';
      if (statusEl) statusEl.textContent = `${targetModel} downloaded and ready!`;

      await this.detectModels({ silent: true });
      const installed = this.state.modelsByProvider.ollama || [];
      const matched =
        installed.find((m) => m.id === targetModel) ||
        installed.find((m) => m.id.startsWith(targetModel.split(':')[0]));
      if (matched) {
        this.state.selectedModels.ollama = matched.id;
        this._syncModelDropdown();
        this._persistPreferences();
      }

      this._setStatusLabel(`Pulled ${targetModel}. Ready to generate!`);
      this._announce(`Vision model ${targetModel} is installed and selected.`);
      return targetModel;
    } catch (err) {
      if (isAbortError(err) || err?.code === 'ABORTED') {
        if (statusEl) statusEl.textContent = 'Download cancelled.';
        this._setStatusLabel('Model pull cancelled.');
        return null;
      }
      const pErr =
        err instanceof ProviderError
          ? err
          : new ProviderError(err?.message || `Failed to pull ${targetModel}.`);
      this._showError(pErr.message, pErr.hint);
      if (statusEl) statusEl.textContent = 'Pull failed.';
      this._setStatusLabel('');
      return null;
    } finally {
      if (this._activePullController === controller) {
        this._activePullController = null;
      }
      if (pullBtn) pullBtn.disabled = false;
      if (cancelBtn) cancelBtn.hidden = true;
    }
  }

  /**
   * Cancels an active Ollama model pull cleanly.
   */
  cancelPull() {
    if (this._activePullController) {
      this._activePullController.abort();
      this._activePullController = null;
    }
    this._announce('Model pull cancelled.');
  }

  /**
   * Clears all API keys from memory, sessionStorage, and localStorage.
   */
  clearKeys() {
    this.state.apiKeys = { gemini: '', claude: '', 'openai-compat': '' };
    clearAllStoredKeys();
    const apiKeyInput = this._q('[data-role="api-key-input"]');
    if (apiKeyInput) apiKeyInput.value = '';
    this._syncConnectionBadgeForProvider();
    this._announce('All API keys cleared from memory and browser storage.');
    this._setStatusLabel('API keys cleared.');
  }

  /**
   * Detects/tests the active provider and populates its model dropdown.
   * @param {{ silent?: boolean }} [opts]
   */
  async detectModels({ silent = false } = {}) {
    if (this._destroyed) return [];

    if (this._activeDetectController) {
      this._activeDetectController.abort();
    }
    const controller = new AbortController();
    this._activeDetectController = controller;

    if (!silent) this._clearError();
    this._setConnectionBadge('checking', 'Detecting...');

    try {
      const provider = this.getProviderInstance();
      const models = await provider.listModels({ signal: controller.signal });
      if (this._destroyed || controller.signal.aborted) return [];

      this.state.modelsByProvider[this.state.provider] = models;
      this._syncModelDropdown();

      if (models.length === 0 && this.state.provider === 'ollama') {
        this._setConnectionBadge('error', 'Ollama: 0 models');
        if (!silent) {
          this._showError(
            'Ollama is running, but no models are installed yet.',
            'Run `ollama pull gemma3` or `ollama pull llama3.2-vision` in your terminal, then click Detect / Test.'
          );
        }
      } else {
        this._setConnectionBadge(
          'connected',
          `${PROVIDER_META[this.state.provider].shortLabel} (${models.length})`
        );
        this._announce(`Connected to ${PROVIDER_META[this.state.provider].label} with ${models.length} models.`);
      }
      return models;
    } catch (err) {
      if (isAbortError(err) || err?.code === 'ABORTED') return [];
      const pErr =
        err instanceof ProviderError
          ? err
          : new ProviderError(err?.message || 'Connection test failed.');

      this._setConnectionBadge(
        pErr.code === 'MISSING_API_KEY' ? 'needs-key' : 'error',
        pErr.code === 'OLLAMA_UNREACHABLE'
          ? 'Ollama offline'
          : pErr.code === 'MISSING_API_KEY'
            ? 'API key needed'
            : 'Connection error'
      );

      if (!silent) {
        this._showError(pErr.message, pErr.hint);
      }
      return [];
    } finally {
      if (this._activeDetectController === controller) {
        this._activeDetectController = null;
      }
    }
  }

  async _handleImageFile(file) {
    this._clearError();
    if (!file.type.startsWith('image/')) {
      this._showError('Please choose a JPEG, PNG, WebP, or GIF image file.');
      return;
    }
    try {
      const resized = await resizeImageBlob(file, {
        maxDimension: this.options.maxImageDimension,
      });
      if (this._destroyed) {
        URL.revokeObjectURL(resized.previewUrl);
        return;
      }
      this._setImage(resized);
      this._announce(`Image loaded and resized to ${resized.width} by ${resized.height} pixels.`);
    } catch (err) {
      this._showError(err?.message || 'Could not process image file.');
    }
  }

  _setImage(imageData) {
    this._revokeImagePreview();
    this.state.image = imageData;

    const empty = this._q('[data-role="dropzone-empty"]');
    const wrap = this._q('[data-role="image-preview-wrap"]');
    const img = this._q('[data-role="image-preview"]');
    const meta = this._q('[data-role="image-meta"]');

    if (empty) empty.hidden = true;
    if (wrap) wrap.hidden = false;
    if (img) img.src = imageData.previewUrl;
    if (meta) {
      const kb = Math.max(1, Math.round(imageData.byteSize / 1024));
      meta.textContent = `${imageData.width}×${imageData.height}px · ~${kb} KB JPEG`;
    }
  }

  _revokeImagePreview() {
    if (this.state.image?.previewUrl) {
      URL.revokeObjectURL(this.state.image.previewUrl);
    }
  }

  _clearImage() {
    this._revokeImagePreview();
    this.state.image = null;
    const empty = this._q('[data-role="dropzone-empty"]');
    const wrap = this._q('[data-role="image-preview-wrap"]');
    const img = this._q('[data-role="image-preview"]');
    if (empty) empty.hidden = false;
    if (wrap) wrap.hidden = true;
    if (img) img.removeAttribute('src');
    this._announce('Object image removed.');
  }

  async _handleUrlImport() {
    const input = this._q('[data-role="iiif-url-input"]');
    const url = input?.value?.trim() || '';
    if (!url) {
      this._showError('Enter a IIIF Manifest URL or direct image URL to import.');
      return;
    }

    if (this._activeImportController) {
      this._activeImportController.abort();
    }
    const controller = new AbortController();
    this._activeImportController = controller;

    this._clearError();
    this._setStatusLabel('Importing from URL...');

    try {
      const result = await importFromUrl(url, {
        signal: controller.signal,
        maxDimension: this.options.maxImageDimension,
      });
      if (this._destroyed) {
        if (result.image?.previewUrl) URL.revokeObjectURL(result.image.previewUrl);
        return;
      }

      if (result.sourceType === 'iiif-manifest') {
        this.state.metadata = {
          title: '',
          date: '',
          medium: '',
          provenance: '',
          dimensions: '',
          accessionNumber: '',
          curatorialNotes: '',
          imageUrl: '',
        };
      }

      for (const [k, v] of Object.entries(result.metadata || {})) {
        if (v && k in this.state.metadata) {
          this.state.metadata[k] = v;
        }
      }
      this._syncMetadataUI();

      if (result.image) {
        this._setImage(result.image);
      }

      if (result.warning) {
        this._showError('Partial import completed', result.warning);
      }
      this._setStatusLabel(
        result.sourceType === 'iiif-manifest'
          ? 'IIIF Manifest imported.'
          : 'Image URL imported.'
      );
      this._announce('URL import complete.');
      this._emitChange();
    } catch (err) {
      if (isAbortError(err)) return;
      this._showError(err?.message || 'Failed to import from URL.');
      this._setStatusLabel('');
    } finally {
      if (this._activeImportController === controller) {
        this._activeImportController = null;
      }
    }
  }

  async _loadSampleIiif() {
    const input = this._q('[data-role="iiif-url-input"]');
    if (input) {
      input.value = this.options.sampleIiifUrl;
    }
    await this._handleUrlImport();
  }

  _loadSampleObject() {
    this._clearError();
    this.state.metadata = {
      ...this.state.metadata,
      ...SAMPLE_OBJECT,
    };
    this._syncMetadataUI();
    this._setStatusLabel('Sample Renaissance apothecary jar metadata loaded.');
    this._announce('Sample museum object metadata loaded.');
    this._emitChange();
  }

  _setGeneratingUI(isGenerating, activeCard = null) {
    this.state.isGenerating = isGenerating;
    this.state.generatingCard = activeCard;

    const genBtn = this._q('[data-action="generate-all"]');
    const cancelBtn = this._q('[data-action="cancel-generation"]');
    if (genBtn) genBtn.disabled = isGenerating;
    if (cancelBtn) cancelBtn.hidden = !isGenerating;

    for (const btn of this._qa('[data-action="regenerate-card"]')) {
      btn.disabled = isGenerating;
      const isThisCard = isGenerating && (!activeCard || btn.dataset.artifact === activeCard);
      btn.textContent = isThisCard ? 'Working...' : 'Regenerate';
    }

    if (!isGenerating) {
      this._updateGenerationProgress({ visible: false });
    }
  }

  /**
   * Updates the visual generation progress bar, section pills, and active card highlights.
   * @param {{
   *   visible: boolean,
   *   label?: string,
   *   percent?: number | null,
   *   indeterminate?: boolean,
   *   steps?: Record<string, 'pending' | 'working' | 'done'>
   * }} cfg
   */
  _updateGenerationProgress({ visible, label = '', percent = null, indeterminate = false, steps = {} }) {
    const panel = this._q('[data-role="generation-progress"]');
    const labelEl = this._q('[data-role="progress-label"]');
    const pctEl = this._q('[data-role="progress-percent"]');
    const barEl = this._q('[data-role="progress-bar"]');

    if (panel) panel.hidden = !visible;
    if (visible) {
      if (labelEl) labelEl.textContent = label || 'Generating drafts...';
      if (pctEl) pctEl.textContent = percent !== null ? `${percent}%` : '';
      if (barEl) {
        barEl.classList.toggle('mlw-progress-indeterminate', Boolean(indeterminate));
        if (!indeterminate) {
          barEl.style.width = `${Math.max(4, Math.min(100, percent ?? 0))}%`;
        }
      }
    } else if (barEl) {
      barEl.classList.remove('mlw-progress-indeterminate');
      barEl.style.width = '0%';
    }

    for (const id of ARTIFACT_IDS) {
      const state = visible ? steps[id] || 'pending' : 'pending';
      const pill = this._q(`[data-progress-step="${id}"]`);
      const card = this._q(`[data-card="${id}"]`);
      const workingBadge = this._q(`[data-card-working="${id}"]`);

      if (pill) {
        pill.dataset.stepState = state;
        const icon = pill.querySelector('[data-step-icon]');
        if (state === 'done') {
          pill.className =
            'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-200';
          if (icon) icon.textContent = '✓';
        } else if (state === 'working') {
          pill.className =
            'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold border border-teal-400 dark:border-teal-500 bg-teal-100 dark:bg-teal-900/70 text-teal-900 dark:text-teal-100 mlw-generating';
          if (icon) icon.textContent = '●';
        } else {
          pill.className =
            'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium border border-stone-300 dark:border-stone-700 bg-white/80 dark:bg-stone-900 text-stone-600 dark:text-stone-400';
          if (icon) icon.textContent = '○';
        }
      }

      if (card) {
        card.classList.toggle('ring-2', visible && state === 'working');
        card.classList.toggle('ring-teal-500/70', visible && state === 'working');
        card.classList.toggle('dark:ring-teal-400/70', visible && state === 'working');
      }
      if (workingBadge) {
        workingBadge.hidden = !(visible && state === 'working');
      }
    }
  }

  /**
   * Clears the current object image, IIIF URL, metadata fields, and all 4 drafts
   * while preserving provider settings, API keys, and prompt templates.
   */
  reset() {
    if (this._destroyed) return;
    if (this._activeGenerationController) {
      this._activeGenerationController.abort();
      this._activeGenerationController = null;
    }
    if (this._activeImportController) {
      this._activeImportController.abort();
      this._activeImportController = null;
    }
    this._setGeneratingUI(false, null);
    this._clearError();
    this._clearImage();

    this.state.metadata = {
      title: '',
      date: '',
      medium: '',
      provenance: '',
      dimensions: '',
      accessionNumber: '',
      curatorialNotes: '',
      imageUrl: '',
    };
    this.state.outputs = {
      altText: '',
      extendedDescription: '',
      galleryLabel: '',
      familyAudio: '',
    };

    const urlInput = this._q('[data-role="iiif-url-input"]');
    if (urlInput) urlInput.value = '';
    this._syncMetadataUI();
    this._syncOutputsUI();
    this._setStatusLabel('All fields cleared.');
    this._announce('All object fields, image, and drafts cleared.');
    this._emitChange();
  }

  /**
   * Aborts any in-flight LLM generation cleanly.
   */
  cancelGeneration() {
    if (this._activeGenerationController) {
      this._activeGenerationController.abort();
      this._activeGenerationController = null;
    }
    this._setGeneratingUI(false, null);
    this._setStatusLabel('Generation cancelled.');
    this._announce('Generation cancelled.');
  }

  _hasAnyInput() {
    if (this.state.image?.base64) return true;
    return Object.values(this.state.metadata).some((v) => String(v || '').trim().length > 0);
  }

  /**
   * Generates all 4 museum interpretation artifacts.
   * Starting a new generation automatically aborts any previous in-flight request.
   */
  async generateAll() {
    if (this._destroyed) return null;
    this._clearError();

    if (!this._hasAnyInput()) {
      this._showError(
        'Add an object image or enter curatorial metadata first.',
        'You can also click "Load sample object" to try the workbench immediately.'
      );
      return null;
    }

    // Abort any previous in-flight generation cleanly
    if (this._activeGenerationController) {
      this._activeGenerationController.abort();
    }
    const controller = new AbortController();
    this._activeGenerationController = controller;

    this._setGeneratingUI(true, null);
    this._setStatusLabel('Generating all 4 drafts...');
    this._announce('Generating alt-text, extended description, gallery label, and family audio script.');

    try {
      const provider = this.getProviderInstance();

      const generateSequentially = async () => {
        const stepStates = Object.fromEntries(ARTIFACT_IDS.map((id) => [id, 'pending']));
        for (let i = 0; i < ARTIFACT_IDS.length; i += 1) {
          const id = ARTIFACT_IDS[i];
          if (controller.signal.aborted || this._destroyed) return false;
          const def = ARTIFACT_DEFINITIONS.find((d) => d.id === id);
          const stepLabel = `Drafting ${def?.title || id} (${i + 1}/${ARTIFACT_IDS.length})...`;
          stepStates[id] = 'working';
          this._setStatusLabel(stepLabel);
          this._updateGenerationProgress({
            visible: true,
            label: stepLabel,
            percent: Math.round((i / ARTIFACT_IDS.length) * 100),
            indeterminate: false,
            steps: stepStates,
          });

          const single = buildArtifactPrompt({
            artifactId: id,
            metadata: this.state.metadata,
            readingLevel: this.state.readingLevel,
            promptOverrides: this.state.prompts,
            hasImage: Boolean(this.state.image?.base64),
          });
          const res = await provider.generate({
            ...single,
            imageBase64: this.state.image?.base64 || null,
            mimeType: this.state.image?.mimeType || null,
            model: this.getActiveModel(),
            jsonMode: false,
            signal: controller.signal,
          });
          if (controller.signal.aborted || this._destroyed) return false;
          this.state.outputs[id] = res.text;
          const textarea = this._q(`[data-output="${id}"]`);
          if (textarea) textarea.value = res.text;
          this._updateCardMetrics(id);

          stepStates[id] = 'done';
          this._updateGenerationProgress({
            visible: true,
            label: `${def?.title || id} complete (${i + 1}/${ARTIFACT_IDS.length})`,
            percent: Math.round(((i + 1) / ARTIFACT_IDS.length) * 100),
            indeterminate: false,
            steps: stepStates,
          });
        }
        return true;
      };

      // Local Ollama vision models are far more reliable (and show faster progressive output)
      // when drafting one focused card at a time without strict JSON grammar constraints.
      if (this.state.provider === 'ollama') {
        const completed = await generateSequentially();
        if (!completed) return null;
      } else {
        this._updateGenerationProgress({
          visible: true,
          label: `Drafting all 4 sections with ${PROVIDER_META[this.state.provider].shortLabel}...`,
          percent: null,
          indeterminate: true,
          steps: Object.fromEntries(ARTIFACT_IDS.map((id) => [id, 'working'])),
        });

        const { systemPrompt, userPrompt } = buildAllArtifactsJsonPrompt({
          metadata: this.state.metadata,
          readingLevel: this.state.readingLevel,
          promptOverrides: this.state.prompts,
          hasImage: Boolean(this.state.image?.base64),
        });

        let parsed = null;
        try {
          const response = await provider.generate({
            systemPrompt,
            userPrompt,
            imageBase64: this.state.image?.base64 || null,
            mimeType: this.state.image?.mimeType || null,
            model: this.getActiveModel(),
            jsonMode: true,
            signal: controller.signal,
          });
          if (this._destroyed || controller.signal.aborted) return null;
          parsed = parseAllArtifactsJson(response.text);
        } catch (batchErr) {
          if (batchErr?.code !== 'REPEAT_LIMIT') throw batchErr;
        }

        if (parsed) {
          for (const id of ARTIFACT_IDS) {
            if (parsed[id]) this.state.outputs[id] = parsed[id];
          }
          this._syncOutputsUI();
        } else {
          const completed = await generateSequentially();
          if (!completed) return null;
        }
      }

      this._setStatusLabel(`Drafts generated via ${PROVIDER_META[this.state.provider].shortLabel}.`);
      this._announce('All four museum interpretation drafts are ready for curatorial review.');
      this._emitChange();
      return { ...this.state.outputs };
    } catch (err) {
      if (isAbortError(err) || err?.code === 'ABORTED') {
        return null;
      }
      const pErr =
        err instanceof ProviderError
          ? err
          : new ProviderError(err?.message || 'Generation failed.');
      this._showError(pErr.message, pErr.hint, {
        showQuickPullVision: pErr.code === 'MODEL_NO_VISION',
      });
      this._setStatusLabel('');
      return null;
    } finally {
      if (this._activeGenerationController === controller) {
        this._activeGenerationController = null;
        this._setGeneratingUI(false, null);
      }
    }
  }

  /**
   * Regenerates a single artifact card cleanly, aborting any previous in-flight request.
   * @param {string} artifactId
   */
  async generateCard(artifactId) {
    if (this._destroyed || !ARTIFACT_IDS.includes(artifactId)) return null;
    this._clearError();

    if (!this._hasAnyInput()) {
      this._showError('Add an object image or enter curatorial metadata first.');
      return null;
    }

    if (this._activeGenerationController) {
      this._activeGenerationController.abort();
    }
    const controller = new AbortController();
    this._activeGenerationController = controller;

    const def = ARTIFACT_DEFINITIONS.find((d) => d.id === artifactId);
    this._setGeneratingUI(true, artifactId);
    this._setStatusLabel(`Regenerating ${def?.title || artifactId}...`);
    this._updateGenerationProgress({
      visible: true,
      label: `Regenerating ${def?.title || artifactId}...`,
      percent: null,
      indeterminate: true,
      steps: Object.fromEntries(
        ARTIFACT_IDS.map((id) => [
          id,
          id === artifactId ? 'working' : this.state.outputs[id]?.trim() ? 'done' : 'pending',
        ])
      ),
    });
    this._announce(`Regenerating ${def?.title || artifactId}.`);

    try {
      const provider = this.getProviderInstance();
      const { systemPrompt, userPrompt } = buildArtifactPrompt({
        artifactId,
        metadata: this.state.metadata,
        readingLevel: this.state.readingLevel,
        promptOverrides: this.state.prompts,
        hasImage: Boolean(this.state.image?.base64),
      });

      const response = await provider.generate({
        systemPrompt,
        userPrompt,
        imageBase64: this.state.image?.base64 || null,
        mimeType: this.state.image?.mimeType || null,
        model: this.getActiveModel(),
        signal: controller.signal,
      });

      if (this._destroyed || controller.signal.aborted) return null;

      this.state.outputs[artifactId] = response.text;
      const textarea = this._q(`[data-output="${artifactId}"]`);
      if (textarea) textarea.value = response.text;
      this._updateCardMetrics(artifactId);

      this._setStatusLabel(`${def?.title || artifactId} updated.`);
      this._announce(`${def?.title || artifactId} regenerated.`);
      this._emitChange();
      return response.text;
    } catch (err) {
      if (isAbortError(err) || err?.code === 'ABORTED') {
        return null;
      }
      const pErr =
        err instanceof ProviderError
          ? err
          : new ProviderError(err?.message || 'Regeneration failed.');
      this._showError(pErr.message, pErr.hint, {
        showQuickPullVision: pErr.code === 'MODEL_NO_VISION',
      });
      this._setStatusLabel('');
      return null;
    } finally {
      if (this._activeGenerationController === controller) {
        this._activeGenerationController = null;
        this._setGeneratingUI(false, null);
      }
    }
  }

  async _copyArtifact(artifactId, btn) {
    const text = this.state.outputs[artifactId] || '';
    if (!text.trim()) {
      this._setStatusLabel('Nothing to copy yet.');
      return;
    }
    const ok = await copyToClipboard(text);
    if (ok && btn) {
      const prev = btn.textContent;
      btn.textContent = 'Copied!';
      setTimeout(() => {
        if (!this._destroyed && btn) btn.textContent = prev;
      }, 1400);
      this._announce('Copied to clipboard.');
    }
  }

  async _handleExport(format, btn) {
    const payload = {
      metadata: this.state.metadata,
      outputs: this.state.outputs,
      provider: this.state.provider,
      model: this.getActiveModel(),
      readingLevel: this.state.readingLevel,
    };
    const stem = sanitizeFilename(
      this.state.metadata.accessionNumber || this.state.metadata.title,
      'museum-object'
    );

    try {
      if (format === 'markdown-copy') {
        const md = toMarkdown(payload);
        const ok = await copyToClipboard(md);
        if (ok && btn) {
          const prev = btn.textContent;
          btn.textContent = 'Copied!';
          setTimeout(() => {
            if (!this._destroyed && btn) btn.textContent = prev;
          }, 1400);
        }
        this._announce('Markdown copied to clipboard.');
      } else if (format === 'markdown') {
        downloadFile(toMarkdown(payload), `${stem}-labels.md`, 'text/markdown;charset=utf-8');
        this._announce('Markdown file downloaded.');
      } else if (format === 'csv') {
        downloadFile(toCSV(payload), `${stem}-labels.csv`, 'text/csv;charset=utf-8');
        this._announce('CSV file downloaded.');
      } else if (format === 'json') {
        downloadFile(toJSON(payload), `${stem}-labels.json`, 'application/json;charset=utf-8');
        this._announce('JSON file downloaded.');
      } else if (format === 'iiif') {
        downloadFile(
          toIIIFPresentation3(payload),
          `${stem}-iiif-v3.json`,
          'application/ld+json;charset=utf-8'
        );
        this._announce('IIIF Presentation 3.0 snippet downloaded.');
      }
    } catch (err) {
      this._showError(err?.message || 'Export failed.');
    }
  }

  /**
   * Cleanly tears down all event listeners, aborts in-flight requests,
   * revokes Object URLs, and empties the container.
   */
  destroy() {
    if (this._destroyed) return;
    this._destroyed = true;

    this._activeGenerationController?.abort();
    this._activeDetectController?.abort();
    this._activeImportController?.abort();
    this._activePullController?.abort();
    this._activeGenerationController = null;
    this._activeDetectController = null;
    this._activeImportController = null;
    this._activePullController = null;

    this._revokeImagePreview();

    for (const cleanup of this._cleanups) {
      cleanup();
    }
    this._cleanups = [];

    if (this.container) {
      this.container.innerHTML = '';
    }
  }
}

export default MuseumLabelWorkbench;
