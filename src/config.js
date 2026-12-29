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
 * Optional choices for a Dexhibitions set, by its link.
 * cover: the photo that stands for the set (otherwise its first one)
 * hang:  how its photos are laid out
 *   wall   mixed rows of one, two and three (what you get if it isn't listed)
 *   solo   one big photo at a time
 *   sheet  small and close together, for lots of similar photos
 */
export const SETS = {
  'germany-2026/love-story': { cover: 'DSC01631' },
  'germany-2026/from-above': { cover: 'DSC01583', hang: 'solo' },
  'germany-2026/leute': { cover: 'DSC01644' },
};
