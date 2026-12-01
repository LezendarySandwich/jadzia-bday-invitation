import type { Metadata } from "next";
import "./fonts.css";
import "./globals.css";
import "./stationery.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://jadzias-birthday-supper.patientpearl4.chatgpt.site"),
  title: "Jadzia’s 26th Birthday Dinner · An invitation from Sanskar",
  description: "Join Sanskar for a candlelit birthday dinner for Jadzia in East London on Saturday 12 December 2026, around 8 pm.",
  icons: { icon: "/bow.svg" },
  openGraph: { title: "You’re invited to Jadzia’s 26th birthday dinner", description: "Saturday 12 December · Around 8 pm · East London", images: ["/candlelit-table.webp"] },
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en-GB"><body>{children}</body></html>;
}
