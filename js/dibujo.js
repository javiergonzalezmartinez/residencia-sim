/* Dibujo isométrico. Todo se pinta con código: ni una imagen, ni una biblioteca. */
const Dibujo = (() => {
  'use strict';
  const { SALAS, OBJETOS } = Datos, { girar, canon, puertaDe, mueblesDe } = Motor;
  const TW = 32, TH = 16, ALTO = 27, BAJO = 7;
  const iso = (x, y, z = 0) => [(x - y) * TW, (x + y) * TH - z];
  const inv = (wx, wy) => [(wx / TW + wy / TH) / 2, (wy / TH - wx / TW) / 2];

  // ---------- Formas ----------
  const memo = {};
  const tono = (c, f) => memo[c + f] || (memo[c + f] = (() => { if (c[0] !== '#') return c; const n = parseInt(c.slice(1, 7), 16), g = v => Math.round(f < 1 ? v * f : v + (255 - v) * (f - 1)); return `rgb(${g(n >> 16)},${g(n >> 8 & 255)},${g(n & 255)})`; })());
  const poli = (g, pts, c) => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fillStyle = c; g.fill(); };
  const rombo = (g, x, y, w, d, c, z = 0) => poli(g, [iso(x, y, z), iso(x + w, y, z), iso(x + w, y + d, z), iso(x, y + d, z)], c);
  function caja(g, x, y, z, w, d, h, c) {
    poli(g, [iso(x, y + d, z), iso(x + w, y + d, z), iso(x + w, y + d, z + h), iso(x, y + d, z + h)], tono(c, .84));
    poli(g, [iso(x + w, y, z), iso(x + w, y + d, z), iso(x + w, y + d, z + h), iso(x + w, y, z + h)], tono(c, .7));
    rombo(g, x, y, w, d, c, z + h);
  }
  const elipse = (g, x, y, a, b, c) => { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fillStyle = c; g.fill(); };
  const placa = (g, x, y, w, h, q, c) => { g.beginPath(); g.roundRect(x, y, w, h, q); g.fillStyle = c; g.fill(); };
  const linea = (g, c, w, ...p) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); p.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.stroke(); };

  // ---------- Caché de imágenes ----------
  const SS = Math.min(3, Math.max(2, Math.ceil(typeof devicePixelRatio === 'number' ? devicePixelRatio : 2)));
  const cache = new Map();
  function sprite(k, x0, y0, x1, y1, f, e = SS) {
    let s = cache.get(k); if (s) return s;
    if (cache.size > 1400) { let n = 0; for (const q of cache.keys()) { cache.delete(q); if (++n > 500) break; } }
    const c = document.createElement('canvas'); c.width = Math.ceil((x1 - x0) * e); c.height = Math.ceil((y1 - y0) * e);
    const g = c.getContext('2d'); g.scale(e, e); g.translate(-x0, -y0); f(g);
    s = { c, x0, y0, w: c.width / e, h: c.height / e }; cache.set(k, s); return s;
  }
  const pega = (g, s, x, y) => g.drawImage(s.c, x + s.x0, y + s.y0, s.w, s.h);

  // ---------- Muebles ----------
  const girarCaja = (o, [u, v, z, w, f, h, c]) => { const a = girar(o, u, v), b = girar(o, u + w, v + f); return [Math.min(a[0], b[0]), Math.min(a[1], b[1]), z, Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]), h, c]; };
  const piezasDe = {};
  function piezas(o) { // piezas de una sala, giradas y con su centro para ordenar por profundidad
    const k = [o.t, o.w, o.h, o.l, o.p].join('_'); if (piezasDe[k]) return piezasDe[k];
    return piezasDe[k] = mueblesDe(o).pz.map((p, i) => {
      const b = p.map(q => girarCaja(o, q)).sort((a, c) => (a[2] > 0) - (c[2] > 0) || a[2] - c[2] || (a[0] + a[1] + (a[3] + a[4]) / 2) - (c[0] + c[1] + (c[3] + c[4]) / 2));
      const x0 = Math.min(...b.map(q => q[0])), y0 = Math.min(...b.map(q => q[1])), x1 = Math.max(...b.map(q => q[0] + q[3])), y1 = Math.max(...b.map(q => q[1] + q[4])), hh = Math.max(...b.map(q => q[2] + q[5]));
      return { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, plano: hh <= 2, s: () => sprite(`m${k}_${i}`, (x0 - y1) * TW - 2, (x0 + y0) * TH - hh - 2, (x1 - y0) * TW + 2, (x1 + y1) * TH + 2, g => b.forEach(q => caja(g, ...q))) };
    });
  }

  // ---------- Plantas, objetos y jardín ----------
  const { MAD, MAD2, VE, AZ, BU, AL, TE, GR, BL } = Muebles.C;
  const hojas = (g, x, y, r, c, n, sem) => { for (let i = 0; i < n; i++) { const a = i * 2.4 + sem, q = r * Math.sqrt(i / n); elipse(g, x + Math.cos(a) * q, y + Math.sin(a) * q * .8, r * .38, r * .34, tono(c, .82 + (i % 4) * .1 + (Math.sin(a) < 0 ? .12 : 0))); } };
  const COSAS = {
    maceta(g) { caja(g, .34, .34, 0, .32, .32, 9, TE); const [x, y] = iso(.5, .5, 18); hojas(g, x, y, 11, '#2e8b57', 16, 1); elipse(g, x - 5, y - 5, 2.4, 2.4, BU); elipse(g, x + 5, y - 2, 2.4, 2.4, BU); },
    seca(g) { caja(g, .34, .34, 0, .32, .32, 9, TE); const [x, y] = iso(.5, .5, 9); [[-9, -9], [-5, -14], [2, -16], [8, -8]].forEach(([a, b]) => { linea(g, '#8a7a4a', 1.6, [x, y], [x + a, y + b]); elipse(g, x + a, y + b + 1, 3, 2, '#b59b56'); }); },
    naranjo(g) { elipse(g, 0, 16, 17, 8, '#0002'); caja(g, .44, .44, 0, .12, .12, 20, '#8a5a36'); hojas(g, 0, -14, 19, '#2f8f4e', 30, 0); [[-9, -10], [6, -18], [11, -6], [-2, -3], [-13, -20], [3, -27]].forEach(([a, b]) => { elipse(g, a, b, 3.2, 3.2, '#f58a1f'); elipse(g, a - 1, b - 1, 1, 1, '#ffd19a'); }); },
    buganvilla(g) { elipse(g, 0, 17, 15, 7, '#0002'); hojas(g, 0, 4, 15, '#3a8a4c', 18, 2); hojas(g, 1, -1, 13, '#d42a7c', 16, 1); },
    farola(g) { elipse(g, 0, 16, 7, 3.5, '#0003'); caja(g, .45, .45, 0, .1, .1, 40, '#1b4a3c'); caja(g, .37, .37, 40, .26, .26, 11, '#ffe9a8'); caja(g, .34, .34, 51, .32, .32, 3, '#1b4a3c'); },
    banco(g) { caja(g, .12, .3, 0, .76, .34, 8, MAD); caja(g, .12, .24, 0, .76, .08, 18, MAD2); },
    clima(g) { caja(g, .25, .3, 0, .5, .36, 30, BL); caja(g, .25, .3, 30, .5, .36, 3, AZ); poli(g, [iso(.32, .665, 12), iso(.68, .665, 12), iso(.68, .665, 26), iso(.32, .665, 26)], '#33454d'); for (let i = 0; i < 4; i++) linea(g, '#9fd6ea', 1, iso(.34, .67, 14 + i * 3.4), iso(.66, .67, 14 + i * 3.4)); elipse(g, ...iso(.62, .67, 7), 1.6, 1.6, '#7ee08a'); },
    cuadro(g) { linea(g, MAD, 2.4, [-9, 22], [-3, -18]); linea(g, MAD, 2.4, [9, 22], [3, -18]); linea(g, MAD, 2.4, [0, 13], [0, -16]); placa(g, -17, -24, 34, 27, 1, '#c8941f'); placa(g, -14.500, -21.500, 29, 22, 1, '#3a2f4d'); placa(g, -14.500, -7, 29, 7.500, 0, '#7a4f2c'); elipse(g, -5, -9, 5, 4, '#c97f1e'); elipse(g, 3, -8, 5, 3.600, '#d99a2b'); elipse(g, -1, -12, 4.600, 3.400, '#e0a93f'); placa(g, 8, -18, 4, 12, 1, '#2e8b57'); },
    domino(g) { Muebles.silla(.1, .5, 'o', AL).concat(Muebles.silla(.9, .5, 'e', AL)).forEach(q => caja(g, ...q)); caja(g, .28, .26, 0, .46, .48, 11, MAD); caja(g, .24, .22, 11, .54, .56, 2, VE); caja(g, .34, .4, 13, .1, .22, 1, BL); caja(g, .54, .36, 13, .1, .22, 1, BL); },
    fuente(g) { const [x, y] = iso(1, 1), aro = (z, a, c) => elipse(g, x, y - z, a, a / 2, c); aro(-2, 40, '#0002'); aro(0, 37, '#d9d2bd'); g.fillStyle = '#d9d2bd'; g.fillRect(x - 37, y - 10, 74, 10); aro(10, 37, '#f4f0e2'); aro(10, 32, '#5fb7d8'); aro(10, 24, '#8fd3ea'); g.fillStyle = '#e6dfca'; g.fillRect(x - 4, y - 30, 8, 22); aro(30, 14, '#f4f0e2'); aro(31, 11, '#8fd3ea'); g.strokeStyle = '#c8ecf7'; g.lineWidth = 2; [-16, -8, 8, 16].forEach(a => { g.beginPath(); g.moveTo(x, y - 40); g.quadraticCurveTo(x + a, y - 46, x + a * 1.3, y - 14); g.stroke(); }); },
    tomatera(g) { linea(g, MAD, 1.6, [0, 17], [0, -3]); hojas(g, 0, 6, 8, '#3f8f4a', 10, 3); [[-4, 6], [3, 2], [1, 10]].forEach(([a, b]) => elipse(g, a, b, 2.6, 2.5, '#e2402f')); },
    lechuga(g) { hojas(g, 0, 13, 7, '#8fcf5a', 9, 1); elipse(g, 0, 12, 2.6, 2.2, '#c8ec9a'); },
    calabaza(g) { linea(g, '#3f8f4a', 1.6, [-8, 17], [0, 13], [8, 16]); elipse(g, 0, 13, 6.5, 5, '#f58a1f'); elipse(g, 0, 13, 2.6, 5, '#ffab4d'); placa(g, -1, 6.5, 2, 3, 1, '#3f8f4a'); },
    caracola(g) { elipse(g, 0, 18, 17, 7, '#0002'); caja(g, .22, .22, 0, .56, .56, 8, MAD2); [[0, -2, 15, 12, '#f7b9a0'], [4, -7, 11, 9, '#fbd0bd'], [7, -12, 7, 6, '#f7b9a0'], [9, -16, 4, 3.6, '#fbd0bd']].forEach(q => elipse(g, ...q)); g.strokeStyle = '#d98f77'; g.lineWidth = 1.6; g.beginPath(); g.arc(-3, 0, 8, .6, 4.6); g.stroke(); elipse(g, -6, 2, 5, 6, '#c2606a'); },
    botijo(g) { elipse(g, 0, 18, 16, 7, '#0002'); caja(g, .25, .25, 0, .5, .5, 10, BL); elipse(g, 0, -4, 15, 14, '#e8dcc2'); elipse(g, -4, -8, 7, 6, '#f7efdc'); placa(g, -3, -24, 6, 8, 2, '#d9caa8'); poli(g, [[9, -12], [17, -21], [20, -18], [13, -8]], '#d9caa8'); g.strokeStyle = '#d9caa8'; g.lineWidth = 3.4; g.beginPath(); g.arc(0, -17, 9, 3.3, 6.1); g.stroke(); placa(g, -14, -5, 28, 4, 0, AZ); },
    carreta(g) { elipse(g, 0, 18, 24, 9, '#0002'); caja(g, .12, .3, 7, .8, .42, 7, MAD); caja(g, .12, .3, 14, .8, .42, 17, '#fff8ec'); caja(g, .1, .28, 31, .84, .46, 5, '#ffffff'); [[-15, -6], [-9, -13], [-1, -19], [7, -15], [15, -10], [-4, -8], [6, -5]].forEach(([a, b], i) => { [0, 1, 2, 3, 4].forEach(k => elipse(g, a + Math.cos(k * 1.26) * 2.6, b + Math.sin(k * 1.26) * 2.4, 1.9, 1.8, [BU, AL, '#fff'][i % 3])); elipse(g, a, b, 1.4, 1.3, '#e2402f'); }); [[.2, .74], [.82, .74]].forEach(([u, v]) => { const [x, y] = iso(u, v, 6); elipse(g, x, y, 7, 8, '#7a4f2c'); elipse(g, x, y, 4.6, 5.6, '#e6c26a'); elipse(g, x, y, 1.8, 2, '#7a4f2c'); }); },
    croquetona(g) { elipse(g, 0, 18, 17, 7, '#0002'); caja(g, .24, .24, 0, .52, .52, 13, '#33454d'); caja(g, .2, .2, 13, .6, .6, 3, '#4d6470'); elipse(g, 0, -10, 17, 11, '#c8941f'); elipse(g, -3, -13, 11, 6, '#ffdc6b'); for (let i = 0; i < 12; i++) elipse(g, Math.cos(i * 2.4) * 12 * Math.sqrt(i / 12), -10 + Math.sin(i * 2.4) * 7 * Math.sqrt(i / 12), 1.2, 1, '#fff2b8'); g.fillStyle = '#fff'; g.font = '800 13px sans-serif'; g.fillText('✦', 8, -18); },
    alfombra(g) { poli(g, [iso(.03, .1), iso(.97, .1), iso(.97, .9), iso(.03, .9)], '#a81a4e'); poli(g, [iso(.1, .18), iso(.9, .18), iso(.9, .82), iso(.1, .82)], '#f0b429'); poli(g, [iso(.16, .25), iso(.84, .25), iso(.84, .75), iso(.16, .75)], '#1f51a5'); poli(g, [iso(.5, .3), iso(.75, .5), iso(.5, .7), iso(.25, .5)], '#fbe3b3'); poli(g, [iso(.5, .4), iso(.62, .5), iso(.5, .6), iso(.38, .5)], '#c2246c'); },
    trofeo(g) { elipse(g, 0, 18, 15, 6, '#0002'); caja(g, .28, .28, 0, .44, .44, 14, MAD); placa(g, -3, -10, 6, 14, 1, '#c8941f'); g.strokeStyle = '#d99a16'; g.lineWidth = 3; g.beginPath(); g.arc(-11, -21, 5, 1.2, 5); g.moveTo(16, -21); g.arc(11, -21, 5, -1.9, 1.9); g.stroke(); poli(g, [[-12, -30], [12, -30], [8, -13], [3, -9], [-3, -9], [-8, -13]], '#f0b429'); elipse(g, 0, -30, 12, 4, '#ffdc6b'); elipse(g, 0, -30, 9, 2.6, '#c8941f'); poli(g, [[-8, -27], [-4, -26], [-3, -13], [-6, -15]], '#ffe9a8'); },
    ascensor(g) { rombo(g, .04, .04, .92, .92, '#8b989f', 1); rombo(g, .14, .14, .72, .72, '#cfd8dc', 1.5); caja(g, .02, .02, 0, .96, .08, 46, '#5b6b74'); poli(g, [iso(.1, .1, 2), iso(.9, .1, 2), iso(.9, .1, 40), iso(.1, .1, 40)], '#9fd6ea'); linea(g, '#fff', 1.6, iso(.5, .1, 2), iso(.5, .1, 40)); caja(g, .02, .1, 0, .08, .86, 46, '#70818b'); caja(g, .02, .02, 46, .96, .94, 3, '#33454d'); const [x, y] = iso(.95, .95, 49); placa(g, x - 9, y - 12, 18, 11, 3, '#1f51a5'); poli(g, [[x - 5, y - 4], [x, y - 10], [x + 5, y - 4]], '#ffe28a'); },
    mostrador(g) { caja(g, -.45, .3, 0, 1.5, .5, 16, VE); caja(g, -.5, .25, 16, 1.6, .6, 2.5, MAD2); poli(g, [iso(-.3, .8, 4), iso(.9, .8, 4), iso(.9, .8, 12), iso(-.3, .8, 12)], '#fff'); g.save(); g.transform(1, .5, 0, 1, ...iso(-.26, .8, 5.500)); g.fillStyle = AZ; g.font = "800 7.500px 'Baloo 2', sans-serif"; g.fillText('RECEPCIÓN', 0, 0, 36); g.restore(); caja(g, .5, .4, 18.5, .22, .2, 5, BU); caja(g, -.3, .4, 18.5, .3, .1, 9, '#33454d'); }
  };
  const objeto = t => sprite('o' + t, -46, -66, t === 'fuente' ? 78 : 58, 74, g => { if (['tomatera', 'lechuga', 'calabaza', 'caracola', 'botijo', 'carreta', 'croquetona', 'trofeo'].includes(t)) { g.save(); COSAS[t](g); g.restore(); } else COSAS[t](g); });

  // ---------- Paredes ----------
  const ZOC = { vida: '#2f66bd', cura: '#1b7a5e', mejora: '#c2246c', ext: '#e9a820' };
  function pared(lado, tipo, z, v) { // lado: 'n' corre en x, 'o' corre en y. v: con ventana
    return sprite('p' + lado + tipo + z + (v || ''), -TW - 6, -50, TW + 6, TH + 8, g => {
      const c = '#fdfcf6', zo = ZOC[z], t = .07, seg = (a, b, h, col, z0 = 0) => lado === 'n' ? caja(g, a, -t / 2, z0, b - a, t, h, col) : caja(g, -t / 2, a, z0, t, b - a, h, col);
      if (tipo === 2) {
        seg(0, 1, 9, zo); seg(0, 1, 1.5, '#ffffff', 9); seg(0, 1, ALTO - 10.5, c, 10.5);
        if (v) { const q = (a, b, z0, z1, col) => poli(g, lado === 'n' ? [iso(a, t / 2, z0), iso(b, t / 2, z0), iso(b, t / 2, z1), iso(a, t / 2, z1)] : [iso(t / 2, a, z0), iso(t / 2, b, z0), iso(t / 2, b, z1), iso(t / 2, a, z1)], col); q(.2, .8, 12, 25, '#14614a'); q(.26, .74, 13, 24, '#a9dbee'); q(.26, .5, 13, 24, '#c3e8f5'); q(.48, .52, 13, 24, '#14614a'); }
      }
      else if (tipo === 1) seg(0, 1, BAJO, c);
      else { seg(0, .13, 33, '#14614a'); seg(.87, 1, 33, '#14614a'); seg(.13, .87, 4, '#14614a', 29); }
    });
  }
  const fuentePlaca = "800 8px 'Baloo 2', 'Trebuchet MS', sans-serif";
  const rotulo = t => { const n = SALAS[t].n; return sprite('r' + t, -50, -14, 50, 3, g => { g.font = fuentePlaca; const w = Math.min(90, g.measureText(n).width + 10); placa(g, -w / 2, -12, w, 13, 3, '#1f51a5'); placa(g, -w / 2 + 1.2, -10.8, w - 2.4, 10.6, 2, '#fff'); g.fillStyle = '#1f51a5'; g.textAlign = 'center'; g.fillText(n, 0, -2.6); }, 4); };

  // ---------- Suelo ----------
  const SUELO = { dorm: ['#e8c79a', '#e2be8d', 1], comedor: ['#e39a78', '#f0d9b8', 2], cocina: ['#f3f5f3', '#dfe7e6', 2], salon: ['#8fd0bd', '#86c8b4', 0], bano: ['#a8d5ea', '#d8eef7', 2], despensa: ['#e3edf2', '#cddde5', 2], visitas: ['#f6cdb6', '#f0c0a6', 0], pers: ['#f0dcae', '#ead4a2', 0], dia: ['#f8dc8f', '#f4d47e', 0], patio: ['#ecc873', '#e6bf66', 3], consulta: ['#dff3ec', '#d2ebe2', 0], camilla: ['#e9b7c6', '#e3a9bb', 1], siesta: ['#c5d3f2', '#b9c9ee', 0], gim: ['#b9d3f3', '#aecbee', 2], croq: ['#f5d9a0', '#eecb86', 2], pelu: ['#f7d3e2', '#f2c3d6', 2], termas: ['#bfe6ea', '#e6f5f2', 2], tablao: ['#c9835a', '#bf784f', 1], nietos: ['#fbe3b3', '#f6d99f', 0], gafas: ['#d4ecd9', '#c5e4cc', 2], radio: ['#d8c6ea', '#cdb8e4', 0], refran: ['#e1d3f3', '#d3c1ec', 2], taller: ['#cdd6da', '#c0cbd0', 0], aula: ['#e8c79a', '#dfb983', 1], podo: ['#dfeaf7', '#d2e0f2', 2], dental: ['#e2f4f7', '#d0ebf0', 2], oido: ['#f6e3b4', '#f0d99f', 0], novela: ['#f5cfd8', '#efc0cc', 0], lana: ['#e6d8f0', '#dccbe9', 2], movil: ['#d6eedd', '#c8e6d1', 0], cafeteria: ['#f0d2b0', '#fbeedb', 2], biblioteca: ['#d9b48a', '#cfa679', 1], cine: ['#8a4a5e', '#7f4256', 0], lavanderia: ['#d9ecf5', '#f3fafc', 2], huerto: ['#a5c768', '#9cbf5e', 0] };
  const M0 = 9;
  const PAIS = ['vina', 'rio', 'olivo', 'mar', 'casas', 'girasol', 'pino', 'cabo', 'cabo', 'cabo', 'cabo', 'feria'];
  const mundo = S => { const { W, H } = S.def; return { x0: -(H + 2 * M0) * TW, y0: -2 * M0 * TH, w: (W + H + 4 * M0) * TW, h: (W + H + 4 * M0) * TH }; };
  const alea = (x, y) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5; return v - Math.floor(v); };
  // El campo de alrededor cambia en cada pueblo
  function terreno(pais, x, y, W, H, r) {
    const agua = r > .5 ? '#5fb7d8' : '#58b0d3', are = r > .5 ? '#f0dfae' : '#ecd9a4', ver = r > .5 ? '#93bd58' : '#8bb652';
    if (pais === 'vina') return [r > .5 ? '#ecdfb4' : '#e8daac', y % 2 === 0 ? 'vid' : ''];
    if (pais === 'rio') { const m = Math.round(Math.sin(x / 5) * 1.4); return y < -3 + m && y > -8 + m ? [agua, r > .93 ? 'onda' : ''] : y === -3 + m || y === -8 + m ? [are, r > .5 ? 'junco' : ''] : [r > .5 ? '#ecd27e' : '#e6c96f', r > .35 ? 'trigo' : '']; }
    if (pais === 'olivo') return [r > .5 ? '#d9b283' : '#d3a977', ((x % 3) + 3) % 3 === 0 && ((y % 3) + 3) % 3 === 0 ? 'olivo' : '']; 
    if (pais === 'mar') return x < -4 ? [agua, r > .94 ? 'onda' : r < .012 ? 'barca' : ''] : [are, x === -4 ? (r > .6 ? 'espuma' : '') : ((x % 4) + 4) % 4 === 1 && ((y % 4) + 4) % 4 === 1 ? 'palmera' : r > .95 ? 'sombrilla' : ''];
    if (pais === 'casas') return [r > .5 ? '#e9dcc0' : '#e4d5b6', ((x % 3) + 3) % 3 === 0 && ((y % 3) + 3) % 3 === 0 ? (r > .3 ? 'casa' : 'naranjo') : ''];
    if (pais === 'girasol') return [ver, y % 2 === 0 ? 'girasol' : ''];
    if (pais === 'feria') return [r > .5 ? '#f0cf83' : '#ebc774', ((x % 4) + 4) % 4 === 1 && ((y % 3) + 3) % 3 === 1 ? 'caseta' : r > .93 ? 'palmera' : ''];
    if (pais === 'pino') return [r > .5 ? '#86a95a' : '#7ea153', r > .72 ? 'pino' : r < .06 ? 'roca' : ''];
    return y < -3 ? [agua, r > .94 ? 'onda' : r < .012 ? 'barca' : ''] : [are, y === -3 ? (r > .6 ? 'espuma' : '') : ((x % 4) + 4) % 4 === 1 && ((y % 3) + 3) % 3 === 1 ? 'palmera' : r > .93 ? 'sal' : ''];
  }
  const CAMPO = {
    vid: (g, a, b, r) => [-8, 8].forEach((d, i) => { elipse(g, a + d, b + d / 2 + 2, 8, 3, '#0001'); hojas(g, a + d, b + d / 2 - 4, 7, r + i * .3 > .7 ? '#6f9f3d' : '#7fae49', 5, r * 6); }),
    trigo: (g, a, b, r) => { for (let i = 0; i < 6; i++) { const x = a - 18 + i * 7, y = b + ((i * 7) % 9) - 4; linea(g, '#c9a13f', 1.4, [x, y], [x + 1, y - 9]); elipse(g, x + 1, y - 10, 1.5, 3, '#e8b93f'); } },
    junco: (g, a, b) => { for (let i = 0; i < 5; i++) linea(g, '#5f8f3a', 1.8, [a - 10 + i * 5, b + 2], [a - 12 + i * 6, b - 12 - i % 2 * 5]); },
    onda: (g, a, b) => { linea(g, '#c8ecf7', 1.6, [a - 9, b], [a - 4, b - 2], [a + 2, b], [a + 8, b - 2]); }, espuma: (g, a, b) => { elipse(g, a, b, 14, 4, '#ffffffaa'); },
    olivo: (g, a, b, r) => { elipse(g, a, b + 4, 17, 7, '#0002'); linea(g, '#7b6248', 5, [a, b + 3], [a - 3, b - 8]); hojas(g, a, b - 15, 17, '#8ba36a', 22, r * 9); },
    palmera: (g, a, b, r) => { elipse(g, a, b + 2, 13, 5, '#0002'); linea(g, '#a87b4d', 4.5, [a, b], [a + 3, b - 18], [a + 2, b - 36]); for (let i = 0; i < 7; i++) { const q = i / 7 * 6.28 + r; g.strokeStyle = i % 2 ? '#3f8f4a' : '#4fa257'; g.lineWidth = 4; g.beginPath(); g.moveTo(a + 2, b - 37); g.quadraticCurveTo(a + 2 + Math.cos(q) * 14, b - 48 + Math.sin(q) * 5, a + 2 + Math.cos(q) * 21, b - 34 + Math.sin(q) * 9); g.stroke(); } },
    sombrilla: (g, a, b, r) => { linea(g, '#fff', 2, [a, b + 2], [a, b - 18]); g.fillStyle = r > .97 ? BU : AZ; g.beginPath(); g.ellipse(a, b - 17, 15, 9, 0, Math.PI, 0); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(a, b - 17, 5, 9, 0, Math.PI, 0); g.fill(); },
    barca: (g, a, b) => { poli(g, [[a - 20, b - 6], [a + 20, b - 6], [a + 13, b + 5], [a - 13, b + 5]], '#e2402f'); poli(g, [[a - 20, b - 6], [a + 20, b - 6], [a + 18, b - 3], [a - 18, b - 3]], '#fff'); linea(g, '#7a4f2c', 2, [a, b - 6], [a, b - 34]); poli(g, [[a + 2, b - 33], [a + 2, b - 9], [a + 17, b - 9]], '#fffbe8'); },
    sal: (g, a, b) => { poli(g, [[a - 13, b + 4], [a, b - 12], [a + 13, b + 4], [a, b + 9]], '#fff'); poli(g, [[a, b - 12], [a + 13, b + 4], [a, b + 9]], '#e3ebee'); },
    casa: (g, a, b, r) => { g.save(); g.translate(a, b); const h = 22 + r * 18; caja(g, -.75, -.75, 0, 1.5, 1.5, h, '#fdfcf6'); caja(g, -.8, -.8, h, 1.6, 1.6, 3, r > .6 ? '#c9613a' : '#d97b52'); const q = (x0, z0, c) => poli(g, [iso(x0, .75, z0), iso(x0 + .32, .75, z0), iso(x0 + .32, .75, z0 + 9), iso(x0, .75, z0 + 9)], c); q(-.5, h - 14, '#2f66bd'); q(.15, h - 14, '#2f66bd'); q(-.18, 0, '#14614a'); g.restore(); },
    naranjo: (g, a, b) => { g.save(); g.translate(a, b - 16); COSAS.naranjo(g); g.restore(); },
    girasol: (g, a, b, r) => [-10, 0, 10].forEach((d, i) => { const x = a + d, y = b + d / 2; linea(g, '#5f8f3a', 2, [x, y], [x, y - 15]); elipse(g, x, y - 17, 5.5, 5, '#f7c531'); elipse(g, x, y - 17, 2.6, 2.4, '#7a4f2c'); }),
    pino: (g, a, b, r) => { elipse(g, a, b + 2, 12, 5, '#0002'); linea(g, '#7b5236', 4, [a, b], [a, b - 10]); const h = 1 + r * .3; [[17, -6], [14, -17], [10, -27]].forEach(([w, y], i) => poli(g, [[a - w, b + y * h], [a + w, b + y * h], [a, b + (y - 18) * h]], tono('#3f7a48', 1 + i * .09))); },
    caseta: (g, a, b, r) => { const c = r > .66 ? '#c2246c' : r > .33 ? '#1f51a5' : '#1b7a5e'; elipse(g, a, b + 6, 30, 11, '#0002'); for (let i = 0; i < 6; i++) poli(g, [[a - 24 + i * 8, b - 22], [a - 16 + i * 8, b - 22], [a - 16 + i * 8, b + 6], [a - 24 + i * 8, b + 6]], i % 2 ? '#fff' : c); poli(g, [[a - 8, b - 14], [a + 8, b - 14], [a + 8, b + 6], [a - 8, b + 6]], '#3a2f4d'); poli(g, [[a - 28, b - 22], [a + 28, b - 22], [a, b - 42]], c); poli(g, [[a - 9, b - 22], [a + 9, b - 22], [a, b - 42]], '#fff'); elipse(g, a, b - 43, 3, 3, '#f0b429'); },
    roca: (g, a, b, r) => { poli(g, [[a - 14, b + 5], [a - 8, b - 9], [a + 3, b - 13], [a + 13, b - 2], [a + 12, b + 6]], '#b9b7ab'); poli(g, [[a + 3, b - 13], [a + 13, b - 2], [a + 12, b + 6], [a + 1, b + 5]], '#a19f94'); }
  };
  function suelo(S, viejo) {
    const M = S.M, { W, H } = M, m = mundo(S), e = m.w * m.h > 5.5e6 ? 1.1 : 1.25, c = viejo || document.createElement('canvas'); c.width = m.w * e; c.height = m.h * e; const g = c.getContext('2d'); g.scale(e, e); g.translate(-m.x0, -m.y0);
    const pais = S.nivel === 'libre' ? 'cabo' : PAIS[S.nivel], ed = S.def.ed[0], by = ed[1] + ed[3], pu = S.def.pu, plantas = [];
    const den = (x, y) => x >= 0 && y >= 0 && x < W && y < H && M.den[M.N(x, y)];
    for (let x = -M0; x < W + M0; x++) for (let y = -M0; y < H + M0; y++) {
      const fuera = x < 0 || y < 0 || x >= W || y >= H, r = alea(x, y);
      if (y >= H - 2 && y < H) { rombo(g, x, y, 1.02, 1.02, '#8f9698'); if (y === H - 1 && x % 2 === 0) rombo(g, x + .1, y - .04, .8, .08, '#fff'); if (y === H - 2) caja(g, x, y, 0, 1, .12, 2, '#f1efe6'); continue; }
      if (fuera) { const [col, q] = terreno(pais, x, y, W, H, r); rombo(g, x, y, 1.02, 1.02, col); if (q) plantas.push([q, x, y, r]); continue; }
      const k = M.N(x, y), i = M.sala[k];
      if (M.venta[k] >= 0) { rombo(g, x, y, 1.02, 1.02, r > .5 ? '#cfc3a0' : '#c8bb96'); if (r > .55) { const [a, b] = iso(x + .5, y + .5); linea(g, '#8f9c5a', 1.5, [a - 3, b], [a - 6, b - 6]); linea(g, '#8f9c5a', 1.5, [a, b], [a + 1, b - 8]); linea(g, '#8f9c5a', 1.5, [a + 3, b], [a + 7, b - 5]); } if (r < .09) { const [a, b] = iso(x + .5, y + .5); elipse(g, a, b, 7, 3.5, '#a99c78'); } continue; }
      if (i >= 0) {
        const [a, b, q] = SUELO[S.salas[i].t]; rombo(g, x, y, 1.02, 1.02, a);
        if (q === 2) { rombo(g, x, y, .5, .5, b); rombo(g, x + .5, y + .5, .5, .5, b); } else if (q === 1) { rombo(g, x, y, 1, .25, b); rombo(g, x, y + .5, 1, .25, b); } else if (q === 3) rombo(g, x + .38, y + .38, .24, .24, (x + y) % 2 ? '#2f66bd' : '#1b7a5e'); else if ((x + y) % 2) rombo(g, x, y, 1.02, 1.02, b);
      } else if (M.den[k]) { rombo(g, x, y, 1.02, 1.02, (x + y) % 2 ? '#f6efdf' : '#f1e8d4'); rombo(g, x + .42, y + .42, .16, .16, '#d98f6f'); }
      else {
        const cam = y >= by && (x === pu || x === pu + 1) || y === H - 3, acera = !cam && [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]].some(([a, b]) => den(x + a, y + b));
        rombo(g, x, y, 1.02, 1.02, cam ? (r > .5 ? '#eec262' : '#e9ba57') : acera ? (r > .5 ? '#ded6c0' : '#d8cfb7') : (r > .5 ? '#8fbb55' : '#88b54f'));
        if (!cam && !acera && alea(y, x) > .7) { const [a, b] = iso(x + r, y + alea(y, x + 3)); g.fillStyle = alea(x + 5, y) > .6 ? '#fff7d1' : '#6f9f3d'; g.fillRect(a, b, 2, 2); g.fillRect(a + 4, b + 2, 2, 2); }
      }
    }
    plantas.sort((a, b) => a[1] + a[2] - b[1] - b[2]); for (const [q, x, y, r] of plantas) CAMPO[q](g, ...iso(x + .5, y + .5), r);
    for (const a of S.def.alas || []) if (a.asc) { // la planta de arriba se ve como un segundo edificio, con su fachada
      const [x, y, w, h] = a.r, z = 58, ok = S.alas[S.def.alas.indexOf(a)], cl = ok ? '#fdfcf6' : '#d9d2bd', cs = ok ? '#e6e0cf' : '#c8c1ab'; poli(g, [iso(x, y + h), iso(x + w, y + h), iso(x + w, y + h, -z), iso(x, y + h, -z)], cl); poli(g, [iso(x + w, y), iso(x + w, y + h), iso(x + w, y + h, -z), iso(x + w, y, -z)], cs); poli(g, [iso(x, y + h, -z + 9), iso(x + w, y + h, -z + 9), iso(x + w, y + h, -z), iso(x, y + h, -z)], '#2f66bd'); poli(g, [iso(x + w, y, -z + 9), iso(x + w, y + h, -z + 9), iso(x + w, y + h, -z), iso(x + w, y, -z)], '#25539b');
      const v = (f, n, c) => { for (let i = 0; i < n; i += 2) { poli(g, [f(i + .5, -14), f(i + 1.4, -14), f(i + 1.4, -42), f(i + .5, -42)], '#14614a'); poli(g, [f(i + .58, -17), f(i + 1.32, -17), f(i + 1.32, -38), f(i + .58, -38)], c); } }; v((q, k) => iso(x + q, y + h, k), w - 1, '#a9dbee'); v((q, k) => iso(x + w, y + q, k), h - 1, '#8cc4da'); poli(g, [iso(x, y + h, 0), iso(x + w, y + h, 0), iso(x + w, y + h, -6), iso(x, y + h, -6)], '#c9613a'); poli(g, [iso(x + w, y, 0), iso(x + w, y + h, 0), iso(x + w, y + h, -6), iso(x + w, y, -6)], '#a94e2d');
    }
    g.globalAlpha = .12; for (let x = 0; x <= W; x++) for (let y = 0; y < H; y++) { if (M.mW[M.O(x, y)] === 2) rombo(g, x, y, .3, 1, '#20304a'); if (x < W && M.mN[M.N(x, y)] === 2) rombo(g, x, y, 1, .26, '#20304a'); } g.globalAlpha = 1;
    (S.def.alas || []).forEach((a, i) => { if (S.alas[i]) return; const [x, y, w, h] = a.r; g.setLineDash([9, 7]); g.strokeStyle = '#c2246c'; g.lineWidth = 3; g.beginPath(); [[x, y], [x + w, y], [x + w, y + h], [x, y + h]].forEach(([p, q], j) => { const s = iso(p, q); j ? g.lineTo(...s) : g.moveTo(...s); }); g.closePath(); g.stroke(); g.setLineDash([]); });
    const q = Motor.parada(S); rombo(g, q.x - 1.2, H - 3.02, 2.6, .9, '#f1efe6'); rombo(g, q.x - 1.1, H - 2.92, 2.4, .7, '#ddd9ca');
    return c;
  }
  const cartel = p => sprite('venta' + p, -52, -74, 52, 8, g => { elipse(g, 0, 0, 26, 7, '#0002'); placa(g, -30, -34, 4, 34, 1, MAD); placa(g, 26, -34, 4, 34, 1, MAD); placa(g, -46, -70, 92, 42, 5, '#c2246c'); placa(g, -43, -67, 86, 36, 3, '#fffdf5'); g.textAlign = 'center'; g.fillStyle = '#c2246c'; g.font = "800 16px 'Baloo 2', sans-serif"; g.fillText('EN VENTA', 0, -51); g.fillStyle = '#142f27'; g.font = "800 14px 'Baloo 2', sans-serif"; g.fillText(Motor.euros(p), 0, -36); }, 3);

  // Cosas fijas ordenadas por profundidad
  function fijos(S) {
    const M = S.M, { W, H } = M, L = [], met = (k, s, x, y) => { const [a, b] = iso(x, y); L.push({ k, s, x: a, y: b }); };
    const zona = (x, y) => { if (x < 0 || y < 0 || x >= W || y >= H) return 'ext'; const i = M.sala[M.N(x, y)]; return i >= 0 ? SALAS[S.salas[i].t].g : 'ext'; }, den = (x, y) => x >= 0 && y >= 0 && x < W && y < H && M.den[M.N(x, y)];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const n = M.mN[M.N(x, y)], o = M.mW[M.O(x, y)];
      if (n) met(x + y + .5, pared('n', n, zona(x, y), n === 2 && !den(x, y - 1) && x % 2), x, y);
      if (o) met(x + y + .5, pared('o', o, zona(x, y), o === 2 && !den(x - 1, y) && y % 2), x, y);
    }
    for (const o of S.salas) {
      for (const p of piezas(o)) met(o.x + o.y + p.cx + p.cy - (p.plano ? 2 : 0), p.s(), o.x, o.y);
      for (const [t, u, v, z] of mueblesDe(o).esp) met(o.x + o.y + u + v + z, objeto(t), o.x + u, o.y + v);
      const p = o.t !== 'dorm' && puertaDe(o); if (p) { const a = (p.x + p.fx + 1) / 2, b = (p.y + p.fy + 1) / 2, [i, j] = iso(a, b, 36); L.push({ k: a + b + .55, s: rotulo(o.t), x: i, y: j, sala: o }); }
    }
    for (const o of S.objs) if (o.t === 'mostrador') { met(o.x + o.y + 1, objeto('mostrador'), o.x, o.y); const [a, b] = iso(o.x + .25, o.y + .05); L.push({ k: o.x + o.y + .3, s: persona({ k: 'i', quien: 'reme', dir: 1, look: {} }, false, 0), x: a, y: b }); } else met(o.x + o.y + (o.t === 'ascensor' ? .35 : o.t === 'alfombra' ? -1 : 1), objeto(OBJETOS[o.t].planta && o.t === 'maceta' && o.agua < 15 ? 'seca' : o.t), o.x, o.y);
    (S.def.alas || []).forEach((a, i) => { if (S.alas[i]) return; const [x, y, w, h] = a.r; if (a.asc) met(x + y + (w + h) / 2 - .1, sprite('arriba', -60, -100, 60, -70, g => { g.textAlign = 'center'; placa(g, -56, -96, 112, 22, 6, '#1f51a5'); g.fillStyle = '#fff'; g.font = "800 13px 'Baloo 2', sans-serif"; g.fillText('PLANTA DE ARRIBA', 0, -80); }, 3), x + w / 2, y + h / 2); met(x + y + (w + h) / 2, cartel(a.p), x + w / 2, y + h / 2); });
    const q = Motor.parada(S); met(q.x + H - 2.5, sprite('parada', -14, -56, 14, 6, g => { placa(g, -1.500, -40, 3, 40, 1, '#1b4a3c'); placa(g, -11, -54, 22, 18, 4, AZ); placa(g, -7.500, -50, 15, 8, 2, '#fff'); elipse(g, -4, -41, 1.800, 1.800, '#fff'); elipse(g, 4, -41, 1.800, 1.800, '#fff'); }), q.x + 1.6, H - 2.7);
    return L.sort((a, b) => a.k - b.k);
  }

  // ---------- Personas ----------
  const PIEL = ['#f5cfae', '#eab98f', '#d29a6c', '#a9714a'], ROPA = ['#c2246c', '#2f66bd', '#1b7a5e', '#8a5bb5', '#d9793a', '#4d8f9e', '#b5443c', '#6c7a3a'], CANA = ['#f2f2f0', '#dcdcda', '#c9ccd0', '#efe6d6'], PELOS = ['#3a2a22', '#6b4a2f', '#a9713a', '#1f1f24', '#8c3b2a'];
  const UNI = { aux: '#2aa596', san: '#ffffff', art: '#f0b429', coc: '#ffffff', man: '#4a6fb5', con: '#c2553b' };
  // Aspecto de los personajes con nombre propio
  const VIP = {
    reme: { piel: PIEL[0], pelo: '#b79ad6', corte: 'rizo', ropa: '#c2246c', gafas: '#e2402f', falda: 1 },
    baremo: { piel: PIEL[0], pelo: '#2b2b33', corte: 'casco', ropa: '#5b6670', gafas: '#1f1f24', falda: 1, mano: 'carpeta' },
    bando: { piel: PIEL[1], pelo: '#a9713a', corte: 'melena', ropa: '#1f51a5', falda: 1, banda: 1 },
    flora: { piel: PIEL[1], pelo: '#f2f2f0', corte: 'mono', ropa: '#5fae5c', falda: 1, gorro: 'paja', mano: 'regadera' },
    marques: { piel: PIEL[0], pelo: '#dcdcda', corte: 'corto', ropa: '#7a2a3a', gorro: 'chistera', bigote: '#dcdcda', capa: '#c8941f' },
    gemelas: { piel: PIEL[0], pelo: '#efe6d6', corte: 'mono', ropa: '#8a5bb5', falda: 1, doble: 1 },
    salitre: { piel: PIEL[2], pelo: '#f2f2f0', corte: 'corto', ropa: '#ffffff', gorro: 'capitan', barba: '#f2f2f0', rayas: '#1f51a5' },
    compas: { piel: PIEL[2], pelo: '#c9ccd0', corte: 'melena', ropa: '#1f1f24', gorro: 'cordobes', panuelo: '#e2402f' },
    bombilla: { piel: PIEL[0], pelo: '#ffffff', corte: 'loco', ropa: '#d9793a', gafas: '#33454d', bigote: '#ffffff', mano: 'bombilla' },
    tiza: { piel: PIEL[0], pelo: '#c9ccd0', corte: 'mono', ropa: '#1b7a5e', falda: 1, gafas: '#7a4f2c', mano: 'regla' },
    tabarra: { piel: PIEL[1], pelo: '#8d8d95', corte: 'rizo', ropa: '#2b2b33', falda: 1, mano: 'bolso', ceno: 1 },
    parentela: { piel: PIEL[0], pelo: '#dcdcda', corte: 'mono', ropa: '#4d8f9e', falda: 1, gafas: '#b5443c', mano: 'carpeta' },
    puchero: { piel: PIEL[1], pelo: '#c9ccd0', corte: 'corto', ropa: '#ffffff', gorro: 'chef', bigote: '#c9ccd0', panuelo: '#1b7a5e' },
    rotonda: { piel: PIEL[2], pelo: '#c9ccd0', corte: 'corto', ropa: '#1f51a5', gorro: 'visera', gafas: '#1f1f24' },
    cohete: { piel: PIEL[2], pelo: '#f2f2f0', corte: 'loco', ropa: '#c2246c', bigote: '#f2f2f0', mano: 'cohete', panuelo: '#f0b429' },
    directo: { piel: PIEL[1], pelo: '#f0c777', corte: 'casco', ropa: '#e2402f', falda: 1, mano: 'micro' },
    hija: { piel: PIEL[0], pelo: '#8c3b2a', corte: 'melena', ropa: '#8a5bb5', falda: 1, mano: 'bolso' }
  };
  const gafasEn = (g, y, c) => { g.strokeStyle = c; g.lineWidth = 1; g.beginPath(); g.arc(.2, y, 2.4, 0, 7); g.moveTo(7.4, y); g.arc(5, y, 2.4, 0, 7); g.stroke(); };
  function pintaPersona(g, o) {
    const { corte, falda, puesto, sent, paso, esp, ach } = o, ayuda = ach === 'compas' ? '' : o.ayuda, mayor = !puesto, alt = mayor ? 0 : 3, bal = sent ? 0 : [0, 1, 0, -1][paso], y0 = sent ? -5 : 0, r = (...a) => placa(g, ...a);
    const piel = ach === 'tension' ? '#ef7f6e' : ach === 'frio' ? '#c4d3e6' : o.mareo ? '#c3d69a' : o.piel, pelo = o.pelo, ropa = ach === 'compas' ? '#d8283b' : o.ropa, pan = mayor ? '#5a6672' : puesto === 'man' ? '#37548c' : '#44545c';
    elipse(g, 0, 0, 9, 4.5, '#0003');
    if (o.capa) poli(g, [[-9, -24], [6, -24], [2, -2], [-12, -2]], o.capa);
    if (sent) { r(-1, -9, 9, 5, 2, pan); r(4, -8, 4, 8, 2, pan); if (ach === 'rodilla') elipse(g, 6, -7, 3.4, 3.2, '#e2402f'); }
    else { r(-5 + bal * 1.6, -8 - Math.max(0, bal), 4, 8, 2, pan); r(1 - bal * 1.6, -8 - Math.max(0, -bal), 4, 8, 2, tono(pan, .86)); if (ach === 'rodilla') { elipse(g, 3 - bal * 1.6, -5, 3.2, 3, '#e2402f'); linea(g, '#fff', 1, [1 - bal * 1.6, -6], [5 - bal * 1.6, -4]); } }
    if (ach === 'juanete') { const [a, b] = sent ? [9, -1] : [5 - bal * 1.6, -1]; elipse(g, a, b, 5.4, 4.2, '#d8283b'); elipse(g, a + 2, b - 1.6, 2.4, 1.9, '#ff8b7d'); elipse(g, a + 4.6, b + .6, 1.8, 1.6, '#f0b429'); }
    if (ayuda === 'andador' && !sent) { g.strokeStyle = '#8b989f'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(7, -14); g.lineTo(10, 0); g.moveTo(12, -14); g.lineTo(15, -1); g.moveTo(7, -14); g.lineTo(12, -14); g.moveTo(8.5, -7); g.lineTo(13.5, -7); g.stroke(); }
    const cy = y0 - 7 - alt, hy = cy - 20;
    if (ach === 'croqueta') { // cuerpo de croqueta
      elipse(g, 0, cy - 14, 12.5, 18.5, '#a8651d'); elipse(g, -.6, cy - 14.6, 11.4, 17.4, '#cf8a2e'); for (let i = 0; i < 26; i++) { const a = i * 2.4, q = Math.sqrt(i / 26); elipse(g, Math.cos(a) * q * 10, cy - 14 + Math.sin(a) * q * 15.5, 1.1, .9, i % 3 ? '#e9b45c' : '#9a5a17'); }
      elipse(g, 2.4, hy + 5, 7, 5.6, '#f0c777'); r(-14, cy - 11 + bal, 4, 9, 2, '#bf7c28'); r(10, cy - 11 - bal, 4, 9, 2, '#bf7c28');
    } else {
      r(-7, cy - 14, 14, falda ? 17 : 15, 6, ropa);
      if (o.rayas) for (let i = 0; i < 4; i++) r(-7, cy - 12 + i * 3.6, 14, 1.5, 0, o.rayas);
      if (ach === 'compas') [[-4, -10], [2, -11], [-1, -6], [4, -6], [-4, -2], [2, -1]].forEach(([a, b]) => elipse(g, a, cy + b, 1.2, 1.2, '#fff'));
      if (ach === 'ganchillo') { const L = ['#c2246c', '#f0b429', '#1b7a5e', '#8a5bb5', '#e2703a', '#2f66bd']; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { r(-9 + i * 4.6, cy - 14 + j * 4.7, 4.4, 4.5, 1, L[(i * 2 + j * 3) % 6]); elipse(g, -6.8 + i * 4.6, cy - 11.8 + j * 4.7, 1.1, 1, '#fff'); } }
      if (puesto) { if (puesto === 'man') { r(-5, cy - 8, 10, 9, 2, '#37548c'); r(-5, cy - 13, 2, 6, 1, '#37548c'); r(3, cy - 13, 2, 6, 1, '#37548c'); } else r(-7, cy - 2, 14, 3, 2, tono(puesto === 'coc' || puesto === 'san' ? '#dfe7ea' : ropa, .9)); if (!esp) { if (puesto === 'san') { r(1.5, cy - 10, 1.6, 5, 0, '#1b7a5e'); r(-.2, cy - 8.3, 5, 1.6, 0, '#1b7a5e'); } else if (puesto === 'aux') r(1.5, cy - 9, 3.5, 4, 0, '#fff'); } }
      else if (!esp && !o.rayas && ach !== 'compas') linea(g, '#ffffff99', 1, [0, cy - 13], [0, cy]);
      if (o.corbata && !esp) poli(g, [[1, cy - 13], [4, cy - 13], [4.4, cy - 4], [2.5, cy - 1], [.6, cy - 4]], '#b5443c'); if (o.mochila) { r(-11, cy - 13, 6, 11, 2.5, '#f0b429'); }
      if (o.banda && !esp) poli(g, [[-7, cy - 12], [-4, cy - 14], [7, cy - 2], [5, cy + 1]], '#f0b429');
      const ba = tono(ropa, .88), alza = ach === 'compas' && !sent;
      if (alza) { linea(g, ba, 4, [-6, cy - 11], [-11, cy - 19 + bal * 2]); elipse(g, -11, cy - 21 + bal * 2, 2.4, 2.4, piel); linea(g, ba, 4, [6, cy - 11], [12, cy - 20 - bal * 2]); elipse(g, 12, cy - 22 - bal * 2, 2.4, 2.4, piel); }
      else { r(-9, cy - 12 + bal, 4, 10, 2, ba); elipse(g, -7, cy - 1.5 + bal, 2, 2, piel); const cor = ayuda && !sent || o.mano || ach === 'nietitis' || ach === 'refran' || ach === 'buenosdias' || ach === 'ganchillo'; r(5, cy - 12 - bal, 4, cor ? 8 : 10, 2, tono(ropa, .94)); elipse(g, 7, cy - (cor ? 4 : 1.5) - bal, 2, 2, piel); }
      if (ayuda === 'baston' && !sent) linea(g, '#7a4f2c', 1.8, [8, cy - 5], [9.5, 0]);
    }
    if (ach !== 'croqueta') { if (corte === 'melena') elipse(g, 0, hy + 2, 9.5, 9.5, pelo); if (corte === 'casco') r(-9.5, hy - 7, 18, 17, 6, pelo); elipse(g, 0, hy, 8.2, 8, piel); }
    if (!esp) {
      const oj = hy + (ach === 'croqueta' ? 3 : 0);
      if (ach === 'siesta') { linea(g, '#2a2a30', 1.2, [-1.6, oj + .6], [1.6, oj + .6]); linea(g, '#2a2a30', 1.2, [3.6, oj + .6], [6.4, oj + .6]); elipse(g, 2.8, oj + 4.4, 1.6, 1.9, '#7a3b32'); }
      else {
        elipse(g, .2, oj + .4, .95, 1.25, '#2a2a30'); elipse(g, 5, oj + .4, .95, 1.25, '#2a2a30');
        if (ach === 'dentadura') { elipse(g, 2.6, oj + 4.2, 2.4, 1.1, '#7a3b32'); linea(g, tono(piel, .8), 1, [.4, oj + 5.8], [4.8, oj + 5.8]); } else if (ach === 'frio') { linea(g, '#5a78a8', 1.1, [1, oj + 4.4], [2.2, oj + 3.6], [3.4, oj + 4.6], [4.6, oj + 3.7]); } else if (ach === 'batalla' || ach === 'refran') elipse(g, 2.6, oj + 4.1, 2, 1.7, '#7a3b32'); else if (o.mareo) linea(g, '#6d7f3a', 1.2, [.4, oj + 4.2], [1.8, oj + 3.3], [3.2, oj + 4.4], [4.8, oj + 3.4]);
        else { g.strokeStyle = '#7a3b32'; g.lineWidth = 1; g.beginPath(); if (o.ceno || ach) g.arc(2.6, oj + 5.6, 2, 3.5, 5.9); else g.arc(2.6, oj + 2.6, 2, .3, 2.7); g.stroke(); }
      }
      elipse(g, -1.5, oj + 3.4, 1.5, 1, '#e8857a88'); elipse(g, 6, oj + 3.4, 1.3, 1, '#e8857a88');
      if (o.ceno) { linea(g, '#55555c', 1.2, [-1.6, oj - 2.6], [1.4, oj - 1.6]); linea(g, '#55555c', 1.2, [6.6, oj - 2.6], [3.8, oj - 1.6]); }
      if (o.barba) { g.fillStyle = o.barba; g.beginPath(); g.arc(1, hy + 2.5, 7.4, .1, 3.04); g.quadraticCurveTo(1, hy + 5, 8.4, hy + 3); g.fill(); elipse(g, 2.6, hy + 4.8, 1.6, .9, '#7a3b32'); }
      if (o.bigote) { elipse(g, .6, hy + 3.4, 2.6, 1.2, o.bigote); elipse(g, 4.8, hy + 3.4, 2.4, 1.2, o.bigote); }
      if (o.gafas) gafasEn(g, oj + .4, o.gafas === 1 ? '#44322a' : o.gafas);
    }
    const ph = ach === 'croqueta' ? hy - 6 : hy; g.fillStyle = pelo; g.beginPath();
    if (ach === 'croqueta') { hojas(g, 2, ph - 8, 5, '#3a9a4a', 5, 1); } // perejil
    else { if (esp) g.arc(0, hy, 8.4, 0, 7); else if (corte === 'calvo') { g.arc(-7, hy + 1, 2.6, 0, 7); g.moveTo(9, hy + 1); g.arc(7.3, hy, 1.6, 0, 7); } else { g.arc(-.4, hy - 1, 8.6, 2.5, 6); g.quadraticCurveTo(2, hy - 6, -4.5, hy - 2.5); } g.fill(); if (esp && corte === 'calvo') elipse(g, 0, hy - 3, 6.5, 5, piel); }
    if (ach === 'cardado') { const n = o.nivelPelo || 1, al = 13 + n * 9, an = 11 + n * 2.6, tg = ['#f1a9cb', '#b79ad6', '#f3e2ae', '#9fc3e6'][o.sem % 4]; elipse(g, 0, hy - 5 - al * .75, an, al, tono(tg, .8)); for (let i = 0; i < 16 + n * 10; i++) { const m = 16 + n * 10, a = i * 2.4, q = Math.sqrt((i + .5) / m); elipse(g, Math.cos(a) * q * an, hy - 5 - al * .75 + Math.sin(a) * q * al, 4.4, 3.8, tono(tg, .88 + (i % 3) * .1 + (Math.sin(a) < 0 ? .1 : 0))); } r(-8, hy - 7, 16, 3, 1.5, BU); }
    else if (ach === 'siesta') { poli(g, [[-8.5, hy - 3], [8, hy - 5], [3, hy - 13], [-11, hy - 16]], '#4f7fcb'); r(-9, hy - 6, 17.5, 3.6, 1.8, '#fff'); elipse(g, -12, hy - 15, 3, 3, '#fff'); }
    else if (ach === 'frio') { g.fillStyle = '#e2402f'; g.beginPath(); g.arc(0, hy - 2.5, 9, Math.PI, 0); g.fill(); r(-9.5, hy - 5, 19, 4, 2, '#fff'); elipse(g, 0, hy - 12, 3.4, 3.2, '#fff'); r(-7.5, hy + 6.5, 15, 5, 2.5, '#f0b429'); r(3, hy + 8, 4.5, 11, 1.5, '#e2a11c'); }
    else if (ach === 'batalla') { poli(g, [[-11, hy - 4], [11, hy - 5], [0, hy - 17]], '#f6f1de'); poli(g, [[0, hy - 17], [11, hy - 5], [0, hy - 4.5]], '#ddd5bb'); if (!esp) { elipse(g, -3.5, cy - 8, 2, 2, '#f0b429'); r(-4.6, cy - 12.5, 2.2, 3.5, 0, '#e2402f'); } }
    else if (ach === 'refran') { r(-8, hy - 9, 16, 3, 1, '#3b2a5c'); poli(g, [[-11, hy - 9], [0, hy - 14], [11, hy - 9], [0, hy - 5]], '#4d3a78'); linea(g, '#f0b429', 1.2, [9, hy - 9], [10, hy - 2]); r(6, cy - 11, 8, 10, 1, '#8a5bb5'); r(7, cy - 10, 6, 8, 0, '#fff8e2'); }
    if (ach === 'sordera') { elipse(g, -7.6, hy + .6, 4.4, 5.6, tono(piel, .92)); elipse(g, -7.4, hy + .8, 2.4, 3.4, tono(piel, .74)); if (!esp) { linea(g, tono(ropa, .88), 3.6, [-7, cy - 10], [-12, hy + 6]); elipse(g, -11.5, hy + 3.5, 2.6, 2.6, piel); } }
    if (ach === 'tension') { elipse(g, 0, hy - 8.6, 4.4, 2, '#ffffff99'); if (!esp) { r(6, cy - 11, 8, 8, 4, '#fff'); elipse(g, 10, cy - 7, 3.2, 3.2, '#ffd2cc'); linea(g, '#d8283b', 1.4, [10, cy - 7], [12, cy - 9.4]); } }
    if (ach === 'ganchillo') { g.fillStyle = '#c2246c'; g.beginPath(); g.arc(-.4, hy - 2, 9, Math.PI, 0); g.fill(); r(-9.5, hy - 4.6, 18.4, 3.6, 1.8, '#f0b429'); elipse(g, -.4, hy - 11.6, 3, 2.8, '#1b7a5e'); if (!esp) { linea(g, '#cfd8dc', 1.6, [5, cy - 1], [15, cy - 9]); linea(g, '#cfd8dc', 1.6, [8, cy], [14, cy - 11]); elipse(g, 8, cy + 1, 4, 3.8, '#8a5bb5'); } }
    if (ach === 'buenosdias' && !esp) { r(6, cy - 12, 7, 11, 1.5, '#22313a'); r(7, cy - 11, 5, 8.4, .6, '#bff0cf'); elipse(g, 9.5, cy - 8, 1.6, 1.6, '#e2402f'); elipse(g, 9.5, cy - 8, .7, .7, '#f0b429'); }
    if (ach === 'gafas') { const c = ['#e2402f', '#1f51a5', '#1b7a5e', '#f0a010']; if (!esp) { gafasEn(g, hy + .4, c[0]); gafasEn(g, hy - 4.6, c[1]); gafasEn(g, cy - 7, c[3]); } g.save(); g.translate(0, hy - 9); gafasEn(g, 0, c[2]); g.restore(); }
    if (ach === 'nietitis' && !esp) for (let i = 0; i < 4; i++) { r(7 + (i % 2) * 1.6, cy - 9 + i * 5.2, 8, 5.6, .6, '#fff'); r(8 + (i % 2) * 1.6, cy - 8 + i * 5.2, 6, 3.6, 0, ['#8fd3ea', '#f7c5d6', '#c5e4a8', '#fbe3b3'][i]); elipse(g, 11 + (i % 2) * 1.6, cy - 6 + i * 5.2, 1.3, 1.3, PIEL[i % 3]); }
    if (!ach || ['rodilla', 'nietitis', 'compas', 'juanete', 'dentadura', 'sordera', 'tension', 'buenosdias'].includes(ach)) {
      if (corte === 'mono' && !o.gorro) { elipse(g, -3, hy - 9.5, 4, 3.8, pelo); elipse(g, -4, hy - 10.5, 1.5, 1.2, '#ffffff66'); }
      if (corte === 'rizo') [[-8, -1], [-7, -5], [-3, -8], [2, -8.5], [6, -6]].forEach(([a, b]) => elipse(g, a, hy + b, 3, 3, pelo));
      if (corte === 'loco') for (let i = 0; i < 9; i++) { const a = 2.6 + i * .5; linea(g, pelo, 3.4, [Math.cos(a) * 6, hy + Math.sin(a) * 6], [Math.cos(a) * 13, hy + Math.sin(a) * 12]); }
      if (ach === 'compas') { elipse(g, -7, hy - 5, 3.4, 3.2, '#e2402f'); elipse(g, -7, hy - 5, 1.4, 1.3, '#a81a28'); }
      if (corte === 'casco' && !esp) r(-8.6, hy - 9, 17, 6.4, 3, pelo);
    }
    const df = ach === 'cardado' || ach === 'croqueta' ? '' : o.disf; if (df) { // disfraces y trajes de boda
      if (df === 'corona') { poli(g, [[-8, hy - 6], [-9, hy - 15], [-4.5, hy - 10], [0, hy - 17], [4.5, hy - 10], [9, hy - 15], [8, hy - 6]], '#f0b429'); r(-8.4, hy - 7, 16.8, 3, 1, '#d99a16'); [[-4, '#e2402f'], [0, '#1f51a5'], [4, '#1b7a5e']].forEach(([a, c]) => elipse(g, a, hy - 5.6, 1.2, 1.1, c)); }
      if (df === 'pirata') { poli(g, [[-13, hy - 4], [13, hy - 4], [8, hy - 12], [0, hy - 16], [-8, hy - 12]], '#22252b'); linea(g, '#f0b429', 1.2, [-13, hy - 4], [13, hy - 4]); elipse(g, 0, hy - 9.6, 2.6, 2.4, '#fff'); if (!esp) { elipse(g, 5, hy + .4, 2.8, 2.6, '#22252b'); linea(g, '#22252b', 1, [-6, hy - 3.5], [5, hy + .4]); } }
      if (df === 'antenas') { linea(g, '#5fae5c', 1.6, [-3, hy - 7], [-7, hy - 17]); linea(g, '#5fae5c', 1.6, [3, hy - 7], [7, hy - 17]); elipse(g, -7, hy - 18, 2.8, 2.8, '#9be25d'); elipse(g, 7, hy - 18, 2.8, 2.8, '#9be25d'); r(-8.6, hy - 7.6, 17, 3, 1.5, '#5fae5c'); }
      if (df === 'pollo') { g.fillStyle = '#ffe28a'; g.beginPath(); g.arc(-.4, hy - 1.5, 9.4, 2.7, 6.1); g.fill(); [-3, 0, 3].forEach(a => elipse(g, a, hy - 12, 2.2, 3, '#e2402f')); if (!esp) poli(g, [[4, hy + 1], [11, hy + 3], [4, hy + 5]], '#f58a1f'); elipse(g, -11, cy - 6, 5, 6.5, '#ffe28a'); }
      if (df === 'bruja') { elipse(g, 0, hy - 6, 13, 3.4, '#3b2a5c'); poli(g, [[-7, hy - 6], [7, hy - 6], [-3, hy - 24]], '#4d3a78'); poli(g, [[-7, hy - 6.4], [7, hy - 6.4], [5.6, hy - 9.4], [-6.4, hy - 9.4]], '#f0b429'); }
      if (df === 'dormir') { poli(g, [[-8.5, hy - 3], [8, hy - 5], [3, hy - 13], [-11, hy - 16]], '#7fb0e6'); r(-9, hy - 6, 17.5, 3.6, 1.8, '#fff'); elipse(g, -12, hy - 15, 3, 3, '#fff'); }
      if (df === 'novia') { poli(g, [[-9, hy - 6], [2, hy - 9], [-4, cy + 6], [-16, cy + 6]], '#ffffffcc'); [[-6, -7], [-1, -9], [4, -7.6]].forEach(([a, b]) => { elipse(g, a, hy + b, 2.4, 2.2, '#fff'); elipse(g, a, hy + b, 1, .9, '#f08bb0'); }); if (!esp && !sent) { hojas(g, 9, cy - 5, 5, '#5fae5c', 6, 1); [[7, -7], [11, -6], [9, -3]].forEach(([a, b]) => elipse(g, a, cy + b, 2, 2, '#f08bb0')); } }
      if (df === 'novio') { elipse(g, 0, hy - 6, 10, 2.8, '#22252b'); r(-6, hy - 17, 12, 11, 1.5, '#2f343c'); r(-6, hy - 9, 12, 2.2, 0, '#c2246c'); if (!esp) { poli(g, [[1.5, cy - 12], [-3, cy - 14.5], [-3, cy - 9.5]], '#c2246c'); poli(g, [[1.5, cy - 12], [6, cy - 14.5], [6, cy - 9.5]], '#c2246c'); } }
    }
    if (o.gorro === 'paja') { elipse(g, 0, hy - 5, 13, 4, '#e6c26a'); elipse(g, 0, hy - 8.5, 7, 5, '#efd085'); r(-7, hy - 8, 14, 2.4, 1, BU); elipse(g, 5, hy - 9, 2.4, 2.4, '#fff'); elipse(g, 5, hy - 9, 1, 1, AL); }
    if (o.gorro === 'capitan') { r(-9, hy - 9.5, 18, 5, 2, '#1f2a44'); elipse(g, 0, hy - 11, 10, 4.4, '#fff'); r(-1, hy - 7, 11, 2.4, 1, '#111827'); elipse(g, 3, hy - 9.5, 1.5, 1.5, AL); }
    if (o.gorro === 'cordobes') { elipse(g, 0, hy - 6, 13, 3.6, '#1f1f24'); r(-7, hy - 14, 14, 8, 2, '#2b2b33'); r(-7, hy - 8.500, 14, 2, 0, '#5b5b66'); }
    if (o.gorro === 'chistera') { elipse(g, 0, hy - 6, 11, 3.2, '#3a1f2a'); r(-6.5, hy - 19, 13, 13, 1.5, '#4d2a38'); r(-6.5, hy - 9, 13, 2.6, 0, AL); if (!esp) { g.strokeStyle = AL; g.lineWidth = 1; g.beginPath(); g.arc(5, hy + .4, 2.8, 0, 7); g.stroke(); } }
    if (o.gorro === 'chef') { r(-6, hy - 14, 12, 8, 3, '#fff'); elipse(g, -4, hy - 14, 4, 3.5, '#fff'); elipse(g, 1, hy - 16, 4.5, 4, '#fff'); elipse(g, 5, hy - 13.5, 3.5, 3, '#f0f3f3'); }
    if (o.gorro === 'visera' || puesto === 'con') { g.fillStyle = puesto === 'con' ? '#33454d' : '#1f2a44'; g.beginPath(); g.arc(-.5, hy - 2.5, 8.8, Math.PI, 0); g.fill(); r(-9, hy - 5.5, 17.5, 3.4, 1.4, puesto === 'con' ? '#22313a' : '#111827'); if (!esp) { r(0, hy - 4, 11.5, 2.4, 1.2, '#111827'); elipse(g, 2.6, hy - 6.6, 1.7, 1.5, '#f0b429'); } }
    if (o.gorro === 'nieto') { g.fillStyle = '#1f8fc0'; g.beginPath(); g.arc(-.5, hy - 2.5, 8.8, Math.PI, 0); g.fill(); r(-13, hy - 4.4, 12, 2.6, 1.2, '#16698f'); }
    if (o.panuelo) { r(-6, hy + 6.5, 12, 4, 2, o.panuelo); [-3, 1, 4].forEach(a => elipse(g, a, hy + 8.4, .8, .8, '#fff')); }
    if (puesto === 'coc') { r(-6, hy - 14, 12, 8, 3, '#fff'); elipse(g, -4, hy - 14, 4, 3.5, '#fff'); elipse(g, 1, hy - 15.5, 4.5, 4, '#fff'); elipse(g, 5, hy - 13.5, 3.5, 3, '#f0f3f3'); }
    if (puesto === 'man') { g.fillStyle = '#e2402f'; g.beginPath(); g.arc(-.5, hy - 2.5, 8.8, Math.PI, 0); g.fill(); r(-1, hy - 4.5, 12, 2.6, 1.2, '#b8301f'); }
    if (puesto === 'art' && !esp) { poli(g, [[-4, cy - 13], [6, cy - 13], [1, cy - 8]], '#c2246c'); [[-3, -4], [2, -3], [4, -7]].forEach(([a, b]) => elipse(g, a, cy + b, 1, 1, '#fff')); }
    if (puesto === 'aux') r(-8, hy - 6.5, 15.5, 2.8, 1.4, '#fff');
    const m = o.mano; if (m && !sent) {
      if (m === 'carpeta') { r(5, cy - 11, 9, 12, 1, '#a9713a'); r(6, cy - 9.5, 7, 9.5, 0, '#fff'); linea(g, '#9aa5aa', .8, [7, cy - 7], [12, cy - 7]); linea(g, '#9aa5aa', .8, [7, cy - 5], [12, cy - 5]); linea(g, '#e2402f', 1, [7, cy - 3], [10, cy - 3]); }
      if (m === 'regadera') { r(7, cy - 6, 8, 7, 1.5, '#7cc6e0'); linea(g, '#5aa7c4', 2, [15, cy - 1], [19, cy - 6]); }
      if (m === 'tuper' || m === 'tuper2') { r(-3, cy - 7, 15, 7.5, 1.6, m === 'tuper2' ? '#b9cf6a' : '#bfe6f2'); r(-4, cy - 9, 17, 3, 1.2, m === 'tuper2' ? '#7a8f35' : '#e2402f'); }
      if (m === 'reloj') { linea(g, piel, 3.6, [6, cy - 9], [10, cy - 13]); elipse(g, 10.5, cy - 14, 3, 3, '#33454d'); elipse(g, 10.5, cy - 14, 1.9, 1.9, '#fff'); }
      if (m === 'bombilla') { elipse(g, 11, cy - 9, 4.2, 4.4, '#ffe97a'); r(9.4, cy - 6, 3.2, 3.6, .6, '#8b989f'); }
      if (m === 'cohete') { linea(g, MAD, 1.6, [11, cy + 3], [11, cy - 14]); r(8.5, cy - 20, 5, 10, 1, '#e2402f'); poli(g, [[8, cy - 20], [14, cy - 20], [11, cy - 26]], '#f0b429'); } if (m === 'micro') { linea(g, '#33454d', 2.4, [8, cy - 3], [11, cy - 11]); elipse(g, 11.5, cy - 13, 3, 3.2, '#55606a'); r(8, cy - 9.5, 7, 4, 1, '#e2402f'); }
      if (m === 'regla') linea(g, '#e9b93f', 2.6, [8, cy - 3], [15, cy - 18]); if (m === 'bolso') { r(5, cy - 3, 9, 7.5, 1.5, '#5a2333'); g.strokeStyle = '#5a2333'; g.lineWidth = 1.3; g.beginPath(); g.arc(9.5, cy - 3, 3, Math.PI, 0); g.stroke(); elipse(g, 9.5, cy - 1, 1, 1, AL); }
    }
  }
  const nivelPelo = p => p.pac > 66 ? 1 : p.pac > 33 ? 2 : 3;
  function persona(p, sent, paso) {
    const l = p.look, st = p.k === 's', fa = p.k === 'f' ? p.tipo + (p.tipo === 'prima' ? p.sosp ? 'm' : p.dado ? 'x' : '' : '') : '', v = p.k === 'i' ? p.quien : p.esp, a = !st && p.ach ? p.ach.t : '', mar = !st && p.bar > 0 ? 1 : 0, nino = p.tipo === 'nieto', esp = p.esp2 && !sent, np = a === 'cardado' ? nivelPelo(p) : 0, sem = a === 'cardado' ? p.id % 4 : 0, disf = !st && p.disf || '';
    const k = `h${v || ''}${fa}${fa ? l.color : ''}${mar}${st ? p.p : p.f ? 'f' : 'm'}${l.pelo || ''}${l.tono || 0}${st ? l.color : (l.ropa || 0) + (l.gafas ? 'g' : '') + (l.ayuda || '')}${a}${np}${sem}${sent ? 's' : paso}${esp ? 'e' : ''}${p.dir < 0 ? 'i' : ''}${disf}`, doble = v === 'gemelas';
    return sprite(k, doble ? -30 : -21, a === 'cardado' ? -92 : -56, doble ? 30 : 21, 7, g => {
      if (p.dir < 0) g.scale(-1, 1); if (nino) g.scale(.74, .74);
      const o = fa ? { piel: PIEL[l.tono], pelo: PELOS[l.color], corte: l.pelo, ropa: ROPA[l.ropa], falda: p.f && !nino, ...({ hija: { mano: 'bolso' }, yerno: { corbata: 1, ropa: '#dfe9f5', mano: 'reloj' }, prima: { mano: p.sosp ? 'tuper2' : p.dado ? '' : 'tuper' }, nieto: { gorro: 'nieto', mochila: 1, corte: 'corto' }, recoge: { mano: 'bolso', gafas: '#33454d' } }[p.tipo]) } : st ? { piel: PIEL[l.tono], pelo: PELOS[l.color], corte: l.pelo, ropa: UNI[p.p], puesto: p.p } : v ? { ...VIP[v] } : { piel: PIEL[l.tono], pelo: CANA[(l.tono + l.ropa) % 4], corte: l.pelo, ropa: ROPA[l.ropa], gafas: l.gafas, ayuda: l.ayuda, falda: p.f }; Object.assign(o, { sent, paso, esp, ach: a, nivelPelo: np, sem, mareo: mar, disf }); if (disf === 'novia') o.ropa = '#ffffff'; if (disf === 'novio') o.ropa = '#33454d';
      if (doble) { g.save(); g.translate(-9, -1); pintaPersona(g, o); g.restore(); g.save(); g.translate(9, 1); pintaPersona(g, { ...o, ropa: '#c98ad0' }); g.restore(); } else pintaPersona(g, o);
    }, 2.5);
  }
  // Lo que se mueve alrededor de cada achaque
  function aura(g, p, x, y, t, alto) {
    const a = p.ach.t, c = t / 1000 + p.id;
    if (a === 'rodilla') { const b = y - alto - 16 + Math.sin(c * 2) * 1.5; [[-8, 1, 7], [0, -3, 9], [8, 1, 7]].forEach(([d, e, q]) => elipse(g, x + d, b + e, q, q * .7, '#7d8ba0')); elipse(g, x, b + 3, 14, 4.500, '#6b7a90'); for (let i = 0; i < 5; i++) { const q = (c * 1.9 + i * .37) % 1; linea(g, '#6cb8e8', 1.5, [x - 9 + i * 4.5, b + 7 + q * 20], [x - 10 + i * 4.5, b + 11 + q * 20]); } }
    else if (a === 'compas') for (let i = 0; i < 2; i++) { const q = (c * .7 + i * .5) % 1; g.globalAlpha = 1 - q; g.fillStyle = BU; g.font = '800 13px sans-serif'; g.fillText(i ? '♪' : '♫', x + (i ? 12 : -20) + Math.sin(q * 6) * 3, y - alto + 12 - q * 24); g.globalAlpha = 1; }
    else if (a === 'nietitis') { const q = (c * .6) % 1; g.globalAlpha = 1 - q; g.fillStyle = '#e2402f'; g.font = '800 11px sans-serif'; g.fillText('♥', x + 10 + Math.sin(q * 7) * 3, y - alto + 14 - q * 22); g.globalAlpha = 1; }
    else if (a === 'siesta') for (let i = 0; i < 2; i++) { const q = (c * .5 + i * .5) % 1; g.globalAlpha = 1 - q; g.fillStyle = '#1f51a5'; g.font = `800 ${8 + q * 6}px 'Baloo 2', sans-serif`; g.fillText('Z', x + 8 + q * 10, y - alto + 6 - q * 20); g.globalAlpha = 1; }
    else if (a === 'frio') { const q = (c * .8) % 1; g.globalAlpha = .6 * (1 - q); elipse(g, x + 9 + q * 9, y - alto + 14, 3 + q * 4, 2 + q * 3, '#fff'); g.globalAlpha = 1; }
    else if (a === 'batalla') { const w = 22 + 8 * Math.abs(Math.sin(c * .6)); placa(g, x - w, y - alto - 27, w * 2, 23, 6, '#fff'); poli(g, [[x - 3, y - alto - 5], [x + 5, y - alto - 5], [x + 2, y - alto + 2]], '#fff'); for (let i = 0; i < 3; i++) { const q = (c * 1.3 + i * .7) % 3; linea(g, '#8b989f', 1.8, [x - w + 6, y - alto - 21 + i * 5.5], [x - w + 6 + Math.max(2, (w * 2 - 12) * (.5 + .5 * Math.abs(Math.sin(q + i)))), y - alto - 21 + i * 5.5]); } }
    else if (a === 'refran') { placa(g, x - 17, y - alto - 22, 34, 18, 6, '#fff'); poli(g, [[x - 3, y - alto - 5], [x + 5, y - alto - 5], [x + 2, y - alto + 1]], '#fff'); g.fillStyle = '#8a5bb5'; g.font = "800 15px 'Baloo 2', sans-serif"; g.textAlign = 'center'; g.fillText('«…»', x, y - alto - 8, 30); g.textAlign = 'left'; }
    else if (a === 'juanete') { for (let i = 0; i < 2; i++) { const q = (c * .9 + i * .5) % 1; g.strokeStyle = `rgba(216,40,59,${.8 * (1 - q)})`; g.lineWidth = 2; g.beginPath(); g.ellipse(x + 4, y, 8 + q * 20, 4 + q * 10, 0, 0, 7); g.stroke(); } }
    else if (a === 'dentadura') bocadillo(g, x, y - alto, Math.sin(c * 1.3) > 0 ? 'Mfffh' : 'Fopa', '#c2246c');
    else if (a === 'sordera') bocadillo(g, x, y - alto, Math.sin(c * 1.1) > 0 ? '¿Eh?' : '¿Postre?', '#1f51a5');
    else if (a === 'tension') { [[-1, 0], [1, .5]].forEach(([d, e]) => { const q = (c * 1.4 + e) % 1; g.globalAlpha = .85 * (1 - q); elipse(g, x + d * (10 + q * 13), y - alto + 15 - q * 7, 3 + q * 4, 2.4 + q * 3, '#fff'); g.globalAlpha = 1; }); g.strokeStyle = '#33454d'; g.lineWidth = 1.5; elipse(g, x, y - alto - 6, 9, 9, '#fff'); g.beginPath(); g.arc(x, y - alto - 6, 9, 0, 7); g.stroke(); const q = -2.6 + (100 - p.pac) / 100 * 2.1 + Math.sin(c * 9) * .14; linea(g, '#d8283b', 2, [x, y - alto - 5], [x + Math.cos(q) * 7, y - alto - 5 + Math.sin(q) * 7]); }
    else if (a === 'ganchillo') { g.strokeStyle = '#8a5bb5'; g.lineWidth = 1.6; g.beginPath(); for (let i = 0; i < 14; i++) { const u = x + 8 + i * 1.8, v = y - 3 + Math.sin(c * 4 + i * .8) * 2.4; i ? g.lineTo(u, v) : g.moveTo(u, v); } g.stroke(); elipse(g, x + 34, y - 4 + Math.abs(Math.sin(c * 4)) * -3, 4.4, 4, '#8a5bb5'); }
    else if (a === 'buenosdias') for (let i = 0; i < 3; i++) { const q = (c * .55 + i / 3) % 1; g.globalAlpha = 1 - q; const u = x + 8 + Math.sin(q * 6 + i) * 6 + i * 4, v = y - alto + 16 - q * 30; [0, 1, 2, 3, 4].forEach(k => elipse(g, u + Math.cos(k * 1.26) * 3, v + Math.sin(k * 1.26) * 3, 2.1, 2.1, ['#e2402f', '#f08bb0', '#f0b429'][i])); elipse(g, u, v, 1.7, 1.7, '#fff'); g.globalAlpha = 1; }
    else if (a === 'gafas') { const q = Math.sin(c * 3); g.fillStyle = '#1b7a5e'; g.font = "800 14px 'Baloo 2', sans-serif"; g.fillText('?', x + 10, y - alto + 6 + q * 2); g.fillText('?', x - 17, y - alto + 9 - q * 2); }
  }
  const bocadillo = (g, x, y, t, c) => { g.font = "800 12px 'Baloo 2', sans-serif"; const w = g.measureText(t).width / 2 + 6; placa(g, x - w, y - 21, w * 2, 17, 6, '#fff'); poli(g, [[x - 3, y - 5], [x + 5, y - 5], [x + 2, y + 1]], '#fff'); g.fillStyle = c; g.textAlign = 'center'; g.fillText(t, x, y - 8.500); g.textAlign = 'left'; };
  // La máquina en marcha: x, y es el sitio del paciente
  function marcha(g, t, x, y, ms) {
    const c = ms / 1000; const vapor = (n, col, h = 34) => { for (let i = 0; i < n; i++) { const q = (c * .7 + i / n) % 1; g.globalAlpha = .7 * (1 - q); elipse(g, x - 12 + (i * 11) % 26 + Math.sin(c * 2 + i) * 3, y - 14 - q * h, 3 + q * 6, 2.5 + q * 5, col); } g.globalAlpha = 1; };
    if (t === 'siesta') { g.fillStyle = '#1f51a5'; for (let i = 0; i < 3; i++) { const q = (c * .5 + i / 3) % 1; g.globalAlpha = 1 - q; g.font = `800 ${9 + q * 10}px 'Baloo 2', sans-serif`; g.fillText('Z', x + q * 22, y - 36 - q * 26); } g.globalAlpha = 1; }
    else if (t === 'gim') { const q = Math.abs(Math.sin(c * 2.2)) * 9; linea(g, '#33454d', 2.5, [x - 14, y - 46 - q], [x + 14, y - 46 - q]); elipse(g, x - 15, y - 46 - q, 4, 5, '#c2246c'); elipse(g, x + 15, y - 46 - q, 4, 5, '#c2246c'); }
    else if (t === 'croq') { vapor(5, '#fff3d0'); for (let i = 0; i < 3; i++) { const q = (c * 1.1 + i / 3) % 1; elipse(g, x - 16 + q * 34, y - 26 - Math.sin(q * 3.14) * 24, 4, 2.6, '#c97f1e'); } }
    else if (t === 'pelu') { for (let i = 0; i < 3; i++) { const q = (c * 1.4 + i / 3) % 1; g.strokeStyle = `rgba(194,36,108,${1 - q})`; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y - 46 + q * 18, 8 + q * 12, 4 + q * 5, 0, 0, 7); g.stroke(); } }
    else if (t === 'termas') vapor(7, '#ffffff', 44);
    else if (t === 'tablao') { g.fillStyle = '#c2246c'; g.font = '800 17px sans-serif'; ['♪', '♫', '♪'].forEach((n, i) => { const q = (c * .8 + i / 3) % 1; g.globalAlpha = 1 - q; g.fillText(n, x - 22 + i * 17 + Math.sin(c * 4 + i) * 4, y - 34 - q * 28); }); g.globalAlpha = 1; }
    else if (t === 'nietos') { g.fillStyle = '#e2402f'; g.font = '800 14px sans-serif'; for (let i = 0; i < 3; i++) { const q = (c * .7 + i / 3) % 1; g.globalAlpha = 1 - q; g.fillText('♥', x - 14 + i * 11, y - 34 - q * 24); } g.globalAlpha = 1; }
    else if (t === 'gafas') { const q = Math.abs(Math.sin(c * 2)) * 34; g.globalAlpha = .75; linea(g, '#5dff9a', 2.5, [x - 16, y - 6 - q], [x + 16, y - 6 - q]); g.globalAlpha = .18; g.fillStyle = '#5dff9a'; g.fillRect(x - 16, y - 6 - q, 32, 9); g.globalAlpha = 1; }
    else if (t === 'podo') { for (let i = 0; i < 8; i++) { const q = (c * 2 + i / 8) % 1, a = i * 1.7; linea(g, i % 2 ? '#f0b429' : '#ff8b3d', 1.8, [x + 6 + Math.cos(a) * q * 12, y - 3 + Math.sin(a) * q * 9], [x + 6 + Math.cos(a) * (q * 12 + 4), y - 3 + Math.sin(a) * (q * 9 + 3)]); } }
    else if (t === 'dental') { vapor(6, '#dff6ff', 40); linea(g, '#22313a', 2.4, [x + 14, y - 30], [x + 5 + Math.sin(c * 14) * 3, y - 24]); placa(g, x + 2 + Math.sin(c * 14) * 3, y - 27, 6, 4, 1, '#fff'); }
    else if (t === 'oido') { for (let i = 0; i < 3; i++) { const q = (c * 1.1 + i / 3) % 1; g.strokeStyle = `rgba(31,81,165,${1 - q})`; g.lineWidth = 2.2; g.beginPath(); g.arc(x + 26 - q * 18, y - 36, 5 + q * 7, 2.2, 4.1); g.stroke(); } }
    else if (t === 'novela') { g.font = '800 15px sans-serif'; ['♥', '♡', '♥'].forEach((n, i) => { const q = (c * .6 + i / 3) % 1; g.globalAlpha = 1 - q; g.fillStyle = i % 2 ? '#6cb8e8' : '#e2402f'; g.fillText(n, x - 18 + i * 13, y - 30 - q * 26); }); g.globalAlpha = 1; for (let i = 0; i < 2; i++) { const q = (c * .9 + i * .5) % 1; elipse(g, x + 2 + i * 5, y - 23 + q * 14, 1.5, 2.1, '#6cb8e8'); } }
    else if (t === 'lana') { g.strokeStyle = '#c2246c'; g.lineWidth = 1.8; g.beginPath(); for (let i = 0; i < 22; i++) { const q = i / 21, u = x + 4 + q * 16, v = y - 20 - q * 34 + Math.sin(c * 12 + i) * 1.8; i ? g.lineTo(u, v) : g.moveTo(u, v); } g.stroke(); for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(x + 20, y - 56 + i * 5, 11, 4, 0, (c * 8 + i) % 6.28, (c * 8 + i) % 6.28 + 3); g.stroke(); } }
    else if (t === 'movil') { ['✓✓', '✕', '✓✓'].forEach((n, i) => { const q = (c * .7 + i / 3) % 1; g.globalAlpha = 1 - q; placa(g, x - 20 + i * 13, y - 40 - q * 26, 18, 11, 4, i === 1 ? '#ffd2cc' : '#d3f5df'); g.fillStyle = i === 1 ? '#d8283b' : '#1b7a5e'; g.font = '800 9px sans-serif'; g.fillText(n, x - 16 + i * 13, y - 31.500 - q * 26); }); g.globalAlpha = 1; }
    else if (t === 'radio') { for (let i = 0; i < 3; i++) { const q = (c + i / 3) % 1; g.strokeStyle = `rgba(226,64,47,${1 - q})`; g.lineWidth = 2; g.beginPath(); g.arc(x + 6, y - 36, 6 + q * 18, -1, 1); g.stroke(); g.beginPath(); g.arc(x - 6, y - 36, 6 + q * 18, 2.14, 4.14); g.stroke(); } }
    else if (t === 'refran') { g.fillStyle = '#8a5bb5'; g.font = "800 15px 'Baloo 2', sans-serif"; ['«', '»', '…', '¡'].forEach((n, i) => { const q = (c * .9 + i / 4) % 1; g.globalAlpha = 1 - q * .7; g.fillText(n, x - 14 + i * 8 - q * 18, y - 32 - q * 22); }); g.globalAlpha = 1; }
    else { const q = Math.floor(c * 2.5) % 4; g.fillStyle = '#142f27'; for (let i = 0; i < 3; i++) if (i < q) elipse(g, x - 6 + i * 6, y - 46, 2, 2, '#1b7a5e'); }
  }
  function humo(g, x, y, ms, fuerte, col) { const c = ms / 1000, n = fuerte ? 9 : 4; for (let i = 0; i < n; i++) { const q = (c * .45 + i / n) % 1; g.globalAlpha = .6 * (1 - q); elipse(g, x + Math.sin(c + i * 2) * 8 + (i % 3 - 1) * 9, y - q * 52, 5 + q * 11, 4 + q * 9, col || (fuerte ? '#4a4a50' : '#9a9aa2')); } g.globalAlpha = 1; if (fuerte && Math.sin(c * 9) > .5) { g.fillStyle = '#ffb347'; g.font = '800 16px sans-serif'; g.fillText('✶', x - 8 + Math.sin(c * 31) * 14, y + 4); } }
  const gato = (paso, dir, sent, jer) => sprite('gato' + paso + dir + sent + (jer || ''), -20, -24, 20, 5, g => { if (dir < 0) g.scale(-1, 1); const c = '#e08a3c', o = '#c06d25', b = [0, 1.5, 0, -1.5][paso]; elipse(g, 0, 0, 11, 3.5, '#0002'); if (sent) { elipse(g, -2, -6, 7, 7, c); linea(g, o, 3.5, [-8, -2], [-13, -4], [-11, -9]); if (jer) { elipse(g, -2, -5.5, 7.2, 6.4, '#c2246c'); placa(g, -8.6, -7, 13.2, 2.4, 1, '#f0b429'); } } else { [-7, -4, 3, 6].forEach((q, i) => placa(g, q + (i % 2 ? b : -b), -6, 2.4, 6, 1, o)); placa(g, -9, -12, 18, 8, 4, c); [-5, -1, 3].forEach(q => placa(g, q, -12, 1.8, 5, .8, o)); linea(g, c, 3.2, [-8, -9], [-14, -14], [-13, -21]); if (jer) { placa(g, -7, -12.500, 14, 9, 4, '#c2246c'); placa(g, -7, -9.500, 14, 2.4, 0, '#f0b429'); } } const hx = sent ? 2 : 9, hy = sent ? -14 : -14; poli(g, [[hx - 5, hy - 2], [hx - 4, hy - 9], [hx, hy - 4]], c); poli(g, [[hx + 1, hy - 4], [hx + 5, hy - 9], [hx + 6, hy - 2]], c); elipse(g, hx, hy, 6, 5, c); elipse(g, hx + 1, hy - .5, .9, 1.2, '#222'); elipse(g, hx + 4, hy - .5, .9, 1.2, '#222'); elipse(g, hx + 2.8, hy + 1.6, 1, .7, '#f7b2b2'); }, 3);
  const paloma = (vuela, dir) => sprite('pal' + vuela + dir, -16, -22, 16, 5, g => { if (dir < 0) g.scale(-1, 1); const c = '#9aa7b8', o = '#7d8a9d'; elipse(g, 0, 0, 8, 3, '#0002'); const y = vuela ? -9 : -5; linea(g, '#e27a5a', 1.4, [-1, y + 3], [-1, vuela ? y + 5 : 0]); linea(g, '#e27a5a', 1.4, [2, y + 3], [2, vuela ? y + 5 : 0]); elipse(g, 0, y, 7.5, 5, c); poli(g, [[-6, y - 1], [-14, y + 1], [-6, y + 3]], o); if (vuela === 1) poli(g, [[-3, y - 2], [3, y - 2], [-4, y - 12]], o); else if (vuela === 2) poli(g, [[-3, y], [3, y], [-5, y + 8]], o); else elipse(g, -1, y - .5, 5, 3, o); elipse(g, 6, y - 6, 3.6, 3.4, '#6f8f9e'); elipse(g, 7.200, y - 6.500, .9, .9, '#111'); poli(g, [[9, y - 6], [12.5, y - 5], [9, y - 4.2]], '#f0b429'); }, 3);

  // ---------- Bocadillos ----------
  const ICO = {
    sed(g) { g.fillStyle = '#3aa0d8'; g.beginPath(); g.moveTo(0, -7); g.quadraticCurveTo(7, 2, 0, 6); g.quadraticCurveTo(-7, 2, 0, -7); g.fill(); elipse(g, -1.6, 1.4, 1.2, 1.8, '#d5f0fa'); },
    disfraz(g) { g.fillStyle = '#8a5bb5'; g.beginPath(); g.moveTo(-8, -3); g.quadraticCurveTo(0, -6, 8, -3); g.quadraticCurveTo(7, 5, 2, 3); g.quadraticCurveTo(0, 1, -2, 3); g.quadraticCurveTo(-7, 5, -8, -3); g.fill(); elipse(g, -3.6, -.4, 1.9, 1.3, '#fff'); elipse(g, 3.6, -.4, 1.9, 1.3, '#fff'); },
    ronca(g) { g.fillStyle = '#c2246c'; g.font = "800 11px 'Baloo 2', sans-serif"; g.fillText('RRR', -9, 4, 18); },
    luna(g) { g.fillStyle = '#f0b429'; g.beginPath(); g.arc(0, 0, 6, .7, 5.2); g.quadraticCurveTo(-1, 0, 4.600, 3.900); g.fill(); },
    urg(g) { elipse(g, 0, 0, 7, 7, '#d8283b'); placa(g, -1.3, -5, 2.6, 6, 1, '#fff'); elipse(g, 0, 3.4, 1.5, 1.5, '#fff'); },
    mochila(g) { placa(g, -5, -4, 10, 9.500, 3, '#1f8fc0'); placa(g, -3, 0, 6, 4, 1, '#fff'); g.strokeStyle = '#1f8fc0'; g.lineWidth = 1.6; g.beginPath(); g.arc(0, -4, 2.600, Math.PI, 0); g.stroke(); },
    cuida(g) { g.fillStyle = '#c2246c'; g.beginPath(); g.moveTo(0, 5); g.bezierCurveTo(-9, -1, -5, -7, 0, -3); g.bezierCurveTo(5, -7, 9, -1, 0, 5); g.fill(); },
    come(g) { linea(g, '#1f51a5', 1.8, [-3, -5], [-3, 5]); linea(g, '#1f51a5', 1.8, [-5, -5], [-5, -1], [-1, -1], [-1, -5]); linea(g, '#1f51a5', 1.8, [4, 5], [4, -5], [2, -1], [3.5, 1]); },
    duerme(g) { g.fillStyle = '#1f51a5'; g.font = '800 10px sans-serif'; g.fillText('z', -5, 4); g.font = '800 7px sans-serif'; g.fillText('z', 1, -1); },
    enfado(g) { linea(g, '#c2246c', 2.2, [-4, -4], [4, 4]); linea(g, '#c2246c', 2.2, [4, -4], [-4, 4]); },
    cafe(g) { placa(g, -4, -2, 7, 6, 1, '#7a4f2c'); g.strokeStyle = '#7a4f2c'; g.lineWidth = 1.4; g.beginPath(); g.arc(4, 1, 2, -1.5, 1.5); g.moveTo(-2, -4); g.lineTo(-2, -6); g.moveTo(1, -4); g.lineTo(1, -6); g.stroke(); },
    obra(g) { linea(g, '#33454d', 2.4, [-4, 5], [3, -2]); elipse(g, 3.500, -3, 3.4, 3.4, '#33454d'); elipse(g, 5, -4.600, 2, 2, '#fff'); },
    bano(g) { placa(g, -5, -5, 9, 10, 4, '#fff'); g.strokeStyle = '#6d7f3a'; g.lineWidth = 1.4; g.stroke(); elipse(g, -.5, 0, 2, 2.6, '#c9a26b'); placa(g, 3, 0, 4, 6, .6, '#e9f0da'); g.stroke(); },
    pregunta(g) { g.fillStyle = '#1f51a5'; g.font = "800 15px 'Baloo 2', sans-serif"; g.fillText('¿?', -8, 5.5, 16); },
    reloj(g) { elipse(g, 0, 0, 6, 6, '#33454d'); elipse(g, 0, 0, 4.4, 4.4, '#fff'); linea(g, '#33454d', 1.2, [0, 0], [0, -3]); linea(g, '#33454d', 1.2, [0, 0], [2.2, 1]); },
    falta(g) { g.fillStyle = '#c2246c'; g.font = "800 15px 'Baloo 2', sans-serif"; g.fillText('?', -4, 5.500); },
    bosteza(g) { elipse(g, 0, 0, 6, 6, '#f5cfae'); elipse(g, 0, 2, 2.6, 3, '#7a3b32'); linea(g, '#333', 1.2, [-4, -2], [-1.5, -2]); linea(g, '#333', 1.2, [1.5, -2], [4, -2]); }
  };
  const globo = t => sprite('b' + t, -12, -22, 12, 4, g => { g.fillStyle = '#fff'; g.beginPath(); g.roundRect(-10, -21, 20, 18, 7); g.moveTo(-3, -4); g.lineTo(0, 2); g.lineTo(3, -4); g.fill(); g.strokeStyle = '#142f2733'; g.lineWidth = 1; g.stroke(); g.translate(0, -12); ICO[t](g); });
  const cuentaCola = n => sprite('q' + n, -12, -12, 12, 12, g => { elipse(g, 0, 0, 10, 10, n > 4 ? '#c2246c' : '#f0b429'); g.fillStyle = n > 4 ? '#fff' : '#142f27'; g.textAlign = 'center'; g.font = "800 13px 'Baloo 2', sans-serif"; g.fillText(n, 0, 4.8); });
  const mancha = v => sprite('g' + v, -14, -8, 14, 8, g => { if (v === 0) { elipse(g, 0, 0, 10, 4.5, '#9b7b4a77'); elipse(g, 5, 2, 5, 2, '#9b7b4a77'); } else if (v === 1) [[-6, 0], [0, -2], [5, 2]].forEach(([a, b]) => elipse(g, a, b, 2.6, 1.6, '#6b553599')); else if (v === 2) { poli(g, [[-6, -1], [0, -4], [3, 0], [-3, 3]], '#fff'); poli(g, [[2, 1], [7, -1], [8, 3], [4, 4]], '#ffe9a8'); } else if (v === 4) { elipse(g, 0, 0, 12, 5.4, '#6fb9dccc'); elipse(g, -3, -1.4, 5, 1.8, '#d5f0fa'); } else if (v === 5) { [['#c2246c', -5, 0], ['#f0b429', 1, -1], ['#8a5bb5', 5, 2]].forEach(([c, a, b]) => { elipse(g, a, b, 4, 2.6, c); elipse(g, a, b, 1.6, 1, '#fff'); }); } else [[-7, 1], [-2, -2], [3, 2], [7, -1], [0, 3]].forEach(([a, b], i) => elipse(g, a, b, 1.8, 1.2, i % 2 ? '#c97f1e' : '#e0a93f')); });
  const franja = (g, w, d, z, h, c) => { poli(g, [iso(0, d, z), iso(w, d, z), iso(w, d, z + h), iso(0, d, z + h)], c); poli(g, [iso(w, 0, z), iso(w, d, z), iso(w, d, z + h), iso(w, 0, z + h)], tono(c, .85)); };
  const autobus = roto => sprite('bus' + (roto ? 1 : 0), -40, -60, 170, 100, g => { caja(g, 0, 0, 5, 3.2, 1.1, 30, '#ffffff'); franja(g, 3.2, 1.1, 12, 5, '#c2246c'); poli(g, [iso(.25, 1.11, 20), iso(2.9, 1.11, 20), iso(2.9, 1.11, 31), iso(.25, 1.11, 31)], '#9fd6ea'); [.85, 1.5, 2.2].forEach(q => poli(g, [iso(q, 1.11, 20), iso(q + .07, 1.11, 20), iso(q + .07, 1.11, 31), iso(q, 1.11, 31)], '#fff')); poli(g, [iso(3.21, .12, 18), iso(3.21, 1, 18), iso(3.21, 1, 32), iso(3.21, .12, 32)], '#bfe6f2'); [.7, 2.5].forEach(a => { const [x, y] = iso(a, 1.11, 5); elipse(g, x, y, 6, 6.5, '#2a2a30'); elipse(g, x, y, 2.5, 2.8, '#cfd8dc'); }); });

  const ambulancia = () => sprite('ambu', -40, -64, 130, 90, g => { caja(g, 0, .05, 5, 2.5, .95, 17, '#ffffff'); caja(g, 0, .05, 22, 1.9, .95, 13, '#ffffff'); franja(g, 2.5, 1, 9, 4, '#e2703a'); poli(g, [iso(1.25, 1.01, 23), iso(1.84, 1.01, 23), iso(1.84, 1.01, 33), iso(1.25, 1.01, 33)], '#9fd6ea'); poli(g, [iso(1.91, .12, 22), iso(1.91, .93, 22), iso(1.91, .93, 34), iso(1.91, .12, 34)], '#bfe6f2'); poli(g, [iso(.45, 1.01, 22), iso(.62, 1.01, 22), iso(.62, 1.01, 33), iso(.45, 1.01, 33)], '#1b7a5e'); poli(g, [iso(.25, 1.01, 26), iso(.82, 1.01, 26), iso(.82, 1.01, 29.500), iso(.25, 1.01, 29.500)], '#1b7a5e'); caja(g, 1.2, .3, 35, .3, .45, 5, '#3a86ff'); [.5, 2].forEach(a => { const [x, y] = iso(a, 1.01, 5); elipse(g, x, y, 5.4, 5.8, '#2a2a30'); elipse(g, x, y, 2.2, 2.5, '#cfd8dc'); }); });
  // Lo que aparece suelto por el suelo y pide un toque
  const dentadura = (ab, dir) => sprite('dent' + ab + dir, -14, -18, 14, 5, g => { if (dir < 0) g.scale(-1, 1); elipse(g, 0, 1, 9, 3, '#0003'); const a = ab ? 5 : 1; placa(g, -8, -6, 16, 5, 2.4, '#e5677c'); for (let i = 0; i < 5; i++) placa(g, -6.5 + i * 2.7, -8, 2.3, 4, .7, '#fff'); placa(g, -8, -13 - a, 16, 5, 2.4, '#e5677c'); for (let i = 0; i < 5; i++) placa(g, -6.5 + i * 2.7, -10 - a, 2.3, 4, .7, '#fff'); }, 3);
  const punto = (t, k) => sprite('pt' + t + k, -20, -34, 20, 10, g => { if (t === 'gotera') { elipse(g, 0, 0, 14, 6, '#6fb9dc'); elipse(g, 0, 0, 8 - k, 3.4 - k * .4, '#a9dbee'); const y = -30 + k * 9; g.fillStyle = '#3aa0d8'; g.beginPath(); g.moveTo(0, y); g.quadraticCurveTo(5, y + 8, 0, y + 10); g.quadraticCurveTo(-5, y + 8, 0, y); g.fill(); } else if (t === 'fusible') { elipse(g, 0, 0, 11, 5, '#0003'); placa(g, -9, -27, 18, 26, 3, '#5b6b74'); placa(g, -7, -25, 14, 22, 2, '#e9eef0'); placa(g, -4, -22, 8, 5, 1, '#d8283b'); poli(g, [[1, -15], [-4, -9], [0, -9], [-2, -4], [4, -11], [0, -11]], '#f0b429'); if (k % 2) { linea(g, '#ffb347', 2, [9, -24], [14, -30]); linea(g, '#ffb347', 2, [11, -20], [17, -21]); linea(g, '#ffb347', 2, [-9, -24], [-14, -29]); } } else { elipse(g, 0, 1, 14, 6, '#0002'); placa(g, -12, -13 - (k % 2), 24, 13, 6, '#c2246c'); placa(g, -9, -11 - (k % 2), 18, 5, 2.500, '#e0588f'); elipse(g, 0, -6 - (k % 2), 1.800, 1.600, '#f0b429'); } }, 3);
  const tarta = k => sprite('tarta' + k, -22, -40, 22, 8, g => { elipse(g, 0, 0, 17, 7, '#0002'); g.fillStyle = '#fff'; g.fillRect(-14, -12, 28, 12); elipse(g, 0, 0, 14, 5.6, '#f2e3d0'); g.fillStyle = '#f7c5d6'; g.fillRect(-14, -13, 28, 6); elipse(g, 0, -13, 14, 5.6, '#fde3ec'); for (let i = 0; i < 7; i++) { const a = i * .9, x = Math.cos(a) * 9, y = -14 + Math.sin(a) * 3.4; placa(g, x - .8, y - 8, 1.6, 8, 0, ['#e2402f', '#1f51a5', '#1b7a5e'][i % 3]); elipse(g, x + (k ? .5 : -.5), y - 10, 1.4, 2.4, '#ffb347'); } }, 3);
  function hoguera(g, x, y, ms) { const c = ms / 1000; elipse(g, x, y, 34, 15, '#0003'); [[-20, 4], [20, 4], [-12, 9], [13, 9]].forEach(([a, b]) => linea(g, '#6b4326', 6, [x + a, y + b - 4], [x - a * .3, y - 14])); for (let i = 0; i < 11; i++) { const q = (c * .9 + i / 11) % 1, w = 15 * (1 - q); g.globalAlpha = 1 - q * .75; elipse(g, x + Math.sin(c * 5 + i * 2.3) * (13 - q * 6), y - 8 - q * 56, w, w * 1.35, ['#e2402f', '#ff8b3d', '#f0b429', '#ffe28a'][i % 4]); } g.globalAlpha = 1; }

  const furgoneta = () => sprite('furgo', -40, -56, 120, 84, g => { caja(g, 0, .05, 5, 2.3, .95, 17, '#ffffff'); caja(g, 0, .05, 22, 1.75, .95, 11, '#ffffff'); franja(g, 2.3, 1, 8, 4, '#1b7a5e'); poli(g, [iso(1.12, 1.01, 23), iso(1.7, 1.01, 23), iso(1.7, 1.01, 31), iso(1.12, 1.01, 31)], '#9fd6ea'); poli(g, [iso(.12, 1.01, 23), iso(.98, 1.01, 23), iso(.98, 1.01, 31), iso(.12, 1.01, 31)], '#9fd6ea'); poli(g, [iso(1.76, .12, 22), iso(1.76, .93, 22), iso(1.76, .93, 32), iso(1.76, .12, 32)], '#bfe6f2'); g.save(); g.transform(1, .5, 0, 1, ...iso(.1, 1.02, 14.500)); g.fillStyle = '#1b7a5e'; g.font = "800 7px 'Baloo 2', sans-serif"; g.fillText('CENTRO DE DÍA', 0, 0, 52); g.restore(); [.5, 1.85].forEach(a => { const [x, y] = iso(a, 1.01, 5); elipse(g, x, y, 5.4, 5.8, '#2a2a30'); elipse(g, x, y, 2.2, 2.5, '#cfd8dc'); }); elipse(g, ...iso(2.32, .82, 13), 1.8, 1.8, '#f0b429'); });

  // ---------- Miniaturas ----------
  function miniatura(cv, clase, t) {
    const d = clase === 'sala' ? SALAS[t] : OBJETOS[t], w = cv.width = 320, h = cv.height = 184, g = cv.getContext('2d'), o = clase === 'sala' ? { t, x: 0, y: 0, w: d.ini[0], h: d.ini[1], l: 0, p: Math.floor((d.ini[0] - 1) / 2) } : { w: 1, h: 1 };
    const an = (o.w + o.h) * TW, al = (o.w + o.h) * TH + (clase === 'sala' ? 34 : 60), e = Math.min(2.4, (w - 24) / an, (h - 16) / al); g.translate(w / 2 - (o.w - o.h) * TW / 2 * e, h - 8 - (o.w + o.h) * TH * e); g.scale(e, e);
    if (clase === 'sala') {
      const [a, b] = SUELO[t]; for (let x = 0; x < o.w; x++) for (let y = 0; y < o.h; y++) rombo(g, x, y, 1.01, 1.01, (x + y) % 2 ? a : b);
      if (!d.abierta) { for (let x = 0; x < o.w; x++) pega(g, pared('n', 2, d.g), ...iso(x, 0)); for (let y = 0; y < o.h; y++) pega(g, pared('o', 2, d.g), ...iso(0, y)); }
      const L = piezas(o).map(p => ({ k: p.cx + p.cy - (p.plano ? 9 : 0), s: p.s(), x: 0, y: 0 })); for (const [q, u, v, z] of mueblesDe(o).esp) { const [i, j] = iso(u, v); L.push({ k: u + v + z, s: objeto(q), x: i, y: j }); } L.sort((p, q) => p.k - q.k).forEach(p => pega(g, p.s, p.x, p.y));
    } else pega(g, objeto(t), 0, 0);
  }
  function cara(cv, p) { cv.width = 88; cv.height = 104; const g = cv.getContext('2d'), e = p.ach && p.ach.t === 'cardado' ? 1.5 : 2; g.scale(e, e); pega(g, persona({ ...p, dir: 1, esp2: 0 }, false, 0), 44 / e, 98 / e); }
  // Retrato de un achaque para la tarjeta de presentación
  function achaque(cv, t) { cv.width = 260; cv.height = 260; const g = cv.getContext('2d'); g.scale(2.7, 2.7); const p = { id: 3, k: 'r', f: ['cardado', 'frio', 'croqueta', 'refran', 'nietitis'].includes(t) ? 1 : 0, dir: 1, look: { pelo: 'corto', tono: 0, ropa: 1, ayuda: '' }, ach: { t }, pac: ['cardado', 'tension'].includes(t) ? 50 : 90 }; elipse(g, 48, 88, 26, 7, '#0002'); g.save(); g.translate(48, 88); g.scale(1.25, 1.25); const s = persona(p, false, 0); pega(g, s, 0, 0); aura(g, p, 0, 0, 1700, t === 'croqueta' ? 44 : 41); g.restore(); }

  return { TW, TH, iso, inv, rombo, poli, elipse, linea, placa, pega, sprite, tono, caja, suelo, mundo, fijos, persona, aura, marcha, humo, gato, paloma, globo, cuentaCola, mancha, autobus, furgoneta, ambulancia, dentadura, punto, tarta, hoguera, miniatura, cara, achaque, piezas, objeto, pared, VIP, SUELO };
})();
