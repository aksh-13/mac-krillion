import type { Metadata, Viewport } from "next";
import { Barlow, Barlow_Condensed } from "next/font/google";
import "./globals.css";

const body = Barlow({ subsets: ["latin"], weight: ["500", "700"], variable: "--font-body" });
const sign = Barlow_Condensed({ subsets: ["latin"], weight: ["600", "800"], variable: "--font-sign" });

export const metadata: Metadata = {
  title: "Macrillion: the daily McMaster dive",
  description: "Seven McMaster prompts a day, 25 seconds each. The rarer your answer, the deeper you sink, all the way to the reactor core.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#7a003c", interactiveWidget: "resizes-content" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-CA" className={`${body.variable} ${sign.variable}`}>
      <body>{children}</body>
    </html>
  );
}
