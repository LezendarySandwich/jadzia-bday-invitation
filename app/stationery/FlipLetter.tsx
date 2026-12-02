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
  const print = useRef<HTMLDivElement>(null);
  const [visitedBack, setVisitedBack] = useState(signing);
  if (signing && !visitedBack) setVisitedBack(true);
  const position = useRef(signing ? 180 : 0);
  const velocity = useRef(0);
  const [initial] = useState(signing ? 180 : 0);
  const reflectFrame = useRef(0);

  useEffect(() => {
    const anchor = rotor.current;
    const sheet = print.current;
    const holder = book.current;
    if (!anchor || !holder || !sheet) return;
    const target = signing ? 180 : 0;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let previous = 0;
    let focusChanged = false;

    function paint(angle: number, moving: boolean) {
      if (!anchor || !holder || !sheet) return;
      const back = Math.cos((angle * Math.PI) / 180) < 0;
      const side = back ? "back" : "front";
      const switched = holder.dataset.showing !== side;
      holder.dataset.showing = side;
      anchor.style.transform = `rotateY(${angle.toFixed(3)}deg)`;
      // A single legible page turns edge-on and its reverse then turns into view.
      // Resting type never sits on a transformed or culled layer.
      sheet.style.transform = moving
        ? `perspective(1400px) rotateY(${(back ? angle - 180 : angle).toFixed(3)}deg)`
        : "none";
      if (
        !focusChanged &&
        (switched || (signing && !moving)) &&
        back === signing
      ) {
        holder
          .querySelector<HTMLElement>(back ? "[data-signing-title]" : "h1")
          ?.focus({ preventScroll: true });
        focusChanged = true;
      }
    }
    function finish() {
      cancelAnimationFrame(frame);
      position.current = target;
      velocity.current = 0;
      anchor?.removeAttribute("data-turning");
      paint(target, false);
    }
    function advance(time: number) {
      if (previous && time <= previous) return;
      const elapsed = previous
        ? Math.min(0.9, (time - previous) / 1000)
        : 1 / 60;
      previous = time;
      const steps = Math.ceil(elapsed * 180),
        dt = elapsed / steps;
      for (let i = 0; i < steps; i++) {
        velocity.current +=
          ((target - position.current) * 265 - velocity.current * 23) * dt;
        position.current += velocity.current * dt;
      }
      if (
        Math.abs(target - position.current) < 0.035 &&
        Math.abs(velocity.current) < 0.5
      )
        finish();
      else paint(position.current, true);
    }
    function tick(time: number) {
      advance(time);
      if (anchor?.hasAttribute("data-turning"))
        frame = requestAnimationFrame(tick);
    }
    function sample() {
      const timestamp = document.timeline?.currentTime;
      if (typeof timestamp === "number") advance(timestamp);
    }
    holder.addEventListener("stock-sample", sample);
    if (
      motion.matches ||
      (Math.abs(position.current - target) < 0.01 && !velocity.current)
    )
      finish();
    else {
      anchor.dataset.turning = "true";
      frame = requestAnimationFrame(tick);
    }
    const motionChanged = () => {
      if (motion.matches) finish();
    };
    motion.addEventListener("change", motionChanged);
    return () => {
      cancelAnimationFrame(frame);
      motion.removeEventListener("change", motionChanged);
      holder.removeEventListener("stock-sample", sample);
    };
  }, [signing]);

  useEffect(() => {
    const holder = book.current;
    const desk = holder?.querySelector<HTMLElement>("[data-signing-desk]");
    if (!holder || !desk) return;
    const measure = () =>
      holder.style.setProperty(
        "--desk-height",
        `${Math.ceil(desk.offsetHeight + 2)}px`,
      );
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(desk);
    return () => observer.disconnect();
  }, [visitedBack]);

  useEffect(() => {
    const word = book.current?.querySelector<HTMLElement>("[data-foil-title]");
    if (word?.textContent) word.dataset.foilWord = word.textContent;
  }, []);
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
      el.style.setProperty("--tilt-x", `${(0.5 - y) * 1.2}deg`);
      el.style.setProperty("--tilt-y", `${(x - 0.5) * 1.6}deg`);
    });
  }
  return (
    <div
      ref={book}
      className={styles.book}
      data-signing={signing}
      data-showing={initial === 180 ? "back" : "front"}
      data-letter-stock
      onPointerMove={reflect}
      onPointerLeave={rest}
      onPointerCancel={rest}
    >
      <div className={styles.tracker} aria-hidden="true">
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
          </div>
        </div>
      </div>
      <div ref={print} className={styles.pages} data-print-layer>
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
          {visitedBack && (
            <SigningDesk
              name={name}
              signature={signature}
              onChange={onChange}
              onBack={onBack}
              onTable={onTable}
            />
          )}
        </section>
      </div>
    </div>
  );
}
