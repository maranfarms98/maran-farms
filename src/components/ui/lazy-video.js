"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Play } from "lucide-react";

export function LazyVideo({ src, poster, title, autoPlay = false, "aria-label": ariaLabel }) {
  const video = useRef(null);
  const [started, setStarted] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const element = video.current;
    if (!autoPlay || !element || !("IntersectionObserver" in window)) return;

    let resume = !element.hasAttribute("src");
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.intersectionRatio < 0.5) {
        if (!element.paused) {
          resume = true;
          element.pause();
        }
        return;
      }
      if (!resume) return;
      resume = false;
      element.muted = true;
      if (!element.hasAttribute("src")) element.src = src;
      setStarted(true);
      element.play().catch(() => {
        // Native controls remain available if autoplay is blocked.
      });
    }, { threshold: 0.5 });
    observer.observe(element.parentElement);
    return () => observer.disconnect();
  }, [autoPlay, src]);

  function play() {
    const element = video.current;
    if (!element) return;
    setFailed(false);
    setStarted(true);
    element.muted = false;
    element.src = src;
    element.play().catch(() => {
      // A browser can require a second tap on the native controls.
    });
  }

  return (
    <div className="relative aspect-square overflow-hidden bg-farm-green-dark">
      <video
        ref={video}
        className={`absolute inset-0 size-full object-cover ${started ? "" : "invisible"}`}
        controls={started}
        loop={autoPlay}
        playsInline
        preload="none"
        aria-label={ariaLabel}
        onError={() => setFailed(true)}
      />
      {!started && (
        <button type="button" className="focus-ring absolute inset-0 grid place-items-center" onClick={play} aria-label={`Play ${title}`}>
          <Image src={poster} alt="" fill sizes="(max-width: 767px) 50vw, 25vw" className="object-cover" />
          <span className="relative grid size-12 place-items-center rounded-full bg-farm-green-dark/80 text-white">
            <Play className="size-5" aria-hidden />
          </span>
        </button>
      )}
      {failed && (
        <button type="button" className="focus-ring absolute inset-x-2 bottom-2 min-h-11 rounded-lg bg-farm-cream text-farm-green-dark" onClick={play}>
          Retry video
        </button>
      )}
    </div>
  );
}
