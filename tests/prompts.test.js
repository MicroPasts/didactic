import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ARTIFACT_DEFINITIONS,
  ARTIFACT_IDS,
  READING_LEVELS,
  buildAllArtifactsJsonPrompt,
  buildArtifactPrompt,
  formatMetadataBlock,
  getDefaultPromptMap,
  parseAllArtifactsJson,
} from '../src/prompts.js';

test('ARTIFACT_DEFINITIONS includes all 4 expected museum artifacts', () => {
  assert.deepEqual(ARTIFACT_IDS, [
    'altText',
    'extendedDescription',
    'galleryLabel',
    'familyAudio',
  ]);
  assert.equal(ARTIFACT_DEFINITIONS.length, 4);
  assert.ok('ks2' in READING_LEVELS);
  assert.ok('ks3' in READING_LEVELS);
  assert.ok('general' in READING_LEVELS);
  assert.ok('specialist' in READING_LEVELS);
});

test('formatMetadataBlock includes non-empty fields and falls back cleanly when empty', () => {
  const empty = formatMetadataBlock({});
  assert.match(empty, /No structured curatorial metadata/);

  const filled = formatMetadataBlock({
    title: 'Bronze mirror',
    date: '2nd century CE',
    accessionNumber: 'ARC-12',
  });
  assert.match(filled, /- Title: Bronze mirror/);
  assert.match(filled, /- Date \/ Period: 2nd century CE/);
  assert.match(filled, /- Accession Number: ARC-12/);
  assert.doesNotMatch(filled, /Dimensions:/);
});

test('buildArtifactPrompt injects reading level, overrides, and image hint', () => {
  const { systemPrompt, userPrompt } = buildArtifactPrompt({
    artifactId: 'galleryLabel',
    metadata: { title: 'Ceramic jar', date: '1520' },
    readingLevel: 'ks2',
    promptOverrides: {
      system: 'Custom museum system prompt.',
      galleryLabel: 'Custom gallery label instructions.',
    },
    hasImage: true,
  });

  assert.equal(systemPrompt, 'Custom museum system prompt.');
  assert.match(userPrompt, /Custom gallery label instructions\./);
  assert.match(userPrompt, /KS2 \(Ages 7–11\)/);
  assert.match(userPrompt, /An image of the museum object is attached/);
});

test('buildArtifactPrompt throws on unknown artifact ID', () => {
  assert.throws(() => buildArtifactPrompt({ artifactId: 'unknownCard' }), /Unknown artifact ID/);
});

test('buildAllArtifactsJsonPrompt requests all 4 JSON keys', () => {
  const defaults = getDefaultPromptMap();
  assert.ok(defaults.system.length > 20);
  const { userPrompt } = buildAllArtifactsJsonPrompt({
    metadata: { title: 'Astrolabe' },
    readingLevel: 'general',
    hasImage: false,
  });
  assert.match(userPrompt, /"altText"/);
  assert.match(userPrompt, /"extendedDescription"/);
  assert.match(userPrompt, /"galleryLabel"/);
  assert.match(userPrompt, /"familyAudio"/);
});

test('parseAllArtifactsJson parses raw JSON, fenced JSON, and JSON embedded in prose', () => {
  const raw = JSON.stringify({
    altText: 'Blue glazed ceramic jar.',
    extendedDescription: 'A cylindrical jar with cobalt blue scrollwork.',
    galleryLabel: 'Renaissance apothecaries stored ointments in jars like this.',
    familyAudio: 'Look closely at the blue writing across the front.',
  });

  assert.equal(parseAllArtifactsJson(raw)?.altText, 'Blue glazed ceramic jar.');

  const fenced = `Here is the result:\n\`\`\`json\n${raw}\n\`\`\``;
  assert.equal(parseAllArtifactsJson(fenced)?.galleryLabel, 'Renaissance apothecaries stored ointments in jars like this.');

  assert.equal(parseAllArtifactsJson('Not valid JSON at all'), null);
});
