import { useState } from 'react';
import { flushSync } from 'react-dom';
import { SETS } from '../config.js';
import useNarrow from '../hooks/useNarrow.js';
import { groupSets, setUrl } from '../lib/sets.js';
import { fitRow, rowsOf } from '../lib/hang.js';
import Hang, { Photo, ratio } from './Hang.jsx';

const VIEWS = [
  { key: 'sets', label: 'SETS' },
  { key: 'grouped', label: 'GROUPED' },
  { key: 'projects', label: 'PROJECTS' },
];

const cover = ({ path, photos }) => {
  const name = SETS[path]?.cover?.toLowerCase();
  return photos.find((p) => p.id.endsWith(`/${name}`)) ?? photos[0];
};
// The same name in every view is what makes the photos travel between them.
const travels = (set) => ({ viewTransitionName: `set-${set.path.replace('/', '--')}` });

function Covers({ sets, share, max, showProject, eager = true }) {
  const narrow = useNarrow();
  return (
    <Hang
      className="hang--covers"
      rows={rowsOf(sets, narrow ? [1, 2] : [2, 3], 2)}
      photoOf={cover}
      max={max}
      share={share}
    >
      {(set, sizes, row) => (
        <a className="cover" href={setUrl(set.path)}>
          <Photo photo={cover(set)} sizes={sizes} eager={eager && row === 0} style={travels(set)} />
          <span className="cover-label">
            <span className="cover-title">
              {set.title} <sup className="mono">{set.photos.length}</sup>
            </span>
            {showProject && set.project && <span className="cover-project">{set.project.title}</span>}
          </span>
        </a>
      )}
    </Hang>
  );
}

function Grouped({ groups }) {
  return groups.map(({ project, sets }, g) => (
    <section className="labelled" key={project?.key ?? 'standalone'}>
      <h2 className="wall-label">
        {project ? <a href={setUrl(project.key)}>{project.title}</a> : 'Standalone'}
      </h2>
      <Covers sets={sets} share={0.72} max={52} eager={g === 0} />
    </section>
  ));
}

/** Keeps the tallest photo in a pile to 62% of the screen's height. */
const pileWidth = (sets) =>
  `calc(${fitRow(sets.map((s) => ratio(cover(s)))).width * 62}svh - ${sets.length - 1} * var(--lap))`;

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
      {(view === 'sets' || !hasProjects) && <Covers sets={sets} max={62} showProject />}
      {hasProjects && view === 'grouped' && <Grouped groups={groups} />}
      {hasProjects && view === 'projects' && <Projects groups={groups} />}
    </main>
  );
}
