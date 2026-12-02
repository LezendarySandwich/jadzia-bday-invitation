"use client";
import { useCallback, useEffect, useRef, useState } from "react";

export type Venue = "cinnamon" | "cote";
export type Ink = number[][][];
export type View = {
  rsvp: "yes" | "no" | null;
  name: string;
  signature: Ink;
  seat: number | null;
  occupiedSeats: number[];
  vote: Venue | null;
  counts: Record<Venue, number>;
};
export type Change =
  | { rsvp: "yes" | "no"; name: string; signature: Ink; seat?: number }
  | { vote: Venue };
const empty: View = {
  rsvp: null,
  name: "",
  signature: [],
  seat: null,
  occupiedSeats: [],
  vote: null,
  counts: { cinnamon: 0, cote: 0 },
};
const key = "jadzia-invitation-id";
function identify() {
  const invite = new URLSearchParams(location.hash.slice(1)).get("invite");
  let saved: string | null = null;
  try {
    saved = localStorage.getItem(key);
  } catch {}
  const id =
    [invite, saved]
      .find((value) => value && /^[a-f0-9]{64}$/i.test(value))
      ?.toLowerCase() ??
    Array.from(crypto.getRandomValues(new Uint8Array(32)), (byte) =>
      byte.toString(16).padStart(2, "0"),
    ).join("");
  try {
    localStorage.setItem(key, id);
    if (invite) history.replaceState(null, "", location.pathname);
  } catch {
    history.replaceState(null, "", location.pathname + "#invite=" + id);
  }
  return id;
}
export function useGuest(atTable: boolean) {
  const id = useRef(""),
    writing = useRef(false),
    revision = useRef(0);
  const [view, setView] = useState<View>(empty),
    [ready, setReady] = useState(false),
    [busy, setBusy] = useState(false);
  const [error, setError] = useState(""),
    [retry, setRetry] = useState<Change | null>(null);
  const refresh = useCallback(async (initial = false) => {
    if (writing.current || !id.current) return;
    const stamp = ++revision.current;
    try {
      const response = await fetch("/api/guest", {
        headers: { "X-Guest-Token": id.current },
        cache: "no-store",
        signal: AbortSignal.timeout(15000),
      });
      if (!response.ok) throw new Error();
      const data: View = await response.json();
      if (stamp !== revision.current || writing.current) return;
      setView(data);
      setReady(true);
      if (initial) setError("");
    } catch {
      if (initial && stamp === revision.current)
        setError("Your reply couldn’t be loaded. Please try again.");
    }
  }, []);
  useEffect(() => {
    id.current = identify();
    void refresh(true);
    return () => {
      revision.current++;
    };
  }, [refresh]);
  useEffect(() => {
    if (atTable) void refresh();
    const visible = () => {
      if (!document.hidden) void refresh();
    };
    const timer = setInterval(visible, atTable ? 6500 : 25000);
    document.addEventListener("visibilitychange", visible);
    window.addEventListener("focus", visible);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", visible);
      window.removeEventListener("focus", visible);
    };
  }, [refresh, atTable]);
  async function send(action: Change): Promise<View | null> {
    if (writing.current || !ready) return null;
    writing.current = true;
    revision.current++;
    setBusy(true);
    setError("");
    setRetry(null);
    try {
      const res = await fetch("/api/guest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({ token: id.current, ...action }),
        signal: AbortSignal.timeout(15000),
      });
      const payload: unknown = await res.json();
      const conflict = payload as { occupiedSeats?: number[] };
      if (res.status === 409 && Array.isArray(conflict?.occupiedSeats)) {
        setView((previous) => ({
          ...previous,
          occupiedSeats: conflict.occupiedSeats!,
        }));
        setError("That chair has just been taken. Please choose another seat.");
        return null;
      }
      if (!res.ok) throw new Error();
      const data = payload as View;
      setView(data);
      return data;
    } catch {
      setRetry(action);
      setError("Your change couldn’t be confirmed. Please try again.");
      return null;
    } finally {
      writing.current = false;
      setBusy(false);
    }
  }
  return {
    view,
    ready,
    busy,
    error,
    retry,
    send,
    refresh,
    clearError: () => {
      setError("");
      setRetry(null);
    },
    link: () => location.origin + location.pathname + "#invite=" + id.current,
  };
}
