"use client";

import { useEffect, useState } from "react";

import { Notice } from "./Notice";

export interface FlashParams {
  msg?: string;
  err?: string;
}

/**
 * Kurze Rueckmeldung nach einer Aktion. Erfolgsmeldungen verschwinden nach
 * 3 s, Fehler nach 8 s; die Meldung wird auch aus der URL entfernt, damit sie
 * beim Neuladen nicht wieder auftaucht.
 */
export function Flash({ msg, err }: FlashParams): JSX.Element | null {
  const [visible, setVisible] = useState(true);
  const text = err ?? msg;

  useEffect(() => {
    if (!text) return;
    setVisible(true);
    const url = new URL(window.location.href);
    if (url.searchParams.has("msg") || url.searchParams.has("err")) {
      url.searchParams.delete("msg");
      url.searchParams.delete("err");
      window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
    }
    const id = window.setTimeout(() => setVisible(false), err ? 8000 : 3000);
    return () => window.clearTimeout(id);
  }, [text, err]);

  if (!text || !visible) return null;
  return <Notice tone={err ? "danger" : "ok"}>{text}</Notice>;
}
