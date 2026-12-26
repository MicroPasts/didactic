/**
 * Pure client-side text readability and museum-writing quality metrics.
 * Zero external dependencies.
 */

/**
 * Common academic/curatorial jargon terms paired with plain-language alternatives.
 */
export const JARGON_DICTIONARY = {
  anthropomorphic: 'human-shaped',
  provenance: 'history of ownership or origin',
  iconography: 'visual symbols and imagery',
  polychrome: 'multicoloured',
  repousse: 'hammered in relief from behind',
  'repoussé': 'hammered in relief from behind',
  extant: 'surviving',
  provenience: 'exact findspot',
  typology: 'classification by type',
  stratigraphy: 'soil layers',
  incised: 'carved or scratched into',
  vitreous: 'glass-like',
  faience: 'glazed ceramic',
  patina: 'aged surface finish',
  epigraphy: 'inscriptions',
  zoomorphic: 'animal-shaped',
  juxtaposition: 'side-by-side contrast',
  vernacular: 'everyday local style',
  chiaroscuro: 'strong light and shadow',
  provenanced: 'with recorded origin',
  monolithic: 'carved from a single stone',
  didactic: 'educational',
  curatorial: 'museum-specialist',
  oeuvre: 'body of work',
  motif: 'recurring pattern or design',
  patrimony: 'cultural heritage',
  provenantial: 'origin-related',
  palaeography: 'study of historic handwriting',
  paleography: 'study of historic handwriting',
  numismatic: 'coin-related',
  liturgical: 'used in religious services',
  funerary: 'used in burials',
  votive: 'offered in devotion',
  apocryphal: 'of doubtful authenticity',
};

const PASSIVE_REGEX =
  /\b(am|is|are|was|were|be|been|being)\s+(?:(?:not|never|also|often|usually|commonly|originally|previously|later|recently|widely|probably|possibly|believed to be)\s+)?([a-z]+(?:ed|en|wn|nt|lt|pt|ght|ade|one|ung|unk|uck|old|aid|ent|ept))\b/gi;

// Common adjectives ending in -ed/-en that look like past participles after "be"
const PASSIVE_EXCEPTIONS = new Set([
  'red',
  'bed',
  'open',
  'green',
  'wooden',
  'golden',
  'woolen',
  'woollen',
  'earthen',
  'linen',
  'modern',
  'ancient',
  'different',
  'present',
  'evident',
  'prominent',
  'excellent',
  'silent',
  'violent',
  'brilliant',
  'important',
  'significant',
  'distant',
  'constant',
  'abundant',
  'intact',
  'interested',
  'excited',
  'delighted',
  'crowded',
  'sacred',
  'naked',
  'wicked',
  'aged',
]);

/**
 * Estimates the number of syllables in an English word.
 * @param {string} rawWord
 * @returns {number}
 */
export function countSyllables(rawWord) {
  const word = String(rawWord || '')
    .toLowerCase()
    .replace(/[^a-z]/g, '');

  if (!word) return 0;
  if (word.length <= 3) return 1;

  const trimmed = word
    .replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '')
    .replace(/^y/, '');

  const vowelGroups = trimmed.match(/[aeiouy]{1,2}/g);
  return Math.max(1, vowelGroups ? vowelGroups.length : 1);
}

/**
 * Splits text into word tokens.
 * @param {string} text
 * @returns {string[]}
 */
export function tokenizeWords(text) {
  const trimmed = String(text || '').trim();
  if (!trimmed) return [];
  const matches = trimmed.match(/[\p{L}\p{N}]+(?:['’\-][\p{L}\p{N}]+)*/gu);
  return matches || [];
}

/**
 * Counts sentences in a block of prose.
 * @param {string} text
 * @returns {number}
 */
export function countSentences(text) {
  const trimmed = String(text || '').trim();
  if (!trimmed) return 0;
  const parts = trimmed
    .replace(/\b(?:c|ca|no|nos|fig|figs|dr|mr|mrs|ms|st|prof|approx|vol)\./gi, '$&__NO_SPLIT__')
    .split(/(?<!__NO_SPLIT__)[.!?]+(?:\s+|$)|\n{2,}/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && /[\p{L}\p{N}]/u.test(s));
  return Math.max(1, parts.length);
}

/**
 * Detects likely passive-voice constructions in English text.
 * @param {string} text
 * @returns {Array<{ phrase: string, index: number }>}
 */
export function detectPassiveVoice(text) {
  const source = String(text || '');
  const flags = [];
  PASSIVE_REGEX.lastIndex = 0;

  let match;
  while ((match = PASSIVE_REGEX.exec(source)) !== null) {
    const participle = (match[2] || '').toLowerCase();
    if (PASSIVE_EXCEPTIONS.has(participle)) continue;
    flags.push({
      phrase: match[0],
      index: match.index,
    });
  }

  return flags;
}

/**
 * Detects specialist/curatorial jargon terms and returns plain-language suggestions.
 * @param {string} text
 * @param {Record<string, string>} [dictionary]
 * @returns {Array<{ term: string, suggestion: string }>}
 */
export function detectJargon(text, dictionary = JARGON_DICTIONARY) {
  const lower = String(text || '').toLowerCase();
  if (!lower.trim()) return [];

  const seen = new Set();
  const matches = [];

  for (const [term, suggestion] of Object.entries(dictionary)) {
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`\\b${escaped}\\b`, 'i');
    if (regex.test(lower) && !seen.has(term.toLowerCase())) {
      seen.add(term.toLowerCase());
      matches.push({ term, suggestion });
    }
  }

  return matches;
}

/**
 * Maps Flesch Reading Ease score to a human-readable museum audience label.
 * @param {number | null} score
 * @returns {string}
 */
export function classifyReadingEase(score) {
  if (score === null || Number.isNaN(score)) return 'No text';
  if (score >= 80) return 'Very easy (KS2 / Family)';
  if (score >= 70) return 'Easy (KS3 / Plain)';
  if (score >= 60) return 'Standard (General public)';
  if (score >= 50) return 'Fairly difficult';
  if (score >= 30) return 'Difficult (Academic)';
  return 'Very difficult (Specialist)';
}

/**
 * Formats reading time in seconds into a compact display string.
 * @param {number} seconds
 * @returns {string}
 */
export function formatReadingTime(seconds) {
  if (!seconds || seconds <= 0) return '0s';
  if (seconds < 60) return `${seconds}s`;
  const mins = Math.floor(seconds / 60);
  const rem = seconds % 60;
  return rem === 0 ? `${mins}m` : `${mins}m ${rem}s`;
}

/**
 * Analyzes text and returns readability, pacing, passive voice, and jargon metrics.
 * @param {string} text
 * @param {{ wordsPerMinute?: number }} [options]
 */
export function analyzeText(text, options = {}) {
  const { wordsPerMinute = 200 } = options;
  const raw = String(text || '');
  const trimmed = raw.trim();
  const charCount = trimmed.length;
  const words = tokenizeWords(trimmed);
  const wordCount = words.length;

  if (wordCount === 0) {
    return {
      wordCount: 0,
      charCount: 0,
      sentenceCount: 0,
      syllableCount: 0,
      readingTimeSeconds: 0,
      readingTimeFormatted: '0s',
      fleschReadingEase: null,
      fleschKincaidGrade: null,
      readingLevelLabel: 'No text',
      passiveVoiceFlags: [],
      jargonFlags: [],
    };
  }

  const sentenceCount = countSentences(trimmed);
  const syllableCount = words.reduce((sum, w) => sum + countSyllables(w), 0);
  const wordsPerSentence = wordCount / sentenceCount;
  const syllablesPerWord = syllableCount / wordCount;

  const rawEase = 206.835 - 1.015 * wordsPerSentence - 84.6 * syllablesPerWord;
  const fleschReadingEase = Math.round(Math.max(0, Math.min(100, rawEase)) * 10) / 10;

  const rawGrade = 0.39 * wordsPerSentence + 11.8 * syllablesPerWord - 15.59;
  const fleschKincaidGrade = Math.round(Math.max(0, rawGrade) * 10) / 10;

  const readingTimeSeconds = Math.max(1, Math.round((wordCount / wordsPerMinute) * 60));

  return {
    wordCount,
    charCount,
    sentenceCount,
    syllableCount,
    readingTimeSeconds,
    readingTimeFormatted: formatReadingTime(readingTimeSeconds),
    fleschReadingEase,
    fleschKincaidGrade,
    readingLevelLabel: classifyReadingEase(fleschReadingEase),
    passiveVoiceFlags: detectPassiveVoice(trimmed),
    jargonFlags: detectJargon(trimmed),
  };
}
