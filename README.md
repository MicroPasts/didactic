# Didactic — Museum Label, Alt-Text & Extended Description Workbench

An interactive, framework-agnostic, **100% client-side** ES module workbench for museums, galleries, archives, and heritage teams to draft and refine:

- **Alt-Text** — Concise, objective, screen-reader-friendly (~125 characters, no "Image of..." prefix)
- **Extended Description** — Detailed visual description for blind and low-vision visitors (medium, composition, inscriptions, condition)
- **Gallery Label (Standard)** — Plain-language wall label (60–100 words, configurable reading level: KS2, KS3, General Adult, Specialist)
- **Family / Audio Guide Script** — Conversational, sensory-led script for families and audio transcripts

Includes live readability metrics (word/character count, reading time, Flesch Reading Ease / Flesch-Kincaid Grade, passive-voice and curatorial jargon flags), client-side Canvas image resizing, IIIF Manifest / Image URL import, and one-click export to **Markdown**, **CSV**, **JSON**, and **IIIF Presentation 3.0**.

---

## Data Sovereignty & Client-Side Key Security

Didactic runs **entirely in the browser with no backend server**:

1. **Offline / Local Default (Recommended for sensitive collections):**
   Connect directly to a local [Ollama](https://ollama.com/) instance (`http://localhost:11434`). No API key is needed and neither images nor unpublished curatorial metadata leave your computer.
2. **Direct-to-Provider Cloud Keys (BYOK):**
   When you choose Google Gemini, Anthropic Claude, or an OpenAI-compatible endpoint (OpenAI, OpenRouter, LM Studio, vLLM), your API key is sent directly from your browser to the chosen provider endpoint—never through an intermediary proxy.
3. **Explicit Key Storage Controls:**
   - **Memory only (default):** Keys are cleared automatically when you reload or close the tab.
   - **Session (`sessionStorage`):** Kept only for the current browser tab.
   - **Local (`localStorage`):** Persisted on the current device for convenience.
   - Use the **Clear keys** button in Provider Settings at any time to wipe keys from memory, `sessionStorage`, and `localStorage`.

> **Security trade-off:** Client-side BYOK is ideal for personal workstations, internal curatorial tools, and static GitHub Pages deployments without infrastructure costs. Do **not** hardcode shared institutional API keys into public client bundles, and avoid storing keys in `localStorage` on shared gallery kiosks or public terminals.

---

## Local Ollama Setup (`OLLAMA_ORIGINS`)

Because browsers enforce CORS on requests from web pages to `http://localhost:11434`, configure `OLLAMA_ORIGINS` before starting Ollama. You can either allow all origins (`*`) for convenience, or scope it specifically to `https://micropasts.github.io` (comma-separated origins are supported).

> **Browser compatibility note:** Safari blocks `https://` pages from making requests to `http://localhost:11434` (mixed-content / local-network restriction). When using the hosted GitHub Pages demo with local Ollama, use **Firefox** or **Chrome**.

### Standard Ollama Install — macOS Desktop App
```bash
# Option A: Allow only micropasts.github.io (recommended)
launchctl setenv OLLAMA_ORIGINS "https://micropasts.github.io"

# Option B: Allow all origins (useful if also testing on localhost)
launchctl setenv OLLAMA_ORIGINS "*"
```
Quit and reopen the **Ollama** app from the menu bar, then pull a vision model (or use the **Pull Vision Model** button inside Provider Settings):
```bash
ollama pull gemma3:4b
# or: ollama pull llama3.2-vision:11b
```

### Homebrew Ollama Install (`brew install ollama`) on macOS

#### 1. Quick interactive run (foreground)
Stop the background service first so port `11434` is free, then start Ollama with `OLLAMA_ORIGINS`:
```bash
brew services stop ollama

# Allow micropasts.github.io only:
OLLAMA_ORIGINS="https://micropasts.github.io" ollama serve

# Or allow all origins:
OLLAMA_ORIGINS="*" ollama serve
```

#### 2. Persistent Homebrew background service (`brew services`)
To keep `OLLAMA_ORIGINS` active across reboots when running Ollama via `brew services`:
```bash
# Stop the service
brew services stop ollama

# Add OLLAMA_ORIGINS to the Homebrew LaunchAgent plist
# (Replace "https://micropasts.github.io" with "*" to allow all origins)
/usr/libexec/PlistBuddy -c "Add :EnvironmentVariables dict" ~/Library/LaunchAgents/homebrew.mxcl.ollama.plist 2>/dev/null || true
/usr/libexec/PlistBuddy -c "Delete :EnvironmentVariables:OLLAMA_ORIGINS" ~/Library/LaunchAgents/homebrew.mxcl.ollama.plist 2>/dev/null || true
/usr/libexec/PlistBuddy -c "Add :EnvironmentVariables:OLLAMA_ORIGINS string https://micropasts.github.io" ~/Library/LaunchAgents/homebrew.mxcl.ollama.plist

# Restart the service
brew services start ollama
```
*(You can pass multiple origins as a comma-separated list, e.g. `https://micropasts.github.io,http://localhost:5173`.)*

### Standard Ollama Install — Linux (`systemd` or terminal)
```bash
# Foreground terminal:
OLLAMA_ORIGINS="https://micropasts.github.io" ollama serve
# or:
OLLAMA_ORIGINS="*" ollama serve
```
For the Linux `systemd` service, run `sudo systemctl edit ollama.service` and add:
```ini
[Service]
Environment="OLLAMA_ORIGINS=https://micropasts.github.io"
# Or: Environment="OLLAMA_ORIGINS=*"
```
Then reload and restart:
```bash
sudo systemctl daemon-reload && sudo systemctl restart ollama
```

### Standard Ollama Install — Windows (PowerShell)
```powershell
# Current session (micropasts.github.io only):
$env:OLLAMA_ORIGINS="https://micropasts.github.io"
# Or allow all origins:
$env:OLLAMA_ORIGINS="*"
ollama serve
```
To persist it for the Windows Ollama app, set a User Environment Variable named `OLLAMA_ORIGINS` to `https://micropasts.github.io` (or `*`) in **System Properties → Environment Variables**, then quit and reopen Ollama.

---

## Installation & Usage

### ES Module (Vanilla JS / Vite)
```js
import { MuseumLabelWorkbench } from 'didactic-museum-workbench';
import 'didactic-museum-workbench/style.css';

const workbench = new MuseumLabelWorkbench('#workbench', {
  defaultProvider: 'ollama', // 'ollama' | 'gemini' | 'claude' | 'openai-compat'
  readingLevel: 'general',   // 'ks2' | 'ks3' | 'general' | 'specialist'
  autoDetectOllama: true,
  onChange: ({ metadata, outputs }) => {
    console.log('Updated drafts:', outputs);
  },
});

// Clean up listeners, abort in-flight fetch requests, and revoke Object URLs:
// workbench.destroy();
```

### React
```jsx
import { useEffect, useRef } from 'react';
import { MuseumLabelWorkbench } from 'didactic-museum-workbench';
import 'didactic-museum-workbench/style.css';

export function LabelWorkbench({ onChange }) {
  const containerRef = useRef(null);

  useEffect(() => {
    if (!containerRef.current) return;
    const instance = new MuseumLabelWorkbench(containerRef.current, {
      defaultProvider: 'ollama',
      onChange,
    });
    return () => instance.destroy();
  }, [onChange]);

  return <div ref={containerRef} />;
}
```

### Vue 3
```vue
<script setup>
import { onMounted, onBeforeUnmount, ref } from 'vue';
import { MuseumLabelWorkbench } from 'didactic-museum-workbench';
import 'didactic-museum-workbench/style.css';

const container = ref(null);
let instance = null;

onMounted(() => {
  instance = new MuseumLabelWorkbench(container.value, {
    defaultProvider: 'ollama',
  });
});

onBeforeUnmount(() => {
  instance?.destroy();
});
</script>

<template>
  <div ref="container" />
</template>
```

### UMD / Script Tag
```html
<link rel="stylesheet" href="./dist/didactic.css" />
<div id="workbench"></div>
<script src="./dist/didactic.umd.cjs"></script>
<script>
  const wb = new window.MuseumLabelWorkbench.MuseumLabelWorkbench('#workbench', {
    defaultProvider: 'ollama',
  });
</script>
```

---

## Development, Testing & GitHub Pages Build

```bash
npm install
npm test          # Run unit tests (readability, prompts, export, providers & AbortController)
npm run dev       # Start local Vite dev server
npm run build     # Build library (dist/) and static GitHub Pages demo (docs/)
```

---

## AI-Assistance Disclosure

This software was developed with AI assistance for architecture scaffolding, code generation, documentation, and test authoring, with human review and verification. All museum interpretation outputs generated by this tool are **drafts** and must be reviewed by qualified curatorial, collections, and accessibility staff for factual provenance accuracy, cultural sensitivity, and institutional tone of voice before public display.

---

## License

Licensed under the **MIT License**. See [LICENSE](./LICENSE) for details.
