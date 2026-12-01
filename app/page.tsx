"use client";
import { useEffect, useRef, useState } from "react";
import MenuComparison from "./MenuComparison";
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
      if ("rsvp" in change) requestAnimationFrame(() => receipt.current?.focus());
    } catch {
      setRetry(change); setError("Your change couldn’t be confirmed. Please try again.");
    } finally { active.current = false; setBusy(false); }
  }
  async function copyLink() {
    const url = location.origin + location.pathname + "#invite=" + token.current;
    try { await navigator.clipboard.writeText(url); setCopied("Personal link copied."); }
    catch { setManualLink(url); setCopied("Copy this private link to open your reply on another device."); }
  }
  const feedback = error && <div role="alert" className="feedback">{error} <button type="button" onClick={() => retry ? save(retry) : setLoadKey(n => n+1)} disabled={busy}>Try again</button></div>;
  return <>
    <header className="mast"><div className="mast-inner"><a href="#invitation" className="wordmark"><Bow/>Jadzia’s birthday</a><nav aria-label="Invitation navigation"><a href="#invitation" aria-label="Invitation from Sanskar"><Icon name="mail"/>From Sanskar</a>{view.rsvp === "yes" && <a href="#poll-title">Dinner vote</a>}</nav></div></header>
    <main id="invitation">
      <section className="folio" aria-labelledby="title">
        <div className="painting"><img src="/candlelit-table.webp" alt="A pink birthday cake, candlelit brass candlesticks and champagne coupes on a table draped with a lavender ribbon." width="1122" height="1402" fetchPriority="high"/><div className="art-lines" aria-hidden="true"/></div>
        <div className="letter"><div className="letter-inner">
          <div className="salutation"><span/> You’re invited <span/></div>
          <h1 id="title"><i>Jadzia’s</i><span>26th birthday dinner</span></h1>
          <div className="ribbon-divider"><span/><Bow/><span/></div>
          <p className="note">I’d love for you to join us for an evening of dressing up, sharing a meal and celebrating Jadzia. There’ll be ten of us around the table, and I hope you’ll be one of them.</p>
          <p className="signature">Love, Sanskar</p>
          <div className="when"><span><Icon name="calendar"/><time dateTime="2026-12-12">Saturday 12 December 2026</time></span><span><Icon name="clock"/>Around 8 pm</span><span><Icon name="pin"/>East London</span><small>London time · We’ll choose the restaurant together.</small></div>
          <div className="rsvp">
            <div className="actions"><button className="yes" disabled={busy || !ready} aria-pressed={view.rsvp === "yes"} onClick={() => save({rsvp:"yes",name:name.trim()})}><Icon name={view.rsvp==="yes"?"check":"heart"}/>I’ll be there</button><button className="no" disabled={busy || !ready} aria-pressed={view.rsvp === "no"} onClick={() => save({rsvp:"no",name:name.trim()})}>{view.rsvp==="no" && <Icon name="check"/>}Can’t make it</button></div>
            <details className="name-details"><summary>Personalise your place card</summary><label htmlFor="name">First name <span>(optional)</span></label><input id="name" autoComplete="given-name" maxLength={40} value={name} onChange={e => setName(e.target.value)} placeholder="Your first name"/>{view.rsvp && <button className="text-button" disabled={busy} onClick={() => save({rsvp:view.rsvp!,name:name.trim()})}>Save name</button>}</details>
            {(!retry || "rsvp" in retry) && feedback}
          </div>
        </div></div>
      </section>
      {view.rsvp && <section className="response-panel"><div className={'placecard '+(seatMoment?'unfold':'')} ref={receipt} tabIndex={-1}><div className="place-ornament"><Bow/></div><div><h2>{view.rsvp==="yes" ? (view.name ? view.name + ", we’ve saved you a seat." : "We’ve saved you a seat.") : "Thanks for letting me know."}</h2><p>{view.rsvp==="yes"?"Help pick the restaurant below. You can change your reply any time.":"We’ll miss you. If your plans change, you can update your reply above."}</p></div></div><div className="personal"><button onClick={copyLink}><Icon name="link"/>Copy my personal link</button><span role="status">{copied}</span>{manualLink && <input aria-label="Your private invitation link" value={manualLink} readOnly onFocus={e=>e.target.select()}/>}</div></section>}
      {view.rsvp === "yes" && <div className="comparison"><MenuComparison vote={view.vote} counts={view.counts} busy={busy} onVote={vote=>save({vote})}/>{retry && "vote" in retry && feedback}</div>}
    </main>
    <footer><Bow/><p>With love from <strong>Sanskar Mani.</strong></p><p>Designed with a little help from ChatGPT.</p></footer>
  </>;
}
