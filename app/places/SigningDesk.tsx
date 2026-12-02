"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import type { KeyboardEvent, PointerEvent } from "react";
import { paintPlaceCard, writingFrame, type Ink } from "./drawInk";
import styles from "../stationery/FlipLetter.module.css";

type Props = {
  name: string;
  signature: Ink;
  onChange: (name: string, signature: Ink) => void;
  onBack: () => void;
  onTable: () => void;
};
const clamp = (n: number, min = 0, max = 1) => Math.max(min, Math.min(max, n));
const round = (n: number) => Math.round(n * 1000) / 1000;
const maxPoints = 1600,
  maxStrokes = 80;
type Mode = "hand" | "type";

export default function SigningDesk({
  name,
  signature,
  onChange,
  onBack,
  onTable,
}: Props) {
  const id = useId();
  const [mode, setMode] = useState<Mode>(
    signature.length || !name.trim() ? "hand" : "type",
  );
  const [drawing, setDrawing] = useState(false);
  const [notice, setNotice] = useState("");
  const draft = useRef(signature);
  const canvas = useRef<HTMLCanvasElement>(null);
  const tabs = useRef<Array<HTMLButtonElement | null>>([]);
  const active = useRef<{
    id: number;
    path: number[][];
    time: number;
    room: number;
  } | null>(null);
  const frame = useRef(0);
  const shine = useRef(0.48);
  const render = useCallback(() => {
    const leaf = canvas.current;
    if (!leaf || !leaf.clientWidth || !leaf.clientHeight) return;
    if (!leaf.getContext("2d")) {
      leaf.removeAttribute("data-surface-ready");
      return;
    }
    const dpr = Math.min(window.devicePixelRatio || 1, mode === "type" ? 4 : 2);
    const w = Math.round(leaf.clientWidth * dpr),
      h = Math.round(leaf.clientHeight * dpr);
    if (leaf.width !== w || leaf.height !== h) {
      leaf.width = w;
      leaf.height = h;
    }
    const ink = active.current
      ? [...signature, active.current.path]
      : signature;
    paintPlaceCard(
      leaf,
      mode === "type" ? name.trim() || "Your name" : "",
      mode === "type" ? [] : ink,
      shine.current,
    );
    leaf.dataset.surfaceReady = "true";
  }, [signature, name, mode]);
  const repaint = useCallback(() => {
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(render);
  }, [render]);
  useEffect(() => {
    const leaf = canvas.current;
    if (!leaf) return;
    let mounted = true;
    render();
    const observer = new ResizeObserver(repaint);
    observer.observe(leaf);
    void document.fonts?.load('48px "Pinyon Script"').then(
      () => {
        if (mounted) repaint();
      },
      () => {},
    );
    return () => {
      mounted = false;
      observer.disconnect();
      cancelAnimationFrame(frame.current);
    };
  }, [render, repaint]);

  function chooseMode(next: Mode) {
    if (next === mode) return;
    if (next === "type") draft.current = signature;
    onChange(name, next === "type" ? [] : draft.current);
    setMode(next);
    setNotice("");
  }
  function navigate(event: KeyboardEvent<HTMLButtonElement>) {
    let next: Mode;
    if (event.key === "Home") next = "hand";
    else if (event.key === "End") next = "type";
    else if (event.key === "ArrowLeft" || event.key === "ArrowRight")
      next = mode === "hand" ? "type" : "hand";
    else return;
    event.preventDefault();
    chooseMode(next);
    tabs.current[next === "hand" ? 0 : 1]?.focus();
  }
  function point(event: globalThis.PointerEvent, bounds: DOMRect) {
    const area = writingFrame(bounds.width, bounds.height);
    return {
      x: (event.clientX - bounds.left - area.left) / area.width,
      y: (event.clientY - bounds.top - area.top) / area.height,
      area,
    };
  }
  function append(event: globalThis.PointerEvent, bounds: DOMRect) {
    const stroke = active.current;
    if (!stroke || stroke.path.length >= stroke.room) return;
    const p = point(event, bounds);
    const x = round(clamp(p.x)),
      y = round(clamp(p.y)),
      last = stroke.path.at(-1);
    if (!last && (p.x < 0 || p.x > 1 || p.y < 0 || p.y > 1)) return;
    const distance = last
      ? Math.hypot((x - last[0]) * p.area.width, (y - last[1]) * p.area.height)
      : 0;
    if (last && distance < 1.15) return;
    const velocity = distance / Math.max(1, event.timeStamp - stroke.time);
    const pressure =
      event.pointerType === "pen" && event.pressure > 0
        ? event.pressure
        : clamp(0.88 - velocity * 0.31, 0.16, 0.88);
    stroke.path.push([
      x,
      y,
      round(last?.length ? last[2] * 0.4 + pressure * 0.6 : pressure),
    ]);
    stroke.time = event.timeStamp;
  }
  function start(event: PointerEvent<HTMLCanvasElement>) {
    if (mode !== "hand" || active.current || event.button !== 0) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const room =
      maxPoints - signature.reduce((sum, path) => sum + path.length, 0);
    if (room < 1 || signature.length >= maxStrokes) {
      setNotice("The card is full. Undo a stroke to make more room.");
      return;
    }
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    active.current = {
      id: event.pointerId,
      path: [],
      time: event.timeStamp,
      room,
    };
    setDrawing(true);
    setNotice("");
    append(event.nativeEvent, bounds);
    render();
  }
  function move(event: PointerEvent<HTMLCanvasElement>) {
    const bounds = event.currentTarget.getBoundingClientRect();
    if (event.pointerType !== "touch")
      shine.current = clamp((event.clientX - bounds.left) / bounds.width);
    if (active.current?.id === event.pointerId) {
      const samples = event.nativeEvent.getCoalescedEvents?.();
      for (const sample of samples?.length ? samples : [event.nativeEvent])
        append(sample, bounds);
    }
    repaint();
  }
  function finish(event: PointerEvent<HTMLCanvasElement>) {
    const stroke = active.current;
    if (!stroke || stroke.id !== event.pointerId) return;
    if (event.type === "pointerup")
      append(event.nativeEvent, event.currentTarget.getBoundingClientRect());
    active.current = null;
    setDrawing(false);
    cancelAnimationFrame(frame.current);
    if (!stroke.path.length) return;
    const next = [...signature, stroke.path];
    draft.current = next;
    onChange(name, next);
    if (stroke.path.length === stroke.room || next.length === maxStrokes)
      setNotice("The card is full. Undo a stroke to make more room.");
  }
  function revise(next: Ink) {
    draft.current = next;
    onChange(name, next);
    setNotice(next.length ? "Last stroke removed." : "Place card cleared.");
  }

  return (
    <div className={styles.desk} data-signing-desk>
      <div className={styles.ornament} aria-hidden="true">
        <i />✧<i />
      </div>
      <h2 tabIndex={-1} data-signing-title>
        Your place card
      </h2>
      <div
        className={styles.tabs}
        role="tablist"
        aria-label="Place card lettering"
      >
        {(
          [
            ["hand", "Sign by hand"],
            ["type", "Write my name"],
          ] as const
        ).map(([value, label], index) => (
          <button
            key={value}
            ref={(el) => {
              tabs.current[index] = el;
            }}
            type="button"
            id={`${id}-${value}`}
            role="tab"
            aria-selected={mode === value}
            aria-controls={`${id}-panel`}
            tabIndex={mode === value ? 0 : -1}
            onKeyDown={navigate}
            onClick={() => chooseMode(value)}
          >
            {label}
          </button>
        ))}
      </div>
      <div
        id={`${id}-panel`}
        role="tabpanel"
        aria-labelledby={`${id}-${mode}`}
        className={styles.panel}
      >
        <div className={styles.writing}>
          <canvas
            ref={canvas}
            data-mode={mode}
            role="img"
            aria-label={
              mode === "type"
                ? `Place card for ${name.trim() || "your name"}`
                : signature.length
                  ? "Handwritten gold place card"
                  : "Blank place card for handwriting"
            }
            aria-describedby={mode === "hand" ? `${id}-hint` : undefined}
            onPointerDown={start}
            onPointerMove={move}
            onPointerUp={finish}
            onPointerCancel={finish}
            onLostPointerCapture={finish}
          >
            Choose Write my name to type your place card.
          </canvas>
          {mode === "type" && (
            <span aria-hidden="true" className={styles.typedFallback}>
              {name.trim() || "Your name"}
            </span>
          )}
          {mode === "hand" && !signature.length && !drawing && (
            <span className={styles.penHint} aria-hidden="true">
              Sign here
            </span>
          )}
        </div>
        {mode === "hand" ? (
          <div className={styles.handTools}>
            <p id={`${id}-hint`}>Draw with your finger, mouse or pen.</p>
            <div>
              <button
                type="button"
                aria-label="Undo last stroke"
                disabled={!signature.length}
                onClick={() => revise(signature.slice(0, -1))}
              >
                Undo
              </button>
              <button
                type="button"
                aria-label="Clear handwriting"
                disabled={!signature.length}
                onClick={() => revise([])}
              >
                Clear
              </button>
            </div>
          </div>
        ) : (
          <label className={styles.nameField} htmlFor={`${id}-name`}>
            Name on your card
            <input
              id={`${id}-name`}
              autoComplete="given-name"
              maxLength={40}
              value={name}
              placeholder="Your name"
              onChange={(event) => onChange(event.target.value, [])}
            />
          </label>
        )}
        <div role="status" className={styles.notice}>
          {notice}
        </div>
      </div>
      <div className={styles.actions}>
        <button type="button" onClick={onTable} className={styles.primary}>
          Choose your seat <span aria-hidden="true">→</span>
        </button>
        <button type="button" onClick={onBack} className={styles.back}>
          Back to invitation
        </button>
      </div>
    </div>
  );
}
