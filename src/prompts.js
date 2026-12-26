/**
 * Curated, editable cultural-heritage prompt templates for museum interpretation
 * and accessibility artifacts.
 */

export const READING_LEVELS = {
  ks2: {
    id: 'ks2',
    label: 'KS2 (Ages 7–11)',
    guidance:
      'Use short sentences, everyday concrete words, and active verbs suitable for ages 7–11 (UK Key Stage 2 / US Grades 3–5). Avoid unexplained technical terms.',
  },
  ks3: {
    id: 'ks3',
    label: 'KS3 (Ages 11–14)',
    guidance:
      'Use clear, engaging plain language suitable for ages 11–14 (UK Key Stage 3 / US Middle School). Briefly explain any specialist terms in context.',
  },
  general: {
    id: 'general',
    label: 'General Adult (Plain Language)',
    guidance:
      'Write in accessible, engaging plain English for a general museum visitor (approx. 12–14 year reading age, Flesch Reading Ease 60–75). Prefer active voice and concrete imagery.',
  },
  specialist: {
    id: 'specialist',
    label: 'Specialist / Curatorial',
    guidance:
      'Use precise art-historical, archaeological, or archival terminology appropriate for informed adult visitors and researchers while remaining clear and readable.',
  },
};

export const DEFAULT_SYSTEM_PROMPT = `You are a specialist museum interpretation writer and accessibility editor working for a public museum, gallery, or archive.
Rules you must follow:
- Ground every factual claim strictly in the supplied image and curatorial metadata. Never invent provenance, dates, maker names, inscriptions, or cultural meanings not supported by the input.
- If a detail is uncertain or absent in the metadata, acknowledge uncertainty neutrally or omit speculation.
- Use respectful, culturally sensitive, people-first, non-colonial language.
- Write clean, publication-ready prose with no markdown headings, no preamble, and no meta-commentary.`;

export const ARTIFACT_DEFINITIONS = [
  {
    id: 'altText',
    title: 'Alt-Text',
    subtitle: 'Concise screen-reader text (~125 characters)',
    targetUnit: 'chars',
    targetMin: 40,
    targetMax: 140,
    idealHint: 'Target ~125 chars',
    defaultPrompt: `Write concise, objective alt-text for this museum object for screen-reader users.
Requirements:
- Target approximately 100–125 characters (maximum 150 characters).
- Do NOT begin with "Image of", "Photograph of", "Picture of", or "A photo showing".
- Name the object type, key visual features, medium/colour, and orientation or action.
- Output ONLY the alt-text sentence with no quotes or extra explanation.`,
  },
  {
    id: 'extendedDescription',
    title: 'Extended Description',
    subtitle: 'Detailed visual description for blind & low-vision visitors',
    targetUnit: 'words',
    targetMin: 80,
    targetMax: 220,
    idealHint: 'Target 100–180 words',
    defaultPrompt: `Write a detailed extended visual description of this museum object for blind and low-vision visitors.
Requirements:
- Start with an overview of the object's form, medium, and overall impression before moving systematically through composition (e.g., top to bottom or left to right).
- Describe textures, colours, scale/dimensions (if supplied), visible inscriptions or markings, and notable condition details (wear, cracks, restoration) visible in the image or notes.
- Stay objective and descriptive rather than speculative.
- Aim for 100–180 words across 1–2 clear paragraphs. Output ONLY the description.`,
  },
  {
    id: 'galleryLabel',
    title: 'Gallery Label (Standard)',
    subtitle: 'Plain-language wall label (60–100 words)',
    targetUnit: 'words',
    targetMin: 60,
    targetMax: 100,
    idealHint: 'Target 60–100 words',
    defaultPrompt: `Write a standard gallery wall label for this museum object.
Requirements:
- Strictly target 60–100 words.
- Lead with what makes the object compelling or visible to the visitor standing in front of it, then connect to its historical/cultural context from the metadata.
- Follow the requested reading level guidance closely.
- Avoid passive voice where active phrasing works, and explain any necessary specialist term in plain words.
- Output ONLY the gallery label text (no tombstone header unless needed).`,
  },
  {
    id: 'familyAudio',
    title: 'Family / Audio Guide Script',
    subtitle: 'Conversational, sensory-led script for families & audio',
    targetUnit: 'words',
    targetMin: 70,
    targetMax: 140,
    idealHint: 'Target 80–130 words',
    defaultPrompt: `Write a short, conversational, sensory-led family or audio guide script for this museum object.
Requirements:
- Target 80–130 words (roughly 35–55 seconds spoken aloud).
- Use warm, spoken-word phrasing ("Look closely at...", "Imagine holding..."), invite visual observation, and highlight textures, sounds, or everyday human stories grounded in the metadata.
- Include one open-ended observation prompt or question for families or listeners.
- Output ONLY the spoken script with no stage directions or speaker tags.`,
  },
];

export const ARTIFACT_IDS = ARTIFACT_DEFINITIONS.map((a) => a.id);

/**
 * Returns default prompt overrides map keyed by artifact ID.
 * @returns {Record<string, string>}
 */
export function getDefaultPromptMap() {
  const map = { system: DEFAULT_SYSTEM_PROMPT };
  for (const def of ARTIFACT_DEFINITIONS) {
    map[def.id] = def.defaultPrompt;
  }
  return map;
}

/**
 * Formats structured museum metadata into a clean curatorial brief block.
 * @param {Record<string, string>} metadata
 * @returns {string}
 */
export function formatMetadataBlock(metadata = {}) {
  const fields = [
    ['Title', metadata.title],
    ['Date / Period', metadata.date],
    ['Material / Medium', metadata.medium],
    ['Findspot / Provenance', metadata.provenance],
    ['Dimensions', metadata.dimensions],
    ['Accession Number', metadata.accessionNumber],
    ['Curatorial Notes', metadata.curatorialNotes],
  ];

  const lines = fields
    .map(([label, val]) => [label, String(val || '').trim()])
    .filter(([, val]) => val.length > 0)
    .map(([label, val]) => `- ${label}: ${val}`);

  if (lines.length === 0) {
    return 'No structured curatorial metadata was provided. Rely only on what is clearly visible in the image.';
  }

  return `Object Metadata:\n${lines.join('\n')}`;
}

/**
 * Builds the system and user prompt for generating a single artifact card.
 * @param {{
 *   artifactId: string,
 *   metadata?: Record<string, string>,
 *   readingLevel?: string,
 *   promptOverrides?: Record<string, string>,
 *   hasImage?: boolean
 * }} params
 * @returns {{ systemPrompt: string, userPrompt: string }}
 */
export function buildArtifactPrompt({
  artifactId,
  metadata = {},
  readingLevel = 'general',
  promptOverrides = {},
  hasImage = false,
}) {
  const def = ARTIFACT_DEFINITIONS.find((a) => a.id === artifactId);
  if (!def) {
    throw new Error(`Unknown artifact ID: ${artifactId}`);
  }

  const level = READING_LEVELS[readingLevel] || READING_LEVELS.general;
  const systemPrompt = (promptOverrides.system || DEFAULT_SYSTEM_PROMPT).trim();
  const artifactInstruction = (promptOverrides[artifactId] || def.defaultPrompt).trim();

  const sections = [
    artifactInstruction,
    artifactId === 'galleryLabel' || artifactId === 'familyAudio'
      ? `Target Reading Level (${level.label}): ${level.guidance}`
      : null,
    formatMetadataBlock(metadata),
    hasImage
      ? 'An image of the museum object is attached. Inspect it carefully for visual details.'
      : 'No image is attached; draft carefully from the metadata alone without inventing visual details.',
  ].filter(Boolean);

  return {
    systemPrompt,
    userPrompt: sections.join('\n\n'),
  };
}

/**
 * Builds a combined prompt requesting all 4 artifacts as a single JSON object.
 * Useful for fast one-shot generation with structured output models.
 * @param {{
 *   metadata?: Record<string, string>,
 *   readingLevel?: string,
 *   promptOverrides?: Record<string, string>,
 *   hasImage?: boolean
 * }} params
 * @returns {{ systemPrompt: string, userPrompt: string }}
 */
export function buildAllArtifactsJsonPrompt({
  metadata = {},
  readingLevel = 'general',
  promptOverrides = {},
  hasImage = false,
}) {
  const level = READING_LEVELS[readingLevel] || READING_LEVELS.general;
  const systemPrompt = (promptOverrides.system || DEFAULT_SYSTEM_PROMPT).trim();

  const taskBlocks = ARTIFACT_DEFINITIONS.map((def) => {
    const prompt = (promptOverrides[def.id] || def.defaultPrompt).trim();
    return `### ${def.id} (${def.title})\n${prompt}`;
  }).join('\n\n');

  const userPrompt = [
    'Generate all four museum interpretation artifacts for the object below.',
    `Target Reading Level for Gallery Label & Family/Audio Script (${level.label}): ${level.guidance}`,
    formatMetadataBlock(metadata),
    hasImage
      ? 'An image of the museum object is attached. Inspect it carefully for visual details.'
      : 'No image is attached; draft carefully from the metadata alone without inventing visual details.',
    'Artifact instructions:',
    taskBlocks,
    'Return ONLY a valid JSON object with exact keys: "altText", "extendedDescription", "galleryLabel", "familyAudio". Each value must be a plain string with no markdown fencing.',
  ].join('\n\n');

  return { systemPrompt, userPrompt };
}

/**
 * Extracts and parses a JSON object containing the 4 artifacts from an LLM response,
 * handling optional markdown code fences or surrounding prose.
 * @param {string} rawText
 * @returns {Record<string, string> | null}
 */
export function parseAllArtifactsJson(rawText) {
  const text = String(rawText || '').trim();
  if (!text) return null;

  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : text;

  const tryParse = (str) => {
    try {
      const obj = JSON.parse(str);
      if (obj && typeof obj === 'object' && !Array.isArray(obj)) {
        const result = {};
        let found = 0;
        for (const id of ARTIFACT_IDS) {
          if (typeof obj[id] === 'string') {
            result[id] = obj[id].trim();
            found += 1;
          }
        }
        return found > 0 ? result : null;
      }
    } catch {
      return null;
    }
    return null;
  };

  const direct = tryParse(candidate);
  if (direct) return direct;

  const firstBrace = candidate.indexOf('{');
  const lastBrace = candidate.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return tryParse(candidate.slice(firstBrace, lastBrace + 1));
  }

  return null;
}
