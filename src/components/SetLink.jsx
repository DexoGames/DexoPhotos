import { setUrl } from '../lib/sets.js';

/** Where else a gallery photo hangs: its project, then its set. */
export default function SetLink({ set: { path, title, project } }) {
  return (
    <p className="set-link">
      {project && (
        <>
          <a href={setUrl(project.key)}>{project.title}</a>
          {' / '}
        </>
      )}
      <a href={setUrl(path)}>
        {title} <span aria-hidden="true">→</span>
      </a>
    </p>
  );
}
