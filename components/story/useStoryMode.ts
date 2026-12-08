"use client";

import { useEffect, useState } from "react";

/**
 * "pinned"  - desktop/tablet with WebGL: GSAP pins a Three.js scene and scrubs it.
 * "stacked" - mobile, small screens, or no WebGL: photo-led cards with GSAP reveals.
 * "static"  - reduced motion: plain stacked layout, no animation.
 */
export type StoryMode = "static" | "stacked" | "pinned";

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";
const PINNED_LAYOUT =
  "(min-width: 1024px) and (min-height: 560px), (min-width: 768px) and (min-height: 640px)";

function supportsWebGL(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

export function useStoryMode(): StoryMode {
  const [mode, setMode] = useState<StoryMode>("stacked");

  useEffect(() => {
    const reduced = window.matchMedia(REDUCED_MOTION);
    const pinned = window.matchMedia(PINNED_LAYOUT);
    let webgl: boolean | null = null;

    const update = () => {
      if (reduced.matches) {
        setMode("static");
        return;
      }

      if (pinned.matches) {
        if (webgl === null) webgl = supportsWebGL();
        setMode(webgl ? "pinned" : "stacked");
        return;
      }

      setMode("stacked");
    };

    update();
    reduced.addEventListener("change", update);
    pinned.addEventListener("change", update);

    return () => {
      reduced.removeEventListener("change", update);
      pinned.removeEventListener("change", update);
    };
  }, []);

  return mode;
}
