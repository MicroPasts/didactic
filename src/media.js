/**
 * Client-side image resizing (via HTMLCanvasElement) and IIIF Manifest / Image URL import.
 * Manages Object URL lifecycle safely so callers can revoke previews cleanly.
 */

import { sanitizeUrl } from './sanitize.js';

/**
 * Resizes an image File or Blob on a client-side Canvas to keep LLM payloads fast.
 * @param {Blob} blob
 * @param {{ maxDimension?: number, quality?: number, outputMimeType?: string }} [options]
 * @returns {Promise<{ base64: string, mimeType: string, width: number, height: number, previewUrl: string, byteSize: number }>}
 */
export async function resizeImageBlob(blob, options = {}) {
  const {
    maxDimension = 1280,
    quality = 0.85,
    outputMimeType = 'image/jpeg',
  } = options;

  const objectUrl = URL.createObjectURL(blob);
  try {
    const img = await loadHtmlImage(objectUrl);
    const { width: srcW, height: srcH } = img;
    const scale = Math.min(1, maxDimension / Math.max(srcW || 1, srcH || 1));
    const width = Math.max(1, Math.round(srcW * scale));
    const height = Math.max(1, Math.round(srcH * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not initialize 2D canvas context for image resizing.');
    }

    // Fill neutral background when converting transparent PNG/WebP to JPEG
    if (outputMimeType === 'image/jpeg') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, height);
    }
    ctx.drawImage(img, 0, 0, width, height);

    const dataUrl = canvas.toDataURL(outputMimeType, quality);
    const commaIdx = dataUrl.indexOf(',');
    const base64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : '';
    const byteSize = Math.round((base64.length * 3) / 4);

    // Create a clean preview Blob URL from the resized image
    const resizedBlob = await new Promise((resolve) =>
      canvas.toBlob((b) => resolve(b || blob), outputMimeType, quality)
    );
    const previewUrl = URL.createObjectURL(resizedBlob);

    return {
      base64,
      mimeType: outputMimeType,
      width,
      height,
      previewUrl,
      byteSize,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Loads an image element from a URL.
 * @param {string} src
 * @returns {Promise<HTMLImageElement>}
 */
function loadHtmlImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to decode image file.'));
    img.src = src;
  });
}

/**
 * Extracts a plain string from a IIIF v2/v3 language map or string value.
 * @param {unknown} val
 * @returns {string}
 */
export function extractIiifText(val) {
  if (!val) return '';
  if (typeof val === 'string') return stripSimpleHtml(val);
  if (Array.isArray(val)) {
    return val.map(extractIiifText).filter(Boolean).join('; ');
  }
  if (typeof val === 'object') {
    if ('@value' in val) return stripSimpleHtml(String(val['@value']));
    const map = /** @type {Record<string, unknown>} */ (val);
    const preferred = map.en || map.none || Object.values(map)[0];
    return extractIiifText(preferred);
  }
  return '';
}

function stripSimpleHtml(input) {
  return String(input || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Parses a IIIF Presentation v2 or v3 Manifest JSON into structured museum metadata
 * and a best-effort image URL.
 * @param {Record<string, any>} manifest
 * @returns {{ metadata: Record<string, string>, imageUrl: string | null }}
 */
export function parseIiifManifest(manifest) {
  const metadata = {
    title: extractIiifText(manifest?.label),
    date: '',
    medium: '',
    provenance: '',
    dimensions: '',
    accessionNumber: '',
    curatorialNotes: extractIiifText(manifest?.summary || manifest?.description),
  };

  let culturePeriod = '';
  const extraNotes = [];
  const entries = Array.isArray(manifest?.metadata) ? manifest.metadata : [];

  for (const entry of entries) {
    const rawLabel = extractIiifText(entry?.label);
    const label = rawLabel.toLowerCase();
    const value = extractIiifText(entry?.value);
    if (!value) continue;

    if (!metadata.date && /\b(production date|date|created|year|century)\b/.test(label)) {
      metadata.date = value;
    } else if (!culturePeriod && /\b(cultures?\/?periods?|period|culture|era|dynasty)\b/.test(label)) {
      culturePeriod = value;
    } else if (!metadata.medium && /\b(medium|materials?|technique|support|format)\b/.test(label)) {
      metadata.medium = value;
    } else if (!metadata.provenance && /\b(findspot|provenance|origin|place|excavated|geography)\b/.test(label)) {
      metadata.provenance = value;
    } else if (!metadata.dimensions && /\b(dimensions?|size|measurements?|extent)\b/.test(label)) {
      metadata.dimensions = value;
    } else if (
      !metadata.accessionNumber &&
      /\b(accession|museum number|registration number|object number|catalogue number|catalog number|identifier|inventory|call number)\b/.test(label)
    ) {
      metadata.accessionNumber = value;
    } else if (
      /\b(curator|comment|acquisition|location|department|object type|credit|bibliographic|reference|inscription)\b/.test(label)
    ) {
      extraNotes.push(`${rawLabel}: ${value}`);
    }
  }

  if (culturePeriod) {
    metadata.date = metadata.date ? `${metadata.date} (${culturePeriod})` : culturePeriod;
  }

  const attribution = extractIiifText(manifest?.requiredStatement?.value || manifest?.attribution);
  if (attribution) {
    extraNotes.push(`Attribution: ${attribution}`);
  }

  if (extraNotes.length > 0) {
    metadata.curatorialNotes = [metadata.curatorialNotes, extraNotes.join('\n')]
      .filter(Boolean)
      .join('\n\n');
  }

  // Locate a representative image URL (v3 items -> AnnotationPage -> Annotation -> body, or v2 sequences/thumbnail)
  let imageUrl = null;
  const thumb = manifest?.thumbnail;
  if (typeof thumb === 'string') {
    imageUrl = thumb;
  } else if (Array.isArray(thumb) && thumb[0]?.id) {
    imageUrl = thumb[0].id;
  } else if (thumb?.id || thumb?.['@id']) {
    imageUrl = thumb.id || thumb['@id'];
  }

  if (!imageUrl && Array.isArray(manifest?.items)) {
    const firstCanvas = manifest.items[0];
    const body = firstCanvas?.items?.[0]?.items?.[0]?.body;
    const bodyObj = Array.isArray(body) ? body[0] : body;
    imageUrl = bodyObj?.id || bodyObj?.['@id'] || null;
  }

  if (!imageUrl && Array.isArray(manifest?.sequences)) {
    const firstCanvas = manifest.sequences[0]?.canvases?.[0];
    const resource = firstCanvas?.images?.[0]?.resource;
    imageUrl = resource?.['@id'] || resource?.id || null;
  }

  return {
    metadata,
    imageUrl: sanitizeUrl(imageUrl),
  };
}

/**
 * Imports either a IIIF Manifest URL (JSON) or a direct Image URL.
 * @param {string} rawUrl
 * @param {{ signal?: AbortSignal, maxDimension?: number }} [options]
 * @returns {Promise<{
 *   sourceType: 'iiif-manifest' | 'image-url',
 *   metadata: Record<string, string>,
 *   image: { base64: string, mimeType: string, width: number, height: number, previewUrl: string, byteSize: number } | null,
 *   imageUrl: string | null,
 *   warning?: string
 * }>}
 */
export async function importFromUrl(rawUrl, options = {}) {
  const validUrl = sanitizeUrl(rawUrl);
  if (!validUrl) {
    throw new Error('Please enter a valid http:// or https:// IIIF Manifest or image URL.');
  }

  let response;
  try {
    response = await fetch(validUrl, { signal: options.signal });
  } catch (err) {
    if (err?.name === 'AbortError') throw err;
    throw new Error(
      'Could not fetch that URL from the browser (likely blocked by CORS or offline). Download the image locally and drop it into the uploader instead.'
    );
  }

  if (!response.ok) {
    throw new Error(`URL returned HTTP ${response.status}.`);
  }

  const contentType = (response.headers.get('content-type') || '').toLowerCase();

  // Direct image response
  if (contentType.startsWith('image/')) {
    const blob = await response.blob();
    const image = await resizeImageBlob(blob, { maxDimension: options.maxDimension || 1280 });
    return {
      sourceType: 'image-url',
      metadata: { imageUrl: validUrl },
      image,
      imageUrl: validUrl,
    };
  }

  // Try parsing as IIIF Manifest or IIIF Image API info.json
  const json = await response.json().catch(() => null);
  if (!json || typeof json !== 'object') {
    throw new Error('URL did not return an image or a valid IIIF Manifest JSON document.');
  }

  // Handle IIIF Image API info.json directly
  const contextStr = Array.isArray(json['@context'])
    ? json['@context'].join(' ')
    : String(json['@context'] || '');
  if (contextStr.includes('iiif.io/api/image') || json.type === 'ImageService3' || json.type === 'ImageService2') {
    const serviceBase = (json.id || json['@id'] || validUrl.replace(/\/info\.json$/i, '')).replace(/\/+$/, '');
    const resolvedImageUrl = `${serviceBase}/full/max/0/default.jpg`;
    const imgResp = await fetch(resolvedImageUrl, { signal: options.signal });
    if (!imgResp.ok) {
      throw new Error(`IIIF Image service returned HTTP ${imgResp.status}.`);
    }
    const blob = await imgResp.blob();
    const image = await resizeImageBlob(blob, { maxDimension: options.maxDimension || 1280 });
    return {
      sourceType: 'image-url',
      metadata: { imageUrl: resolvedImageUrl },
      image,
      imageUrl: resolvedImageUrl,
    };
  }

  const parsed = parseIiifManifest(json);
  parsed.metadata.imageUrl = parsed.imageUrl || validUrl;

  let image = null;
  let warning;
  if (parsed.imageUrl) {
    try {
      const imgResp = await fetch(parsed.imageUrl, { signal: options.signal });
      if (imgResp.ok) {
        const blob = await imgResp.blob();
        image = await resizeImageBlob(blob, { maxDimension: options.maxDimension || 1280 });
      } else {
        warning = `Manifest metadata imported, but the image URL returned HTTP ${imgResp.status}. You can still upload the image manually.`;
      }
    } catch (err) {
      if (err?.name === 'AbortError') throw err;
      warning =
        'Manifest metadata imported, but the image host blocked browser CORS access. Upload the image file manually if needed.';
    }
  }

  return {
    sourceType: 'iiif-manifest',
    metadata: parsed.metadata,
    image,
    imageUrl: parsed.imageUrl,
    warning,
  };
}
