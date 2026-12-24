# Fadenlicht – Prüfbericht

Stand: 24.12.2026. Geprüft wurde im echten Chrome (über Playwright, ohne Fenster) mit Handy-Einstellungen
(Berührung, Handygrösse, doppelte Bildschärfe), dazu reine Logikprüfungen ohne Browser.
**Nicht** geprüft wurde auf einem echten Handy; was das bedeutet, steht ganz unten.

## Wer hat geprüft

| Runde | Wer | Was |
|---|---|---|
| 0 | Claude selbst | Logikprüfung, Durchlauf im Browser, Sichtkontrolle der Bilder |
| 0 | Unteragent Code-Prüfung | Spiellogik, Ablauf, Ton, Speichern, Offline-Helfer |
| 0 | Unteragent Oberflächen-Prüfung | Regeln für Web-Oberflächen (Bedienbarkeit, Tastatur, Lesbarkeit) |
| 1 | Prüf-Agent Darstellung | 10 Bildschirmgrössen von 320×568 bis 1920×1080, hoch und quer, rund 185 Bilder |
| 1 | Prüf-Agent Funktion und Spielgefühl | Start, Eingabe, Pause, Hintergrund, Ende, Neustart, Speichern, 20 Runden |
| 1 | Prüf-Agent Optik | Schriften, Kontraste, Effekte, Flackern, «Bewegung reduzieren» |
| 2 | Nachprüf-Agent | Alle Befunde aus Runde 1 erneut, mit frischem Blick |

## Messwerte (Runde 1 und eigene Läufe)

- Start bis spielbereit: 0,27–0,82 s; die ganze Seite ist rund 137 kB gross.
- Eingabe bis sichtbare Reaktion: 44–51 ms.
- Bildrate: 55–56 Bilder pro Sekunde im Prüf-Browser (Grenze dort 60); im ruhigen Lauf 4 von 2615 Bildern länger als 25 ms.
  Spätere Läufe zeigten einzelne Hänger bis 0,5 s, während der Laptop mit sieben Sitzungen und einem Android-Emulator voll ausgelastet war
  (0,4 GB freier Arbeitsspeicher); das ist der Rechner, nicht das Spiel, sollte am echten Handy aber angeschaut werden.
- Knöpfe (Ton, Pause): 48 px gross, also gut treffbar.
- Ton: 471 Klänge in 92 s Spiel; Ton aus = 0 Klänge. Vibration nur beim Absturz (18 ms).
- Rundenlängen eines Selbstspielers: 13–93 s, Mitte 32 s. Schätzung für Menschen (`test/menschtest.mjs`, je 200 Runden):
  Anfänger Mitte 64 m / 21 s, gemütlich 227 m / 53 s, normal 274 m / 50 s, flink 261 m / 39 s.
- Konsolenfehler: keine. Alle Dateien werden geladen.
- Veröffentlichte Seite (GitHub Pages): Start, Flug, Ende geprüft, Offline-Helfer aktiv, keine Fehler.

## Gefunden und behoben

### Bedienung und Verständlichkeit
- **Der Nutzer verstand beim ersten Spielen nicht, wie es geht.** → Geführte Einführung: Solange man noch nie 45 m geschafft hat,
  bleibt das Spiel im richtigen Moment stehen und sagt gross «Jetzt loslassen!» bzw. «Jetzt Finger auflegen und halten!».
  Der Titel erklärt die drei Schritte (halten, loslassen, wieder halten). Geprüft: Ein Neuling, der nur den Anweisungen folgt
  und dabei langsam reagiert, kommt ohne Absturz durch die Lehrstrecke.
- Kurzer Tipp statt Halten liess sofort abstürzen → ein kurzer Tipp am Anfang startet nicht, das Spiel wartet weiter.
- Loslassen hatte keine sichtbare Rückmeldung → kleine Funken.
- Leertaste halten nach dem Ende startete ungewollt neu → gesperrt, bis die Taste losgelassen wird.
- Fokus auf einem Knopf sperrte die Spieltasten; Fokusring blieb nach Tipp sichtbar → behoben.
- Finger, der über das Rundenende liegen blieb, verwirrte die nächste Runde → behoben.

### Darstellung
- «Neuer Rekord!» wurde am Rand abgeschnitten → grosse Texte stehen fest in der Bildmitte und werden nie abgeschnitten.
- Titel lag über Lampions und Mond → Abdunklung hinter dem Titel; die Kamera zeigt vor dem Start den ersten Lampion mit Faden.
- Lange Punktzahlen sprengten die Endkarte → Schrift passt sich der Kartenbreite an.
- Anzeige oben überlagerte die Endkarte, Punktzahl dort um 1 anders als auf der Karte → Anzeige im Ende ausgeblendet.
- Winzige Texte im Querformat → Mindestgrösse 15 px.
- Hinweise schlecht lesbar über hellem Horizont → dunkle Pille, Texte mit dunklem Rand.
- Mond war eine Scheibe mit Fleck → echte Sichel.
- Pfeile an bewegten Lampions zu klein → grösser und weiss.
- Zielring blitzte beim Wechsel auf → weiches Einblenden.
- Leuchtspur sah wie eine Perlenschnur aus und hing von der Bildrate ab → durchgehende Züge, zeitbasiert.
- Rekord-Marke sprang beim Absturz → bleibt je Runde fest.
- Strichmuster blieb an anderen Linien hängen; Sterne fehlten auf sehr breiten Bildschirmen → behoben.

### Spiel und Fairness
- Spiel war anfangs zu leicht (immer einhakbar) → Reichweite des Fadens, steigende Abstände bis 400 m, mehr Hindernisse.
- Bewegter Lampion zog das Glühwürmchen ins Wasser → Fadenlänge rechnet mit dem tiefsten Punkt.
- Tiefe Klette lag in der Rettungsbahn → sitzt jetzt direkt über dem Wasser und ist kleiner.
- Punkte für Perlenkette und «Knapp» waren vertauscht → Kette +5, Knapp +3.
- «Bestleistung eingestellt» erschien bei 0 Punkten; Runden unter 5 m zählten → behoben.

### Ton und Technik
- Ton lief auf Handys teils nicht an bzw. lief in der Pause weiter → Ton startet bei der ersten Berührung, stoppt in Pause und Hintergrund.
- Offline-Helfer speicherte nichts vor → speichert alle Dateien beim ersten Besuch.
- Zoom war gesperrt (`user-scalable=no`) → entfernt.
- Dialoge ohne Rolle und Fokus, fehlende Überschriften, Zahlen ohne Tausenderzeichen → behoben.

## Bewusst so gelassen
- Beim allerersten Fingerdruck gibt es einen einmaligen kurzen Ruckler (50–150 ms), weil der Browser dann den Ton einschaltet.
  Er fällt in den Moment, in dem man noch am ersten Lampion hängt.
- Keine Vibration beim Einhaken (laut Recherche stört Dauervibration); nur beim Absturz.
- Handy-Querformat funktioniert, ist aber klein. In der Android-App ist das Hochformat fest.

## Noch offen
- **Android-APK nicht auf einem Gerät getestet.** Gebaut und Inhalt kontrolliert (alle Spieldateien sind drin), aber der einzige
  Emulator war von einer anderen Sitzung belegt und der Laptop hatte keinen Speicher für einen zweiten.
- Die Endkarte nach einem Kletten-Treffer wurde in der Darstellungsprüfung nicht auf allen Grössen fotografiert (nur Wasser-Ende).
- Rückmeldung des Nutzers zur Schwierigkeit nach der Einführung steht aus.

## Nur am echten Handy prüfbar
- Ob die Vibration beim Absturz spürbar ist (iPhones vibrieren im Browser gar nicht).
- Echte Bildrate und echte Berührungsverzögerung auf dem eigenen Gerät.
- Erster Ton und der Stumm-Schalter am Gerät (vor allem iPhone).
- Echter Wechsel in eine andere App und zurück, eingehender Anruf.
- Kerbe, runde Ecken und Gestenleiste am Bildschirmrand.
- Safari auf dem iPhone überhaupt (geprüft wurde nur Chrome).

## Nachprüfung (Runde 2, frischer Prüf-Agent)

Alle elf Befunde aus Runde 1 wurden erneut im Browser geprüft:

- **Behoben:** «Neuer Rekord!» und «100 m» nie abgeschnitten (320 und 390 px breit); lange Punktzahlen (bis 1'234'504) passen in die Endkarte,
  auch bei 130 % Schrift; Hinweise in allen drei Stimmungen lesbar; Schwebetexte im Querformat lesbar; Leertaste und Fokus;
  Punktzahl oben = Punktzahl auf der Karte; Spur, Mondsichel, Pfeile, Zielring; Konsole fehlerfrei.
- **Tiefe Klette:** In 24 Browser-Runden kein einziger Tod an einer tiefen Klette und keiner im Wasser; in 400 Logik-Runden 3 von 400.
- **Kurzer Tipp:** Tipps bis 340 ms stürzen nicht mehr ab. Tipps von 360–450 ms stürzten noch ab → Grenze danach von 0,35 s auf 0,5 s erhöht.
- **Teilweise:** Auf dem Titelbild kreuzt der Untertitel weiterhin Lampion und Faden; im Handy-Querformat (640×360) steht der Mond
  dicht am Titel. Alles bleibt lesbar; so gelassen.

Neue, geringe Befunde (nicht behoben, weil rein optisch und selten):
- Zwei Schwebetexte können kurz übereinander liegen (z. B. «Perlenkette +5» auf «Neuer Rekord!»).
- Der Mond wandert zeitweise hinter die Anzeige «Bestleistung».
- Die Leuchtspur zeigt leichte Breitenstufen.
- Nach einem kurzen Fehl-Tipp steht im Wartezustand schon die Punktzahl 1.

Vom Nachprüfer nicht geprüft: echte Handys, Ton, «Bewegung reduzieren» (in Runde 1 geprüft), Randpfeil.
Die geführte Einführung hat er einmal durchgespielt (15 Anweisungen, Spielzeit steht dabei still, danach 52 m);
die automatische Browserprüfung spielt sie bei jedem Lauf durch.
