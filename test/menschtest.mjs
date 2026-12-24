// Schätzt Rundenlängen für Menschen: der Selbstspieler reagiert verzögert und ungenau.
// node test/menschtest.mjs
import { neueWelt, schritt, setzeHalten, selbstspieler, meter, punkte } from '../js/sim.js';

function runde(saat, verzoegerung, streuung) {
  let z = saat * 7919;
  const zufall = () => ((z = (z * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  const w = neueWelt(saat);
  setzeHalten(w, true);
  let gewuenscht = true, wechselIn = -1, ziel = true;
  for (let i = 0; i < 120 * 600 && !w.tot; i++) {
    const soll = selbstspieler(w);
    if (soll !== gewuenscht) {
      gewuenscht = soll; ziel = soll;
      wechselIn = Math.max(0, Math.round((verzoegerung + (zufall() * 2 - 1) * streuung) * 120));
    }
    if (wechselIn === 0) setzeHalten(w, ziel);
    if (wechselIn >= 0) wechselIn--;
    schritt(w);
  }
  return { m: meter(w), p: punkte(w), t: w.zeit, grund: w.todGrund || 'lebt' };
}

for (const [name, v, s] of [['flink (0,10 s ± 0,04)', 0.10, 0.04], ['normal (0,18 s ± 0,08)', 0.18, 0.08], ['gemütlich (0,28 s ± 0,12)', 0.28, 0.12], ['Anfänger (0,40 s ± 0,18)', 0.40, 0.18]]) {
  const e = [];
  for (let saat = 1; saat <= 200; saat++) e.push(runde(saat, v, s));
  e.sort((a, b) => a.m - b.m);
  const zeit = e.map((x) => x.t).sort((a, b) => a - b);
  const gruende = {};
  for (const x of e) gruende[x.grund] = (gruende[x.grund] || 0) + 1;
  console.log(`${name.padEnd(28)} Meter: 10 % ${e[20].m}, Mitte ${e[100].m}, 90 % ${e[180].m} | Zeit: Mitte ${zeit[100].toFixed(0)} s, 90 % ${zeit[180].toFixed(0)} s |`, JSON.stringify(gruende));
}
