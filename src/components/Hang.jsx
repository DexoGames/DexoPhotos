import { Fragment } from 'react';
import useNarrow from '../hooks/useNarrow.js';
import { rowFit, rowsOf, spec } from '../lib/hang.js';
import { fullSrcSet, thumb } from '../lib/img.js';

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
 * Hangs `items` in rows, each row at one height (see src/lib/hang.js).
 * `photoOf` finds an item's photo, `isBig` and `isFull` say which stand out, and
 * `children(item, sizes, row)` renders it. `max` is the tallest a photo gets, as
 * a percentage of the screen, and `share` how much of its width the rows have.
 */
export default function Hang({
  items,
  photoOf = (p) => p,
  isBig = () => false,
  isFull = () => false,
  sheet = false,
  max = 78,
  share = 0.88,
  children,
}) {
  const narrow = useNarrow();
  const rows = rowsOf(
    items.map((item) => ({ item, ratio: ratio(photoOf(item)), big: isBig(item), full: isFull(item) })),
    spec(narrow, sheet)
  );
  return (
    <div className={`hang${sheet ? ' hang--sheet' : ''}`}>
      {rows.map((cells, r) => {
        const { fits, shape, gaps } = rowFit(cells.map((cell) => cell.map((p) => p.ratio)));
        return (
          <div
            key={r}
            className="hang-row"
            style={{ maxWidth: `calc(${shape * max}svh + ${gaps} * var(--gap))` }}
          >
            {cells.map((cell, c) => {
              const part = fits[c].shape / shape;
              const sizes = `min(${(part * share * 100).toFixed(1)}vw, ${(fits[c].shape * max).toFixed(1)}vh)`;
              return (
                <div
                  key={c}
                  className="hang-cell"
                  style={{
                    width: `calc((100% - ${gaps} * var(--gap)) * ${part} - ${fits[c].gaps} * var(--gap))`,
                  }}
                >
                  {cell.map(({ item }) => (
                    <Fragment key={photoOf(item).id}>{children(item, sizes, r)}</Fragment>
                  ))}
                </div>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}
