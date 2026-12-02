"use client";

import { useId, useRef } from "react";
import type { CSSProperties, KeyboardEvent } from "react";
import styles from "./SeatPicker.module.css";

type SeatPickerProps = { seat: number | null; occupiedSeats: number[]; onChoose: (seat: number) => void };
const places = Array.from({ length: 10 }, (_, index) => {
  const angle = index * Math.PI / 5;
  const side = Math.sin(angle);
  const depth = Math.cos(angle);
  return { number: index + 1, side, depth, x: 190 + side * 155, y: 103 + depth * 78 };
});

function TablePlan() {
  const prefix = useId().replace(/:/g, '');
  const url = (id: string) => `url(#${prefix}-${id})`;
  return <svg className={styles.table} aria-hidden="true" focusable="false" viewBox="0 0 380 205">
    <defs>
      <linearGradient id={`${prefix}-cloth`} x1="0" y1="0" x2=".8" y2="1" gradientUnits="objectBoundingBox"><stop stopColor="#ffefdb"/><stop offset=".53" stopColor="#e7c3b0"/><stop offset="1" stopColor="#d5a396"/></linearGradient>
      <linearGradient id={`${prefix}-hem`} x1="0" x2="0" y1="0" y2="1"><stop stopColor="#a66b70"/><stop offset="1" stopColor="#c68e89"/></linearGradient>
      <radialGradient id={`${prefix}-shadow`}><stop stopColor="#825541" stopOpacity=".22"/><stop offset="1" stopColor="#825541" stopOpacity="0"/></radialGradient>
      <g id={`${prefix}-rose`}><path d="M-5 0q-4-4-8-3 3 5 8 4m9-2q3-5 8-5-1 6-8 7" fill="#586349"/><circle r="4.8" fill="#974659"/><circle cx="-2" cy="-1.3" r="3.1" fill="#bd7580"/><path d="M-2 1q-2-4 2-3t1 4q-3 2-3-1" fill="none" stroke="#84384a" strokeWidth="1"/></g>
      <g id={`${prefix}-candle`} strokeLinecap="round" strokeLinejoin="round"><ellipse cy="2" rx="6" ry="1.8" fill="#ab835c"/><path d="M0 1v-5m-3-1q3 2 6 0" fill="none" stroke="#ab835c" strokeWidth="1.6"/><path d="M-1.5-5-1.3-19l2.7.2L1.7-5Z" fill="#fff7d8" stroke="#b99c70" strokeWidth=".65"/><path d="M.2-20q-3-1 .2-6 2.4 4.4-.2 6" fill="#c97f42"/></g>
    </defs>
    <ellipse cx="190" cy="145" rx="136" ry="26" fill={url('shadow')}/>
    <path d="M63 100c0 31 57 57 127 57s127-26 127-57v11c0 31-57 57-127 57S63 142 63 111Z" fill={url('hem')} stroke="#ad7b71" strokeWidth="1"/>
    <path d="M69 124q50 47 127 40t112-39" fill="none" stroke="#d9aa91" strokeWidth="1.2"/>
    <ellipse cx="190" cy="99" rx="127" ry="57" fill={url('cloth')} stroke="#ab7969" strokeWidth="1.1"/>
    <ellipse cx="190" cy="99" rx="121" ry="52.5" fill="none" stroke="#b38b70" strokeWidth=".8" strokeDasharray="2.6 2.2"/>
    {places.map(({ number, side, depth }) => <g key={number} transform={`translate(${190 + side * 102} ${99 + depth * 42}) rotate(${-side * depth * 20})`}>
      <ellipse cy="1.2" rx="12" ry="5.3" fill="#a77565" opacity=".32"/>
      <ellipse rx="11.5" ry="5.3" fill="#faf1dd" stroke="#aa8c66" strokeWidth=".8"/>
      <ellipse rx="8.7" ry="3.65" fill="none" stroke="#bd9f77" strokeWidth=".55"/>
      <path d="M-4.5 1.6 2-2.5 5 1.5z" fill="#b87078" stroke="#a15c64" strokeWidth=".55"/>
      <g fill="none" stroke="#95794f" strokeWidth=".85" strokeLinecap="round"><path d="M-15 5v-9m-1.2-.8v2.4q1.2 1.2 2.4 0v-2.4M14.6 5v-10q2.3 2.2.2 5.4"/></g>
    </g>)}
    <g transform="rotate(-4 190 96)">
      <path d="M150 103q20-11 44-4t39-6m-68 10q7 3 17 0m22-4q8 1 12 4" fill="none" stroke="#6f7451" strokeWidth="1.2"/>
      <use href={`#${prefix}-candle`} transform="translate(170 97) scale(.82)"/><use href={`#${prefix}-candle`} transform="translate(209 95)"/>
      <use href={`#${prefix}-rose`} transform="translate(160 102) scale(.66)"/>
      <use href={`#${prefix}-rose`} transform="translate(181 100) scale(.84)"/>
      <use href={`#${prefix}-rose`} transform="translate(192 104) rotate(19)"/>
      <use href={`#${prefix}-rose`} transform="translate(203 100) rotate(-7) scale(.72)"/>
      <use href={`#${prefix}-rose`} transform="translate(223 96) rotate(9) scale(.68)"/>
      <use href={`#${prefix}-candle`} transform="translate(187 107) scale(.7)"/>
    </g>
  </svg>;
}

function Chair({ number, occupied, selected }: { number: number; occupied: boolean; selected: boolean }) {
  return <svg className={styles.chair} aria-hidden="true" viewBox="0 0 42 43" fill="none" strokeLinecap="round" strokeLinejoin="round">
    <ellipse cx="21" cy="38.8" rx="15.3" ry="2.1" fill="#8c6955" opacity=".12"/>
    <g stroke="var(--wood, #996d53)" strokeWidth="2.1"><path d="m10 29-1 9m22-9 1.3 9M9.8 27 9 14m23.1 14 .7-14"/></g>
    <path d="M8 21 7 10c-.2-4.9 4.2-7.8 14-7.8s14.2 2.9 14 7.8L34 21c-.2 4.4-4.1 6.7-13 6.7S8.2 25.4 8 21Z" fill="var(--upholstery, #fdf0d7)" stroke="var(--edge, #976947)" strokeWidth="1.5"/>
    <path d="M10.6 20 9.7 11c-.2-4 3.4-6.1 11.3-6.1s11.5 2.1 11.3 6.1l-.9 9c-.2 3.8-3.6 4.6-10.4 4.6s-10.2-.8-10.4-4.6Z" fill="none" stroke="var(--piping, #ccab7e)" strokeWidth=".8"/>
    <path d="m8.7 26.5 3.9-2.4c4 1.3 12.8 1.3 16.8 0l3.9 2.4q2.8 2.9.6 4.3c-5.7 2.6-20 2.7-25.8 0q-2.3-1.4.6-4.3Z" fill="var(--cushion, #ead0b0)" stroke="var(--wood, #996d53)" strokeWidth="1.25"/>
    <text x="21" y="20.3" textAnchor="middle" fill="var(--number, #5b2b37)" fontFamily="var(--serif, Georgia, serif)" fontWeight="600" fontSize="17.3">{number}</text>
    {occupied && <path d="m18.7 27.6 4.6 3m0-3-4.6 3" stroke="var(--number)" strokeWidth="1.3"/>}
    {selected && <path d="m17.9 28.7 2.1 1.8 4.2-3.3" stroke="var(--number)" strokeWidth="1.5"/>}
  </svg>;
}

export default function SeatPicker({ seat, occupiedSeats, onChoose }: SeatPickerProps) {
  const buttons = useRef<Array<HTMLButtonElement | null>>([]);
  const available = places.map(p => p.number).filter(n => !occupiedSeats.includes(n));
  const current = seat !== null && available.includes(seat) ? seat : null;
  function navigate(event: KeyboardEvent<HTMLButtonElement>, number: number) {
    const index = available.indexOf(number);
    let next: number;
    switch (event.key) {
      case 'ArrowRight': case 'ArrowDown': next = available[(index + 1) % available.length]; break;
      case 'ArrowLeft': case 'ArrowUp': next = available[(index + available.length - 1) % available.length]; break;
      case 'Home': next = available[0]; break;
      case 'End': next = available[available.length - 1]; break;
      default: return;
    }
    event.preventDefault();
    buttons.current[next - 1]?.focus();
    onChoose(next);
  }
  return <div className={styles.picker}>
    <div className={styles.plan} role="radiogroup" aria-label="Choose a chair">
      <TablePlan/>
      {places.map(({ number, x, y, side, depth }, index) => {
        const occupied = occupiedSeats.includes(number);
        const selected = number === current;
        return <button key={number} type="button" role="radio" aria-checked={selected} aria-label={`Chair ${number}${occupied ? ', occupied' : ''}`} title={`Chair ${number}${occupied ? ' · occupied' : selected ? ' · selected' : ''}`} disabled={occupied} tabIndex={number === (current ?? available[0]) ? 0 : -1} data-selected={selected} ref={element => { buttons.current[index] = element; }} className={styles.seat} style={{ left: `${x / 380 * 100}%`, top: `${y / 205 * 100}%`, '--tilt': `${side * depth * -21}deg` } as CSSProperties} onClick={() => onChoose(number)} onKeyDown={event => navigate(event, number)}>
          <Chair number={number} occupied={occupied} selected={selected}/>
        </button>;
      })}
    </div>
    <div className={styles.legend} aria-label="Seating legend">
      <span><i className={styles.open} aria-hidden="true"/>Available</span><span><i className={styles.chosen} aria-hidden="true">✓</i>Your chair</span><span><i className={styles.occupied} aria-hidden="true">×</i>Occupied</span>
    </div>
    <span className={styles.srOnly} role="status">{current ? `Chair ${current} selected.` : !available.length ? 'All chairs are occupied.' : ''}</span>
  </div>;
}
