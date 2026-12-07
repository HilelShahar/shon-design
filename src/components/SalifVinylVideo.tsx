'use client';

import { useEffect, useRef, useState } from 'react';
import { Play } from 'lucide-react';
import { SalifContactShadow, SalifDust } from '@/components/SalifVinylAtmosphere';

/**
 * Alpha WebM plays in Chromium. Every iOS browser, including Instagram's
 * in-app WebKit, needs the HEVC movie instead. Instagram's user agent does
 * not contain "Safari", so the iPhone check has to stand on its own.
 */
function needsHevc() {
  const ua = navigator.userAgent;
  const iOS = /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const safari = /Safari/.test(ua) && !/Chrome|Chromium|Edg|OPR|CriOS|FxiOS|EdgiOS/.test(ua);
  return iOS || safari;
}

/** Place inside a position:relative, full-width hero with overflow:hidden. */
export default function SalifVinylVideo({
  basePath = '/media/salif',
  hevcAlphaSrc = `${basePath}/salif-vinyl-alpha-hevc.mov`,
}: {
  basePath?: string;
  /** HEVC-with-alpha twin of the WebM, for Safari and every iOS browser. A normal MP4 would lose the alpha. */
  hevcAlphaSrc?: string;
}) {
  const ref = useRef<HTMLVideoElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [finished, setFinished] = useState(false);
  const [blocked, setBlocked] = useState(false);

  useEffect(() => {
    const video = ref.current;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const stop = () => {
      if (!motion.matches) return;
      video?.pause();
      setFinished(true);
    };
    motion.addEventListener('change', stop);
    if (motion.matches || !video) {
      if (motion.matches) setFinished(true);
      return () => motion.removeEventListener('change', stop);
    }

    // One source, chosen before playback. A WebM address on iOS fires an
    // error and used to settle the cover before the HEVC file could start.
    const src = needsHevc() ? hevcAlphaSrc : `${basePath}/salif-vinyl-alpha.webm`;
    video.muted = true;
    video.defaultMuted = true;
    video.playsInline = true;
    video.setAttribute('playsinline', '');
    video.setAttribute('webkit-playsinline', '');
    video.preload = 'auto';
    if (video.getAttribute('src') !== src) video.src = src;

    let stopped = false;
    const tryPlay = () => {
      if (stopped || video.ended) return;
      video.play().then(() => {
        if (!stopped) setBlocked(false);
      }).catch((err: unknown) => {
        if (stopped) return;
        // A second play() call, or the source arriving, aborts the first one.
        const name = err && typeof err === 'object' && 'name' in err ? String((err as { name: string }).name) : '';
        if (name === 'AbortError') return;
        setBlocked(true);
      });
    };
    const onPlaying = () => {
      setPlaying(true);
      setBlocked(false);
    };
    const onEnded = () => setFinished(true);
    const onError = () => setFinished(true);

    video.addEventListener('playing', onPlaying);
    video.addEventListener('ended', onEnded);
    video.addEventListener('error', onError);
    video.addEventListener('canplay', tryPlay);
    tryPlay();

    return () => {
      stopped = true;
      motion.removeEventListener('change', stop);
      video.removeEventListener('playing', onPlaying);
      video.removeEventListener('ended', onEnded);
      video.removeEventListener('error', onError);
      video.removeEventListener('canplay', tryPlay);
    };
  }, [basePath, hevcAlphaSrc]);

  const start = () => {
    const video = ref.current;
    if (!video || finished) return;
    video.muted = true;
    if (video.currentTime > 0 && video.paused && !video.ended) video.currentTime = 0;
    video.play().then(() => setBlocked(false)).catch(() => setBlocked(true));
  };

  const className = finished
    ? 'salif-vinyl is-settled'
    : playing
      ? 'salif-vinyl is-playing'
      : 'salif-vinyl';

  return (
    <div className={className}>
      <SalifContactShadow />
      <img
        className="salif-vinyl-start"
        src={`${basePath}/salif-start.png`}
        alt=""
        width={1600}
        height={720}
        fetchPriority="high"
        decoding="sync"
        style={{
          display: 'block', width: '100%', height: '100%',
          visibility: playing && !finished ? 'hidden' : undefined,
        }}
      />
      <img
        className="salif-vinyl-end"
        src={`${basePath}/salif-end.png`}
        alt=""
        width={1600}
        height={720}
        fetchPriority="low"
        decoding="async"
      />
      {!finished && (
        <video
          ref={ref}
          muted
          playsInline
          preload="auto"
          poster={`${basePath}/salif-start.png`}
          style={{
            position: 'absolute', inset: 0, width: '100%', height: '100%',
            objectFit: 'contain',
          }}
        />
      )}
      {blocked && !finished && (
        <button type="button" className="salif-vinyl-play" onClick={start} aria-label="Play the vinyl animation">
          <Play size={22} aria-hidden="true" />
        </button>
      )}
      <SalifDust videoRef={ref} active={playing && !finished} />
    </div>
  );
}
