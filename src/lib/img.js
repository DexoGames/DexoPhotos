/**
 * URL helpers for the renditions written by scripts/process-photos.mjs.
 *
 * The manifest stores only a path stem (`photo.base`); every rendition is
 * `<base>_<size>.<format>` where size is s (420px) / t (840px) / l (1600px)
 * and format is avif or webp. Keeping it out of the manifest keeps
 * src/photos.json — which is bundled into the JS — small.
 */

/** A single rendition URL, e.g. `src(p, 't', 'webp')`. */
export const src = (photo, size, fmt) => `${photo.base}_${size}.${fmt}`;

/** WebP fallback for <img src> inside a <picture>, safe on every browser. */
export const thumb = (photo) => src(photo, 't', 'webp');

/**
 * The grid rendition this browser actually downloaded for a photo, so the
 * lightbox's instant preview is a guaranteed cache hit rather than a second
 * fetch of a different width/format. Empty until that card has lazy-loaded,
 * in which case we fall back to the WebP thumb.
 */
export const gridSrc = (photo) => {
  if (typeof document === 'undefined') return thumb(photo);
  const img = document.querySelector(`img[data-photo="${photo.id}"]`);
  return img?.currentSrc || thumb(photo);
};

/** Candidate set for the grid, so the browser picks a width for the slot. */
export const thumbSrcSet = (photo, fmt) =>
  `${src(photo, 's', fmt)} 420w, ${src(photo, 't', fmt)} 840w`;

/**
 * Every size, for photos hung larger than the grid. Renditions are capped by
 * their longest edge, so a portrait is narrower than its number suggests.
 */
export const fullSrcSet = (photo, fmt) =>
  [['s', 420], ['t', 840], ['l', 1600]]
    .map(([size, edge]) => {
      const w = Math.round(edge * Math.min(1, photo.width / photo.height));
      return `${src(photo, size, fmt)} ${w}w`;
    })
    .join(', ');

/**
 * Rendered card width based on the gallery padding and grid gaps. The grid
 * switches to 3 and 4 columns at 640px and 1024px of inner width.
 */
export const THUMB_SIZES =
  '(min-width: 1440px) 328px, (min-width: 1080px) calc(25vw - 32px), (min-width: 696px) calc(33.333vw - 34.667px), (min-width: 641px) calc(50vw - 34px), calc(50vw - 22px)';

/**
 * The lightbox feeds its image straight to a WebGL sampler, so it can't use
 * <picture> negotiation — it needs one URL up front. A 2×2 AVIF decoded once
 * at startup tells us which format to ask for; the probe settles long before
 * anyone opens the lightbox, so a plain mutable flag is enough (no re-render
 * needed) and the fallback while it's pending is WebP, which always works.
 */
const AVIF_PROBE =
  'data:image/avif;base64,AAAAHGZ0eXBhdmlmAAAAAGF2aWZtaWYxbWlhZgAAAOptZXRhAAAAAAAAACFoZGxyAAAAAAAAAABwaWN0AAAAAAAAAAAAAAAAAAAAAA5waXRtAAAAAAABAAAAImlsb2MAAAAAREAAAQABAAAAAAEOAAEAAAAAAAAAFwAAACNpaW5mAAAAAAABAAAAFWluZmUCAAAAAAEAAGF2MDEAAAAAamlwcnAAAABLaXBjbwAAABNjb2xybmNseAABAA0ABoAAAAAMYXYxQ4EgAgAAAAAUaXNwZQAAAAAAAAACAAAAAgAAABBwaXhpAAAAAAMICAgAAAAXaXBtYQAAAAAAAAABAAEEAYIDBAAAAB9tZGF0EgAKBzgANhAQ0GkyCh+QP///xAAAr+4=';

let avifOk = false;
/** Settles once the probe has, for callers that render before anyone clicks. */
export const formatReady = new Promise((resolve) => {
  if (typeof Image === 'undefined') return resolve();
  const probe = new Image();
  probe.onload = () => {
    avifOk = probe.width === 2;
    resolve();
  };
  probe.onerror = () => resolve();
  probe.src = AVIF_PROBE;
});

/** Lightbox-size URL in the best format this browser decodes. */
export const large = (photo) => src(photo, 'l', avifOk ? 'avif' : 'webp');

/** Same, at grid size — for the hero's WebGL samplers. */
export const texture = (photo) => src(photo, 't', avifOk ? 'avif' : 'webp');

const preloaded = new Set();
/**
 * Fetches a lightbox image ahead of time, once per URL. crossOrigin has to
 * match the lightbox's own <img>, otherwise the browser treats the two as
 * different requests and can't share one that is still in flight.
 */
export function preload(url, priority = 'auto') {
  if (preloaded.has(url)) return;
  preloaded.add(url);
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.fetchPriority = priority;
  img.src = url;
}
