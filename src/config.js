// Site-wide settings — edit these to change name / contact details everywhere.
export const SITE = {
  name: 'Dexter Smith',
  email: 'dexter.h.smith@outlook.com',
  instagram: 'dexo.photos',
  instagramUrl: 'https://www.instagram.com/dexo.photos/',
};

export const CATEGORIES = [
  { key: 'all', label: 'ALL' },
  { key: 'live-music', label: 'LIVE MUSIC' },
  { key: 'street', label: 'STREET' },
  { key: 'abstract', label: 'ABSTRACT' },
  { key: 'other', label: 'OTHER' },
];

export const CATEGORY_LABELS = Object.fromEntries(
  CATEGORIES.map((c) => [c.key, c.label])
);

/**
 * Optional choices for a Dexhibitions set, by its link. Photos go by filename.
 * cover: the photo that stands for the set (otherwise its first one)
 * big:   photos to hang a little bigger, and never smaller than the others
 * full:  landscapes to hang on their own, as big as the screen allows
 * order: photos to hang first, in this order (the rest follow by filename)
 * hang:  'sheet' hangs them small and close together, for lots of similar photos
 */
export const SETS = {
  'germany-2026/from-above': {
    cover: 'DSC01583',
    big: ['DSC01564', 'DSC01585', 'DSC01586'],
    // keeps the two big portraits next to a pair of landscapes, which fills the row
    order: ['DSC01564', 'DSC01589', 'DSC01592', 'DSC01583', 'DSC01587', 'DSC01585', 'DSC01586'],
  },
  'germany-2026/leute': {
    cover: 'DSC01644',
    big: ['DSC01281', 'DSC01644', 'DSC01659', 'DSC01802-2', 'DSC02048-2'],
  },
  'germany-2026/love-story': { cover: 'DSC01631', full: ['DSC01628', 'DSC01638'] },
};
