"use client";

import { type CSSProperties, useEffect, useLayoutEffect, useRef, useState } from "react";
import Studio from "./studio/Studio";
import { openingDurationMs, waxRelease, flapLift } from "./studio/envelope/timing";
import { extractFromCover } from "./stationery/extractSheet";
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
export default function Invitation() {
  const [panel, setPanel] = useState<Panel>("sealed");
  const guest = useGuest(panel === "table"),
    audio = useSupperAudio(),
    v = guest.view;
  const [wideView, setWideView] = useState(0);
  const [sceneReady, setSceneReady] = useState<boolean | null>(null);
  const tableOrigin = useRef<"reply" | "letter" | "sign">("letter");
  const opened = useRef(false);
  const entry = useRef<HTMLDetailsElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const cover = useRef<HTMLImageElement>(null);
  const [openingFromCover, setOpeningFromCover] = useState(false);
  useLayoutEffect(() => {
    if (panel !== "opening" || !openingFromCover || !sheet.current || !cover.current) return;
    const animation = extractFromCover(sheet.current, cover.current);
    if (animation) animation.finished.then(finishOpening, () => {});
    else finishOpening();
    return () => animation?.cancel();
  }, [panel, openingFromCover]);
  const [draftSeat, setDraftSeat] = useState<number | null>(null);
  const [name, setName] = useState(""),
    [signature, setSignature] = useState<Ink>([]);
  const [openMenu, setOpenMenu] = useState<Venue | null>(null);
  const [copyStatus, setCopyStatus] = useState(""),
    [manualLink, setManualLink] = useState("");
  const [seatError, setSeatError] = useState("");
  const title = useRef<HTMLHeadingElement>(null);
  const initialGuest = useRef(false);
  const paperTimer = useRef(0);
  const waxTimer = useRef(0);
  const firstFree = seats.find((n) => !v.occupiedSeats.includes(n)) ?? null;
  const disabled = guest.busy || !guest.ready;
  const candidate = draftSeat ?? v.seat;
  const taken = candidate !== null && v.occupiedSeats.includes(candidate);
  const selected = taken ? null : candidate;
  const availableCount =
    seats.length - v.occupiedSeats.length - (v.seat ? 1 : 0);

  useEffect(() => {
    if (!guest.ready || initialGuest.current) return;
    initialGuest.current = true;
    setName(v.name);
    setSignature(v.signature);
  }, [guest.ready, v.name, v.signature, v.rsvp]);
  useEffect(
    () => () => {
      clearTimeout(paperTimer.current);
      clearTimeout(waxTimer.current);
    },
    [],
  );

  function go(to: Panel) {
    if (to !== "opening") {
      clearTimeout(waxTimer.current);
      clearTimeout(paperTimer.current);
    }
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
    if (entry.current && !entry.current.open) entry.current.open = true;
    if (!Element.prototype.animate || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      audio.play("paper");
      go("letter");
      return;
    }
    setOpeningFromCover(sceneReady !== true);
    waxTimer.current = window.setTimeout(() => audio.play("wax"), openingDurationMs * waxRelease);
    paperTimer.current = window.setTimeout(() => audio.play("paper"), openingDurationMs * flapLift);
    go("opening");
  }
  function finishOpening() {
    setPanel(current => current === "opening" ? "letter" : current);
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
  async function save(change: Change) {
    const data = await guest.send(change);
    if (!data || !("rsvp" in change)) return;
    if (data.rsvp === "yes") audio.play("glass");
    setDraftSeat(data.seat);
    setName(data.name);
    setSignature(data.signature);
    setOpenMenu(null);
    go("reply");
  }
  function previewSeat(number: number) {
    if (disabled || v.occupiedSeats.includes(number)) return;
    if (number !== candidate) audio.play("match");
    guest.clearError();
    setSeatError("");
    setDraftSeat(number);
  }
  function confirmSeat() {
    if (disabled) return;
    if (selected === null) {
      setSeatError("Please choose an available seat.");
      return;
    }
    void save({ rsvp: "yes", seat: selected, name: name.trim(), signature });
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
        <button disabled={guest.busy} onClick={() => void save(guest.retry!)}>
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
      style={{ "--seal-opening-duration": openingDurationMs + "ms" } as CSSProperties}
      data-renderer={
        sceneReady === null ? "loading" : sceneReady ? "webgl" : "fallback"
      }
    >
      <div className="studio-world">
        <Studio
          stage={panel === "opening" && openingFromCover ? "letter" : panel}
          wideView={wideView}
          seat={panel === "table" ? selected : v.seat}
          confirmedSeat={v.seat}
          occupiedSeats={v.occupiedSeats}
          name={name}
          signature={signature}
          onSeal={breakSeal}
          onSeat={previewSeat}
          onOpened={finishOpening}
          onReady={ready => {
            setSceneReady(ready);
            if (!ready && !openingFromCover) finishOpening();
          }}
          busy={disabled}
        />
      </div>
      {((panel === "sealed" && sceneReady !== true) || (panel === "opening" && openingFromCover)) && (
        <picture className="first-paint" data-releasing={panel === "opening"} aria-hidden="true">
          <source
            media="(max-width:700px)"
            srcSet="/cover/first-look-mobile.webp"
          />
          <img ref={cover} src="/cover/first-look.webp" alt="" fetchPriority="high" />
        </picture>
      )}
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
            Jadzia’s birthday dinner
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
          {panel !== "table" && panel !== "reply" && (
            <details
              ref={entry}
              className="invitation-entry"
              open={panel !== "sealed"}
              onToggle={(e) => {
                if (e.currentTarget.open && panel === "sealed") breakSeal();
              }}
            >
              <summary className="entry-summary" role="button" aria-label="Open invitation"
                onClick={event => { event.preventDefault(); breakSeal(); }}>
                <span className="seal-prompt">
                  <span className="night-kicker">From Sanskar Mani</span>
                  <span className="break-seal">Open invitation</span>
                </span>
              </summary>
              <div className="unfolded">
                <div ref={sheet} className="letter-travel">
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
                    <article className="letter" aria-label="A letter from Sanskar">
                      <header className="letterhead">
                        <span>Sanskar Mani</span><span>East London</span>
                      </header>
                      <h1 ref={title} tabIndex={-1} className="salutation">Dear friend,</h1>
                      <p>I’d love you to join me for <em>Jadzia’s 26th birthday dinner</em> on <time dateTime="2026-12-12T20:00:00Z">Saturday 12 December 2026</time>, around 8 pm in East London.</p>
                      <p>Come dress up, share a meal and celebrate Jadzia with us. There’ll be ten around the table, and I’d love you to be one of them.</p>
                      <p className="letter-signoff">Love, <span>Sanskar</span></p>
                    </article>
                  </FlipLetter>
                </div>
                {panel !== "sign" && (
                  <section className="letter-response" aria-label="Reply to Sanskar">
                    <div className="actions">
                      <button
                        className="primary"
                        onClick={openTable}
                        disabled={disabled}
                      >
                        I’ll be there
                      </button>
                      <button
                        className="secondary"
                        disabled={disabled}
                        onClick={() =>
                          void save({
                            rsvp: "no",
                            name: name.trim(),
                            signature,
                          })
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
                    {v.rsvp && (
                      <button
                        className="return-reply"
                        onClick={() => go("reply")}
                      >
                        View my saved reply
                      </button>
                    )}
                    {feedback}
                  </section>
                )}
              </div>
            </details>
          )}
          {panel === "table" && (
            <section className="table-view" aria-label="Choose your seat">
              <header
                className={
                  selected ? "table-head visually-hidden" : "table-head"
                }
              >
                <p className="night-kicker">Dinner for ten</p>
                <h1 ref={title} tabIndex={-1}>
                  Choose your <em>seat.</em>
                </h1>
              </header>
              <div className="table-tray">
                <div className="seat-summary" role="status">
                  <strong>
                    {selected
                      ? "Seat " + String(selected).padStart(2, "0")
                      : "Your place at dinner"}
                  </strong>
                  <span>
                    {guest.busy
                      ? "Saving your RSVP…"
                      : taken
                        ? "That seat has just been taken. Please choose another."
                        : selected
                          ? v.seat === selected
                            ? "Your reserved seat."
                            : "Preview your place, then confirm your RSVP."
                          : availableCount
                            ? sceneReady === false
                              ? "Choose a seat below."
                              : "Tap a chair to preview it. Drag to look around."
                            : "All ten seats are reserved."}
                  </span>
                </div>
                <div className="table-tools">
                  <label className="seat-select">
                    <select
                      value={selected ?? ""}
                      aria-label="Choose a seat by number"
                      disabled={disabled || (!firstFree && !v.seat)}
                      onChange={(e) => {
                        if (e.target.value) previewSeat(Number(e.target.value));
                      }}
                    >
                      <option value="" disabled>
                        Choose by number
                      </option>
                      {seats.map((n) => (
                        <option
                          key={n}
                          value={n}
                          disabled={v.occupiedSeats.includes(n)}
                        >
                          Seat {n}
                          {v.occupiedSeats.includes(n)
                            ? " · taken"
                            : v.seat === n
                              ? " · yours"
                              : " · available"}
                        </option>
                      ))}
                    </select>
                  </label>
                  {selected ? (
                    <button
                      className="confirm"
                      disabled={disabled}
                      onClick={confirmSeat}
                    >
                      Confirm RSVP
                    </button>
                  ) : (
                    firstFree && (
                      <button
                        className="confirm"
                        disabled={disabled}
                        onClick={() => previewSeat(firstFree)}
                      >
                        Seat me anywhere
                      </button>
                    )
                  )}
                </div>
                <div className="table-secondary">
                  {selected && sceneReady && (
                    <button onClick={() => setWideView((n) => n + 1)}>
                      View whole table
                    </button>
                  )}
                  <button disabled={disabled} onClick={() => turn(true)}>
                    Personalise your place card
                  </button>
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
