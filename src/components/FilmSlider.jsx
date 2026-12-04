import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { FEATURED_FILMS } from '../data/featuredFilms';
import FilmTheatre from './FilmTheatre';
import '../styles/FilmSlider.css';

// Home page film slider (after papernewyork.com): the current film large in the
// middle, its neighbours turned away on either side. It advances by itself and
// the current film plays silently as a preview.
//
// UX rules this component keeps:
//  • Nothing is written over the picture — many films carry their own captions.
//    Title and actions sit below it.
//  • Clicking (or tapping) the film opens it with sound; a play mark appears on
//    hover, and stays on whenever the preview isn't running.
//  • It never moves while someone is about to act: it holds while the mouse is
//    on the film, its caption, the arrows or the index, and while a keyboard
//    user is inside it.
//  • The index under the film names them all, so the range is visible at a
//    glance and any film is one click away.
//  • Pause freezes the picture and the timer (WCAG 2.2.2); off screen, in a
//    background tab or behind the full film it stops altogether.
//  • The first film gets a head start: its player loads once the hero film has
//    downloaded (or the visitor starts scrolling), so it is usually running by
//    the time the slider is reached.
//    Until it is, frames from inside the film stand in, moving. Once the slider has
//    been seen, the films ahead and the one just left are kept loaded too, and
//    pointing at an arrow or a name in the index starts loading that film
//    (privacy-enhanced youtube-nocookie). None of this on slow connections.
//  • A film's time on screen starts when its moving picture appears, not while
//    it is still a photograph.
//  • Reduced motion or data saver: starts paused, thumbnails only.
//  • A film its owner won't let other sites play (`external`) shows stills and
//    opens YouTube in a new tab; the full-screen player skips it.
const SECONDS = 5; // time each film is on screen once its picture is moving
// A YouTube player draws a large icon over the middle of the picture for its
// first few seconds (still there at 3.9 s, gone by 4.4 s), so it is only
// uncovered once it has been playing this long. Films ahead do that unseen.
const SETTLE_MS = 4500;
// How many films ahead are got ready. With 5 s per film, one ahead is only just
// in time, so wider screens (usually on better connections) prepare two.
const aheadFor = () => (typeof window !== 'undefined' && window.innerWidth >= 900 ? 2 : 1);
const GIVE_UP_MS = 7000; // no picture by then (YouTube blocked or slow): carry on with stills
const LINGER_MS = 20000; // how long players are kept after the slider leaves the screen

// Three frames YouTube takes from inside each film (about a quarter, half and
// three quarters of the way through).
const frameUrl = (id, k) => `https://i.ytimg.com/vi/${id}/maxres${k}.jpg`;
const stills = (f) => (f.stills || [1, 2, 3]).map((k) => frameUrl(f.id, k));
const coverOf = (f) =>
  f.cover ? frameUrl(f.id, f.cover) : `https://i.ytimg.com/vi/${f.id}/maxresdefault.jpg`;
const previewUrl = (f) =>
  `https://www.youtube-nocookie.com/embed/${f.id}?autoplay=1&mute=1&controls=0&playsinline=1&rel=0&modestbranding=1&iv_load_policy=3&disablekb=1&fs=0&enablejsapi=1&start=${f.start}`;

// Signed distance from the current slide, going the short way round.
const offsetFrom = (i, active, n) => {
  let d = (i - active + n) % n;
  if (d > n / 2) d -= n;
  return d;
};

const PLAYER_ORIGIN = 'https://www.youtube-nocookie.com';
const watchUrl = (f) => `https://www.youtube.com/watch?v=${f.id}`;
const PLAYABLE = FEATURED_FILMS.filter((f) => !f.external); // can play on this site

const PlayMark = () => (
  <span className="fs__play-mark">
    <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>
  </span>
);

// One silent player. With `play` false it is the next film getting ready: it
// is already running, unseen, so it can be uncovered the moment its slide comes
// to the middle. It is only paused when the visitor presses pause: YouTube
// flashes a large icon over the picture whenever a script pauses or resumes it.
function Preview({ film, play, frozen, onLive }) {
  const frame = useRef(null);
  const wasFrozen = useRef(false);
  const [playing, setPlaying] = useState(false);

  // The pause button (and only the visitor) freezes the picture.
  useEffect(() => {
    if (frozen === wasFrozen.current) return;
    wasFrozen.current = frozen;
    frame.current?.contentWindow?.postMessage(
      JSON.stringify({ event: 'command', func: frozen ? 'pauseVideo' : 'playVideo', args: [] }),
      PLAYER_ORIGIN,
    );
  }, [frozen]);

  const hello = useCallback(() => {
    frame.current?.contentWindow?.postMessage(JSON.stringify({ event: 'listening', id: film.id }), PLAYER_ORIGIN);
  }, [film.id]);

  // Ask the player to report its state, so it is only uncovered once playing.
  useEffect(() => {
    let settle = 0;
    let heard = false;
    let tries = 0;
    const onMessage = (e) => {
      if (e.source !== frame.current?.contentWindow || typeof e.data !== 'string') return;
      let data;
      try { data = JSON.parse(e.data); } catch { return; }
      heard = true;
      const state = data.event === 'onStateChange' ? data.info : data.info?.playerState;
      if (state === 1 && !settle) settle = window.setTimeout(() => setPlaying(true), SETTLE_MS);
    };
    window.addEventListener('message', onMessage);
    const ask = window.setInterval(() => {
      tries += 1;
      if (heard || tries > 60) window.clearInterval(ask);
      else hello();
    }, 150);
    return () => {
      window.removeEventListener('message', onMessage);
      window.clearInterval(ask);
      window.clearTimeout(settle);
    };
  }, [hello]);

  const live = playing && play;
  useEffect(() => {
    if (!live) return undefined;
    onLive(film.id);
    return () => onLive(null);
  }, [live, film.id, onLive]);

  return (
    <div className={`fs__preview${live ? ' is-live' : ''}`} aria-hidden="true">
      <iframe ref={frame} src={previewUrl(film)} title={`Silent preview: ${film.title}`} tabIndex={-1} allow="autoplay; encrypted-media" onLoad={hello} />
    </div>
  );
}

export default function FilmSlider() {
  const films = FEATURED_FILMS;
  const n = films.length;
  const [calm] = useState(() => {
    if (typeof window === 'undefined') return false;
    return Boolean(
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || navigator.connection?.saveData,
    );
  });
  // The current film, and the one just left (kept loaded for going back). They
  // change together, so that player is never dropped and loaded again.
  const [{ active, last }, setSlide] = useState({ active: 0, last: null });
  const [paused, setPaused] = useState(calm);
  const [inView, setInView] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [keyboardInside, setKeyboardInside] = useState(false);
  const [hovering, setHovering] = useState(false);
  const [heldId, setHeldId] = useState(null); // film frozen by the pause button
  const [engaged, setEngaged] = useState(false); // the visitor has started using the page
  const [nearby, setNearby] = useState(true); // on screen now, or only just left
  const [liveId, setLiveId] = useState(null); // film whose moving picture is showing
  const [gaveUp, setGaveUp] = useState(false);
  const [intent, setIntent] = useState(null); // film the visitor is pointing at
  const [open, setOpen] = useState(false); // the full-film window
  const rootRef = useRef(null);
  const dragX = useRef(null);
  const dragged = useRef(false);
  const indexRef = useRef(null);

  const onScreen = inView && !hidden && !open;
  const running = !paused && onScreen;
  const ready = calm || gaveUp || films[active].external || liveId === films[active].id;
  const advancing = running && ready && !keyboardInside && !hovering;
  // Players exist once the visitor is using the page, until the slider has
  // been out of sight for a while.
  const loadPlayers = !calm && !hidden && (open || onScreen || (engaged && nearby));
  const go = useCallback((i) => {
    const target = ((i % n) + n) % n;
    setSlide((s) => (s.active === target ? s : { active: target, last: s.active }));
  }, [n]);

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return undefined;
    if (!('IntersectionObserver' in window)) {
      setInView(true);
      return undefined;
    }
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.3 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Start the first film's player (and its stand-in frames) ahead of the
  // slider, without slowing what's on screen first: as soon as the hero film
  // has all it needs, or at once if the visitor scrolls, touches or types. If
  // the hero never reports (video blocked), a few seconds after page load.
  useEffect(() => {
    const slow = /2g|3g/.test(navigator.connection?.effectiveType || '');
    if (calm || slow) return undefined;
    const signs = ['scroll', 'wheel', 'pointerdown', 'touchstart', 'keydown'];
    let timer = 0;
    const stop = () => {
      window.clearTimeout(timer);
      window.removeEventListener('load', soon);
      window.removeEventListener('dic:hero-ready', wake);
      signs.forEach((s) => window.removeEventListener(s, wake));
    };
    function wake() {
      setEngaged(true);
      stop();
    }
    function soon() {
      timer = window.setTimeout(wake, 5000);
    }
    if ('heroReady' in document.documentElement.dataset) {
      wake();
      return undefined;
    }
    signs.forEach((s) => window.addEventListener(s, wake, { passive: true }));
    window.addEventListener('dic:hero-ready', wake);
    if (document.readyState === 'complete') soon();
    else window.addEventListener('load', soon);
    return stop;
  }, [calm]);

  // Before the slider is first seen, players wait for it; once it has been
  // seen and left, they are dropped after a while.
  const seen = useRef(false);
  useEffect(() => {
    if (inView) {
      seen.current = true;
      setNearby(true);
      return undefined;
    }
    if (!seen.current) return undefined;
    const t = window.setTimeout(() => setNearby(false), LINGER_MS);
    return () => window.clearTimeout(t);
  }, [inView]);

  useEffect(() => {
    setGaveUp(false);
    if (!running) return undefined;
    const t = window.setTimeout(() => setGaveUp(true), GIVE_UP_MS);
    return () => window.clearTimeout(t);
  }, [active, running]);

  // Open the connections to YouTube as the slider approaches, so the first
  // preview doesn't have to wait for them.
  useEffect(() => {
    const el = rootRef.current;
    if (!el || calm || !('IntersectionObserver' in window)) return undefined;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      [PLAYER_ORIGIN, 'https://i.ytimg.com'].forEach((href) => {
        const link = document.createElement('link');
        link.rel = 'preconnect';
        link.href = href;
        document.head.appendChild(link);
      });
    }, { rootMargin: '600px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, [calm]);

  useEffect(() => {
    const onVisibility = () => setHidden(document.hidden);
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  // On narrow screens the index scrolls sideways: keep the current film in view
  // (moving only the index, never the page).
  useEffect(() => {
    const list = indexRef.current;
    const item = list?.children[active];
    if (!list || !item || list.scrollWidth <= list.clientWidth) return;
    list.scrollTo({ left: item.offsetLeft - (list.clientWidth - item.offsetWidth) / 2, behavior: calm ? 'auto' : 'smooth' });
  }, [active, calm]);

  // The full-screen player counts through the playable films only.
  const theatreGo = useCallback((i) => {
    const m = PLAYABLE.length;
    go(films.indexOf(PLAYABLE[((i % m) + m) % m]));
  }, [films, go]);

  // Back to the current film's button (the one that opened the window may have
  // belonged to a film since moved past).
  const closeTheatre = () => {
    setOpen(false);
    window.requestAnimationFrame(() => {
      rootRef.current?.querySelector('.fs__slide[data-pos="0"] .fs__btn--red')?.focus({ preventScroll: true });
    });
  };

  const togglePause = () => {
    setHeldId(paused ? null : films[active].id);
    setPaused((p) => !p);
  };

  const onKeyDown = (e) => {
    if (open) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); go(active + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(active - 1); }
  };
  const onFocus = (e) => setKeyboardInside(e.target.matches(':focus-visible'));
  const onBlur = (e) => {
    if (!e.currentTarget.contains(e.relatedTarget)) setKeyboardInside(false);
  };
  const onPointerDown = (e) => { dragX.current = e.clientX; dragged.current = false; };
  const onPointerUp = (e) => {
    if (dragX.current === null) return;
    const dx = e.clientX - dragX.current;
    dragX.current = null;
    dragged.current = Math.abs(dx) > 10;
    if (Math.abs(dx) > 48) go(active + (dx < 0 ? 1 : -1));
  };
  // A swipe must not also count as a click on whatever it ended on.
  const onClickCapture = (e) => {
    if (!dragged.current) return;
    dragged.current = false;
    e.preventDefault();
    e.stopPropagation();
  };
  // Hold still while the mouse is somewhere it might be about to click.
  const onPointerOver = (e) => {
    if (e.pointerType !== 'mouse') return;
    setHovering(Boolean(e.target.closest('.fs__slide[data-pos="0"], .fs__arrow, .fs__index')));
  };

  const current = films[active];

  return (
    <section
      className="fs"
      ref={rootRef}
      aria-roledescription="carousel"
      aria-labelledby="fs-heading"
      onKeyDown={onKeyDown}
      onFocus={onFocus}
      onBlur={onBlur}
      onPointerOver={onPointerOver}
      onPointerLeave={() => setHovering(false)}
    >
      <div className="fs__head">
        <h2 className="hx-display" id="fs-heading">Our works</h2>
        <div className="fs__intro">
          <p>Heritage, craft, air mobility, sustainable design, virtual museums and the national DIC network.</p>
          <Link className="fs__all" to="/projects">
            All projects <span aria-hidden="true">&rarr;</span>
          </Link>
        </div>
      </div>

      <div className="fs__viewport">
        <div
          className="fs__stage"
          data-cursor="quiet"
          onPointerDown={onPointerDown}
          onPointerUp={onPointerUp}
          onClickCapture={onClickCapture}
        >
          {films.map((f, i) => {
            const d = offsetFrom(i, active, n);
            const isActive = d === 0;
            const pos = Math.abs(d) > 1 ? (d > 0 ? 'out-r' : 'out-l') : String(d);
            const stepsAhead = (i - active + n) % n;
            const frozen = paused && heldId === f.id;
            // While paused, keep only the frozen picture; load nothing new.
            // Before the slider is first reached, only the film in front loads.
            const reached = inView || seen.current;
            const wantedPlayer = isActive || (reached && (
              (stepsAhead > 0 && stepsAhead <= aheadFor()) || i === last || i === intent
            ));
            const hasPlayer = !f.external && loadPlayers && (paused ? isActive && frozen : open ? isActive : wantedPlayer);
            return (
              <div
                key={f.id}
                className="fs__slide"
                data-pos={pos}
                role="group"
                aria-roledescription="slide"
                aria-label={`${i + 1} of ${n}: ${f.title}`}
                aria-hidden={!isActive}
              >
                <div className={`fs__media${isActive && !paused && !calm ? ' fs__media--drift' : ''}`}>
                  {/* Only the three cards that can be seen, and not before they
                      are needed: all seven together are over a megabyte. */}
                  {Math.abs(d) <= 1 && (engaged || inView || seen.current) && (
                    <img src={coverOf(f)} alt="" width="1280" height="720" decoding="async" draggable="false" />
                  )}
                  {/* Until the video is ready, frames from inside the film cut from
                      one to the next, so the slide is moving from the first moment. */}
                  {isActive && engaged && !paused && !calm && liveId !== f.id && (
                    <div className="fs__montage" aria-hidden="true">
                      {stills(f).map((src) => (
                        <img key={src} src={src} alt="" decoding="async" draggable="false" />
                      ))}
                    </div>
                  )}
                  {hasPlayer && <Preview film={f} play={isActive} frozen={frozen} onLive={setLiveId} />}
                  {/* Mouse and touch shortcut for the red button below, which
                      is the control keyboard and screen readers use. */}
                  {isActive && (f.external ? (
                    <a className="fs__play" href={watchUrl(f)} target="_blank" rel="noopener noreferrer" tabIndex={-1} aria-hidden="true" draggable="false">
                      <PlayMark />
                    </a>
                  ) : (
                    <button type="button" className="fs__play" onClick={() => setOpen(true)} tabIndex={-1} aria-hidden="true">
                      <PlayMark />
                    </button>
                  ))}
                </div>

                {isActive ? (
                  <div className="fs__over">
                    <div className="fs__text">
                      <h3 className="fs__title">{f.title}</h3>
                      <p className="fs__meta">{f.area}</p>
                    </div>
                    <div className="fs__actions">
                      {f.external ? (
                        <a className="fs__btn fs__btn--red" href={watchUrl(f)} target="_blank" rel="noopener noreferrer">
                          Watch on YouTube<span className="sr-only">: {f.title} (opens in a new tab)</span>
                        </a>
                      ) : (
                        <button type="button" className="fs__btn fs__btn--red" onClick={() => setOpen(true)}>
                          Watch with sound<span className="sr-only">: {f.title}</span>
                        </button>
                      )}
                      <Link className="fs__btn" to={f.to}>
                        {f.cta}<span className="sr-only">: {f.title}</span>
                      </Link>
                    </div>
                  </div>
                ) : (
                  Math.abs(d) === 1 && (
                    <button type="button" className="fs__pick" onClick={() => go(i)} tabIndex={-1}>
                      <span className="sr-only">Show {f.title}</span>
                    </button>
                  )
                )}
              </div>
            );
          })}
        </div>

        <button type="button" className="fs__arrow fs__arrow--prev" onClick={() => go(active - 1)} onPointerEnter={() => setIntent((active - 1 + n) % n)} aria-label="Previous film">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M20 12H4M11 5l-7 7 7 7" /></svg>
        </button>
        <button type="button" className="fs__arrow fs__arrow--next" onClick={() => go(active + 1)} onPointerEnter={() => setIntent((active + 1) % n)} aria-label="Next film">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M4 12h16M13 5l7 7-7 7" /></svg>
        </button>
      </div>

      <div className="fs__bar">
        <button type="button" className="fs__pause" onClick={togglePause} aria-label={paused ? 'Play slider' : 'Pause slider'}>
          {paused ? (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4v16l13-8z" /></svg>
          ) : (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 5h4v14H6zM14 5h4v14h-4z" /></svg>
          )}
        </button>
        <ol className="fs__index" ref={indexRef} aria-label="Choose a film">
          {films.map((f, i) => (
            <li key={f.id}>
              <button
                type="button"
                className="fs__tab"
                onClick={() => go(i)}
                onPointerEnter={() => setIntent(i)}
                onFocus={() => setIntent(i)}
                aria-current={i === active ? 'true' : undefined}
              >
                <span className="fs__track" aria-hidden="true">
                  {i === active && (
                    <span
                      key={active}
                      className="fs__fill"
                      style={{ animationDuration: `${SECONDS}s`, animationPlayState: advancing ? 'running' : 'paused' }}
                      onAnimationEnd={() => go(active + 1)}
                    />
                  )}
                </span>
                <span className="fs__tab-name">{f.short}</span>
              </button>
            </li>
          ))}
        </ol>
      </div>

      {/* Announced only when the visitor is in control, never on auto-advance. */}
      <p className="sr-only" aria-live={advancing ? 'off' : 'polite'}>
        Film {active + 1} of {n}: {current.title}
      </p>

      {/* It shows the slider's current film, so closing returns to the one just watched. */}
      {open && <FilmTheatre films={PLAYABLE} index={PLAYABLE.indexOf(current)} onIndex={theatreGo} onClose={closeTheatre} coverOf={coverOf} />}
    </section>
  );
}
