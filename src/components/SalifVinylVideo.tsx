'use client';

import { useEffect, useRef, useState } from 'react';
import { SalifContactShadow, SalifDust } from '@/components/SalifVinylAtmosphere';

/** Place inside a position:relative, full-width hero with overflow:hidden. */
export default function SalifVinylVideo({
  basePath = '/media/salif',
  hevcAlphaSrc = `${basePath}/salif-vinyl-alpha-hevc.mov`,
}: {
  basePath?: string;
  /** HEVC-with-alpha twin of the WebM, for Safari and every iOS browser. A normal MP4 would lose the alpha. */
  hevcAlphaSrc?: string;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    const video = ref.current;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const stop = () => {
      if (!motion.matches) return;
      video?.pause();
      setFinished(true);
    };
    motion.addEventListener('change', stop);
    if (motion.matches) {
      if (video) {
        video.pause();
        video.removeAttribute('src');
        video.load();
      }
      setFinished(true);
      return () => motion.removeEventListener('change', stop);
    }
    // The document points at the WebM so the scanner starts it with the hero.
    // Safari and iOS cannot show that alpha, so they switch to HEVC before playback.
    const appleMobile = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const safari = /Safari/.test(navigator.userAgent) && !/Chrome|Chromium|Edg|OPR/.test(navigator.userAgent);
    const hevc = Boolean(video?.canPlayType('video/mp4; codecs="hvc1"'));
    if (video && (appleMobile || safari) && hevc) video.src = hevcAlphaSrc;
    const node = video as (HTMLVideoElement & { __salifHold?: () => void }) | null;
    const hold = node?.__salifHold;
    if (node && hold) {
      node.removeEventListener('playing', hold);
      node.removeEventListener('timeupdate', hold);
    }
    const kick = () => {
      video?.play().catch(() => undefined);
    };
    video?.addEventListener('canplay', kick);
    kick();
    return () => {
      motion.removeEventListener('change', stop);
      video?.removeEventListener('canplay', kick);
    };
  }, [hevcAlphaSrc]);

  return (
    <div className={finished ? 'salif-vinyl is-settled' : playing ? 'salif-vinyl is-playing' : 'salif-vinyl'} aria-hidden="true">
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
        <>
          <video
            ref={ref}
            autoPlay
            muted
            playsInline
            preload="auto"
            poster={`${basePath}/salif-start.png`}
            onPlaying={() => setPlaying(true)}
            onEnded={() => setFinished(true)}
            onError={() => setFinished(true)}
            style={{
              position: 'absolute', inset: 0, width: '100%', height: '100%',
              objectFit: 'contain',
            }}
            {...{ fetchPriority: 'high' as const }}
            src={`${basePath}/salif-vinyl-alpha.webm`}
          />
          <script
            dangerouslySetInnerHTML={{
              __html: `(function(){var v=document.currentScript.previousElementSibling;if(!v||v.tagName!=="VIDEO")return;if(matchMedia("(prefers-reduced-motion: reduce)").matches){v.pause();v.removeAttribute("src");v.load();return}var hold=function(){if(v.currentTime>0)v.currentTime=0;v.pause()};v.__salifHold=hold;v.addEventListener("playing",hold);v.addEventListener("timeupdate",hold)})();`,
            }}
          />
        </>
      )}
      <SalifDust videoRef={ref} active={playing && !finished} />
    </div>
  );
}
