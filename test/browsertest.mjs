// Spielt Fadenlicht in einem echten Browser auf Handygrösse durch.
// Vorher den Server starten (node server.mjs), dann: node test/browsertest.mjs
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';

const GRUND = process.env.ADRESSE || 'http://127.0.0.1:5180/';
// Die meisten Prüfungen laufen ohne die geführte Einführung; sie wird am Schluss eigens geprüft.
const ADRESSE = GRUND + '?ohnehilfe';
const BILDER = new URL('./bilder/', import.meta.url);
mkdirSync(BILDER, { recursive: true });
const bild = (name) => ({ path: new URL(name + '.png', BILDER).pathname.replace(/^\/(\w:)/, '$1') });

let fehler = 0;
const pruefe = (ok, text) => { console.log((ok ? 'ok   ' : 'FEHL ') + text); if (!ok) fehler++; };
const zustand = (s) => s.evaluate(() => window.__fadenlicht.zustand());
// Finger für eine Weile auflegen und wieder wegnehmen (echte Zeiger-Ereignisse auf dem Spielfeld)
const halte = async (s, ms) => {
  await s.evaluate(() => document.getElementById('bild').dispatchEvent(new PointerEvent('pointerdown', { pointerId: 3, pointerType: 'touch', bubbles: true })));
  await s.waitForTimeout(ms);
  await s.evaluate(() => document.getElementById('bild').dispatchEvent(new PointerEvent('pointerup', { pointerId: 3, pointerType: 'touch', bubbles: true })));
};
const warteAuf = (s, z, ms = 15000) => s.waitForFunction((z) => window.__fadenlicht.zustand() === z, z, { timeout: ms });

const browser = await chromium.launch({ channel: process.env.KANAL || 'chrome', headless: !process.env.SICHTBAR });
const kontext = await browser.newContext({
  viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true,
});
const seite = await kontext.newPage();
const meldungen = [];
seite.on('console', (m) => { if (m.type() === 'error') meldungen.push(m.text()); });
seite.on('pageerror', (e) => meldungen.push(String(e)));
const fehlgeladen = [];
seite.on('response', (r) => { if (r.status() >= 400) fehlgeladen.push(r.url()); });

// 1. Start
await seite.goto(ADRESSE);
await seite.waitForTimeout(700);
pruefe(await zustand(seite) === 'titel', 'Titelbild erscheint');
pruefe(await seite.locator('#titel h1').isVisible(), 'Titel «Fadenlicht» sichtbar');
await seite.screenshot(bild('1-titel'));

// 2. Ein ganz kurzer Tipp lässt niemanden abstürzen: das Spiel wartet aufs Halten
await seite.touchscreen.tap(200, 500);
await seite.waitForTimeout(2500);
pruefe(await zustand(seite) === 'spiel' && !(await seite.evaluate(() => window.__fadenlicht.welt().gestartet)), 'Kurzer Tipp: kein Absturz, das Spiel wartet aufs Halten');
// Halten und loslassen: Glühwürmchen fliegt los und fällt ohne Nachfassen ins Wasser
await halte(seite, 600);
pruefe(await seite.evaluate(() => window.__fadenlicht.welt().gestartet), 'Halten startet die Runde');
await warteAuf(seite, 'ende');
await seite.waitForTimeout(700);
pruefe(await seite.locator('#ende .karte').isVisible(), 'Endkarte erscheint');
pruefe((await seite.locator('#endeGrund').textContent()) === 'Platsch!', 'Ende im Wasser wird benannt');
const ersterStand = await seite.evaluate(() => JSON.parse(localStorage.getItem('fadenlicht:v1')));
pruefe(ersterStand && ersterStand.best > 0, 'Bestleistung wird gespeichert');
await seite.screenshot(bild('2-ende'));

// 3. Neustart mit Tippen und Halten irgendwo
const neustart = halte(seite, 600);
await seite.waitForTimeout(100);
pruefe(await zustand(seite) === 'spiel', 'Tippen und Halten irgendwo startet neu');
pruefe(!(await seite.locator('#ende').isVisible()), 'Endkarte ist weg');
await neustart;
await warteAuf(seite, 'ende');
await seite.waitForTimeout(600);

// 4. Neustart über den Knopf, dann eine ganze Runde wirklich spielen:
//    ein Selbstspieler schickt echte Finger-Ereignisse an die Seite.
await seite.locator('#nochmal').tap();
pruefe(await zustand(seite) === 'spiel', 'Knopf «Nochmal spielen» startet neu');
const lauf = seite.evaluate(async () => {
  const sim = await import('./js/sim.js');
  const f = window.__fadenlicht;
  let unten = false;
  const sende = (art) => document.getElementById('bild').dispatchEvent(new PointerEvent(art, { pointerId: 7, pointerType: 'touch', bubbles: true }));
  let bilder = 0, laengstes = 0, lang = 0;
  const beginn = performance.now(); let zuletzt = beginn;
  return await new Promise((fertig) => {
    function takt(t) {
      bilder++;
      const d = t - zuletzt; zuletzt = t;
      if (d > laengstes) laengstes = d;
      if (d > 25) lang++;
      const w = f.welt();
      if (f.zustand() !== 'spiel' || t - beginn > 60000) {
        if (unten) sende('pointerup');
        fertig({ sekunden: (t - beginn) / 1000, bilder, laengstes, lang, meter: sim.meter(w), punkte: sim.punkte(w), perlen: w.perlenZahl, grund: w.todGrund, zustand: f.zustand() });
        return;
      }
      const soll = !w.gestartet ? true : sim.selbstspieler(w);
      if (soll !== unten) { unten = soll; sende(soll ? 'pointerdown' : 'pointerup'); }
      requestAnimationFrame(takt);
    }
    requestAnimationFrame(takt);
  });
});
await seite.waitForTimeout(2500);
await seite.screenshot(bild('3-spiel-anfang'));
await seite.waitForFunction(() => { const w = window.__fadenlicht.welt(); return w.kletten.some((k) => k.x - w.px > 80 && k.x - w.px < 260); }, null, { timeout: 30000 }).catch(() => {});
await seite.screenshot(bild('4-spiel-klette'));
await seite.waitForFunction(() => window.__fadenlicht.welt().px > 330 * 80 || window.__fadenlicht.zustand() !== 'spiel', null, { timeout: 60000 }).catch(() => {});
await seite.screenshot(bild('5-spiel-nacht'));
const e = await lauf;
const bps = e.bilder / e.sekunden;
console.log(`info Runde: ${e.sekunden.toFixed(1)} s, ${e.meter} m, ${e.punkte} Punkte, ${e.perlen} Perlen, Ende: ${e.grund || 'läuft noch'}`);
console.log(`info Bildrate ${bps.toFixed(1)} pro Sekunde, längstes Bild ${e.laengstes.toFixed(0)} ms, ${e.lang} von ${e.bilder} Bildern über 25 ms`);
pruefe(e.meter > 150, `Eine Runde über mehr als 150 m gespielt (${e.meter} m)`);
pruefe(e.perlen > 0, 'Perlen werden gesammelt');
pruefe(bps > 50, 'Bildrate über 50 pro Sekunde');

// 5. Pause
if (await zustand(seite) !== 'spiel') { await seite.waitForTimeout(700); await seite.locator('#nochmal').tap(); }
await halte(seite, 500); // kurz schwingen, dann fliegt das Glühwürmchen
await seite.locator('#pauseKnopf').tap();
pruefe(await zustand(seite) === 'pause', 'Pause-Knopf hält das Spiel an');
const z1 = await seite.evaluate(() => window.__fadenlicht.welt().zeit);
await seite.waitForTimeout(500);
const z2 = await seite.evaluate(() => window.__fadenlicht.welt().zeit);
pruefe(z1 === z2, 'In der Pause steht die Spielzeit still');
await seite.screenshot(bild('6-pause'));
await seite.locator('#weiter').tap();
pruefe(await zustand(seite) === 'bereit', 'Nach «Weiterspielen» wartet das Spiel auf den Finger');
const z3 = await seite.evaluate(() => window.__fadenlicht.welt().zeit);
pruefe(z3 === z2, 'Bis dahin fällt niemand ins Wasser');
await seite.touchscreen.tap(200, 500);
pruefe(await zustand(seite) === 'spiel', 'Ein Tipp setzt das Spiel fort');
await warteAuf(seite, 'ende');

// 6. Ton-Schalter und Speichern über einen Neustart der Seite hinweg
await seite.locator('#tonKnopf').tap();
pruefe(await seite.locator('#tonKnopf').getAttribute('aria-pressed') === 'false', 'Ton lässt sich ausschalten');
const vorher = await seite.evaluate(() => JSON.parse(localStorage.getItem('fadenlicht:v1')));
await seite.reload();
await seite.waitForTimeout(500);
pruefe(await seite.locator('#tonKnopf').getAttribute('aria-pressed') === 'false', 'Ton bleibt nach Neuladen aus');
pruefe(Number((await seite.locator('#best').textContent()).replace(/\D/g, '')) === vorher.best, `Bestleistung ${vorher.best} bleibt gespeichert`);
pruefe(vorher.best >= e.punkte, 'Bestleistung enthält die gespielte Runde');
await seite.locator('#tonKnopf').tap();

// 7. Andere Bildschirmformen
await seite.setViewportSize({ width: 844, height: 390 });
await seite.waitForTimeout(400);
await seite.screenshot(bild('7-quer'));
await seite.setViewportSize({ width: 320, height: 568 });
await seite.waitForTimeout(400);
await seite.screenshot(bild('8-klein'));
const ragtRaus = await seite.evaluate(() => document.documentElement.scrollWidth > innerWidth || [...document.querySelectorAll('#titel *')].some((n) => { const r = n.getBoundingClientRect(); return r.right > innerWidth + 1 || r.left < -1; }));
pruefe(!ragtRaus, 'Auf 320 px Breite ragt nichts über den Rand');

// 8. Geführte Einführung: ein Neuling, der nur den Anweisungen folgt, kommt sicher über die ersten Meter
{
  const neu = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  const s = await neu.newPage();
  s.on('pageerror', (e) => meldungen.push(String(e)));
  await s.goto(GRUND);
  await s.waitForTimeout(600);
  const e2 = await s.evaluate(async () => {
    const sim = await import('./js/sim.js');
    const f = window.__fadenlicht;
    const sende = (art) => document.getElementById('bild').dispatchEvent(new PointerEvent(art, { pointerId: 5, pointerType: 'touch', bubbles: true }));
    const warte = (ms) => new Promise((r) => setTimeout(r, ms));
    let unten = true, stopps = 0, standStill = true;
    sende('pointerdown');
    const beginn = performance.now();
    while (performance.now() - beginn < 40000 && f.zustand() === 'spiel' && sim.meter(f.welt()) < 45) {
      const text = f.lehrStopp();
      if (text) {
        stopps++;
        const z = f.welt().zeit;
        await warte(450); // der Neuling liest und reagiert langsam
        if (f.welt().zeit !== z) standStill = false;
        const soll = text.includes('halten');
        if (soll !== unten) { unten = soll; sende(soll ? 'pointerdown' : 'pointerup'); }
        await warte(60); // dem Spiel Zeit für das nächste Bild geben
      }
      await warte(16);
    }
    return { meter: sim.meter(f.welt()), zustand: f.zustand(), stopps, standStill, hinweis: document.getElementById('hinweis').textContent };
  });
  console.log(`info Einführung: ${e2.meter} m, ${e2.stopps} Anweisungen, Zustand ${e2.zustand}`);
  pruefe(e2.stopps >= 4, 'Die Einführung gibt Anweisungen («Jetzt loslassen!», «Jetzt Finger auflegen und halten!»)');
  pruefe(e2.standStill, 'Während einer Anweisung steht das Spiel still');
  pruefe(e2.meter >= 45 && e2.zustand === 'spiel', `Ein Neuling, der nur den Anweisungen folgt, kommt ohne Absturz durch die Einführung (${e2.meter} m)`);
  await s.screenshot(bild('10-einfuehrung'));
  await neu.close();
}

pruefe(meldungen.length === 0, 'Keine Fehlermeldungen im Browser' + (meldungen.length ? ': ' + meldungen.join(' | ') : ''));
pruefe(fehlgeladen.length === 0, 'Alle Dateien werden geladen' + (fehlgeladen.length ? ': ' + fehlgeladen.join(', ') : ''));

await browser.close();
console.log(fehler ? `\n${fehler} Prüfung(en) fehlgeschlagen` : '\nAlle Prüfungen bestanden');
process.exit(fehler ? 1 : 0);
