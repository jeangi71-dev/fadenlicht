# Recherche: Was kurze Handy-Spiele gut macht und was Spieler ärgert

Stand 24.12.2026. Zwei Recherchen im Internet (Fachartikel, Auswertungen von Bewertungen, Richtlinien).
Ehrlich vermerkt: Reddit liess sich nicht abrufen; mehrere Zahlen stammen von Anbietern mit Eigeninteresse.
«Erfahrungswert» heisst: gängige Praxis, aber ohne belegte Zahl.

## Was gut ankommt

- **Eine einzige Handlung.** Einhändig, beim ersten Mal, im fahrenden Bus spielbar (Prüffrage von Voodoo). Die ganze Spielfläche ist Tippfläche.
- **Sofort im Spiel.** Vom Antippen bis ins Spiel höchstens 2 Sekunden; Spieler urteilen in rund 7 Sekunden. Keine Anleitung, höchstens ein kurzer Hinweis.
- **Kurze Runden, schneller Neustart.** Sitzungen dauern im Mittel knapp 7 Minuten, also viele kurze Runden. Rundenlänge 20–60 Sekunden und Neustart unter 1 Sekunde mit einem Tipp sind Erfahrungswerte.
- **Faire Schwierigkeit.** Leichter Einstieg; die ersten 10–15 Sekunden fast unverlierbar, dann stufenweise schwerer mit Erholungsphasen; jedes Scheitern muss als eigener Fehler erkennbar sein (Erfahrungswert).
- **Rückmeldung.** Jede Handlung bekommt sofort Bild und Ton. Bildwackeln nur 0,1–0,3 Sekunden. Vibration sparsam, klarer Impuls von 10–20 ms. Töne leicht variieren.
- **Motivation.** Bestleistung immer sichtbar, neuen Rekord feiern. Beinahe-Treffer motivieren stark, frustrieren aber auch: sparsam belohnen.
- **Zugänglichkeit.** Nichts Wichtiges nur über Farbe oder nur über Ton; hoher Kontrast; Bewegungseffekte abschaltbar, Systemeinstellung «Bewegung reduzieren» übernehmen.
- **Technik.** Spielschleife mit `requestAnimationFrame`, Zeitschritt von der Bildrate entkoppelt; `touch-action` setzen, damit keine Tipp-Verzögerung entsteht; Ton erst nach der ersten Berührung.
- **Gelobt in Bewertungen:** keine oder nur freiwillige Werbung, offline spielbar, sofort spielbar, stimmige Optik und Musik, stabile Aktualisierungen ohne Verlust des Fortschritts.

## Was stört (häufigste zuerst)

1. **Aufdringliche Werbung** – bei Gelegenheitsspielen Grund Nr. 1 für schlechte Bewertungen (41 %, Anbieterangabe): Zwangswerbung nach jeder Runde, nicht überspringbare Clips, verstecktes Schliessen-Kreuz.
2. **Bezahlschranken** («Bezahlen zum Gewinnen») – 28 %.
3. **Abstürze und Ruckeln** – 15 %, oft nach Aktualisierungen.
4. **Eintönigkeit** – Wiederholung, künstliches Strecken.
5. **Unfaire Schwierigkeit** – belanglos oder ungerecht hart.
6. **Schwammige Steuerung** – träge Reaktion, Tipper werden nicht erkannt.
7. **Wartezeiten und Energie-Sperren.**
8. **Speicherhunger, lästige Mitteilungen, Konto-Zwang.**

## Was daraus ins Spiel einfliesst

| Erkenntnis | Umsetzung in «Fadenlicht» |
|---|---|
| Eine Handlung | Halten = schwingen, loslassen = fliegen. Der ganze Bildschirm ist Tippfläche. |
| Sofort im Spiel | Kein Ladebild, kein Menü; das Glühwürmchen hängt schon am ersten Lampion, erste Berührung startet. |
| Schneller Neustart | Nach dem Ende genügt ein Tipp irgendwohin (kurze Sperre gegen versehentliches Tippen). |
| Faire Schwierigkeit | Erste Lampions eng und einfach; Abstände wachsen sanft; das Ziel des Fadens ist vorher markiert; Trefferflächen der Hindernisse kleiner als ihr Bild; Strecke wird so erzeugt, dass der nächste Lampion immer erreichbar ist. |
| Rückmeldung | Funken, Leuchtspur, Wasserspritzer, kurze Töne in wechselnder Tonhöhe, kurzer Vibrations-Impuls nur am Ende. |
| Motivation | Bestleistung immer sichtbar, Marke im Spielfeld an der Stelle des Rekords, «Neuer Rekord» wird gefeiert. Beinahe-Treffer («knapp überm Wasser») gibt nur einen kleinen Bonus. |
| Abwechslung | Tageszeit wechselt mit der Strecke, später bewegte Lampions und Kletten. |
| Zugänglichkeit | Ton-Schalter, «Bewegung reduzieren» wird beachtet, Hindernisse unterscheiden sich durch Form, nicht nur Farbe. |
| Ärgernisse | Keine Werbung, keine Käufe, kein Konto, keine Mitteilungen, kein Netz nötig, sehr kleine Dateien. |

## Nachrecherche: Anleitungen und Erklärseiten zu Schwing-Spielen

Zusatzwunsch vom 24.12.2026: Anleitungen, Erklärseiten und Entwickler-Rückblicke auswerten und die besten Zutaten herauspicken (ohne ein bestimmtes Spiel nachzubauen).
Ehrlich vermerkt: Einen Rückblick zu genau einem endlosen Ein-Finger-Schwungspiel gab es nicht; die Belege stammen aus verwandten Texten (Haken-Physik, Laufspiele, Kamera, Spielgefühl). Zwei Seiten liessen sich nicht öffnen.

| Rat aus den Anleitungen | In «Fadenlicht» |
|---|---|
| Seil als feste Höchstlänge rechnen, nicht als Feder (Federn wippen) | So gebaut: der Faden hat eine feste Länge. |
| Beim Einhaken den Schwung umlenken statt vernichten (sonst bleiben nur etwa 75 % des Tempos) | Nach der Recherche eingebaut: beim ersten Straffen wird das Tempo in den Bogen umgelenkt, mit Obergrenze. |
| Seil beim Halten einziehen gibt Schwung | Eingebaut: ein zu langer Faden strafft sich und hebt das Glühwürmchen. |
| Tempo nach oben begrenzen (sonst schaukelt es sich auf) | Eingebaut: Höchsttempo. |
| Immer an der Mitte des Ankers einhaken, kein Zielen verlangen | So gebaut: der Faden geht von selbst zum nächsten Lampion. |
| Blick der Kamera etwa ein Viertel der Bildbreite voraus, weich nachgeführt | So gebaut: das Glühwürmchen steht bei 24 % der Breite. |
| Eingabepuffer und Nachsicht (Startwert 80–120 ms) | Grosszügiger gelöst: wer zu früh hält, bekommt den Faden, sobald der Lampion in Reichweite ist; zu frühes Loslassen darf zurück zum letzten Lampion. |
| Zeitfenster sichtbar machen, sonst wirkt das Spiel zu schwer | Heller Ring = erreichbar, blasser Ring = zu weit weg, feine Linie zum Ziel. |
| Aufwärmen 7–12 s ohne Scheitern, erstes Hindernis fast unverfehlbar | Die ersten 60 m (rund 8 s) sind ohne Kletten; nach der Recherche geändert: die allererste Klette sitzt immer tief am Wasser. |
| Erholungsabschnitte erzwingen | Alle neun Lampions zwei leichte. |
| Je häufiger die Handlung, desto schlichter der Effekt | Einhaken: wenige Funken, kurzer Ton. Ende und Rekord: kräftig. |
| Bildwackeln 50–300 ms, kurzes Einfrieren beim Aufprall | Wackeln 0,28 s; nach der Recherche eingebaut: 0,07 s Stillstand beim Aufprall (aus bei «Bewegung reduzieren»). |
| Unruhige Kamera vermeiden (Übelkeit) | Kamera bewegt sich nur waagrecht, nie auf und ab. |
| Motivation: Tagesbelohnung, Tagesaufgaben, neue Farbpalette als Belohnung | Noch nicht eingebaut. Idee für später: Tagesaufgabe und freischaltbare Lampion-Farben, ohne Mitteilungen. |
| Handgebaute Muster statt reinem Zufall | Teilweise: feste Regeln (Erholung, nie zwei Kletten-Lücken hintereinander). Echte Muster-Abschnitte wären ein möglicher Ausbau. |

Zusätzliche Quellen der Nachrecherche:
- Haken-Physik erklärt: https://coolasjake.github.io/projects/grappling-hooks.html
- Bester Einhakpunkt (Entwicklertagebuch): https://itch.io/devlog/503831/grapple-hook-swing-optimal-attach-point.amp
- Kameras in seitlich laufenden Spielen: https://www.gamedeveloper.com/design/scroll-back-the-theory-and-practice-of-cameras-in-side-scrollers
- Schwierigkeitsverlauf in Laufspielen: https://gamedeveloper.com/design/studying-gameplay-progression-on-runners
- Spielgefühl: https://www.gameanalytics.com/blog/squeezing-more-juice-out-of-your-game-design und https://slicker.me/python/game_feel_pygame.htm
- Bindung über die ersten Tage (Anbieterseite, werblich): https://supersonic.com/learn/blog/6-ways-to-boost-your-games-retention-from-d1-d7/
- Rückblick eines Schwung-Rennspiels: https://www.gamedeveloper.com/business/postmortem-swing-racers
- Nur als Suchauszug: Entwicklertagebücher auf itch.io zu Haken-Physik, Eingabepuffer und Nachsichtszeit.

## Quellen

- Game Developer, «Admiring the game design in hyper-casual games»: https://gamedeveloper.com/design/admiring-the-game-design-in-hyper-casual-games
- Unity, «How to make hyper-casual games»: https://unity.com/en/resources/how-to-make-hyper-casual-games-part-1-designing
- Android, Grundsätze für Vibration: https://developer.android.com/develop/ui/views/haptics/haptics-principles
- Game Accessibility Guidelines: https://gameaccessibilityguidelines.com/basic/
- MDN, `touch-action`: https://developer.mozilla.org/en-US/docs/Web/CSS/touch-action
- Pocket Gamer, 19 Löschgründe: https://www.pocketgamer.com/features/19-reasons-that-we-delete-mobile-games/
- Unstar, Auswertung schlechter Bewertungen (Anbieter): https://unstar.app/de/blog/gaming-app-reviews-what-mobile-gamers-hate-most-2026
- Deloitte/Google AdMob, Werbestudie: https://www.deloitte.com/us/en/Industries/tmt/articles/improve-mobile-game-advertising.html
- Android Central, Erfahrungsbericht Werbung: https://www.androidcentral.com/phones/abusive-ad-practices-have-killed-mobile-gaming-for-me
- Nur als Suchauszug gelesen: GameAnalytics (Voodoo-Leitfaden, Bericht 2019), Statista (Löschgründe 2022), Kwalee, Beinahe-Treffer-Studie (Springer 2016).
