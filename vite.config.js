import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const read = (f) => JSON.parse(readFileSync(new URL(`./src/${f}`, import.meta.url), 'utf8'));
const sets = read('dexhibitions.json');
const SITE = 'https://photos.dexo.games';
const escape = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

/**
 * GitHub Pages only serves files that exist, so every project and set gets its
 * own copy of dexhibitions/index.html. src/dexhibitions.jsx reads the address
 * to know what to show.
 */
const dexhibitionPages = () => ({
  name: 'dexhibition-pages',
  enforce: 'post',
  configureServer(server) {
    server.middlewares.use((req, _res, next) => {
      if (/^\/dexhibitions(\/[^.]*)?(\?|$)/.test(req.url)) req.url = '/dexhibitions/index.html';
      next();
    });
  },
  generateBundle(_, bundle) {
    const html = bundle['dexhibitions/index.html']?.source;
    if (!html) return;
    const pages = new Map();
    sets.forEach(({ path, title, project, photos }) => {
      if (project && !pages.has(project.key)) pages.set(project.key, { title: project.title, cover: photos[0] });
      pages.set(path, { title: project ? `${title}, ${project.title}` : title, cover: photos[0] });
    });
    pages.forEach(({ title, cover }, path) => {
      const safe = `${escape(title)} - Dexter Smith`;
      const description = `${escape(title)}: photography by Dexter Smith.`;
      const url = `${SITE}/dexhibitions/${path}/`;
      const values = {
        'name="description': description,
        'property="og:url': url,
        'property="og:title': safe,
        'property="og:description': description,
        ...(cover && { 'property="og:image': `${SITE}${cover.base}_l.webp` }),
      };
      let source = html
        .replace(/<title>.*?<\/title>/, () => `<title>${safe}</title>`)
        .replace(/(<link rel="canonical" href=")[^"]*/, (_, tag) => tag + url);
      Object.entries(values).forEach(([name, value]) => {
        source = source.replace(new RegExp(`(<meta ${name}" content=")[^"]*`), (_, tag) => tag + value);
      });
      this.emitFile({ type: 'asset', fileName: `dexhibitions/${path}/index.html`, source });
    });
  },
});

/** Lists every page and the photos on it, so image search can find them too. */
const sitemap = () => ({
  name: 'sitemap',
  generateBundle() {
    const pages = [
      ['/', read('photos.json')],
      ...(sets.length ? [['/dexhibitions/', []]] : []),
      ...[...new Set(sets.flatMap((s) => s.project?.key ?? []))].map((key) => [`/dexhibitions/${key}/`, []]),
      ...sets.map((s) => [`/dexhibitions/${s.path}/`, s.photos]),
    ];
    const urls = pages.map(([path, photos]) => {
      const images = photos.map((p) => `<image:image><image:loc>${SITE}${p.base}_l.webp</image:loc></image:image>`);
      return `<url><loc>${SITE}${path}</loc>${images.join('')}</url>`;
    });
    this.emitFile({
      type: 'asset',
      fileName: 'sitemap.xml',
      source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${urls.join('\n')}\n</urlset>\n`,
    });
  },
});

/**
 * Preloads the first hero photo from the HTML, so it downloads alongside the
 * JS instead of after it. Mirrors PICKS, MIN_HERO_WIDTH and STACKED in
 * src/components/HeroDrift.jsx.
 */
const preloadHeroPhoto = () => ({
  name: 'preload-hero-photo',
  transformIndexHtml(_, { path }) {
    if (path !== '/index.html') return [];
    const featured = read('featured.json');
    const [first] = featured.length >= 2 ? featured : read('photos.json');
    if (!first) return [];
    return [
      {
        tag: 'link',
        attrs: {
          rel: 'preload',
          as: 'image',
          type: 'image/avif',
          href: `${first.base}_t.avif`,
          media: '(min-width: 960px), (orientation: portrait)',
          crossorigin: true,
        },
        injectTo: 'head',
      },
    ];
  },
});

export default defineConfig({
  plugins: [react(), preloadHeroPhoto(), dexhibitionPages(), sitemap()],
  // Hides the Dexhibitions link on the live site until there is a set to show.
  define: { __HAS_SETS__: JSON.stringify(sets.length > 0) },
  build: {
    rollupOptions: {
      input: sets.length ? ['index.html', 'dexhibitions/index.html'] : ['index.html'],
    },
  },
  server: {
    port: Number(process.env.PORT) || 5173,
  },
});
