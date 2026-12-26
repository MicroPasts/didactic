import test from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzeText,
  classifyReadingEase,
  countSentences,
  countSyllables,
  detectJargon,
  detectPassiveVoice,
  formatReadingTime,
} from '../src/readability.js';

test('analyzeText handles empty and whitespace-only strings', () => {
  const empty = analyzeText('   \n  ');
  assert.equal(empty.wordCount, 0);
  assert.equal(empty.charCount, 0);
  assert.equal(empty.fleschReadingEase, null);
  assert.equal(empty.fleschKincaidGrade, null);
  assert.equal(empty.readingLevelLabel, 'No text');
  assert.deepEqual(empty.passiveVoiceFlags, []);
  assert.deepEqual(empty.jargonFlags, []);
});

test('countSyllables estimates English syllable counts reasonably', () => {
  assert.equal(countSyllables('jar'), 1);
  assert.equal(countSyllables('museum'), 2);
  assert.equal(countSyllables('pottery'), 3);
  assert.equal(countSyllables(''), 0);
});

test('countSentences ignores common curatorial abbreviations', () => {
  const text = 'Made c. 1520 in Faenza, Italy. See fig. 4 for comparison.';
  assert.equal(countSentences(text), 2);
});

test('analyzeText computes higher Flesch Reading Ease for plain language than academic prose', () => {
  const plain =
    'Look at this blue clay jar. A potter shaped it by hand five hundred years ago. People kept rose cream inside it to heal sore skin.';
  const dense =
    'This anthropomorphic polychrome vitreous vessel exemplifies Renaissance apothecary iconography, demonstrating extant stratigraphic provenance and typological juxtaposition.';

  const plainMetrics = analyzeText(plain);
  const denseMetrics = analyzeText(dense);

  assert.ok(plainMetrics.wordCount > 20);
  assert.ok(plainMetrics.fleschReadingEase > denseMetrics.fleschReadingEase);
  assert.ok(plainMetrics.fleschKincaidGrade < denseMetrics.fleschKincaidGrade);
  assert.equal(denseMetrics.jargonFlags.length >= 4, true);
});

test('detectPassiveVoice flags passive constructions but ignores common adjectives', () => {
  const passiveText = 'The jar was excavated in 1908 and was painted with cobalt glaze.';
  const flags = detectPassiveVoice(passiveText);
  assert.equal(flags.length, 2);
  assert.equal(flags[0].phrase.toLowerCase(), 'was excavated');

  const adjText = 'The bowl is red and the lid is wooden.';
  assert.equal(detectPassiveVoice(adjText).length, 0);
});

test('detectJargon finds specialist terms with plain-language alternatives', () => {
  const flags = detectJargon('The incised polychrome faience shows zoomorphic iconography.');
  const terms = flags.map((f) => f.term);
  assert.ok(terms.includes('incised'));
  assert.ok(terms.includes('polychrome'));
  assert.ok(terms.includes('faience'));
  assert.ok(terms.includes('zoomorphic'));
  assert.ok(terms.includes('iconography'));
  assert.ok(flags.every((f) => typeof f.suggestion === 'string' && f.suggestion.length > 0));
});

test('classifyReadingEase and formatReadingTime return clear labels', () => {
  assert.equal(classifyReadingEase(85), 'Very easy (KS2 / Family)');
  assert.equal(classifyReadingEase(65), 'Standard (General public)');
  assert.equal(classifyReadingEase(20), 'Very difficult (Specialist)');
  assert.equal(formatReadingTime(0), '0s');
  assert.equal(formatReadingTime(45), '45s');
  assert.equal(formatReadingTime(125), '2m 5s');
});
