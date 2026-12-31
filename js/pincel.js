/* Pincel: formas isométricas con volumen, materiales, contornos y caché de imágenes.
   La luz entra por arriba a la izquierda; las sombras son violáceas, nunca grises. */
const Pincel = (() => {
  'use strict';
  const TW = 32, TH = 16;
  const iso = (x, y, z = 0) => [(x - y) * TW, (x + y) * TH - z];
  const inv = (wx, wy) => [(wx / TW + wy / TH) / 2, (wy / TH - wx / TW) / 2];

  // ---------- Color ----------
  const mr = {}, rgb = c => mr[c] || (mr[c] = c.length < 7 ? [1, 2, 3].map(i => parseInt(c[i] + c[i], 16)) : [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)));
  const memo = {}, u8 = v => Math.max(0, Math.min(255, Math.round(v)));
  const tono = (c, f) => { const k = c + f; if (memo[k]) return memo[k]; if (c[0] !== '#') return c; const [r, g, b] = rgb(c); return memo[k] = f < 1 ? `rgb(${u8(r * f * .985)},${u8(g * f * .97)},${u8(b * Math.min(1, f * 1.07))})` : `rgb(${u8(r + (255 - r) * (f - 1))},${u8(g + (255 - g) * (f - 1))},${u8(b + (250 - b) * (f - 1))})`; };
  const mezcla = (a, b, q) => { const A = rgb(a), B = rgb(b); return '#' + A.map((v, i) => u8(v + (B[i] - v) * q).toString(16).padStart(2, '0')).join(''); };

  // ---------- Formas planas ----------
  const camino = (g, pts) => { g.beginPath(); for (let i = 0; i < pts.length; i++) i ? g.lineTo(pts[i][0], pts[i][1]) : g.moveTo(pts[i][0], pts[i][1]); g.closePath(); };
  const poli = (g, pts, c) => { camino(g, pts); g.fillStyle = c; g.fill(); };
  const rombo = (g, x, y, w, d, c, z = 0) => poli(g, [iso(x, y, z), iso(x + w, y, z), iso(x + w, y + d, z), iso(x, y + d, z)], c);
  const elipse = (g, x, y, a, b, c) => { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fillStyle = c; g.fill(); };
  const placa = (g, x, y, w, h, q, c) => { g.beginPath(); g.roundRect(x, y, w, h, q); g.fillStyle = c; g.fill(); };
  const linea = (g, c, w, ...p) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); p.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.stroke(); };
  const baja = (g, y0, y1, a, b) => { const d = g.createLinearGradient(0, y0, 0, y1); d.addColorStop(0, a); d.addColorStop(1, b); return d; }; // degradado de arriba abajo
  const cruza = (g, x0, x1, ...s) => { const d = g.createLinearGradient(x0, 0, x1, 0); s.forEach(([p, c]) => d.addColorStop(p, c)); return d; };

  // ---------- Cuerpos ----------
  const MADERA = new Set(['#c08a55', '#dcbd90', '#7a4f2c', '#7a5230', '#a87b4d', '#8a5a36']), R2 = Math.SQRT2;
  function veta(g, x, y, z, w, d, h, c) { // vetas de la madera, solo donde se ven
    g.save(); g.strokeStyle = tono(c, .74); g.globalAlpha = .38; g.lineWidth = .55; g.beginPath(); const lar = w >= d, n = Math.min(7, Math.floor((lar ? d : w) / .11));
    for (let i = 1; i < n; i++) { const q = i / n + Math.sin(i * 7.3) * .03; if (lar) { g.moveTo(...iso(x + .03, y + d * q, z + h)); g.lineTo(...iso(x + w - .03, y + d * q, z + h)); } else { g.moveTo(...iso(x + w * q, y + .03, z + h)); g.lineTo(...iso(x + w * q, y + d - .03, z + h)); } }
    if (h > 9) { for (let i = 1, m = Math.floor(w / .16); i < m; i++) { g.moveTo(...iso(x + w * i / m, y + d, z + 1)); g.lineTo(...iso(x + w * i / m, y + d, z + h - 1)); } for (let i = 1, m = Math.floor(d / .16); i < m; i++) { g.moveTo(...iso(x + w, y + d * i / m, z + 1)); g.lineTo(...iso(x + w, y + d * i / m, z + h - 1)); } }
    g.stroke(); g.restore();
  }
  const TIPO = {
    // cilindro
    c(g, x, y, z, w, d, h, c) {
      const r = Math.min(w, d) / 2, a = r * R2 * TW, b = a / 2, [cx, cy] = iso(x + w / 2, y + d / 2, z); g.beginPath(); g.ellipse(cx, cy, a, b, 0, 0, Math.PI); g.lineTo(cx - a, cy - h); g.ellipse(cx, cy - h, a, b, 0, Math.PI, 0, true); g.closePath(); g.fillStyle = cruza(g, cx - a, cx + a, [0, tono(c, .82)], [.3, tono(c, 1.1)], [.55, tono(c, .92)], [1, tono(c, .56)]); g.fill();
      elipse(g, cx, cy - h, a, b, tono(c, 1.12)); if (a > 2.4) { g.strokeStyle = tono(c, .8); g.lineWidth = .5; g.beginPath(); g.ellipse(cx, cy - h, a * .72, b * .72, 0, 0, 7); g.stroke(); }
    },
    // esfera
    e(g, x, y, z, w, d, h, c) { const [cx, cy] = iso(x + w / 2, y + d / 2, z + h / 2), a = w / 2 * R2 * TW * .8, q = g.createRadialGradient(cx - a * .35, cy - h * .2, a * .1, cx, cy, a * 1.15); q.addColorStop(0, tono(c, 1.35)); q.addColorStop(.5, tono(c, 1)); q.addColorStop(1, tono(c, .6)); g.beginPath(); g.ellipse(cx, cy, a, h / 2, 0, 0, 7); g.fillStyle = q; g.fill(); },
    // blando: cojines, colchones, tapicería
    b(g, x, y, z, w, d, h, c) {
      const m = .035, P = [iso(x + m, y + d - m, z), iso(x + w - m, y + d - m, z), iso(x + w - m, y + d - m, z + h), iso(x + m, y + d - m, z + h)], Q = [iso(x + w - m, y + m, z), iso(x + w - m, y + d - m, z), iso(x + w - m, y + d - m, z + h), iso(x + w - m, y + m, z + h)], T = [iso(x + m, y + m, z + h), iso(x + w - m, y + m, z + h), iso(x + w - m, y + d - m, z + h), iso(x + m, y + d - m, z + h)], yt = P[3][1], yb = P[1][1];
      g.lineJoin = 'round'; g.lineWidth = 2.6; [[P, baja(g, yt, yb, tono(c, .95), tono(c, .74))], [Q, baja(g, Q[3][1], yb, tono(c, .8), tono(c, .58))], [T, (() => { const q = g.createLinearGradient(T[0][0], T[0][1], T[2][0], T[2][1]); q.addColorStop(0, tono(c, 1.2)); q.addColorStop(1, tono(c, 1)); return q; })()]].forEach(([p, f]) => { camino(g, p); g.fillStyle = g.strokeStyle = f; g.fill(); g.stroke(); });
      if (w > .3 && d > .3) { g.save(); camino(g, T); g.clip(); const [cx, cy] = iso(x + w * .42, y + d * .42, z + h), q = g.createRadialGradient(cx, cy, 1, cx, cy, Math.max(w, d) * TW * .75); q.addColorStop(0, '#ffffff44'); q.addColorStop(1, '#ffffff00'); g.fillStyle = q; g.fillRect(cx - 60, cy - 40, 120, 80); g.restore(); }
    },
    // follaje de maceta
    f(g, x, y, z, w, d, h, c) { const [cx, cy] = iso(x + w / 2, y + d / 2, z + h * .45); hojas(g, cx, cy, h * .55, c, 15, (x * 7 + y * 3) % 6); },
    // alfombra
    a(g, x, y, z, w, d, h, c) { rombo(g, x, y, w, d, tono(c, .82), z + 1); rombo(g, x + .05, y + .05, w - .1, d - .1, tono(c, 1.05), z + 1); rombo(g, x + .1, y + .1, w - .2, d - .2, tono(c, .9), z + 1); rombo(g, x + .14, y + .14, w - .28, d - .28, tono(c, 1.12), z + 1); const n = Math.max(1, Math.round(Math.max(w, d) / .34)); for (let i = 0; i < n; i++) { const q = (i + .5) / n, u = w >= d ? x + .1 + (w - .2) * q : x + w / 2, v = w >= d ? y + d / 2 : y + .1 + (d - .2) * q, [a, b] = iso(u, v, z + 1); poli(g, [[a - 5, b], [a, b - 2.6], [a + 5, b], [a, b + 2.6]], tono(c, .72)); poli(g, [[a - 2.4, b], [a, b - 1.2], [a + 2.4, b], [a, b + 1.2]], '#fff3d6'); } g.strokeStyle = tono(c, 1.4); g.lineWidth = .7; g.beginPath(); if (w >= d) for (let v = .04; v < d; v += .07) for (const u of [0, w]) { g.moveTo(...iso(x + u, y + v, z + .5)); g.lineTo(...iso(x + u + (u ? .06 : -.06), y + v, z)); } else for (let u = .04; u < w; u += .07) for (const v of [0, d]) { g.moveTo(...iso(x + u, y + v, z + .5)); g.lineTo(...iso(x + u, y + v + (v ? .06 : -.06), z)); } g.stroke(); },
    // disco en el frente: ojos de buey, relojes, mandos
    d(g, x, y, z, w, d, h, c) { const enY = d < w, [a, b] = enY ? iso(x + w / 2, y + d, z + h / 2) : iso(x + w, y + d / 2, z + h / 2), r = (enY ? w : d) / 2 * TW; g.save(); g.transform(1, enY ? .5 : -.5, 0, 1, a, b); elipse(g, 0, 0, r + 1.4, h / 2 + 1.4, '#eef3f5'); elipse(g, 0, 0, r + .5, h / 2 + .5, '#7f8d95'); const q = g.createLinearGradient(-r, -h / 2, r, h / 2); q.addColorStop(0, tono(c, 1.35)); q.addColorStop(.5, c); q.addColorStop(1, tono(c, .55)); g.beginPath(); g.ellipse(0, 0, r - .6, h / 2 - .6, 0, 0, 7); g.fillStyle = q; g.fill(); g.strokeStyle = '#ffffffaa'; g.lineWidth = 1; g.beginPath(); g.ellipse(0, 0, r * .62, h * .31, 0, 3.4, 4.7); g.stroke(); g.restore(); },
    // pantalla encendida
    s(g, x, y, z, w, d, h, c) { cuerpo(g, x, y, z, w, d, h, '#22313a'); const enY = d < w, F = enY ? [iso(x + .03, y + d, z + 1.2), iso(x + w - .03, y + d, z + 1.2), iso(x + w - .03, y + d, z + h - 1.2), iso(x + .03, y + d, z + h - 1.2)] : [iso(x + w, y + .03, z + 1.2), iso(x + w, y + d - .03, z + 1.2), iso(x + w, y + d - .03, z + h - 1.2), iso(x + w, y + .03, z + h - 1.2)]; const q = g.createLinearGradient(F[3][0], F[3][1], F[1][0], F[1][1]); q.addColorStop(0, tono(c, 1.45)); q.addColorStop(.55, c); q.addColorStop(1, tono(c, .78)); poli(g, F, q); g.save(); camino(g, F); g.clip(); g.globalAlpha = .28; const m = F[3][0] + (F[2][0] - F[3][0]) * .3; poli(g, [[m, -300], [m + 7, -300], [m - 5, 300], [m - 12, 300]], '#fff'); g.restore(); },
    // agua
    v(g, x, y, z, w, d, h, c) { const A = iso(x, y, z + h), B = iso(x + w, y + d, z + h), q = g.createLinearGradient(A[0], A[1], B[0], B[1]); q.addColorStop(0, tono(c, 1.4)); q.addColorStop(.6, c); q.addColorStop(1, tono(c, .86)); rombo(g, x, y, w, d, q, z + h); g.strokeStyle = '#ffffff99'; g.lineWidth = .9; g.beginPath(); for (let i = 0; i < 3; i++) { const u = x + w * (.2 + i * .26), v = y + d * (.3 + (i % 2) * .3), [a, b] = iso(u, v, z + h); g.moveTo(a - 5, b); g.quadraticCurveTo(a - 2, b - 1.6, a, b); g.quadraticCurveTo(a + 2, b + 1.6, a + 5, b); } g.stroke(); },
    // pantalla de lámpara
    l(g, x, y, z, w, d, h, c) { const [cx, cy] = iso(x + w / 2, y + d / 2, z), a = w / 2 * R2 * TW; g.beginPath(); g.moveTo(cx - a, cy); g.quadraticCurveTo(cx, cy + a * .55, cx + a, cy); g.lineTo(cx + a * .62, cy - h); g.lineTo(cx - a * .62, cy - h); g.closePath(); g.fillStyle = cruza(g, cx - a, cx + a, [0, tono(c, .95)], [.4, tono(c, 1.6)], [1, tono(c, .8)]); g.fill(); elipse(g, cx, cy - h, a * .62, a * .28, '#fffbe6'); },
    // metal: brillo en banda
    m(g, x, y, z, w, d, h, c) { cuerpo(g, x, y, z, w, d, h, c); g.save(); g.globalAlpha = .4; const k = .22; poli(g, [iso(x + w * k, y + d, z + .6), iso(x + w * (k + .16), y + d, z + .6), iso(x + w * (k + .28), y + d, z + h - .6), iso(x + w * (k + .12), y + d, z + h - .6)], '#fff'); g.restore(); }
  };
  function cuerpo(g, x, y, z, w, d, h, c) {
    const A = iso(x, y + d, z), B = iso(x + w, y + d, z), C = iso(x + w, y, z), fino = h < 3, up = p => [p[0], p[1] - h];
    poli(g, [A, B, up(B), up(A)], fino ? tono(c, .84) : baja(g, A[1] - h, B[1], tono(c, .94), tono(c, .76)));
    poli(g, [C, B, up(B), up(C)], fino ? tono(c, .7) : baja(g, C[1] - h, B[1], tono(c, .78), tono(c, .58)));
    const O = iso(x, y, z + h), T = up(B); let f = tono(c, 1.04); if (w * d > .06) { f = g.createLinearGradient(O[0], O[1], T[0], T[1]); f.addColorStop(0, tono(c, 1.14)); f.addColorStop(1, tono(c, 1)); } rombo(g, x, y, w, d, f, z + h);
    if (w > .09 && d > .05 || w > .05 && d > .09) { g.strokeStyle = '#ffffff70'; g.lineWidth = .7; g.lineJoin = 'round'; g.beginPath(); g.moveTo(...up(A)); g.lineTo(...up(B)); g.lineTo(...up(C)); g.stroke(); if (h > 5) { g.strokeStyle = '#ffffff38'; g.beginPath(); g.moveTo(...up(B)); g.lineTo(...B); g.stroke(); } }
    if (MADERA.has(c) && w * d > .05) veta(g, x, y, z, w, d, h, c);
  }
  function caja(g, x, y, z, w, d, h, c, k) {
    if (!k && Math.abs(w - d) < .012 && w <= .32 && w > .045 && h >= 2) k = 'c'; // lo pequeño y cuadrado es redondo: vasos, botes, patas
    (TIPO[k] || cuerpo)(g, x, y, z, w, d, h, c);
  }
  // Copa de árbol o mata: tres pasadas, de la sombra a la luz
  function hojas(g, x, y, r, c, n, sem) {
    const P = []; for (let i = 0; i < n; i++) { const a = i * 2.4 + sem, q = r * Math.sqrt((i + .3) / n); P.push([x + Math.cos(a) * q, y + Math.sin(a) * q * .82, Math.sin(a) * q, Math.cos(a) * q, i]); }
    for (const [a, b] of P) elipse(g, a + r * .06, b + r * .1, r * .42, r * .38, tono(c, .62)); for (const [a, b, s, , i] of P) elipse(g, a, b, r * .36, r * .32, tono(c, .86 + (i % 3) * .07 - (s > r * .3 ? .12 : 0)));
    for (const [a, b, s, e, i] of P) if (s + e * .7 < r * .15) elipse(g, a - r * .07, b - r * .09, r * .23, r * .19, tono(c, 1.12 + (i % 3) * .08)); for (const [a, b, s, e, i] of P) if (s + e * .7 < -r * .25 && i % 2) elipse(g, a - r * .11, b - r * .14, r * .1, r * .08, tono(c, 1.5));
  }
  // Sombra que deja en el suelo un cuerpo de altura h: añade su huella al trazo abierto
  const SOM = [.021, .0055], huella = (g, x, y, w, d, h, z = 0) => { const a = SOM[0] * (h + z), b = SOM[1] * (h + z), P = [[x, y], [x + w, y], [x + w + a, y + b], [x + w + a, y + d + b], [x + a, y + d + b], [x, y + d]]; P.forEach(([p, q], i) => { const s = iso(p, q); i ? g.lineTo(...s) : g.moveTo(...s); }); g.closePath(); };
  // Orden correcto entre cajas: la que tapa, después
  function ordena(L) {
    const n = L.length, e = 1e-3, sep = (a, b) => b[0] >= a[0] + a[3] - e || b[1] >= a[1] + a[4] - e || b[2] >= a[2] + a[5] - e;
    const antes = (a, b) => { const p = sep(a, b); if (p || sep(b, a)) return p; let m = 0, mv = 9; for (const [i, j, k] of [[0, 3, 1], [1, 4, 1], [2, 5, 34]]) { const o = (Math.min(a[i] + a[j], b[i] + b[j]) - Math.max(a[i], b[i])) / k; if (o < mv) { mv = o; m = i; } } return a[m] + a[m + 3] / 2 <= b[m] + b[m + 3] / 2; }; // si se cruzan, manda el eje en el que menos se pisan
    const ent = L.map(() => 0), sal = L.map(() => []);
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const p = antes(L[i], L[j]), q = antes(L[j], L[i]); if (p && !q) { sal[i].push(j); ent[j]++; } else if (q && !p) { sal[j].push(i); ent[i]++; } }
    const pr = b => b[0] + b[1] + (b[3] + b[4]) / 2 + b[2] * .02, R = [], hecho = L.map(() => 0); while (R.length < n) { let m = -1; for (let i = 0; i < n; i++) if (!hecho[i] && ent[i] <= 0 && (m < 0 || pr(L[i]) < pr(L[m]))) m = i; if (m < 0) for (let i = 0; i < n; i++) if (!hecho[i] && (m < 0 || pr(L[i]) < pr(L[m]))) m = i; hecho[m] = 1; R.push(L[m]); for (const j of sal[m]) ent[j]--; } return R;
  }

  // ---------- Caché de imágenes ----------
  const SS = Math.min(3, Math.max(2, Math.ceil(typeof devicePixelRatio === 'number' ? devicePixelRatio : 2)));
  let uso = 0; const cache = new Map(), lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
  // Contorno: la silueta en oscuro, asomando alrededor
  function contorno(c, col, r) { const t = lienzo(c.width, c.height), g = t.getContext('2d'); g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, t.width, t.height); const o = lienzo(c.width, c.height), q = o.getContext('2d'); for (let i = 0; i < 8; i++) q.drawImage(t, Math.cos(i * .7854) * r, Math.sin(i * .7854) * r); q.drawImage(c, 0, 0); return o; }
  function sprite(k, x0, y0, x1, y1, f, e = SS, fin) {
    let s = cache.get(k); if (s) { s.u = ++uso; return s; }
    if (cache.size > 1300) [...cache].sort((a, b) => a[1].u - b[1].u).slice(0, 400).forEach(([q]) => cache.delete(q)); // fuera lo que lleva más tiempo sin verse
    let c = lienzo((x1 - x0) * e, (y1 - y0) * e); const g = c.getContext('2d'); g.scale(e, e); g.translate(-x0, -y0); f(g);
    if (fin) c = fin(c, e, x0, y0); if (c.c) { x0 = c.x0; y0 = c.y0; c = c.c; } s = { c, x0, y0, w: c.width / e, h: c.height / e, u: ++uso }; cache.set(k, s); return s;
  }
  // Quita el margen vacío: menos superficie que pintar en cada fotograma
  function recorta(c, e, x0, y0) { const g = c.getContext('2d'), W = c.width, H = c.height, d = g.getImageData(0, 0, W, H).data; let a = W, b = H, m = -1, n = -1; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 2) { if (x < a) a = x; if (x > m) m = x; if (y < b) b = y; if (y > n) n = y; } if (m < 0) return null; const o = lienzo(m - a + 1, n - b + 1); o.getContext('2d').drawImage(c, -a, -b); return { c: o, x0: x0 + a / e, y0: y0 + b / e }; }
  const pega = (g, s, x, y) => g.drawImage(s.c, x + s.x0, y + s.y0, s.w, s.h);
  const borde = (col, r) => (c, e) => contorno(c, col, r * e);

  return { TW, TH, iso, inv, rgb, tono, mezcla, camino, poli, rombo, elipse, placa, linea, baja, cruza, caja, hojas, huella, ordena, sprite, pega, borde, contorno, recorta, lienzo, MADERA };
})();
