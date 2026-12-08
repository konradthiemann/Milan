import type { Metadata, Viewport } from "next";

import { ServiceWorker } from "@/components/ServiceWorker";

import "./globals.css";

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
  themeColor: "#4f46e5"
};

export default function RootLayout({ children }: { children: React.ReactNode }): JSX.Element {
  return (
    <html lang="de">
      <body className="font-sans text-[0.9375rem] antialiased">
        {children}
        <ServiceWorker />
      </body>
    </html>
  );
}
