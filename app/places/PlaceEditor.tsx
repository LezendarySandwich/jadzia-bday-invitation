"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import type { KeyboardEvent, PointerEvent } from "react";
import { drawInk, writingAspect, type Ink } from "./drawInk";
import { Bow } from "../Ornaments";
import styles from "./PlaceEditor.module.css";

export type { Ink } from "./drawInk";
type Mode = "type" | "hand";
type EditorProps = {
  seat: number;
  editing: boolean;
  onOpen: () => void;
  onDone: () => void;
  name: string;
  signature: Ink;
  onChange: (name: string, signature: Ink) => void;
};
const maxPoints = 1600;
const maxStrokes = 80;
const clamp = (value: number, min = 0, max = 1) =>
  Math.min(max, Math.max(min, value));
const round = (value: number) => Math.round(value * 1000) / 1000;

function renderInk(canvas: HTMLCanvasElement, paths: Ink) {
  const context = canvas.getContext("2d");
  if (!context) return;
  const bounds = canvas.getBoundingClientRect();
  const scale = Math.min(window.devicePixelRatio || 1, 3);
  const width = Math.round(bounds.width * scale);
  const height = Math.round(bounds.height * scale);
  if (!width || !height) return;
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  context.setTransform(scale, 0, 0, scale, 0, 0);
  context.clearRect(0, 0, bounds.width, bounds.height);
  drawInk(context, paths, bounds.width, bounds.height);
}

export default function PlaceEditor({
  seat,
  editing,
  onOpen,
  onDone,
  name,
  signature,
  onChange,
}: EditorProps) {
  const id = useId();
  const [mode, setMode] = useState<Mode>(signature.length ? "hand" : "type");
  const [notice, setNotice] = useState("");
  const [drawing, setDrawing] = useState(false);
  const tabs = useRef<Array<HTMLButtonElement | null>>([]);
  const canvas = useRef<HTMLCanvasElement>(null);
  const draft = useRef<Ink>(signature);
  const active = useRef<{
    id: number;
    path: number[][];
    time: number;
    available: number;
  } | null>(null);
  const frame = useRef(0);
  const render = useCallback(() => {
    if (canvas.current)
      renderInk(
        canvas.current,
        active.current ? [...signature, active.current.path] : signature,
      );
  }, [signature]);

  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    render();
    const observer = new ResizeObserver(render);
    observer.observe(element);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame.current);
    };
  }, [mode, editing, render]);

  useEffect(() => {
    if (editing)
      tabs.current
        .find((tab) => tab?.getAttribute("aria-selected") === "true")
        ?.focus({ preventScroll: true });
  }, [editing]);

  function chooseMode(next: Mode) {
    if (next === mode) return;
    setNotice("");
    if (next === "type") draft.current = signature;
    onChange(name, next === "type" ? [] : draft.current);
    setMode(next);
  }

  function navigateTabs(event: KeyboardEvent<HTMLButtonElement>) {
    let next: Mode;
    if (event.key === "Home") next = "type";
    else if (event.key === "End") next = "hand";
    else if (event.key === "ArrowLeft" || event.key === "ArrowRight")
      next = mode === "type" ? "hand" : "type";
    else return;
    event.preventDefault();
    chooseMode(next);
    tabs.current[next === "type" ? 0 : 1]?.focus();
  }

  function appendPoint(event: globalThis.PointerEvent, bounds: DOMRect) {
    const stroke = active.current;
    if (!stroke || stroke.path.length >= stroke.available) return;
    const x = round(clamp((event.clientX - bounds.left) / bounds.width));
    const y = round(clamp((event.clientY - bounds.top) / bounds.height));
    const last = stroke.path.at(-1);
    const distance = last
      ? Math.hypot((x - last[0]) * bounds.width, (y - last[1]) * bounds.height)
      : 0;
    if (last && distance < 1.4) return;
    const velocity = distance / Math.max(1, event.timeStamp - stroke.time);
    const pressure =
      event.pointerType === "pen" && event.pressure > 0
        ? event.pressure
        : clamp(0.87 - velocity * 0.3, 0.18, 0.87);
    stroke.path.push([
      x,
      y,
      round(last ? 0.45 * last[2] + 0.55 * pressure : pressure),
    ]);
    stroke.time = event.timeStamp;
  }

  function startStroke(event: PointerEvent<HTMLCanvasElement>) {
    if (active.current || event.button !== 0) return;
    const available =
      maxPoints - signature.reduce((sum, stroke) => sum + stroke.length, 0);
    if (signature.length >= maxStrokes || available < 1) {
      setNotice("The card is full. Undo a stroke to make more room.");
      return;
    }
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    active.current = {
      id: event.pointerId,
      path: [],
      time: event.timeStamp,
      available,
    };
    setNotice("");
    setDrawing(true);
    appendPoint(event.nativeEvent, event.currentTarget.getBoundingClientRect());
    render();
  }

  function continueStroke(event: PointerEvent<HTMLCanvasElement>) {
    if (active.current?.id !== event.pointerId) return;
    const samples = event.nativeEvent.getCoalescedEvents?.();
    const bounds = event.currentTarget.getBoundingClientRect();
    for (const sample of samples?.length ? samples : [event.nativeEvent])
      appendPoint(sample, bounds);
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(render);
  }

  function finishStroke(event: PointerEvent<HTMLCanvasElement>) {
    const stroke = active.current;
    if (!stroke || stroke.id !== event.pointerId) return;
    if (event.type === "pointerup")
      appendPoint(
        event.nativeEvent,
        event.currentTarget.getBoundingClientRect(),
      );
    active.current = null;
    setDrawing(false);
    cancelAnimationFrame(frame.current);
    if (!stroke.path.length) return;
    const next = [...signature, stroke.path];
    draft.current = next;
    onChange(name, next);
    if (stroke.path.length >= stroke.available || next.length >= maxStrokes)
      setNotice("The card is full. Undo a stroke to make more room.");
  }

  function revise(next: Ink) {
    draft.current = next;
    onChange(name, next);
    setNotice(next.length ? "Last stroke removed." : "Place card cleared.");
  }

  const showInk = editing ? mode === "hand" : !!signature.length;
  return (
    <>
      <div className={styles.paperLayer}>
        <div className={styles.card} data-editing={editing}>
          <div className={styles.paper}>
            <div className={styles.crest} aria-hidden="true">
              <i />
              <Bow />
              <i />
            </div>
            {showInk ? (
              <div
                className={styles.surface}
                style={{ aspectRatio: writingAspect }}
              >
                {!signature.length && !drawing && (
                  <span className={styles.signHint} aria-hidden="true">
                    Sign here
                  </span>
                )}
                <canvas
                  ref={canvas}
                  role="img"
                  aria-label={
                    signature.length || drawing
                      ? "Handwritten place card"
                      : "Blank place card for handwriting"
                  }
                  aria-describedby={editing ? `${id}-hint` : undefined}
                  onPointerDown={editing ? startStroke : undefined}
                  onPointerMove={continueStroke}
                  onPointerUp={finishStroke}
                  onPointerCancel={finishStroke}
                  onLostPointerCapture={finishStroke}
                >
                  Choose Write my name to type your card.
                </canvas>
              </div>
            ) : (
              <div
                className={styles.lettering}
                style={{
                  fontSize: `${Math.min(17, 172 / Math.max(10, name.trim().length))}cqi`,
                }}
              >
                {name.trim() || (editing ? "Your name" : "Your place")}
              </div>
            )}
            <span className={styles.flourish} aria-hidden="true">
              <i />✧<i />
            </span>
          </div>
          {!editing && (
            <button
              className={styles.openCard}
              type="button"
              aria-label={`Edit place card at seat ${seat}`}
              onClick={onOpen}
            />
          )}
        </div>
      </div>
      {editing && (
        <div
          className={styles.controls}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              event.stopPropagation();
              onDone();
            }
          }}
        >
          <div className={styles.headingRow}>
            <div
              className={styles.tabs}
              role="tablist"
              aria-label="Place card lettering"
            >
              {(
                [
                  ["type", "Write my name"],
                  ["hand", "Sign by hand"],
                ] as const
              ).map(([value, label], index) => (
                <button
                  key={value}
                  ref={(element) => {
                    tabs.current[index] = element;
                  }}
                  type="button"
                  role="tab"
                  aria-selected={mode === value}
                  aria-controls={`${id}-panel`}
                  id={`${id}-${value}`}
                  tabIndex={mode === value ? 0 : -1}
                  onKeyDown={navigateTabs}
                  onClick={() => chooseMode(value)}
                >
                  {label}
                </button>
              ))}
            </div>
            <button className={styles.done} type="button" onClick={onDone}>
              Done <span aria-hidden="true">✓</span>
            </button>
          </div>
          <div
            className={styles.panel}
            role="tabpanel"
            id={`${id}-panel`}
            aria-labelledby={`${id}-${mode}`}
          >
            {mode === "type" ? (
              <div className={styles.field}>
                <label htmlFor={`${id}-name`}>Name on your card</label>
                <input
                  id={`${id}-name`}
                  type="text"
                  maxLength={40}
                  autoComplete="given-name"
                  placeholder="Your name"
                  value={name}
                  onChange={(event) => onChange(event.target.value, [])}
                />
              </div>
            ) : (
              <div className={styles.handTools}>
                <p id={`${id}-hint`}>Sign or draw on the card.</p>
                <div className={styles.toolRow}>
                  <button
                    type="button"
                    disabled={!signature.length}
                    onClick={() => revise(signature.slice(0, -1))}
                    aria-label="Undo last stroke"
                  >
                    Undo
                  </button>
                  <button
                    type="button"
                    disabled={!signature.length}
                    onClick={() => revise([])}
                    aria-label="Clear handwriting"
                  >
                    Clear
                  </button>
                </div>
              </div>
            )}
            <span className={styles.status} role="status">
              {notice}
            </span>
          </div>
        </div>
      )}
    </>
  );
}
