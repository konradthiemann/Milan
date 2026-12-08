"use client";

import { useEffect } from "react";

/** Registriert den Service Worker (PWA, Basis fuer spaetere TWA im Play Store). */
export function ServiceWorker(): null {
  useEffect(() => {
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }
  }, []);
  return null;
}
