import { describe, expect, it } from 'vitest';
import { hasOptionPhotos, optionPhotoIndex } from './option-photos';

const images = [
  { altText: 'Six baby bibs in two shapes, round and bandana.' },
  { altText: 'Cream spotted bib, round with a side fastening.' },
  { altText: 'Pink bandana bib, with a popper fastening.' },
];

describe('option photos', () => {
  it('finds the photo whose description starts with the option label', () => {
    expect(optionPhotoIndex(images, 'Cream spotted bib')).toBe(1);
    expect(optionPhotoIndex(images, 'pink bandana bib')).toBe(2);
  });

  it('reports an option with no photo of its own, so nothing is shown in its place', () => {
    expect(optionPhotoIndex(images, 'White')).toBe(-1);
    expect(optionPhotoIndex(images, '')).toBe(-1);
  });

  it('needs the label on its own, not just the same first word', () => {
    expect(optionPhotoIndex([{ altText: 'Pinkish blanket' }], 'Pink')).toBe(-1);
    expect(optionPhotoIndex([{ altText: 'Blue denim skirt with front pockets.' }], 'Blue')).toBe(-1);
    expect(optionPhotoIndex([{ altText: 'Pink' }], 'Pink')).toBe(0);
    expect(optionPhotoIndex([{ altText: 'Sage green. Receiving blanket.' }], 'Sage green')).toBe(0);
  });

  it('says whether a product has per-option photos at all', () => {
    expect(hasOptionPhotos(images, ['White', 'Pink bandana bib'])).toBe(true);
    expect(hasOptionPhotos(images.slice(0, 1), ['Cream', 'Pink'])).toBe(false);
  });
});
