"use client";

import { useEffect, useRef, useState } from "react";
import Studio from "./studio/Studio";
import FlipLetter from "./stationery/FlipLetter";
import MenuComparison from "./MenuComparison";
import Books from "./Books";
import useSupperAudio from "./experience/useSupperAudio";
import {
  useGuest,
  type Change,
  type Ink,
  type Venue,
} from "./experience/useGuest";

type Panel = "sealed" | "opening" | "letter" | "sign" | "table" | "reply";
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
  const [panel, setPanel] = useState<Panel>("sealed");
  const guest = useGuest(panel === "table"),
    audio = useSupperAudio(),
    v = guest.view;
  const [wideView, setWideView] = useState(0);
  const [sceneReady, setSceneReady] = useState<boolean | null>(null);
  const tableOrigin = useRef<"reply" | "letter" | "sign">("letter");
  const opened = useRef(false),
    revealed = useRef(false);
  const currentRsvp = useRef(v.rsvp);
  currentRsvp.current = v.rsvp;
  const revealTimer = useRef(0);
  const [name, setName] = useState(""),
    [signature, setSignature] = useState<Ink>([]);
  const [openMenu, setOpenMenu] = useState<Venue | null>(null);
  const [copyStatus, setCopyStatus] = useState(""),
    [manualLink, setManualLink] = useState("");
  const [seatError, setSeatError] = useState("");
  const title = useRef<HTMLHeadingElement>(null);
  const initialGuest = useRef(false);
  const paperTimer = useRef(0),
    retryFinishes = useRef(true);
  const firstFree = seats.find((n) => !v.occupiedSeats.includes(n)) ?? null;
  const disabled = guest.busy || !guest.ready;

  useEffect(() => {
    if (!guest.ready || initialGuest.current) return;
    initialGuest.current = true;
    setName(v.name);
    setSignature(v.signature);
    if (revealed.current && v.rsvp) setPanel("reply");
  }, [guest.ready, v.name, v.signature, v.rsvp]);
  useEffect(
    () => () => {
      clearTimeout(paperTimer.current);
      clearTimeout(revealTimer.current);
    },
    [],
  );

  function go(to: Panel) {
    guest.clearError();
    setSeatError("");
    setPanel(to);
    window.scrollTo({ top: 0, behavior: "instant" });
    if (to !== "sign")
      requestAnimationFrame(() =>
        title.current?.focus({ preventScroll: true }),
      );
  }
  function breakSeal() {
    if (opened.current) return;
    opened.current = true;
    audio.play("wax");
    paperTimer.current = window.setTimeout(() => audio.play("paper"), 200);
    setPanel("opening");
    revealTimer.current = window.setTimeout(
      () => {
        revealed.current = true;
        go(currentRsvp.current ? "reply" : "letter");
      },
      matchMedia("(prefers-reduced-motion: reduce)").matches ? 70 : 1180,
    );
  }
  function turn(over: boolean) {
    audio.play("paper");
    go(over ? "sign" : "letter");
  }
  function openTable() {
    tableOrigin.current =
      panel === "reply" ? "reply" : panel === "sign" ? "sign" : "letter";
    go("table");
  }
  async function save(change: Change, finish = true) {
    retryFinishes.current = finish;
    const data = await guest.send(change);
    if (!data || !("rsvp" in change)) return;
    if (change.rsvp === "yes") {
      if (finish) audio.play("glass");
      else if (data.seat !== v.seat) audio.play("match");
    }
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
        <button onClick={openTable}>Choose your seat</button>
      ) : null}
    </div>
  );

  return (
    <div
      className={"supper-app act-" + panel}
      data-renderer={
        sceneReady === null ? "loading" : sceneReady ? "webgl" : "fallback"
      }
    >
      <div className="studio-world">
        <Studio
          stage={panel}
          wideView={wideView}
          seat={v.seat}
          occupiedSeats={v.occupiedSeats}
          name={name}
          signature={signature}
          onSeal={breakSeal}
          onSeat={(n) => claim(n, false)}
          onReady={setSceneReady}
          busy={disabled}
        />
      </div>
      <header className="mast">
        {panel === "table" ? (
          <button
            className="nav-back"
            disabled={guest.busy}
            onClick={() => go(tableOrigin.current)}
          >
            Back
          </button>
        ) : (
          <span className="wordmark">
            <span className="wordmark-j" aria-hidden="true">
              J
            </span>
            Birthday Dinner
          </span>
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
          {(panel === "sealed" || panel === "opening") && (
            <section
              className="opening-act"
              aria-label="A sealed invitation from Sanskar Mani"
            >
              {sceneReady !== true && (
                <div className="fallback-monogram" aria-hidden="true">
                  <em>J</em>
                  <span>For you</span>
                </div>
              )}
              <div className="seal-prompt">
                <p className="night-kicker">From Sanskar Mani</p>
                <button
                  className="break-seal"
                  disabled={panel === "opening"}
                  onClick={breakSeal}
                >
                  {panel === "opening" ? "Opening…" : "Break the seal"}
                </button>
              </div>
            </section>
          )}
          {(panel === "letter" || panel === "sign") && (
            <div className="unfolded">
              <FlipLetter
                signing={panel === "sign"}
                name={name}
                signature={signature}
                onChange={(n, ink) => {
                  setName(n);
                  setSignature(ink);
                }}
                onBack={() => turn(false)}
                onTable={openTable}
              >
                <article className="letter">
                  <p className="paper-kicker">An invitation to dinner</p>
                  <h1 ref={title} tabIndex={-1}>
                    <em className="foil-title" data-foil-title>
                      Jadzia’s
                    </em>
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
                    <button disabled={disabled} onClick={openTable}>
                      Choose your seat
                    </button>
                    <i aria-hidden="true" />
                    <button disabled={disabled} onClick={() => turn(true)}>
                      Personalise your place card
                    </button>
                  </div>
                  {feedback}
                </article>
              </FlipLetter>
            </div>
          )}
          {panel === "table" && (
            <section className="table-view" aria-label="Choose your seat">
              <div className={v.seat ? "table-head visually-hidden" : "table-head"}>
                <p className="night-kicker">Jadzia’s birthday dinner</p>
                <h1 ref={title} tabIndex={-1}>
                  A candle for <em>you.</em>
                </h1>
              </div>
              <div className="table-tray">
                <p role="status">
                  {guest.busy
                    ? "Saving your place…"
                    : v.seat
                      ? "Seat " + v.seat + " is yours."
                      : !firstFree
                        ? "All ten seats are taken."
                        : sceneReady === false
                          ? "Choose an available seat to RSVP."
                          : "Drag to orbit. Tap an unlit candle to take your seat."}
                  {v.seat && sceneReady && (
                    <button
                      className="whole-table"
                      onClick={() => setWideView((n) => n + 1)}
                    >
                      View whole table
                    </button>
                  )}
                </p>
                <div className="table-tools">
                  <label className="seat-select">
                    <select
                      value={v.seat ?? ""}
                      aria-label="Choose a seat by number"
                      disabled={disabled || (!firstFree && !v.seat)}
                      onChange={(e) => {
                        if (e.target.value)
                          claim(Number(e.target.value), false);
                      }}
                    >
                      <option value="" disabled>
                        Seat list
                      </option>
                      {seats.map((n) => (
                        <option
                          value={n}
                          key={n}
                          disabled={v.occupiedSeats.includes(n)}
                        >
                          Seat {n}
                          {v.occupiedSeats.includes(n)
                            ? " · occupied"
                            : v.seat === n
                              ? " · yours"
                              : " · open"}
                        </option>
                      ))}
                    </select>
                  </label>
                  <button
                    className="table-link"
                    disabled={disabled}
                    onClick={() => turn(true)}
                  >
                    Personalise your place card
                  </button>
                  {v.seat && (
                    <button
                      className="confirm"
                      disabled={disabled}
                      onClick={() => claim(v.seat!, true)}
                    >
                      Confirm RSVP
                    </button>
                  )}
                </div>
                {feedback}
              </div>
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
                  <button onClick={openTable}>
                    {v.seat ? "See my place" : "Choose your seat"}
                  </button>
                )}
                <button onClick={() => go("letter")}>Edit my RSVP</button>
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
