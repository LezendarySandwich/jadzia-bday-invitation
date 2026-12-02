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

// Fine speckles and longer fibres give the stock its directional cotton texture.
function PaperSurface({ id, flap = false }: { id: string; flap?: boolean }) {
  const edge = flap
    ? "M2 2h556C480 52 383 143 305 193q-25 18-50 0C177 142 75 49 2 2Z"
    : "M2 2h556v349H2Z";
  return (
    <svg className={styles.fibres} viewBox={flap ? "0 0 560 210" : "0 0 560 354"} preserveAspectRatio="none">
      <defs>
        <filter id={id+"cotton"} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency=".82 .61" numOctaves="3" stitchTiles="stitch" result="fine"/>
          <feColorMatrix in="fine" values="0 0 0 0 .38  0 0 0 0 .34  0 0 0 0 .27  .42 .42 .16 0 -.35" result="flecks"/>
          <feTurbulence type="fractalNoise" baseFrequency=".075 .38" numOctaves="2" stitchTiles="stitch" result="long"/>
          <feColorMatrix in="long" values="0 0 0 0 .48  0 0 0 0 .43  0 0 0 0 .36  .26 .26 .13 0 -.24" result="fibres"/>
          <feComposite in="flecks" in2="fibres" operator="over"/>
        </filter>
        <clipPath id={id+"outline"}><path d={edge}/></clipPath>
      </defs>
      <g clipPath={"url(#"+id+"outline)"}><path d={edge} filter={"url(#"+id+"cotton)"}/></g>
    </svg>
  );
}

function Deckle({ id }: { id: string }) {
  return (
    <svg className={styles.deckle} viewBox="-5 -5 570 364" preserveAspectRatio="none">
      <defs>
        <filter id={id+"deckle"} x="-2%" y="-2%" width="104%" height="104%">
          <feTurbulence type="fractalNoise" baseFrequency=".24 .48" numOctaves="3" result="tooth"/>
          <feDisplacementMap in="SourceGraphic" in2="tooth" scale="4.5" xChannelSelector="R" yChannelSelector="G"/>
        </filter>
      </defs>
      <g filter={"url(#"+id+"deckle)"}><path d="M1 1 558 1 559 353 1 352Z" fill="#ddd2bc" stroke="#e3d8c2" strokeWidth="3"/>
        <path d="m1 1 557 .8.6 348.5-557-.3Z" fill="#f7f1df" stroke="#f5ead6" strokeWidth="2"/>
        <path d="m2 348.7 556 1" stroke="#fff9ea" strokeWidth="1.1"/></g>
    </svg>
  );
}

function Stamp({ id }: { id: string }) {
  const monogram = "M37 39c4-9 15-12 29-11 6 .5 10-.1 13-3-1 5-8 8-16 8 1 10 0 26-3 35-3.3 10.3-15 16-23 10-5-4-4-11 1-14 3-2 7-.6 7 2.7 0 2.5-2.7 4-5.2 2.8-3.7 3.1-1.6 7.7 3.4 8.1 7.5.7 11-8.3 12.3-18.2 1.2-9.6 1.6-19.2.8-26.4-7.5-.7-15 .9-19.3 6Z";
  const impression = "M19 55C17 34 32 17 53 17c21-1 38 16 38 37s-16 37-38 37c-21 0-33-15-34-36Z";
  return (
    <svg aria-hidden="true" viewBox="0 0 108 108" className={styles.stamp}>
      <defs>
        <radialGradient id={id+"rim"} cx="35%" cy="17%" r="94%">
          <stop stopColor="#cd7c79"/><stop offset=".22" stopColor="#9a3645"/><stop offset=".52" stopColor="#621b2b"/><stop offset=".79" stopColor="#8e3341"/><stop offset=".94" stopColor="#541a29"/><stop offset="1" stopColor="#350f1e"/>
        </radialGradient>
        <linearGradient id={id+"press"} x1=".1" y1="0" x2=".8" y2="1">
          <stop stopColor="#410f20"/><stop offset=".13" stopColor="#6a2033"/><stop offset=".54" stopColor="#812c3f"/><stop offset=".86" stopColor="#912f40"/><stop offset="1" stopColor="#a6515a"/>
        </linearGradient>
        <radialGradient id={id+"glint"}>
          <stop stopColor="#ffd6bd" stopOpacity=".75"/><stop offset=".32" stopColor="#efae9c" stopOpacity=".35"/><stop offset="1" stopColor="#d1867e" stopOpacity="0"/>
        </radialGradient>
        <filter id={id+"gloss"} x="-12%" y="-12%" width="124%" height="124%" colorInterpolationFilters="sRGB">
          <feGaussianBlur in="SourceAlpha" stdDeviation="2.4" result="bump"/>
          <feSpecularLighting in="bump" surfaceScale="3.3" specularConstant=".82" specularExponent="14" lightingColor="#faccb9" result="light"><feDistantLight azimuth="225" elevation="47"/></feSpecularLighting>
          <feComposite in="light" in2="SourceAlpha" operator="in"/><feComposite in2="SourceGraphic" operator="over"/>
        </filter>
        <clipPath id={id+"pool"}><path d={waxShape}/></clipPath>
      </defs>
      <path d={waxShape} fill={"url(#"+id+"rim)"} stroke="#552232" strokeWidth=".7" filter={"url(#"+id+"gloss)"}/>
      <path d={impression} fill={"url(#"+id+"press)"} stroke="#a75b63" strokeWidth="1.35"/>
      <g fill="none" strokeLinecap="round">
        <path d="M34 23c-9 6-15 17-15 28M75 84c7-5 12-11 14-19" stroke="#471825" strokeWidth="2.3" opacity=".7"/>
        <path d="M11.8 39c1.5-8 5.1-17 15.4-22.2m10-5.1c3.6-2.1 8.2-3.4 11-3.8M75 92c7.8-1.8 13.8-8.4 17-12" stroke="#eb9e99" strokeWidth="1.35" opacity=".76"/>
        <path d="M17 25.3 21 21m-9.4 12.3 2-4M88.8 73.2 87.2 77" stroke="#ffe2c8" strokeWidth=".85" opacity=".85"/>
        <ellipse cx="54" cy="54" rx="30.4" ry="31.3" transform="rotate(-12 54 54)" stroke="#b16a72" strokeWidth=".8"/>
        <path d="M35 78q16.7 10.6 32 1.8" stroke="#e09894" strokeWidth=".6" opacity=".65"/>
      </g>
      <g clipPath={"url(#"+id+"pool)"}><g className={styles.reflection}><ellipse cx="35" cy="27" rx="21" ry="8" transform="rotate(-32 35 27)" fill={"url(#"+id+"glint)"}/></g></g>
      <g transform="rotate(-8 54 54)">
        <path d={monogram} transform="translate(1 1.3)" fill="#cc847c"/><path d={monogram} fill="#471123"/>
      </g>
    </svg>
  );
}

export default function Envelope({ onOpen, onCrack }: Props) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const scene = useRef<HTMLButtonElement>(null);
  const activated = useRef(false);
  const lightFrame = useRef(0);
  const frame = useRef(0);
  const pointer = useRef<{ x: number; y: number } | null>(null);
  const actions = useRef({ onCrack, onOpen });
  useEffect(() => { actions.current = { onCrack, onOpen }; }, [onCrack, onOpen]);
  useEffect(() => () => { cancelAnimationFrame(frame.current); cancelAnimationFrame(lightFrame.current); }, []);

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
    if (!activated.current && event.pointerType === "mouse" && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const el = event.currentTarget;
      const r = el.getBoundingClientRect();
      const dx = (event.clientX - r.left) / r.width - .5;
      const dy = (event.clientY - r.top) / r.height - .5;
      cancelAnimationFrame(lightFrame.current);
      lightFrame.current = requestAnimationFrame(() => {
        el.style.setProperty("--wax-dx", (dx * 32).toFixed(2) + "px");
        el.style.setProperty("--wax-dy", (dy * 22).toFixed(2) + "px");
      });
    }
    if (!pointer.current || !event.isPrimary) return;
    const dx = event.clientX - pointer.current.x;
    const dy = event.clientY - pointer.current.y;
    if (Math.hypot(dx, dy) >= 13) open();
  }

  return (
    <button type="button" className={styles.scene} ref={scene} aria-label="Break the wax seal and open your invitation"
      onClick={open} onPointerDown={begin} onPointerMove={drag} onPointerUp={() => { pointer.current = null; }} onPointerCancel={() => { pointer.current = null; }}>
      <span className={styles.envelope} aria-hidden="true">
        <Deckle id={id}/>
        <span className={styles.back}/>
        <span className={styles.letter}>
          <span className={styles.letterFold}><span>Jadzia</span></span>
        </span>
        <span className={styles.pocket}>
          <svg preserveAspectRatio="none" viewBox="0 0 560 354">
            <defs>
              <linearGradient id={id+"left"} x1="0" y1="0" x2=".87" y2="1"><stop stopColor="#d7cbb4"/><stop offset=".22" stopColor="#f6eedc"/><stop offset=".75" stopColor="#f1e8d7"/><stop offset="1" stopColor="#d0c5b0"/></linearGradient>
              <linearGradient id={id+"right"} x1="0" y1="0" x2="1" y2=".8"><stop stopColor="#d0c5b0"/><stop offset=".52" stopColor="#f4eddf"/><stop offset="1" stopColor="#eae0cc"/></linearGradient>
              <linearGradient id={id+"base"} x1="0" y1="0" x2=".8" y2="1"><stop stopColor="#fdf7e8"/><stop offset=".56" stopColor="#f3ebd9"/><stop offset="1" stopColor="#e8ddc8"/></linearGradient>
            </defs>
            <path d="M1 3 284 180 2 352Z" fill={"url(#"+id+"left)"} stroke="#c5b59b" strokeWidth="1.5"/>
            <path d="m559 3-285 177 283 172Z" fill={"url(#"+id+"right)"} stroke="#cbbda5" strokeWidth="1.5"/>
            <path d="m2 350 247-174q30-23 60 0l249 173-2 3H5Z" fill={"url(#"+id+"base)"} stroke="#d2c6b1" strokeWidth="2"/>
            <path d="m6 348 241-169q32-24 62-1l241 168" fill="none" stroke="#fff1d9" strokeWidth="1.7"/>
          </svg>
          <PaperSurface id={id+"p"}/>
          <span className={styles.inscription}>For you</span>
          <span className={styles.sender}>From Sanskar Mani</span>
        </span>
        <span className={styles.flap}>
          <svg viewBox="0 0 560 210" preserveAspectRatio="none">
            <defs><linearGradient id={id+"fold"} x1=".22" y1="0" x2=".67" y2="1"><stop stopColor="#eee5d4"/><stop offset=".18" stopColor="#fbf6e8"/><stop offset=".78" stopColor="#f2ead8"/><stop offset="1" stopColor="#e4d8c2"/></linearGradient></defs>
            <path d="M2 2h556C480 52 383 143 305 193q-25 18-50 0C177 142 75 49 2 2Z" fill={"url(#"+id+"fold)"} stroke="#c0b39d" strokeWidth="1.5"/>
            <path d="M8 4c81 53 178 144 248 186q24 18 47 0C385 138 479 51 551 4" fill="none" stroke="#fffcf0" strokeWidth="1.2"/>
          </svg>
          <PaperSurface id={id+"f"} flap/>
        </span>
        <span className={styles.seal}>
          <span className={styles.waxLeft}><Stamp id={id+"a"}/></span>
          <span className={styles.waxRight}><Stamp id={id+"b"}/></span>
        </span>
      </span>
    </button>
  );
}
