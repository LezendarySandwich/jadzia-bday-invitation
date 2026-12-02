import type { Metadata } from "next";
import GuestList from "./GuestList";
import styles from "./admin.module.css";

export const metadata: Metadata = { title: "Guest list · Jadzia’s birthday dinner" };

export default function AdminPage() {
  return (
    <main className={styles.page}>
      <article className={styles.sheet}>
        <header>
          <p className={styles.kicker}>Jadzia’s birthday dinner</p>
          <h1>Guest list</h1>
          <p className={styles.date}>Saturday 12 December 2026</p>
        </header>
        <GuestList />
      </article>
    </main>
  );
}
