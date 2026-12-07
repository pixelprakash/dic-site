import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import '../styles/FilmTheatre.css';

// The full film, with sound, filling as much of the screen as the picture
// allows. Previous and Next move through all the films without closing, and
// when one ends the next begins; after the last it starts again from the first,
// so it can run unattended on a screen at an exhibition stall. While it runs,
// the screen is kept awake, and with nobody using it the controls and pointer
// fade away; any movement, tap or key brings them back. One YouTube player is used
// throughout: after the first film it is simply told which to play next, which
// is quicker than loading a new one and keeps the sound on.
//
// A film with sound can sit stopped at 0:00: the browser may refuse to start it
// by itself, or the computer may have no working audio output. If it hasn't
// moved shortly after opening, the player is reloaded without sound (which
// always works) and a "Turn sound on" button appears. That is remembered, so
// later films start straight away without sound instead of waiting again.
const ORIGIN = 'https://www.youtube-nocookie.com';
const WAIT_MS = 6000; // if it still hasn't started, show YouTube's own controls
const STUCK_MS = 3000; // not moving by now: start it without sound
const LOADING_MS = 2000; // extra time for one that is still loading
const IDLE_MS = 3000; // controls fade after this long untouched
let soundFailed = false; // for the rest of this visit

// `from`: some films are only about the Centre from a later point on.
const embed = (film, silent) =>
  `${ORIGIN}/embed/${film.id}?autoplay=1&rel=0&playsinline=1&enablejsapi=1${silent ? '&mute=1' : ''}${film.from ? `&start=${film.from}` : ''}`;

export default function FilmTheatre({ films, index, onIndex, onClose, coverOf }) {
  const film = films[index];
  const n = films.length;
  const dialogRef = useRef(null);
  const frameRef = useRef(null);
  const ready = useRef(false); // the player is answering and can be told what to play
  // what the iframe was opened with
  const [source, setSource] = useState({ film, silent: soundFailed });
  const [covered, setCovered] = useState(true); // poster shown until the film moves
  const [muted, setMuted] = useState(soundFailed);
  const [soundTry, setSoundTry] = useState(0); // counts presses of "Turn sound on"
  const moved = useRef(false); // the current film's clock has advanced
  const state = useRef(undefined); // the player's own state: 1 playing, 3 loading
  const heardMute = useRef(false);
  const clock = useRef(0); // the film's position, in seconds
  const shown = useRef(film.id);
  const at = useRef(index);
  at.current = index;
  const [idle, setIdle] = useState(false);
  const [full, setFull] = useState(false);
  const canFull = typeof document !== 'undefined' && document.fullscreenEnabled;

  const send = useCallback((message) => {
    frameRef.current?.contentWindow?.postMessage(JSON.stringify(message), ORIGIN);
  }, []);
  const command = useCallback((func, ...args) => send({ event: 'command', func, args }), [send]);

  useEffect(() => {
    const d = dialogRef.current;
    if (!d.open) d.showModal();
    d.focus(); // not the first link: that drew a focus ring on opening
    const before = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    return () => { document.documentElement.style.overflow = before; };
  }, []);

  // Hear the player: uncover it once it plays, move on when a film ends.
  useEffect(() => {
    let heard = false;
    let tries = 0;
    const onMessage = (e) => {
      if (e.source !== frameRef.current?.contentWindow || typeof e.data !== 'string') return;
      let data;
      try { data = JSON.parse(e.data); } catch { return; }
      heard = true;
      ready.current = true;
      const now = data.event === 'onStateChange' ? data.info : data.info?.playerState;
      // The end arrives either as an event or as a status update, so it is
      // noticed by the change itself, and only for a film that actually ran.
      const ended = now === 0 && state.current !== 0 && moved.current;
      if (now !== undefined) state.current = now;
      // Hide the button if sound comes back through YouTube's own controls. A
      // "not muted" report from before our mute took effect is ignored.
      if (data.info?.muted === true) {
        heardMute.current = true;
        setMuted(true);
      } else if (data.info?.muted === false && heardMute.current) {
        heardMute.current = false;
        setMuted(false);
      }
      const time = data.info?.currentTime;
      if (typeof time === 'number') clock.current = time;
      if (typeof time === 'number' && time > (films[at.current].from || 0) + 0.4) {
        moved.current = true;
        setCovered(false);
      }
      if (ended) {
        moved.current = false;
        onIndex(at.current + 1); // after the last, the first again
      }
    };
    window.addEventListener('message', onMessage);
    const ask = window.setInterval(() => {
      tries += 1;
      if (heard || tries > 60) window.clearInterval(ask);
      else send({ event: 'listening', id: 'theatre' });
    }, 200);
    return () => {
      window.removeEventListener('message', onMessage);
      window.clearInterval(ask);
    };
  }, [films, n, onIndex, send, source]);

  // Stopped at the start: reload it without sound. Checked for each new film,
  // and again after "Turn sound on" in case that stalls it.
  useEffect(() => {
    moved.current = false;
    let timer = 0;
    const silence = () => {
      soundFailed = true;
      ready.current = false;
      state.current = undefined;
      setSource({ film: films[at.current], silent: true });
      setMuted(true);
    };
    // already playing without sound: nothing to rescue
    if (soundFailed && !soundTry) return undefined;
    const from = clock.current;
    timer = window.setTimeout(() => {
      if (moved.current && clock.current > from) return;
      if (state.current === 3) {
        timer = window.setTimeout(() => {
          if (!moved.current || clock.current <= from) silence();
        }, LOADING_MS);
      } else silence();
    }, STUCK_MS);
    return () => window.clearTimeout(timer);
  }, [film.id, films, soundTry]);

  const soundOn = () => {
    soundFailed = false;
    heardMute.current = false;
    command('unMute');
    command('setVolume', 100);
    command('playVideo');
    setMuted(false);
    setSoundTry((t) => t + 1);
  };

  useEffect(() => {
    if (shown.current === film.id) return;
    shown.current = film.id;
    clock.current = 0;
    setSoundTry(0);
    setCovered(true);
    heardMute.current = false;
    if (ready.current) {
      send({ event: 'command', func: 'loadVideoById', args: [{ videoId: film.id, startSeconds: film.from || 0 }] });
    } else setSource({ film, silent: false });
  }, [film, send]);

  useEffect(() => {
    if (!covered) return undefined;
    const t = window.setTimeout(() => setCovered(false), WAIT_MS);
    return () => window.clearTimeout(t);
  }, [covered, film.id]);

  // Keep the screen from dimming or locking while films play.
  useEffect(() => {
    if (!navigator.wakeLock) return undefined;
    let lock = null;
    let gone = false;
    const take = () => {
      if (document.visibilityState !== 'visible') return;
      navigator.wakeLock.request('screen').then((l) => {
        if (gone) l.release();
        else lock = l;
      }).catch(() => {});
    };
    take();
    document.addEventListener('visibilitychange', take);
    return () => {
      gone = true;
      document.removeEventListener('visibilitychange', take);
      lock?.release().catch(() => {});
    };
  }, []);

  // Controls fade once the film is running and nobody has moved for a while.
  // Movement over the picture itself goes to YouTube's frame, not to this page,
  // so while faded a clear layer over everything catches the first movement.
  const wake = useCallback(() => setIdle(false), []);
  useEffect(() => {
    if (idle || covered) return undefined;
    const d = dialogRef.current;
    let t = window.setTimeout(() => setIdle(true), IDLE_MS);
    const again = () => {
      window.clearTimeout(t);
      t = window.setTimeout(() => setIdle(true), IDLE_MS);
    };
    const events = ['pointermove', 'pointerdown', 'keydown', 'focusin'];
    events.forEach((e) => d.addEventListener(e, again));
    return () => {
      window.clearTimeout(t);
      events.forEach((e) => d.removeEventListener(e, again));
    };
  }, [idle, covered, film.id]);

  useEffect(() => {
    const onChange = () => setFull(document.fullscreenElement === dialogRef.current);
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);
  const toggleFull = () => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else dialogRef.current.requestFullscreen?.().catch(() => {});
  };

  const close = () => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    dialogRef.current.close();
  };
  const prev = films[(index - 1 + n) % n];
  const next = films[(index + 1) % n];

  const onKeyDown = (e) => {
    setIdle(false);
    if (e.key === 'ArrowRight') { e.preventDefault(); onIndex(index + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); onIndex(index - 1); }
    e.stopPropagation(); // the slider underneath has its own arrow keys
  };

  return (
    <dialog
      ref={dialogRef}
      className={`fs__dialog${idle ? ' is-idle' : ''}`}
      tabIndex={-1}
      aria-label={`Film: ${film.title}`}
      onClose={onClose}
      onKeyDown={onKeyDown}
    >
      <div className="theatre__bar">
        <p className="theatre__title" aria-live="polite">
          {film.title}
          <span>Film {index + 1} of {n}</span>
        </p>
        <Link className="theatre__link" to={film.to} onClick={close}>
          {film.cta} <span aria-hidden="true">&rarr;</span>
        </Link>
        {canFull && (
          <button type="button" className="theatre__full" onClick={toggleFull}>
            {full ? 'Exit full screen' : 'Full screen'}
          </button>
        )}
        <button type="button" className="theatre__close" onClick={close}>Close</button>
      </div>

      {/* clicking the black around the picture also closes */}
      <div className="theatre__stage" onClick={(e) => { if (e.target === e.currentTarget) close(); }}>
        <div className="theatre__screen">
          <iframe
            key={`${source.film.id}${source.silent ? '-silent' : ''}`}
            ref={frameRef}
            src={embed(source.film, source.silent)}
            title={film.title}
            allow="accelerometer; autoplay; encrypted-media; fullscreen; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
            onLoad={() => send({ event: 'listening', id: 'theatre' })}
          />
          {covered && (
            <div className="theatre__poster" aria-hidden="true">
              <img src={coverOf(film)} alt="" />
              <span className="theatre__spinner" />
            </div>
          )}
        </div>
      </div>

      <div className="theatre__nav">
        <button type="button" onClick={() => onIndex(index - 1)}>
          <span aria-hidden="true">&larr;</span>
          <span className="sr-only">Previous film: </span>
          <span className="theatre__name">{prev.title}</span>
        </button>
        {/* with the other controls, never over the picture */}
        {muted && (
          <button type="button" className="theatre__sound" onClick={soundOn}>
            Turn sound on
          </button>
        )}
        <button type="button" onClick={() => onIndex(index + 1)}>
          <span className="sr-only">Next film: </span>
          <span className="theatre__name">{next.title}</span>
          <span aria-hidden="true">&rarr;</span>
        </button>
      </div>

      {idle && (
        <div className="theatre__wake" aria-hidden="true" onPointerMove={wake} onPointerDown={wake} />
      )}
    </dialog>
  );
}
