import React from 'react';
import ReactDOM from 'react-dom/client';
import sets from './dexhibitions.json';
import { ChromaDefs, Footer, Nav } from './components/Chrome.jsx';
import SetsIndex from './components/SetsIndex.jsx';
import { ProjectPage, SetPage } from './components/SetPages.jsx';
import useScrollFx from './hooks/useScrollFx.js';
import './index.css';
import './dexhibitions.css';

/** Picks the page from the address: everything, one project, or one set. */
function Dexhibitions({ sets }) {
  useScrollFx();
  const path = window.location.pathname.split('/').filter(Boolean).slice(1).join('/');
  const set = sets.find((s) => s.path === path);
  const isProject = sets.some((s) => s.project?.key === path);
  return (
    <>
      <ChromaDefs />
      <Nav />
      {set ? (
        <SetPage set={set} sets={sets} />
      ) : isProject ? (
        <ProjectPage project={path} sets={sets} />
      ) : (
        <SetsIndex sets={sets} />
      )}
      <Footer />
    </>
  );
}

const render = (sets) =>
  ReactDOM.createRoot(document.getElementById('root')).render(
    <React.StrictMode>
      <Dexhibitions sets={sets} />
    </React.StrictMode>
  );

if (import.meta.env.DEV && window.location.href.includes('stand-in')) {
  import('./standIns.js').then((m) => render([...sets, ...m.default]));
} else {
  render(sets);
}
