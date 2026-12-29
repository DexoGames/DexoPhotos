import { SITE } from '../config.js';

/**
 * Hidden SVG filters used for the RGB-split hover effect:
 * one keeps only the red channel, the other only green+blue (cyan),
 * layered over the base image with screen blending.
 */
export function ChromaDefs() {
  return (
    <svg className="svg-defs" aria-hidden="true" focusable="false">
      <defs>
        <filter id="chan-r" colorInterpolationFilters="sRGB">
          <feColorMatrix
            type="matrix"
            values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0"
          />
        </filter>
        <filter id="chan-c" colorInterpolationFilters="sRGB">
          <feColorMatrix
            type="matrix"
            values="0 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 1 0"
          />
        </filter>
      </defs>
    </svg>
  );
}

// Nothing to link to on the live site until a set has photos in it.
const SHOW_DEXHIBITIONS = import.meta.env.DEV || __HAS_SETS__;

export function Nav({ home = false }) {
  const base = home ? '' : '/';
  const [first, last] = SITE.name.toUpperCase().split(' ');
  return (
    <header className="nav">
      <a className="nav-brand ca" href={home ? '#top' : '/'}>
        <span>{first}</span> <span>{last}</span>
      </a>
      <nav className="nav-links">
        <a href={`${base}#work`}>PHOTOS</a>
        {SHOW_DEXHIBITIONS && <a href="/dexhibitions/">DEXHIBITIONS</a>}
        <a className="nav-insta" href={SITE.instagramUrl} target="_blank" rel="noreferrer">
          INSTAGRAM ↗
        </a>
        <a className="nav-book cut" href={`${base}#booking`}>
          BOOKING
        </a>
      </nav>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="footer">
      <span className="mono">© {new Date().getFullYear()} {SITE.name.toUpperCase()}</span>
      <a className="mono" href={SITE.instagramUrl} target="_blank" rel="noreferrer">@{SITE.instagram}</a>
      <a className="mono" href="#top">BACK TO TOP ↑</a>
    </footer>
  );
}
