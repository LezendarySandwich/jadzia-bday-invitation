"use client";

import styles from "./books.module.css";

type Venue = "cinnamon" | "cote";

type BooksProps = {
  votes: Venue[];
  counts: Record<Venue, number>;
  onOpen: (venue: Venue) => void;
};

const books = [
  { id: "cinnamon", name: "Cinnamon Kitchen City", photo: "/restaurants/cinnamon-kitchen-city.webp", lines: ["Cinnamon", "Kitchen City"] },
  { id: "cote", name: "Côte St Katharine Docks", photo: "/restaurants/cote-st-katharine-docks.webp", lines: ["Côte", "St Katharine", "Docks"] },
] as const;

function Lotus() {
  return (
    <svg aria-hidden="true" viewBox="0 0 68 42" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M34 32c-8-5-10-13 0-27 10 14 8 22 0 27Z" />
      <path d="M30 30c-9-2-15-8-16-19 8 2 13 6 15 11m9 8c9-2 15-8 16-19-8 2-13 6-15 11" />
      <path d="M32 32c-10 2-19-2-25-11 7-1 13 0 18 4m11 7c10 2 19-2 25-11-7-1-13 0-18 4m-19 10c6 0 9-1 10-2 1 1 4 2 10 2" />
      <circle cx="34" cy="38" r="1" fill="currentColor" stroke="none"/>
    </svg>
  );
}

function Shell() {
  return (
    <svg aria-hidden="true" viewBox="0 0 68 42" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M29 32C18 29 7 22 10 17c.5-1.5 2-2.4 4-2.5C13 10 17 8 21 9c1-5 6-6 10-4 2-3 5-3 7 0 4-2 9-1 10 4 4-1 8 2 7 5.5 5 1 6 5 2 8C52 27 45 30 39 32l2 4H27l2-4Z" />
      <path d="M14 14.5 30 30M21 9l11 21m-.5-25L34 30m4-25-3 25m13-21L37 30m18-15.5L39 30M27 37h14"/>
    </svg>
  );
}

export default function Books({ votes, counts, onOpen }: BooksProps) {
  return (
    <div className={styles.pair} role="group" aria-label="Restaurant menus">
      {books.map((book) => (
        <div className={styles.item} key={book.id}>
          <button type="button" className={styles.book + " " + styles[book.id]}
            aria-label={"Open menu for " + book.name + (votes.includes(book.id) ? ", your current vote" : "")}
            onClick={() => onOpen(book.id)}>
            <span className={styles.face} aria-hidden="true">
              <span className={styles.border}>
                <span className={styles.motif}>{book.id === "cinnamon" ? <Lotus /> : <Shell />}</span>
                <span className={styles.window}><img src={book.photo} alt="" width={160} height={80} /></span>
                <span className={styles.title}>{book.lines.map((line) => <span key={line}>{line}</span>)}</span>
                <span className={styles.action}>Open menu</span>
              </span>
            </span>
            {votes.includes(book.id) && <span className={styles.ribbon} aria-hidden="true">
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="m3.5 8 3 3 6-7"/></svg>
            </span>}
          </button>
          <span className={styles.tally} aria-live="polite" aria-atomic="true"><span className={styles.srOnly}>{book.name}, </span>{counts[book.id]} {counts[book.id] === 1 ? "vote" : "votes"}</span>
        </div>
      ))}
    </div>
  );
}
