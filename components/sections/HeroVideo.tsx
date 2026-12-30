"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";

interface HeroVideoProps {
  /** Video URLs, played one after another. A single video simply loops. */
  sources: string[];
}

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

function subscribeReducedMotion(onChange: () => void): () => void {
  const query = window.matchMedia(REDUCED_MOTION_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}
const motionAllowedSnapshot = () => !window.matchMedia(REDUCED_MOTION_QUERY).matches;
/** Server render and hydration: don't autoplay until the client knows the preference. */
const serverSnapshot = () => false;

/** First frame of the parish intro video, painted at once while the (large) video is still loading. */
function posterOf(src: string): string | undefined {
  return src.includes("katedrala_intro") ? "/images/katedrala-intro-poster.jpg" : undefined;
}

/**
 * Full-bleed hero video — the whole hero background, no photos.
 *
 * - Muted + playsInline, so every browser (iOS included) allows autoplay.
 * - `#t=0.001` makes Safari paint the first frame even before playback starts,
 *   so the hero is never an empty box (reduced motion, autoplay refused, slow network).
 * - Paused while the tab is hidden or the hero is scrolled out of view.
 * - prefers-reduced-motion: stays on the first frame.
 */
export function HeroVideo({ sources }: HeroVideoProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [index, setIndex] = useState(0);
  const [visible, setVisible] = useState(true);
  const motionAllowed = useSyncExternalStore(
    subscribeReducedMotion,
    motionAllowedSnapshot,
    serverSnapshot,
  );
  const single = sources.length === 1;
  const src = sources[index % sources.length];

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    let onScreen = true;
    const update = () => setVisible(onScreen && document.visibilityState === "visible");
    const observer = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      update();
    });
    observer.observe(root);
    document.addEventListener("visibilitychange", update);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (!motionAllowed || !visible) {
      video.pause();
      return;
    }
    // Autoplay refused (e.g. iOS Low Power Mode) — the first frame stays visible.
    video.play().catch(() => {});
  }, [motionAllowed, visible, src]);

  return (
    <div ref={rootRef} className="absolute inset-0 overflow-hidden bg-navy">
      <video
        ref={(element) => {
          videoRef.current = element;
          if (element) {
            element.muted = true;
            element.defaultMuted = true;
          }
        }}
        key={src}
        src={`${src}#t=0.001`}
        poster={posterOf(src)}
        muted
        playsInline
        loop={single}
        preload="auto"
        disablePictureInPicture
        disableRemotePlayback
        aria-hidden
        tabIndex={-1}
        onEnded={() => setIndex((current) => (current + 1) % sources.length)}
        className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
      />
    </div>
  );
}

export default HeroVideo;
