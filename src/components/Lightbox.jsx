import { useCallback, useEffect, useRef } from 'react';
import { CATEGORY_LABELS } from '../config.js';
import { fmtDate, fmtTime } from '../lib/format.js';
import { gridSrc, large, preload } from '../lib/img.js';
import CAImage from './CAImage.jsx';
import SetLink from './SetLink.jsx';

/**
 * `caption` replaces the category under the date. `plain` shows the photo as it
 * is, without the lens fringing.
 */
export default function Lightbox({ photos, index, setIndex, onClose, caption, plain = false }) {
  const photo = photos[index];
  const label = caption ?? CATEGORY_LABELS[photo?.category];
  const dialogRef = useRef(null);

  const step = useCallback(
    (dir) => setIndex((i) => (i + dir + photos.length) % photos.length),
    [photos.length, setIndex]
  );

  // Stop the page scrolling behind the photo. This has to go on <html>: it sets
  // its own overflow-x, so browsers ignore overflow on <body>. The padding
  // stands in for the scrollbar, so the grid doesn't shift.
  useEffect(() => {
    const root = document.documentElement;
    const scrollbar = window.innerWidth - root.clientWidth;
    root.style.overflow = 'hidden';
    document.body.style.paddingRight = `${scrollbar}px`;
    return () => {
      root.style.overflow = '';
      document.body.style.paddingRight = '';
    };
  }, []);

  // Move keyboard focus into the lightbox, and back to the photo on close. The
  // outline only comes back if the photo was opened from the keyboard.
  useEffect(() => {
    const opener = document.activeElement;
    const focusVisible = !!opener?.matches(':focus-visible');
    dialogRef.current?.focus({ preventScroll: true });
    return () => opener?.focus({ preventScroll: true, focusVisible });
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') step(1);
      if (e.key === 'ArrowLeft') step(-1);
      if (e.key === 'Tab') {
        // Loop through the lightbox's own controls, not the page behind it.
        const buttons = [...dialogRef.current.querySelectorAll('button, a')];
        const at = buttons.indexOf(document.activeElement);
        const next = e.shiftKey ? (at <= 0 ? buttons.length : at) - 1 : (at + 1) % buttons.length;
        e.preventDefault();
        buttons[next].focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, step]);

  // Preload neighbours for snappy arrows, behind the photo being viewed.
  useEffect(() => {
    [1, -1].forEach((d) => {
      const p = photos[(index + d + photos.length) % photos.length];
      if (p) preload(large(p), 'low');
    });
  }, [index, photos]);

  if (!photo) return null;

  return (
    <div
      className="lb"
      ref={dialogRef}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label={`${label} photo, taken ${fmtDate(photo.takenAt)}`}
    >
      <header className="lb-head">
        <span className="mono">
          {String(index + 1).padStart(3, '0')} / {String(photos.length).padStart(3, '0')}
        </span>
        <button type="button" className="lb-close cut" onClick={onClose} aria-label="Close">
          CLOSE ✕
        </button>
      </header>

      <div className="lb-stage" onClick={onClose}>
        {plain ? (
          <img
            key={photo.id}
            className="lb-plain"
            src={large(photo)}
            crossOrigin="anonymous"
            alt=""
            style={{ backgroundImage: `url("${gridSrc(photo)}"), url("${photo.placeholder}")` }}
            onClick={(e) => e.stopPropagation()}
          />
        ) : (
          <CAImage photo={photo} />
        )}
      </div>

      <footer className="lb-foot">
        <div className="lb-meta">
          <p className="lb-date mono">
            {fmtDate(photo.takenAt)} — {fmtTime(photo.takenAt)}
          </p>
          <p className="lb-cat mono">{label}</p>
          {photo.set && <SetLink set={photo.set} />}
        </div>
        <div className="lb-nav">
          <button type="button" className="lb-arrow cut" onClick={() => step(-1)} aria-label="Previous photo">
            ←
          </button>
          <button type="button" className="lb-arrow cut" onClick={() => step(1)} aria-label="Next photo">
            →
          </button>
        </div>
      </footer>
    </div>
  );
}
