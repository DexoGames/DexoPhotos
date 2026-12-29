import { useState } from 'react';
import { SETS } from '../config.js';
import { fmtDate } from '../lib/format.js';
import { large, preload } from '../lib/img.js';
import { groupSets, isNamed, setUrl } from '../lib/sets.js';
import Hang, { Photo } from './Hang.jsx';
import Lightbox from './Lightbox.jsx';

/** One set's photos, hung the way config.js asks. */
function SetWall({ set, share, eager = false }) {
  const [open, setOpen] = useState(null);
  const { hang, big = [], full = [], order = [] } = SETS[set.path] ?? {};
  const isIn = (names) => (photo) => names.some((name) => isNamed(photo, name));
  const first = order.map((name) => set.photos.find((p) => isNamed(p, name))).filter(Boolean);
  const photos = [...new Set([...first, ...set.photos])];
  return (
    <>
      <Hang
        items={photos}
        isBig={isIn(big)}
        isFull={isIn(full)}
        sheet={hang === 'sheet'}
        max={hang === 'sheet' ? 40 : 78}
        share={share}
      >
        {(photo, sizes, row) => (
          <button
            type="button"
            className="hung-btn"
            onClick={() => setOpen(photos.indexOf(photo))}
            onPointerEnter={() => preload(large(photo))}
            aria-label={`Open ${set.title} photo ${photos.indexOf(photo) + 1}, taken ${fmtDate(photo.takenAt)}`}
          >
            <Photo photo={photo} sizes={sizes} eager={eager && row === 0} />
          </button>
        )}
      </Hang>
      {open !== null && (
        <Lightbox
          photos={photos}
          index={open}
          setIndex={setOpen}
          onClose={() => setOpen(null)}
          caption={set.title}
          plain
        />
      )}
    </>
  );
}

function Title({ up, children }) {
  return (
    <header className="set-head">
      <a className="set-up" href={setUrl(up?.key)}>
        ← {up?.title ?? 'Dexhibitions'}
      </a>
      <h1 className="set-title ca">{children}</h1>
    </header>
  );
}

function Next({ to, title }) {
  return (
    <a className="next" href={setUrl(to)}>
      {title} <span aria-hidden="true">→</span>
    </a>
  );
}

const after = (list, item) => list[(list.indexOf(item) + 1) % list.length];

export function SetPage({ set, sets }) {
  // Next in the same project, or the next standalone set.
  const next = after(sets.filter((s) => s.project?.key === set.project?.key), set);
  return (
    <main className="dex" id="top">
      <Title up={set.project}>{set.title}</Title>
      <SetWall set={set} eager />
      {next !== set && <Next to={next.path} title={next.title} />}
    </main>
  );
}

export function ProjectPage({ project, sets }) {
  const projects = groupSets(sets).filter((g) => g.project);
  const group = projects.find((g) => g.project.key === project);
  const next = after(projects, group);
  return (
    <main className="dex" id="top">
      <Title>{group.project.title}</Title>
      {group.sets.map((set, i) => (
        <section className="labelled" key={set.path}>
          <h2 className="wall-label">
            <a href={setUrl(set.path)}>{set.title}</a>
          </h2>
          <SetWall set={set} share={0.66} eager={i === 0} />
        </section>
      ))}
      {next !== group && <Next to={next.project.key} title={next.project.title} />}
    </main>
  );
}
