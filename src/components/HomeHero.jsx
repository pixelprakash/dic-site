import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import '../styles/HomeHero.css';

// Home hero in the manner of lfs.org.uk: a full-viewport looping video that
// stays fixed while the rest of the page slides up over it. The name sits on a
// brand red band along the bottom, multiplied with the footage, so the people
// stay clear above it. Over the hero the navbar is a flat red bar.
//
// Two cuts of the same film, so each screen downloads only what it can show:
// wide (1280×720) and, for upright screens, a tall crop (480×720) of about half
// the size. Their first frames are the still shown while they load (set in
// HomeHero.css, and preloaded by scripts/prerender.mjs).
//
// To change the footage: add four files to public/videos/hero under NEW names
// (they are cached for a year), then update the names here, in HomeHero.css and
// in prerender.mjs. Export H.264 MP4 without sound, "web optimised" (fast
// start), around 900 kbit/s wide and 500 kbit/s tall, ten seconds or so.
const HERO_VIDEO = {
  wide: '/videos/hero/lab-v1-wide.mp4',
  tall: '/videos/hero/lab-v1-tall.mp4',
};
const TALL_SCREEN = '(max-aspect-ratio: 3/4)'; // keep in step with HomeHero.css

// The file is chosen the first time the film is wanted, so someone who has
// asked for less motion or data downloads nothing unless they press play.
const load = (video) => {
  if (!video.getAttribute('src')) {
    video.src = window.matchMedia(TALL_SCREEN).matches ? HERO_VIDEO.tall : HERO_VIDEO.wide;
  }
};

// Tells the rest of the page the film has all it needs, so that heavier things
// further down (the film slider's players) can start without competing with it.
const announce = () => {
  document.documentElement.dataset.heroReady = '';
  window.dispatchEvent(new Event('dic:hero-ready'));
};

export default function HomeHero() {
  const videoRef = useRef(null);
  const [playing, setPlaying] = useState(false);
  // What the visitor wants; the film also rests while it is scrolled out of
  // sight. It starts off for reduced-motion and data-saver visitors.
  const wanted = useRef(true);

  useEffect(() => {
    const video = videoRef.current;
    wanted.current = !(
      window.matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.connection?.saveData
    );
    // The hero stays fixed behind the page, so "out of sight" means the page
    // has been scrolled up over all of it.
    const sync = () => {
      if (wanted.current && window.scrollY < window.innerHeight) {
        load(video);
        video.play().catch(() => {});
      } else video.pause();
    };
    sync();
    window.addEventListener('scroll', sync, { passive: true });
    return () => window.removeEventListener('scroll', sync);
  }, []);

  const toggle = () => {
    const video = videoRef.current;
    wanted.current = video.paused;
    if (video.paused) {
      load(video);
      video.play().catch(() => {});
    } else video.pause();
  };

  return (
    <section className="hh" aria-labelledby="hh-title">
      <div className="hh__media">
        <video
          ref={videoRef}
          className="hh__video"
          muted
          loop
          playsInline
          preload="none"
          aria-hidden="true"
          onPlay={() => setPlaying(true)}
          onCanPlayThrough={announce}
          onPause={() => setPlaying(false)}
        />
      </div>

      {/* A brand red band rising from the bottom edge. Its colour is a layer of
          its own, so it can multiply with the film while what's on it stays solid. */}
      <div className="hh__band">
        <div className="hh__name">
          <h1 className="hh__title" id="hh-title">Design Innovation Centre</h1>
          <p className="hh__sub">
            <a href="https://design.iith.ac.in" target="_blank" rel="noopener noreferrer">
              Department of Design
            </a>
            ,{' '}
            <a href="https://www.iith.ac.in" target="_blank" rel="noopener noreferrer">
              IIT Hyderabad
            </a>
          </p>
        </div>
        <div className="hh__actions">
          <Link className="hh__link" to="/news">
            Latest news <span aria-hidden="true">&rarr;</span>
          </Link>
          {/* Anything that moves by itself needs a way to stop it (WCAG 2.2.2). */}
          <button
            type="button"
            className="hh__toggle"
            onClick={toggle}
            aria-label={playing ? 'Pause background video' : 'Play background video'}
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
              {playing ? <path d="M3 2h3.5v12H3zM9.5 2H13v12H9.5z" /> : <path d="M4 2l10 6-10 6z" />}
            </svg>
          </button>
        </div>
      </div>
    </section>
  );
}
