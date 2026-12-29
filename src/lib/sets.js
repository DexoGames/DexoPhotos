/** Whether a photo is the one config.js calls e.g. 'DSC01631'. */
export const isNamed = (photo, name) => photo.id.endsWith(`/${name.toLowerCase()}`);

export const setUrl = (path = '') => `/dexhibitions/${path && `${path}/`}`;

/** Sets gathered by project, with any that aren't in one last. */
export function groupSets(sets) {
  const groups = new Map();
  sets.forEach((set) => {
    const key = set.project?.key ?? '';
    if (!groups.has(key)) groups.set(key, { project: set.project, sets: [] });
    groups.get(key).sets.push(set);
  });
  return [...groups.values()].sort((a, b) => !a.project - !b.project);
}
