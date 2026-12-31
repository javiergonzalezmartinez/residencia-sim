/* La escena: cámara, orden de pintado, luces, efectos y plano de obra */
const Escena = (() => {
  'use strict';
  const D = Dibujo, T = Terreno, { SALAS, OBJETOS } = Datos, M = Motor;
  const cam = { x: 0, y: 0, z: 1 }, est = { vw: 0, vh: 0, dpr: 1, tope: 3 };
  let cv, g, S = null, lista = [], mapaVisto = null, fx = [], temblor = 0, busT = 0, busFin = 1, ant = 0, cl = { lluvia: 0, mojado: 0, viento: 0, arco: 0 }, charcos = null;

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
  const pon = s => { if (S !== s) { S = s; mapaVisto = null; T.limpia(); fx = []; busFin = 1; } };

  // ---------- Dónde y cómo se sienta cada cual ----------
  const DEPIE = { gim: 3, tablao: 7, gafas: 3, croq: 0, siesta: 3, huerto: 0 };
  const COL = { gasto: '#c2246c', cura: '#0f5a45', mal: '#c2246c', medio: '#8a5a00', diag: '#1f51a5', boom: '#c2246c', amor: '#e2402f' };

  function pinta(t, ui) {
    const dt = Math.min(.05, (t - ant) / 1000 || 0); ant = t; const { vw, vh, dpr } = est;
    if (S.M !== mapaVisto) { lista = D.fijos(S); mapaVisto = S.M; charcos = null; }
    const tb = temblor > 0 ? (temblor -= dt, Math.sin(t / 18) * temblor * 9) : 0, z = cam.z * dpr;
    g.setTransform(z, 0, 0, z, vw / 2 * dpr - (cam.x + tb) * z, vh / 2 * dpr - (cam.y + tb * .6) * z);
    const [x0, y0] = aMundo(0, 0), [x1, y1] = aMundo(vw, vh), fuera = (x, y) => x < x0 - 150 || x > x1 + 150 || y < y0 - 60 || y > y1 + 110, cerca = cam.z > .48, { sel, obra } = ui; T.pinta(S, g, x0 - 12, y0 - 12, x1 + 12, y1 + 12, cam.z, dpr); for (const [q, a, b, r] of T.arboles()) mece(T.arbolito(q, r), a, b, b, t, 1);
    const hor = M.hora(S); cl = M.clima(S); destellos(t, x0, y0, x1, y1); moja(t, x0, y0, x1, y1); solPorVentanas(hor, x0, y0, x1, y1);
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
    coches(t, h);
    V.sort((a, b) => a.k - b.k); let i = 0;
    for (const o of lista) { while (i < V.length && V[i].k < o.k) V[i++].f(); const os = o.s; if (o.x + os.x0 < x1 && o.x + os.x0 + os.w > x0 && o.y + os.y0 < y1 + 40 && o.y + os.y0 + os.h > y0) { if (o.sala) { if (cam.z > .5 || o.sala.cola.length > 3) { const q = Math.max(1, Math.min(1.7, .78 / cam.z)); g.drawImage(o.s.c, o.x + o.s.x0 * q, o.y + o.s.y0 * q, o.s.w * q, o.s.h * q); } } else if (o.v) mece(o.s, o.x, o.y, o.y + 17, t, o.v); else D.pega(g, o.s, o.x, o.y); if (o.sala && o.sala.cola.length) D.pega(g, D.cuentaCola(o.sala.cola.length), o.x, o.y - 24); } }
    while (i < V.length) V[i++].f();

    // máquinas en marcha, averías y nube de obra
    for (const o of S.salas) {
      const d = SALAS[o.t]; if (!d.serv) continue; const L = M.mueblesDe(o).st;
      L.forEach((s, j) => { const c = M.punto(o, s), [a, b] = D.iso(c.x, c.y); if (fuera(a, b)) return; if (o.rota) return D.humo(g, a, b - 20, t + j * 400, true); if (o.uso > 74) D.humo(g, a + 12, b - 28, t, false); const p = o.occ[j] && M.quien(S, o.occ[j]), e = o.pocc[j] && M.quien(S, o.pocc[j]); if (cerca && p && p.est === 'usa' && e && e.est === 'usa') D.marcha(g, o.t, a, b, t); });
      if (o.rota) { const [a, b] = D.iso(o.x + o.w / 2, o.y + o.h / 2, 58 + Math.sin(t / 200) * 3); D.pega(g, D.globo('obra'), a, b); }
    }
    if (cerca) for (const o of S.salas) { const f = M.mueblesDe(o).fx; if (f.length) for (const q of f) { const c = M.punto(o, [q[1], q[2]]), [a, b] = D.iso(c.x, c.y, q[3]); if (!fuera(a, b)) ambiente(q[0], o, a, b, t); } }
    if (S.coc.olor > 0) for (const o of S.salas) if (o.t === 'cocina' || o.t === 'despensa') { const [a, b] = D.iso(o.x + o.w / 2, o.y + o.h / 2, 26); D.humo(g, a, b, t, false, '#8fae3f'); }
    if (S.asc.rota) for (const o of S.objs) if (o.t === 'ascensor') { const [a, b] = D.iso(o.x + .5, o.y + .5, 56 + Math.sin(t / 200) * 3); D.humo(g, a, b + 40, t, true); D.pega(g, D.globo('obra'), a, b); }
    iluminar(t, hora, x0, y0, x1, y1); llueve(t, x0, y0, x1, y1); cielo(t, hora, x0, y0, x1, y1);
    if (S.fiesta > 0) { farolillos(t); adornos(S.tema, t, x0, y0, x1, y1, M.esNoche(S) || hora > 19.5); }
    if (S.levante > 0) { g.strokeStyle = '#fff9'; g.lineWidth = 1.6 / cam.z; g.beginPath(); for (let j = 0; j < 30; j++) { const a = x0 + ((j * 137 + t * .55) % (x1 - x0 + 200)) - 100, b = y0 + (j * 71 % 100) / 100 * (y1 - y0); g.moveTo(a, b); g.quadraticCurveTo(a + 30, b - 6, a + 64, b + 10); } g.stroke(); }
    for (const [a, b, q] of globos) D.pega(g, D.globo(q), a, b);
    efectos(dt);
    if (obra) fantasma(obra, t); else guias(t);
  }
  // Flechas en el borde hacia lo que pide un toque y no se ve
  function guias(t) {
    const L = [...S.dent, ...S.puntos, ...S.palomas, ...M.tocables(S), ...S.res.filter(p => p.bos), ...M.enfermos(S)]; if (!L.length) return; const { vw, vh, dpr } = est, x0 = 20, x1 = vw - 20, y0 = 172, y1 = vh - 158, cx = vw / 2, cy = (y0 + y1) / 2, ya = []; if (y1 - y0 < 120) return; g.setTransform(dpr, 0, 0, dpr, 0, 0);
    for (const p of L.slice(0, 24)) { const [a, b] = aPantalla(p.x, p.y, 10); if (a > 0 && a < vw && b > 70 && b < vh - 74) continue; const dx = a - cx, dy = b - cy, q = Math.min(dx ? ((dx > 0 ? x1 : x0) - cx) / dx : 9, dy ? ((dy > 0 ? y1 : y0) - cy) / dy : 9), u = cx + dx * q, v = cy + dy * q; if (ya.some(([m, n]) => Math.hypot(m - u, n - v) < 34)) continue; ya.push([u, v]); if (ya.length > 6) break; g.save(); g.translate(u, v); D.elipse(g, 0, 0, 16, 16, '#f0b429'); g.rotate(Math.atan2(dy, dx)); const k = Math.sin(t / 150) * 2; D.poli(g, [[9 + k, 0], [-4 + k, -8], [-4 + k, 8]], '#142f27'); g.restore(); }
  }

  // Cada fiesta cae del cielo a su manera
  const LLUVIA = { carnaval: ['#e2402f', '#f0b429', '#1f51a5', '#2aa56f', '#c2246c'], reyes: ['#f0b429', '#ffffff'], cumple: ['#f08bb0', '#f0b429', '#7cc6e0'], boda: ['#ffffff', '#f7c5d6', '#f08bb0'], verbena: ['#e2402f', '#1f51a5', '#f0b429'], feria: ['#e2402f', '#ffffff', '#f0b429'], uvas: ['#f0b429', '#ffe28a', '#ffffff'], castanas: ['#c97f1e', '#a9713a'], torrijas: ['#f0c777', '#d99a2b'] };
  function adornos(k, t, x0, y0, x1, y1, noche) {
    const L = LLUVIA[k]; if (L) for (let j = 0; j < 46; j++) { const q = 3.4 / cam.z, a = x0 + ((j * 97 + Math.sin(t / 700 + j) * 40 + t * .01) % (x1 - x0)), b = y0 + ((j * 61 + t * (.04 + j % 5 * .009)) % (y1 - y0)), g2 = Math.abs(Math.sin(t / 260 + j)); g.fillStyle = L[j % L.length]; g.fillRect(a, b, q, q * (.35 + g2)); }
    if (noche && ['uvas', 'verbena', 'feria', 'boda', 'sanjuan'].includes(k)) for (let i = 0; i < 4; i++) { const T = 1900 + i * 230, n = Math.floor((t + i * 700) / T), q = ((t + i * 700) % T) / T, cx = x0 + (x1 - x0) * (.12 + ((n * 37 + i * 29) % 76) / 100), cy = y0 + (y1 - y0) * (.12 + ((n * 23 + i * 17) % 30) / 100), e = 1 / cam.z, c = ['#ff6b5e', '#ffd166', '#7cc6ff', '#9be25d', '#ff8fc7'][(n + i) % 5]; if (q < .3) { g.strokeStyle = '#ffe9a8'; g.lineWidth = 2 * e; g.beginPath(); g.moveTo(cx, cy + (1 - q / .3) * 130 * e); g.lineTo(cx, cy + (1 - q / .3) * 130 * e + 16 * e); g.stroke(); continue; } const f = (q - .3) / .7; g.globalAlpha = 1 - f; for (let j = 0; j < 22; j++) { const an = j / 22 * 6.283, rr = (j % 2 ? 62 : 40) * Math.sqrt(f) * e; D.elipse(g, cx + Math.cos(an) * rr, cy + Math.sin(an) * rr + f * f * 26 * e, 2.4 * e, 2.4 * e, j % 2 ? c : '#fff'); } g.globalAlpha = 1; }
  }

  // ---------- Qué hace cada cual con las manos: [gesto, milisegundos por postura, cara] ----------
  const EN_PUESTO = { cocina: ['remueve', 'sarten', 'pica'], croq: ['sarten'], cafeteria: ['taza', 'remueve'], consulta: ['escribe', 'habla'], camilla: ['ficha', 'habla'], siesta: ['atiende'], gim: ['gimnasia'], pelu: ['peina'], termas: ['atiende'], tablao: ['guitarra'], nietos: ['escribe'], gafas: ['escribe'], radio: ['habla'], refran: ['habla'], taller: ['golpea'], podo: ['golpea'], dental: ['atiende'], oido: ['escribe'], novela: ['habla'], lana: ['teje'], movil: ['escribe'] };
  const DE_TALLER = { gimnasia: ['gimnasia', 'gimnasia'], manual: ['teje', 'teje'], cocina: ['remueve', 'amasa'], huerto: ['azada', 'azada'], musica: ['guitarra', 'palmas'], batallas: ['habla', 'rie'] }; // quien lo lleva y quien mira
  const OCIO = { salon: ['ficha', 'rie', 'palmas', 'habla', 'taza'], domino: ['ficha'], biblioteca: ['lee'], cine: ['palomitas'], cafeteria: ['taza', 'habla', 'rie'], patio: ['abanica', 'habla', 'lee'], huerto: ['azada'] }, VEL = { barre: 170, riega: 190, golpea: 120, remueve: 170, sarten: 190, pica: 130, taza: 720, come: 460, lee: 900, ficha: 620, palomitas: 380, abanica: 130, teje: 230, guitarra: 120, palmas: 170, saluda: 150, rie: 130, baila: 210, gimnasia: 380, escribe: 260, cruza: 900, habla: 330, azada: 260, atiende: 420, peina: 170, amasa: 240, bosteza: 900, rasca: 170 }, CARA = { rie: 'rie', habla: 'habla', baila: 'rie', palmas: 'rie', bosteza: 'cierra', guitarra: 'cierra' };
  function gestoDe(p, o, t) {
    if (p.viaje && p.est === 'usa') return ''; const st = p.k === 's', usa = p.est === 'usa', de = L => L && L[p.id % L.length];
    if (p.est === 'anda' || p.anda) return ''; if (p.ach && ['compas', 'croqueta', 'ganchillo', 'nietitis', 'refran', 'buenosdias'].includes(p.ach.t)) return '';
    if (st) { if (!usa) return ronda(p, t, ['rasca', 'saluda']); const q = { limpia: 'barre', riega: 'riega', arregla: 'golpea', ascensor: 'golpea', cuida: 'atiende', descansa: 'taza', estudia: 'escribe' }[p.acc]; if (q) return q; if (p.acc !== 'puesto' || !o) return ''; if (o.t === 'dia') { const b = M.conF(S, 'furgo') ? M.bloque(S) : -1; return b >= 0 && DE_TALLER[S.cd.tal[b]] ? DE_TALLER[S.cd.tal[b]][0] : 'habla'; } return de(EN_PUESTO[o.t]) || ''; }
    if (p.k === 'f') return usa && p.acc === 'visita' ? (Math.floor(t / 4200 + p.id) % 3 ? 'habla' : 'rie') : p.tipo === 'nieto' && usa ? 'saluda' : ''; if (p.pide && p.atiende) return '';
    if (usa && p.acc === 'baila') return p.look && p.look.ayuda ? '' : 'baila'; if (usa && o) { if (p.acc === 'come') return 'come'; if (p.acc === 'visita') return Math.floor(t / 3700 + p.id) % 3 ? 'habla' : 'rie'; if (p.acc === 'taller') { const b = M.bloque(S); return b >= 0 && DE_TALLER[S.cd.tal[b]] ? DE_TALLER[S.cd.tal[b]][1] : ''; } if (p.acc === 'ocio') { const L = OCIO[o.t]; return L ? L[(p.id + Math.floor(t / 9000 + p.id * .3)) % L.length] : ''; } if (p.acc === 'espera') return p.id % 2 ? 'abanica' : 'lee'; if (p.acc === 'estar') return de(['lee', 'taza', 'teje']); return ''; }
    if (p.look && p.look.ayuda) return ''; if (S.fiesta > 0 && !p.ach) return 'baila'; if (p.est === 'cola') return p.pac < 45 ? 'cruza' : ronda(p, t, ['bosteza', 'rasca', 'habla']); return p.sat < 38 ? 'cruza' : ronda(p, t, p.sat > 66 ? ['rie', 'saluda', 'palmas'] : ['rasca', 'bosteza']);
  }
  const ronda = (p, t, L) => { const c = t / 1000 + p.id * 3.71, n = Math.floor(c / 11); return c % 11 < 2.6 ? L[(n + p.id) % L.length] : ''; }; // de vez en cuando
  const fuera = p => { const T0 = S.M, x = p.x | 0, y = p.y | 0; return x < 0 || y < 0 || x >= T0.W || y >= T0.H || !T0.den[T0.N(x, y)]; };

  function gente(p, a, b, t, cerca, globos, sel) {
    const usa = p.est === 'usa' && p.sit, o = usa && M.lugar(S, p.sit), st = p.k === 's'; let sent = false, alz = 0;
    if (o && p.acc === 'duerme') { // en la cama
      const s = M.mueblesDe(o).st[p.si], c = M.punto(o, [s[0], .34]), [x, y] = D.iso(c.x, c.y, 15); g.save(); g.beginPath(); g.rect(x - 14, y - 14, 28, 19); g.clip(); D.pega(g, D.persona({ ...p, dir: 1, esp2: 0, ach: null }, true, 0), x, y + 32); g.restore(); if (cerca) globos.push([x, y - 8, M.conF(S, 'noche') && M.ronca(p) ? 'ronca' : 'duerme']); return;
    }
    if (o && !st) { sent = DEPIE[o.t] == null && o.t !== 'termas' || o.t === 'siesta' || o.t === 'bano'; alz = DEPIE[o.t] || 0; } if (o && st) sent = o.t === 'pers' || o.t === 'aula'; if (st && p.acc === 'descansa' && p.est === 'usa') sent = true;
    const paso = p.est === 'anda' || p.anda ? Math.floor(p.paso) & 3 : p.ach && p.ach.t === 'compas' && !sent ? Math.floor(t / 130) & 3 : 0, tem = p.ach && p.ach.t === 'frio' ? Math.sin(t / 22 + p.id) * .8 : 0, y = b - alz, ges = cerca && !p.noc ? gestoDe(p, o, t) : '', gf = ges ? Math.floor(t / VEL[ges] + p.id) & 3 : 0, spr = D.persona(p.noc ? { ...p, disf: 'dormir' } : ges ? { ...p, ges, gf, cara: CARA[ges] || '' } : p, sent, paso);
    if (o && o.t === 'termas' && !st) { g.save(); g.beginPath(); g.rect(a - 24, y - 110, 48, 96); g.clip(); D.pega(g, spr, a, y - 4); g.restore(); } else { const an = p.est === 'anda' || p.anda, f = t / 1000 * 9 + p.id; g.save(); g.translate(a + tem, y - (an ? Math.abs(Math.sin(f)) * 1.5 : 0)); if (an) g.rotate(Math.sin(f) * .045); else if (ges === 'rie') g.translate(0, Math.abs(Math.sin(t / 95 + p.id)) * -1.300); else if (ges === 'baila' || p.est === 'usa' && p.acc === 'baila') { g.translate(Math.sin(t / 420 + p.id) * 3, Math.abs(Math.sin(t / 210 + p.id)) * -2.400); g.rotate(Math.sin(t / 420 + p.id) * .07); } else g.scale(1, 1 + Math.sin(t / 620 + p.id * 1.7) * .012); D.pega(g, spr, 0, 0); g.restore(); }
    if (ges) chispa(ges, p, a, y, t, gf); if (cl.lluvia > .12 && !sent && fuera(p)) D.pega(g, D.paraguas(p.id % 5, cl.viento > .75 && p.id % 4 === 0 ? 1 : 0), a + (p.dir < 0 ? -6 : 6), y - 12);
    if (sel && sel.id === p.id) { g.strokeStyle = '#f0b429'; g.lineWidth = 2.5; g.beginPath(); g.ellipse(a, b, 13, 7, 0, 0, 7); g.stroke(); }
    if (p.sosp) D.humo(g, a + 6, b - 24, t, false, '#8fae3f'); if (p.k === 'f') { const q = p.sosp ? 'bano' : p.tipo === 'hija' && p.acc === 'visita' && p.charla < 2 ? 'pregunta' : p.tipo === 'yerno' && p.pac < 9 ? 'reloj' : ''; if (p.sosp) { g.strokeStyle = '#f0b429'; g.lineWidth = 2.5; g.beginPath(); g.ellipse(a, b, 15, 8, 0, 0, 7); g.stroke(); } if (q && (cerca || p.sosp)) globos.push([a, y - (sent ? 36 : 42), q]); return; }
    const alto = sent ? 34 : 41; if (p.bar > 0 && !st) { globos.push([a, y - alto - 2 + Math.sin(t / 120) * 2, 'bano']); g.strokeStyle = '#8fae3f'; g.lineWidth = 2.5; g.beginPath(); g.ellipse(a, b, 15, 8, 0, 0, 7); g.stroke(); return; } if (st && p.pregunta > 0) { p.pregunta -= .016; globos.push([a, y - 42, 'pregunta']); return; } if (p.bos) { globos.push([a, y - alto - 2 + Math.sin(t / 150) * 2, 'bosteza']); g.strokeStyle = '#f0b429'; g.lineWidth = 2.5; g.beginPath(); g.ellipse(a, b, 15, 8, 0, 0, 7); g.stroke(); return; }
    const r = S.reto, pi = st || !r && !p.noc ? '' : p.noc ? 'luna' : r.t === 'ola' && p.sed ? 'sed' : r.t === 'disfraz' && p.k === 'r' && !p.disf ? 'disfraz' : r.t === 'urgencia' && p.urg ? 'urg' : ''; if (pi) { globos.push([a, y - alto - 2 + Math.sin(t / 130) * 2, pi]); g.strokeStyle = pi === 'urg' ? '#d8283b' : '#f0b429'; g.lineWidth = 2.5; g.beginPath(); g.ellipse(a, b, 15, 8, 0, 0, 7); g.stroke(); return; }
    if (p.ach && !st && cerca && p.acc !== 'servicio') D.aura(g, p, a, y, t, alto);
    let q = ''; if (!st) { if (p.acc === 'viaje') q = 'mochila'; else if (p.falta) q = 'falta'; else if (p.pide && !p.atiende || p.atiende) q = 'cuida'; else if (p.sat < 36 && !p.ach) q = 'enfado'; else if (p.est === 'usa' && p.acc === 'come') q = 'come'; } else if (p.acc === 'viaje') q = 'mochila'; else if (p.acc === 'descansa' && p.est === 'usa') q = 'cafe'; else if (['limpia', 'riega', 'arregla'].includes(p.acc) && p.est === 'usa') q = 'obra';
    if (q && (cerca || q === 'enfado')) globos.push([a - (p.ach && !st ? 14 : 0), y - alto - (p.ach && !st ? -4 : 1), q]);
  }
  // ---------- Luz: cada hora tiene la suya ----------
  const HORAS = [[0, 78, 92, 168], [5.4, 78, 92, 168], [6.8, 226, 178, 190], [8.4, 255, 240, 220], [10.4, 255, 255, 255], [16.8, 255, 255, 255], [18.6, 255, 228, 186], [20, 248, 190, 160], [21.2, 166, 134, 190], [22.4, 78, 92, 168], [24, 78, 92, 168]];
  const tinte = h => { let i = 0; while (i < HORAS.length - 2 && HORAS[i + 1][0] < h) i++; const a = HORAS[i], b = HORAS[i + 1], q = (h - a[0]) / (b[0] - a[0] || 1); return [1, 2, 3].map(k => a[k] + (b[k] - a[k]) * q); }, nocheDe = h => h < 5.5 ? 1 : h < 8 ? (8 - h) / 2.5 : h < 18.6 ? 0 : h < 21.6 ? (h - 18.6) / 3 : 1;
  const foco = D.sprite('foco', -64, -64, 64, 64, c => { const r = c.createRadialGradient(0, 0, 0, 0, 0, 64); [[0, 1], [.25, .74], [.5, .36], [.75, .1], [1, 0]].forEach(([p, a]) => r.addColorStop(p, `rgba(255,214,140,${a})`)); c.fillStyle = r; c.fillRect(-64, -64, 128, 128); }, 1);
  let velo = null;
  // Mapa de luces: se pinta en pequeño y se multiplica sobre la escena
  function iluminar(t, hora, x0, y0, x1, y1) {
    const apa = S.apagon > 0, k = cl.lluvia, n = apa ? 1 : Math.max(nocheDe(hora), k * .4), am = apa ? [26, 30, 66] : tinte(hora).map((v, i) => v * (1 - k * [.34, .27, .15][i])); if (!apa && am[0] > 253 && am[2] > 250) return; g.globalCompositeOperation = 'multiply';
    if (n < .04 && !apa) { g.fillStyle = `rgb(${am.map(Math.round).join()})`; g.fillRect(x0, y0, x1 - x0, y1 - y0); g.globalCompositeOperation = 'source-over'; return; } g.globalCompositeOperation = 'source-over';
    const E = 4, w = Math.ceil(est.vw / E), hh = Math.ceil(est.vh / E); velo = velo || document.createElement('canvas'); if (velo.width !== w || velo.height !== hh) { velo.width = w; velo.height = hh; } const q = velo.getContext('2d'), z = cam.z / E; q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'source-over'; q.globalAlpha = 1; q.fillStyle = `rgb(${am.map(Math.round).join()})`; q.fillRect(0, 0, w, hh); q.setTransform(z, 0, 0, z, w / 2 - cam.x * z, hh / 2 - cam.y * z); q.globalCompositeOperation = 'lighter';
    const luz = (a, b, r, k = 1) => { q.globalAlpha = k; q.drawImage(foco.c, a - r, b - r * .72, r * 2, r * 1.44); }, enc = (o, k) => { if (k < .03) return; const P = [D.iso(o.x, o.y + o.h), D.iso(o.x, o.y + o.h, 27), D.iso(o.x, o.y, 28), D.iso(o.x + o.w, o.y, 27), D.iso(o.x + o.w, o.y), D.iso(o.x + o.w, o.y + o.h)]; if (P[1][0] > x1 || P[3][0] < x0 || P[2][1] > y1 || P[5][1] < y0) return; q.globalAlpha = k; q.beginPath(); P.forEach((p, i) => i ? q.lineTo(...p) : q.moveTo(...p)); q.closePath(); q.fill(); };
    if (apa) { for (const e of S.plant) if (e.est !== 'fuera') { const [a, b] = D.iso(e.x, e.y, 14); luz(a, b, 92 + Math.sin(t / 300 + e.id) * 5); luz(a, b, 50, .7); } for (const p of S.puntos) { const [a, b] = D.iso(p.x, p.y, 14); luz(a, b, 80 + Math.sin(t / 70 + p.id) * 9); } }
    else {
      const tarde = hora > 12 ? hora : hora + 24; q.fillStyle = `rgb(${[255 - am[0], 236 - am[1], 212 - am[2]].map(v => Math.max(0, Math.round(v))).join()})`; for (const [x, y, w, h] of M.rects(S)) enc({ x, y, w, h }, tarde < 23.4 ? .5 : .26);
      for (const o of S.salas) { if (SALAS[o.t].fuera) continue; const hay = o.occ.some(x => x) || o.pocc.some(x => x), ap = 21.3 + (o.id * 7 % 10) / 7; enc(o, o.t === 'dorm' ? tarde < ap ? .5 : 0 : hay ? .62 : tarde < 23 ? .45 : .1); }
      for (const o of S.objs) if (o.t === 'farola') { const [a, b] = D.iso(o.x + .5, o.y + .5, 4); luz(a, b, 125, n); luz(a, b - 26, 40, n); } else if (o.t === 'mostrador') { const [a, b] = D.iso(o.x + .5, o.y + .5, 14); luz(a, b, 90, n * .8); }
      const pa = M.parada(S), [a, b] = D.iso(pa.x + 1.6, S.def.H - 2.7, 20); luz(a, b, 70, n * .7); if (S.hoguera > 0) { const [a, b] = D.iso(M.parada(S).x + 6, S.def.H - 4.4, 14), k = 1 + Math.sin(t / 90) * .06; luz(a, b, 210 * k, 1); luz(a, b, 110 * k, 1); } if (S.ambu > 0 && Math.floor(t / 180) & 1) { const [a, b] = D.iso(pa.x - 3, S.def.H - 1.2, 20); luz(a, b, 90, .8); }
      for (const [a, b, r] of autos) luz(a, b, r, n);
    }
    q.globalAlpha = 1; g.globalCompositeOperation = 'multiply'; g.imageSmoothingEnabled = true; g.drawImage(velo, x0, y0, x1 - x0, y1 - y0);
    if (!apa && n > .2) { g.globalCompositeOperation = 'lighter'; for (const o of S.objs) if (o.t === 'farola') { const [a, b] = D.iso(o.x + .5, o.y + .5, 30); g.globalAlpha = n * .5; g.drawImage(foco.c, a - 26, b - 26, 52, 52); } g.globalAlpha = 1; } g.globalCompositeOperation = 'source-over';
    if (apa) for (const p of S.puntos) { const [a, b] = D.iso(p.x, p.y); g.strokeStyle = '#f0b429'; g.lineWidth = 2.5; g.beginPath(); g.ellipse(a, b, 20 + Math.sin(t / 170) * 2, 10, 0, 0, 7); g.stroke(); D.pega(g, D.punto(p.t, Math.floor(t / 90 + p.id) & 3), a, b); }
  }
  // El sol entra por las ventanas y se va moviendo con las horas
  function solPorVentanas(h, x0, y0, x1, y1) {
    const V = lista.ventanas; if (!V || S.apagon > 0 || h < 7.5 || h > 20 || cl.lluvia > .3) return; const a = Math.min(1, (h - 7.5) / 2, (20 - h) / 2) * .42, dx = (13.500 - h) * .1; g.fillStyle = h > 17.500 ? `rgba(255,190,110,${a})` : `rgba(255,243,190,${a})`; g.beginPath();
    for (const [l, x, y] of V) { const [p, q] = D.iso(x, y); if (p < x0 - 60 || p > x1 + 60 || q < y0 - 60 || q > y1 + 40) continue; for (const [u, v] of [[.2, .49], [.53, .82]]) { const P = l === 'n' ? [[x + u, y + .06], [x + v, y + .06], [x + v + dx, y + .98], [x + u + dx, y + .98]] : [[x + .06, y + v], [x + .06, y + u], [x + .98, y + u + dx * .5], [x + .98, y + v + dx * .5]]; P.forEach((c, i) => { const s = D.iso(...c); i ? g.lineTo(...s) : g.moveTo(...s); }); g.closePath(); } } g.fill();
  }
  // ---------- Viento y lluvia ----------
  function mece(s, x, y, pie, t, am) { const v = cl.viento, k = v < .04 ? 0 : am * v * (.05 + Math.sin(t / 560 + x * .013) * .06 + Math.sin(t / 190 + x * .05) * .022 * v); if (!k) return D.pega(g, s, x, y); g.save(); g.transform(1, 0, -k, 1, k * pie, 0); D.pega(g, s, x, y); g.restore(); }
  const libreFuera = (x, y) => { const m = S.M; x = Math.floor(x); y = Math.floor(y); return x < 0 || y < 0 || x >= m.W || y >= m.H || !m.den[m.N(x, y)]; };
  function moja(t, x0, y0, x1, y1) { // charcos, o nieve si hace frío
    if (cl.mojado < .03) return; if (!charcos) { charcos = []; const { W, H } = S.def, m = S.M, pa = M.parada(S); for (let x = 1; x < W; x++) for (let y = 1; y < H - 1; y++) { const k = m.N(x, y); if (m.den[k] || m.sala[k] >= 0 || m.obj[k] >= 0 || m.venta[k] >= 0) continue; const r = D.alea(x * 3.3 + 1, y * 7.1), cam = y >= H - 3; if (r > (cam ? .87 : .93)) charcos.push([...D.iso(x + .5, y + .5), .6 + D.alea(y, x) * .55, Math.floor(r * 91) % 3, r]); } }
    for (const [a, b, e, v, r] of charcos) { if (a < x0 - 40 || a > x1 + 40 || b < y0 - 20 || b > y1 + 20) continue; const q = Math.min(1, cl.mojado * 1.5 - (r * 37 % 1) * .4); if (q <= .05) continue; const s = D.charco(v, cl.nieve), k = e * (.45 + q * .55); g.globalAlpha = Math.min(.92, q); g.drawImage(s.c, a + s.x0 * k, b + s.y0 * k, s.w * k, s.h * k); if (cl.lluvia > .1 && !cl.nieve) for (let i = 0; i < 2; i++) { const c = (t / 700 + r * 9 + i * .5) % 1; g.globalAlpha = (1 - c) * .8; g.strokeStyle = '#ffffff'; g.lineWidth = .9; g.beginPath(); g.ellipse(a + (i ? 9 : -8) * k, b + (i ? 1 : 0), 2 + c * 9, 1 + c * 4, 0, 0, 7); g.stroke(); } } g.globalAlpha = 1;
  }
  let rayo = 0; const quieto = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion:reduce)').matches;
  function llueve(t, x0, y0, x1, y1) { // cae solo fuera: dentro hay techo, aunque no se vea
    const k = cl.lluvia; if (k < .03) return; const e = 1 / Math.max(.55, cam.z), v = cl.viento, n = Math.round((cl.nieve ? 260 : 330) * k), w = x1 - x0, h = y1 - y0, P = []; g.lineCap = 'round'; g.strokeStyle = cl.nieve ? '#ffffff' : 'rgba(214,230,250,.72)'; g.fillStyle = '#ffffff'; g.lineWidth = 1.150 * e; g.beginPath();
    for (let j = 0; j < n; j++) { const c = t / (cl.nieve ? 2600 : 430 + j % 7 * 22) + j * .6180, m = Math.floor(c), q = c - m, a = x0 + D.alea(j, m) * w, b = y0 + D.alea(m, j + 5) * h, [x, y] = D.inv(a, b); if (!libreFuera(x, y)) continue; if (cl.nieve) { const s = q * 1.05, d = (1 - s) * 90 * e; if (s < 1) { const X = a + Math.sin(t / 500 + j) * 7 * e - (1 - s) * v * 60 * e; g.moveTo(X + 1.700 * e, b - d); g.arc(X, b - d, (1 + j % 3 * .5) * e, 0, 7); } continue; } if (q < .74) { const s = q / .74, d = (1 - s) * 150 * e, L = 15 * e, X = a - d * v * .55; g.moveTo(X, b - d); g.lineTo(X - L * v * .55, b - d - L); } else P.push([a, b, (q - .74) / .26]); }
    if (cl.nieve) g.fill(); else { g.stroke(); g.strokeStyle = 'rgba(235,244,255,.7)'; g.lineWidth = .9 * e; g.beginPath(); for (const [a, b, q] of P) { g.moveTo(a + (1.500 + q * 5) * e, b); g.ellipse(a, b, (1.500 + q * 5) * e, (.7 + q * 2.300) * e, 0, 0, 7); } g.stroke(); }
    if (cl.tormenta) { const c = t / 9000, m = Math.floor(c), q = (c - m) * 9000 - D.alea(m, 4) * 6000; if (q > 0 && q < 420) { if (rayo !== m) { rayo = m; est.trueno = 1; } if (!quieto) { g.fillStyle = `rgba(232,238,255,${.3 * (1 - q / 420)})`; g.fillRect(x0, y0, w, h); } } }
  }
  function hojas(t, x0, y0, x1, y1) { // lo que se lleva el viento
    if (cl.viento < .34) return; const es = T.estacion(S), C = es === 3 ? ['#d9793a', '#c9613a', '#e2a53c'] : es === 1 ? ['#f7c5d6', '#ffffff', '#f08bb0'] : ['#8fb35a', '#c9b76a', '#6f9f4a'], n = Math.round(cl.viento * 20), e = 1 / Math.max(.6, cam.z); for (let j = 0; j < n; j++) { const c = t / (3600 + j % 5 * 500) + j * .377, m = Math.floor(c), q = c - m, a = x0 - 40 + q * (x1 - x0 + 80), b = y0 + D.alea(j, m) * (y1 - y0) + Math.sin(t / 300 + j) * 14 * e + q * 40; g.save(); g.translate(a, b); g.rotate(t / 220 + j); g.fillStyle = C[j % 3]; g.beginPath(); g.ellipse(0, 0, 3.200 * e, 1.500 * e * (.35 + Math.abs(Math.sin(t / 170 + j))), 0, 0, 7); g.fill(); g.restore(); }
  }
  function arcoiris(x0, y0, x1, y1) { const w = x1 - x0, h = y1 - y0, R = Math.max(w * .46, Math.min(w * .62, h * .7)), cx = x0 + w * .54, cy = y0 + R * 1.02 + h * .17; g.save(); g.globalCompositeOperation = 'screen'; g.lineWidth = R * .0205; [[226, 64, 47], [245, 138, 31], [247, 197, 49], [95, 174, 92], [47, 143, 190], [47, 102, 189], [138, 91, 181]].forEach((c, i) => { const q = g.createLinearGradient(0, cy - R, 0, cy); q.addColorStop(0, `rgba(${c},${.55 * cl.arco})`); q.addColorStop(.6, `rgba(${c},${.36 * cl.arco})`); q.addColorStop(1, `rgba(${c},0)`); g.strokeStyle = q; g.beginPath(); g.arc(cx, cy, R - i * R * .0195, Math.PI, Math.PI * 2); g.stroke(); }); g.restore(); }
  // Brillos en el agua
  function destellos(t, x0, y0, x1, y1) { if (!T.conAgua(S) || cam.z < .3) return; g.fillStyle = '#ffffff'; for (let j = 0; j < 44; j++) { const c = t / 1500 + j * .37, n = Math.floor(c), q = c - n, a = x0 + D.alea(j, n) * (x1 - x0), b = y0 + D.alea(n, j + 9) * (y1 - y0), [x, y] = D.inv(a, b); if (!T.agua(S, x, y)) continue; const r = Math.sin(q * 3.14); g.globalAlpha = r * .8; g.beginPath(); g.ellipse(a, b, 5 * r + 1, 1.100, 0, 0, 7); g.fill(); } g.globalAlpha = 1; }
  // Sombras de nubes, pájaros y mariposas
  const nube = D.sprite('nube', -200, -90, 200, 90, c => { for (const [x, y, r] of [[-90, 10, 74], [-20, -12, 86], [60, 6, 82], [120, 22, 58]]) { c.save(); c.translate(x, y); c.scale(1, .55); const q = c.createRadialGradient(0, 0, 4, 0, 0, r); q.addColorStop(0, 'rgba(38,28,84,.5)'); q.addColorStop(1, 'rgba(38,28,84,0)'); c.fillStyle = q; c.fillRect(-r, -r, r * 2, r * 2); c.restore(); } }, .5);
  function cielo(t, hora, x0, y0, x1, y1) {
    const n = nocheDe(hora); if (S.apagon > 0) return; hojas(t, x0, y0, x1, y1); if (cl.arco > .02 && n < .4) arcoiris(x0, y0, x1, y1); if (n < .5) { const PX = 1900, PY = 1250; g.globalAlpha = .3 * (1 - n * 2); for (let k = 0; k < 4; k++) { const bx = k * 523 + t * (.011 + k * .002), by = k * 337 + t * .004, e = 1.5 + (k % 3) * .4; for (let i = Math.floor((x0 - 400 - bx) / PX); i <= (x1 + 400 - bx) / PX; i++) for (let j = Math.floor((y0 - 200 - by) / PY); j <= (y1 + 200 - by) / PY; j++) { const a = bx + i * PX, b = by + j * PY; if (a > x0 - 400 && a < x1 + 400 && b > y0 - 200 && b < y1 + 200) g.drawImage(nube.c, a - 200 * e, b - 90 * e, 400 * e, 180 * e); } } g.globalAlpha = 1; }
    if (n < .6 && cam.z < 1.3 && cl.lluvia < .1) { const q = (t / 21000) % 1; if (q < .55) { const v = Math.floor(t / 21000), c = q / .55, e = 1 / Math.max(.6, cam.z), a = x0 - 80 + (x1 - x0 + 160) * (v % 2 ? c : 1 - c), b = y0 + (y1 - y0) * (.2 + D.alea(v, 3) * .5) + Math.sin(c * 9) * 14; for (let i = 0; i < 5; i++) { const u = a - (v % 2 ? 1 : -1) * (Math.abs(i - 2) * 17) * e, w = b + (i - 2) * 13 * e, f = Math.sin(t / 110 + i * 1.3) * 5 * e; g.strokeStyle = '#26164a22'; g.lineWidth = 2 * e; g.beginPath(); g.moveTo(u - 7 * e + 26 * e, w + 60 * e); g.lineTo(u + 26 * e, w + 62 * e); g.lineTo(u + 33 * e, w + 60 * e); g.stroke(); g.strokeStyle = '#ffffff'; g.lineWidth = 2.200 * e; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(u - 8 * e, w - f); g.quadraticCurveTo(u - 3 * e, w - 2 * e, u, w); g.quadraticCurveTo(u + 3 * e, w - 2 * e, u + 8 * e, w - f); g.stroke(); } } }
    if (n < .3 && cam.z > .8 && cl.lluvia < .1 && cl.viento < .6 && T.estacion(S) !== 0) for (let k = 0; k < 5; k++) { const W = S.def.W, H = S.def.H, cx = (k * 7.3 + 3) % W, cy = H - 5 - (k * 3 % 4), [a, b] = D.iso(cx + Math.sin(t / 2600 + k * 2) * 2, cy + Math.cos(t / 3100 + k) * 1.2, 16 + Math.sin(t / 500 + k) * 6); if (a < x0 || a > x1 || b < y0 || b > y1) continue; const f = Math.abs(Math.sin(t / 90 + k)) * 3.4 + .8, c = ['#f0b429', '#f08bb0', '#ffffff', '#7cc6e0', '#e2703a'][k]; D.elipse(g, a - f / 2, b, f, 3, c); D.elipse(g, a + f / 2, b, f, 3, c); D.elipse(g, a, b, .7, 3, '#33203f'); }
  }
  // Coches que pasan por la calle
  // Detalles sueltos de cada gesto: polvo, gotas, chispas, notas y risas
  function chispa(q, p, a, y, t, f) {
    const d = p.dir < 0 ? -1 : 1; if (q === 'barre') for (let i = 0; i < 3; i++) { const c = (t / 700 + i / 3) % 1; g.globalAlpha = .45 * (1 - c); D.elipse(g, a + d * (13 + c * 9 + i * 2), y - 1 - c * 6, 1.500 + c * 3, 1.200 + c * 2, '#c9b48c'); }
    else if (q === 'riega') { g.fillStyle = '#4aa3c7'; for (let i = 0; i < 6; i++) { const c = (t / 420 + i / 6) % 1; g.globalAlpha = .9; g.fillRect(a + d * (20 + (i % 3)) - .5, y - 15 + c * 16, 1.200, 2.400); } }
    else if (q === 'golpea' && f === 2) for (let i = 0; i < 6; i++) D.linea(g, i % 2 ? '#f0b429' : '#ff8b3d', 1.300, [a + d * 20, y - 13], [a + d * 20 + Math.cos(i * 1.05) * 6, y - 13 + Math.sin(i * 1.05) * 5]);
    else if ((q === 'guitarra' || q === 'baila') && p.id % 2) { const c = (t / 1300 + p.id * .37) % 1; g.globalAlpha = 1 - c; g.fillStyle = '#c2246c'; g.font = '800 11px sans-serif'; g.fillText(c < .5 ? '♪' : '♫', a + 10 + Math.sin(c * 6) * 4, y - 34 - c * 18); }
    else if (q === 'rie') { const c = (t / 900 + p.id * .41) % 1; g.globalAlpha = 1 - c; g.fillStyle = '#1f51a5'; g.font = "800 10px 'Baloo 2', sans-serif"; g.fillText('ja', a + 9 + c * 8, y - 34 - c * 12); }
    g.globalAlpha = 1;
  }
  let autos = []; const coche = c => D.sprite('coche' + c, -46, -40, 92, 62, q => { const w = Pincel; q.fillStyle = '#26164a40'; q.beginPath(); q.ellipse(24, 24, 40, 15, .46, 0, 7); q.fill(); w.caja(q, 0, .06, 4, 1.75, .78, 9, c, 'b'); w.caja(q, .45, .12, 13, .95, .66, 8.500, w.tono(c, 1) && '#dcecf3', 'b'); w.caja(q, .47, .13, 20.500, .9, .63, 1.500, c, 'b'); [[.55, .86], [1.02, 1.32]].forEach(([a, b]) => w.poli(q, [D.iso(a, .8, 14), D.iso(b, .8, 14), D.iso(b, .8, 20.500), D.iso(a, .8, 20.500)], '#5f8fa6')); w.poli(q, [D.iso(1.42, .18, 14), D.iso(1.42, .74, 14), D.iso(1.42, .74, 20), D.iso(1.42, .18, 20)], '#4d7a90'); [[.12], [.62]].forEach(([y]) => w.poli(q, [D.iso(1.765, y, 8), D.iso(1.765, y + .14, 8), D.iso(1.765, y + .14, 11), D.iso(1.765, y, 11)], '#e2402f')); [.38, 1.35].forEach(a => { const [x, y] = D.iso(a, .85, 4.500); D.elipse(q, x, y, 4.800, 5.200, '#26262e'); D.elipse(q, x, y, 2.300, 2.600, '#cfd8dc'); }); }, undefined, Pincel.borde('#2c1a3a66', .55));
  function coches(t, h) { autos = []; const { W, H } = S.def, L = W + 40; for (let k = 0; k < 3; k++) { const P = [23000, 31000, 41000][k], c = (t + k * 9000) / P, q = c - Math.floor(c); if (q > .5) continue; const x = W + 20 - q * 2 * L, y = H - .98, [a, b] = D.iso(x, y); h(x, y, (a, b) => D.pega(g, coche(['#e2402f', '#2f66bd', '#f0b429', '#5fae8c', '#f4f1ea'][(Math.floor(c) + k * 2) % 5]), a, b), x + y + 1.2); const [u, v] = D.iso(x - 1.6, y + .4, 4); autos.push([u, v, 62]); } }
  // Lo que se mueve en cada sala: vapor, tambores, película
  function ambiente(k, o, a, b, t) {
    if (k === 'vapor') { if (o.pocc && !o.pocc.some(x => x)) return; for (let i = 0; i < 3; i++) { const q = (t / 1700 + i / 3 + o.id * .13) % 1; g.globalAlpha = .5 * (1 - q); D.elipse(g, a + Math.sin(t / 420 + i * 2) * 2.4, b - q * 22, 1.8 + q * 4.2, 1.5 + q * 3.4, '#ffffff'); } g.globalAlpha = 1; }
    else if (k === 'giro') { const an = t / 260 + o.id; g.strokeStyle = '#ffffffcc'; g.lineWidth = 1.5; g.beginPath(); g.arc(a, b, 3.6, an, an + 1.6); g.stroke(); g.strokeStyle = '#c2246cbb'; g.beginPath(); g.arc(a, b, 2.6, an + 3, an + 4.2); g.stroke(); }
    else if (k === 'cine') { if (!o.occ.some(x => x)) return; const m = Math.floor(t / 1400) % 4; g.globalAlpha = .32 + Math.sin(t / 70) * .08; D.elipse(g, a, b, 26, 15, ['#ffe28a', '#9fd6ea', '#f7c5d6', '#c5e4a8'][m]); g.globalAlpha = 1; }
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
