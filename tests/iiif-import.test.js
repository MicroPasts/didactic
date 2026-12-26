import test from 'node:test';
import assert from 'node:assert/strict';
import { parseIiifManifest } from '../src/media.js';

const CARYATID_MANIFEST = {
  '@context': 'http://iiif.io/api/presentation/3/context.json',
  id: 'https://micropasts.github.io/iiif-viewer/examples/caryatid-manifest.json',
  type: 'Manifest',
  label: { en: ['Caryatid (1816,0610.128)'] },
  summary: {
    en: ['Pentelic marble caryatid from the Erechtheion.'],
  },
  metadata: [
    { label: { en: ['Object Type'] }, value: { en: ['caryatid'] } },
    { label: { en: ['Museum number'] }, value: { none: ['1816,0610.128'] } },
    { label: { en: ['Cultures/periods'] }, value: { en: ['Classical Greek'] } },
    { label: { en: ['Production date'] }, value: { en: ['421BC-406BC'] } },
    {
      label: { en: ['Findspot'] },
      value: { en: ['Excavated/Findspot: Erechtheion'] },
    },
    { label: { en: ['Materials'] }, value: { en: ['marble'] } },
    { label: { en: ['Dimensions'] }, value: { en: ['Height: 2.28 metres (about)'] } },
    {
      label: { en: ["Curator's comments"] },
      value: { en: ['Ancient Marbles of the British Museum, IX, pl. 6.'] },
    },
    {
      label: { en: ['Acquisition name'] },
      value: { en: ['Purchased from: Thomas Bruce, 7th Earl of Elgin'] },
    },
  ],
  requiredStatement: {
    label: { en: ['Attribution'] },
    value: { en: ['© The Trustees of the British Museum'] },
  },
  items: [
    {
      type: 'Canvas',
      items: [
        {
          type: 'AnnotationPage',
          items: [
            {
              type: 'Annotation',
              body: {
                id: 'https://media.britishmuseum.org/iiif/Repository/Documents/2014_11/12_17/f2edcae6_45cf_4de8_b421_a3e1011e5ea5/00117221_001.ptif/full/max/0/default.jpg',
                type: 'Image',
              },
            },
          ],
        },
      ],
    },
  ],
};

test('parseIiifManifest extracts all Caryatid IIIF v3 metadata fields and image URL', () => {
  const { metadata, imageUrl } = parseIiifManifest(CARYATID_MANIFEST);

  assert.equal(metadata.title, 'Caryatid (1816,0610.128)');
  assert.equal(metadata.date, '421BC-406BC (Classical Greek)');
  assert.equal(metadata.medium, 'marble');
  assert.equal(metadata.provenance, 'Excavated/Findspot: Erechtheion');
  assert.equal(metadata.dimensions, 'Height: 2.28 metres (about)');
  assert.equal(metadata.accessionNumber, '1816,0610.128');
  assert.match(metadata.curatorialNotes, /Pentelic marble caryatid/);
  assert.match(metadata.curatorialNotes, /Curator's comments: Ancient Marbles/);
  assert.match(metadata.curatorialNotes, /Acquisition name: Purchased from/);
  assert.match(metadata.curatorialNotes, /Attribution: © The Trustees of the British Museum/);
  assert.equal(
    imageUrl,
    'https://media.britishmuseum.org/iiif/Repository/Documents/2014_11/12_17/f2edcae6_45cf_4de8_b421_a3e1011e5ea5/00117221_001.ptif/full/max/0/default.jpg'
  );
});
