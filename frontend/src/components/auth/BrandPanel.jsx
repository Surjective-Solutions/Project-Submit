'use client';

import { useEffect, useRef, useState } from 'react';
import { BookOpen, Trophy, Video } from 'lucide-react';

import styles from './studentLogin.module.css';

// The transparent brand animation (public/videos/). The still globe is shown first, and the video fades in over it
// as soon as it can play. Where the video can't be used, the globe simply stays.
const VIDEO_WEBM = '/videos/SyZyGy_Online_Mahagedara_transparent.webm';
const GLOBE = '/images/brand-globe.svg';

// The video is a WebM with a transparent background. Safari and every browser on iPhone/iPad can play WebM but
// drop the transparency (it would show as a black box on the panel), so they get the still globe instead.
function canUseTransparentVideo() {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const onIos = /iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const safari = /Safari/.test(ua) && !/Chrome|Chromium|Edg|OPR|Android/.test(ua);
  if (onIos || safari) return false;
  const probe = document.createElement('video');
  return typeof probe.canPlayType === 'function' && probe.canPlayType('video/webm; codecs="vp9"') !== '';
}

// Worked out from the index alone, so the server and the browser agree and React has nothing to complain about.
const rand = (n) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
};
const round = (value, places = 2) => Number(value.toFixed(places));

const STARS = Array.from({ length: 44 }, (_, i) => ({
  left: round(rand(i + 1) * 100),
  top: round(rand(i + 101) * 100),
  size: round(1 + rand(i + 201) * 2.4),
  duration: round(3 + rand(i + 301) * 4),
  delay: round(-rand(i + 401) * 7),
  warm: rand(i + 501) > 0.86,
}));

const WORDS = ['together.', 'higher.', 'faster.', 'farther.', 'together.']; // last one repeats the first so the loop is seamless

const HIGHLIGHTS = [
  { icon: Video, badge: styles.badgeSky, text: 'Live & recorded classes' },
  { icon: BookOpen, badge: styles.badgeYellow, text: 'Tutes & past papers' },
  { icon: Trophy, badge: styles.badgeRed, text: 'Marks & rankings' },
];

export default function BrandPanel() {
  const videoRef = useRef(null);
  const [useVideo, setUseVideo] = useState(false);
  const [videoReady, setVideoReady] = useState(false);

  // decided in the browser, after the first paint, so the server and the first render always agree
  useEffect(() => {
    setUseVideo(canUseTransparentVideo());
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = true; // React doesn't always set the muted attribute, and autoplay needs it
    if (video.readyState >= 2) setVideoReady(true);
    const play = video.play?.();
    if (play && typeof play.catch === 'function') play.catch(() => {});
  }, [useVideo]);

  return (
    <section className={styles.brand} aria-label="Syzygy Online">
      <div className={`${styles.orb} ${styles.orbA}`} aria-hidden="true" />
      <div className={`${styles.orb} ${styles.orbB}`} aria-hidden="true" />
      <div className={`${styles.orb} ${styles.orbC}`} aria-hidden="true" />

      <div className={styles.stars} aria-hidden="true">
        {STARS.map((star, i) => (
          <span
            key={i}
            className={`${styles.star} ${star.warm ? styles.starWarm : ''}`}
            style={{
              left: `${star.left}%`,
              top: `${star.top}%`,
              width: `${star.size}px`,
              height: `${star.size}px`,
              '--dur': `${star.duration}s`,
              '--delay': `${star.delay}s`,
            }}
          />
        ))}
      </div>

      <div className={styles.orbit} aria-hidden="true">
        <div className={`${styles.ring} ${styles.ring1}`}>
          <span className={`${styles.sat} ${styles.satSky}`} />
        </div>
        <div className={`${styles.ring} ${styles.ring2}`}>
          <span className={`${styles.sat} ${styles.satYellow}`} />
        </div>
        <div className={`${styles.ring} ${styles.ring3}`}>
          <span className={`${styles.sat} ${styles.satRed}`} />
        </div>
        <span className={styles.core} />
      </div>

      <div className={styles.brandBody}>
        <div className={`${styles.logoWrap} ${styles.rise}`} style={{ '--d': 0 }} aria-hidden="true">
          <img
            src={GLOBE}
            alt=""
            className={`${styles.logoGlobe} ${videoReady ? styles.logoGlobeHidden : ''}`}
            draggable={false}
          />
          {useVideo && (
            <video
              ref={videoRef}
              className={`${styles.logoVideo} ${videoReady ? styles.logoVideoReady : ''}`}
              autoPlay
              muted
              loop
              playsInline
              preload="auto"
              tabIndex={-1}
              onCanPlay={() => setVideoReady(true)}
            >
              <source src={VIDEO_WEBM} type="video/webm" />
            </video>
          )}
        </div>

        <h1 className={`${styles.display} ${styles.headline} ${styles.rise}`} style={{ '--d': 120 }}>
          Learn together.
          <br />
          Rise{' '}
          <span className={styles.word} aria-hidden="true">
            <span className={styles.wordList}>
              {WORDS.map((word, i) => (
                <span key={i}>{word}</span>
              ))}
            </span>
          </span>
          <span className={styles.srOnly}>higher.</span>
        </h1>

        <svg className={`${styles.stroke} ${styles.rise}`} style={{ '--d': 220 }} viewBox="0 0 300 24" aria-hidden="true">
          <path className={styles.strokePath} d="M4 15 C 52 4, 104 22, 160 11 S 262 6, 296 13" />
        </svg>

        <p className={`${styles.lead} ${styles.rise}`} style={{ '--d': 320 }}>
          Your classes, recordings, papers and results — all in one place, wherever you are in Sri Lanka.
        </p>

        <div className={styles.highlights}>
          {HIGHLIGHTS.map(({ icon: Icon, badge, text }, i) => (
            <div key={text} className={`${styles.highlight} ${styles.rise}`} style={{ '--d': 440 + i * 110 }}>
              <span className={`${styles.badge} ${badge}`}>
                <Icon size={20} aria-hidden="true" />
              </span>
              <p className={styles.highlightText}>{text}</p>
            </div>
          ))}
        </div>
      </div>

      <p className={styles.brandFooter}>© {new Date().getFullYear()} Surjective Solutions</p>
    </section>
  );
}
