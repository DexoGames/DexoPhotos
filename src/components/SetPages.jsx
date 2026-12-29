import { useState } from 'react';
import { SETS } from '../config.js';
import useNarrow from '../hooks/useNarrow.js';
import { evenRows, rowsOf } from '../lib/hang.js';
import { fmtDate } from '../lib/format.js';
import { large, preload } from '../lib/img.js';
import { groupSets, setUrl } from '../lib/sets.js';
import Hang, { Photo } from './Hang.jsx';
import Lightbox from './Lightbox.jsx';

/** One set's photos, hung the way config.js asks. */
function SetWall({ set, share = 1, eager = false }) {
  const [open, setOpen] = useState(null);
  const narrow = useNarrow();
  const style = SETS[set.path]?.hang ?? 'wall';
  const { photos } = set;
  const rows = {
    wall: () => rowsOf(photos, narrow ? [1, 2, 2] : [1, 2, 3, 2]),
    solo: () => rowsOf(photos, [1]),
    sheet: () => evenRows(photos, narrow ? 3 : 5),
  }[style]();
  return (
    <>
      <Hang
        className={`hang--${style}`}
        rows={rows}
        even={style === 'sheet' ? 'height' : 'area'}
        max={style === 'sheet' ? 40 : 82}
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
          <SetWall set={set} share={0.72} eager={i === 0} />
        </section>
      ))}
      {next !== group && <Next to={next.project.key} title={next.project.title} />}
    </main>
  );
}
