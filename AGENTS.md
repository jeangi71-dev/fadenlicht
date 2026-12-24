# Fadenlicht – Projektnotizen

Kleines Handy-Spiel im Browser: Ein Glühwürmchen schwingt an einem Lichtfaden von Lampion zu Lampion über einen Teich.
Eigenes Projekt im Ordner `Projekte\spiel`. Nicht verwechseln mit `Projekte\quiz` (Quizli), `Projekte\neon-breaker` (Mauer zerschiessen) oder den Homepages.

## Stand (24.12.2026)
- Läuft lokal, auf Handygrösse im echten Browser durchgespielt und geprüft (Start, Spiel, Ende, Neustart, Pause, Ton, Speichern).
- Noch **kein** GitHub-Repository, **kein** Lovable-Projekt, **nicht** veröffentlicht. Vor jedem dieser Schritte den Nutzer fragen.
- Der Nutzer hat das Spiel noch nicht selbst auf dem Handy gespielt; Rückmeldung zu Schwierigkeit und Gefühl steht aus.

## Starten
- `start.bat` doppelklicken, oder im Ordner `node server.mjs` und dann http://localhost:5180 öffnen.
- Am Handy im selben WLAN: Adresse, die der Server beim Start ausgibt.
- Direktes Öffnen von `index.html` per Doppelklick geht nicht (Browser laden Skript-Module nur über einen Server).

## Beschlüsse
- **Idee** (24.12.2026): Aus drei Vorschlägen (Fadenlicht, Hochstapler, Farbweiche; Bilder in `entwuerfe/`) hat Claude im Auftrag selbst «Fadenlicht» gewählt, weil ein Finger genügt, die Runden kurz sind und das Schwingen das beste Spielgefühl gibt. Der Nutzer darf umlenken.
- **Eigene Idee, kein Nachbau**: keine fremden Namen, Figuren, Level, Grafiken oder Musik. Alle Bilder werden im Code gezeichnet, alle Töne im Browser erzeugt.
- **Bedienung**: eine einzige Handlung. Halten spannt den Faden zum nächsten Lampion, Loslassen lässt fliegen. Der ganze Bildschirm ist Tippfläche; am Rechner Maus oder Leertaste. `P`/`Esc` = Pause, `M` = Ton.
- **Fairness** (aus der Recherche, `docs/recherche.md`):
  - Der Faden hat eine Reichweite; ein heller Ring zeigt das Ziel, ein blasser Ring heisst «zu weit weg».
  - Wer den Finger zu früh auflegt, wird nicht bestraft: der Faden greift, sobald der Lampion in Reichweite kommt.
  - Ist der nächste Lampion zu weit, darf der Faden zurück zum gerade passierten.
  - Trefferfläche der Kletten ist kleiner als ihr Bild; die Mitte zwischen hoher und tiefer Klette bleibt immer frei; nie zwei Lücken mit Kletten hintereinander; die ersten 60 m ohne Kletten.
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
- `docs/recherche.md` – was Spieler schätzen und was sie ärgert, mit Quellen.

## Prüfen
- `npm test` – Logikprüfung ohne Browser (Strecke immer schaffbar, erste Meter ohne Kletten usw.).
- `node test/menschtest.mjs` – schätzt Rundenlängen für langsame und schnelle Spieler; nach jeder Änderung an der Schwierigkeit ansehen (Ziel: Anfänger etwa 20–40 s, geübte etwa 1–2 min).
- `npm run test:browser` – spielt im echten Chrome auf Handygrösse durch (Server muss laufen; braucht einmal `npm ci`). Bilder landen in `test/bilder/`.
- Der eingebaute Browser der Claude-App drosselt Animationen, wenn er nicht sichtbar ist; Bildraten deshalb nur mit `npm run test:browser` messen.

## Offen
- Rückmeldung des Nutzers nach dem ersten Spielen (Schwierigkeit, Tempo, Aussehen).
- Entscheid, ob und wo veröffentlicht wird (GitHub Pages wie Neon Breaker, Lovable oder Android-APK mit Capacitor) – erst nach Rückfrage.
- Auf einem echten iPhone und einem echten Android-Handy noch nicht geprüft (nur Chrome in Handygrösse).
- Im Querformat auf dem Handy ist alles recht klein; gedacht ist das Spiel fürs Hochformat.
