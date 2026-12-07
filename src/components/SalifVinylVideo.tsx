'use client';

import { useEffect, useRef, useState } from 'react';
import { Play } from 'lucide-react';
import { SalifContactShadow, SalifDust } from '@/components/SalifVinylAtmosphere';

const START = 'salif-start.png';
const END = 'salif-end.png';

/**
 * Chromium plays the VP9 alpha WebM. iPhone, iPad, and desktop Safari need the
 * HEVC movie. Instagram's user agent includes iPhone and not "Safari".
 */
function sourceForThisBrowser(basePath: string) {
  const ua = navigator.userAgent;
  const iOS = /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const safari = /Safari/.test(ua) && !/Chrome|Chromium|Edg|OPR|CriOS|FxiOS|EdgiOS/.test(ua);
  const file = iOS || safari ? 'salif-vinyl-alpha-hevc.mov' : 'salif-vinyl-alpha.webm';
  return `${basePath}/${file}`;
}

/** Place inside a position:relative, full-width hero with overflow:hidden. */
export default function SalifVinylVideo({ basePath = '/media/salif' }: { basePath?: string }) {
  const ref = useRef<HTMLVideoElement | null>(null);
  const [src, setSrc] = useState<string | null>(null);
  const [reduce, setReduce] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [blocked, setBlocked] = useState(false);

  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const apply = () => {
      const reduced = motion.matches;
      setReduce(reduced);
      setSrc(reduced ? null : sourceForThisBrowser(basePath));
      setPlaying(false);
      setBlocked(false);
    };
    apply();
    motion.addEventListener('change', apply);
    return () => motion.removeEventListener('change', apply);
  }, [basePath]);

  useEffect(() => {
    const video = ref.current;
    if (!video || !src) return;
    video.muted = true;
    video.defaultMuted = true;
    video.playsInline = true;
    video.setAttribute('playsinline', '');
    video.setAttribute('webkit-playsinline', '');

    let cancelled = false;
    const attempt = () => {
      if (cancelled || !video.paused || video.ended) return;
      video.play().then(() => {
        if (!cancelled) setBlocked(false);
      }).catch((err: unknown) => {
        if (cancelled) return;
        const name = err && typeof err === 'object' && 'name' in err ? String((err as { name: string }).name) : '';
        if (name === 'AbortError') return;
        if (name === 'NotAllowedError') setBlocked(true);
      });
    };

    if (video.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA) attempt();
    else video.addEventListener('canplay', attempt, { once: true });
    return () => {
      cancelled = true;
      video.removeEventListener('canplay', attempt);
    };
  }, [src]);

  const start = () => {
    const video = ref.current;
    if (!video) return;
    video.muted = true;
    const pending = video.play();
    if (pending) pending.then(() => setBlocked(false)).catch(() => setBlocked(true));
  };

  const frame = `${basePath}/${reduce ? END : START}`;

  return (
    <div className={reduce ? 'salif-vinyl is-settled' : playing ? 'salif-vinyl is-playing' : 'salif-vinyl'}>
      <SalifContactShadow />
      <img
        className={reduce ? 'salif-vinyl-end' : 'salif-vinyl-start'}
        src={frame}
        alt=""
        width={1600}
        height={720}
        fetchPriority="high"
        decoding="sync"
      />
      {src && (
        <video
          ref={ref}
          key={src}
          src={src}
          muted
          playsInline
          autoPlay
          preload="auto"
          poster={`${basePath}/${START}`}
          onPlaying={() => {
            setPlaying(true);
            setBlocked(false);
          }}
        />
      )}
      {blocked && !playing && (
        <button type="button" className="salif-vinyl-play" onClick={start} aria-label="Play the vinyl animation">
          <Play size={22} aria-hidden="true" />
        </button>
      )}
      <SalifDust videoRef={ref} active={playing && !reduce} />
    </div>
  );
}
