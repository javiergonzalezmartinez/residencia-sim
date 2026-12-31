/* Motor del juego. No toca la pantalla: se puede ejecutar en Node.
   Cada mes de calendario se juega como un día completo de DIA segundos. */
const Motor = (() => {
  'use strict';
  const D = typeof Datos !== 'undefined' ? Datos : require('./datos.js');
  const Mu = typeof Muebles !== 'undefined' ? Muebles : require('./muebles.js');
  const { PUESTOS, RASGOS, ACHAQUES, SALAS, OBJETOS, INVENTOS, GENTE, NIVELES, LIBRE, PETICIONES, MENUS, PEDIDOS, DIETAS, RUTAS, TALLERES, FURGONETA, FAMILIAS, RESENAS } = D;
  const DIA = 80, CUOTA = 600, TOPE_CREDITO = 15000;
  const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

  // Enganches: aquí se apunta lo que vive en otros archivos (vida.js)
  const G = { extras: [], completa: [], nueva: [], paso: [], cierre: [], decide: [], trabaja: [], animo: [], urge: [], consejos: [], cura: [], reto: {}, visita: {} };

  // ---------- Utilidades ----------
  const azar = S => { S.sem = (S.sem + 0x6D2B79F5) | 0; let t = Math.imul(S.sem ^ S.sem >>> 15, 1 | S.sem); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const uno = (S, a) => a[Math.floor(azar(S) * a.length)];
  const lim = (v, a, b) => v < a ? a : v > b ? b : v;
  // El día va de 8 a 23 h en el 85 % del tiempo; la noche pasa deprisa
  const hora = S => { const f = S.t / DIA; return f < .85 ? 8 + f / .85 * 15 : (23 + (f - .85) / .15 * 9) % 24; };
  const esNoche = S => S.t / DIA >= .85;
  // El tiempo que hace sale de la partida y del mes, sin tirar dados: siempre es el mismo para la misma hora
  const suerte = (a, b, c) => { const v = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453; return v - Math.floor(v); }, LLUEVE = [.36, .32, .34, .42, .26, .1, .05, .07, .22, .4, .44, .36];
  function clima(S) { // S.cielo no cambia en toda la partida: S.sem sí, en cada tirada
    const m = S.mes, q = suerte(S.cielo, m, 1), h0 = hora(S), h = h0 < 8 ? h0 + 24 : h0, em = estacion(S), prob = (S.def.tutorial && m < 2 ? 0 : LLUEVE[mesDe(S)]) * (S.def.siempre === 'calor' ? .4 : 1), llu = q < prob, ini = 8.6 + suerte(S.cielo, m, 2) * 9, fin = ini + 2.6 + suerte(S.cielo, m, 3) * 5, fz = .5 + .5 * suerte(S.cielo, m, 4), ver = mesDe(S) > 4 && mesDe(S) < 9;
    const nieva = !!S.def.nieva && em === 'frio', lluvia = llu ? fz * lim(Math.min((h - ini) / .7, (fin - h) / .7), 0, 1) : 0, mojado = !llu || h < ini ? 0 : h < fin ? lim((h - ini) / 1.3, 0, 1) * Math.min(1, fz * 1.25) : lim(1 - (h - fin) / 5, 0, 1) * Math.min(1, fz * 1.25), aire = suerte(S.cielo, m, 5), ven = aire < .24 && !(S.def.tutorial && m < 1);
    return { lluvia, mojado, viento: S.levante > 0 ? 1 : lim((ven ? .62 : .1 + aire * .16) + lluvia * .35, 0, 1), tormenta: llu && !nieva && lluvia > .25 && suerte(S.cielo, m, 6) < (ver ? .75 : .3), arco: llu && h > fin - .3 && h < fin + 2 && h < 19.5 ? lim(Math.min((h - fin + .3) / .5, (fin + 2 - h) / .8), 0, 1) : 0, nieve: nieva };
  }
  const mesDe = S => (S.mes + 3) % 12; // se empieza en abril
  const estacion = S => { if (S.def && S.def.siempre) return S.def.siempre; const m = mesDe(S); return m >= 5 && m <= 8 ? 'calor' : m >= 11 || m <= 1 ? 'frio' : ''; };
  const defNivel = n => n === 'libre' ? LIBRE : NIVELES[n];
  // El reto de la semana cambia algunas reglas del pueblo
  const defDe = S => { const d = defNivel(S.nivel); if (!S.mods) return d; if (!S.mods.def) Object.defineProperty(S.mods, 'def', { value: Object.assign({}, d, ...S.mods.map(k => D.MODS[k].m), { tutorial: 0 }), enumerable: false }); return S.mods.def; };
  // Lo que ya se conoce al llegar a un pueblo. A la isla se llega desde el cuarto.
  const previos = n => NIVELES[n].isla ? [...NIVELES.slice(0, 4), ...NIVELES.slice(8, n + 1)] : NIVELES.slice(0, n + 1);
  const abiertas = (n, k) => n === 'libre' ? LIBRE[k] : [...new Set(previos(n).flatMap(l => l[k] || []))];
  const memoF = {}, conF = (S, k) => { const q = S.nivel + k; return memoF[q] ?? (memoF[q] = abiertas(S.nivel, 'f').includes(k)); }; // ¿hay cocina, furgo o familias?
  const miles = n => String(Math.abs(Math.round(n))).replace(/\B(?=(\d{3})+$)/g, '.');
  const euros = n => (Math.round(n) < 0 ? '−' : '') + miles(n) + ' €';

  // ---------- Geometría de salas ----------
  // l: lado de la puerta (0 sur, 1 oeste, 2 norte, 3 este). p: casilla de ese lado.
  const canon = o => o.l % 2 ? { w: o.h, h: o.w, p: o.l === 1 ? o.p : o.h - 1 - o.p } : { w: o.w, h: o.h, p: o.l === 0 ? o.p : o.w - 1 - o.p };
  const girar = (o, u, v) => o.l === 0 ? [u, v] : o.l === 1 ? [o.w - v, u] : o.l === 2 ? [o.w - u, o.h - v] : [v, o.h - u];
  const punto = (o, s) => { const [a, b] = girar(o, s[0], s[1]); return { x: o.x + a, y: o.y + b }; };
  const mueblesDe = o => { const c = canon(o); return Mu.amuebla(o.t, c.w, c.h, c.p); };
  const puertaDe = o => {
    if (SALAS[o.t].abierta) return null;
    if (o.l === 0) return { x: o.x + o.p, y: o.y + o.h - 1, fx: o.x + o.p, fy: o.y + o.h };
    if (o.l === 2) return { x: o.x + o.p, y: o.y, fx: o.x + o.p, fy: o.y - 1 };
    if (o.l === 1) return { x: o.x, y: o.y + o.p, fx: o.x - 1, fy: o.y + o.p };
    return { x: o.x + o.w - 1, y: o.y + o.p, fx: o.x + o.w, fy: o.y + o.p };
  };
  const precioSala = (t, w, h) => SALAS[t].base + SALAS[t].m2 * w * h;
  const cabe = (t, w, h, l) => { const m = SALAS[t].min, M = SALAS[t].max, a = l % 2 ? h : w, b = l % 2 ? w : h; return a >= m[0] && b >= m[1] && a <= M[0] && b <= M[1]; };

  // Cada ala trae su puerta al jardín, por si las salas tapan el paso desde dentro
  const puertasAla = S => (S.def.alas || []).flatMap((a, i) => {
    if (!S.alas[i] || a.asc) return []; const [x, y, w, h] = a.r, den = (u, v) => rects(S).some(([p, q, m, n]) => u >= p && v >= q && u < p + m && v < q + n), cx = x + (w >> 1), cy = y + (h >> 1);
    for (const [ax, ay, fx, fy] of [[cx, y + h - 1, cx, y + h], [x + w - 1, cy, x + w, cy], [cx, y, cx, y - 1], [x, cy, x - 1, cy]]) if (!den(fx, fy)) return [{ x: ax, y: ay, fx, fy }]; return [];
  });

  // ---------- Mapa y rutas (se calcula, no se guarda) ----------
  const rects = S => [...S.def.ed, ...(S.def.alas || []).filter((_, i) => S.alas[i]).map(a => a.r)];
  function mapa(S, salas = S.salas, objs = S.objs) {
    const W = S.def.W, H = S.def.H, n = W * H, sala = new Int16Array(n).fill(-1), obj = new Int16Array(n).fill(-1), tapa = new Uint8Array(n), den = new Uint8Array(n), venta = new Int8Array(n).fill(-1);
    const mN = new Uint8Array(W * (H + 1)), mW = new Uint8Array((W + 1) * H); // 1 muro bajo, 2 muro alto, 3 puerta
    const N = (x, y) => y * W + x, O = (x, y) => y * (W + 1) + x;
    for (const [x, y, w, h] of rects(S)) for (let i = x; i < x + w; i++) for (let j = y; j < y + h; j++) den[N(i, j)] = 1;
    (S.def.alas || []).forEach((a, k) => { if (!S.alas[k]) for (let i = a.r[0]; i < a.r[0] + a.r[2]; i++) for (let j = a.r[1]; j < a.r[1] + a.r[3]; j++) { venta[N(i, j)] = k; tapa[N(i, j)] = 1; } });
    const dn = (x, y) => x >= 0 && y >= 0 && x < W && y < H && den[N(x, y)];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const d = dn(x, y); if (d && !dn(x, y - 1)) mN[N(x, y)] = 2; if (!d && dn(x, y - 1)) mN[N(x, y)] = 1; if (d && !dn(x - 1, y)) mW[O(x, y)] = 2; if (d && !dn(x + 1, y)) mW[O(x + 1, y)] = 1; }
    salas.forEach((o, i) => {
      for (let a = 0; a < o.w; a++) for (let b = 0; b < o.h; b++) sala[N(o.x + a, o.y + b)] = i;
      if (SALAS[o.t].abierta) return;
      for (let a = 0; a < o.w; a++) { mN[N(o.x + a, o.y)] = 2; if (!mN[N(o.x + a, o.y + o.h)]) mN[N(o.x + a, o.y + o.h)] = 1; }
      for (let b = 0; b < o.h; b++) { mW[O(o.x, o.y + b)] = 2; if (!mW[O(o.x + o.w, o.y + b)]) mW[O(o.x + o.w, o.y + b)] = 1; }
    });
    const abre = (x, y, fx, fy) => { if (fy > y) mN[N(x, y + 1)] = 3; else if (fy < y) mN[N(x, y)] = 3; else if (fx > x) mW[O(x + 1, y)] = 3; else mW[O(x, y)] = 3; };
    salas.forEach(o => { const p = puertaDe(o); if (p) abre(p.x, p.y, p.fx, p.fy); });
    const e = S.def.ed[0], by = e[1] + e[3] - 1; abre(S.def.pu, by, S.def.pu, by + 1); abre(S.def.pu + 1, by, S.def.pu + 1, by + 1); for (const q of puertasAla(S)) abre(q.x, q.y, q.fx, q.fy);
    objs.forEach((o, i) => { const k = N(o.x, o.y); obj[k] = i; if (OBJETOS[o.t] ? OBJETOS[o.t].tapa : o.t === 'mostrador') tapa[k] = 1; });
    for (let x = 0; x < W; x++) for (let y = H - 2; y < H; y++) tapa[N(x, y)] = 1; // calle
    const amb = new Float32Array(n), cli = new Uint8Array(n);
    const irradia = (cx, cy, v, r) => { for (let x = Math.max(0, cx - r | 0); x <= Math.min(W - 1, cx + r); x++) for (let y = Math.max(0, cy - r | 0); y <= Math.min(H - 1, cy + r); y++) { const d = Math.hypot(x + .5 - cx, y + .5 - cy); if (d < r) amb[N(x, y)] += v * (1 - d / r); } };
    objs.forEach(o => { const d = OBJETOS[o.t]; if (!d) return; if (d.amb) irradia(o.x + .5, o.y + .5, d.planta && o.agua < 15 ? .2 : d.amb, 4.5); if (d.clima) for (let x = Math.max(0, o.x - 5); x <= Math.min(W - 1, o.x + 5); x++) for (let y = Math.max(0, o.y - 5); y <= Math.min(H - 1, o.y + 5); y++) if (Math.hypot(x - o.x, y - o.y) <= d.clima) cli[N(x, y)] = 1; });
    salas.forEach(o => { if (o.t === 'patio') irradia(o.x + o.w / 2, o.y + o.h / 2, 5 + o.w * o.h * .25, 6 + Math.max(o.w, o.h) / 2); });
    const pasa = (x, y, dx, dy) => { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H || tapa[N(nx, ny)]) return false; const m = dy < 0 ? mN[N(x, y)] : dy > 0 ? mN[N(x, y + 1)] : dx < 0 ? mW[O(x, y)] : mW[O(x + 1, y)]; return m === 0 || m === 3; };
    const DD = [[1, 0], [-1, 0], [0, 1], [0, -1]], campos = new Map(), sube = new Int32Array(n).fill(-1); // sube: casillas unidas por el ascensor
    (S.def.alas || []).forEach((a, i) => { if (a.asc && S.alas[i]) { const [gx, gy, ux, uy] = a.asc; sube[N(gx, gy)] = N(ux, uy); sube[N(ux, uy)] = N(gx, gy); } });
    const campo = (tx, ty) => {
      const k = N(tx, ty); let f = campos.get(k); if (f) return f; f = new Int16Array(n).fill(-1); if (tapa[k]) { campos.set(k, f); return f; } f[k] = 0; const c = [k];
      for (let i = 0; i < c.length; i++) { const x = c[i] % W, y = c[i] / W | 0; for (const [dx, dy] of DD) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue; const m = N(nx, ny); if (f[m] >= 0 || tapa[m] || !pasa(nx, ny, -dx, -dy)) continue; f[m] = f[c[i]] + 1; c.push(m); } const u = sube[c[i]]; if (u >= 0 && f[u] < 0) { f[u] = f[c[i]] + 1; c.push(u); } }
      campos.set(k, f); return f;
    };
    const colas = new Map();
    return { W, H, sala, obj, tapa, den, venta, mN, mW, amb, cli, campo, pasa, N, O, DD, colas, sube };
  }
  const entrada = S => ({ x: S.def.pu + .8, y: S.def.ed[0][1] + S.def.ed[0][3] + 1.5 });
  const parada = S => ({ x: Math.min(S.def.W - 3, S.def.pu + 4.5), y: S.def.H - 3.5 });
  function rehacer(S) { S.M = mapa(S); S.bio = null; }

  // Casillas donde se pone la cola: una fila que sale de la puerta pegada a la pared
  function filaDe(S, o) {
    const M = S.M; let f = M.colas.get(o.id); if (f) return f; f = []; const p = puertaDe(o), vis = new Set(), fr = new Set(S.salas.map(puertaDe).filter(Boolean).map(q => M.N(q.fx, q.fy)));
    const vale = (x, y) => x >= 0 && y >= 0 && x < M.W && y < M.H && M.den[M.N(x, y)] && M.sala[M.N(x, y)] < 0 && !M.tapa[M.N(x, y)] && !vis.has(M.N(x, y));
    const muros = (x, y) => (M.mN[M.N(x, y)] ? 1 : 0) + (M.mN[M.N(x, y + 1)] ? 1 : 0) + (M.mW[M.O(x, y)] ? 1 : 0) + (M.mW[M.O(x + 1, y)] ? 1 : 0);
    let c = [p.fx, p.fy]; vis.add(M.N(...c)); f.push({ x: c[0] + .5, y: c[1] + .5 });
    for (let n = 0; n < 11; n++) { let b = null, bv = -1; for (const [dx, dy] of M.DD) { const x = c[0] + dx, y = c[1] + dy; if (!vale(x, y) || !M.pasa(c[0], c[1], dx, dy)) continue; const v = muros(x, y) * 2 + (fr.has(M.N(x, y)) ? -1.5 : 0) + ((x * 3 + y) % 2) * .1; if (v > bv || !b) { bv = v; b = [x, y]; } } if (!b) break; c = b; vis.add(M.N(...c)); f.push({ x: c[0] + .5, y: c[1] + .5 }); }
    M.colas.set(o.id, f); return f;
  }

  // ---------- Construir ----------
  function sePuede(S, clase, o) {
    const M = S.M, fu = clase === 'sala' && SALAS[o.t].fuera, w = clase === 'sala' ? o.w : 1, h = clase === 'sala' ? o.h : 1, d = clase === 'sala' ? SALAS[o.t] : OBJETOS[o.t], coste = clase === 'sala' ? precioSala(o.t, w, h) : d.coste;
    if (o.x < 0 || o.y < 0 || o.x + w > M.W || o.y + h > M.H - 2) return 'Se sale del solar';
    if (clase === 'sala' && !cabe(o.t, w, h, o.l)) { const a = o.l % 2 ? h : w, b = o.l % 2 ? w : h; return a < d.min[0] || b < d.min[1] ? `Muy pequeña: mínimo ${d.min[0]} × ${d.min[1]} con la puerta ahí` : 'Demasiado grande'; }
    const by = S.def.ed[0][1] + S.def.ed[0][3] - 1;
    if (clase === 'sala' || d.tapa) for (const q of puertasAla(S)) if ([[q.x, q.y], [q.fx, q.fy]].some(([u, v]) => u >= o.x && v >= o.y && u < o.x + w && v < o.y + h)) return 'Taparía la puerta del ala';
    for (let a = 0; a < w; a++) for (let b = 0; b < h; b++) { const k = M.N(o.x + a, o.y + b); if (M.venta[k] >= 0) return 'Esa ala aún no es tuya'; if (fu && M.den[k]) return 'El huerto va en el jardín'; if (fu && M.tapa[k]) return 'Ya hay algo ahí'; if (clase === 'sala' && !fu && !M.den[k]) return 'Va dentro del edificio'; if (clase === 'obj' && !!M.den[k] === !!d.fuera) return d.fuera ? 'Va en el jardín' : 'Va dentro del edificio'; if (M.sala[k] >= 0 || M.obj[k] >= 0) return 'Ya hay algo ahí'; if ((o.x + a === S.def.pu || o.x + a === S.def.pu + 1) && o.y + b >= by - 1 && o.y + b <= by + 2) return 'Taparía la entrada'; }
    if (d.regalo && !(S.regalos[o.t] > 0)) return 'No te queda ninguno';
    if (coste > S.caja) return 'No llega el dinero';
    if (clase === 'sala') {
      const p = puertaDe(o); if (p) { if (p.fx < 0 || p.fy < 0 || !M.den[M.N(p.fx, p.fy)]) return 'La puerta da a la calle'; const k = M.N(p.fx, p.fy); if (M.tapa[k] || M.sala[k] >= 0 && !SALAS[S.salas[M.sala[k]].t].abierta) return 'La puerta queda tapada'; }
      if ((d.quien || d.serv || ['dorm', 'comedor', 'dia', 'cine', 'biblioteca', 'visitas'].includes(o.t)) && !mueblesDe(o).st.length && !mueblesDe(o).ps.length) return 'Así no cabe ningún mueble';
    }
    if (clase === 'sala' || d.tapa) {
      const ss = clase === 'sala' ? [...S.salas, o] : S.salas, oo = clase === 'obj' ? [...S.objs, o] : S.objs, T = mapa(S, ss, oo), e = entrada(S), c = T.campo(e.x | 0, e.y | 0);
      for (const s of ss) { const p = puertaDe(s); if (p ? c[T.N(p.x, p.y)] < 0 : c[T.N(s.x, s.y)] < 0) return 'Cortaría el paso'; }
      for (const s of S.objs) if (s.t === 'ascensor' && M.den[M.N(s.x, s.y)] && c[T.N(s.x, s.y)] < 0) return 'Taparía el ascensor';
      if (clase === 'obj') for (const p of todos(S)) if ((p.x | 0) === o.x && (p.y | 0) === o.y) return 'Hay alguien ahí';
    }
    return '';
  }
  const ponSala = (S, o) => { const m = mueblesDe(o); S.salas.push({ id: ++S.uid, t: o.t, x: o.x, y: o.y, w: o.w, h: o.h, l: o.l, p: o.p, occ: m.st.map(() => 0), pocc: m.ps.map(() => 0), cola: [], uso: 0, rota: 0, ...(o.est ? { est: { ...o.est } } : {}) }); };
  // Decoración: p, pared; z, zócalo; s, suelo; c, cuadros. id 0 son los pasillos
  const PRECIO = { p: 60, z: 60, c: 40 }, precioEstilo = (S, id, a, b) => { const o = id ? lugar(S, id) : null; a = a || {}; b = b || {}; return Object.keys({ ...a, ...b }).reduce((n, k) => n + ((a[k] || '') === (b[k] || '') ? 0 : k === 's' ? (o ? o.w * o.h * 7 : 420) : PRECIO[k] * (o ? 1 : 3)), 0); };
  function estilo(S, id, est) { const v = {}; for (const k of ['p', 'z', 's', 'c']) if (est && est[k]) v[k] = est[k]; const e = Object.keys(v).length ? v : null; if (id) { const o = lugar(S, id); if (!o || !SALAS[o.t]) return; if (e) o.est = e; else delete o.est; } else S.pas = e || {}; S.M = { ...S.M }; }
  function decorar(S, id, est, todas) { const o = id && lugar(S, id), L = o && todas ? S.salas.filter(q => q.t === o.t) : [o || { id: 0 }], c = L.reduce((n, q) => n + precioEstilo(S, q.id, q.id ? q.est : S.pas, est), 0); if (c > S.caja) return 'No llega el dinero'; S.caja -= c; for (const q of L) estilo(S, q.id, est); return ''; }
  const ponObj = (S, o) => S.objs.push({ id: ++S.uid, t: o.t, x: o.x, y: o.y, occ: o.t === 'domino' ? [0, 0] : [], pocc: [], agua: 100 });
  function construir(S, clase, o) {
    const e = sePuede(S, clase, o); if (e) return e; const c = clase === 'sala' ? precioSala(o.t, o.w, o.h) : OBJETOS[o.t].coste;
    S.caja -= c; if (clase === 'sala' && S.via && S.via.est === 'fuera') { const q = Math.round(c * .25); S.caja += q; efecto(S, o.x, o.y, `Casa vacía: ${euros(q)} menos`, 'cura'); } if (clase === 'obj' && OBJETOS[o.t].regalo) S.regalos[o.t]--; (clase === 'sala' ? ponSala : ponObj)(S, o); if (c) efecto(S, o.x + (o.w || 1) / 2, o.y + (o.h || 1) / 2, '−' + euros(c), 'gasto'); rehacer(S); desatasca(S); return '';
  }
  // Quien se queda encerrado por una obra sale al pasillo
  function desatasca(S) { const e = entrada(S), c = S.M.campo(e.x | 0, e.y | 0); for (const p of todos(S)) if (p.est !== 'fuera' && c[S.M.N(p.x | 0, p.y | 0)] < 0) { p.x = e.x; p.y = e.y; if (p.est === 'anda') soltar(S, p); p.nx = null; } }
  function demoler(S, clase, id, todo) {
    const L = clase === 'sala' ? S.salas : S.objs, i = L.findIndex(o => o.id === id); if (i < 0) return 'No está'; const o = L[i];
    if (o.t === 'mostrador') return 'El mostrador es de Reme y no se toca'; if (o.t === 'ascensor') return 'El ascensor va con el edificio';
    for (const p of todos(S)) { if (p.sit === id || p.col === id) soltar(S, p); if (p.cita && p.cita.o === id) p.cita = 0; if (p.hab === id) p.hab = 0; if (p.fijo === id) p.fijo = 0; }
    L.splice(i, 1); if (clase === 'obj' && OBJETOS[o.t].regalo) S.regalos[o.t] = (S.regalos[o.t] || 0) + 1; S.caja += Math.round((clase === 'sala' ? precioSala(o.t, o.w, o.h) : OBJETOS[o.t].coste) * (todo ? 1 : .5)); rehacer(S); return '';
  }
  function comprarAla(S, i) { const a = S.def.alas[i]; if (!a || S.alas[i]) return 'Ya es tuya'; if (a.asc && !S.objs.some(o => o.t === 'ascensor' && o.x === a.asc[0])) return 'Quita la sala que ocupa el hueco del ascensor, junto a la entrada'; if (a.p > S.caja) return 'No llega el dinero'; S.caja -= a.p; S.alas[i] = 1; rehacer(S); return ''; }

  // Busca sitio para una sala: pegada a otras, con la puerta a un pasillo
  function buscaSitio(S, t, w, h, tope = 160) {
    const M = S.M, d = SALAS[t]; w = w || d.ini[0]; h = h || d.ini[1]; const L = [], e = entrada(S), dist = M.campo(e.x | 0, e.y | 0);
    const frente = new Set(S.salas.map(puertaDe).filter(Boolean).map(q => M.N(q.fx, q.fy)));
    const fu = d.fuera, ocup = (x, y) => x < 0 || y < 0 || x >= M.W || y >= M.H || !M.den[M.N(x, y)] === !fu || M.sala[M.N(x, y)] >= 0;
    for (const [a, b, ls] of w === h || d.abierta ? [[w, h, d.abierta ? [0] : [0, 1, 2, 3]]] : [[w, h, [0, 2]], [h, w, [1, 3]]]) for (let x = 0; x + a <= M.W; x++) for (let y = 0; y + b <= M.H - 2; y++) {
      let ok = 1; for (let i = 0; i < a && ok; i++) for (let j = 0; j < b; j++) { const k = M.N(x + i, y + j); if (!M.den[k] === !fu || fu && (M.tapa[k] || M.venta[k] >= 0) || M.sala[k] >= 0 || M.obj[k] >= 0 || frente.has(k)) { ok = 0; break; } } if (!ok) continue;
      let pg = 0; for (let i = 0; i < a; i++) pg += ocup(x + i, y - 1) + ocup(x + i, y + b); for (let j = 0; j < b; j++) pg += ocup(x - 1, y + j) + ocup(x + a, y + j);
      for (const l of ls) for (const p of [Math.floor(((l % 2 ? b : a) - 1) / 2), 0]) { const o = { t, x, y, w: a, h: b, l, p }, q = puertaDe(o); if (q) { if (ocup(q.fx, q.fy) || M.tapa[M.N(q.fx, q.fy)] || dist[M.N(q.fx, q.fy)] < 0) continue; } let hueco = 0; if (q) for (const [dx, dy] of M.DD) if (!ocup(q.fx + dx, q.fy + dy)) hueco++; L.push([pg / (a + b) * 10 + Math.min(hueco, 2) * 1.6 - (q ? dist[M.N(q.fx, q.fy)] : fu ? Math.max(0, dist[M.N(x, y)]) * 6 : 6) * .1 - (p === 0 ? .4 : 0), o]); }
    }
    L.sort((a, b) => b[0] - a[0]); const vistos = {}; let n = 0; for (const [, o] of L) { const z = (o.x >> 1) + '_' + (o.y >> 1) + '_' + o.l; if ((vistos[z] = (vistos[z] || 0) + 1) > 2) continue; if (++n > tope) break; const m = sePuede(S, 'sala', o); if (!m || m === 'No llega el dinero') return o; } return null;
  }

  // ---------- Cuentas rápidas ----------
  const todos = S => [...S.res, ...S.vis, ...S.plant, ...S.fam];
  const quien = (S, id) => S.res.find(p => p.id === id) || S.vis.find(p => p.id === id) || S.plant.find(p => p.id === id) || S.fam.find(p => p.id === id);
  const lugar = (S, id) => S.salas.find(o => o.id === id) || S.objs.find(o => o.id === id);
  const cuenta = (S, t) => S.salas.filter(o => o.t === t).length;
  const cuantos = (S, p) => S.plant.filter(x => x.p === p).length;
  const camas = S => S.salas.reduce((n, o) => n + (o.t === 'dorm' ? mueblesDe(o).st.length : 0), 0);
  const asientos = S => S.salas.reduce((n, o) => n + (o.t === 'comedor' ? mueblesDe(o).st.length : 0), 0);
  const tiene = (S, k) => S.inv.hechos.includes(k);
  const satisfaccion = S => S.res.length ? S.res.reduce((a, p) => a + p.sat, 0) / S.res.length : 0;
  const comidaCalidad = S => { const n = S.res.length, c = S.plant.filter(e => e.p === 'coc' && e.acc === 'puesto' && e.est === 'usa' && (lugar(S, e.sit) || {}).t === 'cocina').length; return n ? lim(c * 20 / n, .15, 1) : 1; };
  const sueldos = S => Math.round(S.plant.reduce((a, e) => a + e.sueldo * (e.turno ? 1.1 : 1), 0) * (S.def.sueldos || 1));
  const superficie = S => S.salas.reduce((a, o) => a + o.w * o.h, 0);
  const gastosMes = S => ({ sueldos: sueldos(S), comida: conF(S, 'cocina') ? 0 : S.res.length * 45, local: superficie(S) * 5, intereses: Math.round(S.deuda * .012) });
  const plantas = S => S.objs.filter(o => OBJETOS[o.t] && OBJETOS[o.t].planta).length + S.salas.filter(o => o.t === 'patio').length * 4;

  // ---------- Personas ----------
  const efecto = (S, x, y, tx, c) => { if (S.fx && S.fx.length < 40) S.fx.push({ x, y, tx, c }); };
  const aviso = (S, tx, tipo = '') => { S.avisos.unshift({ id: ++S.uid, mes: S.mes, tx, tipo }); S.avisos.length = Math.min(S.avisos.length, 40); };
  function base(S, x) { const e = entrada(S); return Object.assign({ id: ++S.uid, x: e.x + azar(S) * .6, y: e.y, tx: null, ty: null, sit: 0, si: -1, est: 'libre', acc: '', t: 0, dir: 1, paso: azar(S) * 6 }, x); }
  const pila = (S, L) => { const ya = new Set([...S.res, ...S.vis].map(p => p.nom.split(' ')[1])), Q = L.filter(n => !ya.has(n)); return uno(S, Q.length ? Q : L); }; // que no haya cinco Rosarios
  function mayor(S, k, esp) {
    const f = esp ? ['flora', 'gemelas', 'tiza', 'tabarra'].includes(esp) : azar(S) < .6, nom = esp ? GENTE[esp].corto || GENTE[esp].n : (f ? 'Doña ' : 'Don ') + pila(S, f ? D.NF : D.NM) + ' ' + uno(S, D.AP);
    return base(S, { k, f: f ? 1 : 0, nom, esp: esp || '', edad: 70 + Math.floor(azar(S) * 27), dep: [.8, 1, 1.25][Math.floor(azar(S) * 3)], look: { pelo: f ? uno(S, ['mono', 'rizo', 'melena', 'corto']) : uno(S, ['corto', 'calvo', 'calvo', 'rizo']), tono: Math.floor(azar(S) * 4), ropa: Math.floor(azar(S) * 8), gafas: azar(S) < .45 ? 1 : 0, ayuda: uno(S, ['', '', 'baston', 'andador']) }, com: 65 + azar(S) * 30, cui: 65 + azar(S) * 30, oci: 60 + azar(S) * 30, des: 85, sat: 58, hab: 0, cama: 0, ach: null, pac: 100, prox: 8 + azar(S) * 30, mal: 0, col: 0, atiende: 0, bar: 0, dieta: !esp && conF(S, 'cocina') && azar(S) < .26 ? uno(S, Object.keys(DIETAS)) : '' });
  }
  // Los achaques propios de este pueblo, y cómo van apareciendo: primero uno, luego otro
  const propios = S => S.nivel === 'libre' ? [] : S.def.ach.filter(a => !previos(S.nivel).slice(0, -1).some(l => l.ach.includes(a)));
  function presenta(S) {
    const L = S.def.ach.filter(a => !S.ach.includes(a)); if (!L.length) return; const u = propios(S), k = S.ach.length === 0 ? L[0] : (S.ach.length % 2 ? L.find(a => u.includes(a)) : L.find(a => !u.includes(a))) || L[0];
    S.ach.push(k); S.dato = k; if (S.suceso) S.pendAch = 1; else S.suceso = 'nuevo';
  }
  const casa = S => S.res.filter(p => p.est !== 'fuera'); // quien no está de excursión
  function nuevoAchaque(S, p, t) {
    if (!t) { let L = S.ach; if (p.k === 'v') L = L.filter(a => cuenta(S, ACHAQUES[a].sala)); if (!L.length) return; const u = propios(S).filter(a => L.includes(a)); t = uno(S, [...L, ...u]); }
    p.ach = { t, diag: 0, fallos: 0 }; p.pac = 100; S.vistoAch = t;
  }
  const fresca = (S, L, ya) => { const Q = L.filter(t => !ya.includes(t)); return uno(S, Q.length ? Q : L); }; // una frase que no se haya oído hace poco
  // Cada cual es de su padre y de su madre: nadie sale dos veces, ni en plantilla ni entre los candidatos
  function candidato(S, p) {
    const L = [...S.plant, ...S.cand.filter(Boolean)], ya = new Set(L.map(e => e.nom)), bio = new Set(L.map(e => e.bio)), Q = D.PLANTILLA[p].filter(e => !ya.has(e[0])); let e = Q.length ? uno(S, Q) : null;
    if (!e) { let n; do n = uno(S, D.NS) + ' ' + uno(S, D.AP); while (ya.has(n)); const B = D.BIOS.filter(b => !bio.has(b)); e = [n, uno(S, B.length ? B : D.BIOS), '']; }
    const h = 1 + Math.floor(Math.pow(azar(S), 1.3) * 4.99), r = azar(S) < .7 ? uno(S, Object.keys(RASGOS)) : ''; return { p, nom: e[0], hab: h, rasgo: r, sueldo: Math.round(PUESTOS[p].sueldo * (.8 + h * .1) * (r === 'sieso' ? .85 : 1) / 5) * 5, bio: e[1], mas: e[2], look: { pelo: uno(S, ['corto', 'melena', 'mono', 'rizo']), tono: Math.floor(azar(S) * 4), color: Math.floor(azar(S) * 5) } };
  }
  const oficios = S => Object.keys(PUESTOS).filter(p => p !== 'con' || conF(S, 'furgo'));
  function bolsa(S) { S.cand = []; for (const p of oficios(S)) for (let i = 0; i < 3; i++) S.cand.push(candidato(S, p)); }
  function contratar(S, i) { const c = S.cand[i]; if (!c) return null; const e = base(S, { k: 's', ...c, ene: 100, mor: 70, ocup: 0, fijo: 0, xp: 0, alta: S.mes }); S.plant.push(e); S.cand[i] = null; if (S.cand.every(x => !x || x.p !== c.p)) S.cand[i] = candidato(S, c.p); return e; }
  function despedir(S, id) { const i = S.plant.findIndex(p => p.id === id); if (i < 0) return; const e = S.plant[i]; soltar(S, e); S.plant.splice(i, 1); }

  function soltar(S, p) {
    if (p.sit) { const o = lugar(S, p.sit); if (o) { const L = p.k === 's' ? o.pocc : o.occ; if (L && L[p.si] === p.id) L[p.si] = 0; } }
    if (p.col) { const o = lugar(S, p.col); if (o && o.cola) o.cola = o.cola.filter(x => x !== p.id); p.col = 0; }
    if (p.k === 's' && p.ocup) { const r = quien(S, p.ocup); if (r && r.atiende === p.id) r.atiende = 0; p.ocup = 0; }
    p.sit = 0; p.si = -1; p.est = 'libre'; p.acc = ''; p.tx = null; p.nx = null; p.t = Math.min(p.t, .25);
  }
  const irA = (p, x, y) => { p.tx = x; p.ty = y; p.est = 'anda'; p.nx = null; };
  function sentar(S, p, o, i, acc) { const d = OBJETOS[o.t], s = d ? [[.1, .5], [.9, .5]][i] : (p.k === 's' ? mueblesDe(o).ps : mueblesDe(o).st)[i], c = d ? { x: o.x + s[0], y: o.y + s[1] } : punto(o, s); soltar(S, p); (p.k === 's' ? o.pocc : o.occ)[i] = p.id; p.sit = o.id; p.si = i; p.acc = acc; irA(p, c.x, c.y); }
  const lejos = (S, p, o) => { const q = SALAS[o.t] ? puertaDe(o) : null, v = S.M.campo(q ? q.x : o.x, q ? q.y : o.y)[S.M.N(p.x | 0, p.y | 0)]; return v < 0 ? 999 : v; };
  function mejorSitio(S, p, tipos, peso) {
    let b = null, bv = 1e9; for (const o of [...S.salas, ...S.objs]) { if (!tipos.includes(o.t)) continue; const L = p.k === 's' ? o.pocc : o.occ, f = []; L.forEach((v, i) => v || f.push(i)); if (!f.length) continue; const v = lejos(S, p, o) + (peso ? peso(o) : 0) + azar(S) * 3; if (v < bv) { bv = v; b = [o, uno(S, f)]; } } return bv < 900 ? b : null;
  }
  function mover(S, p, dt, vel) {
    let d = vel * dt, g = 0; const M = S.M; if (p.asc > 0) { p.asc -= dt; return ''; } // dentro del ascensor
    while (d > 0 && g++ < 40) {
      if (p.nx == null) {
        const cx = Math.floor(p.x), cy = Math.floor(p.y), tx = Math.floor(p.tx), ty = Math.floor(p.ty);
        if (cx === tx && cy === ty) { p.nx = p.tx; p.ny = p.ty; p.fin = 1; }
        else {
          const f = M.campo(tx, ty), v = f[M.N(cx, cy)]; if (v < 0) return 'perdido'; const u = M.sube[M.N(cx, cy)]; if (u >= 0 && f[u] === v - 1) { p.x = u % M.W + .5; p.y = (u / M.W | 0) + .5; p.ld = null; p.asc = S.asc.rota ? 4.5 : 1; S.asc.uso += .5; return ''; } let op = null; const des = (p.id * 7) % 4;
          for (let i = 0; i < 4; i++) { const j = (i + des) % 4, [dx, dy] = M.DD[j]; if (cx + dx < 0 || cy + dy < 0 || cx + dx >= M.W || cy + dy >= M.H) continue; if (f[M.N(cx + dx, cy + dy)] === v - 1 && M.pasa(cx, cy, dx, dy)) { op = [dx, dy, j]; if (p.ld === j || p.ld == null) break; } }
          if (!op) return 'perdido'; p.ld = op[2]; const o = ((p.id * 13) % 7 - 3) * .055; p.nx = cx + op[0] + .5 + o; p.ny = cy + op[1] + .5 + o; p.fin = 0;
        }
      }
      const ax = p.nx - p.x, ay = p.ny - p.y, l = Math.hypot(ax, ay); if (Math.abs(ax - ay) > .02) p.dir = ax - ay > 0 ? 1 : -1; p.esp2 = ax + ay < -.01 ? 1 : 0;
      if (l <= d) { p.x = p.nx; p.y = p.ny; d -= l; p.nx = null; if (p.fin) { p.fin = 0; return 'llega'; } } else { p.x += ax / l * d; p.y += ay / l * d; d = 0; }
    }
    p.paso += dt * vel * 3.2; return '';
  }

  // ---------- Residentes y visitantes ----------
  const VR = 2.9, VS = 4.4, OCIO = { patio: 1.2, huerto: 1, cine: 2, cafeteria: .6 };
  function salaPara(S, p) { // la mejor cola para lo que necesita ahora
    const tipos = p.ach.diag < 100 ? ['consulta', 'camilla'] : [ACHAQUES[p.ach.t].sala]; let b = null, bv = 1e9;
    for (const o of S.salas) { if (!tipos.includes(o.t)) continue; const v = o.cola.length * 7 + lejos(S, p, o) * .5 + (o.rota ? 60 : 0) + (o.pocc.some(x => x) ? 0 : 6) + (p.ult === o.id && tipos.length > 1 ? 6 : 0); if (v < bv && lejos(S, p, o) < 900) { bv = v; b = o; } } return b;
  }
  function ponerCola(S, p, o) { soltar(S, p); p.col = o.id; if (p.urg) o.cola.splice(o.cola.findIndex(id => { const q = quien(S, id); return !q || !q.urg; }) < 0 ? o.cola.length : o.cola.findIndex(id => { const q = quien(S, id); return !q || !q.urg; }), 0, p.id); else o.cola.push(p.id); p.est = 'cola'; p.ci = -1; p.listo = 0; p.falta = ''; }
  function marchar(S, p) { soltar(S, p); p.acc = 'sale'; const q = parada(S); irA(p, q.x, q.y); }
  function vivir(S, p, dt) {
    if (p.est === 'fuera') return; const f = dt / DIA, noche = esNoche(S), vis = p.k === 'v', usu = vis && p.usu, M = S.M, casilla = M.N(p.x | 0, p.y | 0), dormido = p.acc === 'duerme' && p.est === 'usa';
    if (!vis) {
      p.com = lim(p.com - 92 * f * (dormido ? .4 : 1) * (tiene(S, 'croq') ? .85 : 1), 0, 100); p.cui = lim(p.cui - 78 * f * p.dep * (dormido ? .4 : 1), 0, 100); p.oci = lim(p.oci - 84 * f * (dormido ? 0 : 1), 0, 100); if (!dormido) p.des = lim(p.des - 62 * f, 0, 100);
      if (p.cui < 52 && !p.atiende) p.pide = 1; if (!p.ach && !noche && (p.prox -= dt) <= 0) { nuevoAchaque(S, p); p.prox = (70 + azar(S) * 80) * (S.def.achx || 1); }
    }
    if (usu) { p.com = lim(p.com - 70 * f, 0, 100); p.oci = lim(p.oci - 60 * f, 0, 100); }
    if (p.bar > 0) { p.bar = Math.max(0, p.bar - dt * .85); if (p.est === 'cola' || p.est === 'usa' && ['ocio', 'estar', 'come', 'espera', 'taller', 'visita'].includes(p.acc)) soltar(S, p); }
    if (p.ach && p.acc !== 'servicio' && p.acc !== 'sale') { const ban = S.objs.some(o => o.t === 'banco' && Math.abs(o.x + .5 - p.x) + Math.abs(o.y + .5 - p.y) < 2.4); p.pac = lim(p.pac - dt * (vis ? 1.55 : .8) * (ban ? .55 : 1) * (S.tranq ? .55 : 1) * (p.ach.t === 'tension' ? 1.25 : 1), 0, 100); if (vis && p.pac <= 0) { S.idos++; S.fama = lim(S.fama - .35, 0, 100); efecto(S, p.x, p.y, '¡Me voy!', 'mal'); if (usu) confia(S, p, -16); marchar(S, p); } }

    if (p.acc === 'espera' && usu && bloque(S) >= 0) p.acc = 'taller'; // ya estaba sentado cuando ha empezado
    if (p.est === 'cola') {
      const o = lugar(S, p.col), i = o ? o.cola.indexOf(p.id) : -1; if (i < 0) { p.col = 0; soltar(S, p); return; }
      if (!vis && (p.com < 14 || noche && !p.listo) || p.ach == null) { soltar(S, p); return; }
      if (p.ci !== i) { p.ci = i; const F = filaDe(S, o), q = F[Math.min(i, F.length - 1)], j = i >= F.length ? ((p.id % 5) - 2) * .12 : 0; p.tx = q.x + j; p.ty = q.y + j; p.nx = null; p.anda = 1; }
      if (p.anda) { const r = mover(S, p, dt, VR); if (r === 'llega') { p.anda = 0; p.listo = 1; } if (r === 'perdido') { soltar(S, p); p.t = 1; } if (Math.hypot(p.tx - p.x, p.ty - p.y) < 1.6) p.listo = 1; }
    } else if (p.est === 'anda') {
      const r = mover(S, p, dt, (p.look.ayuda === 'andador' ? VR * .85 : VR) * (usu ? 1.3 : 1));
      if (r === 'perdido') { const sale = p.acc === 'sale'; soltar(S, p); p.t = 1; if (sale) p.fuera = 1; else if (M.tapa[casilla]) { const e = entrada(S); p.x = e.x; p.y = e.y; } }
      if (r === 'llega') { p.est = 'usa'; const o = p.sit && lugar(S, p.sit); p.t = { come: 6, ocio: 8, duerme: 3, estar: 5, pasea: 1, espera: 6, servicio: o ? SALAS[o.t].t : 5, bano: 5, taller: 2, visita: 2, viaje: 9, noct: 2.5, baila: 8 }[p.acc] || 3; if (p.acc === 'sale') p.fuera = 1; if (p.acc === 'come') servir(S, p); }
    } else if (p.est === 'usa') {
      if (p.acc === 'servicio') return; p.t -= dt; let sigue = false;
      if (p.acc === 'come') p.com = lim(p.com + 13 * dt * (.35 + .65 * comidaCalidad(S)) * (p.plato == null ? 1 : p.plato), 0, 100);
      if (p.acc === 'ocio') { const o = lugar(S, p.sit), an = o && o.t === 'salon' && o.pocc[0] && (quien(S, o.pocc[0]) || {}).est === 'usa'; p.oci = lim(p.oci + dt * (4.4 + (an ? 4.4 : 0) + (o ? OCIO[o.t] || 0 : 0) + (o && o.t === 'cine' && hora(S) > 16 ? 3 : 0)), 0, 100); if (o && o.t === 'biblioteca') p.des = lim(p.des + dt * 2.4, 0, 100); if (o && o.t === 'cafeteria') { p.com = lim(p.com + dt * 1.6, 0, 100); if (o.pocc.some(x => x) && p.t <= 0) { S.caja += 14; S.acum.dia += 14; efecto(S, p.x, p.y, '+14 €', 'cura'); } } }
      if (p.acc === 'duerme') { p.des = lim(p.des + dt * (tiene(S, 'colchon') ? 9 : 6.5), 0, 100); sigue = noche || p.des < 55; }
      if (p.acc === 'baila') p.oci = lim(p.oci + dt * 4, 0, 100);
      if (p.acc === 'estar') p.des = lim(p.des + dt * 1.2, 0, 100);
      if (p.acc === 'taller') { p.asis = (p.asis || 0) + dt; p.oci = lim(p.oci + dt * 3.4, 0, 100); sigue = bloque(S) >= 0; }
      if (p.acc === 'visita') sigue = !!p.cita;
      if (p.acc === 'bano' && p.t <= 0) { p.bar = Math.max(0, p.bar - 62); efecto(S, p.x, p.y, p.bar ? 'Uf…' : 'Mucho mejor', p.bar ? 'medio' : 'cura'); }
      if (p.t <= 0 && !sigue) soltar(S, p);
    } else {
      p.t -= dt; if (p.t > 0) { return; }
      if (p.bar > 0) { const s = mejorSitio(S, p, ['bano']); if (s) return sentar(S, p, s[0], s[1], 'bano'); if (azar(S) < .3) mancha(S, p.x, p.y); p.sat = lim(p.sat - 2, 0, 100); return pasear(S, p, 'apuro'); }
      if (usu) return decideUsuario(S, p);
      if (vis) {
        if (!p.ach || noche) { if (p.ach) { S.idos++; S.fama = lim(S.fama - .15, 0, 100); } return marchar(S, p); }
        const o = salaPara(S, p); if (o && (o.cola.length < 5 || p.urg)) return ponerCola(S, p, o); p.falta = o ? '' : p.ach.diag < 100 ? 'consulta' : ACHAQUES[p.ach.t].sala;
        const s = mejorSitio(S, p, ['dia']); if (s) return sentar(S, p, s[0], s[1], 'espera');
      } else {
        for (const g of G.decide) if (g(S, p, noche)) return;
        const h = p.hab && S.salas.find(o => o.id === p.hab);
        if (p.cita) { const o = lugar(S, p.cita.o), q = quien(S, p.cita.f); if (!o || !q) p.cita = 0; else return sentar(S, p, o, p.cita.i, 'visita'); }
        if (!h) { const c = camaLibre(S); if (c) { p.hab = c[0].id; p.cama = c[1]; } }
        if ((noche && p.com > 8 || p.des < 10) && h) return sentar(S, p, h, p.cama, 'duerme');
        if (p.com < (p.ach ? 38 : 58) && cuenta(S, 'cocina')) { const s = mejorSitio(S, p, ['comedor']); if (s) return sentar(S, p, s[0], s[1], 'come'); }
        if (p.ach && !noche) { const o = salaPara(S, p); p.falta = o ? '' : p.ach.diag < 100 ? 'consulta' : ACHAQUES[p.ach.t].sala; if (o && !(o.cola.length > 7 && azar(S) < .6)) return ponerCola(S, p, o); } else p.falta = '';
        if (p.oci < 80 && conF(S, 'furgo') && bloque(S) >= 0 && azar(S) < .4 && S.salas.some(o => o.t === 'dia' && o.occ.filter(x => !x).length > 3)) { const s = mejorSitio(S, p, ['dia']); if (s) return sentar(S, p, s[0], s[1], 'taller'); }
        if (p.oci < 74) { const s = mejorSitio(S, p, S.levante > 0 || clima(S).lluvia > .12 ? ['salon', 'domino', 'biblioteca', 'cine', 'cafeteria'] : ['salon', 'domino', 'patio', 'biblioteca', 'cine', 'cafeteria', 'huerto']); if (s) return sentar(S, p, s[0], s[1], 'ocio'); }
        if (h && azar(S) < .45) return sentar(S, p, h, p.cama, 'estar');
      }
      pasear(S, p, 'pasea');
    }
    if (vis || p.acc === 'sale') return;
    const dm = p.hab && S.salas.find(o => o.id === p.hab), nb = dm ? mueblesDe(dm).st.length : 3, est = S.def.tiempo ? estacion(S) : '', incomodo = est && !M.cli[casilla] && M.den[casilla] ? 7 : 0;
    const obj = .27 * p.com + .2 * p.des + .21 * p.oci + .22 * p.cui + 10 + Math.min(11, M.amb[casilla]) + (nb === 1 ? 4 : nb > 2 ? -3 : 0) + (tiene(S, 'colchon') ? 3 : 0) - Math.min(12, S.mugre.length * .4) - incomodo - (p.ach ? 3 + (100 - p.pac) * .1 : 0) - (p.falta ? 3 : 0) - Math.max(0, (S.precio - 1) * 26) - (p.bos ? 8 : 0) - (p.bar > 0 ? 16 : 0) + (S.fiesta > 0 ? 6 : 0) + G.animo.reduce((a, g) => a + g(S, p), 0);
    p.sat = lim(p.sat + (obj - p.sat) * f * 2.6, 0, 100);
    if (p.sat < 24 && !p.esp && p.acc !== 'sale') { p.mal += dt; if (p.mal > 26) { p.fuera2 = 1; p.hab = 0; aviso(S, p.nom + ' hace la maleta y se va.', 'mal'); S.fama = lim(S.fama - 1.2, 0, 100); efecto(S, p.x, p.y, '¡Adiós!', 'mal'); marchar(S, p); } } else p.mal = Math.max(0, p.mal - dt);
  }
  function pasear(S, p, acc) { const M = S.M, c = M.campo(p.x | 0, p.y | 0); for (let i = 0; i < 8; i++) { const [rx, ry, rw, rh] = uno(S, rects(S)), x = rx + Math.floor(azar(S) * rw), y = ry + Math.floor(azar(S) * rh), k = M.N(x, y); if (M.sala[k] < 0 && !M.tapa[k] && c[k] > 0 && c[k] < 22) { soltar(S, p); p.acc = acc; irA(p, x + .5, y + .5); return; } } p.t = 1; }
  function camaLibre(S) { for (const o of S.salas) if (o.t === 'dorm') { const n = mueblesDe(o).st.length; for (let i = 0; i < n; i++) if (!S.res.some(r => r.hab === o.id && r.cama === i)) return [o, i]; } return null; }

  // ---------- Consultas y curas ----------
  function atender(S, dt) {
    for (const o of S.salas) {
      const d = SALAS[o.t]; if (!d.serv || d.maq && S.apagon > 0) continue; if (o.cola.length) o.cola = o.cola.filter(id => { const p = quien(S, id); return p && p.col === o.id; });
      for (let i = 0; i < o.occ.length; i++) {
        const e = o.pocc[i] && quien(S, o.pocc[i]), esta = e && e.est === 'usa' && e.acc === 'puesto', p = o.occ[i] && quien(S, o.occ[i]);
        if (o.rota) { if (p) { soltar(S, p); p.t = 1; } continue; }
        if (!p) { o.occ[i] = 0; if (esta && o.cola.length) { const c = quien(S, o.cola[0]); if (c && c.listo && c.ach && c.ach.t === 'sordera' && o.cola.length > 1 && azar(S) < .3) { o.cola.push(o.cola.shift()); efecto(S, c.x, c.y, '¿Eh?', 'medio'); } else if (c && c.listo) sentar(S, c, o, i, 'servicio'); } continue; }
        if (p.est !== 'usa' || p.acc !== 'servicio') continue;
        if (esta) { p.t -= dt * (.75 + e.hab * .09) * (e.rasgo === 'fina' ? .85 : 1); if (p.t <= 0) resolver(S, o, p, e); }
      }
    }
  }
  function resolver(S, o, p, e) {
    const d = SALAS[o.t], q = punto(o, mueblesDe(o).st[p.si]); p.ult = o.id; if (!p.ach) return soltar(S, p);
    if (d.serv === 'diag') {
      p.ach.diag += 74 + e.hab * 10 + (e.rasgo === 'cotilla' ? 22 : 0) + (tiene(S, 'lupa') ? 28 : 0) + azar(S) * 12; soltar(S, p);
      if (p.ach.diag >= 100) { efecto(S, q.x, q.y, ACHAQUES[p.ach.t].n, 'diag'); p.pac = Math.min(100, p.pac + 25); } else efecto(S, q.x, q.y, 'Mmm… otra vez', 'medio'); return;
    }
    o.uso += 100 / d.vida * (e.rasgo === 'manazas' ? 1.6 : 1) * (tiene(S, 'aceite') ? .58 : 1) * (S.def.usox || 1);
    if (azar(S) < .6 + e.hab * .075 + (e.rasgo === 'fina' ? .12 : 0) + p.ach.fallos * .15) {
      const a = ACHAQUES[p.ach.t], pago = Math.round(a.pago * (tiene(S, 'receta') ? 1.25 : 1) * (.6 + S.precio * .4)); S.caja += pago; S.acum.curas += pago; S.curas++; S.curasPor[p.ach.t] = (S.curasPor[p.ach.t] || 0) + 1; S.fama = lim(S.fama + .42, 0, 100);
      efecto(S, q.x, q.y, '+' + euros(pago), 'cura'); for (const g of G.cura) g(S, p); p.ach = null; p.urg = 0; p.sat = lim(p.sat + 12, 0, 100); if (S.reto && S.reto.ids && S.reto.ids.includes(p.id)) S.reto.ok++; soltar(S, p); if (p.usu) confia(S, p, 9); else if (p.k === 'v') marchar(S, p);
    } else { p.ach.fallos++; p.sat = lim(p.sat - 4, 0, 100); efecto(S, q.x, q.y, uno(S, ['¡Huy!', 'Casi…', 'Por poco']), 'medio'); soltar(S, p); }
    if (o.uso >= 100) explota(S, o);
  }
  function explota(S, o) { o.uso = 100; o.rota = 1; const cx = o.x + o.w / 2, cy = o.y + o.h / 2; efecto(S, cx, cy, '¡BUM!', 'boom'); for (const id of [...o.occ, ...o.pocc]) { const p = id && quien(S, id); if (p) { p.fijo = 0; soltar(S, p); p.t = 1; } } S.cuentas.bum = (S.cuentas.bum || 0) + 1; for (let i = 0; i < 4; i++) mancha(S, o.x + azar(S) * o.w, o.y + azar(S) * o.h); aviso(S, SALAS[o.t].maq + ': ha explotado. Hace falta un manitas.', 'mal'); S.boom = 1; }

  // ---------- Plantilla ----------
  const comidaHora = h => h > 12 && h < 15.5 || h > 19.5 && h < 22;
  function valorSala(S, e, o) {
    const d = SALAS[o.t]; if (oficio(S, o) !== e.p || o.rota) return -1e9; if (o.t === 'dia') return 36; if (d.serv) { const n = o.cola.length + o.occ.filter((x, i) => x && !o.pocc[i]).length, pers = o.pocc.filter(x => x && x !== e.id).length; return n > pers ? 24 + n * 7 : -35; }
    if (o.t === 'cocina') return 30 + (comidaHora(hora(S)) ? 30 : 0) - o.pocc.filter(x => x && x !== e.id).length * 14; if (o.t === 'taller') return S.inv.cur ? 6 : -40; if (o.t === 'cafeteria') return comidaHora(hora(S)) ? -8 : 8; return 0;
  }
  function buscarPuesto(S, e, minimo = -100) { let b = null, bv = minimo; for (const o of S.salas) { const v0 = valorSala(S, e, o); if (v0 < -1e8) continue; const i = o.pocc.findIndex((x, j) => !x && (!SALAS[o.t].serv || o.occ[j])), j = i >= 0 ? i : o.pocc.indexOf(0); if (j < 0) continue; const v = v0 - lejos(S, e, o) * .35; if (v > bv) { bv = v; b = [o, j, v]; } } return b; }
  function trabajar(S, e, dt) {
    for (const g of G.trabaja) if (g(S, e, dt)) return;
    if (e.est === 'fuera') { e.ene = lim(e.ene - 40 * dt / DIA, 0, 100); return; } // al volante
    const f = dt / DIA, vel = VS * (.88 + e.hab * .04) * (e.rasgo === 'rapida' ? 1.25 : 1) * (tiene(S, 'pantuflas') ? 1.2 : 1) * (e.ene < 15 ? .7 : 1), desc = e.acc === 'descansa' && e.est === 'usa';
    if (!desc) e.ene = lim(e.ene - 58 * f * (e.rasgo === 'tranqui' ? .7 : 1), 0, 100); e.mor = lim(e.mor + f * (e.ene < 12 ? -60 : cuenta(S, 'pers') ? 6 : 1), 0, 100);
    if (e.rasgo === 'canta' && azar(S) < dt * .4) for (const r of S.res) if (Math.hypot(r.x - e.x, r.y - e.y) < 3.2) r.oci = lim(r.oci + 1.6, 0, 100);
    if (e.est === 'anda') {
      if (e.acc === 'cuida') { const r = quien(S, e.ocup); if (!r || r.fuera || r.acc === 'sale') { soltar(S, e); return; } if (Math.hypot(r.x - e.x, r.y - e.y) < .95) { e.est = 'usa'; e.t = 4.2 - e.hab * .3; return; } if ((r.x | 0) !== (e.tx | 0) || (r.y | 0) !== (e.ty | 0)) { e.tx = r.x; e.ty = r.y; e.nx = null; } }
      const r = mover(S, e, dt, vel); if (r === 'perdido') { soltar(S, e); e.fijo = 0; e.t = 1; if (S.M.tapa[S.M.N(e.x | 0, e.y | 0)]) { const q = entrada(S); e.x = q.x; e.y = q.y; } } if (r === 'llega') { e.est = 'usa'; e.t = { limpia: 2.3 - e.hab * .2, riega: 1.4, arregla: 5.6 - e.hab * .6, descansa: 99, puesto: 2, ronda: .8, estudia: 3 }[e.acc] || 2; } return;
    }
    if (e.est === 'usa') {
      e.t -= dt;
      if (e.acc === 'cuida') { if (e.t <= 0) { const r = quien(S, e.ocup), n = Math.max(1, S.res.length); if (r) { r.cui = lim(r.cui + 46 + e.hab * 3 + 14 * Math.min(1, cuenta(S, 'bano') * 12 / n), 0, 100); r.pide = 0; r.sat = lim(r.sat + 1.5, 0, 100); efecto(S, r.x, r.y, '♥', 'amor'); } soltar(S, e); } return; }
      if (e.acc === 'limpia' && e.t <= 0) { S.mugre = S.mugre.filter(m => m.id !== e.tarea); soltar(S, e); return; }
      if (e.acc === 'riega' && e.t <= 0) { const o = lugar(S, e.tarea); if (o) { const seca = o.agua < 15; o.agua = 100; if (seca) rehacer(S); } soltar(S, e); return; }
      if (e.acc === 'arregla' && e.t <= 0) { const o = lugar(S, e.tarea); if (o) { o.uso = 0; o.rota = 0; efecto(S, o.x + o.w / 2, o.y + o.h / 2, 'Como nueva', 'cura'); } soltar(S, e); return; }
      if (e.acc === 'descansa') { e.ene = lim(e.ene + dt * (e.sit ? 7.5 : 2.4) * (e.rasgo === 'cafe' ? 1.3 : 1), 0, 100); if (e.ene > 96) soltar(S, e); return; }
      if (e.acc === 'estudia') { e.xp += dt; if (e.xp > 55 + e.hab * 12) { e.xp = 0; e.hab = Math.min(5, e.hab + 1); e.fijo = 0; efecto(S, e.x, e.y, 'Nivel ' + e.hab, 'cura'); aviso(S, e.nom + ' sube al nivel ' + e.hab + '.', 'bien'); soltar(S, e); } else if (e.ene < 14) soltar(S, e); return; }
      if (e.t > 0) return;
      if (e.acc === 'puesto') {
        const o = lugar(S, e.sit), d = o && SALAS[o.t], con = o && d.serv && o.occ[e.si]; e.t = 1.5; if (con) return; if (e.ene < 20 && !(o && o.t === 'dia' && e.ene > 6) || !o || o.rota) return soltar(S, e); if (o.t === 'dia') return oficio(S, o) === e.p ? 0 : soltar(S, e); if (e.fijo === o.id) return;
        if ((e.p === 'aux' || e.p === 'man') && !o.cola.length) return soltar(S, e); const v = valorSala(S, e, o), m = buscarPuesto(S, e); if (m && m[0] !== o && m[2] > (o.t === 'cocina' ? (o.pocc.filter(x => x).length > 1 ? 10 : comidaHora(hora(S)) ? 200 : 20) : v + 12)) sentar(S, e, m[0], m[1], 'puesto'); return;
      }
      soltar(S, e);
    }
    e.t -= dt; if (e.t > 0) return;
    if (e.ene < 22) { const s = mejorSitio(S, e, ['pers']); if (s) return sentar(S, e, s[0], s[1], 'descansa'); e.est = 'usa'; e.acc = 'descansa'; e.t = 99; return; }
    if (e.fijo) { const o = lugar(S, e.fijo), i = o ? o.pocc.indexOf(0) : -1; if (o && i >= 0 && !o.rota) return sentar(S, e, o, i, o.t === 'aula' ? 'estudia' : 'puesto'); if (!o || o.t === 'aula' && e.hab > 4) e.fijo = 0; }
    const M = S.M, c = M.campo(e.x | 0, e.y | 0);
    if (e.p === 'man') {
      const h = buscarPuesto(S, e, 0); if (h) return sentar(S, e, h[0], h[1], 'puesto');
      let b = null, bv = 1e9; const ot = t => S.plant.some(x => x !== e && x.p === 'man' && x.tarea === t && ['limpia', 'riega', 'arregla'].includes(x.acc));
      for (const o of S.salas) if (SALAS[o.t].maq && (o.rota || o.uso > 58 && !o.occ.some(x => x)) && !ot(o.id)) { const q = puertaDe(o), d = c[M.N(q.x, q.y)]; if (d >= 0 && d - (o.rota ? 80 : 22) < bv) { bv = d - (o.rota ? 80 : 22); b = ['arregla', q.x + .5, q.y + .5, o.id]; } }
      for (const o of S.objs) if (OBJETOS[o.t] && OBJETOS[o.t].planta && o.agua < 34 && !ot(o.id)) for (const [dx, dy] of M.DD) { const x = o.x + dx, y = o.y + dy; if (x < 0 || y < 0 || x >= M.W || y >= M.H) continue; const d = c[M.N(x, y)]; if (d >= 0 && d - 4 < bv) { bv = d - 4; b = ['riega', x + .5, y + .5, o.id]; } }
      for (const m of S.mugre) { if (ot(m.id)) continue; const d = c[M.N(m.x | 0, m.y | 0)]; if (d >= 0 && d < bv) { bv = d; b = ['limpia', m.x, m.y, m.id]; } }
      if (b) { e.acc = b[0]; e.tarea = b[3]; irA(e, b[1], b[2]); return; }
    } else {
      const p = buscarPuesto(S, e, e.p === 'aux' ? 0 : -100); let r = null, rv = 1e9;
      if (e.p === 'aux') { for (const q of S.res) { if (!q.pide || q.atiende || q.fuera || q.est === 'fuera' || q.acc === 'sale' || q.acc === 'servicio') continue; const d = c[M.N(q.x | 0, q.y | 0)]; if (d >= 0 && d + q.cui * .6 < rv) { rv = d + q.cui * .6; r = q; } } if (r && !(p && r.cui > 26 && azar(S) < .75)) { r.atiende = e.id; e.ocup = r.id; e.acc = 'cuida'; irA(e, r.x, r.y); return; } }
      if (p) return sentar(S, e, p[0], p[1], 'puesto');
    }
    pasear(S, e, 'ronda');
  }
  function mancha(S, x, y) { if (S.mugre.length > 36) return; const k = S.M.N(x | 0, y | 0), e = entrada(S); if (S.M.tapa[k] || !S.M.den[k] || S.M.campo(e.x | 0, e.y | 0)[k] < 0) return; S.mugre.push({ id: ++S.uid, x: (x | 0) + .3 + azar(S) * .4, y: (y | 0) + .3 + azar(S) * .4, v: Math.floor(azar(S) * 4) }); }

  // ---------- Sucesos ----------
  const SUCESOS = {
    cole: { q: 'bando', ti: 'Visita del colegio', tx: () => 'Veinticinco niños con un villancico fuera de temporada. Van a representar una función y se les ha olvidado el texto. ¿Les apuntas?', op: [['Que pasen', S => { S.juego = { t: 'funcion' }; }], ['Mejor otro día', S => { S.fama = lim(S.fama - 1, 0, 100); }]] },
    feria: { q: 'bando', ti: 'Es la semana de la Feria', tx: () => 'Piden caseta, farolillos y un volumen que se oiga desde el pueblo de al lado.', op: [['Montar caseta (900 €)', S => { S.caja -= 900; S.juego = { t: 'baile', m: 'feria' }; }], ['Sevillanas en la radio', S => S.res.forEach(r => { r.oci = lim(r.oci + 20, 0, 100); })]] },
    alcaldesa: { q: 'bando', ti: 'Viene la alcaldesa', tx: () => 'Quiere cortar una cinta. Da igual cuál. Mira los pasillos, las colas y las caras.', op: [['Que venga', S => visita(S, 'bando')], ['Hay obras', S => { S.fama = lim(S.fama - 1, 0, 100); }]] },
    inspeccion: { q: 'baremo', ti: 'Inspección', tx: () => 'He traído la cinta métrica, el termómetro y el gesto. Empezamos por los rincones.', op: [['Adelante, inspectora', S => visita(S, 'baremo')]] },
    levante: { q: 'reme', ti: 'Salta el levante', tx: () => 'Este viento despeina hasta las ideas. Hoy nadie sale al patio y se va a colar polvo por todas partes.', op: [['Cerrar ventanas', S => { S.levante = DIA * .7; for (let i = 0; i < 9; i++) { const [x, y, w, h] = uno(S, rects(S)); mancha(S, x + azar(S) * w, y + azar(S) * h); } }]] },
    palomas: { q: 'reme', ti: '¡Palomas!', tx: () => 'Se ha colado una bandada. Tócalas para espantarlas antes de que lo pongan todo perdido.', op: [['A por ellas', S => { S.palomas = []; for (let i = 0; i < 7; i++) { const [x, y, w, h] = uno(S, rects(S)); S.palomas.push({ id: ++S.uid, x: x + azar(S) * w, y: y + azar(S) * h, t: 2 + azar(S) * 6 }); } }]] },
    aumento: { q: 'emp', ti: 'Quiere hablar contigo', si: S => S.plant.length > 2, pre: S => { const e = [...S.plant].sort((a, b) => b.hab * 10 - b.mor * .1 - a.hab * 10 + a.mor * .1)[0]; S.dato = e.id; }, tx: S => { const e = quien(S, S.dato); return e ? `${e.nom} pide un aumento del 15 %. Dice que en otros sitios le ponen fruta.` : 'Falsa alarma.'; }, op: [['Concederlo', S => { const e = quien(S, S.dato); if (e) { e.sueldo = Math.round(e.sueldo * 1.15); e.mor = 100; } }], ['Ofrecer fruta', S => { const e = quien(S, S.dato); if (e) { e.mor = lim(e.mor - 35, 0, 100); if (e.mor < 25) { aviso(S, e.nom + ' se marcha. Se ha llevado la fruta.', 'mal'); despedir(S, e.id); } } }]] },
    rival: { q: 'ladrillo', ti: 'Una visita de cortesía', si: S => S.plant.length > 3, pre: S => { const L = S.plant.filter(e => e.hab > 1); S.dato = (uno(S, L.length ? L : S.plant)).id; }, tx: S => { const e = quien(S, S.dato); return e ? `Vengo a llevarme a ${e.nom}. En Residencias Ladrillo pagamos más y preguntamos menos.` : 'Volveré.'; }, op: [['Subirle el sueldo un 20 %', S => { const e = quien(S, S.dato); if (e) { e.sueldo = Math.round(e.sueldo * 1.2); e.mor = 100; aviso(S, e.nom + ' se queda. Don Próspero se va dando un portazo giratorio.', 'bien'); } }], ['Que se vaya', S => { const e = quien(S, S.dato); if (e) { aviso(S, e.nom + ' se pasa a Residencias Ladrillo.', 'mal'); despedir(S, e.id); } }]] },
    excursion: { q: 'reme', ti: 'Autobús averiado', si: S => S.ach.some(a => cuenta(S, ACHAQUES[a].sala)), pre: S => { S.dato = uno(S, S.ach.filter(a => cuenta(S, ACHAQUES[a].sala))); }, tx: S => `Se ha parado un autobús en la puerta y vienen todos con lo mismo: ${ACHAQUES[S.dato].n.toLowerCase()}. Si curas a la mayoría a tiempo, pagan muy bien.`, op: [['¡Que entren!', S => { const n = 4 + Math.min(4, Math.floor(S.res.length / 7)), ids = []; for (let i = 0; i < n; i++) { const p = mayor(S, 'v'), q = parada(S); p.x = q.x - azar(S) * 2; p.y = q.y; nuevoAchaque(S, p, S.dato); p.ach.diag = 100; p.pac = 260; S.vis.push(p); ids.push(p.id); } S.reto = { t: 'excursion', ids, ok: 0, tot: n, fin: 62 + n * 5, max: 62 + n * 5, premio: n * 350 }; }], ['Que llamen a la grúa', S => { S.fama = lim(S.fama - 2, 0, 100); }]] },
    bostezo: { q: 'reme', ti: 'Bostezo contagioso', si: S => S.res.length > 7, tx: () => 'Uno bosteza, el de al lado también, y en una hora no queda nadie despierto. Tócalos para darles café antes de que llegue la inspectora.', op: [['Preparar cafeteras', S => { const L = [...S.res]; for (let i = 0; i < 3 && L.length; i++) L.splice(Math.floor(azar(S) * L.length), 1)[0].bos = 6; S.reto = { t: 'bostezo', fin: 48, max: 48, ok: 0, tot: 0, premio: 1800 }; }]] },
    ensaladilla: { q: 'reme', ti: 'La ensaladilla sospechosa', si: S => conF(S, 'cocina') && cuenta(S, 'cocina') && S.res.length > 4 && raciones(S) > 9, tx: () => 'He abierto la nevera y la ensaladilla me ha devuelto el saludo. Tú dirás.', op: [['Tirarla (8 raciones)', S => { gastar(S, 8); S.coc.tirado += 8; }], ['Disimularla con perejil', S => { if (azar(S) < .55) { const L = [...S.res]; for (let i = 0; i < 4 && L.length; i++) L.splice(Math.floor(azar(S) * L.length), 1)[0].bar = 100; aviso(S, 'El perejil no ha engañado a nadie.', 'mal'); } else { S.res.forEach(r => { r.sat = lim(r.sat + 3, 0, 100); }); aviso(S, 'Han repetido ensaladilla. No preguntes.', 'bien'); } }]] },
    duelo: { q: 'ladrillo', ti: 'Duelo de croquetas', si: S => conF(S, 'cocina') && cuantos(S, 'coc') && cuenta(S, 'cocina'), tx: () => 'Mis croquetas contra las tuyas, en la plaza y con jurado. El jurado lo pongo yo. Es mi primo.', op: [['Acepto', S => { S.duelo = { rival: 7 + Math.floor(azar(S) * 3) + (S.nivel === 'libre' || S.nivel > 5 ? 1 : 0) }; }], ['Hoy no hay aceite', S => { S.fama = lim(S.fama - 1.5, 0, 100); }]] },
    verdura: { q: 'emp', ti: 'Una alergia repentina', si: S => conF(S, 'cocina') && S.res.some(r => !r.dieta && !r.esp), pre: S => { S.dato = uno(S, S.res.filter(r => !r.dieta && !r.esp)).id; }, tx: S => { const p = quien(S, S.dato); return p ? `${p.nom} asegura que es ${p.f ? 'alérgica' : 'alérgico'} a la verdura. A toda. Desde esta mañana, que había acelgas.` : 'Falsa alarma. Había tortilla.'; }, op: [['Hacerle caso', S => { const p = quien(S, S.dato); if (p) { p.dieta = 'verdura'; p.sat = lim(p.sat + 10, 0, 100); } }], ['Una acelga pequeñita', S => { const p = quien(S, S.dato); if (!p) return; const b = azar(S) < .5; p.sat = lim(p.sat + (b ? 14 : -12), 0, 100); aviso(S, b ? p.nom + ' ha repetido acelgas. Se cura en salud.' : p.nom + ' ha fingido un desmayo con mucho arte.', b ? 'bien' : 'mal'); }]] },
    brote: { q: 'reme', ti: 'Barrigas en huelga', tx: S => `Hay ${enfermos(S).length} personas corriendo al baño a la vez, y la inspectora viene de camino. He tirado lo que quedaba. Toca a cada una para darle manzanilla.`, op: [['¡Manzanilla para todos!', S => { tirar(S); S.coc.brotes++; S.coc.sinb = 0; S.reto = { t: 'barriga', fin: 62, max: 62, ok: 0, tot: enfermos(S).length, premio: 700 }; }]] },
    domingo: { q: 'hija', ti: 'Domingo de visita', tx: S => `Venimos ${S.fa.hoy} familias, con niños, túperes y preguntas. ¿Hay dónde sentarse?`, op: [['Abrir la puerta', () => { }], ['Café y pastas (300 €)', S => { S.caja -= 300; S.fa.pastas = 1; }]] },
    quedarse: { q: 'emp', ti: 'Quiere quedarse', tx: S => { const p = quien(S, S.dato); return p ? `${p.nom} viene cada día al centro. Hoy ha traído una maleta pequeña, por si acaso. Pregunta si hay cama.` : 'Se lo ha pensado mejor.'; }, op: [['Claro que sí', S => mudanza(S)], ['Todavía no', S => { const p = quien(S, S.dato), u = p && deUsuario(S, p); if (u) u.conf = 60; }]] },
    nuevo: { q: 'ach', ti: '', tx: S => ACHAQUES[S.dato].d + ' ' + ACHAQUES[S.dato].c, op: [['Apuntado', () => { }]] },
    resultado: { q: 'info', tx: S => S.info.tx, op: [['De acuerdo', () => { }]] }
  };
  function lanza(S, k) { const d = SUCESOS[k]; if (d.pre) d.pre(S); S.suceso = k; }
  const opciones = (S, k = S.suceso) => { const d = SUCESOS[k]; return typeof d.op === 'function' ? d.op(S) : d.op; };
  // Un respiro entre una carta y la siguiente. Lo que es consecuencia directa de una decisión no espera
  const HUECO = 20, aliento = S => { S.hueco = HUECO; }, libre = S => !(S.hueco > 0);
  function decidir(S, i) { const d = SUCESOS[S.suceso]; if (!d) return; const L = opciones(S); aliento(S); S.suceso = ''; (L[i] || L[0])[1](S); }
  function resultado(S, q, ti, tx) { S.info = { q, ti, tx }; if (S.suceso) S.pend = 1; else S.suceso = 'resultado'; }
  function visita(S, quienEs) {
    const e = entrada(S), M = S.M, c = M.campo(e.x | 0, e.y | 0), L = []; for (const o of S.salas) { const p = puertaDe(o); if (p && c[M.N(p.fx, p.fy)] >= 0) L.push({ x: p.fx + .5, y: p.fy + .5, o: o.id }); }
    const ruta = []; for (let i = 0; i < 6 && L.length; i++) ruta.push(L.splice(Math.floor(azar(S) * L.length), 1)[0]); ruta.sort((a, b) => c[M.N(a.x | 0, a.y | 0)] - c[M.N(b.x | 0, b.y | 0)]);
    S.visita = { id: ++S.uid, k: 'i', quien: quienEs, x: e.x, y: e.y, ruta, i: 0, est: 'libre', t: .5, dir: 1, paso: 0, pts: 0, vistos: 0, notas: {} };
  }
  function pasoVisita(S, v, dt) {
    if (v.est === 'anda') { const r = mover(S, v, dt, 2.6); if (r === 'llega') { v.est = 'mira'; v.t = 2.4; } if (r === 'perdido') { v.i++; v.est = 'libre'; v.t = .1; } return; }
    v.t -= dt; if (v.t > 0) return;
    if (v.est === 'mira' && v.i < v.ruta.length) {
      const o = lugar(S, v.ruta[v.i].o), su = S.mugre.filter(m => Math.hypot(m.x - v.x, m.y - v.y) < 4.5).length, ce = S.res.filter(r => Math.hypot(r.x - v.x, r.y - v.y) < 5), sa = ce.length ? ce.reduce((a, r) => a + r.sat, 0) / ce.length : satisfaccion(S); let n = 0;
      if (su > 2) v.notas.mugre = 1; else n++; if (sa < 52) v.notas.caras = 1; else n++; if (o && o.cola && o.cola.length > 4) v.notas.colas = 1; else n++; if (o && o.rota) v.notas.rota = 1; else n++; if (o && ['cocina', 'despensa', 'comedor'].includes(o.t) && malas(S)) { v.notas.olor = 1; n = Math.max(0, n - 2); } v.pts += n; v.vistos += 4; efecto(S, v.x, v.y, n === 4 ? 'Bien' : n > 2 ? 'Mmm…' : 'Mal', n === 4 ? 'cura' : n > 2 ? 'medio' : 'mal'); v.i++;
    } else if (v.est === 'mira') return finVisita(S, v);
    const q = v.i < v.ruta.length ? v.ruta[v.i] : entrada(S); irA(v, q.x, q.y); if (v.i >= v.ruta.length) v.i = 99;
  }
  function finVisita(S, v) {
    S.visita = null; if (G.visita[v.quien]) return G.visita[v.quien](S, v, v.vistos ? v.pts / v.vistos : .5); const n = v.vistos ? v.pts / v.vistos : .5, q = { mugre: 'suciedad en los pasillos', caras: 'caras largas', colas: 'colas de procesión', rota: 'una máquina echando humo', olor: 'algo en la cocina que me ha mirado' }, L = Object.keys(v.notas).map(k => q[k]), p = L.length ? 'He visto ' + L.join(', ').replace(/, ([^,]*)$/, ' y $1') + '.' : 'No he encontrado nada que reprochar, y lo he intentado.';
    if (n > .84) { const m = v.quien === 'baremo' ? 1000 : 1400; S.caja += m; S.fama = lim(S.fama + 5, 0, 100); resultado(S, v.quien, v.quien === 'baremo' ? 'Apta. Y me fastidia' : '¡Qué maravilla!', p + ` Te corresponde una ayuda de ${euros(m)}.`); }
    else if (n > .62) { S.fama = lim(S.fama + 1, 0, 100); resultado(S, v.quien, 'Aceptable', p + ' Volveré.'); }
    else { const m = v.quien === 'baremo' ? 1200 : 0; S.caja -= m; S.fama = lim(S.fama - 5, 0, 100); resultado(S, v.quien, v.quien === 'baremo' ? 'Esto no puede ser' : 'Qué disgusto', p + (m ? ` Son ${euros(m)} de multa.` : ' No pienso cortar ninguna cinta.')); }
  }
  function pasoReto(S, dt) {
    const r = S.reto; if (!r) return; r.fin -= dt * (S.tranq ? .6 : 1); if (G.reto[r.t]) return G.reto[r.t](S, r, dt);
    if (r.t === 'excursion') { const quedan = r.ids.filter(id => S.vis.some(p => p.id === id && p.ach)).length; if (r.fin <= 0 || !quedan) { const b = r.ok >= Math.ceil(r.tot * .7); S.reto = null; if (b) { S.caja += r.premio; S.fama = lim(S.fama + 6, 0, 100); } else S.fama = lim(S.fama - 4, 0, 100); resultado(S, 'reme', b ? '¡Autobús despachado!' : 'El autobús se va enfadado', `Curados ${r.ok} de ${r.tot}. ` + (b ? `La compañía paga ${euros(r.premio)} y te recomienda.` : 'Han escrito una reseña. Larga.')); } }
    else if (r.t === 'barriga') { const L = enfermos(S); r.tot = L.length; if (!L.length || r.fin <= 0) { const b = !L.length; S.reto = null; S.coc.brote = 0; if (b) { S.caja += r.premio; S.fama = lim(S.fama + 3, 0, 100); } else { S.caja -= 900; S.fama = lim(S.fama - 5, 0, 100); L.forEach(p => { p.bar = Math.min(p.bar, 30); }); } resultado(S, b ? 'reme' : 'baremo', b ? 'Todos en pie' : 'Los he encontrado en la cola del baño', b ? `Cuando ha llegado la inspectora, aquí no había pasado nada. El centro de salud manda ${euros(r.premio)} por la rapidez.` : 'Nunca había visto una cola tan motivada. 900 € de multa.'); } }
    else { const L = S.res.filter(p => p.bos); r.tot = L.length; for (const p of L) { p.bos -= dt; if (p.bos <= 0) { p.bos = 5 + azar(S) * 4; const v = S.res.filter(q => !q.bos && !q.cafe && Math.hypot(q.x - p.x, q.y - p.y) < 3); if (v.length) { uno(S, v).bos = 5 + azar(S) * 4; } } } if (!L.length || r.fin <= 0) { const b = !L.length; S.reto = null; S.res.forEach(p => { p.bos = 0; p.cafe = 0; }); if (b) { S.caja += r.premio; S.fama = lim(S.fama + 5, 0, 100); } else { S.caja -= 900; S.fama = lim(S.fama - 5, 0, 100); } resultado(S, b ? 'reme' : 'baremo', b ? 'Todos despiertos' : 'Los he encontrado roncando', b ? `Ni un bostezo cuando ha llegado la inspectora. Premio de ${euros(r.premio)}.` : 'Todo el salón en siesta colectiva a las once de la mañana. 900 € de multa.'); } }
  }
  function tocarBostezo(S, p) { if (!p.bos) return false; p.bos = 0; p.cafe = 1; efecto(S, p.x, p.y, '¡Café!', 'cura'); return true; }
  function espantar(S, id) { const i = S.palomas.findIndex(p => p.id === id); if (i < 0) return false; const p = S.palomas[i]; S.palomas.splice(i, 1); S.cuentas.palomas = (S.cuentas.palomas || 0) + 1; S.caja += 40; efecto(S, p.x, p.y, '+40 €', 'cura'); return true; }

  // ---------- Comida ----------
  const raciones = S => S.coc.lotes.reduce((a, l) => a + (l.mala ? 0 : l.n), 0), malas = S => S.coc.lotes.reduce((a, l) => a + (l.mala ? l.n : 0), 0), enfermos = S => [...S.res, ...S.vis].filter(p => p.bar > 0 && !p.fuera && p.acc !== 'sale');
  const necesidad = S => Math.max(10, Math.ceil(S.res.length * 1.9 + S.cd.usu.length)); // raciones al mes
  const frio = S => S.salas.reduce((a, o) => a + (o.t === 'despensa' ? o.w * o.h * 8 : 0), 0); // raciones que caben en la despensa
  const dietistas = S => S.plant.reduce((a, e) => a + (e.p === 'coc' ? 2 + e.hab : 0), 0), conDieta = S => S.res.filter(r => r.dieta).length;
  const precioPedido = (S, tam = S.coc.tam) => { const n = Math.ceil(necesidad(S) * PEDIDOS[tam].k); return [n, Math.round(n * MENUS[S.coc.menu].pr * PEDIDOS[tam].pr)]; };
  function pedir(S) { if (S.coc.ped) return 'Ya viene un pedido de camino'; const [n, c] = precioPedido(S); if (S.caja - c < -1500) return 'No llega el dinero'; S.caja -= c; S.acum.comida += c; S.coc.ped = 5; S.coc.pn = n; return ''; }
  function gastar(S, n) { for (const l of [...S.coc.lotes]) { if (l.mala) continue; const q = Math.min(n, l.n); l.n -= q; n -= q; if (!l.n) S.coc.lotes.splice(S.coc.lotes.indexOf(l), 1); if (n <= 0) return; } }
  function tirar(S) { const n = malas(S); S.coc.lotes = S.coc.lotes.filter(l => !l.mala); S.coc.tirado += n; S.coc.olor = 0; return n; }
  const guardaComida = (S, n) => { if (n > 0) S.coc.lotes.push({ n, v: DIA * 1.45, m: DIA * 1.45 }); };
  function comida(S, dt) {
    if (!conF(S, 'cocina') || !cuenta(S, 'cocina')) return; const c = S.coc, k = S.salas.find(o => o.t === 'cocina'), cx = k.x + k.w / 2, cy = k.y + k.h / 2;
    if (c.ped > 0 && (c.ped -= dt) <= 0) { c.ped = 0; guardaComida(S, c.pn); efecto(S, cx, cy, `+${c.pn} raciones`, 'cura'); S.reparto = 1; }
    let sitio = frio(S); const calor = S.def.tiempo && estacion(S) === 'calor' ? 1.7 : 1;
    for (const l of [...c.lotes]) {
      if (l.mala) continue; const dentro = sitio >= l.n * .5; sitio -= l.n; l.f = dentro ? 1 : 0; l.v -= dt * (dentro ? .42 : calor); if (l.v > 0) continue;
      l.mala = 1; const L = S.plant.filter(e => e.p === 'coc'), e = L.sort((a, b) => b.hab - a.hab)[0]; if (e && azar(S) < .3 + e.hab * .12 + (e.rasgo === 'fina' ? .15 : 0)) { c.lotes.splice(c.lotes.indexOf(l), 1); c.tirado += l.n; aviso(S, `${e.nom} ha tirado ${l.n} raciones pasadas de fecha.`, 'mal'); efecto(S, cx, cy, `−${l.n} raciones`, 'gasto'); }
    }
    c.olor = malas(S) ? c.olor + dt : 0; if (c.auto && !c.ped && (S.res.length || S.cd.usu.length) && raciones(S) < necesidad(S) * .3 && (c.t -= dt) <= 0) { c.t = 2; pedir(S); }
    const L = enfermos(S); if (L.length) c.mesBar = 1; if (L.length >= 3 && !c.brote && !S.reto && !S.visita && !S.suceso) { c.brote = 1; lanza(S, 'brote'); } else if (!L.length && !S.reto) c.brote = 0;
  }
  function servir(S, p) { // se sienta a la mesa: qué le ponen
    p.plato = 1; if (!conF(S, 'cocina')) return; const c = S.coc, l = c.lotes[0], m = MENUS[c.menu]; c.platos++;
    if (!l) { c.platos--; c.sin++; p.plato = .2; p.sat = lim(p.sat - 5, 0, 100); return efecto(S, p.x, p.y, 'No queda nada', 'mal'); }
    if (--l.n <= 0) c.lotes.shift(); p.plato = m.com; p.sat = lim(p.sat + m.sat * .7, 0, 100); if (l.mala && azar(S) < .5) { p.bar = 100; efecto(S, p.x, p.y, 'Huy, huy, huy', 'mal'); }
    if (p.dieta && conDieta(S) > dietistas(S) && azar(S) < .5) { p.sat = lim(p.sat - 5, 0, 100); efecto(S, p.x, p.y, DIETAS[p.dieta].q, 'mal'); }
  }
  function manzanilla(S, p) { if (!(p.bar > 0)) return false; p.bar = Math.max(0, p.bar - 50); S.caja -= 5; efecto(S, p.x, p.y, p.bar ? 'Manzanilla' : 'Mano de santo', 'cura'); if (!p.bar && S.reto && S.reto.t === 'barriga') S.reto.ok++; return true; }
  function finDuelo(S, doradas) { aliento(S);
    const r = S.duelo; if (!r) return; S.duelo = null; const e = S.plant.filter(p => p.p === 'coc').sort((a, b) => b.hab - a.hab)[0], extra = e ? Math.ceil(e.hab / 2) : 0, n = doradas + extra, g = n > r.rival; if (g) { S.duelos++; S.caja += 1500; S.fama = lim(S.fama + 5, 0, 100); } else S.fama = lim(S.fama - 2, 0, 100);
    resultado(S, 'ladrillo', g ? 'Ha ganado tu cocina' : 'Gana Ladrillo', `Tú, ${doradas} doradas${e ? ` y ${extra} de propina por la mano de ${e.nom}` : ''}. Yo, ${r.rival}. ` + (g ? 'El jurado ha pedido la receta. Mi primo también. Toma tus 1.500 €.' : 'El secreto es la bechamel. Y el primo.'));
  }

  // ---------- Centro de día ----------
  const FIN = 18.6, bloque = (S, antes = 0) => { const h = hora(S); return h >= 10 - antes && h < 13.4 ? 0 : h >= 15.6 - antes && h < FIN ? 1 : -1; }; // «antes»: para que quien lo lleva llegue con tiempo
  const hayUsuarios = S => S.vis.some(p => p.usu && !p.fuera), asientosDia = S => S.salas.reduce((a, o) => a + (o.t === 'dia' ? o.occ.length : 0), 0), plazasDia = S => Math.min(RUTAS[S.cd.ruta].cab * Math.min(S.cd.vans, cuantos(S, 'con')), asientosDia(S));
  // Quién hace falta en cada sala. En el centro de día depende del taller y de la hora
  const oficio = (S, o) => { if (o.t !== 'dia') return SALAS[o.t].quien; if (!conF(S, 'furgo')) return ''; const b = bloque(S, .7); if (b >= 0) return hayUsuarios(S) || o.occ.some(x => x) ? (TALLERES[S.cd.tal[b]] || {}).quien : ''; return hora(S) >= FIN && S.vis.some(p => p.usu && p.recoge) ? 'aux' : ''; };
  const deUsuario = (S, p) => S.cd.usu.find(u => u.id === p.usu), confia = (S, p, n) => { const u = deUsuario(S, p); if (u) u.conf = lim(u.conf + n, 0, 100); };
  function altaUsuario(S) { const p = mayor(S, 'v'); S.cd.usu.push({ id: p.id, nom: p.nom, f: p.f, edad: p.edad, look: p.look, conf: 30 + Math.floor(azar(S) * 15) }); }
  function traer(S, L) {
    const q = parada(S), r = RUTAS[S.cd.ruta], con = S.ach.filter(a => cuenta(S, ACHAQUES[a].sala)); L.forEach((u, i) => { const p = mayor(S, 'v'); Object.assign(p, { nom: u.nom, f: u.f, edad: u.edad, look: u.look, dieta: '', usu: u.id, x: q.x - (i % 4) * .5, y: q.y, com: 62, oci: 55, comio: 0, recoge: azar(S) < .25 ? FIN + azar(S) * azar(S) * 4 : 0, t: i * .25 }); if (con.length && cuenta(S, 'consulta') && azar(S) < .3) nuevoAchaque(S, p); S.vis.push(p); });
    if (L.length) { const c = Math.round(L.length * r.pago * (.6 + S.precio * .4)); S.caja += c; S.acum.dia += c; efecto(S, q.x, q.y, '+' + euros(c), 'cura'); }
  }
  function centro(S, dt) {
    if (!conF(S, 'furgo') || !cuenta(S, 'dia')) return; const c = S.cd, h = hora(S), dia = h >= 8, q = parada(S); c.tq -= dt;
    if (dia && h >= 8.4 && h < 12 && c.hoy === 0) {
      const L = S.plant.filter(e => e.p === 'con').slice(0, c.vans), pl = plazasDia(S);
      if (L.length) { const nuevos = 1 + (S.fama > 48 ? 1 : 0) + (S.def.usuarios ? 1 : 0); for (let i = 0; i < nuevos && c.usu.length < pl; i++) altaUsuario(S); c.lista = c.usu.slice(0, pl).map(u => u.id); c.hoy = 1; c.est = 'ruta'; c.vuelta = 0; c.t = c.T = RUTAS[c.ruta].t; for (const e of L) { soltar(S, e); e.est = 'fuera'; e.acc = 'conduce'; e.x = q.x; e.y = q.y; } }
      else if (h > 9.4) { c.hoy = 2; if (!c.usu.length && S.fama > 35) altaUsuario(S); traer(S, c.usu.slice(0, 2)); } // a pie, los que viven cerca
    }
    if (c.est === 'ruta' && (c.t -= dt) <= 0) { if (!c.vuelta) { c.hoy = 2; traer(S, c.usu.filter(u => (c.lista || []).includes(u.id))); } c.est = 'para'; c.t = 2.5; for (const e of S.plant) if (e.est === 'fuera' && e.acc === 'conduce') { e.est = 'libre'; e.acc = ''; e.t = .2; e.x = q.x; e.y = q.y; e.nx = null; } }
    else if (c.est === 'para' && (c.t -= dt) <= 0) c.est = 'base';
    const U = S.vis.filter(p => p.usu && p.acc !== 'sale');
    if (h >= FIN && c.hoy === 2) { c.hoy = 3; for (const p of U) if (!p.recoge && p.acc !== 'servicio') soltar(S, p); }
    if (h >= 20 && c.hoy === 3) { c.hoy = 4; const L = S.plant.filter(e => e.p === 'con').slice(0, c.vans); if (L.length) { c.est = 'ruta'; c.vuelta = 1; c.t = c.T = 5; for (const e of L) { soltar(S, e); e.est = 'fuera'; e.acc = 'conduce'; e.x = q.x; e.y = q.y; } } }
    for (const p of U) if (p.recoge && !p.fam && (h >= p.recoge || !dia)) { const f = familiar(S, 'recoge', p); p.fam = f.id; }
    // talleres
    const b = bloque(S), D = S.salas.filter(o => o.t === 'dia'); if (b !== c.blo) { if (c.blo >= 0) cierraTaller(S, D); c.blo = b; c.dur = c.mon = 0; }
    if (b >= 0 && U.length) { c.dur += dt; if (D.some(o => { const e = o.pocc[0] && quien(S, o.pocc[0]); return e && e.est === 'usa'; })) c.mon += dt; }
    if (c.usu.some(u => u.conf < 12)) { const u = c.usu.find(x => x.conf < 12); c.usu.splice(c.usu.indexOf(u), 1); aviso(S, u.nom + ' se da de baja del centro de día.', 'mal'); S.fama = lim(S.fama - .8, 0, 100); }
    if (c.tq <= 0 && !S.suceso && !S.reto && b >= 0 && libre(S)) { const p = U.find(x => { const u = deUsuario(S, x); return u && u.conf >= 80 && x.acc !== 'servicio'; }); if (p) { c.tq = DIA * .8; S.dato = p.id; lanza(S, 'quedarse'); } }
  }
  function cierraTaller(S, D) {
    const c = S.cd, t = c.tal[c.blo], T = TALLERES[t]; if (!T) return; const G = [...S.vis, ...S.res], L = G.filter(p => p.asis > 1), q = c.dur ? c.mon / c.dur : 0, n = L.length, o = D[0], v = t === c.ult ? .6 : 1; c.ult = t; for (const p of G) p.asis = 0; if (!n || !o) return; const cx = o.x + o.w / 2, cy = o.y + o.h / 2; c.falta = q < .15 ? T.quien : '';
    for (const p of L) if (p.usu) confia(S, p, q < .15 ? -3 : 15 * q * v * (t === 'batallas' ? 1.7 : 1)); if (q < .15) return efecto(S, cx, cy, 'Sin nadie al frente', 'mal'); let tx = '¡Olé!';
    if (t === 'gimnasia') for (const p of L) p.prox += 45 * q; else if (t === 'manual') { const m = Math.round(15 * n * q); S.caja += m; S.acum.dia += m; tx = '+' + euros(m); } else if (t === 'cocina') { const m = Math.round((2 + n * .8) * q); guardaComida(S, m); tx = `+${m} raciones`; } else if (t === 'huerto') { if (cuenta(S, 'patio') || cuenta(S, 'huerto')) { const m = Math.round((1 + n * .6) * q * (cuenta(S, 'huerto') ? 1.6 : 1)); guardaComida(S, m); S.objs.forEach(x => { if (x.agua != null) x.agua = 100; }); rehacer(S); tx = `+${m} raciones`; } else tx = 'Falta un huerto o un patio'; } else if (t === 'musica') for (const p of S.res) { p.oci = lim(p.oci + 24 * q, 0, 100); p.sat = lim(p.sat + 3 * q, 0, 100); }
    efecto(S, cx, cy, tx, 'cura');
  }
  function decideUsuario(S, p) {
    const h = hora(S), noche = esNoche(S) || h < 8, tarde = h >= FIN || noche; if (tarde && !p.recoge) { if (p.ach) confia(S, p, -6); return marchar(S, p); }
    if (tarde) { const s = mejorSitio(S, p, ['dia']); if (s) return sentar(S, p, s[0], s[1], 'espera'); return pasear(S, p, 'pasea'); }
    if (p.ach) { const o = salaPara(S, p); if (o && o.cola.length < 6) return ponerCola(S, p, o); p.falta = o ? '' : p.ach.diag < 100 ? 'consulta' : ACHAQUES[p.ach.t].sala; }
    if (h >= 13.2 && h < 15.2 && !p.comio && cuenta(S, 'cocina')) { const s = mejorSitio(S, p, ['comedor']); if (s) { p.comio = 1; confia(S, p, 3); return sentar(S, p, s[0], s[1], 'come'); } }
    if (bloque(S) >= 0) { const s = mejorSitio(S, p, ['dia']); if (s) return sentar(S, p, s[0], s[1], 'taller'); }
    const s = mejorSitio(S, p, clima(S).lluvia > .12 ? ['dia', 'salon', 'domino'] : p.oci < 70 ? ['salon', 'patio', 'domino', 'dia'] : ['dia', 'patio']); if (s) return sentar(S, p, s[0], s[1], s[0].t === 'dia' ? 'espera' : 'ocio'); pasear(S, p, 'pasea');
  }
  function mudanza(S) { // de usuario a residente
    const p = quien(S, S.dato), u = p && deUsuario(S, p), c = camaLibre(S); if (!u) return; if (!c) { S.cd.tq = DIA * 1.4; return resultado(S, 'reme', 'Sin cama no hay mudanza', 'Le he guardado la maleta en recepción. Haz un dormitorio y volverá a preguntar.'); }
    soltar(S, p); S.vis.splice(S.vis.indexOf(p), 1); S.cd.usu.splice(S.cd.usu.indexOf(u), 1); Object.assign(p, { k: 'r', usu: 0, recoge: 0, hab: c[0].id, cama: c[1], sat: 74, cui: 80, des: 80, prox: 40, falta: '' }); S.res.push(p); S.cd.vecinos++; S.fama = lim(S.fama + 2, 0, 100); efecto(S, p.x, p.y, '¡Me quedo!', 'cura'); aviso(S, p.nom + ' deja la furgoneta y se queda a vivir.', 'bien');
  }
  function comprarFurgo(S) { if (S.cd.vans > 2) return 'No cabe otra en la puerta'; if (S.caja < FURGONETA) return 'No llega el dinero'; S.caja -= FURGONETA; S.cd.vans++; return ''; }

  // ---------- Familias ----------
  function agenda(S) { // cuántas familias vienen hoy
    const a = S.fa, n = S.res.length, x = S.def.familias || 1; a.pastas = 0; a.dom = conF(S, 'familias') && S.mes % (S.def.domingo || 3) === (S.def.domingo || 3) - 1 && n > 3 ? 1 : 0; a.hoy = !conF(S, 'familias') || n < 3 ? 0 : a.dom ? Math.min(12, Math.ceil(n * .4 * Math.sqrt(x))) : Math.max(1, Math.round(n * .13 * x)); a.t = 2;
  }
  function familiar(S, tipo, r) {
    const f = tipo === 'yerno' || tipo === 'nieto' && azar(S) < .5 ? 0 : 1, q = parada(S), corto = r.nom.replace(/^(Doña|Don) /, '').split(' ')[0], m = FAMILIAS[tipo].n, p = base(S, { k: 'f', tipo, f, de: r.id, nom: m[0].toUpperCase() + m.slice(1) + ' ' + corto, x: q.x + azar(S) * .6 - .3, y: q.y, look: { pelo: f ? uno(S, ['melena', 'corto', 'mono']) : uno(S, ['corto', 'rizo', 'corto']), tono: r.look.tono, color: Math.floor(azar(S) * 5), ropa: Math.floor(azar(S) * 8) }, fase: 'llega', nota: 3.1, mot: '', pac: tipo === 'yerno' ? 15 : 26, charla: 0, vida: 24, calma: 0, sosp: tipo === 'prima' && azar(S) < .33 ? 1 : 0, col: 0 }); S.fam.push(p); return p;
  }
  function familias(S, dt) {
    const a = S.fa; if (!conF(S, 'familias') || a.hoy <= 0) return; const f = S.t / DIA; if (f < .06 || esNoche(S)) return; if (a.dom === 1 && !S.suceso && !S.reto && libre(S)) { a.dom = 2; lanza(S, 'domingo'); return; } if (f > .56) { a.hoy = 0; return; }
    if ((a.t -= dt) > 0) return; a.t = a.dom ? 2.4 : 6; a.hoy--; const L = S.res.filter(r => !r.cita && !r.esp && r.est !== 'fuera' && !S.fam.some(q => q.de === r.id)); if (!L.length) return; const r = uno(S, L), z = azar(S); familiar(S, z < .36 ? 'hija' : z < .66 ? 'yerno' : 'prima', r); S.llegaF = 1; if (azar(S) < (a.dom ? .5 : .3)) familiar(S, 'nieto', r);
  }
  function resena(S, p, r) {
    const a = S.fa, su = S.mugre.filter(m => Math.hypot(m.x - p.x, m.y - p.y) < 4.5).length; let n = p.nota + (r.sat - 50) / 17 + (a.pastas ? .6 : 0) - (S.precio > 1.2 ? .4 : 0), mot = p.mot; if (su > 2) { n -= .8; mot = mot || 'mugre'; } if (r.bar > 0) { n -= 1.4; mot = 'comida'; } if (r.sat < 42) mot = mot || 'cara'; n = lim(Math.round(n), 1, 5);
    a.n++; a.suma += n; if (n === 5) a.cinco++; if (n > 3) a.buenas++; a.resenas.unshift({ n, tx: fresca(S, n > 2 ? RESENAS[n] : [].concat(RESENAS[n][mot || 'cara']), a.resenas.map(x => x.tx)), nom: p.nom, mes: S.mes }); a.resenas.length = Math.min(a.resenas.length, 24); S.fama = lim(S.fama + (n - 3) * .5, 0, 100); efecto(S, p.x, p.y, '★'.repeat(n), n > 3 ? 'cura' : n < 3 ? 'mal' : 'medio');
  }
  function despide(S, p, r) { if (r) { if (r.cita && r.cita.f === p.id) { r.cita = 0; if (r.acc === 'visita') soltar(S, r); } } p.fase = 'fin'; p.sosp = 0; marchar(S, p); }
  function tuper(S, p, r) { if (p.tipo !== 'prima' || p.dado) return; p.dado = 1; if (p.sosp) { p.sosp = 0; r.bar = 100; efecto(S, r.x, r.y, '¡Ay, el túper!', 'mal'); p.mot = 'comida'; } else { r.com = lim(r.com + 30, 0, 100); r.sat = lim(r.sat + 8, 0, 100); efecto(S, r.x, r.y, 'Croquetas de casa', 'amor'); } }
  function familia(S, p, dt) {
    const M = S.M; if (p.calma > 0) p.calma -= dt;
    if (p.est === 'anda') {
      const r = quien(S, p.de); if (p.acc === 'busca') { if (!r || r.fuera || r.acc === 'sale') return despide(S, p, r); if (Math.hypot(r.x - p.x, r.y - p.y) < 1.15) { p.est = 'usa'; p.t = 5; p.nx = null; return; } if ((r.x | 0) !== (p.tx | 0) || (r.y | 0) !== (p.ty | 0)) { p.tx = r.x; p.ty = r.y; p.nx = null; } }
      if (p.tipo === 'nieto' && p.calma > 0 && p.acc !== 'sale') return; const v = mover(S, p, dt, p.tipo === 'nieto' ? 5 : 3.1);
      if (v === 'perdido') { const sale = p.acc === 'sale'; soltar(S, p); p.t = 1; if (sale) p.fuera = 1; else if (M.tapa[M.N(p.x | 0, p.y | 0)]) { const e = entrada(S); p.x = e.x; p.y = e.y; } } if (v === 'llega') { p.est = 'usa'; p.t = p.tipo === 'nieto' ? .4 : 1; if (p.acc === 'sale') p.fuera = 1; } return;
    }
    if (p.tipo === 'nieto') return trasto(S, p, dt);
    const r = quien(S, p.de); if (!r || r.fuera || r.acc === 'sale' && p.tipo !== 'recoge') return despide(S, p, null); if (esNoche(S) && p.tipo !== 'recoge') return despide(S, p, r);
    if (p.est === 'libre') {
      p.t -= dt; if (p.t > 0) return; if (p.tipo !== 'recoge') { for (const o of S.salas) if (o.t === 'visitas') for (let i = 0; i + 1 < o.occ.length; i += 2) if (!o.occ[i] && !o.occ[i + 1] && lejos(S, p, o) < 900) { sentar(S, p, o, i, 'visita'); r.cita = { f: p.id, o: o.id, i: i + 1 }; if (r.est === 'cola' && r.ci > 0 || r.est === 'usa' && ['ocio', 'estar', 'taller'].includes(r.acc) || r.est === 'anda' && ['ocio', 'estar', 'pasea', 'taller'].includes(r.acc)) soltar(S, r); return; } p.pie = 1; }
      p.acc = 'busca'; return irA(p, r.x, r.y);
    }
    if (p.acc === 'busca') { // de pie, donde pille
      p.t -= dt; if (p.tipo === 'recoge') { const tarde = hora(S) > 20.3 || hora(S) < 8; if (tarde) { const solo = !S.salas.some(o => o.t === 'dia' && o.pocc.some(x => x)); if (solo) confia(S, r, -9); S.caja += 25; S.acum.dia += 25; efecto(S, p.x, p.y, 'Perdón, el tráfico', solo ? 'mal' : 'medio'); } marchar(S, r); r.recoge = 0; p.fase = 'fin'; return marchar(S, p); }
      if (!p.mot) { p.mot = 'pie'; p.nota -= .9; } r.oci = lim(r.oci + dt * 2, 0, 100); tuper(S, p, r); if (p.t <= 0) { resena(S, p, r); despide(S, p, r); } return;
    }
    if (p.acc === 'visita') {
      if (p.tipo === 'hija' && !p.preg) { p.preg = 1; const L = S.plant.filter(e => ['libre', 'anda'].includes(e.est) && !['conduce', 'cuida', 'arregla'].includes(e.acc)).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0]; if (L) { soltar(S, L); L.t = 2.6; L.pregunta = 2.6; p.nota += .4; efecto(S, L.x, L.y, uno(S, ['¿Y duerme bien?', '¿Come de todo?', '¿Se pone la rebeca?', '¿Hace amigos?']), 'medio'); } else p.nota -= .3; }
      if (r.acc === 'visita' && r.est === 'usa' && r.sit === p.sit) { p.charla += dt; r.oci = lim(r.oci + dt * 4, 0, 100); r.sat = lim(r.sat + dt * .7, 0, 100); tuper(S, p, r); if (p.charla > (p.tipo === 'yerno' ? 5 : 9)) { p.nota += .5; resena(S, p, r); despide(S, p, r); } }
      else if ((p.pac -= dt) <= 0) { p.mot = 'espera'; p.nota -= 1.3; resena(S, p, r); despide(S, p, r); } return;
    }
    p.est = 'libre'; p.t = .5;
  }
  function trasto(S, p, dt) { // los nietos no andan: ocurren
    p.vida -= dt; for (const r of [...S.res, ...S.vis]) if (r.ach && r.ach.t === 'nietitis' && r.acc !== 'servicio' && Math.hypot(r.x - p.x, r.y - p.y) < 1.7) { r.ach = null; r.falta = ''; r.sat = lim(r.sat + 12, 0, 100); S.curas++; S.curasPor.nietitis = (S.curasPor.nietitis || 0) + 1; efecto(S, r.x, r.y, r.f ? '¡Abuela!' : '¡Abuelo!', 'cura'); if (r.est === 'cola') soltar(S, r); if (r.k === 'v' && !r.usu) marchar(S, r); }
    if (p.calma > 0) return; if (p.vida <= 0 || esNoche(S)) { p.fase = 'fin'; return marchar(S, p); } p.t -= dt; if (p.t > 0) return;
    if (azar(S) < .4) mancha(S, p.x, p.y); const L = S.salas.filter(o => SALAS[o.t].maq && !o.rota && Math.hypot(o.x + o.w / 2 - p.x, o.y + o.h / 2 - p.y) < 4.5); if (L.length && azar(S) < .3) { const o = uno(S, L); o.uso = Math.min(96, o.uso + 9); efecto(S, p.x, p.y, '¿Qué hace este botón?', 'medio'); } p.est = 'libre'; pasear(S, p, 'corre');
  }
  function calmar(S, p) { // tocar a un familiar: quita el túper malo o calma al nieto
    if (p.sosp) { p.sosp = 0; p.dado = 1; S.cuentas.tuper = (S.cuentas.tuper || 0) + 1; S.caja += 30; efecto(S, p.x, p.y, 'Túper requisado', 'cura'); return 'tuper'; } if (p.tipo === 'nieto' && p.calma <= 0 && p.acc !== 'sale') { p.calma = 7; p.vida -= 4; efecto(S, p.x, p.y, 'Un caramelo', 'amor'); return 'nieto'; } return '';
  }

  // ---------- Objetivos y peticiones ----------
  const objetivos = S => { const m = S.def.meta || {}, L = []; if (m.res) L.push(['Residentes', S.res.length, m.res]); if (m.curas) L.push(['Achaques curados', S.curas, m.curas]); if (m.fama) L.push(['Fama', S.fama, m.fama]); if (m.sat) L.push(['Ánimo medio', satisfaccion(S), m.sat]); if (m.resenas) L.push(['Buenas reseñas', S.fa.buenas, m.resenas]); if (m.platos) L.push(['Platos servidos', S.coc.platos, m.platos]); if (m.duelos) L.push(['Duelos ganados', S.duelos, m.duelos]); if (m.usuarios) L.push(['Usuarios fijos', S.cd.usu.length, m.usuarios]); if (m.vecinos) L.push(['Se quedan a vivir', S.cd.vecinos, m.vecinos]); if (m.fiestas) L.push(['Fiestas celebradas', S.fiestas, m.fiestas]); if (m.bodas) L.push(['Bodas', S.bodas, m.bodas]); if (m.inventos) L.push(['Inventos', S.inv.hechos.length, m.inventos]); if (m.caja) L.push(['Dinero en caja', S.caja, m.caja]); return L; };
  const valorPeticion = (S, f) => f === 'plantas' ? plantas(S) : f === 'asientos' ? asientos(S) : f === 'patio' ? cuenta(S, 'patio') : f === 'clima' ? S.objs.filter(o => o.t === 'clima').length : f === 'compas' ? S.curasPor.compas || 0 : f === 'inventos' ? S.inv.hechos.length : f === 'maestros' ? S.plant.filter(e => e.hab === 5).length : f === 'cinco' ? S.fa.cinco : f === 'sinbrote' ? S.coc.sinb : f === 'furgos' ? S.cd.vans : f === 'fiestas' ? S.fiestas : satisfaccion(S);
  const estrellas = S => S.tranqV ? 1 : S.mes < S.def.oro ? 3 : S.mes < S.def.plata ? 2 : 1;

  // ---------- Paso de tiempo ----------
  function cierreMes(S) {
    const cuotas = Math.round(S.acum.res / DIA * CUOTA * S.precio), g = gastosMes(S), gasto = g.sueldos + g.comida + g.local + g.intereses, a = S.acum; S.caja += cuotas - gasto;
    S.hist.push({ mes: S.mes, cuotas, curas: a.curas, dia: a.dia, ...g, comida: g.comida + a.comida, neto: Math.round(cuotas + a.curas + a.dia - gasto - a.comida), caja: S.caja, fama: S.fama, sat: satisfaccion(S), res: S.res.length }); if (S.hist.length > 60) S.hist.shift(); S.acum = { res: 0, curas: 0, dia: 0, comida: 0 }; S.mes++; if (conF(S, 'cocina') && S.res.length > 3) S.coc.sinb = S.coc.mesBar ? 0 : S.coc.sinb + 1; S.coc.mesBar = 0; S.cd.hoy = 0; agenda(S); for (const g of G.cierre) g(S);
    if (S.res.length) S.fama = lim(S.fama + (satisfaccion(S) - 56) * .13, 0, 100); if (S.def.rival && !S.tranq) S.rival = lim(S.rival + 1.5 + azar(S) * 2 - (S.fama > S.rival ? 1.5 : 0), 20, 95); bolsa(S);
    for (const e of [...S.plant]) if (e.mor < 6) { aviso(S, e.nom + ' deja una nota y se va a dormir.', 'mal'); despedir(S, e.id); }
    if (S.caja < -3000) { S.apuro++; aviso(S, S.apuro === 1 ? 'Números rojos. Si sigues así el mes que viene, cierran.' : 'El banco cambia la cerradura.', 'mal'); if (S.apuro > 1 && !S.def.libre && !S.tranq) S.final = 'quiebra'; } else S.apuro = 0;
    if (S.fama < 8 && !S.def.libre) { S.mala++; aviso(S, S.mala === 1 ? 'La fama está por los suelos. Si no remonta este mes, os cierran.' : 'La Junta de vecinos ha votado. Unánime.', 'mal'); if (S.mala > 1 && !S.tranq) S.final = 'cierre'; } else S.mala = 0; S.cerrado = 1;
  }
  // El gato: ronda, caza palomas y duerme en el sofá o a los pies de una cama. Si alguien quiere el sitio, se va
  const CAMAGATO = ['salon', 'visitas', 'dia', 'pers', 'dorm', 'dorm'];
  const libreGato = (S, g) => { const o = lugar(S, g.lecho.o); return o && (o.t === 'dorm' || !(o.t === 'pers' ? o.pocc : o.occ)[g.lecho.i]); };
  function echarse(S, g) {
    const t = uno(S, CAMAGATO), L = S.salas.filter(o => o.t === t && lejos(S, g, o) < 60); if (!L.length) return false; const o = uno(S, L), m = mueblesDe(o), st = t === 'pers' ? m.ps : m.st, oc = t === 'pers' ? o.pocc : o.occ, F = st.map((_, i) => i).filter(i => t === 'dorm' || !oc[i]); if (!F.length) return false;
    const i = uno(S, F), c = punto(o, t === 'dorm' ? [st[i][0] - .14, 1.1] : st[i]); g.lecho = { o: o.id, i, c: t === 'dorm' ? 1 : 0 }; irA(g, c.x, c.y); return true;
  }
  function pasoGato(S, g, dt) {
    if (g.est === 'anda') { const r = mover(S, g, dt, S.palomas.length ? 3.6 : 1.7); if (r) { g.est = 'usa'; if (r === 'perdido' || g.lecho && !libreGato(S, g)) g.lecho = null; g.t = S.palomas.length ? .3 : g.lecho ? 18 + azar(S) * 22 : 3 + azar(S) * 9; } } else if (g.lecho && (S.palomas.length || !libreGato(S, g))) { g.lecho = null; g.t = .2; efecto(S, g.x, g.y, 'Miau', 'medio'); } else if ((g.t -= dt) <= 0) { const iba = g.lecho; g.lecho = null; if (!iba && !S.palomas.length && azar(S) < .45 && echarse(S, g)) return; if (S.palomas.length) { const p = S.palomas[0], k = S.M.N(p.x | 0, p.y | 0); if (S.M.campo(g.x | 0, g.y | 0)[k] >= 0) irA(g, p.x, p.y); else pasear(S, g, 'ronda'); } else pasear(S, g, 'ronda'); }
  }
  const duermeGato = S => S.gato && S.gato.lecho && S.gato.est === 'usa' ? S.gato.lecho : null;
  const nombre = S => S.nomb || D.CASAS[Math.abs(S.cielo * 7 + (S.nivel === 'libre' ? 5 : S.nivel)) % D.CASAS.length];
  function paso(S, dt) {
    if (S.suceso || S.duelo || S.juego || S.final && !S.sigue) return; if (S.pend) { S.pend = 0; S.suceso = 'resultado'; return; } if (S.pendAch) { S.pendAch = 0; S.dato = S.ach[S.ach.length - 1]; S.suceso = 'nuevo'; return; } if (!S.fx) S.fx = [];
    if (S.abre) return pasoApertura(S, dt); if (S.hueco > 0) S.hueco -= dt; const f = S.t / DIA, noche = esNoche(S); S.acum.res += dt * S.res.length;
    // llegadas
    if (!noche && f > .02) {
      S.tRes -= dt * (S.def.llegan || 1) * (.35 + S.fama / 62) * lim(2.1 - S.precio * 1.1, .15, 1.5) * (S.def.rival ? lim(1.15 - S.rival / 260, .7, 1.1) : 1);
      if (S.tRes <= 0) { S.tRes = 9; const c = camaLibre(S), novios = S.cd.usu.filter(u => u.conf >= 80).length; if (c && novios && camas(S) - S.res.length <= Math.min(novios, 2)) { /* esa cama se guarda para quien ya viene cada día */ } else if (c) { const esp = S.def.vip && !S.peti && S.res.length >= 3 ? S.def.vip : '', r = mayor(S, 'r', esp), q = parada(S); r.hab = c[0].id; r.cama = c[1]; r.x = q.x; r.y = q.y; S.res.push(r); sentar(S, r, c[0], c[1], 'estar'); S.llega = 1; if (esp) { S.peti = { k: esp, hecha: 0 }; const P = PETICIONES[esp]; resultado(S, esp, GENTE[esp].n, P.tx); } } else S.espera = Math.min(20, S.espera + 1); }
      const nd = cuenta(S, 'dia'), sit = nd ? S.salas.filter(o => o.t === 'dia').reduce((a, o) => a + o.occ.length, 0) : 0; if (nd && f < .62 && cuenta(S, 'consulta') && S.ach.some(a => cuenta(S, ACHAQUES[a].sala))) { S.tVis -= dt * (.3 + S.fama / 58); if (S.tVis <= 0) { S.tVis = 78 / (3 + Math.min(10, sit * .4)) + S.salas.reduce((a, o) => a + (o.cola ? o.cola.length : 0), 0) * .5; const nu = S.vis.filter(p => p.usu).length; if (S.vis.length - nu < sit - nu + 2) { const p = mayor(S, 'v'), q = parada(S); p.x = q.x; p.y = q.y; nuevoAchaque(S, p); S.vis.push(p); p.t = 0; S.bus = 5; } } }
    }
    if (S.bus > 0) S.bus -= dt; comida(S, dt); centro(S, dt); familias(S, dt); if (S.suceso) return; for (const g of G.paso) { g(S, dt); if (S.suceso || S.juego) return; }
    for (const r of S.res) vivir(S, r, dt); for (const r of S.vis) vivir(S, r, dt); for (const p of S.fam) familia(S, p, dt); if (S.fam.some(p => p.fuera)) S.fam = S.fam.filter(p => !p.fuera); if (S.vis.some(p => p.fuera)) S.vis = S.vis.filter(p => !p.fuera); if (S.res.some(p => p.fuera)) S.res = S.res.filter(p => !p.fuera);
    atender(S, dt); for (const e of S.plant) trabajar(S, e, dt); if (S.visita) pasoVisita(S, S.visita, dt); pasoReto(S, dt);
    S.tMug -= dt; if (S.tMug <= 0) { const L = todos(S); S.tMug = 230 / (10 + L.length) * (tiene(S, 'escoba') ? 2 : 1) / (S.def.mugrex || 1); const p = L.length && uno(S, L); if (p) mancha(S, p.x, p.y); }
    let seca = 0; for (const o of S.objs) if (OBJETOS[o.t] && OBJETOS[o.t].planta) { const a = o.agua; o.agua = Math.max(0, o.agua - dt / DIA * 42); if (a >= 15 && o.agua < 15) seca = 1; } if (seca) rehacer(S);
    if (S.palomas.length) for (const p of [...S.palomas]) { p.t -= dt; if (p.t <= 0) { p.t = 3 + azar(S) * 5; mancha(S, p.x, p.y); const [x, y, w, h] = uno(S, rects(S)); p.vx = x + azar(S) * w; p.vy = y + azar(S) * h; } if (p.vx != null) { const a = p.vx - p.x, b = p.vy - p.y, l = Math.hypot(a, b); if (l < .1) p.vx = null; else { p.x += a / l * Math.min(l, 5 * dt); p.y += b / l * Math.min(l, 5 * dt); p.dir = a - b > 0 ? 1 : -1; } } if (S.gato && Math.hypot(S.gato.x - p.x, S.gato.y - p.y) < .8) S.palomas.splice(S.palomas.indexOf(p), 1); }
    if (S.gato) pasoGato(S, S.gato, dt);
    if (S.inv.cur) { const n = S.plant.filter(e => e.acc === 'puesto' && e.est === 'usa' && (lugar(S, e.sit) || {}).t === 'taller'); for (const e of n) S.inv.pts += dt * (.5 + e.hab * .14); if (S.inv.pts >= INVENTOS[S.inv.cur].pts && libre(S)) { const k = S.inv.cur; S.inv.hechos.push(k); S.inv.pts = 0; S.inv.cur = Object.keys(INVENTOS).find(q => !S.inv.hechos.includes(q)) || ''; resultado(S, 'reme', 'Invento terminado: ' + INVENTOS[k].n.toLowerCase(), INVENTOS[k].d); } }
    for (const k of ['levante', 'fiesta']) if (S[k] > 0) S[k] -= dt; S.tMeg -= dt; if (S.tMeg <= 0) { S.tMeg = 24 + azar(S) * 20; S.mega = S.salas.some(o => o.cola.length > 5) && azar(S) < .5 ? fresca(S, D.QUEJAS, S.dichas) : fresca(S, D.MEGA, S.dichas); S.dichas.unshift(S.mega); S.dichas.length = Math.min(S.dichas.length, 20); }
    // achaques nuevos: cuando los anteriores ya tienen sala, o si te duermes en los laureles
    if (!noche && S.res.length >= 2 && S.ach.length < S.def.ach.length && (S.tAch -= dt) <= 0 && libre(S)) { const listo = S.ach.every(a => cuenta(S, ACHAQUES[a].sala)); if (listo || S.tAch < -DIA * 1.6) { presenta(S); S.tAch = DIA * .55; return; } }
    // sucesos
    // Si el pueblo pide duelos, no se hacen de rogar
    if (!noche && !S.reto && !S.visita && !S.palomas.length && !S.via.est && S.res.length >= 4 && (S.tSuc -= dt) <= 0 && !S.suceso && libre(S) && !enfermos(S).length) { S.tSuc = DIA * (S.def.tutorial ? 2.4 : 1.05 + azar(S) * .6); const L = S.def.sucesos.filter(k => k !== S.ultSuc && (!SUCESOS[k].si || SUCESOS[k].si(S))); if (L.length) { let k = uno(S, L); const me = S.def.meta || {}; if (me.duelos > S.duelos && S.mes >= (S.mesDuelo || 0) && L.includes('duelo')) k = 'duelo'; if (k === 'duelo') S.mesDuelo = S.mes + 3; S.ultSuc = k; lanza(S, k); } }
    // peticiones y final de nivel
    if ((S.tObj -= dt) <= 0) {
      S.tObj = .5; if (S.peti && !S.peti.hecha) { const P = PETICIONES[S.peti.k]; if (valorPeticion(S, P.f) >= P.v) { S.peti.hecha = 1; S.caja += P.premio; S.fama = lim(S.fama + 4, 0, 100); resultado(S, S.peti.k, 'Petición cumplida', `Bueno. No está mal. Aquí tienes ${euros(P.premio)} y mi bendición.`); } }
      const O = objetivos(S); if (O.length && !S.final && !S.sigue && O.every(o => Math.floor(o[1]) >= o[2])) { S.final = 'exito'; S.est = estrellas(S); }
    }
    S.t += dt; if (S.t >= DIA) { S.t -= DIA; cierreMes(S); }
  }

  // ---------- Antes de abrir las puertas ----------
  // El primer pueblo empieza con una sola persona: don Anselmo, que ha llegado andando dormido. No corre el reloj ni pasa hambre nadie
  function apertura(S) {
    const m = S.objs.find(o => o.t === 'mostrador'), r = mayor(S, 'r'); Object.assign(r, { f: 0, nom: 'Don Anselmo Cabezada', vec: 0, edad: 81, look: { pelo: 'calvo', tono: 1, ropa: 1, gafas: 0, ayuda: '' }, ach: { t: 'siesta', diag: 100, fallos: 0 }, dieta: '', sat: 60, x: m.x - 1.5, y: m.y - 1.6, est: 'libre', t: 0 }); S.res.push(r); S.ach = ['siesta']; S.vistoAch = 'siesta'; S.abre = 1; return S;
  }
  function pasoApertura(S, dt) {
    if (!S.fx) S.fx = []; const r = S.res[0]; if (r) { for (const k of ['com', 'cui', 'oci', 'des']) r[k] = Math.max(r[k], 86); r.pac = 100; r.prox = 60; r.pide = 0; if (cuenta(S, 'dorm')) { const c = !r.hab && camaLibre(S); if (c) { r.hab = c[0].id; r.cama = c[1]; sentar(S, r, c[0], c[1], 'duerme'); } vivir(S, r, dt); } } atender(S, dt); for (const e of S.plant) { e.ene = Math.max(e.ene, 80); trabajar(S, e, dt); }
  }
  function abrir(S) { if (!S.abre) return; S.abre = 0; S.tRes = .3; S.tSuc = DIA * 1.5; S.mega = 'Puertas abiertas. Se ruega entrar de uno en uno y despiertos.'; }

  // ---------- Partida ----------
  function nueva(nivel = 0, sem = Date.now() & 0xffffff, op = {}) {
    const def = op.mods ? defDe({ nivel, mods: op.mods }) : defNivel(nivel), S = { v: 3, edi: 1, nivel, sem, cielo: Math.abs(sem) % 9973, uid: 0, t: 0, mes: 0, caja: Math.round(def.caja * (def.cajax || 1)), deuda: 0, ...(op.mods ? { mods: op.mods, semana: op.semana } : {}), tranq: op.tranq ? 1 : 0, tranqV: op.tranq ? 1 : 0, precio: 1, fama: def.fama, rival: 35, alas: (def.alas || []).map(() => 0), salas: [], objs: [], res: [], vis: [], plant: [], mugre: [], palomas: [], gato: null, visita: null, reto: null, espera: 0, curas: 0, curasPor: {}, idos: 0, inv: { hechos: [], cur: 'pantuflas', pts: 0 }, hist: [], avisos: [], cand: [], ...extras(), suceso: '', ultSuc: '', dato: 0, info: null, pend: 0, pendAch: 0, ach: [], tAch: 26, peti: null, tRes: 2, tVis: 2, tMug: 6, tMeg: 14, tSuc: DIA * (def.tutorial ? 2.2 : .9), tObj: 1, mega: 'Residencia abierta. El café, recién hecho.', levante: 0, fiesta: 0, bus: 0, apuro: 0, mala: 0, final: '', sigue: 0, tuto: def.tutorial ? 0 : -1, fx: [] };
    Object.defineProperty(S, 'def', { get: () => defDe(S), enumerable: false });
    const [ex, ey, ew, eh] = def.ed[0], by = ey + eh - 1, dn = (x, y) => def.ed.some(([a, b, w, h]) => x >= a && y >= b && x < a + w && y < b + h);
    ponObj(S, { t: 'mostrador', x: def.pu + 3, y: by - 1 });
    const jard = [[def.pu - 2, by + 2], [def.pu + 3, by + 2], [def.pu - 5, by + 2], [def.pu + 6, by + 2]]; for (const [x, y] of jard) if (x > 0 && x < def.W - 1 && y < def.H - 2 && !dn(x, y)) ponObj(S, { t: 'naranjo', x, y });
    for (const x of [def.pu - 1, def.pu + 2]) ponObj(S, { t: 'farola', x, y: by + 3 });
    rehacer(S); if (def.ini === 'basico') { ponSala(S, { t: 'cocina', x: ex, y: ey, w: 4, h: 3, l: 0, p: 1 }); ponSala(S, { t: 'comedor', x: ex + 4, y: ey, w: 5, h: 4, l: 0, p: 2 }); rehacer(S); }
    if (def.gato) S.gato = { id: ++S.uid, k: 'g', x: def.pu + .5, y: by - 2.5, est: 'libre', t: 3, dir: 1, paso: 0 };
    (def.alas || []).forEach(a => { if (a.asc) ponAscensor(S, a); }); rehacer(S); for (const g of G.nueva) g(S); bolsa(S); agenda(S); return S;
  }
  // El hueco del ascensor está reservado desde el principio
  const ponAscensor = (S, a) => { ponObj(S, { t: 'ascensor', x: a.asc[0], y: a.asc[1] }); ponObj(S, { t: 'ascensor', x: a.asc[2], y: a.asc[3] }); };
  // Lo que se añadió después: también completa las partidas guardadas de antes
  const extras = () => ({ hueco: 0, dichas: [], acum: { res: 0, curas: 0, dia: 0, comida: 0 }, fam: [], fa: { hoy: 0, dom: 0, t: 0, pastas: 0, n: 0, suma: 0, cinco: 0, buenas: 0, resenas: [] }, coc: { menu: 'casero', auto: 1, tam: 1, lotes: [{ n: 14, v: DIA * 1.3, m: DIA * 1.3 }], ped: 0, pn: 0, t: 0, platos: 0, sin: 0, tirado: 0, olor: 0, brotes: 0, brote: 0, sinb: 0, mesBar: 0 }, cd: { ruta: 'barrio', vans: 1, tal: ['gimnasia', 'manual'], usu: [], est: 'base', t: 0, hoy: 0, blo: -1, dur: 0, mon: 0, ult: '', falta: '', tq: 0, vecinos: 0 }, duelo: null, duelos: 0, juego: null, cuentas: {}, regalos: {}, asc: { uso: 0, rota: 0 }, bodas: 0, fiestas: 0, ...Object.assign({}, ...G.extras.map(g => g())) }); // edi: 1 si la partida ya es de este tamaño de edificio
  function completa(S) {
    // Si el edificio ha crecido desde que se guardó, la recepción y el jardín se recolocan
    if (!S.edi) { const e = S.def.ed[0], by = e[1] + e[3] - 1, m = S.objs.find(o => o.t === 'mostrador'); if (m && m.y !== by - 1) { m.y = by - 1; S.objs = S.objs.filter(o => o === m || !OBJETOS[o.t].fuera || !rects(S).some(([x, y, w, h]) => o.x >= x && o.y >= y && o.x < x + w && o.y < y + h)); } S.edi = 1; }
    const x = extras(); for (const k in x) { if (S[k] === undefined) S[k] = x[k]; else if (x[k] && typeof x[k] === 'object' && !Array.isArray(x[k])) for (const q in x[k]) if (S[k][q] === undefined) S[k][q] = x[k][q]; }
    for (const o of S.salas) { const m = mueblesDe(o); if (o.occ.length !== m.st.length || o.pocc.length !== m.ps.length) { o.occ = m.st.map(() => 0); o.pocc = m.ps.map(() => 0); for (const p of todos(S)) if (p.sit === o.id) { p.sit = 0; p.si = -1; p.est = 'libre'; p.acc = ''; p.t = .2; } } }
    while (S.alas.length < (S.def.alas || []).length) S.alas.push(0);
    (S.def.alas || []).forEach(a => { if (a.asc && !S.objs.some(o => o.t === 'ascensor' && o.x === a.asc[0])) { const [gx, gy] = a.asc; const en = o => gx >= o.x && gy >= o.y && gx < o.x + (o.w || 1) && gy < o.y + (o.h || 1); if (!S.salas.some(en)) { S.objs = S.objs.filter(o => !en(o)); ponAscensor(S, a); } } });
    for (const g of G.completa) g(S);
    for (const p of oficios(S)) if (!S.cand.some(c => c && c.p === p)) for (let i = 0; i < 3; i++) S.cand.push(candidato(S, p));
  }
  function credito(S, imp) { if (imp > 0 && S.def.nocred) return 'Esta semana el banco no se fía'; if (imp > 0) { if (S.deuda + imp > TOPE_CREDITO) return 'El banco dice que ya vale'; S.deuda += imp; S.caja += imp; return ''; } imp = Math.min(-imp, S.deuda, Math.max(0, S.caja)); if (imp <= 0) return 'Nada que devolver'; S.deuda -= imp; S.caja -= imp; return ''; }

  // Coger a alguien de la plantilla y soltarlo en otra casilla. En una sala suya, se queda fijo.
  const leVale = (e, o) => SALAS[o.t].quien === e.p || o.t === 'aula' || o.t === 'pers';
  function dejar(S, id, x, y) {
    const e = S.plant.find(p => p.id === id), M = S.M; x |= 0; y |= 0; if (!e || x < 0 || y < 0 || x >= M.W || y >= M.H) return 'Ahí no'; const k = M.N(x, y), q = entrada(S);
    if (M.tapa[k] || M.campo(q.x | 0, q.y | 0)[k] < 0) return 'Ahí no se puede'; soltar(S, e); e.fijo = 0; e.x = x + .5; e.y = y + .5; e.t = .5; const o = M.sala[k] >= 0 && S.salas[M.sala[k]]; if (!o) return '';
    if (o.t === 'pers') { const j = o.pocc.indexOf(0); if (j >= 0 && e.ene < 95) sentar(S, e, o, j, 'descansa'); return 'A descansar un rato'; }
    if (leVale(e, o)) { e.fijo = o.id; return o.t === 'aula' ? (e.hab > 4 ? 'Ya lo sabe todo' : 'A estudiar') : 'Se queda fijo en ' + SALAS[o.t].n.toLowerCase(); } return '';
  }

  // El consejo más urgente de Reme: [texto, panel, pestaña, sala sugerida]
  function* consejos(S) { // de más a menos urgente
    const n = S.res.length, L = abiertas(S.nivel, 'salas'), cola = S.salas.filter(o => SALAS[o.t].serv && o.cola.length > 3).sort((a, b) => b.cola.length - a.cola.length)[0], falta = {}; for (const p of [...S.res, ...S.vis]) if (p.falta && !cuenta(S, p.falta)) falta[p.falta] = (falta[p.falta] || 0) + 1;
    const f = Object.keys(falta).sort((a, b) => falta[b] - falta[a])[0], rota = S.salas.find(o => o.rota);
    if (S.reto && S.reto.t === 'bostezo') yield ['¡Café! Toca a quien bosteza.']; if (S.reto && S.reto.t === 'barriga') yield ['¡Manzanilla! Toca a quien corre al baño.']; if (S.palomas.length) yield ['Toca las palomas para espantarlas.'];
    for (const g of G.urge) yield* g(S);
    if (S.fam.some(p => p.sosp && p.fase !== 'fin')) yield ['Ese túper huele raro. Toca a quien lo lleva antes de que llegue.'];
    if (!cuenta(S, 'dorm')) yield ['Sin dormitorios no viene nadie. Empieza por ahí.', 'construir', 'vida', 'dorm'];
    if (!cuenta(S, 'cocina')) yield ['Hace falta una cocina. Y alguien que sepa encenderla.', 'construir', 'vida', 'cocina']; if (!cuenta(S, 'comedor')) yield ['¿Dónde van a comer, en la escalera? Pon un comedor.', 'construir', 'vida', 'comedor'];
    if (!cuantos(S, 'coc')) yield ['La cocina no cocina sola. Contrata a alguien.', 'personal', 'coc']; if (!cuantos(S, 'aux')) yield ['Necesitas auxiliares: son quienes ayudan a todo el mundo.', 'personal', 'aux'];
    if (conF(S, 'cocina') && !raciones(S) && !S.coc.ped && n) yield ['No queda nada que servir. Pide comida.', 'gestion', 'cocina']; if (malas(S) && S.coc.olor > 6) yield ['Algo huele raro en la cocina. Mira la nevera.', 'gestion', 'cocina'];
    if (S.caja < 0) yield ['Estás en números rojos. Pide un crédito o sube la tarifa.', 'gestion', 'dinero']; if (rota && !cuantos(S, 'man')) yield ['Ha explotado una máquina y no hay manitas. Contrata a uno.', 'personal', 'man'];
    if (f) yield [falta[f] > 1 ? `Hay ${falta[f]} personas que necesitan esto: ${SALAS[f].n.toLowerCase()}.` : `Alguien necesita esto: ${SALAS[f].n.toLowerCase()}.`, 'construir', SALAS[f].g, f];
    for (const o of S.salas) if (SALAS[o.t].serv && o.cola.length && !o.pocc.some(x => x)) { const q = SALAS[o.t].quien; if (cuantos(S, q) < S.salas.filter(s => SALAS[s.t].quien === q && s.cola.length).length || !cuantos(S, q)) yield [`Hay cola y nadie atiende: ${SALAS[o.t].n.toLowerCase()}. Falta plantilla: ${PUESTOS[q].pl.toLowerCase()}.`, 'personal', q]; }
    if (conF(S, 'furgo') && cuenta(S, 'dia') && !cuantos(S, 'con')) yield ['La furgoneta está en la puerta y no hay quien la lleve. Contrata a alguien.', 'personal', 'con'];
    const h = S.hist.at(-1), puede = sueldos(S) + 700 < (h ? h.cuotas + h.curas + h.dia : n * CUOTA) + Math.max(0, S.caja) * .22; // no se aconseja contratar lo que no se puede pagar
    if (h && S.mes > 2 && n > 5 && S.caja < 4500 && h.neto < 1100 && S.fama > 62 && S.precio < 1.15) yield ['Se va lo mismo que entra. Con esta fama puedes subir la tarifa.', 'gestion', 'dinero', 'tarifa'];
    if (n > 3 && !cuenta(S, 'salon')) yield ['Se aburren. Un salón con tele y dominó obra milagros.', 'construir', 'vida', 'salon']; const esp = S.res.filter(r => r.pide && !r.atiende).length; if (esp > 2 + n * .18 && puede) yield [`Hay ${esp} residentes pidiendo ayuda. Contrata auxiliares.`, 'personal', 'aux'];
    if (S.mugre.length > 9 && cuantos(S, 'man') < .6 + (n + S.salas.length) / 13 && (puede || !cuantos(S, 'man'))) yield [cuantos(S, 'man') ? 'Esto está hecho una cuadra. Más manitas.' : 'Esto está hecho una cuadra. Contrata a un manitas: limpia, arregla y riega.', 'personal', 'man']; if (S.salas.some(o => SALAS[o.t].maq && o.uso > 75) && !cuantos(S, 'man')) yield ['Una máquina echa chispas. Contrata un manitas antes de que explote.', 'personal', 'man'];
    if (n > cuantos(S, 'coc') * 20) yield ['La cocina no da abasto. Otra persona, por favor.', 'personal', 'coc']; if (n * .5 > asientos(S)) yield ['Comen por turnos y de pie. Amplía el comedor.', 'construir', 'vida', 'comedor'];
    const sin = n > 1 && S.ach.map(a => ACHAQUES[a].sala).find(t => !cuenta(S, t)); if (sin && sin !== f && (S.def.tutorial || S.caja > precioSala(sin, ...SALAS[sin].min) + 400)) yield [`Todavía falta esto: ${SALAS[sin].n.toLowerCase()}. Hazle sitio antes que a nada.`, 'construir', SALAS[sin].g, sin];
    if (cola) yield [`Qué cola tienes ahí: ${SALAS[cola.t].n.toLowerCase()}. Otra sala igual ayudaría.`, 'construir', SALAS[cola.t].g, cola.t]; if (L.includes('pers') && S.plant.length > 5 && !cuenta(S, 'pers')) yield ['La plantilla descansa en el suelo. Ponles una sala.', 'construir', 'vida', 'pers'];
    if (L.includes('visitas') && !cuenta(S, 'visitas') && S.fa.n > 1) yield ['Las familias se quedan de pie en el pasillo, y luego lo escriben. Pon una sala de visitas.', 'construir', 'vida', 'visitas'];
    if (L.includes('despensa') && !cuenta(S, 'despensa') && n > 6 && (S.coc.tirado > 7 || S.def.siempre === 'calor')) yield ['La comida se echa a perder. Una despensa la conserva.', 'construir', 'vida', 'despensa'];
    if (S.cd.falta && !cuantos(S, S.cd.falta)) yield [`El taller se ha quedado sin nadie que lo lleve. Falta plantilla: ${PUESTOS[S.cd.falta].pl.toLowerCase()}.`, 'personal', S.cd.falta];
    if (S.def.meta && S.def.meta.usuarios && cuantos(S, 'con') && S.cd.usu.length >= plazasDia(S) && S.cd.usu.length < S.def.meta.usuarios) yield plazasDia(S) >= asientosDia(S) ? ['No cabe nadie más en el centro de día. Hazlo más grande.', 'construir', 'vida', 'dia'] : cuantos(S, 'con') < S.cd.vans ? ['Hay una furgoneta sin conductor. Contrata a alguien.', 'personal', 'con'] : ['La furgoneta no da para más. Alarga la ruta o compra otra.', 'gestion', 'dia'];
    if (S.def.tiempo && estacion(S) && n > 5 && S.objs.filter(o => o.t === 'clima').length < 3) yield [estacion(S) === 'calor' ? 'Se están derritiendo. Pon climatizadores.' : 'Hace un frío que pela. Pon climatizadores.', 'construir', 'objs', 'clima'];
    if (camas(S) - n < 2 && S.espera > 1) yield [`No quedan camas y ${S.espera} familias han llamado. Más dormitorios.`, 'construir', 'vida', 'dorm']; if (L.includes('dia') && !cuenta(S, 'dia') && (n > 7 || n > 3 && S.def.usuarios)) yield ['Con un centro de día vendría gente a diario, y pagan bien.', 'construir', 'vida', 'dia'];
    if (L.includes('bano') && n > 9 && !cuenta(S, 'bano')) yield ['Un baño adaptado haría que cada ayuda cundiera más.', 'construir', 'vida', 'bano']; if (S.def.meta && S.def.meta.inventos && !cuenta(S, 'taller')) yield ['Este pueblo pide inventos. Monta un taller.', 'construir', 'mejora', 'taller'];
    for (const g of G.consejos) yield* g(S);
    if (S.peti && !S.peti.hecha) yield [`${GENTE[S.peti.k].corto || GENTE[S.peti.k].n} sigue esperando: ${PETICIONES[S.peti.k].n.toLowerCase()}.`, ...(S.peti.k === 'flora' && S.caja > 900 ? ['construir', 'objs', 'maceta'] : ['objetivos'])]; yield ['Todo en orden. Me da mala espina.', 'objetivos'];
  }
  // ¿Queda hueco para esta sala? Se recuerda hasta la próxima obra
  const hueco = (S, t) => { const h = S.M.hu || (S.M.hu = {}); return h[t] ?? (h[t] = !!(buscaSitio(S, t, 0, 0, 60) || buscaSitio(S, t, ...SALAS[t].min, 60))); };
  function consejo(S) {
    let no = ''; for (const c of consejos(S)) { if (c[1] === 'construir' && SALAS[c[3]] && !hueco(S, c[3])) { const i = S.alas.findIndex(a => !a); if (i >= 0) return [`No cabe nada más, y hace falta esto: ${SALAS[c[3]].n.toLowerCase()}. Compra el ala que está en venta.`, 'ala', i]; no = no || c[3]; continue; } if (no && c[1] === 'objetivos') break; return c; }
    const rep = S.salas.filter(o => !SALAS[o.t].fuera && cuenta(S, o.t) > 1 && !['dorm', 'comedor'].includes(o.t) && o.t !== no).sort((a, b) => cuenta(S, b.t) - cuenta(S, a.t) || a.cola.length - b.cola.length)[0];
    if (rep) return [`No queda hueco para esto: ${SALAS[no].n.toLowerCase()}. Hay ${cuenta(S, rep.t)} de esto otro: ${SALAS[rep.t].n.toLowerCase()}. Quita una.`, 'lugar', rep.id]; return [`No queda hueco para esto: ${SALAS[no].n.toLowerCase()}. Vende o reforma algo.`, 'objetivos', 'metas', no];
  }
  const guardar = S => { const { M, fx, ...r } = S; return JSON.stringify(r); };
  function cargar(t) { const S = typeof t === 'string' ? JSON.parse(t) : t; if (!S || S.v !== 3) return null; Object.defineProperty(S, 'def', { get: () => defDe(S), enumerable: false }); S.fx = []; if (S.cielo == null) S.cielo = Math.abs(S.sem) % 9973; completa(S); rehacer(S); return S; }

  return { HUECO, aliento, libre, oficios, apertura, abrir, duermeGato, nombre, DIA, CUOTA, TOPE_CREDITO, MESES, nueva, paso, hora, esNoche, mesDe, estacion, abiertas, canon, girar, punto, puertaDe, mueblesDe, precioSala, cabe, sePuede, construir, demoler, comprarAla, buscaSitio, todos, quien, lugar, cuenta, cuantos, camas, asientos, satisfaccion, comidaCalidad, gastosMes, plantas, contratar, despedir, soltar, credito, objetivos, valorPeticion, estrellas, SUCESOS, decidir, tocarBostezo, espantar, consejo, entrada, parada, filaDe, rects, euros, miles, tiene, aviso, efecto, guardar, cargar, lanza, rehacer, explota, dejar, leVale, conF, previos, oficios, oficio, bloque, raciones, malas, enfermos, necesidad, frio, dietistas, conDieta, precioPedido, pedir, tirar, manzanilla, finDuelo, plazasDia, asientosDia, comprarFurgo, calmar, familiar, clima, precioEstilo, estilo, decorar, opciones, defDe, G, _: { azar, uno, lim, base, mayor, soltar, irA, sentar, lejos, mejorSitio, mover, pasear, camaLibre, marchar, mancha, resultado, visita, nuevoAchaque, ponerCola, guardaComida, gastar, casa, ponObj } };
})();
if (typeof module !== 'undefined') { module.exports = Motor; for (const f of ['cosas', 'gente', 'cruces', 'vida', 'cuentos', 'adios']) require(`./${f}.js`); }
