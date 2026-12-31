/* Música y sonidos hechos al vuelo: guitarra de cuerda pulsada, palmas, ruidos de la casa y voces sin palabras. */
const Musica = (() => {
  'use strict';
  const op = { musica: true, sonido: true, voces: true }; let ac = null, mus = null, son = null, reloj = 0, prox = 0, paso = 0, tema = 'casa', fiesta = false; const cuerdas = {};
  const f = n => 440 * Math.pow(2, (n - 69) / 12);
  function abre() {
    if (ac) { if (ac.state === 'suspended' && !document.hidden) ac.resume().catch(() => { }); return; }
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); mus = ac.createGain(); son = ac.createGain(); mus.gain.value = op.musica ? .32 : 0; son.gain.value = op.sonido ? .8 : 0; mus.connect(ac.destination); son.connect(ac.destination); prox = ac.currentTime + .15; reloj = setInterval(cuece, 160); } catch (e) { ac = null; }
  }
  // Cuerda pulsada (Karplus-Strong): se calcula una vez por nota
  function cuerda(n) {
    if (cuerdas[n]) return cuerdas[n]; const sr = 22050, N = Math.round(sr / f(n)), L = sr * 1.7 | 0, b = ac.createBuffer(1, L, sr), d = b.getChannelData(0), r = new Float32Array(N); let ult = 0;
    for (let i = 0; i < N; i++) { ult = ult * .45 + (Math.random() * 2 - 1) * .55; r[i] = ult; } let j = 0; for (let i = 0; i < L; i++) { const k = (j + 1) % N; d[i] = r[j]; r[j] = (r[j] + r[k]) * .4982; j = k; } for (let i = 0; i < 40; i++) d[i] *= i / 40; for (let i = 0; i < 2000; i++) d[L - 1 - i] *= i / 2000; return cuerdas[n] = b;
  }
  const toca = (n, t, v) => { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = cuerda(n); g.gain.value = v; s.connect(g).connect(mus); s.start(t); };
  let agua = null, ruido = null; const soplo = () => { if (!ruido) { ruido = ac.createBuffer(1, 11025, 22050); const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } return ruido; };
  function golpe(t, v, fr, dur, sal, q = 1.2) { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = soplo(); b.type = 'bandpass'; b.frequency.value = fr; b.Q.value = q; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0005, t + dur); s.connect(b).connect(g).connect(sal); s.start(t); s.stop(t + dur); }
  // La menor, sol, fa, mi: la cadencia de toda la vida, en corcheas
  const AC = [[45, 57, 60, 64], [43, 55, 59, 62], [41, 53, 57, 60], [40, 52, 56, 59]], ESC = [64, 65, 68, 69, 71, 72, 74, 76], FR = [[5, 4, 3, 2, 1, 2, 3, 1], [3, 3, 5, 3, 2, 1, 0, -1], [7, 6, 5, 4, 5, 4, 3, 2], [0, 1, 0, -1, 2, 1, 0, -1]];
  let frase = 0;
  function cuece() {
    if (!ac || ac.state !== 'running') return; if (!op.musica) { prox = ac.currentTime + .1; return; } if (prox < ac.currentTime) prox = ac.currentTime + .05;
    const cor = fiesta ? .2 : tema === 'calma' ? .52 : tema === 'mapa' ? .27 : .31;
    while (prox < ac.currentTime + .5) {
      const c = paso % 8, comp = Math.floor(paso / 8), a = AC[comp % 4], vuelta = Math.floor(comp / 4) % 6, melo = tema === 'mapa' || vuelta % 3 !== 0; if (c === 0 && comp % 4 === 0) frase = Math.floor(Math.random() * FR.length);
      if (tema === 'calma') { if (c === 0) toca(a[0], prox, .4); if (c === 2 || c === 5) toca(a[1 + (c === 5 ? 1 : 0)], prox, .16); prox += cor; paso++; continue; }
      if (c === 0) toca(a[0], prox, .55); if (c === 4) toca(a[0] + 7, prox, .3); if (c % 2 || !melo) toca(a[1 + [0, 1, 2, 1][c >> 1]], prox + (c % 2 ? .012 : 0), .24);
      if (melo) { const F = FR[(frase + comp) % FR.length][c], calla = (paso * 7 + vuelta * 3) % 5 === 0; if (F >= 0 && !calla) { const n = ESC[Math.max(0, Math.min(7, F - (comp % 4 === 2 ? 1 : 0)))]; toca(n + (n % 12 === 8 && comp % 4 !== 3 ? -1 : 0), prox, .34); if (c === 7 && comp % 4 === 3) { toca(65, prox + cor * .33, .2); toca(64, prox + cor * .66, .26); } } }
      if (fiesta || vuelta >= 4) { if (c % 2) golpe(prox, .22, 1700, .07, mus); if (c === 6) golpe(prox + cor * .5, .13, 1900, .06, mus); }
      prox += cor; paso++;
    }
  }
  const nota = (fr, dur = .08, tipo = 'triangle', v = .08, fin = fr, ret = 0) => { if (!op.sonido || !ac) return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + ret; o.type = tipo; o.frequency.setValueAtTime(fr, t); o.frequency.exponentialRampToValueAtTime(fin, t + dur); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g).connect(son); o.start(t); o.stop(t + dur); };
  // ---------- Voces: nadie dice nada, pero cada cual lo dice a su manera ----------
  // Un oscilador hace de garganta y tres filtros, de boca. Las vocales son las frecuencias de esos filtros
  const VOCAL = { a: [780, 1300, 2600], e: [470, 1850, 2550], i: [310, 2250, 2950], o: [480, 880, 2450], u: [330, 760, 2300], m: [260, 1050, 2200] }, JA = ['a', 'e', 'i', 'o', 'a'];
  const garganta = p => { let h = 2166136261; for (const c of String(p.id)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); let n = h >>> 0; const q = () => { n = Math.imul(n ^ n >>> 15, 2246822519) + 0x6D2B79F5 >>> 0; return ((n ^ n >>> 13) >>> 0) % 9973 / 9973; }; q(); return { tono: p.nino ? 300 + q() * 70 : p.f ? 172 + q() * 78 : 92 + q() * 56, boca: (p.nino ? 1.280 : p.f ? 1.120 : .960) + q() * .1, prisa: .8 + q() * .5, tiembla: p.viejo ? .012 + q() * .028 : .006, onda: q() < .6 ? 'sawtooth' : 'square', ja: JA[Math.floor(q() * 5)], ronca: q() > .72, baile: q() }; };
  // Cada sílaba: [vocal, dura, hueco, tono al empezar, tono al acabar, fuerza, soplo]
  function silabas(v, tipo, az) {
    const L = [], V = 'aeoaieou', d = 1 / v.prisa, n = (a, b) => a + Math.floor(az() * (b - a + 1));
    if (tipo === 'risa') { const k = n(4, 7), a = 1.420 + az() * .2; for (let i = 0; i < k; i++) L.push([v.ja, .075, .062 * d, a - i * .075, a - i * .075 - .1, 1 - i * .09, .5]); if (v.ronca) L.push(['u', .16, .02, .8, 1.150, .3, .9]); }
    else if (tipo === 'queja') { L.push(['m', .16, 0, 1.080, 1.120, .7, 0], ['o', .34 * d, .04, 1.120, .74, .9, .1]); if (az() < .5) L.push(['m', .2, 0, .8, .7, .5, 0]); }
    else if (tipo === 'bosteza') L.push(['a', .3, 0, .9, 1.350, .55, .4], ['a', .5, 0, 1.350, .95, .8, .3], ['u', .42, 0, .95, .62, .45, .4]);
    else if (tipo === 'sorpresa') L.push([az() < .5 ? 'o' : 'u', .2, .02, 1.150, 1.750, .9, .2]);
    else if (tipo === 'saluda') L.push(['o', .13, .02, 1.050, 1.250, .9, .1], ['a', .26, 0, 1.450, 1.020, 1, 0]);
    else if (tipo === 'gusto') L.push(['m', .2, 0, 1.050, 1.300, .8, 0], ['m', .36, 0, 1.300, .92, .9, 0]);
    else if (tipo === 'canta') { const E = [[0, 3, 5, 7, 5, 3], [7, 5, 3, 5, 0], [0, 5, 7, 8, 7]][n(0, 2)]; E.forEach((s, i) => { const f = Math.pow(2, s / 12); L.push([['a', 'o', 'e'][i % 3], i === E.length - 1 ? .7 : .24, .03, f, f * (i === E.length - 1 ? .985 : 1), .85, 0]); }); }
    else { const pre = tipo === 'pregunta', k = pre ? n(3, 5) : n(4, 9); for (let i = 0; i < k; i++) { const q = i / (k - 1 || 1), fin = i === k - 1, b = pre ? .96 + q * q * .5 : 1.140 - q * .3 + Math.sin(i * 2.300 + v.baile * 6) * .09, dur = (.075 + az() * .07 + (fin ? .08 : 0)) * d; L.push([V[n(0, 7)], dur, (az() < .16 ? .13 : .018) * d, b, b * (pre && fin ? 1.280 : fin ? .82 : .97), .75 + az() * .25, az() < .3 ? .35 : 0]); } }
    return L;
  }
  function voz(cx, dest, p, tipo, vol = 1, pan = 0, az = Math.random, soplido = null) {
    const v = garganta(p), L = silabas(v, tipo, az), t0 = cx.currentTime + .02, o = cx.createOscillator(), en = cx.createGain(), sale = cx.createGain(), tr = cx.createOscillator(), trg = cx.createGain(), F = [0, 1, 2].map(i => { const f = cx.createBiquadFilter(), g = cx.createGain(); f.type = 'bandpass'; f.Q.value = [5, 9, 11][i]; g.gain.value = [1, .55, .2][i]; en.connect(f).connect(g).connect(sale); return f; }), pasa = cx.createBiquadFilter();
    o.type = v.onda; pasa.type = 'lowpass'; pasa.frequency.value = p.nino ? 4600 : 3400; o.connect(pasa).connect(en); tr.frequency.value = 4.800 + v.baile * 1.500; trg.gain.value = v.tono * v.tiembla * (tipo === 'canta' ? 1.800 : 1); tr.connect(trg).connect(o.frequency); en.gain.setValueAtTime(0, t0); let t = t0;
    for (const [vo, dur, hueco, a, b, fu, so] of L) {
      F.forEach((f, i) => f.frequency.setTargetAtTime(VOCAL[vo][i] * v.boca, t, i ? .018 : .014)); o.frequency.setValueAtTime(v.tono * a, t); o.frequency.linearRampToValueAtTime(v.tono * b, t + dur); const at = Math.min(.03, dur * .3); en.gain.setValueAtTime(.0001, t); en.gain.linearRampToValueAtTime(fu, t + at); en.gain.setValueAtTime(fu, t + Math.max(at, dur * .6)); en.gain.linearRampToValueAtTime(.0001, t + dur);
      if (so && soplido) { const s = cx.createBufferSource(), g = cx.createGain(), q = cx.createBiquadFilter(); s.buffer = soplido; s.loop = true; q.type = 'bandpass'; q.frequency.value = VOCAL[vo][1] * v.boca; q.Q.value = .9; g.gain.setValueAtTime(so * .07 * fu, t - .01); g.gain.exponentialRampToValueAtTime(.001, t + Math.min(.12, dur)); s.connect(q).connect(g).connect(sale); g.gain.value = 0; s.start(t - .01); s.stop(t + Math.min(.13, dur)); } t += dur + hueco;
    }
    sale.gain.value = vol * (v.onda === 'square' ? .78 : 1.050) * (p.mega ? 2 : p.f || p.nino ? .85 : 1.150); let fin = sale; if (p.mega) { const b = cx.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = 1500; b.Q.value = 1.800; sale.connect(b); fin = b; } if (cx.createStereoPanner) { const q = cx.createStereoPanner(); q.pan.value = Math.max(-1, Math.min(1, pan)); fin.connect(q); fin = q; } fin.connect(dest);
    o.start(t0); tr.start(t0); o.stop(t + .05); tr.stop(t + .05); return t - t0;
  }
  let hablan = 0; const di = (p, tipo, vol, pan) => { if (!ac || ac.state !== 'running' || !op.voces || !op.sonido || hablan > 3) return 0; try { const d = voz(ac, son, p, tipo, vol, pan, Math.random, soplo()); hablan++; setTimeout(() => { hablan--; }, d * 1000 + 60); return d; } catch (e) { return 0; } };
  const S = {
    clic: () => nota(520, .04, 'triangle', .05), pon: () => { nota(180, .13, 'square', .05, 80); if (op.sonido) golpe(ac.currentTime + .05, .25, 500, .1, son); }, bien: () => { nota(660, .1); nota(880, .18, 'triangle', .08, 880, .09); }, mal: () => nota(230, .28, 'sawtooth', .035, 130), caja: () => { nota(988, .07); nota(1319, .22, 'triangle', .07, 1319, .07); },
    cura: () => [784, 988, 1175].forEach((q, i) => nota(q, .12, 'triangle', .045, q, i * .06)), boom: () => { if (!op.sonido) return; golpe(ac.currentTime, .9, 110, .5, son, .5); golpe(ac.currentTime, .4, 900, .25, son, .5); nota(90, .5, 'sawtooth', .12, 30); }, aviso: () => { nota(740, .14, 'sine', .08); nota(587, .24, 'sine', .08, 587, .15); }, paloma: () => { nota(420, .1, 'sine', .08, 300); if (op.sonido) for (let i = 0; i < 4; i++) golpe(ac.currentTime + i * .06, .12, 2400, .04, son); }, miau: () => nota(520, .32, 'sawtooth', .035, 760), ronroneo: () => { if (op.sonido) for (let i = 0; i < 26; i++) golpe(ac.currentTime + i * .042, .16 * Math.sin((i % 13 + .5) / 13 * 3.14), 95 + (i < 13 ? 0 : 25), .04, son, 1.5); }, cafe: () => { nota(500, .05, 'sine', .08, 900); nota(700, .07, 'sine', .07, 1200, .07); },
    dientes: () => { if (op.sonido) for (let i = 0; i < 4; i++) golpe(ac.currentTime + i * .07, .3, 2400, .03, son, 6); nota(700, .16, 'triangle', .06, 1100, .3); },
    paso: i => nota([440, 494, 523, 587, 659, 587, 523, 494][i % 8], .1, 'triangle', .07), campana: q => { nota(q ? 392 : 523, 1.1, 'sine', .12); nota(q ? 784 : 1046, .7, 'sine', .05); nota(q ? 1180 : 1575, .4, 'sine', .025); },
    trueno: () => { if (!op.sonido) return; const t = ac.currentTime + .25 + Math.random() * .4; golpe(t, .55, 95, 1.6, son, .4); golpe(t + .12, .3, 210, .9, son, .5); golpe(t + .55, .28, 80, 1.5, son, .4); },
    timbre: () => { nota(659, .16, 'sine', .07); nota(523, .3, 'sine', .07, 523, .17); },
    coge: () => nota(300, .12, 'sine', .09, 640), suelta: () => nota(600, .12, 'sine', .09, 260), estrella: i => nota([784, 988, 1319][i] || 784, .35, 'triangle', .1), triunfo: () => { [57, 60, 64, 69, 72, 76].forEach((n, i) => { if (op.sonido && ac) toca(n, ac.currentTime + i * .09, .7); }); }
  };
  document.addEventListener('visibilitychange', () => { if (ac) (document.hidden ? ac.suspend() : ac.resume()).catch(() => { }); });
  return { op, abre, voz, di, son: (k, a) => { if (ac && ac.state === 'running') try { S[k](a); } catch (e) { /* sin sonido */ } }, pon: (k, v) => { op[k] = v; if (ac && k !== 'voces') (k === 'musica' ? mus : son).gain.value = v ? (k === 'musica' ? .32 : .8) : 0; }, tema: t => { tema = t; }, fiesta: v => { fiesta = v; }, lluvia: v => { // ruido suave mientras cae
    if (!ac || ac.state !== 'running') return; if (!agua) { if (v < .05) return; const s = ac.createBufferSource(), f1 = ac.createBiquadFilter(), f2 = ac.createBiquadFilter(); agua = ac.createGain(); agua.gain.value = 0; s.buffer = soplo(); s.loop = true; f1.type = 'lowpass'; f1.frequency.value = 2600; f2.type = 'highpass'; f2.frequency.value = 500; s.connect(f1).connect(f2).connect(agua).connect(son); s.start(); } agua.gain.setTargetAtTime(v * .07, ac.currentTime, .5); } };
})();
