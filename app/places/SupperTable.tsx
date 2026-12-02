"use client";

import { useRef, useState } from "react";
import type { CSSProperties, KeyboardEvent } from "react";
import { Candlepiece, Setting, WalnutGrain } from "./TableDetails";
import PlaceEditor from "./PlaceEditor";
import type { Ink } from "./drawInk";
import styles from "./SupperTable.module.css";

type Props = {
  seat: number | null;
  occupiedSeats: number[];
  name: string;
  signature: Ink;
  onChoose: (n: number) => void;
  onChange: (name: string, ink: Ink) => void;
  initialEdit: boolean;
  busy: boolean;
};
const places = Array.from({ length: 10 }, (_, i) => ({
  number: i + 1,
  x: Math.sin((i * Math.PI) / 5),
  y: Math.cos((i * Math.PI) / 5),
}));
const position = (x: number, y: number): CSSProperties => ({
  left: `${x}%`,
  top: `${y}%`,
});

export default function SupperTable({
  seat,
  occupiedSeats,
  name,
  signature,
  onChoose,
  onChange,
  initialEdit,
  busy,
}: Props) {
  const [editing, setEditing] = useState(initialEdit);
  const buttons = useRef<Array<HTMLButtonElement | null>>([]);
  const editButton = useRef<HTMLButtonElement>(null);
  const available = places.filter((p) => !occupiedSeats.includes(p.number));
  const selected = available.find((p) => p.number === seat);
  const cardSeat = selected ?? (editing ? available[0] : undefined);
  const isEditing = editing && !!cardSeat;

  function navigate(event: KeyboardEvent<HTMLButtonElement>, number: number) {
    const index = available.findIndex((p) => p.number === number);
    let next: number;
    switch (event.key) {
      case "ArrowRight":
      case "ArrowDown":
        next = (index + 1) % available.length;
        break;
      case "ArrowLeft":
      case "ArrowUp":
        next = (index + available.length - 1) % available.length;
        break;
      case "Home":
        next = 0;
        break;
      case "End":
        next = available.length - 1;
        break;
      default:
        return;
    }
    event.preventDefault();
    buttons.current[available[next].number - 1]?.focus();
  }

  function finishEdit() {
    setEditing(false);
    requestAnimationFrame(() => editButton.current?.focus());
  }

  return (
    <div
      className={styles.supper}
      data-editing={isEditing}
      style={
        {
          "--paper-x": `${50 + (cardSeat?.x ?? 0) * 29}%`,
          "--paper-y": `${50 + (cardSeat?.y ?? 0) * 25}%`,
        } as CSSProperties
      }
    >
      <div className={styles.viewport}>
        <div className={styles.camera}>
          <div className={styles.tabletop} aria-hidden="true">
            <WalnutGrain />
            <i />
          </div>
          {places.map((p) => (
            <div
              key={p.number}
              className={styles.setting}
              style={
                {
                  ...position(50 + p.x * 31.8, 50 + p.y * 27),
                  "--angle": `${(Math.atan2(-p.x, p.y) * 180) / Math.PI}deg`,
                } as CSSProperties
              }
            >
              <Setting />
            </div>
          ))}
          <div className={styles.candles}>
            <Candlepiece />
          </div>
          <div
            role="toolbar"
            aria-label="Choose your seat"
            className={styles.seats}
            inert={isEditing}
          >
            <div role="radiogroup" aria-label="Chairs">
              {places.map(({ number, x, y }) => {
                const occupied = occupiedSeats.includes(number);
                return (
                  <button
                    key={number}
                    ref={(el) => {
                      buttons.current[number - 1] = el;
                    }}
                    className={styles.chair}
                    data-occupied={occupied}
                    type="button"
                    role="radio"
                    aria-label={`Chair ${number}${occupied ? ", occupied" : ""}`}
                    aria-checked={selected?.number === number}
                    tabIndex={
                      number === (selected?.number ?? available[0]?.number)
                        ? 0
                        : -1
                    }
                    title={`Seat ${number}${occupied ? " · occupied" : ""}`}
                    disabled={occupied || busy}
                    style={position(50 + x * 46.1, 50 + y * 42.6)}
                    onClick={() => onChoose(number)}
                    onKeyDown={(e) => navigate(e, number)}
                  >
                    <span className={styles.medal}>
                      <span>{number}</span>
                    </span>
                    {occupied && (
                      <span aria-hidden="true" className={styles.seatMark}>
                        ×
                      </span>
                    )}
                    {!occupied && selected?.number === number && (
                      <span aria-hidden="true" className={styles.seatMark}>
                        ✓
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
      {cardSeat && (
        <PlaceEditor
          name={name}
          signature={signature}
          onChange={onChange}
          seat={cardSeat.number}
          editing={isEditing}
          onOpen={() => setEditing(true)}
          onDone={finishEdit}
        />
      )}
      {!isEditing && (
        <div className={styles.tableFooter}>
          <div className={styles.legend} aria-label="Seating legend">
            <span>
              <i />
              Available
            </span>
            <span>
              <i aria-hidden="true">✓</i>Your seat
            </span>
            <span>
              <i aria-hidden="true">×</i>Occupied
            </span>
          </div>
          {selected && (
            <button
              className={styles.editButton}
              type="button"
              ref={editButton}
              onClick={() => setEditing(true)}
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.15"
                strokeLinejoin="round"
              >
                <path d="m10 7 4 4-5 5-6 1 1-6zM10 7l4-4 4 4-4 4M3 17l5-5" />
                <circle cx="8.5" cy="11.5" r="1" />
              </svg>
              Edit place card
            </button>
          )}
        </div>
      )}
    </div>
  );
}
