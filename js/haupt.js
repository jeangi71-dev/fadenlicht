// Fadenlicht – Ablauf, Bedienung, Anzeige.
import { neueWelt, schritt, setzeHalten, zurueckInsWarten, selbstspieler, zielLampion, inReichweite, meter, punkte, SCHRITT, EINHEIT_PRO_METER } from './sim.js';
import { erstelleBild } from './zeichnen.js';
import * as ton from './ton.js';

const SPEICHER = 'fadenlicht:v1';
const el = (id) => document.getElementById(id);

// Gespeicherter Stand: nur auf diesem Gerät, kein Konto, kein Server.
function lade() {
  try {
    const d = JSON.parse(localStorage.getItem(SPEICHER) || '{}');
    return { best: d.best | 0, besteMeter: d.besteMeter | 0, ton: d.ton !== false, runden: d.runden | 0 };
  } catch { return { best: 0, besteMeter: 0, ton: true, runden: 0 }; }
}
function sichere() {
  try { localStorage.setItem(SPEICHER, JSON.stringify(stand)); } catch { /* privater Modus: dann eben nicht */ }
}
const stand = lade();
const zahl = new Intl.NumberFormat('de-CH');

const ruhigAbfrage = window.matchMedia('(prefers-reduced-motion: reduce)');
const bild = erstelleBild(el('bild'));

let welt = neueWelt();
let zustand = 'titel';       // titel | spiel | ende | pause | bereit (nach der Pause, wartet auf den Finger)
function setzeZustand(z) { zustand = z; document.body.dataset.zustand = z; }
setzeZustand('titel');
let rekordGefeiert = false;
let endeSeit = 0;
let markeX = 0;              // Marke der weitesten Strecke, je Runde fest
// Geführte Einführung: In den ersten Runden bleibt das Spiel im richtigen Moment stehen
// und sagt, was zu tun ist, bis man den Rhythmus aus Halten und Loslassen kennt.
const LEHR_METER = 45;
const hilfeAus = new URLSearchParams(location.search).has('ohnehilfe');
// Sie bleibt an, bis man einmal über die Lehrstrecke hinausgekommen ist (egal wie viele Versuche).
const brauchtEinfuehrung = () => !hilfeAus && stand.besteMeter < LEHR_METER;
let lehrRunde = brauchtEinfuehrung();
let lehrStopp = '';
let gemerkterDruck = false;  // Druck während der kurzen Sperre nach dem Ende
let einfrieren = 0;          // ganz kurzer Stillstand beim Aufprall
let uhr = 0;
let rest = 0;
let letzteZeit = 0;
let vorX = welt.px, vorY = welt.py;
const sp = { x: welt.px, y: welt.py };
let gezeigtePunkte = -1;
const finger = new Set();
let tasteUnten = false;

ton.setzeTon(stand.ton);
zeigeTonKnopf();
zeigeBest();
bild.groesse();
bild.neu(welt);

function zeigeBest() {
  el('best').textContent = stand.best > 0 ? 'Bestleistung ' + zahl.format(stand.best) : '';
}
function zeigeTonKnopf() {
  const k = el('tonKnopf');
  k.setAttribute('aria-pressed', String(stand.ton));
  k.title = stand.ton ? 'Ton ist an' : 'Ton ist aus';
}
function hinweis(text) {
  const h = el('hinweis');
  if (text) { if (h.textContent !== text) h.textContent = text; h.classList.add('sichtbar'); }
  else h.classList.remove('sichtbar');
}

function setzeMarke() { markeX = stand.besteMeter >= 20 ? stand.besteMeter * EINHEIT_PRO_METER : 0; }
setzeMarke();

function neueRunde(sofortHalten) {
  welt = neueWelt();
  lehrRunde = brauchtEinfuehrung();
  lehrStopp = '';
  setzeMarke();
  zeigeBest();
  vorX = sp.x = welt.px; vorY = sp.y = welt.py;
  rekordGefeiert = false;
  gezeigtePunkte = -1;
  rest = 0;
  bild.neu(welt);
  el('ende').hidden = true;
  el('pause').hidden = true;
  el('titel').classList.add('weg');
  setzeZustand('spiel');
  if (sofortHalten) setzeHalten(welt, true);
}

function beende() {
  setzeZustand('ende');
  endeSeit = uhr;
  finger.clear(); tasteUnten = false; gemerkterDruck = false;
  hinweis('');
  const p = punkte(welt), m = meter(welt);
  const neuerRekord = p > stand.best;
  const alt = stand.best;
  if (m >= 5) stand.runden++; // Fehlstarts zählen nicht als gespielte Runde
  if (neuerRekord) stand.best = p;
  if (m > stand.besteMeter) stand.besteMeter = m;
  sichere();
  el('endeGrund').textContent = welt.todGrund === 'klette' ? 'Autsch, eine Klette!' : 'Platsch!';
  el('endePunkte').textContent = zahl.format(p);
  el('endePunkte').className = p >= 100000 ? 'sehrlang' : p >= 1000 ? 'lang' : '';
  el('endeStrecke').textContent = zahl.format(m) + '\u00A0m';
  el('endePerlen').textContent = welt.perlenZahl;
  const r = el('endeRekord');
  r.classList.toggle('neu', neuerRekord);
  r.textContent = neuerRekord ? 'Neuer Rekord!' : alt === 0 ? 'Halte den Finger, um zu schwingen' : alt - p <= 0 ? 'Bestleistung eingestellt' : 'Noch ' + zahl.format(alt - p) + ' bis zur Bestleistung ' + zahl.format(alt);
  if (neuerRekord && alt > 0) ton.klangRekord();
  zeigeBest();
  // Die Karte kommt kurz nach dem Platscher, damit man ihn noch sieht.
  setTimeout(() => {
    if (zustand !== 'ende') return;
    el('ende').hidden = false;
    el('nochmal').focus({ preventScroll: true, focusVisible: false });
  }, 420);
}

function pausiere() {
  if (zustand !== 'spiel') return;
  setzeZustand('pause');
  finger.clear(); tasteUnten = false;
  el('pause').hidden = false;
  el('weiter').focus({ preventScroll: true, focusVisible: false });
  hinweis('');
  ton.tonPause(true);
}
// Nach der Pause bleibt das Spiel stehen, bis der Finger wieder aufliegt.
// So fällt niemand ins Wasser, nur weil er den Knopf gedrückt hat.
function weiter() {
  if (zustand !== 'pause') return;
  el('pause').hidden = true;
  setzeZustand('bereit');
  hinweis('Tippe und halte, dann geht es weiter');
}
function fortsetzen() {
  setzeZustand('spiel');
  hinweis('');
  ton.tonPause(false);
  letzteZeit = 0;
  setzeHalten(welt, true);
}

function verarbeite(e) {
  bild.ereignis(e);
  switch (e.typ) {
    case 'haken': ton.klangHaken(e.nr); break;
    case 'los': ton.klangLos(); break;
    case 'leer': ton.klangLeer(); break;
    case 'perle': ton.klangPerle(e.nr); break;
    case 'kette': ton.klangKette(); break;
    case 'knapp': ton.klangKnapp(); break;
    case 'meilenstein': ton.klangMeilenstein(); break;
    case 'tod':
      ton.klangTod(e.grund);
      if (!ruhigAbfrage.matches) einfrieren = 0.07;
      if (navigator.vibrate) navigator.vibrate(18);
      beende();
      break;
  }
}

// --- Bedienung: der ganze Bildschirm ist Tippfläche ---
function druck() {
  ton.tonBereit();
  if (zustand === 'titel') { neueRundeAusTitel(); return; }
  if (zustand === 'bereit') { fortsetzen(); return; }
  if (zustand === 'ende') { if (uhr - endeSeit > 0.5) neueRunde(true); else gemerkterDruck = true; return; }
  if (zustand === 'spiel') setzeHalten(welt, true);
}
function neueRundeAusTitel() {
  el('titel').classList.add('weg');
  setzeZustand('spiel');
  setzeHalten(welt, true);
}
function los() {
  if (zustand !== 'spiel' || finger.size > 0 || tasteUnten) return;
  // Kurzer Tipp gleich nach dem Start: nicht abstürzen lassen, sondern aufs Halten warten.
  // (Nicht, wenn die Einführung gerade «Jetzt loslassen!» verlangt hat.)
  if (!lehrStopp && zurueckInsWarten(welt)) return;
  setzeHalten(welt, false);
}

const feld = el('bild');
window.addEventListener('pointerdown', (e) => {
  if (e.target instanceof Element && e.target.closest('button')) return;
  if (e.pointerType === 'mouse' && e.button !== 0) return;
  finger.add(e.pointerId);
  druck();
});
// Auf Handys gilt erst das Loslassen als Nutzeraktion, die Ton erlaubt.
const hoch = (e) => { ton.tonBereit(); if (finger.delete(e.pointerId)) los(); };
window.addEventListener('pointerup', hoch);
window.addEventListener('pointercancel', hoch);
window.addEventListener('blur', () => { finger.clear(); tasteUnten = false; if (zustand === 'spiel' && welt.gestartet) pausiere(); });
window.addEventListener('contextmenu', (e) => e.preventDefault());
feld.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
window.addEventListener('touchend', () => ton.tonBereit(), { passive: true });
window.addEventListener('click', () => ton.tonBereit());

window.addEventListener('keydown', (e) => {
  if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'Enter') {
    // Nur die runden Knöpfe oben behalten ihre eigene Tastenbedienung.
    if (e.target instanceof Element && e.target.closest('#knoepfe')) return;
    e.preventDefault();
    if (e.repeat) return;
    if (zustand === 'pause') { weiter(); return; }
    tasteUnten = true;
    druck();
  } else if (e.repeat) {
    // gedrückt gehaltene Tasten sollen Pause und Ton nicht flackern lassen
  } else if (e.code === 'Escape' || e.code === 'KeyP') {
    if (zustand === 'pause') weiter(); else if (zustand === 'bereit') { el('pause').hidden = false; setzeZustand('pause'); hinweis(''); } else pausiere();
  } else if (e.code === 'KeyM') schalteTon();
});
window.addEventListener('keyup', (e) => {
  if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'Enter') {
    if (!(e.target instanceof Element && e.target.closest('#knoepfe'))) e.preventDefault();
    tasteUnten = false; los();
  }
});

function schalteTon() {
  stand.ton = !stand.ton;
  ton.tonBereit();
  ton.setzeTon(stand.ton);
  if (stand.ton) ton.klangKnopf();
  zeigeTonKnopf();
  sichere();
}
// Nach einem Klick mit Maus oder Finger den Fokus wieder abgeben,
// sonst schaltet die Leertaste den Knopf statt das Glühwürmchen zu steuern.
const fokusWeg = (e) => { if (e.detail > 0) e.currentTarget.blur(); };
el('tonKnopf').addEventListener('click', (e) => { schalteTon(); fokusWeg(e); });
el('pauseKnopf').addEventListener('click', (e) => {
  fokusWeg(e);
  if (zustand === 'pause') weiter();
  else if (zustand === 'bereit') { el('pause').hidden = false; setzeZustand('pause'); hinweis(''); }
  else pausiere();
});
el('weiter').addEventListener('click', weiter);
el('nochmal').addEventListener('click', () => {
  if (zustand !== 'ende' || uhr - endeSeit < 0.5) return; // Sperre gegen versehentliches Auslösen
  ton.tonBereit();
  neueRunde(false);
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden) { if (zustand === 'spiel' && welt.gestartet) pausiere(); else ton.tonPause(true); }
  else if (zustand !== 'pause' && zustand !== 'bereit') ton.tonPause(false);
});
window.addEventListener('resize', () => bild.groesse());

// --- Spielschleife: feste Rechenschritte, das Bild wird dazwischen geglättet ---
function bildlauf(jetzt) {
  requestAnimationFrame(bildlauf);
  if (!letzteZeit) letzteZeit = jetzt;
  let dt = (jetzt - letzteZeit) / 1000;
  letzteZeit = jetzt;
  if (dt > 0.1) dt = 0.1; // nach einem Hänger nicht vorspulen
  if (zustand === 'pause' || zustand === 'bereit') dt = 0;
  uhr += dt;

  // Einführung: steht das Glühwürmchen an einer Stelle, an der man handeln muss, wartet das Spiel.
  lehrStopp = '';
  if (lehrRunde && zustand === 'spiel' && welt.gestartet && !welt.tot && meter(welt) < LEHR_METER) {
    const soll = selbstspieler(welt);
    if (!soll && welt.halten) lehrStopp = 'Jetzt loslassen!';
    else if (soll && !welt.halten && inReichweite(welt, zielLampion(welt))) lehrStopp = 'Jetzt Finger auflegen und halten!';
  }

  if (!lehrStopp) rest += dt;
  while (rest >= SCHRITT) {
    vorX = welt.px; vorY = welt.py;
    schritt(welt);
    rest -= SCHRITT;
    if (welt.ereignisse.length) {
      const liste = welt.ereignisse.splice(0);
      for (const e of liste) verarbeite(e);
    }
  }
  const a = rest / SCHRITT;
  sp.x = vorX + (welt.px - vorX) * a;
  sp.y = vorY + (welt.py - vorY) * a;

  if (zustand === 'spiel') {
    const p = punkte(welt);
    if (p !== gezeigtePunkte) {
      const k = el('punkte');
      k.textContent = zahl.format(p);
      if (p - gezeigtePunkte >= 2 && gezeigtePunkte >= 0 && !ruhigAbfrage.matches && k.animate) {
        k.animate([{ transform: 'none' }, { transform: 'scale(1.14)', offset: 0.4 }, { transform: 'none' }], { duration: 220, easing: 'ease-out' });
      }
      gezeigtePunkte = p;
    }
    if (!rekordGefeiert && stand.best > 0 && p > stand.best) {
      rekordGefeiert = true;
      el('best').textContent = 'Neuer Rekord';
      bild.ereignis({ typ: 'rekord' });
      ton.klangRekord();
    }
    // Hinweise nur in den ersten Runden und auf den ersten Metern
    el('hinweis').classList.toggle('laut', !!lehrStopp);
    if (!welt.gestartet) hinweis('Finger auflegen und halten');
    else if (lehrStopp) hinweis(lehrStopp);
    else if (lehrRunde && meter(welt) < LEHR_METER) {
      hinweis(welt.haken ? 'Halten … du schwingst' : welt.halten ? 'Weiter halten …' : 'Du fliegst …');
    } else if (lehrRunde && meter(welt) < LEHR_METER + 25) {
      hinweis('Sehr gut! Jetzt allein weiter');
    } else if (!hilfeAus && stand.runden < 3 && meter(welt) < 25) {
      hinweis(welt.haken ? 'Loslassen: fliegen' : welt.halten ? 'Zu weit weg – weiter halten' : 'Halten: Faden spannen');
    } else hinweis('');
  }

  // Wer gleich nach dem Ende wieder drückt und hält, startet nach der Sperre von selbst.
  if (zustand === 'ende' && gemerkterDruck && uhr - endeSeit > 0.5) {
    gemerkterDruck = false;
    if (finger.size > 0 || tasteUnten) neueRunde(true);
  }
  if (einfrieren > 0) { einfrieren -= dt; dt = 0; }
  bild.zeichne(welt, sp, dt, {
    uhr,
    ruhig: ruhigAbfrage.matches,
    besteX: markeX,
  });
}
requestAnimationFrame(bildlauf);

// In der Android-App liegen alle Dateien schon auf dem Gerät, dort braucht es keinen Offline-Helfer.
const inApp = navigator.userAgent.includes('FadenlichtApp');
if ('serviceWorker' in navigator && location.protocol === 'https:' && !inApp) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}

// Für Prüfungen in der Entwicklung und für die Android-Hülle (Zurück-Taste, Wechsel in den Hintergrund)
window.__fadenlicht = {
  welt: () => welt, zustand: () => zustand, stand, lehrStopp: () => lehrStopp,
  hintergrund() { if (zustand === 'spiel' && welt.gestartet) pausiere(); else ton.tonPause(true); },
  zurueck() { if (zustand === 'spiel' && welt.gestartet) { pausiere(); return 'stay'; } return 'exit'; },
};
