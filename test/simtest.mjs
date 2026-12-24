// Prüft die Spiellogik ohne Browser: node test/simtest.mjs
import { neueWelt, schritt, setzeHalten, selbstspieler, meter, punkte, WASSER } from '../js/sim.js';

let fehler = 0;
const pruefe = (ok, text) => { console.log((ok ? 'ok   ' : 'FEHL ') + text); if (!ok) fehler++; };

// 1. Vor dem Start pendelt das Glühwürmchen endlos, ohne zu sterben.
{
  const w = neueWelt(1);
  let tief = 0;
  for (let i = 0; i < 120 * 60; i++) { schritt(w); tief = Math.max(tief, w.py); }
  pruefe(!w.tot && tief < WASSER - 40, `Warten: 60 s pendeln ohne Ende (tiefster Punkt ${tief.toFixed(0)})`);
}

// 2. Nichts tun nach dem Start: loslassen führt ins Wasser und beendet die Runde.
{
  const w = neueWelt(2);
  setzeHalten(w, true); setzeHalten(w, false);
  for (let i = 0; i < 120 * 10 && !w.tot; i++) schritt(w);
  pruefe(w.tot && w.todGrund === 'wasser', 'Loslassen ohne Nachfassen endet im Wasser');
}

// 3. Strecke ist ohne Kletten immer schaffbar: der Selbstspieler kommt weit.
{
  let kuerzeste = Infinity;
  for (let saat = 1; saat <= 40; saat++) {
    const w = neueWelt(saat, { ohneKletten: true });
    setzeHalten(w, true);
    for (let i = 0; i < 120 * 240 && !w.tot; i++) { setzeHalten(w, selbstspieler(w)); schritt(w); }
    kuerzeste = Math.min(kuerzeste, meter(w));
  }
  pruefe(kuerzeste >= 800, `Ohne Kletten: Selbstspieler schafft in 40 Welten mindestens ${kuerzeste} m (Ziel 800)`);
}

// 4. Mit Kletten: Verteilung der Rundenlängen eines einfachen Selbstspielers.
{
  const werte = [], zeiten = [], gruende = {};
  for (let saat = 100; saat < 160; saat++) {
    const w = neueWelt(saat);
    setzeHalten(w, true);
    for (let i = 0; i < 120 * 600 && !w.tot; i++) { setzeHalten(w, selbstspieler(w)); schritt(w); }
    werte.push(punkte(w)); zeiten.push(w.zeit);
    gruende[w.todGrund || 'lebt'] = (gruende[w.todGrund || 'lebt'] || 0) + 1;
  }
  werte.sort((a, b) => a - b);
  const mittel = zeiten.reduce((a, b) => a + b, 0) / zeiten.length;
  console.log(`info Mit Kletten (blinder Selbstspieler): Punkte min ${werte[0]}, Mitte ${werte[30]}, max ${werte[59]}; Rundenzeit im Mittel ${mittel.toFixed(0)} s; Enden`, gruende);
  pruefe(werte[0] >= 60, 'Die ersten 60 m sind frei von Kletten');
}

// 5. Tempo bleibt begrenzt, Zahlen bleiben gültig.
{
  const w = neueWelt(7, { ohneKletten: true });
  setzeHalten(w, true);
  let max = 0, gueltig = true;
  for (let i = 0; i < 120 * 120 && !w.tot; i++) {
    setzeHalten(w, selbstspieler(w)); schritt(w);
    max = Math.max(max, Math.hypot(w.vx, w.vy));
    if (!Number.isFinite(w.px + w.py + w.vx + w.vy)) gueltig = false;
  }
  pruefe(gueltig && max <= 1501, `Werte gültig, Höchsttempo ${max.toFixed(0)}`);
  console.log(`info Tempo: ${(w.weitesteX / 80 / w.zeit).toFixed(1)} m pro Sekunde`);
}

console.log(fehler ? `\n${fehler} Prüfung(en) fehlgeschlagen` : '\nAlle Prüfungen bestanden');
process.exit(fehler ? 1 : 0);
