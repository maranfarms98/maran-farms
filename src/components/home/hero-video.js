"use client";

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "@/hooks/use-media";

function HeroPlayback() {
  const video = useRef(null);
  const [hasPlayed, setHasPlayed] = useState(false);

  useEffect(() => {
    const element = video.current;
    let visible = false;
    let loaded = document.readyState === "complete";

    function updatePlayback() {
      if (!visible || document.hidden) {
        element.pause();
        return;
      }
      if (!loaded) return;
      element.muted = true;
      if (!element.hasAttribute("src")) element.src = "/images/home-story.mp4";
      element.play().catch(() => {});
    }

    function onLoad() {
      loaded = true;
      updatePlayback();
    }

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.intersectionRatio >= 0.25;
      updatePlayback();
    }, { threshold: 0.25 });

    observer.observe(element);
    window.addEventListener("load", onLoad);
    document.addEventListener("visibilitychange", updatePlayback);
    return () => {
      observer.disconnect();
      window.removeEventListener("load", onLoad);
      document.removeEventListener("visibilitychange", updatePlayback);
    };
  }, []);

  return (
    <video
      ref={video}
      aria-hidden
      muted
      loop
      playsInline
      preload="none"
      onPlaying={() => setHasPlayed(true)}
      onError={() => setHasPlayed(false)}
      className={`pointer-events-none absolute inset-0 -z-20 size-full object-cover ${hasPlayed ? "" : "opacity-0"}`}
    />
  );
}

export function HeroVideo() {
  const reducedMotion = useReducedMotion();
  return !reducedMotion ? <HeroPlayback /> : null;
}
