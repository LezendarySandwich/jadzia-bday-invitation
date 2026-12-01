"use client";
import { useRef } from "react";
import type { PointerEvent } from "react";

type Props = { seated: boolean; disabled: boolean; onTakeSeat: () => void };

export default function GuestChair({ seated, disabled, onTakeSeat }: Props) {
  const start = useRef<number | null>(null);
  const dragged = useRef(false);
  function release(event: PointerEvent<HTMLButtonElement>, cancelled: boolean) {
    if (start.current === null) return;
    const distance = start.current - event.clientY;
    start.current = null;
    event.currentTarget.style.removeProperty("--pull");
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    if (!cancelled && dragged.current && distance >= 24) onTakeSeat();
  }
  return <div className={"chair-track" + (seated ? " tucked" : "")}>
    <button type="button" className="guest-chair" disabled={disabled || seated}
      aria-label="Pull up a chair and RSVP yes" title="Click or slide the chair towards the table to accept"
      onPointerDown={event => {
        if (event.button !== 0 || !event.isPrimary) return;
        start.current = event.clientY; dragged.current = false;
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={event => {
        if (start.current === null) return;
        const delta = start.current - event.clientY;
        if (Math.abs(delta) > 5) dragged.current = true;
        event.currentTarget.style.setProperty("--pull", -Math.max(0, Math.min(38, delta)) + "px");
      }}
      onPointerUp={event => release(event, false)} onPointerCancel={event => release(event, true)}
      onClick={event => { if (event.detail === 0 || !dragged.current) onTakeSeat(); dragged.current = false; }}>
      <img src="/bistro-chair.webp" alt="" draggable={false} width="240" height="240"/>
      {!seated && <span>Pull up a chair</span>}
    </button>
  </div>;
}
