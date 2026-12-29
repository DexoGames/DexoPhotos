import { useEffect, useMemo, useState } from 'react';
import photosData from './photos.json';
import { ChromaDefs, Footer, Nav } from './components/Chrome.jsx';
import Hero from './components/Hero.jsx';
import Marquee from './components/Marquee.jsx';
import Gallery from './components/Gallery.jsx';
import Lightbox from './components/Lightbox.jsx';
import Contact from './components/Contact.jsx';
import useScrollFx from './hooks/useScrollFx.js';

export default function App() {
  useScrollFx();
  const [cat, setCat] = useState('all');
  const [lbIndex, setLbIndex] = useState(null);

  // Links from other pages (/#work, /#booking) arrive before those sections
  // exist, so the browser can't jump to them itself. Wait for the photo grid to
  // measure itself first, as that moves everything below it.
  useEffect(() => {
    const target = document.getElementById(window.location.hash.slice(1));
    if (!target) return;
    const timer = setTimeout(() => target.scrollIntoView({ behavior: 'instant' }), 50);
    return () => clearTimeout(timer);
  }, []);

  // Manifest is already sorted newest-first by the photo pipeline.
  const photos = useMemo(
    () => (cat === 'all' ? photosData : photosData.filter((p) => p.category === cat)),
    [cat]
  );

  return (
    <>
      <ChromaDefs />

      <Nav home />
      <div className="rainbow-line nav-line" aria-hidden="true" />

      <main>
        <Hero />
        <Marquee />
        <Gallery
          photos={photos}
          allPhotos={photosData}
          cat={cat}
          setCat={setCat}
          onOpen={setLbIndex}
        />
        <Marquee reverse />
        <Contact />
      </main>

      <Footer />

      {lbIndex !== null && (
        <Lightbox
          photos={photos}
          index={lbIndex}
          setIndex={setLbIndex}
          onClose={() => setLbIndex(null)}
        />
      )}
    </>
  );
}
