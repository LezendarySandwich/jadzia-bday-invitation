"use client";

import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import VelvetLight from "./VelvetLight";
import Envelope from "./stationery/Envelope";
import FoilCard from "./stationery/FoilCard";
import SupperTable from "./places/SupperTable";
import MenuComparison from "./MenuComparison";
import Books from "./Books";
import useSupperAudio from "./experience/useSupperAudio";
import {
  useGuest,
  type Change,
  type Ink,
  type Venue,
} from "./experience/useGuest";

type Panel = "sealed" | "invite" | "table" | "reply";
const seats = Array.from({ length: 10 }, (_, index) => index + 1);

function SoundGlyph({ on }: { on: boolean }) {
  return (
    <svg
      aria-hidden="true"
      width="19"
      height="16"
      viewBox="0 0 24 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.25"
      strokeLinecap="round"
    >
      <path d="M2 8h4l5-4v12l-5-4H2Z" />
      {on ? (
        <path d="M15 6q4 4 0 8m3-11q7 7 0 14" />
      ) : (
        <path d="m16 7 5 6m0-6-5 6" />
      )}
    </svg>
  );
}
function Ornament() {
  return (
    <svg
      className="ornament"
      aria-hidden="true"
      viewBox="0 0 116 16"
      fill="none"
      stroke="currentColor"
    >
      <path
        d="M1 8h37c8 0 9-5 16-5 5 0 11 4 9 8-2 5-12 2-12-3s8-8 15-4c6 4 10 4 13 4h36"
        strokeWidth=".85"
      />
      <path d="M44 11c7 0 14-9 19-8m-8 11c5 0 10-7 16-8" strokeWidth=".65" />
    </svg>
  );
}

export default function Invitation() {
  const guest = useGuest(),
    audio = useSupperAudio(),
    v = guest.view;
  const [panel, setPanel] = useState<Panel>("sealed");
  const [initialEdit, setInitialEdit] = useState(false);
  const tableOrigin = useRef<"reply" | "invite">("invite");
  const [name, setName] = useState(""),
    [signature, setSignature] = useState<Ink>([]);
  const [openMenu, setOpenMenu] = useState<Venue | null>(null);
  const [copyStatus, setCopyStatus] = useState(""),
    [manualLink, setManualLink] = useState("");
  const [seatError, setSeatError] = useState("");
  const title = useRef<HTMLHeadingElement>(null);
  const initialGuest = useRef(false),
    opened = useRef(false);
  const paperTimer = useRef(0),
    retryFinishes = useRef(true);
  const firstFree = seats.find((n) => !v.occupiedSeats.includes(n)) ?? null;
  const tableSeat = v.seat ?? (initialEdit ? firstFree : null);
  const disabled = guest.busy || !guest.ready;

  useEffect(() => {
    if (!guest.ready || initialGuest.current) return;
    initialGuest.current = true;
    setName(v.name);
    setSignature(v.signature);
    if (opened.current && v.rsvp) setPanel("reply");
  }, [guest.ready, v.name, v.signature, v.rsvp]);
  useEffect(() => () => clearTimeout(paperTimer.current), []);

  function go(to: Panel) {
    guest.clearError();
    setSeatError("");
    const commit = () => {
      flushSync(() => setPanel(to));
      window.scrollTo({ top: 0, behavior: "instant" });
      title.current?.focus({ preventScroll: true });
    };
    if (
      (panel === "table" || to === "table") &&
      document.startViewTransition &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      document.startViewTransition(commit);
    } else {
      commit();
    }
  }
  function openTable(edit: boolean) {
    tableOrigin.current = panel === "reply" ? "reply" : "invite";
    if (panel === "reply") {
      setName(v.name);
      setSignature(v.signature);
    }
    setInitialEdit(edit);
    go("table");
  }
  async function save(change: Change, finish = true) {
    retryFinishes.current = finish;
    const data = await guest.send(change);
    if (!data || !("rsvp" in change)) return;
    if (change.rsvp === "yes" && v.rsvp !== "yes") audio.play("glass");
    if (finish) {
      setName(data.name);
      setSignature(data.signature);
      setOpenMenu(null);
      go("reply");
    }
  }
  function claim(number: number, finish: boolean) {
    if (disabled) return;
    if (v.occupiedSeats.includes(number)) {
      setSeatError("That seat is taken. Choose an open place.");
      return;
    }
    if (!finish && number === v.seat) return;
    setSeatError("");
    void save(
      { rsvp: "yes", seat: number, name: name.trim(), signature },
      finish,
    );
  }
  function accept() {
    const chosen = v.seat ?? firstFree;
    if (chosen) {
      claim(chosen, true);
      return;
    }
    go("table");
    setSeatError(
      "All ten seats are taken. Check back if someone changes their reply.",
    );
  }
  async function copyLink() {
    const url = guest.link();
    try {
      await navigator.clipboard.writeText(url);
      setCopyStatus("Personal invitation link copied.");
    } catch {
      setManualLink(url);
      setCopyStatus("Copy this link to open your reply on another device.");
    }
  }
  const feedback = (guest.error || seatError) && (
    <div role="alert" className="feedback">
      {guest.error || seatError}{" "}
      {guest.retry ? (
        <button
          disabled={guest.busy}
          onClick={() => void save(guest.retry!, retryFinishes.current)}
        >
          Try again
        </button>
      ) : !guest.ready ? (
        <button onClick={() => void guest.refresh(true)}>Try again</button>
      ) : panel !== "table" && guest.error ? (
        <button onClick={() => openTable(false)}>Choose your seat</button>
      ) : null}
    </div>
  );

  return (
    <div className={"supper-app panel-" + panel}>
      <VelvetLight />
      <header className="mast">
        {panel === "table" && (
          <button
            type="button"
            className="back"
            disabled={guest.busy}
            onClick={() => go(tableOrigin.current)}
          >
            {tableOrigin.current === "reply"
              ? "Back to my reply"
              : "Back to invitation"}
          </button>
        )}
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
            <section className="ritual" aria-label="An invitation from Sanskar">
              <Envelope
                onCrack={() => {
                  audio.play("wax");
                  paperTimer.current = window.setTimeout(
                    () => audio.play("paper"),
                    125,
                  );
                }}
                onOpen={() => {
                  opened.current = true;
                  go(v.rsvp ? "reply" : "invite");
                }}
              />
              <p className="seal-hint">
                <span />
                Break the wax seal
                <span />
              </p>
            </section>
          )}
          {panel === "invite" && (
            <div className="unfolded">
              <FoilCard>
                <article className="letter paper">
                  <p className="paper-kicker">An invitation to dinner</p>
                  <h1 ref={title} tabIndex={-1}>
                    <em className="foil-title">Jadzia’s</em>
                    <span>26th birthday dinner</span>
                  </h1>
                  <Ornament />
                  <div className="date">
                    <time dateTime="2026-12-12">Saturday 12 December 2026</time>
                    <p>
                      Around 8 pm <b>·</b> East London
                    </p>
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
                    >
                      I’ll be there
                    </button>
                    <button
                      className="secondary"
                      disabled={disabled}
                      onClick={() =>
                        void save({ rsvp: "no", name: name.trim(), signature })
                      }
                    >
                      Can’t make it
                    </button>
                  </div>
                  <div className="paper-links">
                    <button
                      disabled={disabled}
                      onClick={() => openTable(false)}
                    >
                      Choose your seat
                    </button>
                    <i aria-hidden="true" />
                    <button disabled={disabled} onClick={() => openTable(true)}>
                      Personalise your place card
                    </button>
                  </div>
                  {feedback}
                </article>
              </FoilCard>
            </div>
          )}
          {panel === "table" && (
            <section className="table-view">
              <div className="table-head">
                <p className="night-kicker">Jadzia’s birthday dinner</p>
                <h1 ref={title} tabIndex={-1}>
                  A place at the <em>table.</em>
                </h1>
                <p className="table-instruction">
                  {initialEdit
                    ? "Write or sign your card, then save your place."
                    : v.seat
                      ? "Personalise your card or select another seat to move."
                      : "Choose an open seat to RSVP. You can change it later."}
                </p>
              </div>
              <SupperTable
                seat={tableSeat}
                occupiedSeats={v.occupiedSeats}
                name={name}
                signature={signature}
                initialEdit={initialEdit}
                busy={disabled}
                onChoose={(number) => claim(number, false)}
                onChange={(next, ink) => {
                  setName(next);
                  setSignature(ink);
                }}
              />
              <div className="table-actions">
                <span role="status">
                  {guest.busy
                    ? "Saving…"
                    : v.seat
                      ? "Seat " + v.seat + " is yours."
                      : !firstFree
                        ? "All ten seats are taken."
                        : tableSeat
                          ? "Seat " + tableSeat + " · preview"
                          : ""}
                </span>
                {tableSeat && (
                  <button
                    className="confirm"
                    disabled={disabled}
                    onClick={() => claim(tableSeat, true)}
                  >
                    {v.seat ? "Save my place" : "I’ll be there"}
                  </button>
                )}
              </div>
              {feedback}
            </section>
          )}
          {panel === "reply" && (
            <article className="receipt paper">
              <p className="paper-kicker">
                {v.rsvp === "yes" && v.seat
                  ? "Seat " + v.seat + " · East London"
                  : "A note from Sanskar"}
              </p>
              <h1 ref={title} tabIndex={-1}>
                {v.rsvp === "yes"
                  ? "We’ve saved you a seat."
                  : "We’ll miss you."}
              </h1>
              {v.rsvp === "yes" ? (
                <>
                  <p className="reply-note">
                    {v.name && (
                      <>
                        <em>{v.name}</em>,{" "}
                      </>
                    )}
                    {v.name ? "help" : "Help"} us choose where to celebrate.
                  </p>
                  <Books vote={v.vote} counts={v.counts} onOpen={setOpenMenu} />
                </>
              ) : (
                <>
                  <p className="reply-note">Thanks for letting me know.</p>
                  <p className="signature">Love, Sanskar</p>
                </>
              )}
              <p className="event-line">
                Saturday 12 December · Around 8 pm · East London
              </p>
              <div className="paper-links reply-links">
                {v.rsvp === "yes" && (
                  <button onClick={() => openTable(false)}>
                    {v.seat ? "See my place" : "Choose your seat"}
                  </button>
                )}
                <button onClick={() => go("invite")}>Edit my RSVP</button>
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
            </article>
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
