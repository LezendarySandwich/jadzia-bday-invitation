"use client";

import { useEffect, useState } from "react";
import { seatCount } from "../seating";
import styles from "./admin.module.css";

type Guest = { name: string; rsvp: "yes" | "no"; seat: number | null };
type View = { status: "loading" | "anonymous" | "forbidden" | "error" } | { status: "ready"; guests: Guest[] };

export default function GuestList() {
  const [view, setView] = useState<View>({ status: "loading" });
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    async function refresh() {
      try {
        const response = await fetch("/api/admin/rsvps", { cache: "no-store", signal: controller.signal });
        if (response.status === 401) setView({ status: "anonymous" });
        else if (response.status === 403) setView({ status: "forbidden" });
        else if (!response.ok) setView({ status: "error" });
        else {
          const guests: Guest[] = await response.json();
          if (!controller.signal.aborted) setView({ status: "ready", guests });
        }
      } catch {
        if (!controller.signal.aborted) setView({ status: "error" });
      }
    }
    void refresh();
    return () => controller.abort();
  }, [revision]);

  function reload() {
    setView({ status: "loading" });
    setRevision(value => value + 1);
  }

  if (view.status === "loading") return <p role="status">Loading guest list…</p>;
  if (view.status === "anonymous") return <>
    <p>Sign in with the site owner’s ChatGPT account to see the replies.</p>
    <a className={styles.action} href="/signin-with-chatgpt?return_to=%2Fadmin" target="_top">Sign in with ChatGPT</a>
  </>;
  if (view.status === "forbidden") return <>
    <p>This guest list is private to the site owner.</p>
    <a className={styles.action} href="/signout-with-chatgpt?return_to=%2Fadmin" target="_top">Switch account</a>
  </>;
  if (view.status !== "ready") return <>
    <p role="alert">The guest list couldn’t load.</p>
    <button className={styles.action} onClick={reload}>Try again</button>
  </>;

  return <>
    {(["yes", "no"] as const).map(reply => {
      const guests = view.guests.filter(guest => guest.rsvp === reply);
      const attending = reply === "yes";
      return (
        <section key={reply} className={styles.group}>
          <h2>{attending ? "Attending" : "Declined"} <span>{guests.length}{attending && ` of ${seatCount}`}</span></h2>
          {guests.length ? <ul>{guests.map((guest, index) => (
            <li key={index}>
              <span>{guest.name || "Name unavailable"}</span>
              {attending && <small>{guest.seat === null ? "Seat pending" : `Seat ${guest.seat}`}</small>}
            </li>
          ))}</ul> : <p>{attending ? "No one has accepted yet." : "No declines yet."}</p>}
        </section>
      );
    })}
    <button className={styles.action} onClick={reload}>Refresh guest list</button>
  </>;
}
