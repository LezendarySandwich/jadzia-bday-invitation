"use client";

import { useEffect, useRef, useState } from "react";
import DiningScene from "./scene/DiningScene";
import Envelope from "./stationery/Envelope";
import FoilCard from "./stationery/FoilCard";
import PlaceEditor from "./places/PlaceEditor";
import SeatPicker from "./places/SeatPicker";
import MenuComparison from "./MenuComparison";
import Books from "./Books";
import useSupperAudio from "./experience/useSupperAudio";
import {
  useGuest,
  type Change,
  type Ink,
  type Venue,
} from "./experience/useGuest";

type Panel = "sealed" | "invite" | "custom" | "pick" | "table" | "reply";
const seats = Array.from({ length: 10 }, (_, i) => i + 1);

function SoundGlyph({ on }: { on: boolean }) {
  return (
    <svg
      aria-hidden="true"
      width="19"
      height="18"
      viewBox="0 0 24 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
    >
      <path d="M2 8h4l5-4v12l-5-4H2Z" />
      {on ? (
        <>
          <path d="M15 6q4 4 0 8m3-11q7 7 0 14" />
        </>
      ) : (
        <path d="m16 7 5 6m0-6-5 6" />
      )}
    </svg>
  );
}
function Flourish() {
  return (
    <div className="flourish" aria-hidden="true">
      <span />✧<span />
    </div>
  );
}
function EventLine() {
  return (
    <p className="event-line">
      Saturday 12 December · Around 8 pm · East London
    </p>
  );
}

export default function Invitation() {
  const guest = useGuest(),
    audio = useSupperAudio();
  const v = guest.view;
  const [panel, setPanel] = useState<Panel>("sealed");
  const [cracking, setCracking] = useState(false);
  const [name, setName] = useState("");
  const [signature, setSignature] = useState<Ink>([]);
  const [seat, setSeat] = useState<number | null>(null);
  const [celebration, setCelebration] = useState(0);
  const [openMenu, setOpenMenu] = useState<Venue | null>(null);
  const [copyStatus, setCopyStatus] = useState("");
  const [manualLink, setManualLink] = useState("");
  const [seatError, setSeatError] = useState("");
  const panelTitle = useRef<HTMLHeadingElement>(null);
  const initialGuest = useRef(false);
  const pendingPanel = useRef<Panel | null>(null);
  const firstFree = seats.find((n) => !v.occupiedSeats.includes(n)) ?? null;
  const draftSeat = seat ?? v.seat ?? firstFree;
  const editing = panel === "custom" || panel === "pick" || panel === "table";
  const sceneStage =
    panel === "sealed" && !cracking
      ? "sealed"
      : panel === "table"
        ? "preview"
        : editing
          ? "seating"
          : panel === "reply" && v.rsvp === "yes"
            ? "seated"
            : "invite";
  const sceneSeat = editing ? draftSeat : panel === "reply" ? v.seat : null;

  useEffect(() => {
    if (!guest.ready || initialGuest.current) return;
    initialGuest.current = true;
    setName(v.name);
    setSignature(v.signature);
    setSeat(v.seat);
    if (pendingPanel.current === "invite" && v.rsvp) setPanel("reply");
  }, [guest.ready, v.name, v.signature, v.seat, v.rsvp]);

  function go(where: Panel) {
    pendingPanel.current = where;
    setPanel(where);
    setSeatError("");
    guest.clearError();
    requestAnimationFrame(() => {
      window.scrollTo({ top: 0, behavior: "instant" });
      panelTitle.current?.focus({ preventScroll: true });
    });
  }
  function edit(where: "custom" | "pick" | "invite") {
    if (panel === "reply") {
      setName(v.name);
      setSignature(v.signature);
      setSeat(v.seat);
    }
    go(where);
  }
  async function save(change: Change) {
    const data = await guest.send(change);
    if (!data) return;
    if ("rsvp" in change) {
      if (data.rsvp === "yes" && (v.rsvp !== "yes" || v.seat !== data.seat)) {
        setCelebration((previous) => previous + 1);
        audio.play("glass");
      }
      setName(data.name);
      setSignature(data.signature);
      setSeat(data.seat);
      setOpenMenu(null);
      go("reply");
    }
  }
  function accept() {
    const chosen = draftSeat;
    if (!chosen || v.occupiedSeats.includes(chosen)) {
      go("pick");
      setSeatError(
        chosen
          ? "Please choose an available chair."
          : "All ten chairs are taken. Check back if someone changes their reply.",
      );
      return;
    }
    void save({ rsvp: "yes", seat: chosen, name: name.trim(), signature });
  }
  async function copyLink() {
    const url = guest.link();
    try {
      await navigator.clipboard.writeText(url);
      setCopyStatus("Personal invitation link copied.");
    } catch {
      setManualLink(url);
      setCopyStatus(
        "Copy this private link to open your reply on another device.",
      );
    }
  }
  const feedback = (guest.error || seatError) && (
    <div className="feedback" role="alert">
      {guest.error || seatError}{" "}
      {guest.retry ? (
        <button disabled={guest.busy} onClick={() => void save(guest.retry!)}>
          Try again
        </button>
      ) : !guest.ready ? (
        <button onClick={() => void guest.refresh(true)}>Try again</button>
      ) : guest.error && panel !== "pick" ? (
        <button onClick={() => go("pick")}>Choose a seat</button>
      ) : null}
    </div>
  );
  const disabled = guest.busy || !guest.ready;
  const busyLabel = guest.busy ? "Saving…" : undefined;

  return (
    <div className={"supper-app panel-" + panel}>
      <div className="world">
        <DiningScene
          stage={sceneStage}
          seat={sceneSeat}
          name={editing ? name : v.name}
          signature={editing ? signature : v.signature}
          celebration={celebration}
          occupiedSeats={v.occupiedSeats}
          onSeatPick={(n) => {
            setSeat(n);
            setSeatError("");
            guest.clearError();
          }}
        />
      </div>
      <div className="stage-shade" aria-hidden="true" />
      <div className="room-input" aria-hidden="true" />
      <header className="mast">
        <span className="brand">
          <span aria-hidden="true" className="cypher">
            J
          </span>
          Jadzia’s birthday dinner
        </span>
        <button
          type="button"
          className="sound"
          aria-pressed={audio.audible}
          onClick={() => void audio.toggle()}
        >
          <SoundGlyph on={audio.audible} />
          {audio.audible ? "Sound on" : "Sound off"}
        </button>
      </header>
      <main className="stage" id="invitation">
        <div className="station">
          {panel === "sealed" && (
            <section className="ritual" aria-labelledby="sealed-title">
              <p className="eyebrow">
                <span /> From Sanskar Mani
              </p>
              <h1 id="sealed-title">
                You’re <em>invited.</em>
              </h1>
              <Envelope
                onCrack={() => {
                  setCracking(true);
                  audio.play("paper");
                }}
                onOpen={() => go(v.rsvp ? "reply" : "invite")}
              />
              <p className="seal-hint">
                <span aria-hidden="true">✧</span> Break the wax seal
              </p>
            </section>
          )}
          {panel === "invite" && (
            <FoilCard>
              <article className="letter paper">
                <div className="letter-inner">
                  <p className="paper-kicker">An invitation to dinner</p>
                  <h1 ref={panelTitle} tabIndex={-1}>
                    <em className="foil-title">Jadzia’s</em>
                    <span>26th birthday dinner</span>
                  </h1>
                  <Flourish />
                  <div className="date">
                    <time dateTime="2026-12-12">Saturday 12 December 2026</time>
                    <p>Around 8 pm · East London</p>
                  </div>
                  <p className="note">
                    Come dress up, share a meal and celebrate Jadzia with us.
                    There’ll be ten around the table, and I’d love you to be one
                    of them.
                  </p>
                  <p className="signature">Love, Sanskar</p>
                  <div className="actions">
                    <button
                      className="primary"
                      onClick={accept}
                      disabled={disabled}
                      aria-pressed={v.rsvp === "yes"}
                    >
                      {busyLabel ?? "I’ll be there"}
                    </button>
                    <button
                      className="secondary"
                      onClick={() =>
                        void save({ rsvp: "no", name: name.trim(), signature })
                      }
                      disabled={disabled}
                      aria-pressed={v.rsvp === "no"}
                    >
                      Can’t make it
                    </button>
                  </div>
                  <div className="paper-links">
                    <button
                      disabled={!guest.ready}
                      onClick={() => edit("custom")}
                    >
                      Personalise your place card
                    </button>
                    <button
                      disabled={!guest.ready}
                      onClick={() => edit("pick")}
                    >
                      Choose your seat
                    </button>
                  </div>
                  {feedback}
                </div>
              </article>
            </FoilCard>
          )}
          {(panel === "custom" || panel === "pick") && (
            <section className="workbench paper">
              <div className="work-head">
                <p className="paper-kicker">Jadzia’s birthday dinner</p>
                <button
                  className="back"
                  onClick={() => go(v.rsvp ? "reply" : "invite")}
                >
                  Back
                </button>
              </div>
              <h1 ref={panelTitle} tabIndex={-1}>
                {panel === "custom" ? "Your place card" : "Choose your seat"}
              </h1>
              <div className="work-tabs" aria-label="Personalise your place">
                <button
                  aria-pressed={panel === "custom"}
                  onClick={() => go("custom")}
                >
                  Place card
                </button>
                <button
                  aria-pressed={panel === "pick"}
                  onClick={() => go("pick")}
                >
                  Seating plan
                </button>
              </div>
              {panel === "custom" ? (
                <PlaceEditor
                  name={name}
                  signature={signature}
                  onChange={(n, ink) => {
                    setName(n);
                    setSignature(ink);
                  }}
                />
              ) : (
                <SeatPicker
                  seat={draftSeat}
                  occupiedSeats={v.occupiedSeats}
                  onChoose={(n) => {
                    setSeat(n);
                    setSeatError("");
                    guest.clearError();
                  }}
                />
              )}
              {panel === "pick" && (
                <p className="scene-hint">
                  Choose a chair on the plan or tap one in the room.
                </p>
              )}
              <div className="work-actions">
                <button className="secondary" onClick={() => go("table")}>
                  Preview at the table
                </button>
                <button
                  className="primary"
                  disabled={disabled}
                  onClick={accept}
                >
                  {busyLabel ??
                    (v.rsvp === "yes" ? "Save my place" : "I’ll be there")}
                </button>
              </div>
              {feedback}
            </section>
          )}
          {panel === "table" && (
            <section className="table-caption">
              <p className="eyebrow">Place card preview</p>
              <h1 ref={panelTitle} tabIndex={-1}>
                {draftSeat ? "Seat " + draftSeat : "Your place"}
              </h1>
              <div className="preview-controls">
                <button onClick={() => go("custom")}>Edit place card</button>
                <button onClick={() => go("pick")}>Choose a seat</button>
                <button
                  className="confirm-dark"
                  onClick={accept}
                  disabled={disabled}
                >
                  {busyLabel ??
                    (v.rsvp === "yes" ? "Save my place" : "I’ll be there")}
                </button>
              </div>
              {feedback}
            </section>
          )}
          {panel === "reply" && (
            <section className="receipt paper">
              <p className="paper-kicker">
                {v.rsvp === "yes" && v.seat
                  ? "Seat " + v.seat + " · East London"
                  : "A note from Sanskar"}
              </p>
              <h1 ref={panelTitle} tabIndex={-1}>
                {v.rsvp === "yes"
                  ? "We’ve saved you a seat."
                  : "We’ll miss you."}
              </h1>
              {v.rsvp === "yes" ? (
                <>
                  <p className="reply-note">
                    {v.name ? (
                      <>
                        <em>{v.name}</em>, help us choose where to celebrate.
                      </>
                    ) : (
                      "Help us choose where to celebrate."
                    )}
                  </p>
                  <Books vote={v.vote} counts={v.counts} onOpen={setOpenMenu} />
                </>
              ) : (
                <p className="reply-note">
                  Thanks for letting me know. <em>Love, Sanskar</em>
                </p>
              )}
              <EventLine />
              <div className="paper-links reply-links">
                {v.rsvp === "yes" && (
                  <button
                    onClick={() => {
                      setName(v.name);
                      setSignature(v.signature);
                      setSeat(v.seat);
                      go(v.seat ? "table" : "pick");
                    }}
                  >
                    {v.seat ? "See my place" : "Choose a seat"}
                  </button>
                )}
                <button onClick={() => edit("invite")}>Edit my RSVP</button>
                <button onClick={() => void copyLink()}>
                  Copy my personal link
                </button>
              </div>
              <span role="status">{copyStatus}</span>
              {manualLink && (
                <input
                  aria-label="Your private invitation link"
                  readOnly
                  value={manualLink}
                  onFocus={(e) => e.target.select()}
                />
              )}
              {!openMenu && feedback}
            </section>
          )}
        </div>
      </main>
      <footer>
        With love from Sanskar Mani.{" "}
        <span>Designed with a little help from ChatGPT.</span>
      </footer>
      {v.rsvp === "yes" && (
        <MenuComparison
          venue={openMenu}
          onOpen={setOpenMenu}
          onClose={() => setOpenMenu(null)}
          vote={v.vote}
          counts={v.counts}
          busy={guest.busy}
          onVote={(vote) => void save({ vote })}
          feedback={feedback}
        />
      )}
    </div>
  );
}
