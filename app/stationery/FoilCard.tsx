"use client";

import { useEffect, useRef } from "react";
import type { PointerEvent, ReactNode } from "react";
import styles from "./envelope.module.css";

export default function FoilCard({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const frame = useRef(0);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  function reset() {
    cancelAnimationFrame(frame.current);
    const el = root.current;
    if (!el) return;
    ["--foil-x", "--foil-y", "--foil-rx", "--foil-ry", "--foil-angle"].forEach(name => el.style.removeProperty(name));
  }
  function reflect(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType === "touch" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const el = event.currentTarget;
    const { left, top, width, height } = el.getBoundingClientRect();
    const x = Math.min(1, Math.max(0, (event.clientX - left) / width));
    const y = Math.min(1, Math.max(0, (event.clientY - top) / height));
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      el.style.setProperty("--foil-x", (x * 100).toFixed(2) + "%");
      el.style.setProperty("--foil-y", (y * 100).toFixed(2) + "%");
      el.style.setProperty("--foil-angle", (94 + x * 54 + y * 12).toFixed(2) + "deg");
      el.style.setProperty("--foil-rx", ((.5 - y) * 2.8).toFixed(2) + "deg");
      el.style.setProperty("--foil-ry", ((x - .5) * 3.6).toFixed(2) + "deg");
    });
  }
  return <div className={styles.foilCard} ref={root} onPointerMove={reflect} onPointerLeave={reset} onPointerCancel={reset}>{children}</div>;
}
