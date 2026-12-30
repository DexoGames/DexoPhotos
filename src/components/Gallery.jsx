import { useEffect, useMemo, useRef, useState } from 'react';
import { CATEGORIES, CATEGORY_LABELS } from '../config.js';
import { fmtDate, fmtTime } from '../lib/format.js';
import { large, preload, thumb, thumbSrcSet, THUMB_SIZES } from '../lib/img.js';
import { placeCards } from '../lib/placeCards.js';
import SetLink from './SetLink.jsx';

// When the page last scrolled, so a mouse drifting over photos mid-scroll
// doesn't flicker the colour split on and off.
let lastScroll = -Infinity;
if (typeof window !== 'undefined') {
  window.addEventListener('scroll', () => (lastScroll = performance.now()), { passive: true });
}
const SCROLL_SETTLE_MS = 120;

// caption + card bottom spacing, must match CSS
const CAPTION_H = 78;
const SHORT_CAPTION_H = 34;

/**
 * The <source> pair every layer of a card shares. Using the same candidate
 * list on the split layers as on the base image means they resolve to the
 * URL already in cache instead of pulling a second rendition.
 */
function ThumbSources({ photo }) {
  return (
    <>
      <source type="image/avif" srcSet={thumbSrcSet(photo, 'avif')} sizes={THUMB_SIZES} />
      <source type="image/webp" srcSet={thumbSrcSet(photo, 'webp')} sizes={THUMB_SIZES} />
    </>
  );
}

function PhotoCard({ photo, index, place, short, showCategory, onOpen }) {
  // The hero fills the first screen, so the first row loads straight away but
  // without jumping ahead of the font and the hero photo.
  const eager = index < 4;
  // The RGB-split layers are two more filtered, blended copies of the photo.
  // Mount them the first time a card is hovered instead of for every card.
  const [mounted, setMounted] = useState(false);
  // Whether the split is showing. Tracked here rather than with CSS :hover and
  // :focus-visible, which both stick: :hover after a tap or while the page
  // scrolls under a still mouse, :focus-visible after closing the lightbox.
  const [split, setSplit] = useState(false);
  const onPointer = (e) => {
    if (e.pointerType !== 'mouse' || (!e.movementX && !e.movementY)) return;
    if (performance.now() - lastScroll < SCROLL_SETTLE_MS) return;
    setMounted(true);
    setSplit(true);
  };
  useEffect(() => {
    if (!split) return;
    const off = () => setSplit(false);
    window.addEventListener('scroll', off, { passive: true });
    return () => window.removeEventListener('scroll', off);
  }, [split]);
  return (
    <figure
      className="card"
      style={{ ...place, transitionDelay: `${(index % 3) * 70}ms` }}
    >
      <button
        type="button"
        className={`card-btn${split ? ' card-btn--split' : ''}`}
        onClick={() => {
          setSplit(false);
          onOpen(index);
        }}
        // Warm the full-size image while the user hovers/tabs, so the lightbox
        // usually has it ready by the time they click.
        onPointerEnter={() => preload(large(photo))}
        onFocus={() => preload(large(photo))}
        // Move, not enter: scrolling slides cards under a still mouse, and that
        // shouldn't set them off.
        onPointerMove={onPointer}
        onPointerLeave={() => setSplit(false)}
        aria-label={`Open ${CATEGORY_LABELS[photo.category]} photo, taken ${fmtDate(photo.takenAt)}`}
      >
        <div
          className="card-img"
          style={{
            aspectRatio: `${photo.width} / ${photo.height}`,
            backgroundImage: `url(${photo.placeholder})`,
          }}
        >
          <picture>
            <ThumbSources photo={photo} />
            <img
              className="card-base"
              data-photo={photo.id}
              src={thumb(photo)}
              alt={`${CATEGORY_LABELS[photo.category]} photo by Dexter Smith`}
              loading={eager ? 'eager' : 'lazy'}
              decoding="async"
            />
          </picture>
          {mounted && (
            <>
              <picture>
                <ThumbSources photo={photo} />
                <img
                  className="card-split card-split--r"
                  src={thumb(photo)}
                  alt=""
                  aria-hidden="true"
                />
              </picture>
              <picture>
                <ThumbSources photo={photo} />
                <img
                  className="card-split card-split--c"
                  src={thumb(photo)}
                  alt=""
                  aria-hidden="true"
                />
              </picture>
            </>
          )}
        </div>
      </button>
      {short ? (
        <figcaption className="card-cap card-cap--short">
          <time className="card-date mono" dateTime={photo.takenAt}>
            <span>{fmtDate(photo.takenAt)}</span> <span>{fmtTime(photo.takenAt)}</span>
          </time>
        </figcaption>
      ) : (
        <figcaption className="card-cap">
          <div className="card-line">
            <span className="card-idx mono">{String(index + 1).padStart(3, '0')}</span>
            <time className="card-date mono" dateTime={photo.takenAt}>
              {fmtDate(photo.takenAt)} — {fmtTime(photo.takenAt)}
            </time>
            {showCategory && (
              <span className="card-cat mono">{CATEGORY_LABELS[photo.category]}</span>
            )}
          </div>
          {photo.set && <SetLink set={photo.set} />}
        </figcaption>
      )}
    </figure>
  );
}

export default function Gallery({ photos, allPhotos, cat, setCat, onOpen }) {
  const gridRef = useRef(null);
  const [layout, setLayout] = useState({ cols: 3, colW: 380, gap: 24 });

  useEffect(() => {
    const el = gridRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      const w = el.clientWidth;
      const cols = w >= 1024 ? 4 : w >= 640 ? 3 : 2;
      const gap = cols === 2 ? 12 : 24;
      setLayout({ cols, gap, colW: (w - gap * (cols - 1)) / cols });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Start fetching thumbs about two screens before they scroll into view. Native
  // lazy-loading alone cuts it much finer in some browsers, so photos were
  // still arriving as they appeared.
  useEffect(() => {
    const el = gridRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          e.target.loading = 'eager';
          io.unobserve(e.target);
        });
      },
      { rootMargin: '200% 0px' }
    );
    el.querySelectorAll('.card-base[loading="lazy"]').forEach((img) => io.observe(img));
    return () => io.disconnect();
  }, [photos]);

  // Reveal-on-scroll for cards.
  useEffect(() => {
    const el = gridRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('in');
            io.unobserve(e.target);
          }
        });
      },
      { rootMargin: '0px 0px -6% 0px', threshold: 0.08 }
    );
    el.querySelectorAll('.card').forEach((c) => io.observe(c));
    return () => io.disconnect();
  }, [photos, layout.cols]);

  const short = layout.cols === 2; // phones only have room for the date and time
  const bottomSpace = short ? SHORT_CAPTION_H : CAPTION_H;
  const placed = useMemo(
    () => placeCards(photos, { ...layout, below: bottomSpace }),
    [photos, layout, bottomSpace]
  );

  const counts = Object.fromEntries(
    CATEGORIES.map((c) => [
      c.key,
      c.key === 'all' ? allPhotos.length : allPhotos.filter((p) => p.category === c.key).length,
    ])
  );

  return (
    <section className="gallery" id="work">
      <header className="gallery-head">
        <h2 className="section-title ca">PHOTOS</h2>
      </header>

      <nav className="tabs" aria-label="Photo categories">
        {CATEGORIES.map((c) => (
          <button
            key={c.key}
            type="button"
            className={`tab cut${cat === c.key ? ' tab--on' : ''}`}
            onClick={() => setCat(c.key)}
            aria-pressed={cat === c.key}
          >
            {c.label} <sup className="mono">{counts[c.key]}</sup>
          </button>
        ))}
      </nav>

      {photos.length === 0 ? (
        <p className="gallery-empty mono">
          NOTHING HERE YET — DROP PHOTOS INTO photos/{cat === 'all' ? '<category>' : cat}/ AND RUN
          `npm run photos`
        </p>
      ) : (
        <div ref={gridRef} className="grid" style={{ height: placed.height }}>
          {photos.map((p, i) => (
            <PhotoCard
              key={p.id}
              photo={p}
              index={i}
              place={placed.boxes[i]}
              short={short}
              showCategory={cat === 'all'}
              onOpen={onOpen}
            />
          ))}
        </div>
      )}
    </section>
  );
}
