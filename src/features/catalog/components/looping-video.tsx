"use client";

import { useEffect, useRef } from "react";

// A muted looping film that loads only near the viewport (ADR-0005): `autoplay` would fetch it at
// once, whatever `preload` says. The server renders the video without a source; once it comes
// within 200 px of the viewport it gets its source and plays, and it pauses when it leaves.
// Hidden (reduced motion) it never comes into view, so nothing is downloaded.

export type LoopingVideoProps = { src: string; className?: string };

export function LoopingVideo({ src, className }: LoopingVideoProps) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current!;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return video.pause();
        if (!video.getAttribute("src")) video.src = src;
        video.play().catch(() => {});
      },
      { rootMargin: "200px 0px" },
    );
    observer.observe(video);
    return () => observer.disconnect();
  }, [src]);

  // Decorative motion over the poster: muted, looping, no sound to control.
  return <video ref={ref} muted loop playsInline preload="none" aria-hidden="true" className={className} />;
}
