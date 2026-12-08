# Milan

## Zweck
Medienzeit-/Habit-Tracker für Konrads Sohn Milan. Projektnotiz & Todos:
Notion „Coding privat → Milan“. Primärgerät: 4"-MP3/MP4-Player (schwach) →
wenig Client-JS, Server Components, CSS statt Chart-Libs.

## Befehle
```bash
npm run dev / lint / typecheck / test / build
npm run db:migrate:dev   # neue Migration (lokal)
```

## Struktur
```
app/(kind)/        Kind-Seiten (Heute, Timer, Eintragen, Woche, Mehr, ...)
app/eltern/        Elternbereich (eigenes Passwort-Cookie), actions.ts
app/actions.ts     Server Actions Kind (Login, Einträge, Timer, Tagebuch)
lib/rules.ts       Regel-Engine (rein, voll getestet) — Quelle: „Milans Regeln“
lib/analytics.ts   Auswertungen Elternbereich (rein, getestet)
lib/time.ts        Tages-/Wochenlogik, Europe/Berlin
lib/auth.ts        HMAC-Cookies + PBKDF2 (Web Crypto, Edge-tauglich)
```

## Konventionen
- TypeScript strict, kein `any`, Rückgabetypen an exportierten Funktionen.
- Tage als `"YYYY-MM-DD"` (lokal Berlin), Wochen starten Montag, Dauer in Minuten (Int).
- `TZ=Europe/Berlin` wird in den npm-Scripts gesetzt — Railway-Container laufen sonst in UTC.
- Regeländerungen zuerst in `lib/rules.ts` + Test, dann UI.
- Zod an allen Systemgrenzen (Server Actions).
- Neue Features PWA-/TWA-kompatibel halten (siehe `docs/play-store.md`).
- Zielauflösung 220 × 384 px (Player). Größen nur in `rem` (keine `[..px]`), unter
  280 px ist die Root-Schrift 13 px. Tailwind-Breakpoint `xs` (≥ 280 px) = normales
  Layout, ohne Präfix = Kompakt-Layout. Mit Playwright bei 220 × 384 prüfen.

## Quality-Gates
`npm run lint && npm run typecheck && npm test` müssen grün sein.

## Deploy
Railway-Projekt `milan` (`milan-web` + `Postgres`), Auto-Deploy bei Push auf
`main`, Migrationen beim Start (`railway.json`). `NODE_ENV` nicht setzen.
Domain `milan.konradthiemann.de` (United Domains, CNAME → Railway).
