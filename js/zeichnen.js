// Fadenlicht – alles, was auf die Zeichenfläche kommt.
import { HOEHE, WASSER, EINHEIT_PRO_METER, zielLampion, inReichweite } from './sim.js';

const SCHRIFT_MIN_PX = 15; // schwebende Texte werden auf dem Bildschirm nie kleiner als das

const SICHT_MIN = 540;     // so viele Einheiten sind in der Breite mindestens zu sehen
const SPIELER_BEI = 0.24;  // Anteil der Breite, an dem das Glühwürmchen steht
const TAU = Math.PI * 2;

const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const STIMMUNGEN = [
  // Abenddämmerung
  { himmel: ['#1a1747', '#5b2c66', '#f4a95c'], fern: '#3a1f55', nah: '#26163f', wasser: ['#3b2a63', '#17143a'], linie: '#f7b77a', stern: 0.75 },
  // tiefe Nacht
  { himmel: ['#060a26', '#102650', '#2c6a8a'], fern: '#0f2247', nah: '#0a1633', wasser: ['#123058', '#060d24'], linie: '#8fd8e8', stern: 1 },
  // Morgenrot
  { himmel: ['#2b2a6b', '#b0527a', '#ffd08a'], fern: '#5a3470', nah: '#3a2152', wasser: ['#6a4a80', '#2a1c48'], linie: '#ffe1b0', stern: 0.35 },
].map((s) => ({
  himmel: s.himmel.map(hex), fern: hex(s.fern), nah: hex(s.nah),
  wasser: s.wasser.map(hex), linie: hex(s.linie), stern: s.stern,
}));
const STIMMUNG_LAENGE = 300 * EINHEIT_PRO_METER;

const mischF = (a, b, t) => `rgb(${(a[0] + (b[0] - a[0]) * t) | 0},${(a[1] + (b[1] - a[1]) * t) | 0},${(a[2] + (b[2] - a[2]) * t) | 0})`;
const LAMPION_FARBEN = ['#ffcf6b', '#ffb45e', '#ff9d6e', '#ffe08f'];

function leuchtBild(farbeInnen, farbeMitte, groesse = 128) {
  const c = document.createElement('canvas');
  c.width = c.height = groesse;
  const g = c.getContext('2d');
  const v = g.createRadialGradient(groesse / 2, groesse / 2, 0, groesse / 2, groesse / 2, groesse / 2);
  v.addColorStop(0, farbeInnen);
  v.addColorStop(0.35, farbeMitte);
  v.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = v;
  g.fillRect(0, 0, groesse, groesse);
  return c;
}

// fester Zufallswert aus einer Zahl
function streu(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

export function erstelleBild(canvas) {
  const g = canvas.getContext('2d', { alpha: false });
  let breitePx = 1, hoehePx = 1, dpr = 1, mass = 1, sichtB = SICHT_MIN, obenExtra = 0;
  let kamX = 0;
  let ruhig = false; // «Bewegung reduzieren»

  const glutWarm = leuchtBild('rgba(255,243,190,0.95)', 'rgba(255,190,90,0.38)');
  const glutGruen = leuchtBild('rgba(255,255,255,1)', 'rgba(170,255,110,0.45)');
  const glutBlau = leuchtBild('rgba(255,255,255,1)', 'rgba(130,235,255,0.5)', 64);
  const glutRot = leuchtBild('rgba(255,120,120,0.5)', 'rgba(255,60,90,0.18)');

  // Mondsichel als eigene Form, damit keine dunkle Scheibe vor dem Himmel steht
  const mondBild = document.createElement('canvas');
  mondBild.width = mondBild.height = 160;
  {
    const m = mondBild.getContext('2d');
    m.fillStyle = '#fff3d6';
    m.beginPath(); m.arc(80, 80, 68, 0, TAU); m.fill();
    m.globalCompositeOperation = 'destination-out';
    m.beginPath(); m.arc(108, 62, 60, 0, TAU); m.fill();
  }

  const sterne = [];
  for (let i = 0; i < 110; i++) sterne.push({ x: streu(i), y: streu(i + 99) * 0.62, r: 0.8 + streu(i + 7) * 1.5, p: streu(i + 31) * TAU });

  const teilchen = [];   // Funken und Spritzer
  const ringe = [];      // Wasserringe
  const schilder = [];   // schwebende Texte
  const spur = [];       // Leuchtspur
  let wackeln = 0;
  let spielerWeg = false;
  let flugWinkel = 0;
  let spurZeit = 0;
  let zielMarke = -1, zielSeit = 0;
  // Farben und Verläufe werden nur neu gebaut, wenn sich die Stimmung ändert.
  let farbSchluessel = '', F = null;

  function groesse() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    breitePx = Math.max(1, canvas.clientWidth); hoehePx = Math.max(1, canvas.clientHeight);
    canvas.width = Math.round(breitePx * dpr);
    canvas.height = Math.round(hoehePx * dpr);
    mass = Math.min(hoehePx / HOEHE, breitePx / SICHT_MIN);
    sichtB = breitePx / mass;
    obenExtra = hoehePx / mass - HOEHE; // zusätzlicher Himmel über der Welt bei schmalen Bildschirmen
    farbSchluessel = '';
  }

  function neu(w) {
    teilchen.length = 0; ringe.length = 0; schilder.length = 0; spur.length = 0; spurZeit = 0;
    wackeln = 0; spielerWeg = false;
    kamX = !w.gestartet && w.haken ? w.haken.x - sichtB * 0.45 : w.px - sichtB * SPIELER_BEI;
  }

  function funken(x, y, zahl, farbe, kraft = 260, schwer = 500) {
    if (ruhig) zahl = Math.ceil(zahl / 3);
    for (let i = 0; i < zahl; i++) {
      if (teilchen.length > 260) teilchen.shift();
      const w = Math.random() * TAU, k = kraft * (0.3 + Math.random() * 0.7);
      teilchen.push({ x, y, vx: Math.cos(w) * k, vy: Math.sin(w) * k, leben: 0, dauer: 0.35 + Math.random() * 0.45, gr: 2 + Math.random() * 3.5, farbe, schwer });
    }
  }

  function schild(text, x, y, farbe = '#fff', gross = false) {
    schilder.push({ text, x, y, leben: 0, dauer: gross ? 1.6 : 1.0, farbe, gross });
  }

  // Spielereignisse in Effekte übersetzen
  function ereignis(e) {
    switch (e.typ) {
      case 'haken': funken(e.x, e.y, 10, '#fff1b8', 200, 300); break;
      case 'leer': funken(e.x, e.y, 5, '#b8a8d8', 120, 300); break;
      case 'perle': funken(e.x, e.y, 6, '#b9f6ff', 170, 200); break;
      case 'kette': schild('Perlenkette +5', e.x, e.y - 40, '#b9f6ff'); funken(e.x, e.y, 18, '#ffffff', 300, 250); break;
      case 'knapp': schild('Knapp! +3', e.x, e.y - 30, '#ffd9a0'); break;
      case 'los': funken(e.x, e.y, 4, '#d4ff9a', 110, 250); break;
      case 'meilenstein': schild(e.wert + ' m', 0, 300, '#ffffff', true); break;
      case 'rekord': schild('Neuer Rekord!', 0, 420, '#fff1a8', true); break;
      case 'tod':
        spielerWeg = true;
        if (!ruhig) wackeln = 0.28;
        if (e.grund === 'wasser') {
          for (let i = 0; i < (ruhig ? 8 : 30); i++) {
            const w = -Math.PI / 2 + (Math.random() - 0.5) * 1.5, k = 250 + Math.random() * 520;
            teilchen.push({ x: e.x + (Math.random() - 0.5) * 20, y: WASSER - 4, vx: Math.cos(w) * k, vy: Math.sin(w) * k, leben: 0, dauer: 0.6 + Math.random() * 0.5, gr: 3 + Math.random() * 4, farbe: '#cfe9ff', schwer: 1500 });
          }
          ringe.push({ x: e.x, leben: 0, dauer: 1.1 }, { x: e.x, leben: -0.22, dauer: 1.1 });
        } else {
          funken(e.x, e.y, 34, '#ffb0a0', 460, 900);
          funken(e.x, e.y, 14, '#d4ff9a', 300, 900);
        }
        break;
    }
  }

  function zeichneHuegel(farbe, versatz, basis, hub, f1, f2) {
    g.fillStyle = farbe;
    g.beginPath();
    g.moveTo(0, HOEHE);
    for (let sx = 0; sx <= sichtB + 24; sx += 24) {
      const x = sx + versatz;
      g.lineTo(sx, basis - Math.sin(x * f1) * hub - Math.sin(x * f2 + 1.7) * hub * 0.45);
    }
    g.lineTo(sichtB + 24, HOEHE);
    g.closePath();
    g.fill();
  }

  function zeichneLampion(a, zeit) {
    const sx = a.x - kamX;
    if (sx < -90 || sx > sichtB + 90) return;
    const farbe = LAMPION_FARBEN[a.id % LAMPION_FARBEN.length];
    const wiegen = ruhig ? 0 : Math.sin(zeit * 1.3 + a.id) * 2.5;
    // Schnur
    g.strokeStyle = 'rgba(8,6,26,0.85)';
    g.lineWidth = 2;
    g.beginPath(); g.moveTo(sx, -obenExtra); g.lineTo(sx + wiegen * 0.4, a.y - 30); g.stroke();
    // Schein
    const gr = 150 + a.puls * 70;
    g.globalCompositeOperation = 'lighter';
    g.globalAlpha = 0.85;
    g.drawImage(glutWarm, sx - gr / 2, a.y - gr / 2, gr, gr);
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
    // Körper
    const f = 1 + a.puls * 0.16;
    g.save();
    g.translate(sx + wiegen * 0.4, a.y);
    g.scale(f, f);
    g.fillStyle = farbe;
    g.beginPath(); g.ellipse(0, 0, 19, 24, 0, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(150,70,30,0.45)';
    g.lineWidth = 1.5;
    g.beginPath(); g.ellipse(0, 0, 9, 24, 0, 0, TAU); g.stroke();
    g.beginPath(); g.moveTo(0, -24); g.lineTo(0, 24); g.stroke();
    g.fillStyle = '#6d2f2a';
    g.fillRect(-9, -29, 18, 6);
    g.fillRect(-7, 23, 14, 5);
    g.strokeStyle = '#6d2f2a';
    g.lineWidth = 2;
    g.beginPath(); g.moveTo(0, 28); g.lineTo(wiegen, 42); g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.55)';
    g.beginPath(); g.ellipse(-7, -8, 3.5, 8, 0.3, 0, TAU); g.fill();
    g.restore();
    // Bewegte Lampions tragen kleine Pfeile, damit man sie auch ohne Hinsehen erkennt
    if (a.amp) {
      g.fillStyle = '#ffffff';
      g.strokeStyle = 'rgba(20,12,50,0.7)';
      g.lineWidth = 2;
      for (let r = -1; r <= 1; r += 2) {
        g.beginPath();
        g.moveTo(sx + 44, a.y + r * 24); g.lineTo(sx + 34, a.y + r * 8); g.lineTo(sx + 54, a.y + r * 8);
        g.closePath(); g.stroke(); g.fill();
      }
    }
  }

  function zeichneKlette(c, zeit) {
    const sx = c.x - kamX;
    if (sx < -80 || sx > sichtB + 80) return;
    g.globalCompositeOperation = 'lighter';
    g.drawImage(glutRot, sx - 75, c.y - 75, 150, 150);
    g.globalCompositeOperation = 'source-over';
    g.save();
    g.translate(sx, c.y);
    g.rotate(c.dreh + (ruhig ? 0 : zeit * 0.5));
    g.fillStyle = '#1b0f24';
    g.strokeStyle = '#ff7f8c';
    g.lineWidth = 2.5;
    g.lineJoin = 'round';
    g.beginPath();
    const zacken = 11;
    for (let i = 0; i < zacken * 2; i++) {
      const w = (i / (zacken * 2)) * TAU, r = i % 2 ? c.r * 0.58 : c.r;
      g.lineTo(Math.cos(w) * r, Math.sin(w) * r);
    }
    g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#ff7f8c';
    g.beginPath(); g.arc(-6, -3, 3, 0, TAU); g.arc(6, -3, 3, 0, TAU); g.fill();
    g.restore();
  }

  // w: Welt, sp: geglättete Position des Glühwürmchens, dt: Sekunden seit dem letzten Bild
  function zeichne(w, sp, dt, opt) {
    ruhig = opt.ruhig;
    const zeit = opt.uhr;

    // Kamera folgt weich
    // Vor dem Start zeigt die Kamera den ersten Lampion, an dem das Glühwürmchen pendelt.
    const zielKam = !w.gestartet && w.haken ? w.haken.x - sichtB * 0.45 : sp.x - sichtB * SPIELER_BEI;
    kamX += (zielKam - kamX) * Math.min(1, dt * (w.gestartet ? 9 : 4));
    if (!Number.isFinite(kamX)) kamX = zielKam;

    let wx = 0, wy = 0;
    if (wackeln > 0) {
      wackeln -= dt;
      const k = Math.max(0, wackeln) * 40;
      wx = (Math.random() - 0.5) * k; wy = (Math.random() - 0.5) * k;
    }
    g.setTransform(mass * dpr, 0, 0, mass * dpr, wx * dpr, (obenExtra * mass + wy) * dpr);

    // Stimmung je nach Strecke überblenden
    const lage = Math.max(0, kamX + sichtB * SPIELER_BEI) / STIMMUNG_LAENGE;
    const nr = Math.floor(lage);
    let t = (lage - nr - 0.8) / 0.2;
    t = t <= 0 ? 0 : t * t * (3 - 2 * t);
    const A = STIMMUNGEN[nr % 3], B = STIMMUNGEN[(nr + 1) % 3];

    // Himmel
    const schluessel = (nr % 3) + ':' + t.toFixed(3);
    if (schluessel !== farbSchluessel) {
      farbSchluessel = schluessel;
      const himmel = g.createLinearGradient(0, -obenExtra, 0, WASSER);
      himmel.addColorStop(0, mischF(A.himmel[0], B.himmel[0], t));
      himmel.addColorStop(0.6, mischF(A.himmel[1], B.himmel[1], t));
      himmel.addColorStop(1, mischF(A.himmel[2], B.himmel[2], t));
      const wasser = g.createLinearGradient(0, WASSER, 0, HOEHE);
      wasser.addColorStop(0, mischF(A.wasser[0], B.wasser[0], t));
      wasser.addColorStop(1, mischF(A.wasser[1], B.wasser[1], t));
      F = {
        himmel, wasser,
        oben: mischF(A.himmel[0], B.himmel[0], t),
        fern: mischF(A.fern, B.fern, t), nah: mischF(A.nah, B.nah, t),
        linie: mischF(A.linie, B.linie, t),
      };
    }
    g.fillStyle = F.himmel;
    g.fillRect(-20, -obenExtra - 20, sichtB + 40, HOEHE + obenExtra + 40);

    // Sterne und Mond
    const sternKraft = A.stern + (B.stern - A.stern) * t;
    g.fillStyle = '#fff';
    const sternBahn = Math.max(1400, sichtB + 60);
    for (let i = 0; i < sterne.length; i++) {
      const s = sterne[i];
      const sx = ((s.x * sternBahn - kamX * 0.02) % sternBahn + sternBahn) % sternBahn;
      if (sx > sichtB + 4) continue;
      g.globalAlpha = sternKraft * (ruhig ? 0.7 : 0.55 + 0.45 * Math.sin(zeit * 1.5 + s.p));
      g.beginPath(); g.arc(sx, s.y * HOEHE - obenExtra * 0.6, s.r, 0, TAU); g.fill();
    }
    g.globalAlpha = 1;
    const mondBahn = sichtB + 240;
    const mondX = (((sichtB * 0.78 - kamX * 0.012) % mondBahn) + mondBahn) % mondBahn - 120;
    const mondY = 120 - obenExtra * 0.85;
    g.globalCompositeOperation = 'lighter';
    g.globalAlpha = 0.4;
    g.drawImage(glutWarm, mondX - 118, mondY - 104, 220, 220);
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
    g.drawImage(mondBild, mondX - 40, mondY - 40, 80, 80);

    // Hügel
    zeichneHuegel(F.fern, kamX * 0.12, 835, 52, 0.0042, 0.011);
    zeichneHuegel(F.nah, kamX * 0.26 + 400, 880, 28, 0.006, 0.017);

    // Wasser
    g.fillStyle = F.wasser;
    g.fillRect(-20, WASSER, sichtB + 40, HOEHE - WASSER + 30);
    // Spiegelungen der Lampions
    g.globalCompositeOperation = 'lighter';
    g.globalAlpha = 0.3;
    for (let i = 0; i < w.lampions.length; i++) {
      const sx = w.lampions[i].x - kamX;
      if (sx < -60 || sx > sichtB + 60) continue;
      g.drawImage(glutWarm, sx - 34 + (ruhig ? 0 : Math.sin(zeit * 2 + i) * 4), WASSER - 6, 68, 120);
    }
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
    // Wellenlinie
    g.strokeStyle = F.linie;
    g.globalAlpha = 0.75;
    g.lineWidth = 2.5;
    g.beginPath();
    for (let sx = -10; sx <= sichtB + 12; sx += 12) {
      const y = WASSER + (ruhig ? 0 : Math.sin((sx + kamX) * 0.021 + zeit * 1.6) * 3);
      if (sx === -10) g.moveTo(sx, y); else g.lineTo(sx, y);
    }
    g.stroke();
    g.globalAlpha = 1;

    // Marke der weitesten Strecke
    if (opt.besteX > 0) {
      const sx = opt.besteX - kamX;
      if (sx > -40 && sx < sichtB + 40) {
        g.strokeStyle = 'rgba(255,241,168,0.55)';
        g.lineWidth = 2;
        g.setLineDash([4, 12]);
        g.beginPath(); g.moveTo(sx, 110); g.lineTo(sx, WASSER); g.stroke();
        g.setLineDash([]);
        g.fillStyle = 'rgba(255,241,168,0.9)';
        g.beginPath(); g.moveTo(sx, 110); g.lineTo(sx + 26, 121); g.lineTo(sx, 132); g.closePath(); g.fill();
        g.font = '700 ' + Math.max(20, 13 / mass) + 'px Nunito, sans-serif';
        g.textAlign = 'left';
        g.lineJoin = 'round';
        g.lineWidth = 5;
        g.strokeStyle = 'rgba(20,12,50,0.7)';
        g.strokeText('Rekord', sx + 8, 100);
        g.fillText('Rekord', sx + 8, 100);
      }
    }

    // Lampions
    for (let i = 0; i < w.lampions.length; i++) zeichneLampion(w.lampions[i], zeit);

    // Zielring: zeigt, wohin der nächste Faden geht
    if (!w.tot && !w.haken) {
      const z = zielLampion(w);
      const sx = z.x - kamX;
      const nah = inReichweite(w, z);
      // Wechselt das Ziel, blendet die Markierung kurz ein, statt aufzublitzen.
      const aussen = sx > sichtB + 10;
      const marke = z.id * 2 + (aussen ? 1 : 0);
      if (marke !== zielMarke) { zielMarke = marke; zielSeit = 0; }
      zielSeit += dt;
      g.globalAlpha = ruhig ? 1 : Math.min(1, zielSeit / 0.15);
      if (nah && !spielerWeg) {
        // feine Linie: dorthin geht der Faden
        g.strokeStyle = 'rgba(255,255,255,0.16)';
        g.lineWidth = 2;
        g.setLineDash([3, 10]);
        g.beginPath(); g.moveTo(sp.x - kamX, sp.y); g.lineTo(sx, z.y); g.stroke();
      }
      if (!aussen) {
        // erreichbar: heller Ring; zu weit weg: blasser, enger Ring
        g.strokeStyle = nah ? 'rgba(255,255,255,0.9)' : 'rgba(255,255,255,0.28)';
        g.lineWidth = nah ? 3 : 2;
        g.setLineDash([7, 9]);
        g.lineDashOffset = ruhig ? 0 : -zeit * 30;
        g.beginPath(); g.arc(sx, z.y, nah ? 40 : 32, 0, TAU); g.stroke();
        g.setLineDash([]);
      } else {
        // Ziel liegt noch ausserhalb: Pfeil am rechten Rand auf seiner Höhe
        g.fillStyle = nah ? 'rgba(255,255,255,0.9)' : 'rgba(255,255,255,0.35)';
        g.beginPath();
        g.moveTo(sichtB - 12, z.y); g.lineTo(sichtB - 34, z.y - 14); g.lineTo(sichtB - 34, z.y + 14);
        g.closePath(); g.fill();
      }
      g.setLineDash([]);
      g.lineDashOffset = 0;
      g.globalAlpha = 1;
    } else zielMarke = -1;

    // Perlen
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < w.perlen.length; i++) {
      const q = w.perlen[i];
      if (q.weg) continue;
      const sx = q.x - kamX;
      if (sx < -30) continue;
      if (sx > sichtB + 30) break;
      const gr = 40 + (ruhig ? 0 : Math.sin(zeit * 4 + q.nr * 0.9) * 6);
      g.drawImage(glutBlau, sx - gr / 2, q.y - gr / 2, gr, gr);
    }
    g.globalCompositeOperation = 'source-over';

    // Kletten
    for (let i = 0; i < w.kletten.length; i++) zeichneKlette(w.kletten[i], zeit);

    // Leuchtspur
    if (!spielerWeg) {
      spurZeit += dt;
      if (spurZeit >= 1 / 60 || spur.length === 0) {
        spurZeit = 0;
        spur.push(sp.x, sp.y);
        if (spur.length > 44) spur.splice(0, 2);
      }
    } else if (spur.length) spur.splice(0, 2);
    // Drei durchgehende Züge übereinander: hinten dünn und blass, vorn breit und hell.
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.strokeStyle = 'rgba(190,255,130,0.16)';
    const punkte = spur.length / 2;
    for (let zug = 0; zug < 3; zug++) {
      const ab = Math.floor(punkte * zug / 3) * 2;
      if (spur.length - ab < 4) continue;
      g.lineWidth = 3 + zug * 4;
      g.beginPath();
      g.moveTo(spur[ab] - kamX, spur[ab + 1]);
      for (let i = ab + 2; i < spur.length; i += 2) g.lineTo(spur[i] - kamX, spur[i + 1]);
      g.stroke();
    }

    if (!spielerWeg) {
      const px = sp.x - kamX, py = sp.y;
      // Faden
      if (w.haken) {
        const ax = w.haken.x - kamX, ay = w.haken.y;
        g.strokeStyle = 'rgba(200,255,150,0.28)';
        g.lineWidth = 7;
        g.beginPath(); g.moveTo(ax, ay); g.lineTo(px, py); g.stroke();
        g.strokeStyle = '#f3ffd9';
        g.lineWidth = 2.2;
        g.beginPath(); g.moveTo(ax, ay); g.lineTo(px, py); g.stroke();
      }
      // Glühwürmchen
      g.globalCompositeOperation = 'lighter';
      const puls = 110 + (ruhig ? 0 : Math.sin(zeit * 6) * 8);
      g.drawImage(glutGruen, px - puls / 2, py - puls / 2, puls, puls);
      g.globalCompositeOperation = 'source-over';
      const ziel = Math.atan2(w.vy, Math.max(120, Math.abs(w.vx)) * (w.vx < -60 ? -1 : 1));
      let dw = ziel - flugWinkel;
      while (dw > Math.PI) dw -= TAU; while (dw < -Math.PI) dw += TAU;
      flugWinkel += dw * Math.min(1, dt * 10);
      g.save();
      g.translate(px, py);
      g.rotate(flugWinkel);
      g.scale(1.5, 1.5);
      const schlag = ruhig ? 0.5 : Math.abs(Math.sin(zeit * 38));
      g.fillStyle = 'rgba(255,255,255,0.55)';
      g.beginPath(); g.ellipse(-1, -9 - schlag * 3, 9, 4 + schlag * 3, -0.5, 0, TAU); g.fill();
      g.beginPath(); g.ellipse(3, -8 - schlag * 2, 7, 3 + schlag * 2.5, -0.2, 0, TAU); g.fill();
      g.fillStyle = '#2a1d3a';
      g.beginPath(); g.ellipse(6, 0, 7, 5, 0, 0, TAU); g.fill();
      g.fillStyle = '#f6ffd6';
      g.beginPath(); g.ellipse(-5, 0, 8, 6.5, 0, 0, TAU); g.fill();
      g.restore();
    }

    // Teilchen
    g.globalCompositeOperation = 'lighter';
    for (let i = teilchen.length - 1; i >= 0; i--) {
      const p = teilchen[i];
      p.leben += dt;
      if (p.leben >= p.dauer) { teilchen[i] = teilchen[teilchen.length - 1]; teilchen.pop(); continue; }
      p.vy += p.schwer * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      const k = 1 - p.leben / p.dauer;
      g.globalAlpha = k;
      g.fillStyle = p.farbe;
      g.beginPath(); g.arc(p.x - kamX, p.y, p.gr * (0.4 + k * 0.6), 0, TAU); g.fill();
    }
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';

    // Wasserringe
    for (let i = ringe.length - 1; i >= 0; i--) {
      const r = ringe[i];
      r.leben += dt;
      if (r.leben >= r.dauer) { ringe.splice(i, 1); continue; }
      if (r.leben < 0) continue;
      const k = r.leben / r.dauer;
      g.strokeStyle = `rgba(230,245,255,${(1 - k) * 0.8})`;
      g.lineWidth = 3;
      g.beginPath(); g.ellipse(r.x - kamX, WASSER + 4, 20 + k * 130, 4 + k * 14, 0, 0, TAU); g.stroke();
    }

    // Schilf im Vordergrund
    const versatz = kamX * 1.25;
    const erstes = Math.floor(versatz / 130);
    g.strokeStyle = 'rgba(7,5,22,0.9)';
    g.lineCap = 'round';
    for (let n = erstes - 1; n < erstes + sichtB / 130 + 2; n++) {
      if (streu(n) < 0.35) continue;
      const bx = n * 130 + streu(n + 5) * 80 - versatz;
      for (let h = 0; h < 3; h++) {
        const hoch = 50 + streu(n * 3 + h) * 70;
        const neig = (streu(n * 7 + h) - 0.5) * 30 + (ruhig ? 0 : Math.sin(zeit * 1.1 + n + h) * 5);
        g.lineWidth = 5 - h;
        g.beginPath();
        g.moveTo(bx + h * 11, HOEHE + 10);
        g.quadraticCurveTo(bx + h * 11, HOEHE - hoch * 0.5, bx + h * 11 + neig, HOEHE - hoch);
        g.stroke();
      }
    }

    // Schwebende Texte
    g.textAlign = 'center';
    for (let i = schilder.length - 1; i >= 0; i--) {
      const s = schilder[i];
      s.leben += dt;
      if (s.leben >= s.dauer) { schilder.splice(i, 1); continue; }
      const k = s.leben / s.dauer;
      const ein = Math.min(1, s.leben * 8);
      g.globalAlpha = Math.min(1, (1 - k) * 2.5) * ein;
      let gr = Math.max(s.gross ? 64 : 30, (s.gross ? 26 : SCHRIFT_MIN_PX) / mass);
      g.font = '700 ' + gr + 'px Fraunces, Georgia, serif';
      let breite = g.measureText(s.text).width;
      if (breite > sichtB - 48) {
        gr *= (sichtB - 48) / breite;
        g.font = '700 ' + gr + 'px Fraunces, Georgia, serif';
        breite = sichtB - 48;
      }
      // Grosse Texte stehen fest in der Bildmitte, kleine bei ihrem Ereignis, aber nie über den Rand hinaus.
      const rand = breite / 2 + 16;
      const sx = s.gross ? sichtB / 2 : Math.max(rand, Math.min(sichtB - rand, s.x - kamX));
      const sy = s.y - (ruhig ? 0 : k * 50);
      g.lineJoin = 'round';
      g.lineWidth = gr * 0.2;
      g.strokeStyle = 'rgba(20,12,50,0.8)';
      g.strokeText(s.text, sx, sy);
      g.fillStyle = s.farbe;
      g.fillText(s.text, sx, sy);
    }
    g.globalAlpha = 1;
  }

  return { groesse, neu, zeichne, ereignis };
}
