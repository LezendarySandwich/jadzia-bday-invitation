"use client";

import { useEffect, useId, useRef } from "react";
import type { PointerEvent } from "react";
import styles from "./envelope.module.css";

type Props = { onOpen: () => void; onCrack: () => void };
type Spring = { x: number; v: number };

function step(spring: Spring, target: number, dt: number, stiffness: number, damping: number) {
  spring.v += ((target - spring.x) * stiffness - spring.v * damping) * dt;
  spring.x += spring.v * dt;
}

const waxShape = "M54 4C61 3 65 7 72 8C81 8 84 13 90 17C96 20 94 25 99 31C104 36 100 44 102 49C106 57 100 62 99 69C100 75 94 79 90 84C87 90 82 91 75 94C68 101 62 98 56 101C49 103 44 98 39 99C31 99 26 94 22 91C16 90 14 84 10 80C6 75 9 70 5 63C2 56 6 52 4 45C3 37 9 34 10 28C11 20 19 19 22 16C29 9 33 13 39 8C45 3 48 5 54 4Z";

function Stamp({ id }: { id: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 108 108" className={styles.stamp}>
      <defs>
        <radialGradient id={id+"rim"} cx="37%" cy="24%" r="82%">
          <stop stopColor="#c77576"/><stop offset=".26" stopColor="#a44551"/><stop offset=".54" stopColor="#68293a"/><stop offset=".79" stopColor="#913a4b"/><stop offset=".93" stopColor="#682b36"/><stop offset="1" stopColor="#512330"/>
        </radialGradient>
        <linearGradient id={id+"press"} x1=".16" y1="0" x2=".78" y2="1" gradientUnits="objectBoundingBox">
          <stop stopColor="#4f2633"/><stop offset=".12" stopColor="#833746"/><stop offset=".53" stopColor="#813345"/><stop offset=".85" stopColor="#8f3c4d"/><stop offset="1" stopColor="#ba6969"/>
        </linearGradient>
        <filter id={id+"gloss"} x="-12%" y="-12%" width="124%" height="124%" colorInterpolationFilters="sRGB">
          <feGaussianBlur in="SourceAlpha" stdDeviation="2.15" result="rounded"/>
          <feSpecularLighting in="rounded" surfaceScale="3" specularConstant=".8" specularExponent="12" lightingColor="#ffcab0" result="light">
            <feDistantLight azimuth="226" elevation="48"/>
          </feSpecularLighting>
          <feComposite in="light" in2="SourceAlpha" operator="in"/>
          <feComposite in2="SourceGraphic" operator="over"/>
        </filter>

      </defs>
      <path d={waxShape} fill={"url(#"+id+"rim)"} filter={"url(#"+id+"gloss)"}/>
      <path d="M19 56C17 33 32 17 53 17c22-1 39 16 38 37s-16 38-39 38c-20 0-33-15-33-36Z" fill={"url(#"+id+"press)"} stroke="#a55460" strokeWidth="1.5"/>
      <ellipse cx="54" cy="54" rx="31.2" ry="31.8" transform="rotate(-16 54 54)" fill="none" stroke="#cea09a" strokeOpacity=".44" strokeWidth=".9"/>
      <g strokeLinecap="round" fill="none">
        <path d="M12.4 38c1.6-9 6.8-16.5 15.5-20.8m-12 9.6 2.7-4.5" stroke="#f6b6aa" strokeWidth="1.1" opacity=".82"/>
        <path d="M37 11c4-3 8-4 12-4.3m26 84c7.2-1.8 14-7.4 17-12" stroke="#dc8a87" strokeWidth="1.2" opacity=".7"/>
        <path d="M40 18c-13 4.8-20 16.4-21 28m54 41c9-4.4 15-11.4 18-20" stroke="#5d2636" strokeWidth="2.6" opacity=".62"/>
      </g>
      <g fill="none" stroke="#d79b90" strokeWidth="1.25" opacity=".64" strokeLinecap="round"><path d="M13 32c1-6 5-10 8-12m57-6 5 4M92 77l-3 5M31 92l4 2"/></g>
      <g transform="rotate(-9 54 54)" fontFamily="Georgia,serif" fontStyle="italic" textAnchor="middle" fontSize="40" letterSpacing="-5">
        <text x="52" y="65" fill="#d18d84">JY</text><text x="51.2" y="64" fill="#4d2230">JY</text>
      </g>
    </svg>
  );
}

export default function Envelope({ onOpen, onCrack }: Props) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const scene = useRef<HTMLButtonElement>(null);
  const activated = useRef(false);
  const frame = useRef(0);
  const pointer = useRef<{ x: number; y: number } | null>(null);
  const actions = useRef({ onCrack, onOpen });
  useEffect(() => { actions.current = { onCrack, onOpen }; }, [onCrack, onOpen]);
  useEffect(() => () => { cancelAnimationFrame(frame.current); }, []);

  function open() {
    if (activated.current || !scene.current) return;
    activated.current = true;
    pointer.current = null;
    actions.current.onCrack();
    const button = scene.current;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      actions.current.onOpen();
      return;
    }
    const vars = button.style;
    const springs: Spring[] = Array.from({ length: 5 }, () => ({ x: 0, v: 0 }));
    const start = performance.now();
    let last = start;
    function animate(now: number) {
      const elapsed = now - start;
      // Integrate small physical steps even if the background renderer misses a frame.
      const delta = Math.min(1000, Math.max(0, now - last));
      const steps = Math.max(1, Math.ceil(delta / 8));
      const dt = delta / (steps * 1000);
      for (let i = 1; i <= steps; i++) {
        const time = elapsed - delta + (i * delta) / steps;
        step(springs[0], 1, dt, 220, 17);
        step(springs[1], time > 58 ? 1 : 0, dt, 159, 18);
        step(springs[2], time > 180 ? 1 : 0, dt, 117, 17);
        step(springs[3], time > 320 ? 1 : 0, dt, 144, 19);
        step(springs[4], time > 115 ? 1 : 0, dt, 44, 12);
      }
      last = now;
      const [crack, flap, lift, unfold, camera] = springs.map(s => s.x);
      vars.setProperty("--wax-split", crack.toFixed(4));
      vars.setProperty("--flap", (-153 * flap).toFixed(2) + "deg");
      vars.setProperty("--lift", (-50 * lift).toFixed(2) + "%");
      vars.setProperty("--unfold", (81 * (1 - unfold)).toFixed(2) + "deg");
      vars.setProperty("--camera", camera.toFixed(4));
      if (flap > .57) button.dataset.flap = "back";
      if (elapsed >= 790) actions.current.onOpen();
      else frame.current = requestAnimationFrame(animate);
    }
    frame.current = requestAnimationFrame(animate);
  }

  function begin(event: PointerEvent<HTMLButtonElement>) {
    if (activated.current || !event.isPrimary || event.button !== 0) return;
    pointer.current = { x: event.clientX, y: event.clientY };
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function drag(event: PointerEvent<HTMLButtonElement>) {
    if (!pointer.current || !event.isPrimary) return;
    const dx = event.clientX - pointer.current.x;
    const dy = event.clientY - pointer.current.y;
    if (Math.hypot(dx, dy) >= 13) open();
  }

  return (
    <button type="button" className={styles.scene} ref={scene} aria-label="Break the wax seal and open your invitation"
      onClick={open} onPointerDown={begin} onPointerMove={drag} onPointerUp={() => { pointer.current = null; }} onPointerCancel={() => { pointer.current = null; }}>
      <span className={styles.envelope} aria-hidden="true">
        <span className={styles.back}/>
        <span className={styles.letter}>
          <span className={styles.letterFold}><span>Jadzia</span></span>
        </span>
        <span className={styles.pocket}>
          <svg preserveAspectRatio="none" viewBox="0 0 560 354">
            <defs>
              <linearGradient id={id+"left"} x1="0" y1="0" x2=".87" y2="1"><stop stopColor="#d2b59a"/><stop offset=".22" stopColor="#ead5b8"/><stop offset=".75" stopColor="#e5cfb1"/><stop offset="1" stopColor="#c1a388"/></linearGradient>
              <linearGradient id={id+"right"} x1="0" y1="0" x2="1" y2=".8"><stop stopColor="#ccb094"/><stop offset=".52" stopColor="#ebd8be"/><stop offset="1" stopColor="#ddc4a7"/></linearGradient>
              <linearGradient id={id+"base"} x1="0" y1="0" x2=".8" y2="1"><stop stopColor="#f2e0c4"/><stop offset=".56" stopColor="#ebd6b8"/><stop offset="1" stopColor="#d7ba9c"/></linearGradient>
            </defs>
            <path d="M1 3 284 180 2 352Z" fill={"url(#"+id+"left)"} stroke="#a0826b" strokeWidth="1.5"/>
            <path d="m559 3-285 177 283 172Z" fill={"url(#"+id+"right)"} stroke="#ac8d70" strokeWidth="1.5"/>
            <path d="m2 350 247-174q30-23 60 0l249 173-2 3H5Z" fill={"url(#"+id+"base)"} stroke="#b49a80" strokeWidth="2"/>
            <path d="m6 348 241-169q32-24 62-1l241 168" fill="none" stroke="#fff1d9" strokeWidth="1.7"/>
          </svg>
          <span className={styles.inscription}>For you</span>
        </span>
        <span className={styles.flap}>
          <svg viewBox="0 0 560 220" preserveAspectRatio="none">
            <defs><linearGradient id={id+"fold"} x1=".22" y1="0" x2=".67" y2="1"><stop stopColor="#e8d7be"/><stop offset=".18" stopColor="#f2e2c8"/><stop offset=".78" stopColor="#e7d1b1"/><stop offset="1" stopColor="#d5ba9b"/></linearGradient></defs>
            <path d="M2 2h556L302 201q-22 17-44 0Z" fill={"url(#"+id+"fold)"} stroke="#ab8c71" strokeWidth="1.5"/>
            <path d="m10 5 249 192q21 16 42 0L549 5" fill="none" stroke="#f8e9d2" strokeWidth="1.2"/>
          </svg>
        </span>
        <span className={styles.seal}>
          <span className={styles.waxLeft}><Stamp id={id+"a"}/></span>
          <span className={styles.waxRight}><Stamp id={id+"b"}/></span>
        </span>
      </span>
    </button>
  );
}
