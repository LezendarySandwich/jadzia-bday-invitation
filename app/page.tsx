"use client";
import { useEffect, useRef, useState } from "react";
import MenuComparison from "./MenuComparison";
import Books from "./Books";
import GuestChair from "./GuestChair";
import { Bow, Icon } from "./Ornaments";

type Venue = "cinnamon" | "cote";
type Reply = "yes" | "no";
type View = { rsvp: Reply | null; name: string; vote: Venue | null; counts: Record<Venue,number> };
type Change = { rsvp: Reply; name: string } | { vote: Venue };
const empty: View = { rsvp: null, name: "", vote: null, counts: { cinnamon: 0, cote: 0 } };
const key = "jadzia-invitation-id";
function guestId() {
  const invite = new URLSearchParams(location.hash.slice(1)).get("invite");
  let saved: string | null = null;
  try { saved = localStorage.getItem(key); } catch {}
  const id = [invite, saved].find(value => value && /^[a-f0-9]{64}$/i.test(value))?.toLowerCase()
    ?? Array.from(crypto.getRandomValues(new Uint8Array(32)), byte => byte.toString(16).padStart(2, "0")).join("");
  try {
    localStorage.setItem(key, id);
    if (invite) history.replaceState(null, "", location.pathname);
  } catch {
    history.replaceState(null, "", location.pathname + "#invite=" + id);
  }
  return id;
}
async function read(id: string, signal?: AbortSignal): Promise<View> {
  const response = await fetch("/api/guest", { headers: { "X-Guest-Token": id }, cache: "no-store", signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(15000)]) : AbortSignal.timeout(15000) });
  if (!response.ok) throw new Error();
  return response.json();
}
export default function Invitation() {
  const token = useRef("");
  const active = useRef(false);
  const [view, setView] = useState<View>(empty);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(true);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState<Change | null>(null);
  const [seatMoment, setSeatMoment] = useState(false);
  const [editing, setEditing] = useState(false);
  const [openMenu, setOpenMenu] = useState<Venue | null>(null);
  const [copied, setCopied] = useState("");
  const [manualLink, setManualLink] = useState("");
  const [loadKey, setLoadKey] = useState(0);
  const receipt = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const controller = new AbortController();
    token.current = guestId();
    setBusy(true);
    read(token.current, controller.signal).then(data => {
      setView(data); setName(data.name); setError(""); setReady(true);
    }).catch(() => {
      if (!controller.signal.aborted) setError("Your reply couldn’t be loaded. Try again when you’re connected.");
    }).finally(() => { if (!controller.signal.aborted) setBusy(false); });
    return () => controller.abort();
  }, [loadKey]);
  useEffect(() => {
    if (!ready || view.rsvp !== "yes") return;
    let cancelled = false;
    let revision = 0;
    async function refresh() {
      if (document.hidden || active.current) return;
      const current = ++revision;
      try {
        const data = await read(token.current);
        if (!cancelled && !active.current && revision === current) {
          setView(previous => ({ ...previous, counts: data.counts }));
        }
      } catch { /* Keep the last confirmed tally until the next refresh. */ }
    }
    const timer = window.setInterval(refresh, 25000);
    window.addEventListener("focus", refresh);
    return () => { cancelled = true; clearInterval(timer); window.removeEventListener("focus", refresh); };
  }, [ready, view.rsvp, view.vote, busy]);
  async function save(change: Change) {
    if (!ready || active.current) return;
    active.current = true; setBusy(true); setError(""); setRetry(null);
    try {
      const response = await fetch("/api/guest", { method:"POST", headers: { "Content-Type":"application/json" }, cache:"no-store", body: JSON.stringify({ token:token.current, ...change }), signal: AbortSignal.timeout(15000) });
      if (!response.ok) throw new Error();
      const data: View = await response.json();
      setSeatMoment("rsvp" in change && data.rsvp === "yes" && view.rsvp !== "yes");
      setView(data); setName(data.name);
      if ("rsvp" in change) {
        setEditing(false); setOpenMenu(null);
        requestAnimationFrame(() => receipt.current?.focus({preventScroll: true}));
      }
    } catch {
      setRetry(change); setError("Your change couldn’t be confirmed. Please try again.");
    } finally { active.current = false; setBusy(false); }
  }
  async function copyLink() {
    const url = location.origin + location.pathname + "#invite=" + token.current;
    try { await navigator.clipboard.writeText(url); setCopied("Personal link copied."); }
    catch { setManualLink(url); setCopied("Copy this private link to open your reply on another device."); }
  }
  const showingInvite = !view.rsvp || editing;
  function editReply() {
    setEditing(true); setSeatMoment(false); setError(""); setRetry(null);
    requestAnimationFrame(() => document.getElementById("title")?.focus({preventScroll:true}));
  }
  const feedback = error && <div role="alert" className="feedback">{error} <button type="button" onClick={() => retry ? save(retry) : setLoadKey(n => n+1)} disabled={busy}>Try again</button></div>;
  return <>
    <header className="mast">
      <div className="mast-inner">
        <a href="#table" className="wordmark"><Bow/>A table for Jadzia</a>
        <span className="host-mark"><Icon name="mail"/>From Sanskar Mani</span>
      </div>
    </header>
    <main id="table">
      <section className={"dining-room" + (view.rsvp === "yes" && !editing ? " seated" : "") + (seatMoment ? " chairs-in" : "")} aria-label="Jadzia’s birthday table">
        <div className="tabletop"><picture>
          <source media="(max-width: 640px)" srcSet="/birthday-table-portrait.webp"/>
          <img src="/birthday-table-overhead.webp" alt="Looking down at Jadzia’s birthday table, with a cherry-pink candlelit cake, a scalloped plate and satin bows." width="1680" height="1120" fetchPriority="high"/>
        </picture></div>
        <div className="table-content">
          {showingInvite ? <div className="menu-paper letter">
            <div className="menu-print">
              <div className="salutation"><span/>You’re invited<span/></div>
              <h1 id="title" tabIndex={-1}><i>Jadzia’s</i><span>26th birthday dinner</span></h1>
              <div className="date-block"><time dateTime="2026-12-12">Saturday 12 December 2026</time><span>Around 8 pm · East London</span></div>
              <div className="letter-copy"><p><span className="full-note">Come dress up, share a meal and celebrate Jadzia with us. There’ll be ten around the table, and I’d love you to be one of them.</span><span className="short-note">Come dress up and celebrate Jadzia with me. There’s a place for you at our table of ten.</span></p><p className="signature">Love, Sanskar</p></div>
              <div className="rsvp">
                <div className="actions"><button className="yes" disabled={busy || !ready} aria-pressed={view.rsvp === "yes"} onClick={() => save({rsvp:"yes",name:name.trim()})}><Icon name="heart"/>I’ll be there</button><button className="no" disabled={busy || !ready} aria-pressed={view.rsvp === "no"} onClick={() => save({rsvp:"no",name:name.trim()})}>Can’t make it</button></div>
                <details className="name-details"><summary>Personalise your place card</summary><label htmlFor="name">First name <span>(optional)</span></label><input id="name" autoComplete="given-name" maxLength={40} value={name} onChange={e => setName(e.target.value)} placeholder="Your first name"/></details>
                {editing && <button className="plain-button" onClick={()=>{setEditing(false);setName(view.name);setError("");setRetry(null);requestAnimationFrame(()=>receipt.current?.focus())}}>Back to my reply</button>}
                {feedback}
              </div>
            </div>
          </div> : <div className={"seating" + (view.rsvp === "no" ? " declined" : "")}>
            <div className="placecard" ref={receipt} tabIndex={-1}>
              <div className="place-face"><Bow/>
                <h1>{view.rsvp === "yes" ? view.name || "Your seat" : "We’ll miss you."}</h1>
                <p>{view.rsvp === "yes" ? "We’ve saved you a seat." : "Thanks for letting me know. Love, Sanskar"}</p>
              </div>
            </div>
            {view.rsvp === "yes" && <>
              <h2 className="choose-title" id="poll-title">Help us choose where to celebrate.</h2>
              <Books vote={view.vote} counts={view.counts} onOpen={setOpenMenu}/>
            </>}
            <div className="reply-tools">
              <p>Saturday 12 December · Around 8 pm · East London</p>
              <div><button onClick={editReply}>Edit my RSVP</button><button onClick={copyLink}><Icon name="link"/>Copy my personal link</button></div>
              <span role="status">{copied}</span>{manualLink && <input aria-label="Your private invitation link" value={manualLink} readOnly onFocus={e=>e.target.select()}/>}
              {!openMenu && feedback}
            </div>
          </div>}
        </div>
        <GuestChair seated={!showingInvite && view.rsvp==="yes"} disabled={busy || !ready} onTakeSeat={()=>save({rsvp:"yes",name:name.trim()})}/>
      </section>
      {view.rsvp === "yes" && <MenuComparison venue={openMenu} onOpen={setOpenMenu} onClose={()=>setOpenMenu(null)} vote={view.vote} counts={view.counts} busy={busy} onVote={vote=>save({vote})} feedback={feedback}/>}
    </main>
    <footer><span>With love from <strong>Sanskar Mani.</strong></span><span>Designed with a little help from ChatGPT.</span></footer>
  </>;
}
