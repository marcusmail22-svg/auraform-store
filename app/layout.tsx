
import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import AnalyticsTracker from "./AnalyticsTracker";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "AURAFORM — Curated 4K Visual Vault",
  description: "Minimalist 4K digital wallpapers & curated visual collections.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className={`${inter.className} bg-[#09090B] text-zinc-100 antialiased selection:bg-white selection:text-black`}>
        <AnalyticsTracker />
        {children}
      </body>
    </html>
  );
}
