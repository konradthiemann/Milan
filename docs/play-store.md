# Weg in den Google Play Store (später)

Stand jetzt: reine Web-App (PWA). Alle Entscheidungen sind so getroffen, dass
die App ohne Neuschreiben als Android-App veröffentlicht werden kann.

## Empfohlener Weg: Trusted Web Activity (TWA) mit Bubblewrap

Eine TWA ist eine schlanke Android-Hülle um die bestehende Web-App (Chrome
rendert sie im Vollbild, ohne Adressleiste). Kein zweiter Code-Stand.

Voraussetzungen (bereits erfüllt ✅ / noch offen ⬜):

- ✅ Web-App-Manifest (`app/manifest.ts`) mit `name`, `short_name`, `start_url`,
  `display: standalone`, Icons 192/512 + maskable
- ✅ Service Worker (`public/sw.js`) inkl. Offline-Seite
- ✅ HTTPS über eigene Domain (`milan.konradthiemann.de`, Railway + United Domains)
- ✅ `/.well-known/*` ist in der Middleware öffentlich freigegeben
- ⬜ Google Play Developer Account (einmalig 25 $)
- ⬜ `public/.well-known/assetlinks.json` mit dem SHA-256-Fingerprint des
  App-Signaturschlüssels (Play Console → App-Integrität)
- ⬜ Datenschutzerklärung (Pflicht im Play Store; App speichert Daten eines Kindes!)
- ⬜ Play-Richtlinie „Familien“ prüfen (Zielgruppe Kinder → strengere Regeln;
  ggf. als App für Eltern einstufen)

Ablauf:

```bash
npm i -g @bubblewrap/cli
bubblewrap init --manifest https://milan.konradthiemann.de/manifest.webmanifest
bubblewrap build
```

Paketname-Vorschlag: `de.konradthiemann.milan`.

## Warum nicht React Native / Flutter?

- Der MP3-Player (4", schwache Hardware) profitiert von serverseitig
  gerenderten Seiten mit sehr wenig JavaScript — das bleibt in der TWA erhalten.
- Eine Codebasis für Web, Eltern-Handy und Play Store.

## Was ggf. später nativ nötig wird

- **Zuverlässiger Alarm bei geschlossenem Display:** Im Browser klingelt der
  Timer nur, solange die Seite offen ist. Optionen: Web Push (Server schickt zum
  Timer-Ende eine Push-Nachricht; funktioniert in TWA) oder Capacitor mit
  `@capacitor/local-notifications`. Web Push ist der nächste sinnvolle Schritt.
- Falls TWA nicht reicht: **Capacitor** kann dieselbe Web-App einbetten und
  native Plugins ergänzen.
