/* Música y sonidos hechos al vuelo: guitarra de cuerda pulsada, palmas y ruidos de la casa. */
const Musica = (() => {
  'use strict';
  const op = { musica: true, sonido: true }; let ac = null, mus = null, son = null, reloj = 0, prox = 0, paso = 0, tema = 'casa', fiesta = false; const cuerdas = {};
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
    const cor = fiesta ? .2 : tema === 'mapa' ? .27 : .31;
    while (prox < ac.currentTime + .5) {
      const c = paso % 8, comp = Math.floor(paso / 8), a = AC[comp % 4], vuelta = Math.floor(comp / 4) % 6, melo = tema === 'mapa' || vuelta % 3 !== 0; if (c === 0 && comp % 4 === 0) frase = Math.floor(Math.random() * FR.length);
      if (c === 0) toca(a[0], prox, .55); if (c === 4) toca(a[0] + 7, prox, .3); if (c % 2 || !melo) toca(a[1 + [0, 1, 2, 1][c >> 1]], prox + (c % 2 ? .012 : 0), .24);
      if (melo) { const F = FR[(frase + comp) % FR.length][c], calla = (paso * 7 + vuelta * 3) % 5 === 0; if (F >= 0 && !calla) { const n = ESC[Math.max(0, Math.min(7, F - (comp % 4 === 2 ? 1 : 0)))]; toca(n + (n % 12 === 8 && comp % 4 !== 3 ? -1 : 0), prox, .34); if (c === 7 && comp % 4 === 3) { toca(65, prox + cor * .33, .2); toca(64, prox + cor * .66, .26); } } }
      if (fiesta || vuelta >= 4) { if (c % 2) golpe(prox, .22, 1700, .07, mus); if (c === 6) golpe(prox + cor * .5, .13, 1900, .06, mus); }
      prox += cor; paso++;
    }
  }
  const nota = (fr, dur = .08, tipo = 'triangle', v = .08, fin = fr, ret = 0) => { if (!op.sonido || !ac) return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + ret; o.type = tipo; o.frequency.setValueAtTime(fr, t); o.frequency.exponentialRampToValueAtTime(fin, t + dur); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g).connect(son); o.start(t); o.stop(t + dur); };
  const S = {
    clic: () => nota(520, .04, 'triangle', .05), pon: () => { nota(180, .13, 'square', .05, 80); if (op.sonido) golpe(ac.currentTime + .05, .25, 500, .1, son); }, bien: () => { nota(660, .1); nota(880, .18, 'triangle', .08, 880, .09); }, mal: () => nota(230, .28, 'sawtooth', .035, 130), caja: () => { nota(988, .07); nota(1319, .22, 'triangle', .07, 1319, .07); },
    cura: () => [784, 988, 1175].forEach((q, i) => nota(q, .12, 'triangle', .045, q, i * .06)), boom: () => { if (!op.sonido) return; golpe(ac.currentTime, .9, 110, .5, son, .5); golpe(ac.currentTime, .4, 900, .25, son, .5); nota(90, .5, 'sawtooth', .12, 30); }, aviso: () => { nota(740, .14, 'sine', .08); nota(587, .24, 'sine', .08, 587, .15); }, paloma: () => { nota(420, .1, 'sine', .08, 300); if (op.sonido) for (let i = 0; i < 4; i++) golpe(ac.currentTime + i * .06, .12, 2400, .04, son); }, miau: () => nota(520, .32, 'sawtooth', .035, 760), cafe: () => { nota(500, .05, 'sine', .08, 900); nota(700, .07, 'sine', .07, 1200, .07); },
    dientes: () => { if (op.sonido) for (let i = 0; i < 4; i++) golpe(ac.currentTime + i * .07, .3, 2400, .03, son, 6); nota(700, .16, 'triangle', .06, 1100, .3); },
    paso: i => nota([440, 494, 523, 587, 659, 587, 523, 494][i % 8], .1, 'triangle', .07), campana: q => { nota(q ? 392 : 523, 1.1, 'sine', .12); nota(q ? 784 : 1046, .7, 'sine', .05); nota(q ? 1180 : 1575, .4, 'sine', .025); },
    trueno: () => { if (!op.sonido) return; const t = ac.currentTime + .25 + Math.random() * .4; golpe(t, .55, 95, 1.6, son, .4); golpe(t + .12, .3, 210, .9, son, .5); golpe(t + .55, .28, 80, 1.5, son, .4); },
    timbre: () => { nota(659, .16, 'sine', .07); nota(523, .3, 'sine', .07, 523, .17); },
    coge: () => nota(300, .12, 'sine', .09, 640), suelta: () => nota(600, .12, 'sine', .09, 260), estrella: i => nota([784, 988, 1319][i] || 784, .35, 'triangle', .1), triunfo: () => { [57, 60, 64, 69, 72, 76].forEach((n, i) => { if (op.sonido && ac) toca(n, ac.currentTime + i * .09, .7); }); }
  };
  document.addEventListener('visibilitychange', () => { if (ac) (document.hidden ? ac.suspend() : ac.resume()).catch(() => { }); });
  return { op, abre, son: (k, a) => { if (ac && ac.state === 'running') try { S[k](a); } catch (e) { /* sin sonido */ } }, pon: (k, v) => { op[k] = v; if (ac) (k === 'musica' ? mus : son).gain.value = v ? (k === 'musica' ? .32 : .8) : 0; }, tema: t => { tema = t; }, fiesta: v => { fiesta = v; }, lluvia: v => { // ruido suave mientras cae
    if (!ac || ac.state !== 'running') return; if (!agua) { if (v < .05) return; const s = ac.createBufferSource(), f1 = ac.createBiquadFilter(), f2 = ac.createBiquadFilter(); agua = ac.createGain(); agua.gain.value = 0; s.buffer = soplo(); s.loop = true; f1.type = 'lowpass'; f1.frequency.value = 2600; f2.type = 'highpass'; f2.frequency.value = 500; s.connect(f1).connect(f2).connect(agua).connect(son); s.start(); } agua.gain.setTargetAtTime(v * .07, ac.currentTime, .5); } };
})();
