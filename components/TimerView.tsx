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
  const left = target !== null ? target - elapsed : Infinity;
  // Ampel: läuft = grün, letzte 2 min = gelb, vorbei = rot, pausiert = neutral
  const phase = over ? "stop" : paused ? "paused" : left <= 120 ? "wait" : "go";
  const pctLeft = target ? Math.max(0, Math.min(100, (left / target) * 100)) : null;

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
    <section className={`flex flex-col items-center gap-2 rounded-card border-2 px-2.5 py-4 xs:gap-3 xs:px-3 xs:py-5 ${PHASE_BOX[phase]}`}>
      <div className="text-sm font-extrabold">
        {props.icon} {props.label} · {props.mode === "TIMER" ? "Timer" : "Stoppuhr"}
      </div>
      <div className={`tabular text-5xl font-black xs:text-6xl ${PHASE_TEXT[phase]}`}>
        {over && props.mode === "TIMER" ? "+" : ""}
        {fmt(over && props.mode === "TIMER" ? elapsed - (target ?? 0) : display)}
      </div>
      {pctLeft !== null && !over ? (
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/70" aria-hidden>
          <div className={`h-full rounded-full ${PHASE_BAR[phase]}`} style={{ width: `${pctLeft}%` }} />
        </div>
      ) : null}
      {over ? (
        <div className="text-center">
          <p className="text-base font-bold text-danger">⏰ Zeit ist um! Jetzt ausschalten und Stopp drücken.</p>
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

const PHASE_BOX = {
  go: "border-ok-strong bg-ok-soft",
  wait: "border-warning-strong bg-warning-soft",
  stop: "border-danger-strong bg-danger-soft",
  paused: "border-edge bg-surface-2"
} as const;
const PHASE_TEXT = { go: "text-ok", wait: "text-warning", stop: "text-danger", paused: "text-ink-muted" } as const;
const PHASE_BAR = { go: "bg-ok-strong", wait: "bg-warning-strong", stop: "bg-danger-strong", paused: "bg-ink-faint" } as const;
