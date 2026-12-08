"use client";

import { useEffect, useRef, type RefObject } from "react";
import { CookOnStayScene } from "./three/CookOnStayScene";

type StoryCanvasProps = {
  progressRef: RefObject<number>;
};

/**
 * Mounts the Three.js scene. A fresh <canvas> is created on every mount, so
 * React StrictMode's double-mount never reuses a context that was force-lost.
 */
export default function StoryCanvas({ progressRef }: StoryCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const canvas = document.createElement("canvas");
    canvas.className = "block h-full w-full";
    canvas.setAttribute("aria-hidden", "true");
    container.appendChild(canvas);

    const lowEnd = window.innerWidth < 1024 || (navigator.hardwareConcurrency ?? 8) <= 4;

    let scene: CookOnStayScene;
    try {
      // Dynamic import keeps Three.js out of the initial bundle.
      scene = new CookOnStayScene(canvas, lowEnd ? "low" : "high");
    } catch {
      canvas.remove();
      return;
    }

    const resize = () => {
      const rect = container.getBoundingClientRect();
      scene.setSize(rect.width, rect.height);
    };
    resize();

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(container);

    let visible = true;
    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    intersection.observe(container);

    const start = performance.now();
    let frame = 0;
    const tick = () => {
      frame = requestAnimationFrame(tick);
      if (!visible || document.hidden) return;
      scene.render(progressRef.current, (performance.now() - start) / 1000);
    };
    frame = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      intersection.disconnect();
      scene.dispose();
      canvas.remove();
    };
  }, [progressRef]);

  return <div ref={containerRef} className="absolute inset-0" />;
}
