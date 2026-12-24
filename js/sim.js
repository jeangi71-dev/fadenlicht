// Fadenlicht – reine Spiellogik ohne Bild und Ton.
// Läuft auch ohne Browser (siehe test/simtest.mjs).
// Einheiten: Die Welt ist 1000 Einheiten hoch; 80 Einheiten sind ein Meter.

export const HOEHE = 1000;
export const WASSER = 900;          // Höhe der Wasserlinie
export const EINHEIT_PRO_METER = 80;
export const REICHWEITE = 530;      // so weit reicht der Lichtfaden
export const SCHRITT = 1 / 120;     // fester Zeitschritt in Sekunden

const SCHWERKRAFT = 1750;
const SCHWUNG_TEMPO = 700;          // bis zu diesem Tempo hilft das Spiel beim Schwingen
const SCHWUNG_KRAFT = 620;
const TEMPO_MAX = 1500;
const EINZUG = 950;                 // so schnell strafft sich ein zu langer Faden
const FADEN_MIN = 90;
const FADEN_MAX = 400;
const SPIELER_RADIUS = 9;
const VORAUS = 4400;               // so weit voraus wird die Strecke erzeugt (reicht auch für sehr breite Bildschirme)
const PERLE_RADIUS = 50;
const VOLL_SCHWER_BEI = 400 * EINHEIT_PRO_METER; // ab hier steigt die Schwierigkeit nicht mehr

function zufallsQuelle(saat) {
  let a = saat >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const misch = (a, b, t) => a + (b - a) * t;
const klemme = (v, a, b) => (v < a ? a : v > b ? b : v);

export function neueWelt(saat = (Math.random() * 2 ** 31) | 0, optionen = {}) {
  const w = {
    zufall: zufallsQuelle(saat),
    ohneKletten: !!optionen.ohneKletten,
    zeit: 0,
    startZeit: 0,
    gestartet: false,   // vor dem Start pendelt das Glühwürmchen nur
    halten: false,
    px: 0, py: 0, vx: 0, vy: 0,
    haken: null,        // Lampion, an dem der Faden hängt
    faden: 0,           // aktuelle Fadenlänge
    fadenZiel: 0,
    lampions: [],
    perlen: [],
    kletten: [],
    naechsteId: 1,
    letzteKletteLuecke: -9,
    klettenZahl: 0,
    luecke: 0,
    weitesteX: 0,
    bonus: 0,
    perlenZahl: 0,
    hakenZahl: 0,
    knappOffen: false,
    frischGehakt: false,
    leerGemeldet: false,
    naechsterMeilenstein: 100,
    tot: false,
    todGrund: '',
    todZeit: 0,
    ereignisse: [],
  };
  const erster = { id: 0, x: 0, y0: 300, y: 300, amp: 0, tempo: 0, phase: 0, puls: 0 };
  w.lampions.push(erster);
  w.haken = erster;
  w.faden = w.fadenZiel = 250;
  w.px = -170; w.py = 300 + Math.sqrt(250 * 250 - 170 * 170);
  fuelleStrecke(w);
  return w;
}

export function meter(w) {
  return Math.max(0, Math.floor(w.weitesteX / EINHEIT_PRO_METER));
}
export function punkte(w) {
  return meter(w) + w.bonus;
}

export function inReichweite(w, a) {
  const dx = w.px - a.x, dy = w.py - a.y;
  return dx * dx + dy * dy <= REICHWEITE * REICHWEITE;
}

// Der Lampion, zu dem ein neuer Faden gespannt würde: der erste vor dem Glühwürmchen.
// Ist der zu weit weg, darf es auch der gerade passierte sein (verzeiht zu frühes Loslassen).
export function zielLampion(w) {
  const l = w.lampions;
  let i = 0;
  while (i < l.length - 1 && l[i].x <= w.px + 20) i++;
  const vorn = l[i];
  if (i > 0 && !inReichweite(w, vorn) && inReichweite(w, l[i - 1])) return l[i - 1];
  return vorn;
}

function fuelleStrecke(w) {
  const z = w.zufall;
  let letzter = w.lampions[w.lampions.length - 1];
  while (letzter.x < w.px + VORAUS) {
    const s = klemme(letzter.x / VOLL_SCHWER_BEI, 0, 1);
    w.luecke++;
    // Alle paar Lampions zwei leichte zum Durchatmen.
    const erholung = w.luecke > 6 && w.luecke % 9 < 2;
    const leicht = w.luecke <= 4 || erholung;
    const sEff = leicht ? s * 0.25 : s;
    const dx = misch(205, 340, sEff) + (z() - 0.5) * misch(30, 70, sEff);
    const sprung = (z() * 2 - 1) * misch(45, 175, sEff);
    const y0 = klemme(letzter.y0 + sprung, 170, 470);
    const bewegt = !leicht && s > 0.3 && z() < misch(0, 0.38, (s - 0.3) / 0.7);
    const neu = {
      id: w.naechsteId++, x: letzter.x + dx, y0, y: y0,
      amp: bewegt ? misch(35, 70, z()) : 0,
      tempo: bewegt ? misch(1.6, 2.6, z()) : 0,
      phase: z() * 6.283, puls: 0,
    };
    // Perlenbogen in der Lücke
    const mitteY = (letzter.y0 + y0) / 2;
    if (w.luecke > 1 && z() < 0.62) {
      const kette = { rest: 5, id: neu.id };
      for (let k = 0; k < 5; k++) {
        const t = 0.26 + 0.12 * k;
        w.perlen.push({
          x: letzter.x + dx * t,
          y: klemme(mitteY + 215 - Math.sin((k / 4) * Math.PI) * 42, 260, WASSER - 150),
          weg: false, kette, nr: k,
        });
      }
    }
    // Klette: nie in zwei Lücken hintereinander, nie in leichten Abschnitten.
    // Sie sitzt entweder hoch oder tief, die Mitte bleibt immer frei.
    if (!w.ohneKletten && !leicht && letzter.x > 60 * EINHEIT_PRO_METER &&
        w.luecke - w.letzteKletteLuecke > 1 && z() < misch(0.22, 0.6, s)) {
      w.letzteKletteLuecke = w.luecke;
      // Die allererste Klette sitzt tief: man sieht sie, kommt aber fast sicher vorbei.
      const hoch = w.klettenZahl > 0 && z() < 0.6;
      w.klettenZahl++;
      const beide = w.klettenZahl > 1 && s > 0.55 && z() < misch(0, 0.45, (s - 0.55) / 0.45);
      const kx = letzter.x + dx * (0.45 + z() * 0.1);
      const obenY = Math.min(letzter.y0, y0) - 10 - z() * 40;
      if (hoch || beide) w.kletten.push({ x: kx, y: obenY, r: 34, hoch: true, dreh: z() * 6.283 });
      if (!hoch || beide) w.kletten.push({ x: kx + (beide ? 30 : 0), y: WASSER - 44, r: 30, hoch: false, dreh: z() * 6.283 });
    }
    w.lampions.push(neu);
    letzter = neu;
  }
  // Was weit hinter uns liegt, wird entfernt.
  const grenze = w.px - 1600;
  while (w.lampions.length > 3 && w.lampions[0].x < grenze && w.lampions[0] !== w.haken) w.lampions.shift();
  while (w.perlen.length && w.perlen[0].x < grenze) w.perlen.shift();
  while (w.kletten.length && w.kletten[0].x < grenze) w.kletten.shift();
}

function einhaken(w) {
  const a = zielLampion(w);
  if (!inReichweite(w, a)) {
    // Faden greift ins Leere; solange der Finger aufliegt, wird weiter versucht.
    if (!w.leerGemeldet) { w.leerGemeldet = true; w.ereignisse.push({ typ: 'leer', x: w.px, y: w.py }); }
    return;
  }
  w.leerGemeldet = false;
  const dx = w.px - a.x, dy = w.py - a.y;
  const abstand = Math.hypot(dx, dy);
  w.haken = a;
  w.faden = Math.max(abstand, FADEN_MIN);
  // Der Faden zieht sich so weit ein, dass der Bogen sicher über dem Wasser bleibt,
  // auch wenn ein bewegter Lampion gerade an seinem tiefsten Punkt hängt.
  w.fadenZiel = klemme(abstand, FADEN_MIN, Math.min(FADEN_MAX, WASSER - (a.y0 + a.amp) - 75));
  a.puls = 1;
  w.frischGehakt = true;
  w.hakenZahl++;
  w.ereignisse.push({ typ: 'haken', x: a.x, y: a.y, nr: w.hakenZahl });
}

function loslassen(w) {
  if (!w.haken) return;
  w.haken = null;
  w.ereignisse.push({ typ: 'los', x: w.px, y: w.py });
}

// Ein ganz kurzer Tipp gleich nach dem Start soll niemanden abstürzen lassen:
// solange noch nichts passiert ist, geht es zurück ins Warten am ersten Lampion.
export function zurueckInsWarten(w) {
  if (w.tot || !w.gestartet || w.hakenZahl > 0 || w.zeit - w.startZeit > 0.35 || !w.haken) return false;
  w.gestartet = false;
  w.halten = false;
  return true;
}

// Eingabe: true = Finger liegt auf, false = Finger weg.
export function setzeHalten(w, an) {
  if (w.tot) return;
  if (!w.gestartet) {
    if (an) { w.gestartet = true; w.halten = true; w.startZeit = w.zeit; w.ereignisse.push({ typ: 'start' }); }
    return;
  }
  if (an === w.halten) return;
  w.halten = an;
  w.leerGemeldet = false;
  if (an) einhaken(w); else loslassen(w);
}

function sterben(w, grund) {
  w.tot = true; w.todGrund = grund; w.todZeit = w.zeit; w.haken = null;
  w.ereignisse.push({ typ: 'tod', grund, x: w.px, y: w.py });
}

export function schritt(w) {
  const dt = SCHRITT;
  w.zeit += dt;
  const l = w.lampions;
  for (let i = 0; i < l.length; i++) {
    const a = l[i];
    if (a.amp) a.y = a.y0 + Math.sin(a.phase + w.zeit * a.tempo) * a.amp;
    if (a.puls > 0) a.puls = Math.max(0, a.puls - dt * 2.5);
  }
  if (w.tot) return;

  if (w.gestartet && w.halten && !w.haken) einhaken(w);

  w.vy += SCHWERKRAFT * dt;

  const a = w.haken;
  if (a) {
    // Schwunghilfe: unten im Bogen schiebt das Spiel in Bewegungsrichtung an,
    // im Spiel bevorzugt nach vorn, damit man nie verhungert.
    let nx = w.px - a.x, ny = w.py - a.y;
    const d = Math.hypot(nx, ny) || 1;
    nx /= d; ny /= d;
    if (ny > 0.35) {
      const tempo = Math.hypot(w.vx, w.vy);
      if (tempo < SCHWUNG_TEMPO) {
        // Tangente mit Blick nach rechts: (ny, -nx)
        let richtung = w.vx * ny - w.vy * nx >= 0 ? 1 : -1;
        if (w.gestartet && tempo < 220) richtung = 1;
        w.vx += ny * richtung * SCHWUNG_KRAFT * dt;
        w.vy += -nx * richtung * SCHWUNG_KRAFT * dt;
      }
    }
  }

  const tempo = Math.hypot(w.vx, w.vy);
  if (tempo > TEMPO_MAX) { w.vx *= TEMPO_MAX / tempo; w.vy *= TEMPO_MAX / tempo; }

  w.px += w.vx * dt;
  w.py += w.vy * dt;

  if (a) {
    if (w.faden > w.fadenZiel) w.faden = Math.max(w.fadenZiel, w.faden - EINZUG * dt);
    const dx = w.px - a.x, dy = w.py - a.y;
    const d = Math.hypot(dx, dy);
    if (d > w.faden) {
      const nx = dx / d, ny = dy / d;
      w.px = a.x + nx * w.faden;
      w.py = a.y + ny * w.faden;
      const radial = w.vx * nx + w.vy * ny;
      if (radial > 0) {
        const vorher = Math.hypot(w.vx, w.vy);
        w.vx -= nx * radial; w.vy -= ny * radial;
        if (w.frischGehakt) {
          // Beim ersten Straffen geht der Schwung nicht verloren, er wird in den Bogen umgelenkt
          // (begrenzt, damit aus einem senkrechten Sturz kein Katapult wird).
          const quer = Math.hypot(w.vx, w.vy);
          const neu = Math.min(vorher, Math.max(quer * 2.2, 380));
          if (quer > 1) { w.vx *= neu / quer; w.vy *= neu / quer; }
          else { w.vx = ny * neu; w.vy = -nx * neu; }
        }
      }
      w.frischGehakt = false;
    }
  }

  if (w.py < 24) { w.py = 24; if (w.vy < 0) w.vy *= -0.3; }

  if (!w.gestartet) return;

  if (w.px > w.weitesteX) w.weitesteX = w.px;

  // Perlen
  const p = w.perlen;
  for (let i = 0; i < p.length; i++) {
    const q = p[i];
    if (q.weg) continue;
    const dx = q.x - w.px;
    if (dx > 80) break;
    if (dx < -80) continue;
    const dy = q.y - w.py;
    if (dx * dx + dy * dy < PERLE_RADIUS * PERLE_RADIUS) {
      q.weg = true;
      w.perlenZahl++;
      w.bonus += 1;
      q.kette.rest--;
      w.ereignisse.push({ typ: 'perle', x: q.x, y: q.y, nr: 5 - q.kette.rest });
      if (q.kette.rest === 0) {
        w.bonus += 5;
        w.ereignisse.push({ typ: 'kette', x: q.x, y: q.y });
      }
    }
  }

  // Knapp überm Wasser: kleiner Bonus, wenn man wieder hochkommt
  if (w.py > WASSER - 55) w.knappOffen = true;
  else if (w.knappOffen && w.py < WASSER - 130) {
    w.knappOffen = false;
    w.bonus += 3;
    w.ereignisse.push({ typ: 'knapp', x: w.px, y: w.py });
  }

  const m = meter(w);
  if (m >= w.naechsterMeilenstein) {
    w.ereignisse.push({ typ: 'meilenstein', wert: w.naechsterMeilenstein });
    w.naechsterMeilenstein += 100;
  }

  // Kletten: die Trefferfläche ist deutlich kleiner als das Bild
  const k = w.kletten;
  for (let i = 0; i < k.length; i++) {
    const c = k[i];
    const dx = c.x - w.px, dy = c.y - w.py;
    const r = c.r * 0.72 + SPIELER_RADIUS;
    if (dx * dx + dy * dy < r * r) { sterben(w, 'klette'); return; }
  }
  if (w.py > WASSER - 6) { sterben(w, 'wasser'); return; }

  if (l[l.length - 1].x < w.px + VORAUS) fuelleStrecke(w);
}

// Einfacher Selbstspieler für Prüfungen: entscheidet, ob der Finger aufliegen soll.
export function selbstspieler(w) {
  if (w.haken) {
    const a = w.haken;
    const vorbei = w.px > a.x + w.faden * 0.42;
    return !(vorbei && w.vx > 0 && w.vy < 0);
  }
  const ziel = zielLampion(w);
  if (w.py > WASSER - 300) return true;
  if (w.vy > 0 && Math.hypot(w.px - ziel.x, w.py - ziel.y) > REICHWEITE * 0.85) return true;
  return w.vy > 0 && w.py > ziel.y + 40;
}
