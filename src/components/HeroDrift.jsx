import { useEffect, useRef, useState } from 'react';
import { Curtains, Plane } from 'curtainsjs';
import featured from '../featured.json';
import photosData from '../photos.json';
import { formatReady, texture } from '../lib/img.js';

/**
 * Auto-cycling photo panel in the hero's empty right side, or above the name on
 * upright phones and tablets (curtains.js).
 * The photo fades into the page through a rounded, gently waving edge, and the
 * whole thing is seen through a simulated lens: each wavelength of light is
 * magnified by a slightly different amount, so the centre stays clean and
 * colour fringes grow towards the edges like real chromatic aberration.
 * Beside the name it is absolutely positioned, so it never affects layout; above
 * the name it takes whatever height the text leaves free.
 * Renders nothing when it has no room, with <2 photos, or if WebGL fails.
 *
 * Images come from photos/featured/ (src/featured.json). If that folder is
 * empty it falls back to the newest gallery photos so the hero still shows
 * something.
 */

// Every WebGL device can hold at least 8 photos at once; some can't do more.
const MAX_PICKS = 8;
// vite.config.js preloads the first pick: keep the two in step
const PICKS = (featured.length >= 2 ? featured : photosData).slice(0, MAX_PICKS);
const MIN_HERO_WIDTH = 960;
// photo above the name: same query as "upright screens" in src/index.css
const STACKED = window.matchMedia('(max-width: 959px) and (orientation: portrait)');
const MIN_PANEL_WIDTH = 280;
const TITLE_GAP = 24;
const HOLD_S = 4.5; // seconds each photo holds before crossfading
const FADE_S = 1.6; // crossfade duration
// Above the name, photos taller than the panel are cropped from the bottom more
// than the top, to keep heads in: 0 = evenly, 1 = only the bottom.
const KEEP_TOP = 0.8;

function makeShaders(n) {
  const idx = Array.from({ length: n }, (_, i) => i);
  const vertex = `
precision highp float;
attribute vec3 aVertexPosition;
attribute vec2 aTextureCoord;
uniform mat4 uMVMatrix;
uniform mat4 uPMatrix;
varying vec2 vUv;
void main() {
  gl_Position = uPMatrix * uMVMatrix * vec4(aVertexPosition, 1.0);
  vUv = aTextureCoord;
}
`;

  const fragment = `
precision highp float;
varying vec2 vUv;
${idx.map((i) => `uniform sampler2D uTex${i};\nuniform mat4 uTex${i}Matrix;`).join('\n')}
uniform float uTime;
uniform float uMix;
uniform int uFrom;
uniform int uTo;
uniform float uAlpha;
uniform float uAspect; // plane width / height, so the fade band is even on all sides

/* the look, in units of the panel's height */
const float DISPERSION = 0.25; // how far apart the colours spread
const float FADE = 0.24;       // width of the fade into the page
const float RADIUS = 0.34;     // corner rounding
const float MARGIN = 0.045;    // gap between the panel's edge and the shape
const float HAZE = 0.35;       // pastel rainbow in the fade
const int SAMPLES = 32;        // wavelengths per pixel

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}
float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p *= 2.1;
    a *= 0.5;
  }
  return v;
}

vec3 sampleTex(int i, vec2 uv) {
  vec4 p = vec4(uv, 0.0, 1.0);
  ${idx
    .map(
      (i) =>
        `${i ? 'else ' : ''}if (i == ${i}) return texture2D(uTex${i}, (uTex${i}Matrix * p).xy).rgb;`
    )
    .join('\n  ')}
  return vec3(1.0);
}
vec3 photo(vec2 uv) {
  uv = clamp(uv, 0.002, 0.998);
  vec3 c = sampleTex(uFrom, uv);
  if (uMix > 0.0) c = mix(c, sampleTex(uTo, uv), smoothstep(0.0, 1.0, uMix));
  return c;
}

/* distance inside the rounded shape: 0 at its edge, growing inwards */
float inside(vec2 q, vec2 h, float wave) {
  vec2 d = abs(q) - (h - RADIUS - MARGIN);
  return RADIUS - length(max(d, 0.0)) - min(max(d.x, d.y), 0.0) + wave;
}

/* colour of a wavelength, x: 0 = 400nm violet, 1 = 700nm red (Zucconi) */
vec3 bump(vec3 x, vec3 y) {
  return clamp(1.0 - x * x - y, 0.0, 1.0);
}
vec3 spectrum(float x) {
  return bump(vec3(3.545851, 2.932253, 2.415939) * (x - vec3(0.695491, 0.492283, 0.276999)),
              vec3(0.023126, 0.152251, 0.526080))
       + bump(vec3(3.903071, 3.211830, 3.965871) * (x - vec3(0.117486, 0.867550, 0.660779)),
              vec3(0.848971, 0.884453, 0.739494));
}

void main() {
  vec2 h = vec2(uAspect, 1.0) * 0.5;
  vec2 q = (vUv - 0.5) * vec2(uAspect, 1.0);

  /* slow noise + a low sine moves the edge in and out */
  float wave = ((fbm(vUv * 2.0 + uTime * 0.13) - 0.5) * 0.8
              + sin((vUv.x * uAspect - vUv.y) * 4.0 + uTime * 0.7) * 0.2
              + fbm(vUv * 3.5 + uTime * 0.12) - 0.5) * 0.03;

  /* Lens: sample the photo fading into white paper once per wavelength, each at
     its own magnification. Summed in linear light, like light really adds up.
     The per-pixel jitter hides the steps between samples. */
  vec2 e = q / h;
  float lens = DISPERSION * (0.08 + 0.85 * min(dot(e, e), 1.1));
  float jitter = hash(gl_FragCoord.xy * 0.731);
  vec3 acc = vec3(0.0);
  vec3 wsum = vec3(0.0);
  for (int i = 0; i < SAMPLES; i++) {
    float x = (float(i) + jitter) / float(SAMPLES);
    vec3 w = spectrum(x);
    vec2 p = q * (1.0 + (x - 0.5) * lens);
    float m = smoothstep(0.0, FADE, inside(p, h, wave));
    vec3 c = vec3(1.0);
    if (m > 0.0) c = mix(c, photo(p / vec2(uAspect, 1.0) + 0.5), m);
    acc += w * c * c;
    wsum += w;
  }
  vec3 col = sqrt(acc / wsum);

  /* soft pastel rainbow that turns around the fade */
  float m = smoothstep(0.0, FADE, inside(q, h, wave) - 0.01);
  vec3 rainbow = 0.5 + 0.5 * cos(atan(q.y, q.x + 0.0001) * 2.0 + length(q) * 5.0 + uTime * 0.5
                                 + vec3(0.0, 2.094, 4.188));
  col = mix(col, rainbow, clamp(HAZE * (1.0 - m) * m * 1.9, 0.0, 1.0));

  /* always reach plain page before the panel's edge, so no box shows */
  vec2 g = h - abs(q);
  col = mix(vec3(1.0), col, smoothstep(0.0, 0.075, min(g.x, g.y)));

  /* turn "colour on white" into the same colour with (premultiplied) alpha */
  float a = 1.0 - min(col.r, min(col.g, col.b));
  gl_FragColor = vec4(col - (1.0 - a), a) * uAlpha;
}
`;

  return { vertex, fragment };
}

export default function HeroDrift({ heroRef, titleRef }) {
  const wrapRef = useRef(null);
  const planeElRef = useRef(null);
  const [stacked, setStacked] = useState(STACKED.matches);
  const [availableWidth, setAvailableWidth] = useState(0);
  const [failed, setFailed] = useState(false);
  const [formatKnown, setFormatKnown] = useState(false);
  const enabled = formatKnown && (stacked || availableWidth > 0);

  // Wait for the AVIF check so the first photo is the one already preloaded.
  useEffect(() => {
    formatReady.then(() => setFormatKnown(true));
  }, []);

  useEffect(() => {
    const update = () => setStacked(STACKED.matches);
    STACKED.addEventListener('change', update);
    return () => STACKED.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    const hero = heroRef.current;
    const title = titleRef.current;

    const measureSpace = () => {
      const heroBounds = hero.getBoundingClientRect();
      const room = heroBounds.right - title.getBoundingClientRect().right - TITLE_GAP;
      setAvailableWidth(heroBounds.width >= MIN_HERO_WIDTH && room >= MIN_PANEL_WIDTH ? room : 0);
    };

    // Observe the title as well so font swaps can resize the panel.
    const observer = new ResizeObserver(measureSpace);
    observer.observe(hero);
    observer.observe(title);
    return () => observer.disconnect();
  }, [heroRef, titleRef]);

  useEffect(() => {
    if (!enabled || failed || PICKS.length < 2) return;

    const wrap = wrapRef.current;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const curtains = new Curtains({
      container: wrap,
      pixelRatio: Math.min(window.devicePixelRatio || 1, stacked ? 2 : 1.5),
      autoResize: false,
      watchScroll: false,
      // With straight alpha, curtains blends the edge twice and it goes grey.
      premultipliedAlpha: true,
    });
    curtains.onError(() => setFailed(true));
    curtains.onContextLost(() => setFailed(true));

    const { vertex, fragment } = makeShaders(PICKS.length);
    const plane = new Plane(curtains, planeElRef.current, {
      vertexShader: vertex,
      fragmentShader: fragment,
      uniforms: {
        time: { name: 'uTime', type: '1f', value: 0 },
        mix: { name: 'uMix', type: '1f', value: 0 },
        from: { name: 'uFrom', type: '1i', value: 0 },
        to: { name: 'uTo', type: '1i', value: 1 },
        alpha: { name: 'uAlpha', type: '1f', value: 0 },
        aspect: { name: 'uAspect', type: '1f', value: wrap.clientWidth / wrap.clientHeight },
      },
    });
    plane.onError(() => setFailed(true));

    const keepTop = (tex) => {
      if (!stacked) return;
      const { width, height } = PICKS[plane.textures.indexOf(tex)];
      const shown = Math.min(1, (width / height) * (wrap.clientHeight / wrap.clientWidth));
      tex.offset.y = (KEEP_TOP * (1 - shown)) / 2;
    };

    const observer = new ResizeObserver(() => {
      plane.uniforms.aspect.value = wrap.clientWidth / wrap.clientHeight;
      curtains.resize();
      plane.textures.forEach(keepTop);
    });
    observer.observe(wrap);

    // Don't keep drawing (and using battery) once it has scrolled away.
    const visibility = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) curtains.enableDrawing();
      else curtains.disableDrawing();
    });
    visibility.observe(wrap);

    // Show the panel as soon as the first photo is in; the rest join the cycle
    // as they arrive.
    const loaded = new Set();
    let ready = false;
    let late = false;
    plane.onLoading((tex) => {
      loaded.add(plane.textures.indexOf(tex));
      keepTop(tex);
    });
    // safety net in case the first photo stalls: start from any that loaded
    const lateTimer = setTimeout(() => {
      late = true;
    }, 2500);
    const nextLoaded = (from) => {
      for (let k = 1; k < PICKS.length; k++) {
        const i = (from + k) % PICKS.length;
        if (loaded.has(i)) return i;
      }
      return -1;
    };

    let hold = 0;
    let fading = false;
    plane.onRender(() => {
      const u = plane.uniforms;
      if (!ready && (loaded.has(0) || (late && loaded.size > 0))) {
        u.from.value = loaded.has(0) ? 0 : nextLoaded(0);
        ready = true;
      }
      if (!ready) return;
      if (u.alpha.value < 1) u.alpha.value = Math.min(1, u.alpha.value + 0.02);
      if (reduced) return;
      u.time.value += 1 / 60;
      if (fading) {
        u.mix.value = Math.min(1, u.mix.value + 1 / (FADE_S * 60));
        if (u.mix.value >= 1) {
          u.from.value = u.to.value;
          u.mix.value = 0;
          fading = false;
          hold = 0;
        }
      } else {
        hold += 1 / 60;
        const next = hold >= HOLD_S ? nextLoaded(u.from.value) : -1;
        if (next >= 0) {
          u.to.value = next;
          fading = true;
        }
      }
    });

    return () => {
      clearTimeout(lateTimer);
      observer.disconnect();
      visibility.disconnect();
      curtains.dispose();
    };
  }, [enabled, failed, stacked]);

  if (failed || PICKS.length < 2) return null;
  // hold the photo's place from the first paint, so the name doesn't jump
  if (!enabled) return stacked ? <div className="hero-drift" aria-hidden="true" /> : null;

  return (
    <div
      key={stacked ? 'above' : 'beside'}
      className="hero-drift"
      ref={wrapRef}
      style={stacked ? undefined : { maxWidth: availableWidth }}
      aria-hidden="true"
    >
      <div className="hero-drift-plane" ref={planeElRef}>
        {PICKS.map((p, i) => (
          <img
            key={p.id}
            fetchpriority={i === 0 ? 'high' : 'low'}
            crossOrigin="anonymous"
            src={texture(p)}
            data-sampler={`uTex${i}`}
            alt=""
          />
        ))}
      </div>
    </div>
  );
}
