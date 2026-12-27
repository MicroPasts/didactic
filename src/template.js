/**
 * Accessible, Tailwind CSS v4 HTML template for the Museum Label,
 * Alt-Text & Extended Description Workbench.
 */

import { ARTIFACT_DEFINITIONS, READING_LEVELS } from './prompts.js';
import { PROVIDER_META, RECOMMENDED_OLLAMA_VISION_MODELS } from './providers/index.js';
import { escapeHtml } from './sanitize.js';

/**
 * Renders the complete workbench shell HTML.
 * @param {{ instanceId: string, showThemeToggle?: boolean }} opts
 * @returns {string}
 */
export function renderWorkbenchTemplate({ instanceId, showThemeToggle = true }) {
  const id = escapeHtml(instanceId);

  const providerButtons = Object.values(PROVIDER_META)
    .map(
      (p) => `
        <button
          type="button"
          data-action="select-provider"
          data-provider="${escapeHtml(p.id)}"
          aria-pressed="false"
          class="mlw-provider-btn px-3 py-1.5 text-xs sm:text-sm font-medium rounded-lg border transition-colors cursor-pointer
            border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-200
            hover:bg-stone-100 dark:hover:bg-stone-800
            aria-pressed:bg-teal-700 aria-pressed:text-white aria-pressed:border-teal-700
            dark:aria-pressed:bg-teal-500 dark:aria-pressed:text-stone-950 dark:aria-pressed:border-teal-500"
        >
          ${escapeHtml(p.shortLabel)}
        </button>`
    )
    .join('');

  const readingLevelOptions = Object.values(READING_LEVELS)
    .map(
      (lvl) =>
        `<option value="${escapeHtml(lvl.id)}">${escapeHtml(lvl.label)}</option>`
    )
    .join('');

  const ollamaVisionOptions = RECOMMENDED_OLLAMA_VISION_MODELS.map(
    (m) => `<option value="${escapeHtml(m.id)}">${escapeHtml(m.label)}</option>`
  ).join('');

  const artifactCards = ARTIFACT_DEFINITIONS.map(
    (def) => `
      <article
        data-card="${escapeHtml(def.id)}"
        class="flex flex-col rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 shadow-xs overflow-hidden"
      >
        <header class="flex items-start justify-between gap-2 px-4 py-3 border-b border-stone-200 dark:border-stone-800 bg-stone-50/80 dark:bg-stone-950/60">
          <div class="min-w-0">
            <div class="flex items-center gap-2 flex-wrap">
              <h3 class="text-sm font-semibold text-stone-900 dark:text-stone-100">${escapeHtml(def.title)}</h3>
              <span class="text-[11px] font-medium px-2 py-0.5 rounded-full bg-stone-200/80 dark:bg-stone-800 text-stone-700 dark:text-stone-300">
                ${escapeHtml(def.idealHint)}
              </span>
              <span
                data-card-working="${escapeHtml(def.id)}"
                hidden
                class="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-teal-100 dark:bg-teal-950 text-teal-800 dark:text-teal-200 mlw-generating"
              >
                Drafting...
              </span>
            </div>
            <p class="text-xs text-stone-600 dark:text-stone-400 mt-0.5">${escapeHtml(def.subtitle)}</p>
          </div>
          <div class="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              data-action="regenerate-card"
              data-artifact="${escapeHtml(def.id)}"
              class="px-2.5 py-1 text-xs font-medium rounded-md border border-stone-300 dark:border-stone-700
                bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-200
                hover:bg-stone-100 dark:hover:bg-stone-800 disabled:opacity-50 cursor-pointer"
              title="Regenerate ${escapeHtml(def.title)}"
            >
              Regenerate
            </button>
            <button
              type="button"
              data-action="copy-card"
              data-artifact="${escapeHtml(def.id)}"
              class="px-2.5 py-1 text-xs font-medium rounded-md border border-stone-300 dark:border-stone-700
                bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-200
                hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
              title="Copy ${escapeHtml(def.title)}"
            >
              Copy
            </button>
          </div>
        </header>

        <div class="p-3 flex-1 flex flex-col">
          <label for="${id}-output-${escapeHtml(def.id)}" class="sr-only">${escapeHtml(def.title)} editable draft</label>
          <textarea
            id="${id}-output-${escapeHtml(def.id)}"
            data-output="${escapeHtml(def.id)}"
            rows="${def.id === 'altText' ? '4' : '7'}"
            placeholder="Generated ${escapeHtml(def.title.toLowerCase())} draft will appear here. You can also type or edit directly..."
            class="w-full flex-1 resize-y rounded-lg border border-stone-200 dark:border-stone-700/80 bg-stone-50/40 dark:bg-stone-950/50
              px-3 py-2.5 text-sm leading-relaxed text-stone-900 dark:text-stone-100 placeholder:text-stone-400 dark:placeholder:text-stone-500"
          ></textarea>
        </div>

        <footer
          data-metrics="${escapeHtml(def.id)}"
          class="px-4 py-2.5 border-t border-stone-200 dark:border-stone-800 bg-stone-50/60 dark:bg-stone-950/40 text-xs text-stone-600 dark:text-stone-400 flex flex-wrap items-center gap-2"
        >
          <span>0 words · 0 chars</span>
        </footer>
      </article>`
  ).join('');

  const promptEditorFields = ARTIFACT_DEFINITIONS.map(
    (def) => `
      <div>
        <label for="${id}-prompt-${escapeHtml(def.id)}" class="block text-xs font-semibold text-stone-800 dark:text-stone-200 mb-1">
          ${escapeHtml(def.title)} Prompt
        </label>
        <textarea
          id="${id}-prompt-${escapeHtml(def.id)}"
          data-prompt-field="${escapeHtml(def.id)}"
          rows="4"
          class="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 px-3 py-2 text-xs font-mono text-stone-800 dark:text-stone-200"
        ></textarea>
      </div>`
  ).join('');

  return `
    <div class="mlw-root text-stone-900 dark:text-stone-100 bg-stone-50 dark:bg-stone-950 rounded-2xl border border-stone-200 dark:border-stone-800 shadow-sm overflow-hidden">
      <!-- Screen-reader live announcements -->
      <div data-role="live-status" class="sr-only" role="status" aria-live="polite" aria-atomic="true"></div>

      <!-- Top Provider Bar -->
      <header class="px-4 sm:px-6 py-3.5 border-b border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="flex flex-wrap items-center gap-2" role="group" aria-label="LLM Provider">
            <span class="text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400 mr-1">Provider</span>
            ${providerButtons}
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <!-- Connection Badge -->
            <span
              data-role="connection-badge"
              class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300 border border-stone-200 dark:border-stone-700"
            >
              <span data-role="connection-dot" class="w-2 h-2 rounded-full bg-stone-400"></span>
              <span data-role="connection-text">Checking...</span>
            </span>

            <!-- Model Select -->
            <label for="${id}-model-select" class="sr-only">Model</label>
            <select
              id="${id}-model-select"
              data-role="model-select"
              class="max-w-[210px] rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 px-2.5 py-1.5 text-xs sm:text-sm text-stone-800 dark:text-stone-100"
            >
              <option value="">Select model...</option>
            </select>

            <button
              type="button"
              data-action="test-provider"
              class="px-3 py-1.5 text-xs sm:text-sm font-medium rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
            >
              Detect / Test
            </button>

            <button
              type="button"
              data-action="toggle-settings"
              aria-expanded="false"
              aria-controls="${id}-settings-drawer"
              class="px-3 py-1.5 text-xs sm:text-sm font-medium rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
            >
              Settings
            </button>

            <button
              type="button"
              data-action="toggle-prompts"
              aria-expanded="false"
              aria-controls="${id}-prompts-drawer"
              class="px-3 py-1.5 text-xs sm:text-sm font-medium rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
            >
              Prompts
            </button>

            ${
              showThemeToggle
                ? `<button
                    type="button"
                    data-action="toggle-theme"
                    class="inline-flex items-center justify-center p-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
                    aria-label="Switch to dark mode"
                    title="Switch to dark mode"
                  >
                    <svg class="w-4 h-4 block dark:hidden" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                    </svg>
                    <svg class="w-4 h-4 hidden dark:block" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <circle cx="12" cy="12" r="4" />
                      <path d="M12 2v2" />
                      <path d="M12 20v2" />
                      <path d="m4.93 4.93 1.41 1.41" />
                      <path d="m17.66 17.66 1.41 1.41" />
                      <path d="M2 12h2" />
                      <path d="M20 12h2" />
                      <path d="m6.34 17.66-1.41 1.41" />
                      <path d="m19.07 4.93-1.41 1.41" />
                    </svg>
                  </button>`
                : ''
            }
          </div>
        </div>
      </header>

      <!-- Provider Settings Drawer -->
      <section
        id="${id}-settings-drawer"
        data-role="settings-drawer"
        hidden
        aria-label="Provider Settings"
        class="px-4 sm:px-6 py-4 border-b border-stone-200 dark:border-stone-800 bg-stone-100/80 dark:bg-stone-900/90"
      >
        <div class="max-w-5xl space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 class="text-sm font-semibold text-stone-900 dark:text-stone-100">Provider &amp; Data Sovereignty Settings</h2>
              <p data-role="sovereignty-note" class="text-xs text-stone-600 dark:text-stone-400 mt-0.5"></p>
            </div>
            <button
              type="button"
              data-action="clear-keys"
              class="px-3 py-1.5 text-xs font-semibold rounded-lg border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/60 text-rose-800 dark:text-rose-200 hover:bg-rose-100 dark:hover:bg-rose-900/60 cursor-pointer"
            >
              Clear keys
            </button>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
            <!-- API Key (hidden for Ollama) -->
            <div data-role="api-key-group">
              <label for="${id}-api-key" class="block text-xs font-semibold text-stone-800 dark:text-stone-200 mb-1">
                API Key <span data-role="api-key-provider-label" class="font-normal text-stone-500"></span>
              </label>
              <div class="flex gap-1.5">
                <input
                  id="${id}-api-key"
                  data-role="api-key-input"
                  type="password"
                  autocomplete="off"
                  spellcheck="false"
                  placeholder="Enter key (never sent to any backend)"
                  class="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 px-3 py-1.5 text-xs sm:text-sm text-stone-900 dark:text-stone-100"
                />
                <button
                  type="button"
                  data-action="toggle-key-visibility"
                  class="px-2.5 py-1.5 text-xs rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 text-stone-700 dark:text-stone-300 cursor-pointer"
                >
                  Show
                </button>
              </div>
            </div>

            <!-- Base URL (Ollama / OpenAI-compatible) -->
            <div data-role="base-url-group">
              <label for="${id}-base-url" class="block text-xs font-semibold text-stone-800 dark:text-stone-200 mb-1">
                Endpoint Base URL
              </label>
              <input
                id="${id}-base-url"
                data-role="base-url-input"
                type="url"
                placeholder="http://localhost:11434"
                class="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 px-3 py-1.5 text-xs sm:text-sm text-stone-900 dark:text-stone-100"
              />
            </div>

            <!-- Key Storage Mode -->
            <div>
              <label for="${id}-storage-mode" class="block text-xs font-semibold text-stone-800 dark:text-stone-200 mb-1">
                Key Storage Mode
              </label>
              <select
                id="${id}-storage-mode"
                data-role="storage-mode"
                class="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 px-3 py-1.5 text-xs sm:text-sm text-stone-900 dark:text-stone-100"
              >
                <option value="memory">Memory only (cleared on reload)</option>
                <option value="session">This tab only (sessionStorage)</option>
                <option value="local">Persist on this device (localStorage)</option>
              </select>
            </div>
          </div>

          <!-- Custom Model Override -->
          <div class="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
            <div>
              <label for="${id}-custom-model" class="block text-xs font-semibold text-stone-800 dark:text-stone-200 mb-1">
                Custom Model ID (optional)
              </label>
              <input
                id="${id}-custom-model"
                data-role="custom-model-input"
                type="text"
                placeholder="e.g. qwen2.5vl:7b or openrouter/..."
                class="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 px-3 py-1.5 text-xs sm:text-sm text-stone-900 dark:text-stone-100"
              />
            </div>

            <!-- Ollama CORS Guidance -->
            <div data-role="ollama-cors-help" class="md:col-span-2 rounded-lg border border-teal-200 dark:border-teal-900 bg-teal-50/70 dark:bg-teal-950/40 px-3.5 py-2.5 text-xs text-teal-950 dark:text-teal-100 space-y-1">
              <p class="font-semibold">Local Ollama CORS Setup (<code class="font-mono">OLLAMA_ORIGINS</code>)</p>
              <p class="text-teal-900 dark:text-teal-200">
                Allow this page to reach local Ollama by setting <code class="font-mono bg-white/80 dark:bg-stone-900 px-1 py-0.5 rounded">OLLAMA_ORIGINS="*"</code>
                (or <code class="font-mono bg-white/80 dark:bg-stone-900 px-1 py-0.5 rounded">https://micropasts.github.io</code>) before starting Ollama.
              </p>
              <p class="text-amber-900 dark:text-amber-200">
                <strong>Browser note:</strong> Safari will likely block <code class="font-mono">https://</code> pages from accessing local <code class="font-mono">http://localhost:11434</code> — please use <strong>Firefox</strong> or <strong>Chrome</strong> for local Ollama.
              </p>
            </div>
          </div>

          <!-- Pull Vision Model for Local Ollama -->
          <div
            data-role="ollama-pull-panel"
            class="rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950/70 px-3.5 py-3 space-y-2.5"
          >
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p class="text-xs font-semibold text-stone-900 dark:text-stone-100">Pull a Vision Model into Local Ollama</p>
                <p class="text-[11px] text-stone-600 dark:text-stone-400">
                  Download a multimodal model directly to your local Ollama server to analyze uploaded museum images.
                </p>
              </div>
              <div class="flex flex-wrap items-center gap-2">
                <label for="${id}-ollama-pull-select" class="sr-only">Vision model to pull</label>
                <select
                  id="${id}-ollama-pull-select"
                  data-role="ollama-pull-select"
                  class="rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 px-2.5 py-1.5 text-xs text-stone-900 dark:text-stone-100"
                >
                  ${ollamaVisionOptions}
                </select>
                <button
                  type="button"
                  data-action="pull-ollama-model"
                  class="px-3 py-1.5 text-xs font-semibold rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-stone-950 cursor-pointer disabled:opacity-50"
                >
                  Pull Vision Model
                </button>
                <button
                  type="button"
                  data-action="cancel-pull"
                  hidden
                  class="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/60 text-rose-800 dark:text-rose-200 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>

            <div data-role="ollama-pull-progress" hidden class="space-y-1">
              <div class="flex items-center justify-between text-[11px] text-stone-600 dark:text-stone-400">
                <span data-role="ollama-pull-status">Starting download...</span>
                <span data-role="ollama-pull-percent"></span>
              </div>
              <div class="w-full h-1.5 rounded-full bg-stone-200 dark:bg-stone-800 overflow-hidden">
                <div
                  data-role="ollama-pull-bar"
                  class="h-full bg-teal-600 dark:bg-teal-400 transition-all duration-150"
                  style="width: 0%"
                ></div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- Editable Prompt Controls Drawer -->
      <section
        id="${id}-prompts-drawer"
        data-role="prompts-drawer"
        hidden
        aria-label="Editable Prompt Templates"
        class="px-4 sm:px-6 py-4 border-b border-stone-200 dark:border-stone-800 bg-stone-100/80 dark:bg-stone-900/90"
      >
        <div class="space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 class="text-sm font-semibold text-stone-900 dark:text-stone-100">Cultural-Heritage Prompt Templates</h2>
              <p class="text-xs text-stone-600 dark:text-stone-400">Customize institutional style, voice, and accessibility rules for this session.</p>
            </div>
            <button
              type="button"
              data-action="reset-prompts"
              class="px-3 py-1.5 text-xs font-medium rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
            >
              Reset to Defaults
            </button>
          </div>

          <div>
            <label for="${id}-prompt-system" class="block text-xs font-semibold text-stone-800 dark:text-stone-200 mb-1">
              System Prompt (Shared Guardrails)
            </label>
            <textarea
              id="${id}-prompt-system"
              data-prompt-field="system"
              rows="4"
              class="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 px-3 py-2 text-xs font-mono text-stone-800 dark:text-stone-200"
            ></textarea>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            ${promptEditorFields}
          </div>
        </div>
      </section>

      <!-- AI Transparency Notice -->
      <div
        role="note"
        class="px-4 sm:px-6 py-2.5 border-b border-amber-200 dark:border-amber-900/70 bg-amber-50/90 dark:bg-amber-950/35 text-xs text-amber-950 dark:text-amber-200 flex items-start gap-2"
      >
        <span aria-hidden="true" class="font-bold shrink-0">Review required:</span>
        <p>
          Generated texts are <strong>AI-assisted drafts</strong> and must undergo curatorial and accessibility review for
          provenance accuracy, cultural sensitivity, and institutional tone of voice before publication.
        </p>
      </div>

      <!-- Inline Error / Info Banner -->
      <div
        data-role="error-banner"
        hidden
        role="alert"
        class="mx-4 sm:mx-6 mt-4 rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/50 px-4 py-3 text-xs sm:text-sm text-rose-900 dark:text-rose-100"
      >
        <div class="flex items-start justify-between gap-3">
          <div>
            <p data-role="error-message" class="font-semibold"></p>
            <p data-role="error-hint" class="text-xs text-rose-800 dark:text-rose-200 mt-1"></p>
            <div data-role="error-actions" hidden class="mt-2 flex flex-wrap items-center gap-2">
              <button
                type="button"
                data-action="quick-pull-vision"
                class="px-2.5 py-1 text-xs font-semibold rounded-md bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-stone-950 cursor-pointer"
              >
                Pull gemma3:4b (vision) into Ollama
              </button>
            </div>
          </div>
          <button
            type="button"
            data-action="dismiss-error"
            aria-label="Dismiss error"
            class="px-2 py-0.5 text-xs rounded border border-rose-300 dark:border-rose-700 hover:bg-rose-100 dark:hover:bg-rose-900 cursor-pointer shrink-0"
          >
            Dismiss
          </button>
        </div>
      </div>

      <!-- Split Input / Output Workspace -->
      <div class="grid grid-cols-1 xl:grid-cols-12 gap-6 p-4 sm:p-6">
        <!-- Left Panel: Object Image & Metadata -->
        <section aria-label="Object Inputs" class="xl:col-span-5 space-y-5">
          <!-- Image Upload / Dropzone -->
          <div class="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-4 space-y-3">
            <div class="flex items-center justify-between gap-2">
              <h2 class="text-sm font-semibold text-stone-900 dark:text-stone-100">Object Image</h2>
              <button
                type="button"
                data-action="load-sample"
                class="text-xs font-medium text-teal-700 dark:text-teal-400 hover:underline cursor-pointer"
              >
                Load sample object
              </button>
            </div>

            <div
              data-role="dropzone"
              class="mlw-dropzone relative rounded-xl border-2 border-dashed border-stone-300 dark:border-stone-700 bg-stone-50/70 dark:bg-stone-950/50 p-4 text-center transition-colors"
            >
              <input
                id="${id}-file-input"
                data-role="file-input"
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                class="sr-only"
              />

              <div data-role="dropzone-empty" class="py-3 space-y-2">
                <p class="text-xs sm:text-sm text-stone-700 dark:text-stone-300 font-medium">
                  Drag &amp; drop an object photograph here
                </p>
                <p class="text-xs text-stone-500 dark:text-stone-400">
                  Resized client-side via Canvas before encoding to keep payloads fast.
                </p>
                <label
                  for="${id}-file-input"
                  class="inline-block mt-1 px-3 py-1.5 text-xs font-medium rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-stone-800 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
                >
                  Choose Image File
                </label>
              </div>

              <div data-role="image-preview-wrap" hidden class="space-y-2">
                <img
                  data-role="image-preview"
                  alt="Uploaded museum object preview"
                  class="max-h-56 mx-auto rounded-lg object-contain border border-stone-200 dark:border-stone-800 bg-stone-100 dark:bg-stone-950"
                />
                <div class="flex items-center justify-between gap-2 text-xs text-stone-600 dark:text-stone-400">
                  <span data-role="image-meta"></span>
                  <button
                    type="button"
                    data-action="remove-image"
                    class="text-rose-700 dark:text-rose-400 font-medium hover:underline cursor-pointer"
                  >
                    Remove image
                  </button>
                </div>
              </div>
            </div>

            <!-- IIIF Manifest / Image URL Import -->
            <div class="pt-1">
              <div class="flex items-center justify-between gap-2 mb-1">
                <label for="${id}-iiif-url" class="block text-xs font-medium text-stone-700 dark:text-stone-300">
                  IIIF Manifest or Image URL (optional)
                </label>
                <button
                  type="button"
                  data-action="load-sample-iiif"
                  class="text-xs font-medium text-teal-700 dark:text-teal-400 hover:underline cursor-pointer shrink-0"
                >
                  Load Caryatid IIIF Manifest
                </button>
              </div>
              <div class="flex gap-2">
                <input
                  id="${id}-iiif-url"
                  data-role="iiif-url-input"
                  type="url"
                  placeholder="https://.../manifest.json or image URL"
                  class="flex-1 min-w-0 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 px-3 py-1.5 text-xs sm:text-sm text-stone-900 dark:text-stone-100"
                />
                <button
                  type="button"
                  data-action="import-url"
                  class="px-3 py-1.5 text-xs font-medium rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-stone-800 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer shrink-0"
                >
                  Import
                </button>
              </div>
            </div>
          </div>

          <!-- Curatorial Metadata Form -->
          <div class="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-4 space-y-3.5">
            <div class="flex items-center justify-between gap-2">
              <h2 class="text-sm font-semibold text-stone-900 dark:text-stone-100">Curatorial Metadata</h2>
              <div class="flex items-center gap-2">
                <label for="${id}-reading-level" class="text-xs text-stone-600 dark:text-stone-400">Reading level</label>
                <select
                  id="${id}-reading-level"
                  data-role="reading-level"
                  class="rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 px-2 py-1 text-xs text-stone-800 dark:text-stone-100"
                >
                  ${readingLevelOptions}
                </select>
              </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div class="sm:col-span-2">
                <label for="${id}-meta-title" class="block text-xs font-medium text-stone-700 dark:text-stone-300 mb-1">Title</label>
                <input
                  id="${id}-meta-title"
                  data-meta="title"
                  type="text"
                  placeholder="e.g. Red-figure kylix depicting a symposium"
                  class="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 px-3 py-1.5 text-sm text-stone-900 dark:text-stone-100"
                />
              </div>

              <div>
                <label for="${id}-meta-date" class="block text-xs font-medium text-stone-700 dark:text-stone-300 mb-1">Date / Period</label>
                <input
                  id="${id}-meta-date"
                  data-meta="date"
                  type="text"
                  placeholder="e.g. c. 480 BCE"
                  class="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 px-3 py-1.5 text-sm text-stone-900 dark:text-stone-100"
                />
              </div>

              <div>
                <label for="${id}-meta-medium" class="block text-xs font-medium text-stone-700 dark:text-stone-300 mb-1">Material / Medium</label>
                <input
                  id="${id}-meta-medium"
                  data-meta="medium"
                  type="text"
                  placeholder="e.g. Terracotta, wheel-thrown"
                  class="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 px-3 py-1.5 text-sm text-stone-900 dark:text-stone-100"
                />
              </div>

              <div>
                <label for="${id}-meta-provenance" class="block text-xs font-medium text-stone-700 dark:text-stone-300 mb-1">Findspot / Provenance</label>
                <input
                  id="${id}-meta-provenance"
                  data-meta="provenance"
                  type="text"
                  placeholder="e.g. Athens, Greece; excavated at Vulci"
                  class="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 px-3 py-1.5 text-sm text-stone-900 dark:text-stone-100"
                />
              </div>

              <div>
                <label for="${id}-meta-dimensions" class="block text-xs font-medium text-stone-700 dark:text-stone-300 mb-1">Dimensions</label>
                <input
                  id="${id}-meta-dimensions"
                  data-meta="dimensions"
                  type="text"
                  placeholder="e.g. H. 11.4 cm; Diam. 29.8 cm"
                  class="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 px-3 py-1.5 text-sm text-stone-900 dark:text-stone-100"
                />
              </div>

              <div class="sm:col-span-2">
                <label for="${id}-meta-accession" class="block text-xs font-medium text-stone-700 dark:text-stone-300 mb-1">Accession Number</label>
                <input
                  id="${id}-meta-accession"
                  data-meta="accessionNumber"
                  type="text"
                  placeholder="e.g. 1924.108"
                  class="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 px-3 py-1.5 text-sm text-stone-900 dark:text-stone-100"
                />
              </div>

              <div class="sm:col-span-2">
                <label for="${id}-meta-notes" class="block text-xs font-medium text-stone-700 dark:text-stone-300 mb-1">Curatorial Notes</label>
                <textarea
                  id="${id}-meta-notes"
                  data-meta="curatorialNotes"
                  rows="4"
                  placeholder="Key historical context, inscriptions, conservation history, community voices, or exhibition themes..."
                  class="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 px-3 py-2 text-sm text-stone-900 dark:text-stone-100"
                ></textarea>
              </div>
            </div>

            <!-- Generate / Cancel Actions -->
            <div class="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                data-action="generate-all"
                class="flex-1 sm:flex-none px-4 py-2 text-sm font-semibold rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-stone-950 transition-colors cursor-pointer disabled:opacity-50"
              >
                Generate All Drafts
                <span class="ml-1.5 text-[11px] opacity-80 font-normal hidden sm:inline">(⌘/Ctrl+Enter)</span>
              </button>

              <button
                type="button"
                data-action="cancel-generation"
                hidden
                class="px-3.5 py-2 text-sm font-medium rounded-lg border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/60 text-rose-800 dark:text-rose-200 hover:bg-rose-100 dark:hover:bg-rose-900 cursor-pointer"
              >
                Cancel
              </button>

              <button
                type="button"
                data-action="reset-workbench"
                class="px-3.5 py-2 text-sm font-medium rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
                title="Clear image, metadata, and generated drafts"
              >
                Clear all
              </button>

              <span data-role="status-label" class="text-xs text-stone-600 dark:text-stone-400"></span>
            </div>
          </div>
        </section>

        <!-- Right Panel: Editable Output Cards & Exports -->
        <section aria-label="Interpretation Drafts" class="xl:col-span-7 flex flex-col gap-4">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h2 class="text-sm font-semibold text-stone-900 dark:text-stone-100">
              Interpretation &amp; Accessibility Drafts
            </h2>
            <div class="flex flex-wrap items-center gap-1.5" role="group" aria-label="Export drafts">
              <button
                type="button"
                data-action="export"
                data-format="markdown-copy"
                class="px-2.5 py-1 text-xs font-medium rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
              >
                Copy MD
              </button>
              <button
                type="button"
                data-action="export"
                data-format="markdown"
                class="px-2.5 py-1 text-xs font-medium rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
              >
                .md
              </button>
              <button
                type="button"
                data-action="export"
                data-format="csv"
                class="px-2.5 py-1 text-xs font-medium rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
              >
                .csv
              </button>
              <button
                type="button"
                data-action="export"
                data-format="json"
                class="px-2.5 py-1 text-xs font-medium rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
              >
                .json
              </button>
              <button
                type="button"
                data-action="export"
                data-format="iiif"
                class="px-2.5 py-1 text-xs font-medium rounded-md border border-teal-300 dark:border-teal-800 bg-teal-50 dark:bg-teal-950/50 text-teal-900 dark:text-teal-200 hover:bg-teal-100 dark:hover:bg-teal-900/50 cursor-pointer"
              >
                IIIF 3.0
              </button>
            </div>
          </div>

          <!-- Visual Generation Progress Bar & Section Checklist -->
          <div
            data-role="generation-progress"
            hidden
            role="status"
            aria-label="Draft generation progress"
            class="rounded-xl border border-teal-200 dark:border-teal-800/80 bg-teal-50/80 dark:bg-teal-950/40 px-4 py-3 space-y-2.5"
          >
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="flex items-center gap-2 min-w-0">
                <svg class="w-4 h-4 text-teal-700 dark:text-teal-300 animate-spin shrink-0" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="3"></circle>
                  <path class="opacity-90" fill="currentColor" d="M4 12a8 8 0 018-8V1a11 11 0 00-11 11h3z"></path>
                </svg>
                <span data-role="progress-label" class="text-xs sm:text-sm font-semibold text-teal-950 dark:text-teal-100 truncate">
                  Generating drafts...
                </span>
              </div>
              <div class="flex items-center gap-2 shrink-0">
                <span data-role="progress-percent" class="text-xs font-mono font-medium text-teal-800 dark:text-teal-200"></span>
                <button
                  type="button"
                  data-action="cancel-generation"
                  class="px-2 py-0.5 text-xs font-medium rounded border border-rose-300 dark:border-rose-800 bg-white dark:bg-stone-900 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>

            <div class="w-full h-2 rounded-full bg-teal-200/70 dark:bg-teal-950 overflow-hidden">
              <div
                data-role="progress-bar"
                class="h-full rounded-full bg-teal-600 dark:bg-teal-400 transition-all duration-300"
                style="width: 0%"
              ></div>
            </div>

            <div class="flex flex-wrap items-center gap-1.5">
              ${ARTIFACT_DEFINITIONS.map(
                (def) => `
                  <span
                    data-progress-step="${escapeHtml(def.id)}"
                    data-step-state="pending"
                    class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium border border-stone-300 dark:border-stone-700 bg-white/80 dark:bg-stone-900 text-stone-600 dark:text-stone-400"
                  >
                    <span data-step-icon class="text-[10px]" aria-hidden="true">○</span>
                    <span>${escapeHtml(def.title)}</span>
                  </span>`
              ).join('')}
            </div>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            ${artifactCards}
          </div>
        </section>
      </div>
    </div>
  `;
}
