import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Preloads the first hero photo from the HTML, so it downloads alongside the
 * JS instead of after it. Mirrors PICKS and MIN_HERO_WIDTH in
 * src/components/HeroDrift.jsx.
 */
const preloadHeroPhoto = () => ({
  name: 'preload-hero-photo',
  transformIndexHtml() {
    const read = (f) => JSON.parse(readFileSync(new URL(`./src/${f}`, import.meta.url), 'utf8'));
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
          media: '(min-width: 960px)',
          crossorigin: true,
        },
        injectTo: 'head',
      },
    ];
  },
});

export default defineConfig({
  plugins: [react(), preloadHeroPhoto()],
  server: {
    port: Number(process.env.PORT) || 5173,
  },
});
