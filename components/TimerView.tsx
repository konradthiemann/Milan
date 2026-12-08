"use client";

import { useEffect, useRef, useState } from "react";

interface TimerViewProps {
  label: string;
  icon: string;
  mode: "TIMER" | "STOPWATCH";
  targetMinutes: number | null;
  startedAt: string;
  pausedAt: string | null;
  pausedMs: number;
  serverNow: string;
  /** Kulanz nach dem Alarm in Sekunden (siehe lib/rules.ts). */
  graceSeconds: number;
  children: React.ReactNode;
}

function fmt(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(Math.abs(totalSeconds)));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const mm = String(m).padStart(2, "0");
  const ss = String(sec).padStart(2, "0");
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

function beep(): void {
  try {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    [0, 0.4, 0.8].forEach((offset) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = 880;
      gain.gain.setValueAtTime(0.3, ctx.currentTime + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + offset + 0.3);
      osc.connect(gain).connect(ctx.destination);
      osc.start(ctx.currentTime + offset);
      osc.stop(ctx.currentTime + offset + 0.3);
    });
  } catch {
    // Kein Audio verfuegbar — Vibration/Anzeige reichen.
  }
}

/**
 * Zeigt den laufenden Timer. Die Wahrheit liegt auf dem Server (startedAt,
 * pausedMs); hier wird nur angezeigt und am Ziel Alarm gegeben. Ein Tick pro
 * Sekunde — bewusst sparsam fuer schwache Geraete.
 */
export function TimerView(props: TimerViewProps): JSX.Element {
  const skew = useRef(new Date(props.serverNow).getTime() - Date.now());
  const [now, setNow] = useState(() => Date.now() + skew.current);
  const alarmed = useRef(false);
  const [canNotify, setCanNotify] = useState(false);

  const paused = props.pausedAt !== null;
  useEffect(() => {
    if (paused) return;
    const id = window.setInterval(() => setNow(Date.now() + skew.current), 1000);
    return () => window.clearInterval(id);
  }, [paused]);

  useEffect(() => {
    setCanNotify(typeof Notification !== "undefined" && Notification.permission === "default");
  }, []);

  const end = props.pausedAt ? new Date(props.pausedAt).getTime() : now;
  const elapsed = (end - new Date(props.startedAt).getTime() - props.pausedMs) / 1000;
  const target = props.targetMinutes !== null ? props.targetMinutes * 60 : null;
  const over = target !== null && elapsed >= target;
  const graceLeft = target !== null ? Math.ceil(target + props.graceSeconds - elapsed) : 0;
  const inGrace = over && graceLeft > 0;
  const display = props.mode === "TIMER" && target !== null ? target - elapsed : elapsed;

  useEffect(() => {
    document.title = `${over ? "⏰ " : ""}${fmt(display)} · ${props.label}`;
    if (over && !alarmed.current && !paused) {
      alarmed.current = true;
      beep();
      navigator.vibrate?.([400, 200, 400, 200, 400]);
      if (typeof Notification !== "undefined" && Notification.permission === "granted") {
        new Notification("Zeit ist um!", { body: `${props.label}: bitte jetzt ausschalten.` });
      }
    }
  }, [over, display, paused, props.label]);

  return (
    <section className={`card flex flex-col items-center gap-2 py-4 xs:gap-3 xs:py-5 ${over ? "border-danger bg-danger-soft" : ""}`}>
      <div className="text-sm font-semibold">
        {props.icon} {props.label} · {props.mode === "TIMER" ? "Timer" : "Stoppuhr"}
      </div>
      <div className={`tabular text-5xl font-bold xs:text-6xl ${over ? "text-danger" : ""}`}>
        {over && props.mode === "TIMER" ? "+" : ""}
        {fmt(over && props.mode === "TIMER" ? elapsed - (target ?? 0) : display)}
      </div>
      {over ? (
        <div className="text-center">
          <p className="text-base font-bold text-danger">⏰ Zeit ist um — jetzt ausschalten und stoppen!</p>
          <p className="text-xs font-semibold text-ink-muted">
            {inGrace ? `Noch ${graceLeft} s, ohne dass Zeit dazukommt` : "Überzeit wird jetzt mitgezählt"}
          </p>
        </div>
      ) : target !== null ? (
        <p className="text-xs text-ink-muted">
          {props.mode === "STOPWATCH" ? `Alarm nach ${props.targetMinutes} min` : `Ziel: ${props.targetMinutes} min`}
        </p>
      ) : null}
      {paused ? <p className="text-sm font-semibold text-warning">⏸ Pausiert</p> : null}
      {props.children}
      {canNotify ? (
        <button
          type="button"
          className="text-xs text-brand underline"
          onClick={() => Notification.requestPermission().then(() => setCanNotify(false))}
        >
          🔔 Benachrichtigungen erlauben
        </button>
      ) : null}
    </section>
  );
}
