# Fadenlicht – Projektnotizen

Kleines Handy-Spiel im Browser: Ein Glühwürmchen schwingt an einem Lichtfaden von Lampion zu Lampion über einen Teich.
Eigenes Projekt im Ordner `Projekte\spiel`. Nicht verwechseln mit `Projekte\quiz` (Quizli), `Projekte\neon-breaker` (Mauer zerschiessen) oder den Homepages.

## Stand (24.12.2026)
- Auf Handygrösse im echten Browser durchgespielt und von mehreren Prüf-Agenten geprüft; Ergebnis in `docs/pruefbericht.md`.
- **Veröffentlicht** (der Nutzer hat am 24.12.2026 zugestimmt): https://jeangi71-dev.github.io/fadenlicht/ über GitHub Pages
  (Zweig `main`, Hauptordner). GitHub: jeangi71-dev/fadenlicht (öffentlich). Jeder Push auf `main` aktualisiert die Seite nach etwa einer Minute.
- **Android-APK** (vom Nutzer am 24.12.2026 gewünscht): Ordner `android/`, fertige Datei in `apk/` (nicht im Repository).
  Auf einem Gerät noch **nicht** getestet.
- Kein Lovable-Projekt. Fertige, geprüfte Änderungen selbst auf `main` übertragen (gemeinsame Regel), nie force-push.
- Erste Rückmeldung des Nutzers (24.12.2026): Er verstand nicht, wie man spielt, und war verärgert. Darauf wurde die geführte
  Einführung gebaut (siehe Beschlüsse). Ob sie genügt und wie er die Schwierigkeit findet, ist noch offen.

## Starten
- `start.bat` doppelklicken, oder im Ordner `node server.mjs` und dann http://localhost:5180 öffnen.
- Am Handy im selben WLAN: Adresse, die der Server beim Start ausgibt.
- Direktes Öffnen von `index.html` per Doppelklick geht nicht (Browser laden Skript-Module nur über einen Server).

## Beschlüsse
- **Idee** (24.12.2026): Aus drei Vorschlägen (Fadenlicht, Hochstapler, Farbweiche; Bilder in `entwuerfe/`) hat Claude im Auftrag selbst «Fadenlicht» gewählt, weil ein Finger genügt, die Runden kurz sind und das Schwingen das beste Spielgefühl gibt. Der Nutzer darf umlenken.
- **Eigene Idee, kein Nachbau**: keine fremden Namen, Figuren, Level, Grafiken oder Musik. Alle Bilder werden im Code gezeichnet, alle Töne im Browser erzeugt.
- **Bedienung**: eine einzige Handlung. Halten spannt den Faden zum nächsten Lampion, Loslassen lässt fliegen. Der ganze Bildschirm ist Tippfläche; am Rechner Maus oder Leertaste. `P`/`Esc` = Pause, `M` = Ton.
- **Geführte Einführung** (24.12.2026, nach der Rückmeldung des Nutzers): Solange die weiteste Strecke unter 45 m liegt, bleibt das Spiel
  im richtigen Moment stehen und sagt gross «Jetzt loslassen!» bzw. «Jetzt Finger auflegen und halten!»; es geht erst weiter, wenn man es tut.
  Der Titel erklärt die drei Schritte. Steuerung in `js/haupt.js` (`LEHR_METER`, `lehrStopp`); den richtigen Moment liefert `selbstspieler` aus `js/sim.js`.
  Mit `?ohnehilfe` in der Adresse ist sie aus (für Prüfungen). Erklärungen nie wieder nur als kleinen Text lösen.
- Ein kurzer Tipp am Anfang startet nicht (kein Absturz durch blosses Antippen); Fehlstarts unter 5 m zählen nicht als Runde.
- **Fairness** (aus der Recherche, `docs/recherche.md`):
  - Der Faden hat eine Reichweite; ein heller Ring zeigt das Ziel, ein blasser Ring heisst «zu weit weg».
  - Wer den Finger zu früh auflegt, wird nicht bestraft: der Faden greift, sobald der Lampion in Reichweite kommt.
  - Ist der nächste Lampion zu weit, darf der Faden zurück zum gerade passierten.
  - Trefferfläche der Kletten ist kleiner als ihr Bild; die Mitte zwischen hoher und tiefer Klette bleibt immer frei; nie zwei Lücken mit Kletten hintereinander; die ersten 60 m ohne Kletten; die tiefe Klette sitzt direkt über dem Wasser, damit die Rettungsbahn frei bleibt.
  - Nach der Pause steht das Spiel, bis der Finger wieder aufliegt.
- **Schwierigkeit**: Abstände und Höhenunterschiede wachsen bis 400 m, dazu bewegte Lampions und Kletten; alle neun Lampions zwei leichte zum Durchatmen. Die Werte stehen oben in `js/sim.js` und in `fuelleStrecke`.
- **Punkte**: 1 Punkt je Meter, +1 je Perle, +5 für eine ganze Perlenkette (5 Stück), +3 für «Knapp überm Wasser». Bestleistung und weiteste Strecke nur im Gerätespeicher (`localStorage`, Schlüssel `fadenlicht:v1`), kein Konto, kein Server.
- **Keine Werbung, keine Käufe, keine Mitteilungen, keine fremden Server.** Schriften (Fraunces, Nunito, beide mit freier Lizenz) liegen im Ordner `schrift`.
- **Aussehen**: Abendteich mit Papier-Lampions; die Stimmung wechselt alle 300 m (Dämmerung, Nacht, Morgenrot). Schrift: Fraunces für Titel und Zahlen, Nunito für Text.
- **Zugänglichkeit**: Ton-Schalter (wird gespeichert); die Systemeinstellung «Bewegung reduzieren» schaltet Wackeln, Flattern und einen Teil der Funken ab; Hindernisse und bewegte Lampions sind an der Form erkennbar, nicht nur an der Farbe.
- Sprache: alles Deutsch, Schweizer Schreibweise (ss statt ß), auch Bezeichner im Code.

## Aufbau
- `index.html`, `stil.css` – Seite, Anzeige, Titel-, End- und Pausekarte.
- `js/sim.js` – reine Spiellogik mit festem Zeitschritt (1/120 s), ohne Bild und Ton; läuft auch ohne Browser.
- `js/zeichnen.js` – alles auf der Zeichenfläche (Himmel, Lampions, Glühwürmchen, Effekte).
- `js/ton.js` – Töne und leise Klangfläche (WebAudio).
- `js/haupt.js` – Ablauf, Eingabe, Speichern. Zustände: `titel`, `spiel`, `ende`, `pause`, `bereit`.
- `server.mjs`, `start.bat` – Startserver ohne zusätzliche Pakete (Port 5180).
- `manifest.json`, `icon.svg`, `sw.js` – für «Zum Startbildschirm hinzufügen» und Spielen ohne Netz (der Offline-Helfer wird nur über https eingeschaltet).
- `android/` – schlanke Android-Hülle ohne Capacitor (WebView, Muster von Neon Breaker). Beim Bau kopiert die Aufgabe `copyWeb` die Spieldateien
  aus dem Hauptordner in die App; Spieländerungen also nie in `android/` machen. Die Hülle liefert die Dateien unter der erfundenen Adresse
  `https://fadenlicht.app.lokal/` aus (Skript-Module laden nicht direkt aus Dateien); es wird nichts aus dem Internet geholt.
  Zurück-Taste pausiert zuerst, erst dann verlässt sie die App (`window.__fadenlicht.zurueck()`); im Hintergrund pausiert das Spiel.
  Bauen: `cd android; ./gradlew.bat assembleRelease` → `android/app/build/outputs/apk/release/app-release.apk`, Kopie nach `apk/Fadenlicht-<Datum>.apk`.
  Signiert mit dem Debug-Schlüssel des bauenden Rechners (Updates nur vom selben Rechner, sonst vorher deinstallieren).
  Bei jeder neuen Fassung `versionCode` in `android/app/build.gradle` erhöhen. `android/local.properties` ist rechnerabhängig und nicht im Repository.
- `docs/recherche.md` – was Spieler schätzen und was sie ärgert, mit Quellen.
- `docs/pruefbericht.md` – was geprüft, gefunden und behoben wurde und was nur am echten Handy prüfbar ist.

## Prüfen
- `npm test` – Logikprüfung ohne Browser (Strecke immer schaffbar, erste Meter ohne Kletten usw.).
- `node test/menschtest.mjs` – schätzt Rundenlängen für langsame und schnelle Spieler; nach jeder Änderung an der Schwierigkeit ansehen (Ziel: Anfänger etwa 20–40 s, geübte etwa 1–2 min).
- `npm run test:browser` – spielt im echten Chrome auf Handygrösse durch, samt geführter Einführung (Server muss laufen; braucht einmal `npm ci`). Bilder landen in `test/bilder/`.
- Vor dem Abschluss grösserer Änderungen frische Prüf-Agenten das Spiel im Browser spielen lassen (Wunsch des Nutzers vom 24.12.2026): Darstellung auf mehreren Grössen, Optik, Spielgefühl, Funktion; Ergebnis in `docs/pruefbericht.md` nachtragen.
- Der eingebaute Browser der Claude-App drosselt Animationen, wenn er nicht sichtbar ist; Bildraten deshalb nur mit `npm run test:browser` messen.

## Offen
- Rückmeldung des Nutzers nach dem Spielen mit der Einführung (verständlich? Schwierigkeit, Tempo, Aussehen).
- APK auf einem echten Android-Handy oder im Emulator testen (Start, Ton, Zurück-Taste, Wechsel in den Hintergrund).
- Auf einem echten iPhone noch nicht geprüft (nur Chrome in Handygrösse); Vibration, Kerben und Stumm-Schalter lassen sich nur am Gerät prüfen.
- Im Querformat auf dem Handy ist alles recht klein; gedacht ist das Spiel fürs Hochformat.
- Mögliche Ausbauten, erst nach Rückfrage: Knopf «Einführung nochmal zeigen», Tagesaufgaben, freischaltbare Farben für das Glühwürmchen.
- Das Projekt steht noch nicht in der gemeinsamen Projektliste (`~/Abgleich/claude/gemeinsam.md`).
