import type { MetadataRoute } from "next";

// PWA-Manifest. Grundlage fuer die spaetere Play-Store-Version als Trusted
// Web Activity (Bubblewrap): installierbar, standalone, Icons inkl. maskable.
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Milan – Medienzeit",
    short_name: "Milan",
    description: "Medienzeit-Tracker mit Timer, Wochenübersicht und Elternbereich.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    lang: "de",
    background_color: "#f5f7fc",
    theme_color: "#4f46e5",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" }
    ]
  };
}
