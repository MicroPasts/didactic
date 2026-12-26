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

Because browsers enforce CORS on requests from web pages to `http://localhost:11434`, start Ollama with `OLLAMA_ORIGINS` configured to allow your workbench origin (or `*` for local development):

### macOS (Ollama Desktop App)
```bash
launchctl setenv OLLAMA_ORIGINS "*"
# Quit and reopen the Ollama app, then pull a vision model:
ollama pull gemma3
# or: ollama pull llama3.2-vision
```

### Linux / Terminal (`ollama serve`)
```bash
OLLAMA_ORIGINS="*" ollama serve
```

### Windows (PowerShell)
```powershell
$env:OLLAMA_ORIGINS="*"
ollama serve
```

For production intranets, replace `"*"` with your exact origin (e.g., `https://museum.example.org`).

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
