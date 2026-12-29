import { useState } from 'react';
import { flushSync } from 'react-dom';
import { SETS } from '../config.js';
import { groupSets, isNamed, setUrl } from '../lib/sets.js';
import Hang, { Photo, ratio } from './Hang.jsx';

const VIEWS = [
  { key: 'sets', label: 'SETS' },
  { key: 'projects', label: 'PROJECTS' },
];

const cover = ({ path, photos }) => {
  const name = SETS[path]?.cover;
  return (name && photos.find((p) => isNamed(p, name))) || photos[0];
};
// The same name in both views is what makes the photos travel between them, and
// the same stacking keeps the overlap steady on the way. Portraits have the least
// to spare in a pile, so they go on top.
const travels = (set) => ({
  viewTransitionName: `set-${set.path.replace('/', '--')}`,
  position: 'relative',
  zIndex: ratio(cover(set)) < 1 ? 1 : 0,
});

function Covers({ sets }) {
  return (
    <Hang items={sets} photoOf={cover} max={62}>
      {(set, sizes, row) => (
        <a className="cover" href={setUrl(set.path)}>
          <Photo photo={cover(set)} sizes={sizes} eager={row === 0} style={travels(set)} />
          <span className="cover-label">
            <span className="cover-title">
              {set.title} <sup className="mono">{set.photos.length}</sup>
            </span>
            {set.project && <span className="cover-project">{set.project.title}</span>}
          </span>
        </a>
      )}
    </Hang>
  );
}

/** Covers in a pile are equal in area, with the tallest at 62% of the screen's height. */
const pileWidth = (sets) => {
  const ratios = sets.map((s) => ratio(cover(s)));
  const width = ratios.reduce((sum, r) => sum + Math.sqrt(r), 0) * Math.sqrt(Math.min(...ratios));
  return `calc(${(width * 62).toFixed(1)}svh - ${sets.length - 1} * var(--lap))`;
};

function Projects({ groups }) {
  return groups
    .filter((g) => g.project)
    .map(({ project, sets }, g) => (
      <a className="project" key={project.key} href={setUrl(project.key)}>
        <span className="pile" style={{ maxWidth: pileWidth(sets) }}>
          {sets.map((set) => (
            <span
              key={set.path}
              className="pile-item"
              style={{ flexGrow: Math.sqrt(ratio(cover(set))) }}
            >
              <Photo photo={cover(set)} sizes="50vw" eager={g === 0} style={travels(set)} />
            </span>
          ))}
        </span>
        <h2 className="project-title">
          {project.title} <sup className="mono">{sets.length}</sup>
        </h2>
      </a>
    ));
}

const startView = () => {
  const asked = new URLSearchParams(window.location.search).get('view');
  return VIEWS.some((v) => v.key === asked) ? asked : 'sets';
};

export default function SetsIndex({ sets }) {
  const [view, setView] = useState(startView);
  const groups = groupSets(sets);
  const hasProjects = groups.some((g) => g.project);

  const change = (next) => {
    if (next === view) return;
    const url = new URL(window.location.href);
    if (next === 'sets') url.searchParams.delete('view');
    else url.searchParams.set('view', next);
    window.history.replaceState(null, '', url);
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!document.startViewTransition || still) return setView(next);
    document.startViewTransition(() => flushSync(() => setView(next)));
  };

  return (
    <main className="dex" id="top">
      <h1 className="dex-title ca">
        <span>DEXHIBITIONS</span>
      </h1>
      {hasProjects && (
        <div className="views" role="group" aria-label="Arrange by">
          {VIEWS.map((v) => (
            <button
              key={v.key}
              type="button"
              className="view"
              aria-pressed={view === v.key}
              onClick={() => change(v.key)}
            >
              {v.label}
            </button>
          ))}
        </div>
      )}
      {(view === 'sets' || !hasProjects) && <Covers sets={sets} />}
      {hasProjects && view === 'projects' && <Projects groups={groups} />}
    </main>
  );
}
