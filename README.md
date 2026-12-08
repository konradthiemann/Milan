# Milan ⏱️

Medienzeit-/Habit-Tracker für Milan: Zeiten eintragen, Timer & Stoppuhr,
Wochenübersicht, Kalender (Schule/Schlafen) und ein passwortgeschützter
Elternbereich mit Auswertung, Strafen und Einstellungen. Optimiert für einen
4"-MP3/MP4-Player (wenig JavaScript, große Touch-Ziele), läuft aber auf jedem
Gerät im Browser.

Live: https://milan.konradthiemann.de (sobald DNS steht) ·
Railway: https://milan-web-production.up.railway.app

## Features

- **Heute:** verbleibende Bildschirmzeit (Tag + Woche), aktuelle Sperrzeit
  („Pause nach der Schule bis 14:00“), Lese-/Sportziel, Hörpause, Tagebuch-Erinnerung
- **Timer / Stoppuhr** mit Pause, serverseitig gespeichert (überlebt Standby);
  Bildschirm-Timer werden automatisch aufs Erlaubte gekürzt, Alarm per Ton,
  Vibration und Benachrichtigung
- **Eintragen** (heute/gestern) inkl. Situation (Verabredung, bei Freunden, Sportübertragung)
- **Woche:** Tage, Einträge, Regelverstöße
- **Kalender** (Schulzeiten, Schlafenszeiten, besondere Tage), **Regeln**, **Tagebuch**
- **Elternbereich** (eigenes Passwort, 20 min Sitzung): Auswertung & Muster,
  Einträge (z. B. gemeinsame Medienzeit), Kalender, Strafen/Medienpausen, Einstellungen

Die Regeln aus Notion („Milans Regeln“) sind in `lib/rules.ts` als reine,
getestete Funktionen umgesetzt; alle Grenzwerte sind im Elternbereich einstellbar.

## Stack

Next.js 14 (App Router, Server Actions) · TypeScript strict · Prisma +
PostgreSQL · Tailwind · Vitest — wie Kassenbuch/Doewe. Hosting: Railway,
Domain über United Domains. PWA (Manifest + Service Worker) als Basis für die
spätere Play-Store-Version, siehe [`docs/play-store.md`](docs/play-store.md).

## Lokal starten

```bash
npm install
cp .env.example .env.local      # Werte eintragen
npm run db:migrate:dev          # Schema anwenden (Postgres lokal nötig)
npm run dev
```

Login mit `MILAN_USERNAME` / `MILAN_PASSWORD`, Elternbereich mit `PARENT_PASSWORD`
(werden beim ersten Login einmalig in die DB übernommen).

## Qualität

```bash
npm run lint && npm run typecheck && npm test && npm run build
```

## Deploy (Railway)

- Projekt `milan`: Services `milan-web` (GitHub `konradthiemann/Milan`, Branch `main`) + `Postgres`
- Migrationen laufen automatisch beim Start (`railway.json` → `startCommand`)
- Variablen: `DATABASE_URL=${{Postgres.DATABASE_URL}}`, `AUTH_SECRET`, `TZ=Europe/Berlin`,
  einmalig `MILAN_USERNAME`, `MILAN_PASSWORD`, `PARENT_PASSWORD`
- **Nicht** `NODE_ENV` setzen (sonst fehlen devDependencies im Build)
- Custom Domain `milan.konradthiemann.de`: CNAME bei United Domains auf das von Railway genannte Ziel
