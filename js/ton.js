// Fadenlicht – alle Töne werden im Browser erzeugt, es gibt keine Tondateien.

let ctx = null, haupt = null, flaeche = null;
let an = true;
let pausiert = false;

// Fünftonleiter: klingt in jeder Reihenfolge angenehm.
const LEITER = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
const hz = (halbton) => 220 * Math.pow(2, halbton / 12);

export function tonBereit() {
  if (ctx) { if (!pausiert && ctx.state !== 'running') ctx.resume().catch(() => {}); return; }
  const K = window.AudioContext || window.webkitAudioContext;
  if (!K) return;
  ctx = new K();
  haupt = ctx.createGain();
  haupt.gain.value = an ? 0.9 : 0;
  const presse = ctx.createDynamicsCompressor();
  haupt.connect(presse); presse.connect(ctx.destination);
  starteFlaeche();
}

export function setzeTon(wert) {
  an = wert;
  if (haupt) haupt.gain.setTargetAtTime(an ? 0.9 : 0, ctx.currentTime, 0.03);
}

export function tonPause(pause) {
  pausiert = pause;
  if (!ctx) return;
  if (pause) ctx.suspend().catch(() => {}); else ctx.resume().catch(() => {});
}

// Leise Klangfläche im Hintergrund
function starteFlaeche() {
  flaeche = ctx.createGain();
  flaeche.gain.value = 0;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass'; filter.frequency.value = 520; filter.Q.value = 0.4;
  flaeche.connect(filter); filter.connect(haupt);
  for (const [f, verstimmt] of [[110, 0], [164.8, 4], [220, -5], [277.2, 3]]) {
    const o = ctx.createOscillator();
    o.type = 'triangle'; o.frequency.value = f; o.detune.value = verstimmt;
    const g = ctx.createGain(); g.gain.value = 0.25;
    // langsames An- und Abschwellen, jede Stimme in eigenem Tempo
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.05 + Math.random() * 0.08;
    const lg = ctx.createGain(); lg.gain.value = 0.18;
    lfo.connect(lg); lg.connect(g.gain);
    o.connect(g); g.connect(flaeche);
    o.start(); lfo.start();
  }
  flaeche.gain.setTargetAtTime(0.085, ctx.currentTime, 2.5);
}

function ton(frequenz, dauer, { art = 'sine', laut = 0.2, anstieg = 0.005, gleiten = 0, wann = 0 } = {}) {
  // Läuft der Ton-Kontext nicht, würden sich Klänge stauen und später alle auf einmal erklingen.
  if (!ctx || !an || ctx.state !== 'running') return;
  const t = ctx.currentTime + wann;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = art;
  o.frequency.setValueAtTime(frequenz, t);
  if (gleiten) o.frequency.exponentialRampToValueAtTime(Math.max(30, frequenz * gleiten), t + dauer);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(laut, t + anstieg);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
  o.connect(g); g.connect(haupt);
  o.start(t); o.stop(t + dauer + 0.03);
}

let rauschPuffer = null;
function rauschen(dauer, { laut = 0.3, von = 1800, bis = 200, wann = 0 } = {}) {
  if (!ctx || !an || ctx.state !== 'running') return;
  if (!rauschPuffer) {
    rauschPuffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = rauschPuffer.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const t = ctx.currentTime + wann;
  const q = ctx.createBufferSource(); q.buffer = rauschPuffer;
  const f = ctx.createBiquadFilter(); f.type = 'lowpass';
  f.frequency.setValueAtTime(von, t);
  f.frequency.exponentialRampToValueAtTime(bis, t + dauer);
  const g = ctx.createGain();
  g.gain.setValueAtTime(laut, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
  q.connect(f); f.connect(g); g.connect(haupt);
  q.start(t); q.stop(t + dauer + 0.02);
}

// Faden gespannt: gezupfte Saite, wandert langsam die Leiter hinauf und hinab
export function klangHaken(nr) {
  const stufe = LEITER[[0, 2, 4, 3, 5, 4, 2, 1][nr % 8]];
  const f = hz(stufe + 3);
  ton(f, 0.5, { art: 'triangle', laut: 0.22, anstieg: 0.004 });
  ton(f * 2, 0.22, { laut: 0.07 });
}

export function klangLos() {
  rauschen(0.16, { laut: 0.05, von: 900, bis: 2600 });
}

export function klangLeer() {
  ton(150, 0.12, { art: 'triangle', laut: 0.1, gleiten: 0.6 });
}

export function klangPerle(nr) {
  const f = hz(LEITER[4 + nr] + 12);
  ton(f, 0.28, { laut: 0.16 });
  ton(f * 2.01, 0.14, { laut: 0.05 });
}

export function klangKette() {
  [16, 19, 24, 28].forEach((s, i) => ton(hz(s + 12), 0.4, { laut: 0.13, wann: 0.05 + i * 0.06 }));
}

export function klangKnapp() {
  ton(hz(21), 0.25, { art: 'triangle', laut: 0.16, gleiten: 1.5 });
}

export function klangMeilenstein() {
  [7, 12, 16].forEach((s, i) => ton(hz(s + 12), 0.5, { art: 'triangle', laut: 0.12, wann: i * 0.09 }));
}

export function klangTod(grund) {
  if (grund === 'wasser') {
    rauschen(0.55, { laut: 0.4, von: 2600, bis: 180 });
    ton(180, 0.4, { laut: 0.25, gleiten: 0.35 });
    ton(520, 0.18, { laut: 0.08, gleiten: 2.2, wann: 0.12 });
  } else {
    rauschen(0.2, { laut: 0.3, von: 3200, bis: 500 });
    ton(300, 0.45, { art: 'sawtooth', laut: 0.14, gleiten: 0.3 });
  }
}

export function klangRekord() {
  [12, 16, 19, 24, 28, 31].forEach((s, i) => ton(hz(s), 0.6, { art: 'triangle', laut: 0.14, wann: 0.35 + i * 0.085 }));
}

export function klangKnopf() {
  ton(660, 0.08, { laut: 0.1 });
}
