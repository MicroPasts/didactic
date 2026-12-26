/**
 * Export helpers for Markdown, CSV, JSON, and IIIF Presentation 3.0 snippets,
 * plus browser download (with revokeObjectURL cleanup) and clipboard helpers.
 */

import { sanitizeFilename, sanitizeUrl } from './sanitize.js';

/**
 * Generates a structured Markdown document of metadata and interpretation outputs.
 * @param {{ metadata?: Record<string, string>, outputs?: Record<string, string>, provider?: string, model?: string, readingLevel?: string }} data
 * @returns {string}
 */
export function toMarkdown(data = {}) {
  const metadata = data.metadata || {};
  const outputs = data.outputs || {};
  const title = (metadata.title || 'Untitled Museum Object').trim();

  const metaRows = [
    ['Date / Period', metadata.date],
    ['Material / Medium', metadata.medium],
    ['Findspot / Provenance', metadata.provenance],
    ['Dimensions', metadata.dimensions],
    ['Accession Number', metadata.accessionNumber],
    ['IIIF / Image URL', metadata.imageUrl],
  ].filter(([, v]) => v && String(v).trim());

  const lines = [
    `# ${title}`,
    '',
    '> **Draft Notice:** AI-assisted draft requiring curatorial review for provenance accuracy, cultural sensitivity, and institutional tone of voice.',
    '',
  ];

  if (metaRows.length > 0) {
    lines.push('## Object Metadata', '');
    for (const [label, value] of metaRows) {
      lines.push(`- **${label}:** ${String(value).trim()}`);
    }
    lines.push('');
  }

  if (metadata.curatorialNotes && metadata.curatorialNotes.trim()) {
    lines.push('### Curatorial Notes', '', metadata.curatorialNotes.trim(), '');
  }

  const sections = [
    ['Alt-Text', outputs.altText],
    ['Extended Description', outputs.extendedDescription],
    ['Gallery Label (Standard)', outputs.galleryLabel],
    ['Family / Audio Guide Script', outputs.familyAudio],
  ];

  for (const [heading, content] of sections) {
    lines.push(`## ${heading}`, '', (content || '_Not generated yet._').trim(), '');
  }

  if (data.provider || data.model) {
    lines.push(
      '---',
      `_Generated with ${data.provider || 'local/client'} (${data.model || 'unspecified model'})${data.readingLevel ? ` · Reading level: ${data.readingLevel}` : ''}_`,
      ''
    );
  }

  return lines.join('\n');
}

/**
 * Escapes a single CSV field per RFC 4180.
 * @param {unknown} value
 * @returns {string}
 */
function escapeCsvCell(value) {
  const str = value === null || value === undefined ? '' : String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Generates an RFC 4180 CSV export with headers and a single object row.
 * @param {{ metadata?: Record<string, string>, outputs?: Record<string, string>, provider?: string, model?: string, readingLevel?: string }} data
 * @returns {string}
 */
export function toCSV(data = {}) {
  const m = data.metadata || {};
  const o = data.outputs || {};

  const headers = [
    'accession_number',
    'title',
    'date',
    'medium',
    'provenance',
    'dimensions',
    'curatorial_notes',
    'image_url',
    'reading_level',
    'alt_text',
    'extended_description',
    'gallery_label',
    'family_audio_script',
    'provider',
    'model',
    'review_status',
  ];

  const row = [
    m.accessionNumber || '',
    m.title || '',
    m.date || '',
    m.medium || '',
    m.provenance || '',
    m.dimensions || '',
    m.curatorialNotes || '',
    m.imageUrl || '',
    data.readingLevel || 'general',
    o.altText || '',
    o.extendedDescription || '',
    o.galleryLabel || '',
    o.familyAudio || '',
    data.provider || '',
    data.model || '',
    'draft_requires_curatorial_review',
  ];

  return `${headers.map(escapeCsvCell).join(',')}\n${row.map(escapeCsvCell).join(',')}\n`;
}

/**
 * Generates a structured JSON export string.
 * @param {{ metadata?: Record<string, string>, outputs?: Record<string, string>, provider?: string, model?: string, readingLevel?: string }} data
 * @returns {string}
 */
export function toJSON(data = {}) {
  const payload = {
    schema: 'didactic-museum-workbench/v1',
    exportedAt: new Date().toISOString(),
    reviewStatus: 'draft_requires_curatorial_review',
    generation: {
      provider: data.provider || null,
      model: data.model || null,
      readingLevel: data.readingLevel || 'general',
    },
    metadata: {
      title: data.metadata?.title || '',
      date: data.metadata?.date || '',
      medium: data.metadata?.medium || '',
      provenance: data.metadata?.provenance || '',
      dimensions: data.metadata?.dimensions || '',
      accessionNumber: data.metadata?.accessionNumber || '',
      curatorialNotes: data.metadata?.curatorialNotes || '',
      imageUrl: data.metadata?.imageUrl || '',
    },
    outputs: {
      altText: data.outputs?.altText || '',
      extendedDescription: data.outputs?.extendedDescription || '',
      galleryLabel: data.outputs?.galleryLabel || '',
      familyAudio: data.outputs?.familyAudio || '',
    },
  };

  return JSON.stringify(payload, null, 2);
}

/**
 * Generates a IIIF Presentation API 3.0 snippet containing `label`, `summary`,
 * `metadata`, and `annotations` (AnnotationPage with W3C Web Annotations for
 * alt-text, extended description, gallery label, and family/audio script).
 * @param {{
 *   metadata?: Record<string, string>,
 *   outputs?: Record<string, string>,
 *   language?: string,
 *   manifestId?: string
 * }} data
 * @returns {string}
 */
export function toIIIFPresentation3(data = {}) {
  const m = data.metadata || {};
  const o = data.outputs || {};
  const lang = data.language || 'en';
  const slug = sanitizeFilename(m.accessionNumber || m.title, 'object');
  const baseUri =
    sanitizeUrl(data.manifestId) || `https://example.org/iiif/${slug}/manifest`;
  const canvasId = `${baseUri.replace(/\/manifest\/?$/, '')}/canvas/1`;

  const metadataPairs = [
    ['Date', m.date],
    ['Medium', m.medium],
    ['Provenance', m.provenance],
    ['Dimensions', m.dimensions],
    ['Accession Number', m.accessionNumber],
  ]
    .filter(([, value]) => value && String(value).trim())
    .map(([label, value]) => ({
      label: { [lang]: [label] },
      value: { [lang]: [String(value).trim()] },
    }));

  const annotations = [];

  if (o.altText && o.altText.trim()) {
    annotations.push({
      id: `${canvasId}/annotation/alt-text`,
      type: 'Annotation',
      motivation: 'describing',
      label: { [lang]: ['Alt-Text'] },
      body: {
        type: 'TextualBody',
        value: o.altText.trim(),
        language: lang,
        format: 'text/plain',
      },
      target: canvasId,
    });
  }

  if (o.extendedDescription && o.extendedDescription.trim()) {
    annotations.push({
      id: `${canvasId}/annotation/extended-description`,
      type: 'Annotation',
      motivation: 'describing',
      label: { [lang]: ['Extended Visual Description'] },
      body: {
        type: 'TextualBody',
        value: o.extendedDescription.trim(),
        language: lang,
        format: 'text/plain',
      },
      target: canvasId,
    });
  }

  if (o.galleryLabel && o.galleryLabel.trim()) {
    annotations.push({
      id: `${canvasId}/annotation/gallery-label`,
      type: 'Annotation',
      motivation: 'commenting',
      label: { [lang]: ['Gallery Label'] },
      body: {
        type: 'TextualBody',
        value: o.galleryLabel.trim(),
        language: lang,
        format: 'text/plain',
      },
      target: canvasId,
    });
  }

  if (o.familyAudio && o.familyAudio.trim()) {
    annotations.push({
      id: `${canvasId}/annotation/audio-guide-script`,
      type: 'Annotation',
      motivation: 'supplementing',
      label: { [lang]: ['Family / Audio Guide Script'] },
      body: {
        type: 'TextualBody',
        value: o.familyAudio.trim(),
        language: lang,
        format: 'text/plain',
      },
      target: canvasId,
    });
  }

  const summaryText = (o.galleryLabel || o.altText || '').trim();

  const snippet = {
    '@context': 'http://iiif.io/api/presentation/3/context.json',
    id: baseUri,
    type: 'Manifest',
    label: {
      [lang]: [(m.title || 'Untitled Museum Object').trim()],
    },
    ...(summaryText ? { summary: { [lang]: [summaryText] } } : {}),
    metadata: metadataPairs,
    annotations: [
      {
        id: `${canvasId}/annotations/interpretation`,
        type: 'AnnotationPage',
        items: annotations,
      },
    ],
  };

  return JSON.stringify(snippet, null, 2);
}

/**
 * Triggers a browser download and revokes the temporary object URL cleanly.
 * @param {string} content
 * @param {string} filename
 * @param {string} mimeType
 */
export function downloadFile(content, filename, mimeType = 'text/plain;charset=utf-8') {
  if (typeof document === 'undefined' || typeof URL === 'undefined') {
    throw new Error('downloadFile can only be invoked in a browser environment.');
  }

  const blob = new Blob([content], { type: mimeType });
  const objectUrl = URL.createObjectURL(blob);
  try {
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = filename;
    link.rel = 'noopener';
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    link.remove();
  } finally {
    // Defer slightly so Safari/Firefox finish initiating the download before revocation.
    setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  }
}

/**
 * Copies text to the clipboard with a fallback textarea for non-secure contexts.
 * @param {string} text
 * @returns {Promise<boolean>}
 */
export async function copyToClipboard(text) {
  const value = String(text ?? '');
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(value);
      return true;
    } catch {
      // Fall through to legacy execCommand fallback
    }
  }

  if (typeof document === 'undefined') return false;

  const textarea = document.createElement('textarea');
  textarea.value = value;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  try {
    return document.execCommand('copy');
  } catch {
    return false;
  } finally {
    textarea.remove();
  }
}
