import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import '../styles/HomeHero.css';

// Home hero in the manner of lfs.org.uk: a full-screen opening that stays fixed
// while the rest of the page slides up over it: the Centre's showreel with its
// name on a brand red band below. The film has captions along its foot, so it
// sits wholly above the band; a soft, blurred copy of the same footage fills the
// screen behind it, and that is what the red multiplies with.
//
// Two copies of the same film, so a small screen downloads less than half as
// much. Its first frame is the still shown while it loads (set in HomeHero.css
// and preloaded by scripts/prerender.mjs). The paths may also be full
// addresses on a storage service.
//
// To change the footage: add the files under NEW names (they are cached for a
// year), then update the names here, in HomeHero.css and in prerender.mjs.
// Export H.264 MP4 without sound, "web optimised" (fast start): about
// 1.2 Mbit/s at 1280 wide and 0.55 Mbit/s at 854 wide.
const HERO_VIDEO = {
  large: '/videos/hero/reel-v1-1280.mp4',
  small: '/videos/hero/reel-v1-854.mp4',
};
const SMALL_SCREEN = '(max-width: 900px)';
const HERO_POSTER = '/videos/hero/reel-v1.webp';

// The file is chosen the first time the film is wanted, so someone who has
// asked for less motion or data downloads nothing unless they press play.
const load = (video) => {
  if (!video.getAttribute('src')) {
    video.src = window.matchMedia(SMALL_SCREEN).matches ? HERO_VIDEO.small : HERO_VIDEO.large;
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
  const backdropRef = useRef(null);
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

  // The backdrop: the current frame, drawn very small a few times a second and
  // blurred by CSS. Until the film runs it shows the first frame (also CSS).
  useEffect(() => {
    const video = videoRef.current;
    const canvas = backdropRef.current;
    const context = canvas.getContext('2d');
    const draw = () => {
      if (video.readyState >= 2) context.drawImage(video, 0, 0, canvas.width, canvas.height);
    };
    const timer = window.setInterval(() => {
      if (!video.paused) draw();
    }, 100);
    video.addEventListener('seeked', draw);
    return () => {
      window.clearInterval(timer);
      video.removeEventListener('seeked', draw);
    };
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
      <canvas ref={backdropRef} className="hh__backdrop" width="64" height="30" aria-hidden="true" />
      <div className="hh__media">
        <video
          ref={videoRef}
          className="hh__video"
          poster={HERO_POSTER}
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

      {/* the brand red band under the film */}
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
        {/* Phones only (HomeHero.css): the main sections, which are otherwise
            behind the menu button. */}
        <nav className="hh__quick" aria-label="Quick links">
          <Link to="/research">Research</Link>
          <Link to="/projects">Projects</Link>
          <Link to="/people">People</Link>
        </nav>
      </div>
    </section>
  );
}
