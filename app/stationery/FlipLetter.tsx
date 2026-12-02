"use client";

import { useEffect, useRef, useState } from "react";
import type { PointerEvent, ReactNode } from "react";
import SigningDesk from "../places/SigningDesk";
import type { Ink } from "../places/drawInk";
import styles from "./FlipLetter.module.css";

type LetterProps = {
  signing: boolean;
  children: ReactNode;
  name: string;
  signature: Ink;
  onChange: (name: string, ink: Ink) => void;
  onBack: () => void;
  onTable: () => void;
};

export default function FlipLetter({
  signing,
  children,
  name,
  signature,
  onChange,
  onBack,
  onTable,
}: LetterProps) {
  const book = useRef<HTMLDivElement>(null);
  const rotor = useRef<HTMLDivElement>(null);
  const position = useRef(signing ? 180 : 0);
  const velocity = useRef(0);
  const [initial] = useState(signing ? 180 : 0);
  const reflectFrame = useRef(0);

  useEffect(() => {
    const layer = rotor.current;
    if (!layer) return;
    const target = signing ? 180 : 0;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let previous = 0;
    function finish() {
      cancelAnimationFrame(frame);
      position.current = target;
      velocity.current = 0;
      if (layer) {
        layer.style.transform = `rotateY(${target}deg)`;
        layer.removeAttribute("data-turning");
      }
    }
    function advance(time: number) {
      if (previous && time <= previous) return;
      const elapsed = previous
        ? Math.min(0.053, (time - previous) / 1000)
        : 1 / 60;
      previous = time;
      const steps = Math.ceil(elapsed * 180);
      const dt = elapsed / steps;
      for (let i = 0; i < steps; i++) {
        const acceleration =
          (target - position.current) * 265 - velocity.current * 23;
        velocity.current += acceleration * dt;
        position.current += velocity.current * dt;
      }
      if (
        Math.abs(target - position.current) < 0.035 &&
        Math.abs(velocity.current) < 0.5
      ) {
        finish();
        return;
      }
      if (layer)
        layer.style.transform = `rotateY(${position.current.toFixed(3)}deg)`;
    }
    function tick(time: number) {
      advance(time);
      if (layer?.hasAttribute("data-turning"))
        frame = requestAnimationFrame(tick);
    }
    function sample() {
      const stamp = document.timeline.currentTime;
      if (typeof stamp === "number") advance(stamp);
    }
    const carrier = book.current;
    carrier?.addEventListener("stock-sample", sample);
    if (
      motion.matches ||
      (Math.abs(position.current - target) < 0.01 && !velocity.current)
    )
      finish();
    else {
      layer.dataset.turning = "true";
      frame = requestAnimationFrame(tick);
    }
    const changed = () => {
      if (motion.matches) finish();
    };
    motion.addEventListener("change", changed);
    if (signing)
      layer
        .querySelector<HTMLElement>("[data-signing-title]")
        ?.focus({ preventScroll: true });
    return () => {
      cancelAnimationFrame(frame);
      motion.removeEventListener("change", changed);
      carrier?.removeEventListener("stock-sample", sample);
    };
  }, [signing]);
  useEffect(() => () => cancelAnimationFrame(reflectFrame.current), []);
  function rest() {
    cancelAnimationFrame(reflectFrame.current);
    const el = book.current;
    if (!el) return;
    for (const key of [
      "--glint-x",
      "--glint-y",
      "--glint-angle",
      "--glint-stop",
      "--tilt-x",
      "--tilt-y",
    ])
      el.style.removeProperty(key);
  }
  function reflect(event: PointerEvent<HTMLDivElement>) {
    if (
      event.pointerType === "touch" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const el = event.currentTarget;
    const bounds = el.getBoundingClientRect();
    const x = Math.min(
      1,
      Math.max(0, (event.clientX - bounds.left) / bounds.width),
    );
    const y = Math.min(
      1,
      Math.max(0, (event.clientY - bounds.top) / bounds.height),
    );
    cancelAnimationFrame(reflectFrame.current);
    reflectFrame.current = requestAnimationFrame(() => {
      el.style.setProperty("--glint-x", `${x * 100}%`);
      el.style.setProperty("--glint-y", `${y * 100}%`);
      el.style.setProperty("--glint-angle", `${106 + x * 41 - y * 12}deg`);
      el.style.setProperty("--glint-stop", `${29 + x * 43}%`);
      el.style.setProperty("--tilt-x", `${(0.5 - y) * 4.1}deg`);
      el.style.setProperty("--tilt-y", `${(x - 0.5) * 5.2}deg`);
    });
  }
  return (
    <div
      ref={book}
      className={styles.book}
      data-signing={signing}
      data-letter-stock
      onPointerMove={reflect}
      onPointerLeave={rest}
      onPointerCancel={rest}
    >
      <div className={styles.tilt} data-stock-tilt>
        <div
          className={styles.rotor}
          ref={rotor}
          data-stock-rotor
          style={{ transform: `rotateY(${initial}deg)` }}
        >
          {Array.from({ length: 8 }, (_, i) => (
            <i
              key={i}
              aria-hidden="true"
              data-stock-corner={i}
              className={styles.corner}
              style={{
                left: i % 4 === 1 || i % 4 === 2 ? "100%" : "0%",
                top: i % 4 >= 2 ? "100%" : "0%",
                transform: `translateZ(${i < 4 ? 1.35 : -1.35}px)`,
              }}
            />
          ))}
          <div
            className={`${styles.face} ${styles.front}`}
            inert={signing}
            aria-hidden={signing}
          >
            {children}
          </div>
          <section
            className={`${styles.face} ${styles.reverse}`}
            inert={!signing}
            aria-hidden={!signing}
            aria-label="Personalise your place card"
          >
            <SigningDesk
              name={name}
              signature={signature}
              onChange={onChange}
              onBack={onBack}
              onTable={onTable}
            />
          </section>
        </div>
      </div>
    </div>
  );
}
