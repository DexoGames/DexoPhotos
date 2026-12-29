import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const read = (f) => JSON.parse(readFileSync(new URL(`./src/${f}`, import.meta.url), 'utf8'));
const sets = read('dexhibitions.json');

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
    sets.forEach(({ path, title, project }) => {
      if (project) pages.set(project.key, project.title);
      pages.set(path, project ? `${title}, ${project.title}` : title);
    });
    pages.forEach((title, path) => {
      const safe = title.replace(/&/g, '&amp;').replace(/</g, '&lt;');
      this.emitFile({
        type: 'asset',
        fileName: `dexhibitions/${path}/index.html`,
        source: html.replace(/<title>.*?<\/title>/, () => `<title>${safe} - Dexter Smith</title>`),
      });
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
  plugins: [react(), preloadHeroPhoto(), dexhibitionPages()],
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
