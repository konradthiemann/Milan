# Kalender: Termine automatisch übernehmen

Milans Termine (Verabredungen, Basketball, Ferien, …) landen auf zwei Wegen in
der App. Beide können parallel laufen. Im Elternbereich kann man zusätzlich
Termine von Hand eintragen.

| Weg | Aufwand | Automatisch? |
| --- | --- | --- |
| **A. Kalender-Abo (ICS)** – empfohlen | einmalig Link freigeben | ja, alle 15 min |
| **B. API** (z. B. Claude-Morgenroutine) | Prompt in der Routine | einmal täglich |

Die **Art** eines Termins wird aus dem Titel erkannt (im Elternbereich änderbar):

| Titel enthält | Art | Wirkung |
| --- | --- | --- |
| „bei uns“ | 🏠 Verabredung bei uns | Tageslimit max. 30 min |
| „bei Esben“, „Bei Anton“ (bei + Name) | 🚲 Verabredung bei Freunden | Tageslimit max. 1 h |
| Basketball, Spieltag, Training, 🏀 … | 🏀 Sport | nach dem Termin: „als Sport eintragen“ mit einem Tipp |
| Ferien, schulfrei, Feiertag | 🏖️ Ferien | Schulzeiten entfallen |
| alles andere | 📌 Termin | nur Anzeige |

## A. Kalender-Abos (iCloud: „Milan“, „Milan und Liana“, „Familie“)

1. iPhone: **Kalender-App → Kalender → (i) neben „Milan 💛“ → „Öffentlicher Kalender“ aktivieren → „Link teilen“** → Link kopieren
   (beginnt mit `webcal://p…-caldav.icloud.com/published/2/…`).
   Am Mac: Kalender-App → Rechtsklick auf den Kalender → „Teilen“ → „Öffentlicher Kalender“.
   Funktioniert nur, wenn du Eigentümer des Kalenders bist. Ist es ein mit dir geteilter Kalender, muss
   die Eigentümerin den Link erzeugen.
2. Dasselbe für „Milan und Liana“ und „Familie“.
3. App → Elternbereich → Kalender → Abschnitt **„Kalender-Abos“**: jeden Link in sein
   Feld einfügen (`webcal://` geht direkt) → „Speichern & abgleichen“.
   Feld leeren = Kalender nicht mehr abonnieren.

Alternativ (alt) geht weiterhin die Railway-Variable `CALENDAR_ICS_URLS` (Links mit Komma getrennt).
Ist ein Kalender nicht erreichbar, werden die anderen trotzdem übernommen, aber nichts gelöscht.

Danach gleicht die App automatisch ab (höchstens alle 15 min, ausgelöst beim
Öffnen von „Heute“ oder „Kalender“). Zeitraum: 14 Tage zurück bis 120 Tage voraus.
Wiederholungen (Basketball jeden Mi/Do), verschobene und abgesagte Termine
werden berücksichtigt.

> Hinweis: Der Link ist geheim, aber nicht passwortgeschützt. Wer ihn kennt,
> kann die Termine lesen. Er liegt nur in der Datenbank (Elternbereich), nicht im Repo.

Google Calendar geht genauso: Einstellungen → Kalender → „Privatadresse im iCal-Format“.

## B. API

`MILAN_API_TOKEN` in Railway setzen (langer Zufallswert, z. B. `openssl rand -hex 32`).

```http
POST https://milan.konradthiemann.de/api/calendar
Authorization: Bearer <MILAN_API_TOKEN>
Content-Type: application/json

{
  "events": [
    { "id": "icloud-0443972C", "title": "Sebastian bei uns", "start": "2026-12-01T15:00:00+01:00", "end": "2026-12-01T18:00:00+01:00" },
    { "id": "ferien-weihnachten", "title": "Weihnachtsferien", "start": "2026-12-23", "end": "2027-01-08", "allDay": true }
  ],
  "replace": { "from": "2026-12-08", "to": "2026-12-22" }
}
```

- `id`: stabile ID aus der Quelle (gleiche ID = Update statt Duplikat)
- `start`/`end`: ISO-Zeit mit Zeitzone oder `YYYY-MM-DD` (ganztägig, `end` = letzter Tag inklusive)
- `kind` (optional): `APPOINTMENT`, `PLAYDATE_HOME`, `PLAYDATE_AWAY`, `SPORT`, `HOLIDAY`. Ohne Angabe wird sie aus dem Titel erkannt.
- `replace` (optional): Per API angelegte Termine in diesem Zeitraum, die nicht mitgeschickt wurden, werden gelöscht (abgesagte Termine).
- `GET /api/calendar?from=YYYY-MM-DD` listet Termine, `DELETE /api/calendar?id=…` löscht einen API-Termin.

### Prompt für die Claude-Morgenroutine

```text
Lies in meinem Notion-Kalender alle Termine der nächsten 14 Tage aus den Kalendern
„Milan 💛“ und „Milan & Liana“. Schicke sie per POST an
https://milan.konradthiemann.de/api/calendar (Header: Authorization: Bearer <MILAN_API_TOKEN>)
im Format {"events":[{"id","title","start","end","allDay"}],"replace":{"from":"<heute>","to":"<heute+14>"}}.
id = Event-ID aus dem Kalender (bei Wiederholungen plus Startdatum). Zeiten als ISO mit Zeitzone,
ganztägige Termine als YYYY-MM-DD mit end = letzter Tag. Melde kurz, wie viele Termine übertragen wurden.
```
