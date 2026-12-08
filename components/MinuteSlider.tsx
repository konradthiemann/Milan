"use client";

import { useEffect, useRef, useState } from "react";

import type { CategoryKind } from "@/lib/categories";

interface MinuteSliderProps {
  name?: string;
  defaultValue?: number;
  /** Kategorie-Schlüssel → Art, um die Farbe passend zur Auswahl zu wählen */
  kinds: Record<string, CategoryKind>;
  /** Höchstwert für Bildschirm-Kategorien (heute noch erlaubt); null = kein Extra-Limit */
  screenMax?: number | null;
  max?: number;
}

/** Ab dieser Länge ist ein Balken „ganz rot“ bzw. „ganz grün“. */
const FULL_AT = 60;

/**
 * Minuten-Schieberegler, der seine Farbe ändert: bei Bildschirm und Hören von
 * Grün über Gelb nach Rot, bei Lesen und Sport immer grüner.
 */
export function MinuteSlider({ name = "minutes", defaultValue = 30, kinds, screenMax = null, max = 120 }: MinuteSliderProps): JSX.Element {
  const ref = useRef<HTMLDivElement>(null);
  const [category, setCategory] = useState<string | null>(null);
  const [value, setValue] = useState(defaultValue);

  // Ausgewählte Kategorie aus demselben Formular mitlesen.
  useEffect(() => {
    const form = ref.current?.closest("form");
    if (!form) return;
    const read = (): void => {
      const checked = form.querySelector<HTMLInputElement>('input[name="category"]:checked');
      setCategory(checked?.value ?? null);
    };
    read();
    form.addEventListener("change", read);
    return () => form.removeEventListener("change", read);
  }, []);

  const kind = category ? kinds[category] : undefined;
  const good = kind === "READING" || kind === "SPORT";
  const limit = kind === "SCREEN" && screenMax !== null ? Math.max(1, screenMax) : max;
  // Schritt 1, damit −/+ und Regler immer denselben gültigen Wert haben.
  const min = 1;
  const v = Math.max(min, Math.min(limit, value));

  const ratio = Math.min(1, v / Math.min(FULL_AT, limit));
  // Grün (130°) → Gelb (50°) → Rot (0°) bzw. Hellgrün → kräftiges Grün
  const color = good ? `hsl(${100 + ratio * 40} 70% ${58 - ratio * 20}%)` : `hsl(${130 - ratio * 130} 78% ${48 - ratio * 4}%)`;
  const pct = ((v - min) / Math.max(1, limit - min)) * 100;

  return (
    <div ref={ref}>
      <div className="flex items-center gap-2">
        <button
          type="button"
          className="btn-secondary h-[2.5rem] min-h-0 w-[2.5rem] shrink-0 px-0 text-xl"
          onClick={() => setValue(Math.max(min, v - 1))}
          aria-label="Eine Minute weniger"
        >
          −
        </button>
        <output className="flex-1 text-center text-[2rem] font-black leading-none tabular" style={{ color }}>
          {v}
          <span className="ml-1 text-base font-extrabold text-ink-muted">min</span>
        </output>
        <button
          type="button"
          className="btn-secondary h-[2.5rem] min-h-0 w-[2.5rem] shrink-0 px-0 text-xl"
          onClick={() => setValue(Math.min(limit, v + 1))}
          aria-label="Eine Minute mehr"
        >
          +
        </button>
      </div>
      <input
        type="range"
        name={name}
        min={min}
        max={limit}
        step={1}
        value={v}
        onChange={(e) => setValue(Number(e.target.value))}
        className="slider mt-2 w-full"
        style={{ "--col": color, "--pct": `${pct}%` } as React.CSSProperties}
        aria-label="Minuten"
      />
      {kind === "SCREEN" && screenMax !== null ? (
        <p className="mt-1 text-center text-xs font-bold text-ink-muted">Heute geht noch bis {limit} min</p>
      ) : null}
    </div>
  );
}
