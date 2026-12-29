/**
 * Pretend sets made from gallery photos, for seeing the Dexhibitions pages with
 * more in them. Only in dev, at /dexhibitions/?stand-ins
 */
import photos from './photos.json';

const from = (start, count) =>
  photos.filter((p) => p.category !== 'live-music').slice(start, start + count);
const germany = { key: 'germany-2026', title: 'Germany 2026' };
const other = { key: 'stand-in-project', title: 'Stand-in project' };

export default [
  { path: 'germany-2026/stand-in-a', title: 'Stand-in A', project: germany, photos: from(33, 6) },
  { path: 'germany-2026/stand-in-b', title: 'Stand-in B', project: germany, photos: from(40, 9) },
  { path: 'stand-in-project/c', title: 'Stand-in C', project: other, photos: from(66, 8) },
  { path: 'stand-in-project/d', title: 'Stand-in D', project: other, photos: from(76, 6) },
  { path: 'stand-in-alone', title: 'Stand-in E', project: null, photos: from(92, 7) },
];
