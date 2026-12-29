import { fullSrcSet, thumb } from '../lib/img.js';
import { fitRow } from '../lib/hang.js';

export const ratio = (p) => p.width / p.height;

export function Photo({ photo, sizes, eager = false, style }) {
  return (
    <picture>
      <source type="image/avif" srcSet={fullSrcSet(photo, 'avif')} sizes={sizes} />
      <source type="image/webp" srcSet={fullSrcSet(photo, 'webp')} sizes={sizes} />
      <img
        className="hung"
        data-photo={photo.id}
        src={thumb(photo)}
        alt=""
        width={photo.width}
        height={photo.height}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        style={{ backgroundImage: `url(${photo.placeholder})`, ...style }}
      />
    </picture>
  );
}

/**
 * Photos in rows on a shared centre line, the way a gallery hangs them.
 * `rows` holds arrays of items, `photoOf` finds an item's photo, and
 * `children(item, sizes, row)` renders it. `max` is the tallest a photo gets,
 * as a percentage of the screen, and `share` how much of its width is free.
 */
export default function Hang({
  rows,
  photoOf = (p) => p,
  even = 'area',
  max = 80,
  share = 1,
  className = '',
  children,
}) {
  return (
    <div className={`hang ${className}`}>
      {rows.map((row, r) => {
        const fit = fitRow(row.map((item) => ratio(photoOf(item))), even);
        return (
          <div
            key={r}
            className="hang-row"
            style={{ maxWidth: `calc(${(fit.width * max).toFixed(1)}svh)` }}
          >
            {row.map((item, i) => {
              const w = fit.shares[i];
              const sizes = `min(${(w * share * 100).toFixed(1)}vw, ${(w * fit.width * max).toFixed(1)}vh)`;
              return (
                <div key={i} className="hang-item" style={{ flexGrow: fit.grow[i] }}>
                  {children(item, sizes, r)}
                </div>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}
