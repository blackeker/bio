"use client";

import { useEffect, useRef } from "react";

interface TiltOptions {
  maxTilt?: number; // Maximum tilt angle in degrees (default: 8)
  perspective?: number; // Perspective distance in px (default: 1000)
  scale?: number; // Scale factor on hover (default: 1.015)
  speed?: number; // Transition speed in ms on reset (default: 400)
}

export function useTilt<T extends HTMLElement = HTMLDivElement>(
  options: TiltOptions = {}
) {
  const ref = useRef<T | null>(null);
  const {
    maxTilt = 7,
    perspective = 1000,
    scale = 1.015,
    speed = 400,
  } = options;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    // Skip on touch-only mobile devices to preserve scrolling performance
    if (typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches) {
      return;
    }

    let isHovered = false;

    const handlePointerEnter = () => {
      isHovered = true;
      el.style.willChange = "transform";
      el.style.transition = "transform 120ms ease-out";
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (!isHovered) return;
      const rect = el.getBoundingClientRect();
      const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const y = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));

      const tiltX = (0.5 - y) * (maxTilt * 2);
      const tiltY = (x - 0.5) * (maxTilt * 2);

      el.style.transform = `perspective(${perspective}px) rotateX(${tiltX.toFixed(2)}deg) rotateY(${tiltY.toFixed(2)}deg) scale3d(${scale}, ${scale}, ${scale})`;
      el.style.setProperty("--card-mouse-x", `${(x * 100).toFixed(1)}%`);
      el.style.setProperty("--card-mouse-y", `${(y * 100).toFixed(1)}%`);
    };

    const handlePointerLeave = () => {
      isHovered = false;
      el.style.transition = `transform ${speed}ms cubic-bezier(0.2, 0.8, 0.2, 1)`;
      el.style.transform = `perspective(${perspective}px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)`;
    };

    el.addEventListener("pointerenter", handlePointerEnter);
    el.addEventListener("pointermove", handlePointerMove);
    el.addEventListener("pointerleave", handlePointerLeave);

    return () => {
      el.removeEventListener("pointerenter", handlePointerEnter);
      el.removeEventListener("pointermove", handlePointerMove);
      el.removeEventListener("pointerleave", handlePointerLeave);
    };
  }, [maxTilt, perspective, scale, speed]);

  return ref;
}

