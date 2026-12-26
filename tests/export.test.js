import test from 'node:test';
import assert from 'node:assert/strict';
import {
  toCSV,
  toIIIFPresentation3,
  toJSON,
  toMarkdown,
} from '../src/export.js';

const SAMPLE_EXPORT = {
  provider: 'ollama',
  model: 'gemma3:4b',
  readingLevel: 'general',
  metadata: {
    title: 'Albarello, "Rose Ointment" Jar',
    date: 'c. 1520',
    medium: 'Tin-glazed earthenware',
    provenance: 'Faenza, Italy',
    dimensions: 'H. 24.5 cm',
    accessionNumber: 'CER-1908-042',
    curatorialNotes: 'Used in a Renaissance pharmacy.',
    imageUrl: 'https://example.org/images/cer-1908-042.jpg',
  },
  outputs: {
    altText: 'Cylindrical blue-and-ochre ceramic pharmacy jar with a Latin scroll band.',
    extendedDescription: 'A waisted tin-glazed earthenware jar painted in cobalt blue and ochre.',
    galleryLabel: 'Renaissance pharmacies stored herbal ointments in colourful jars like this one.',
    familyAudio: 'Imagine stepping into a busy Italian pharmacy five hundred years ago.',
  },
};

test('toMarkdown includes title, AI review notice, metadata, and all 4 sections', () => {
  const md = toMarkdown(SAMPLE_EXPORT);
  assert.match(md, /# Albarello, "Rose Ointment" Jar/);
  assert.match(md, /AI-assisted draft requiring curatorial review/);
  assert.match(md, /## Alt-Text/);
  assert.match(md, /## Extended Description/);
  assert.match(md, /## Gallery Label \(Standard\)/);
  assert.match(md, /## Family \/ Audio Guide Script/);
  assert.match(md, /CER-1908-042/);
});

test('toCSV produces valid RFC 4180 escaped header and data row', () => {
  const csv = toCSV(SAMPLE_EXPORT);
  const lines = csv.trim().split('\n');
  assert.equal(lines.length, 2);
  assert.match(lines[0], /^accession_number,title,date,/);
  // Title contains comma and quotes — must be quoted and internal quotes doubled
  assert.ok(lines[1].includes('"Albarello, ""Rose Ointment"" Jar"'));
  assert.ok(lines[1].includes('draft_requires_curatorial_review'));
});

test('toJSON serializes structured schema with reviewStatus and outputs', () => {
  const parsed = JSON.parse(toJSON(SAMPLE_EXPORT));
  assert.equal(parsed.schema, 'didactic-museum-workbench/v1');
  assert.equal(parsed.reviewStatus, 'draft_requires_curatorial_review');
  assert.equal(parsed.metadata.accessionNumber, 'CER-1908-042');
  assert.equal(parsed.outputs.altText, SAMPLE_EXPORT.outputs.altText);
});

test('toIIIFPresentation3 produces valid IIIF Presentation 3.0 manifest snippet with annotations', () => {
  const iiif = JSON.parse(toIIIFPresentation3(SAMPLE_EXPORT));
  assert.equal(iiif['@context'], 'http://iiif.io/api/presentation/3/context.json');
  assert.equal(iiif.type, 'Manifest');
  assert.deepEqual(iiif.label, { en: ['Albarello, "Rose Ointment" Jar'] });
  assert.deepEqual(iiif.summary, { en: [SAMPLE_EXPORT.outputs.galleryLabel] });
  assert.ok(Array.isArray(iiif.metadata) && iiif.metadata.length === 5);

  const items = iiif.annotations?.[0]?.items || [];
  assert.equal(items.length, 4);
  assert.equal(items[0].motivation, 'describing');
  assert.equal(items[0].body.value, SAMPLE_EXPORT.outputs.altText);
  assert.equal(items[2].motivation, 'commenting');
  assert.equal(items[3].motivation, 'supplementing');
});
