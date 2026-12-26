import { MuseumLabelWorkbench } from '../src/index.js';

// Start in light mode by default
if (typeof document !== 'undefined') {
  document.documentElement.classList.remove('dark');
}

const workbench = new MuseumLabelWorkbench('#workbench-app', {
  defaultProvider: 'ollama',
  readingLevel: 'general',
  autoDetectOllama: true,
  showThemeToggle: true,
});

// Expose for debugging in console
window.__didacticWorkbench = workbench;
