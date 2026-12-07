'use client';

import { useEffect, useRef, useState } from 'react';
import { Play } from 'lucide-react';
import { SalifContactShadow, SalifDust } from '@/components/SalifVinylAtmosphere';

/**
 * Chromium plays the VP9 alpha WebM. Every iPhone and iPad browser, including
 * Instagram's, and desktop Safari need the HEVC alpha movie. Instagram's user
 * agent includes iPhone and not "Safari".
 */
function vinylSource(basePath: string) {
  const ua = navigator.userAgent;
  const iOS = /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const safari = /Safari/.test(ua) && !/Chrome|Chromium|Edg|OPR|CriOS|FxiOS|EdgiOS/.test(ua);
  return iOS || safari
    ? `${basePath}/salif-vinyl-alpha-hevc.mov?v=2`
    : `${basePath}/salif-vinyl-alpha.webm`;
}

/** Place inside a position:relative, full-width hero with overflow:hidden. */
export default function SalifVinylVideo({ basePath = '/media/salif' }: { basePath?: string }) {
  const ref = useRef<HTMLVideoElement | null>(null);
  const [src, setSrc] = useState<string | null>(null);
  const [reduce, setReduce] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [blocked, setBlocked] = useState(false);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) setReduce(true);
    else setSrc(vinylSource(basePath));
  }, [basePath]);

  const play = () => {
    const video = ref.current;
    if (!video || !video.paused || video.ended) return;
    video.muted = true;
    video.play().then(() => setBlocked(false)).catch((err: unknown) => {
      if (err instanceof DOMException && err.name === 'NotAllowedError') setBlocked(true);
    });
  };

  return (
    <div className={reduce ? 'salif-vinyl is-settled' : playing ? 'salif-vinyl is-playing' : 'salif-vinyl'}>
      <SalifContactShadow />
      <img
        className={reduce ? 'salif-vinyl-end' : 'salif-vinyl-start'}
        src={`${basePath}/${reduce ? 'salif-end.png' : 'salif-start.png'}`}
        alt=""
        width={1600}
        height={720}
        fetchPriority="high"
        decoding="sync"
      />
      {src && (
        <video
          ref={ref}
          src={src}
          muted
          playsInline
          autoPlay
          preload="auto"
          onCanPlay={play}
          onPlaying={() => {
            setPlaying(true);
            setBlocked(false);
          }}
        />
      )}
      {blocked && !playing && (
        <button type="button" className="salif-vinyl-play" onClick={play} aria-label="Play the vinyl animation">
          <Play size={22} aria-hidden="true" />
        </button>
      )}
      <SalifDust videoRef={ref} active={playing} />
    </div>
  );
}
