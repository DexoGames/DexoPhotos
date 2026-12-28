import { useEffect, useRef, useState } from 'react';
import { CATEGORIES, CATEGORY_LABELS } from '../config.js';
import { fmtDate, fmtTime } from '../lib/format.js';
import { large, preload, thumb, thumbSrcSet, THUMB_SIZES } from '../lib/img.js';

// The RGB-split layers only ever show on :hover / :focus-visible, so on touch
// devices they were two extra copies of every thumb being fetched, decoded and
// composited for nothing. Checked once at module load — a device doesn't
// sprout a mouse mid-session.
const CAN_HOVER =
  typeof window === 'undefined' ||
  window.matchMedia('(hover: hover) and (pointer: fine)').matches;

const ROW_UNIT = 8; // grid-auto-rows px — cards span a whole number of these
const CAPTION_H = 78; // caption + card bottom spacing, must match CSS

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

function PhotoCard({ photo, index, span, showCaption, showCategory, onOpen }) {
  // The hero fills the first screen, so the first row loads straight away but
  // without jumping ahead of the font and the hero photo.
  const eager = index < 4;
  // The RGB-split layers are two more filtered, blended copies of the photo.
  // Mount them the first time a card is hovered instead of for every card.
  const [split, setSplit] = useState(false);
  const onActive = () => {
    preload(large(photo));
    if (CAN_HOVER) setSplit(true);
  };
  return (
    <figure
      className="card"
      style={{ gridRowEnd: `span ${span}`, transitionDelay: `${(index % 3) * 70}ms` }}
    >
      <button
        type="button"
        className="card-btn"
        onClick={() => onOpen(index)}
        // Warm the full-size image while the user hovers/tabs, so the lightbox
        // usually has it ready by the time they click.
        onPointerEnter={onActive}
        onFocus={onActive}
        aria-label={`Open ${CATEGORY_LABELS[photo.category]} photo, taken ${fmtDate(photo.takenAt)}`}
      >
        <div
          className="card-img cut-img"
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
              alt=""
              loading={eager ? 'eager' : 'lazy'}
              decoding="async"
            />
          </picture>
          {split && (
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
      {showCaption && (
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

  const showCaption = layout.cols > 2;
  const bottomSpace = showCaption ? CAPTION_H : layout.gap;
  const spanFor = (p) => {
    const imgH = layout.colW * (p.height / p.width);
    return Math.max(1, Math.ceil((imgH + bottomSpace) / ROW_UNIT));
  };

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
        <div
          ref={gridRef}
          className="grid"
          style={{
            gridTemplateColumns: `repeat(${layout.cols}, minmax(0, 1fr))`,
            gridAutoRows: `${ROW_UNIT}px`,
            columnGap: `${layout.gap}px`,
          }}
        >
          {photos.map((p, i) => (
            <PhotoCard
              key={p.id}
              photo={p}
              index={i}
              span={spanFor(p)}
              showCaption={showCaption}
              showCategory={cat === 'all'}
              onOpen={onOpen}
            />
          ))}
        </div>
      )}
    </section>
  );
}
