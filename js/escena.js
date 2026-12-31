/* La escena: cámara, orden de pintado, luces, efectos y plano de obra */
const Escena = (() => {
  'use strict';
  const D = Dibujo, { SALAS, OBJETOS } = Datos, M = Motor;
  const cam = { x: 0, y: 0, z: 1 }, est = { vw: 0, vh: 0, dpr: 1, tope: 3 };
  let cv, g, S = null, capa = null, lista = [], mapaVisto = null, fx = [], temblor = 0, busT = 0, busFin = 1, ant = 0;

  // ---------- Cámara ----------
  const inicia = c => { cv = c; g = c.getContext('2d'); medir(); };
  const medir = () => { est.dpr = Math.min(est.tope, devicePixelRatio || 1); est.vw = innerWidth; est.vh = innerHeight; cv.width = est.vw * est.dpr; cv.height = est.vh * est.dpr; };
  const aMundo = (sx, sy) => [(sx - est.vw / 2) / cam.z + cam.x, (sy - est.vh / 2) / cam.z + cam.y];
  const aCasilla = (sx, sy) => D.inv(...aMundo(sx, sy));
  const aPantalla = (x, y, z = 0) => { const [a, b] = D.iso(x, y, z); return [(a - cam.x) * cam.z + est.vw / 2, (b - cam.y) * cam.z + est.vh / 2]; };
  const ZMIN = .26, ZMAX = 2.6;
  const limita = () => { if (!S) return; const { W, H } = S.def, [ax] = D.iso(0, H), [bx] = D.iso(W, 0), [, by] = D.iso(W, H); cam.x = Math.max(ax, Math.min(bx, cam.x)); cam.y = Math.max(0, Math.min(by, cam.y)); cam.z = Math.max(ZMIN, Math.min(ZMAX, cam.z)); };
  const mirar = (x, y, z) => { [cam.x, cam.y] = D.iso(x, y); if (z) cam.z = z; limita(); };
  const zoomEn = (sx, sy, f) => { const [a, b] = aMundo(sx, sy); cam.z = Math.max(ZMIN, Math.min(ZMAX, cam.z * f)); const [c, d] = aMundo(sx, sy); cam.x += a - c; cam.y += b - d; limita(); };
  const encuadre = () => { const [x, y, w, h] = S.def.ed[0], an = (w + h) * D.TW, z = Math.min(1.25, Math.max(.5, est.vw / an * (est.vw < 700 ? 1.35 : .8))); mirar(x + w / 2, y + h / 2 + (est.vw < 700 ? 1.5 : 0), z); };
  const pon = s => { if (S !== s) { S = s; mapaVisto = null; fx = []; busFin = 1; } };

  // ---------- Dónde y cómo se sienta cada cual ----------
  const DEPIE = { gim: 3, tablao: 7, gafas: 3, croq: 0, siesta: 3, huerto: 0 };
  const luz = D.sprite('luz', -90, -60, 90, 60, c => { c.scale(1, .66); const r = c.createRadialGradient(0, 0, 4, 0, 0, 88); r.addColorStop(0, '#ffd98a'); r.addColorStop(1, '#ffd98a00'); c.fillStyle = r; c.fillRect(-90, -90, 180, 180); });
  const COL = { gasto: '#c2246c', cura: '#0f5a45', mal: '#c2246c', medio: '#8a5a00', diag: '#1f51a5', boom: '#c2246c', amor: '#e2402f' };

  function pinta(t, ui) {
    const dt = Math.min(.05, (t - ant) / 1000 || 0); ant = t; const { vw, vh, dpr } = est;
    if (S.M !== mapaVisto) { capa = D.suelo(S, capa); lista = D.fijos(S); mapaVisto = S.M; }
    const tb = temblor > 0 ? (temblor -= dt, Math.sin(t / 18) * temblor * 9) : 0, z = cam.z * dpr;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = '#e8daac'; g.fillRect(0, 0, vw, vh); g.setTransform(z, 0, 0, z, vw / 2 * dpr - (cam.x + tb) * z, vh / 2 * dpr - (cam.y + tb * .6) * z);
    const m = D.mundo(S); g.drawImage(capa, m.x0, m.y0, m.w, m.h);
    const [x0, y0] = aMundo(0, 0), [x1, y1] = aMundo(vw, vh), fuera = (x, y) => x < x0 - 150 || x > x1 + 150 || y < y0 - 60 || y > y1 + 110, cerca = cam.z > .48, { sel, obra } = ui;
    for (const s of S.mugre) { const [x, y] = D.iso(s.x, s.y); if (!fuera(x, y)) D.pega(g, D.mancha(s.v), x, y); }
    if (sel && sel.k === 'lugar') { const o = M.lugar(S, sel.id); if (o) { g.globalAlpha = .4; D.rombo(g, o.x, o.y, o.w || 1, o.h || 1, '#f0b429'); g.globalAlpha = 1; } }
    if (ui.llevar) for (const o of S.salas) if (ui.llevar.vale(o)) { g.globalAlpha = .3 + .12 * Math.sin(t / 160); D.rombo(g, o.x, o.y, o.w, o.h, '#2aa56f'); g.globalAlpha = 1; }
    if (obra) cuadricula();

    // gente, animales y vehículos
    const V = [], hora = M.hora(S), globos = [], h = (x, y, f, k) => { const [a, b] = D.iso(x, y); if (!fuera(a, b)) V.push({ k: k == null ? x + y : k, f: () => f(a, b) }); };
    for (const p of [...S.res, ...S.vis, ...S.plant, ...S.fam]) if (!(ui.llevar && ui.llevar.id === p.id) && p.est !== 'fuera' && !(p.asc > 0)) h(p.x, p.y, (a, b) => gente(p, a, b, t, cerca, globos, sel), p.x + p.y + (p.est === 'usa' && p.sit ? .3 : 0) + (p.acc === 'duerme' ? .7 : 0));
    if (S.visita) { const v = S.visita; h(v.x, v.y, (a, b) => { D.pega(g, D.persona({ k: 'i', quien: v.quien, dir: v.dir, look: {}, esp2: v.esp2 }, false, v.est === 'anda' ? Math.floor(v.paso) & 3 : 0), a, b); g.strokeStyle = '#f0b429'; g.lineWidth = 2; g.beginPath(); g.ellipse(a, b, 14 + Math.sin(t / 200) * 2, 7 + Math.sin(t / 200), 0, 0, 7); g.stroke(); }); }
    if (S.gato) { const q = S.gato; h(q.x, q.y, (a, b) => D.pega(g, D.gato(q.est === 'anda' ? Math.floor(q.paso) & 3 : 0, q.dir, q.est !== 'anda', q.jersey || 0), a, b)); }
    for (const p of S.palomas) h(p.x, p.y, (a, b) => { const vu = p.vx != null; D.pega(g, D.paloma(vu ? 1 + (Math.floor(t / 90) & 1) : 0, p.dir || 1), a, b - (vu ? 26 : 0)); g.strokeStyle = '#f0b429'; g.lineWidth = 2; g.beginPath(); g.ellipse(a, b, 13, 6.5, 0, 0, 7); g.stroke(); });
    const aro = (a, b, w) => { g.strokeStyle = '#f0b429'; g.lineWidth = 2.5; const q = w + Math.sin(t / 170) * 1.6; g.beginPath(); g.ellipse(a, b, q, q / 2, 0, 0, 7); g.stroke(); };
    for (const d of S.dent) h(d.x, d.y, (a, b) => { aro(a, b, 15); D.pega(g, D.dentadura(Math.floor(t / 130 + d.id) & 1, d.dir || 1), a, b - Math.abs(Math.sin(t / 110 + d.id)) * 7); });
    if (!S.apagon) for (const p of S.puntos) h(p.x, p.y, (a, b) => { aro(a, b, 19); D.pega(g, D.punto(p.t, Math.floor(t / 160 + p.id) & 3), a, b); });
    if (S.tarta) h(S.tarta.x + .5, S.tarta.y + .5, (a, b) => D.pega(g, D.tarta(Math.floor(t / 150) & 1), a, b));
    if (S.hoguera > 0) h(M.parada(S).x + 6, S.def.H - 4.4, (a, b) => D.hoguera(g, a, b, t));
    if (S.ambu > 0) { const e = 9 - S.ambu, px = M.parada(S).x - 4, x = e < 1.6 ? px - Math.pow(1.6 - e, 2) * 6 : e < 6 ? px : px + Math.pow(e - 6, 2) * 3, y = S.def.H - 1.65; h(x, y, (a, b) => { D.pega(g, D.ambulancia(), a, b); if (Math.floor(t / 180) & 1) { g.globalAlpha = .55; D.elipse(g, a + 22, b - 6, 24, 15, '#3a86ff'); g.globalAlpha = 1; } }, x + 2 + S.def.H); }
    // autobús: llega, espera y se va
    const roto = S.reto && S.reto.t === 'excursion', aguarda = roto || S.via.est === 'reune'; if ((S.bus > 4.9 || aguarda) && busFin >= 1) { busT = t; busFin = 0; }
    if (busFin < 1) { let q = (t - busT) / 6500; if (aguarda && q > .5) { q = .5; busT = t - 3250; } busFin = q; if (q < 1) { const e = q < .25 ? 1 - Math.pow(1 - q * 4, 2) : q < .75 ? 1 : 1 + Math.pow((q - .75) * 4, 2) * 1.8, px = M.parada(S).x - 2, bx = -7 + e * (px + 7), y = S.def.H - 1.7; h(bx, y, (a, b) => { D.pega(g, D.autobus(roto), a, b); if (roto) D.humo(g, a + 90, b + 30, t, true); }, bx + 3 + S.def.H); } }
    if (M.conF(S, 'furgo') && M.cuenta(S, 'dia')) { // la furgoneta: aparcada, de ruta o volviendo
      const c = S.cd, bx = M.parada(S).x + 2.4, e = c.T - c.t; let x = bx; if (c.est === 'ruta') { if (e < 1.5) x = bx + e * e * 9; else if (c.t < 1.5) x = bx - c.t * c.t * 11; else x = null; }
      if (x != null) for (let j = 0; j < S.cd.vans; j++) h(x + j * 2.7, S.def.H - 1.65, (a, b) => D.pega(g, D.furgoneta(), a, b), x + j * 2.7 + 2 + S.def.H);
    }
    V.sort((a, b) => a.k - b.k); let i = 0;
    for (const o of lista) { while (i < V.length && V[i].k < o.k) V[i++].f(); if (o.x > x0 - 170 && o.x < x1 + 170 && o.y > y0 - 130 && o.y < y1 + 130) { D.pega(g, o.s, o.x, o.y); if (o.sala && o.sala.cola.length) D.pega(g, D.cuentaCola(o.sala.cola.length), o.x, o.y - 24); } }
    while (i < V.length) V[i++].f();

    // máquinas en marcha, averías y nube de obra
    for (const o of S.salas) {
      const d = SALAS[o.t]; if (!d.serv) continue; const L = M.mueblesDe(o).st;
      L.forEach((s, j) => { const c = M.punto(o, s), [a, b] = D.iso(c.x, c.y); if (fuera(a, b)) return; if (o.rota) return D.humo(g, a, b - 20, t + j * 400, true); if (o.uso > 74) D.humo(g, a + 12, b - 28, t, false); const p = o.occ[j] && M.quien(S, o.occ[j]), e = o.pocc[j] && M.quien(S, o.pocc[j]); if (cerca && p && p.est === 'usa' && e && e.est === 'usa') D.marcha(g, o.t, a, b, t); });
      if (o.rota) { const [a, b] = D.iso(o.x + o.w / 2, o.y + o.h / 2, 58 + Math.sin(t / 200) * 3); D.pega(g, D.globo('obra'), a, b); }
    }
    if (S.coc.olor > 0) for (const o of S.salas) if (o.t === 'cocina' || o.t === 'despensa') { const [a, b] = D.iso(o.x + o.w / 2, o.y + o.h / 2, 26); D.humo(g, a, b, t, false, '#8fae3f'); }
    if (S.asc.rota) for (const o of S.objs) if (o.t === 'ascensor') { const [a, b] = D.iso(o.x + .5, o.y + .5, 56 + Math.sin(t / 200) * 3); D.humo(g, a, b + 40, t, true); D.pega(g, D.globo('obra'), a, b); }
    luces(hora, x0, y0, x1, y1); if (S.hoguera > 0) { const [a, b] = D.iso(M.parada(S).x + 6, S.def.H - 4.4, 16); g.globalCompositeOperation = 'lighter'; g.globalAlpha = .3 + Math.sin(t / 90) * .06; D.pega(g, luz, a, b); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
    if (S.apagon > 0) oscuro(t, x0, y0, x1, y1);
    if (S.fiesta > 0) { farolillos(t); adornos(S.tema, t, x0, y0, x1, y1, M.esNoche(S) || hora > 19.5); }
    if (S.levante > 0) { g.strokeStyle = '#fff9'; g.lineWidth = 1.6 / cam.z; g.beginPath(); for (let j = 0; j < 30; j++) { const a = x0 + ((j * 137 + t * .55) % (x1 - x0 + 200)) - 100, b = y0 + (j * 71 % 100) / 100 * (y1 - y0); g.moveTo(a, b); g.quadraticCurveTo(a + 30, b - 6, a + 64, b + 10); } g.stroke(); }
    if (S.def.tiempo && M.estacion(S) === 'frio') { g.fillStyle = '#ffffffcc'; for (let j = 0; j < 40; j++) { const q = 2 / cam.z, a = x0 + ((j * 97 + Math.sin(t / 900 + j) * 30 + t * .012) % (x1 - x0)), b = y0 + ((j * 53 + t * (.03 + j % 5 * .006)) % (y1 - y0)); g.fillRect(a, b, q, q); } }
    for (const [a, b, q] of globos) D.pega(g, D.globo(q), a, b);
    efectos(dt);
    if (obra) fantasma(obra, t); else guias(t);
  }
  // Flechas en el borde hacia lo que pide un toque y no se ve
  function guias(t) {
    const L = [...S.dent, ...S.puntos, ...S.palomas, ...M.tocables(S), ...S.res.filter(p => p.bos), ...M.enfermos(S)]; if (!L.length) return; const { vw, vh, dpr } = est, x0 = 20, x1 = vw - 20, y0 = 172, y1 = vh - 158, cx = vw / 2, cy = (y0 + y1) / 2, ya = []; if (y1 - y0 < 120) return; g.setTransform(dpr, 0, 0, dpr, 0, 0);
    for (const p of L.slice(0, 24)) { const [a, b] = aPantalla(p.x, p.y, 10); if (a > 0 && a < vw && b > 70 && b < vh - 74) continue; const dx = a - cx, dy = b - cy, q = Math.min(dx ? ((dx > 0 ? x1 : x0) - cx) / dx : 9, dy ? ((dy > 0 ? y1 : y0) - cy) / dy : 9), u = cx + dx * q, v = cy + dy * q; if (ya.some(([m, n]) => Math.hypot(m - u, n - v) < 34)) continue; ya.push([u, v]); if (ya.length > 6) break; g.save(); g.translate(u, v); D.elipse(g, 0, 0, 16, 16, '#f0b429'); g.rotate(Math.atan2(dy, dx)); const k = Math.sin(t / 150) * 2; D.poli(g, [[9 + k, 0], [-4 + k, -8], [-4 + k, 8]], '#142f27'); g.restore(); }
  }

  // Apagón: solo se ve lo que alumbran las linternas de la plantilla y las chispas de los cuadros
  let velo = null; function oscuro(t, x0, y0, x1, y1) {
    velo = velo || document.createElement('canvas'); const w = Math.ceil(est.vw / 3), hh = Math.ceil(est.vh / 3); if (velo.width !== w || velo.height !== hh) { velo.width = w; velo.height = hh; } const q = velo.getContext('2d'); q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, w, hh); q.fillStyle = 'rgba(9,13,38,.84)'; q.fillRect(0, 0, w, hh); q.globalCompositeOperation = 'destination-out';
    const foco = (x, y, r) => { const [a, b] = aPantalla(x, y, 16), k = r * cam.z / 3, u = a / 3, v = b / 3, z = q.createRadialGradient(u, v, 0, u, v, k); z.addColorStop(0, '#000'); z.addColorStop(.5, '#000c'); z.addColorStop(1, '#0000'); q.fillStyle = z; q.fillRect(u - k, v - k, k * 2, k * 2); }; for (const e of S.plant) if (e.est !== 'fuera') foco(e.x, e.y, 78 + Math.sin(t / 300 + e.id) * 5); for (const p of S.puntos) foco(p.x, p.y, 62 + Math.sin(t / 70 + p.id) * 7);
    g.drawImage(velo, x0, y0, x1 - x0, y1 - y0); for (const p of S.puntos) { const [a, b] = D.iso(p.x, p.y); g.strokeStyle = '#f0b429'; g.lineWidth = 2.5; g.beginPath(); g.ellipse(a, b, 20 + Math.sin(t / 170) * 2, 10, 0, 0, 7); g.stroke(); D.pega(g, D.punto(p.t, Math.floor(t / 90 + p.id) & 3), a, b); }
  }
  // Cada fiesta cae del cielo a su manera
  const LLUVIA = { carnaval: ['#e2402f', '#f0b429', '#1f51a5', '#2aa56f', '#c2246c'], reyes: ['#f0b429', '#ffffff'], cumple: ['#f08bb0', '#f0b429', '#7cc6e0'], boda: ['#ffffff', '#f7c5d6', '#f08bb0'], verbena: ['#e2402f', '#1f51a5', '#f0b429'], feria: ['#e2402f', '#ffffff', '#f0b429'], uvas: ['#f0b429', '#ffe28a', '#ffffff'], castanas: ['#c97f1e', '#a9713a'], torrijas: ['#f0c777', '#d99a2b'] };
  function adornos(k, t, x0, y0, x1, y1, noche) {
    const L = LLUVIA[k]; if (L) for (let j = 0; j < 46; j++) { const q = 3.4 / cam.z, a = x0 + ((j * 97 + Math.sin(t / 700 + j) * 40 + t * .01) % (x1 - x0)), b = y0 + ((j * 61 + t * (.04 + j % 5 * .009)) % (y1 - y0)), g2 = Math.abs(Math.sin(t / 260 + j)); g.fillStyle = L[j % L.length]; g.fillRect(a, b, q, q * (.35 + g2)); }
    if (noche && ['uvas', 'verbena', 'feria', 'boda', 'sanjuan'].includes(k)) for (let i = 0; i < 4; i++) { const T = 1900 + i * 230, n = Math.floor((t + i * 700) / T), q = ((t + i * 700) % T) / T, cx = x0 + (x1 - x0) * (.12 + ((n * 37 + i * 29) % 76) / 100), cy = y0 + (y1 - y0) * (.12 + ((n * 23 + i * 17) % 30) / 100), e = 1 / cam.z, c = ['#ff6b5e', '#ffd166', '#7cc6ff', '#9be25d', '#ff8fc7'][(n + i) % 5]; if (q < .3) { g.strokeStyle = '#ffe9a8'; g.lineWidth = 2 * e; g.beginPath(); g.moveTo(cx, cy + (1 - q / .3) * 130 * e); g.lineTo(cx, cy + (1 - q / .3) * 130 * e + 16 * e); g.stroke(); continue; } const f = (q - .3) / .7; g.globalAlpha = 1 - f; for (let j = 0; j < 22; j++) { const an = j / 22 * 6.283, rr = (j % 2 ? 62 : 40) * Math.sqrt(f) * e; D.elipse(g, cx + Math.cos(an) * rr, cy + Math.sin(an) * rr + f * f * 26 * e, 2.4 * e, 2.4 * e, j % 2 ? c : '#fff'); } g.globalAlpha = 1; }
  }

  function gente(p, a, b, t, cerca, globos, sel) {
    const usa = p.est === 'usa' && p.sit, o = usa && M.lugar(S, p.sit), st = p.k === 's'; let sent = false, alz = 0;
    if (o && p.acc === 'duerme') { // en la cama
      const s = M.mueblesDe(o).st[p.si], c = M.punto(o, [s[0], .34]), [x, y] = D.iso(c.x, c.y, 15); g.save(); g.beginPath(); g.rect(x - 14, y - 14, 28, 19); g.clip(); D.pega(g, D.persona({ ...p, dir: 1, esp2: 0, ach: null }, true, 0), x, y + 32); g.restore(); if (cerca) globos.push([x, y - 8, M.conF(S, 'noche') && M.ronca(p) ? 'ronca' : 'duerme']); return;
    }
    if (o && !st) { sent = DEPIE[o.t] == null && o.t !== 'termas' || o.t === 'siesta' || o.t === 'bano'; alz = DEPIE[o.t] || 0; } if (o && st) sent = o.t === 'pers' || o.t === 'aula'; if (st && p.acc === 'descansa' && p.est === 'usa') sent = true;
    const paso = p.est === 'anda' || p.anda ? Math.floor(p.paso) & 3 : p.ach && p.ach.t === 'compas' && !sent ? Math.floor(t / 130) & 3 : 0, tem = p.ach && p.ach.t === 'frio' ? Math.sin(t / 22 + p.id) * .8 : 0, y = b - alz, spr = D.persona(p.noc ? { ...p, disf: 'dormir' } : p, sent, paso);
    if (o && o.t === 'termas' && !st) { g.save(); g.beginPath(); g.rect(a - 24, y - 110, 48, 96); g.clip(); D.pega(g, spr, a, y - 4); g.restore(); } else D.pega(g, spr, a + tem, y);
    if (sel && sel.id === p.id) { g.strokeStyle = '#f0b429'; g.lineWidth = 2.5; g.beginPath(); g.ellipse(a, b, 13, 7, 0, 0, 7); g.stroke(); }
    if (p.sosp) D.humo(g, a + 6, b - 24, t, false, '#8fae3f'); if (p.k === 'f') { const q = p.sosp ? 'bano' : p.tipo === 'hija' && p.acc === 'visita' && p.charla < 2 ? 'pregunta' : p.tipo === 'yerno' && p.pac < 9 ? 'reloj' : ''; if (p.sosp) { g.strokeStyle = '#f0b429'; g.lineWidth = 2.5; g.beginPath(); g.ellipse(a, b, 15, 8, 0, 0, 7); g.stroke(); } if (q && (cerca || p.sosp)) globos.push([a, y - (sent ? 36 : 42), q]); return; }
    const alto = sent ? 34 : 41; if (p.bar > 0 && !st) { globos.push([a, y - alto - 2 + Math.sin(t / 120) * 2, 'bano']); g.strokeStyle = '#8fae3f'; g.lineWidth = 2.5; g.beginPath(); g.ellipse(a, b, 15, 8, 0, 0, 7); g.stroke(); return; } if (st && p.pregunta > 0) { p.pregunta -= .016; globos.push([a, y - 42, 'pregunta']); return; } if (p.bos) { globos.push([a, y - alto - 2 + Math.sin(t / 150) * 2, 'bosteza']); g.strokeStyle = '#f0b429'; g.lineWidth = 2.5; g.beginPath(); g.ellipse(a, b, 15, 8, 0, 0, 7); g.stroke(); return; }
    const r = S.reto, pi = st || !r && !p.noc ? '' : p.noc ? 'luna' : r.t === 'ola' && p.sed ? 'sed' : r.t === 'disfraz' && p.k === 'r' && !p.disf ? 'disfraz' : r.t === 'urgencia' && p.urg ? 'urg' : ''; if (pi) { globos.push([a, y - alto - 2 + Math.sin(t / 130) * 2, pi]); g.strokeStyle = pi === 'urg' ? '#d8283b' : '#f0b429'; g.lineWidth = 2.5; g.beginPath(); g.ellipse(a, b, 15, 8, 0, 0, 7); g.stroke(); return; }
    if (p.ach && !st && cerca && p.acc !== 'servicio') D.aura(g, p, a, y, t, alto);
    let q = ''; if (!st) { if (p.acc === 'viaje') q = 'mochila'; else if (p.falta) q = 'falta'; else if (p.pide && !p.atiende || p.atiende) q = 'cuida'; else if (p.sat < 36 && !p.ach) q = 'enfado'; else if (p.est === 'usa' && p.acc === 'come') q = 'come'; } else if (p.acc === 'viaje') q = 'mochila'; else if (p.acc === 'descansa' && p.est === 'usa') q = 'cafe'; else if (['limpia', 'riega', 'arregla'].includes(p.acc) && p.est === 'usa') q = 'obra';
    if (q && (cerca || q === 'enfado')) globos.push([a - (p.ach && !st ? 14 : 0), y - alto - (p.ach && !st ? -4 : 1), q]);
  }
  function luces(hora, x0, y0, x1, y1) {
    const n = hora < 6 ? .36 : hora < 8 ? .36 * (8 - hora) / 2 : hora > 22 ? .36 : hora > 19 ? .36 * (hora - 19) / 3 : 0; if (n < .01) return;
    g.fillStyle = `rgba(22,34,92,${n})`; g.fillRect(x0, y0, x1 - x0, y1 - y0); g.globalCompositeOperation = 'lighter'; g.globalAlpha = n * .75;
    for (const o of S.objs) if (o.t === 'farola' || o.t === 'mostrador') { const [a, b] = D.iso(o.x + .5, o.y + .5, o.t === 'farola' ? 40 : 10); D.pega(g, luz, a, b); }
    for (const o of S.salas) if (o.t !== 'dorm') { const [a, b] = D.iso(o.x + o.w / 2, o.y + o.h / 2, 10); D.pega(g, luz, a, b); }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  }
  function farolillos(t) { const [x, y, w, h] = S.def.ed[0], C = ['#e2402f', '#f0b429', '#1f51a5', '#2aa56f', '#c2246c']; const tira = (a, b) => { g.strokeStyle = '#33454d99'; g.lineWidth = 1.2; g.beginPath(); for (let i = 0; i <= 48; i++) { const q = i / 48, [u, v] = D.iso(a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q, 67 - Math.sin((q * 4 % 1) * 3.14) * 10); i ? g.lineTo(u, v) : g.moveTo(u, v); } g.stroke(); for (let i = 0; i <= 12; i++) { const q = i / 12, X = a[0] + (b[0] - a[0]) * q, Y = a[1] + (b[1] - a[1]) * q, [u, v] = D.iso(X, Y, 62 - Math.sin((q * 4 % 1) * 3.14) * 10 + Math.sin(t / 300 + i) * 1.5); D.elipse(g, u, v, 5, 6, C[i % 5]); D.elipse(g, u - 1.5, v - 2, 1.5, 1.5, '#ffffff99'); } }; tira([x, y + h], [x + w, y + h]); tira([x + w, y], [x + w, y + h]); tira([x, y + h / 2], [x + w, y + h / 2]); }
  function efectos(dt) {
    for (const e of S.fx.splice(0)) { if (e.c === 'temblor') { temblor = Math.max(temblor, .1); continue; } fx.push({ ...e, v: 0 }); if (e.c === 'boom') temblor = .7; if (['boom', 'cura', 'amor'].includes(e.c)) for (let i = 0; i < (e.c === 'boom' ? 26 : e.c === 'cura' ? 9 : 0); i++) fx.push({ x: e.x, y: e.y, v: 0, p: 1, a: Math.random() * 6.28, s: 20 + Math.random() * (e.c === 'boom' ? 90 : 38), c: e.c === 'boom' ? ['#e2402f', '#f0b429', '#4a4a50'][i % 3] : ['#f0b429', '#2aa56f', '#1f51a5', '#c2246c'][i % 4] }); }
    if (fx.length > 160) fx.splice(0, fx.length - 160); g.textAlign = 'center'; g.lineJoin = 'round';
    for (const e of fx) { e.v += dt; const [a, b] = D.iso(e.x, e.y); if (e.p) { g.globalAlpha = Math.max(0, 1 - e.v / .9); D.elipse(g, a + Math.cos(e.a) * e.s * e.v, b - 24 + Math.sin(e.a) * e.s * e.v * .6 + e.v * e.v * 40 - e.v * 30, 2.6, 2.6, e.c); g.globalAlpha = 1; continue; } if (!e.tx) continue; const q = (e.c === 'boom' ? 30 : e.c === 'amor' ? 17 : 15) / Math.min(1.3, Math.max(.5, cam.z)); g.globalAlpha = Math.min(1, (1.8 - e.v) * 2); g.font = `800 ${q}px 'Baloo 2', 'Trebuchet MS', sans-serif`; g.lineWidth = q * .28; g.strokeStyle = '#fff'; const y = b - 44 - e.v * 26; g.strokeText(e.tx, a, y); g.fillStyle = e.c === 'amor' && e.tx.length > 2 ? '#1f51a5' : COL[e.c] || '#142f27'; g.fillText(e.tx, a, y); g.globalAlpha = 1; }
    fx = fx.filter(e => e.v < (e.p ? .9 : 1.8)); g.textAlign = 'left';
  }

  // ---------- Plano de obra ----------
  function cuadricula() { g.strokeStyle = '#1f51a52b'; g.lineWidth = 1; g.beginPath(); for (const [x, y, w, h] of M.rects(S)) { for (let i = 0; i <= w; i++) { g.moveTo(...D.iso(x + i, y)); g.lineTo(...D.iso(x + i, y + h)); } for (let j = 0; j <= h; j++) { g.moveTo(...D.iso(x, y + j)); g.lineTo(...D.iso(x + w, y + j)); } } g.stroke(); }
  const contorno = (o, c, w) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); [[0, 0], [o.w, 0], [o.w, o.h], [0, o.h]].forEach(([a, b], i) => { const p = D.iso(o.x + a, o.y + b); i ? g.lineTo(...p) : g.moveTo(...p); }); g.closePath(); g.stroke(); };
  const puertaEn = o => { const p = o.c === 'sala' && M.puertaDe(o); return p ? [(p.x + p.fx + 1) / 2, (p.y + p.fy + 1) / 2, p] : null; };
  function fantasma(o, t) {
    const ok = !o.err, sala = o.c === 'sala', c = { ...o, w: o.w || 1, h: o.h || 1 }; g.globalAlpha = .62; D.rombo(g, c.x, c.y, c.w, c.h, ok ? '#2f66bd' : '#d02a5e');
    g.globalAlpha = .3; g.strokeStyle = '#fff'; g.lineWidth = 1; g.beginPath(); for (let i = 1; i < c.w; i++) { g.moveTo(...D.iso(c.x + i, c.y)); g.lineTo(...D.iso(c.x + i, c.y + c.h)); } for (let j = 1; j < c.h; j++) { g.moveTo(...D.iso(c.x, c.y + j)); g.lineTo(...D.iso(c.x + c.w, c.y + j)); } g.stroke(); g.globalAlpha = .92;
    if (sala) { try { const L = D.piezas(c).map(p => ({ k: p.cx + p.cy, s: p.s(), x: c.x, y: c.y })); for (const [q, u, v, z] of M.mueblesDe(c).esp) L.push({ k: u + v + z, s: D.objeto(q), x: c.x + u, y: c.y + v }); L.sort((a, b) => a.k - b.k).forEach(q => D.pega(g, q.s, ...D.iso(q.x, q.y))); } catch (e) { /* tamaño imposible */ } } else D.pega(g, D.objeto(o.t), ...D.iso(o.x, o.y));
    g.globalAlpha = 1; contorno(c, '#fff', 3.5); contorno(c, ok ? '#1f51a5' : '#d02a5e', 1.5);
    const q = puertaEn(o); if (q) { const p = q[2]; D.rombo(g, p.fx + .15, p.fy + .15, .7, .7, '#f0b429'); const [a, b] = D.iso(q[0], q[1], 4), r = Math.min(20, 13 / cam.z); D.elipse(g, a, b, r, r, '#142f27'); D.elipse(g, a, b, r * .82, r * .82, '#f0b429'); g.fillStyle = '#142f27'; g.fillRect(a - r * .3, b - r * .5, r * .6, r); D.elipse(g, a + r * .13, b + r * .05, r * .08, r * .08, '#f0b429'); }
    if (sala) for (const [x, y] of esquinas(o)) { const [a, b] = D.iso(x, y), r = Math.min(15, 9.5 / cam.z) + Math.sin(t / 220); D.elipse(g, a, b, r, r, '#1f51a5'); D.elipse(g, a, b, r * .72, r * .72, '#fff'); }
  }
  const esquinas = o => [[o.x, o.y], [o.x + o.w, o.y], [o.x + o.w, o.y + o.h], [o.x, o.y + o.h]];
  const enMano = (p, sx, sy) => { const { dpr } = est; g.setTransform(dpr * cam.z * 1.25, 0, 0, dpr * cam.z * 1.25, sx * dpr, sy * dpr); D.pega(g, D.persona({ ...p, dir: 1, esp2: 0 }, false, Math.floor(ant / 110) & 3), 0, -14); };

  return { cam, est, inicia, medir, aMundo, aCasilla, aPantalla, mirar, zoomEn, limita, encuadre, pon, pinta, puertaEn, esquinas, enMano };
})();
