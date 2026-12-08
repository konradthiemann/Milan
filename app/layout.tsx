import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";

import { ServiceWorker } from "@/components/ServiceWorker";

import "./globals.css";

// Nunito (rund, gut lesbar), nur lateinischer Zeichensatz, ~40 kB, selbst gehostet.
const nunito = localFont({
  src: "../node_modules/@fontsource-variable/nunito/files/nunito-latin-wght-normal.woff2",
  weight: "400 900",
  variable: "--font-nunito",
  display: "swap"
});

export const metadata: Metadata = {
  title: "Milan",
  description: "Medienzeit-Tracker für Milan — Timer, Wochenübersicht und Elternbereich.",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icons/icon.svg", apple: "/icons/icon-192.png" },
  appleWebApp: { capable: true, title: "Milan", statusBarStyle: "default" }
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fcfaf5" },
    { media: "(prefers-color-scheme: dark)", color: "#1a1c24" }
  ]
};

export default function RootLayout({ children }: { children: React.ReactNode }): JSX.Element {
  return (
    <html lang="de" className={nunito.variable}>
      <body className="font-sans text-[0.9375rem] antialiased">
        {children}
        <ServiceWorker />
      </body>
    </html>
  );
}
