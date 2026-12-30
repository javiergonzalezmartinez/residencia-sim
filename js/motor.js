/* Motor del juego. No toca la pantalla: se puede ejecutar en Node.
   Cada mes de calendario se juega como un día completo de DIA segundos. */
const Motor = (() => {
  'use strict';
  const D = typeof Datos !== 'undefined' ? Datos : require('./datos.js');
  const Mu = typeof Muebles !== 'undefined' ? Muebles : require('./muebles.js');
  const { PUESTOS, RASGOS, ACHAQUES, SALAS, OBJETOS, INVENTOS, GENTE, NIVELES, LIBRE, PETICIONES } = D;
  const DIA = 80, CUOTA = 600, TOPE_CREDITO = 15000;
  const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

  // ---------- Utilidades ----------
  const azar = S => { S.sem = (S.sem + 0x6D2B79F5) | 0; let t = Math.imul(S.sem ^ S.sem >>> 15, 1 | S.sem); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const uno = (S, a) => a[Math.floor(azar(S) * a.length)];
  const lim = (v, a, b) => v < a ? a : v > b ? b : v;
  // El día va de 8 a 23 h en el 85 % del tiempo; la noche pasa deprisa
  const hora = S => { const f = S.t / DIA; return f < .85 ? 8 + f / .85 * 15 : (23 + (f - .85) / .15 * 9) % 24; };
  const esNoche = S => S.t / DIA >= .85;
  const mesDe = S => (S.mes + 3) % 12; // se empieza en abril
  const estacion = S => { const m = mesDe(S); return m >= 5 && m <= 8 ? 'calor' : m >= 11 || m <= 1 ? 'frio' : ''; };
  const defNivel = n => n === 'libre' ? LIBRE : NIVELES[n];
  const abiertas = (n, k) => n === 'libre' ? LIBRE[k] : [...new Set(NIVELES.slice(0, n + 1).flatMap(l => l[k]))];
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
    const e = S.def.ed[0], by = e[1] + e[3] - 1; abre(S.def.pu, by, S.def.pu, by + 1); abre(S.def.pu + 1, by, S.def.pu + 1, by + 1);
    objs.forEach((o, i) => { const k = N(o.x, o.y); obj[k] = i; if (OBJETOS[o.t] ? OBJETOS[o.t].tapa : o.t === 'mostrador') tapa[k] = 1; });
    for (let x = 0; x < W; x++) for (let y = H - 2; y < H; y++) tapa[N(x, y)] = 1; // calle
    const amb = new Float32Array(n), cli = new Uint8Array(n);
    const irradia = (cx, cy, v, r) => { for (let x = Math.max(0, cx - r | 0); x <= Math.min(W - 1, cx + r); x++) for (let y = Math.max(0, cy - r | 0); y <= Math.min(H - 1, cy + r); y++) { const d = Math.hypot(x + .5 - cx, y + .5 - cy); if (d < r) amb[N(x, y)] += v * (1 - d / r); } };
    objs.forEach(o => { const d = OBJETOS[o.t]; if (!d) return; if (d.amb) irradia(o.x + .5, o.y + .5, d.planta && o.agua < 15 ? .2 : d.amb, 4.5); if (d.clima) for (let x = Math.max(0, o.x - 5); x <= Math.min(W - 1, o.x + 5); x++) for (let y = Math.max(0, o.y - 5); y <= Math.min(H - 1, o.y + 5); y++) if (Math.hypot(x - o.x, y - o.y) <= d.clima) cli[N(x, y)] = 1; });
    salas.forEach(o => { if (o.t === 'patio') irradia(o.x + o.w / 2, o.y + o.h / 2, 5 + o.w * o.h * .25, 6 + Math.max(o.w, o.h) / 2); });
    const pasa = (x, y, dx, dy) => { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H || tapa[N(nx, ny)]) return false; const m = dy < 0 ? mN[N(x, y)] : dy > 0 ? mN[N(x, y + 1)] : dx < 0 ? mW[O(x, y)] : mW[O(x + 1, y)]; return m === 0 || m === 3; };
    const DD = [[1, 0], [-1, 0], [0, 1], [0, -1]], campos = new Map();
    const campo = (tx, ty) => {
      const k = N(tx, ty); let f = campos.get(k); if (f) return f; f = new Int16Array(n).fill(-1); if (tapa[k]) { campos.set(k, f); return f; } f[k] = 0; const c = [k];
      for (let i = 0; i < c.length; i++) { const x = c[i] % W, y = c[i] / W | 0; for (const [dx, dy] of DD) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue; const m = N(nx, ny); if (f[m] >= 0 || tapa[m] || !pasa(nx, ny, -dx, -dy)) continue; f[m] = f[c[i]] + 1; c.push(m); } }
      campos.set(k, f); return f;
    };
    const colas = new Map();
    return { W, H, sala, obj, tapa, den, venta, mN, mW, amb, cli, campo, pasa, N, O, DD, colas };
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
    const M = S.M, w = clase === 'sala' ? o.w : 1, h = clase === 'sala' ? o.h : 1, d = clase === 'sala' ? SALAS[o.t] : OBJETOS[o.t], coste = clase === 'sala' ? precioSala(o.t, w, h) : d.coste;
    if (o.x < 0 || o.y < 0 || o.x + w > M.W || o.y + h > M.H - 2) return 'Se sale del solar';
    if (clase === 'sala' && !cabe(o.t, w, h, o.l)) { const a = o.l % 2 ? h : w, b = o.l % 2 ? w : h; return a < d.min[0] || b < d.min[1] ? `Muy pequeña: mínimo ${d.min[0]} × ${d.min[1]} con la puerta ahí` : 'Demasiado grande'; }
    const by = S.def.ed[0][1] + S.def.ed[0][3] - 1;
    for (let a = 0; a < w; a++) for (let b = 0; b < h; b++) { const k = M.N(o.x + a, o.y + b); if (M.venta[k] >= 0) return 'Esa ala aún no es tuya'; if (clase === 'sala' && !M.den[k]) return 'Va dentro del edificio'; if (clase === 'obj' && !!M.den[k] === !!d.fuera) return d.fuera ? 'Va en el jardín' : 'Va dentro del edificio'; if (M.sala[k] >= 0 || M.obj[k] >= 0) return 'Ya hay algo ahí'; if ((o.x + a === S.def.pu || o.x + a === S.def.pu + 1) && o.y + b >= by - 1 && o.y + b <= by + 2) return 'Taparía la entrada'; }
    if (coste > S.caja) return 'No llega el dinero';
    if (clase === 'sala') {
      const p = puertaDe(o); if (p) { if (p.fx < 0 || p.fy < 0 || !M.den[M.N(p.fx, p.fy)]) return 'La puerta da a la calle'; const k = M.N(p.fx, p.fy); if (M.tapa[k] || M.sala[k] >= 0 && !SALAS[S.salas[M.sala[k]].t].abierta) return 'La puerta queda tapada'; }
      if ((d.quien || d.serv || ['dorm', 'comedor', 'dia'].includes(o.t)) && !mueblesDe(o).st.length && !mueblesDe(o).ps.length) return 'Así no cabe ningún mueble';
    }
    if (clase === 'sala' || d.tapa) {
      const ss = clase === 'sala' ? [...S.salas, o] : S.salas, oo = clase === 'obj' ? [...S.objs, o] : S.objs, T = mapa(S, ss, oo), e = entrada(S), c = T.campo(e.x | 0, e.y | 0);
      for (const s of ss) { const p = puertaDe(s); if (p ? c[T.N(p.x, p.y)] < 0 : c[T.N(s.x, s.y)] < 0) return 'Cortaría el paso'; }
      if (clase === 'obj') for (const p of todos(S)) if ((p.x | 0) === o.x && (p.y | 0) === o.y) return 'Hay alguien ahí';
    }
    return '';
  }
  const ponSala = (S, o) => { const m = mueblesDe(o); S.salas.push({ id: ++S.uid, t: o.t, x: o.x, y: o.y, w: o.w, h: o.h, l: o.l, p: o.p, occ: m.st.map(() => 0), pocc: m.ps.map(() => 0), cola: [], uso: 0, rota: 0 }); };
  const ponObj = (S, o) => S.objs.push({ id: ++S.uid, t: o.t, x: o.x, y: o.y, occ: o.t === 'domino' ? [0, 0] : [], pocc: [], agua: 100 });
  function construir(S, clase, o) {
    const e = sePuede(S, clase, o); if (e) return e; const c = clase === 'sala' ? precioSala(o.t, o.w, o.h) : OBJETOS[o.t].coste;
    S.caja -= c; (clase === 'sala' ? ponSala : ponObj)(S, o); efecto(S, o.x + (o.w || 1) / 2, o.y + (o.h || 1) / 2, '−' + euros(c), 'gasto'); rehacer(S); desatasca(S); return '';
  }
  // Quien se queda encerrado por una obra sale al pasillo
  function desatasca(S) { const e = entrada(S), c = S.M.campo(e.x | 0, e.y | 0); for (const p of todos(S)) if (c[S.M.N(p.x | 0, p.y | 0)] < 0) { p.x = e.x; p.y = e.y; if (p.est === 'anda') soltar(S, p); p.nx = null; } }
  function demoler(S, clase, id, todo) {
    const L = clase === 'sala' ? S.salas : S.objs, i = L.findIndex(o => o.id === id); if (i < 0) return 'No está'; const o = L[i];
    if (o.t === 'mostrador') return 'El mostrador es de Reme y no se toca';
    for (const p of todos(S)) { if (p.sit === id || p.col === id) soltar(S, p); if (p.hab === id) p.hab = 0; if (p.fijo === id) p.fijo = 0; }
    L.splice(i, 1); S.caja += Math.round((clase === 'sala' ? precioSala(o.t, o.w, o.h) : OBJETOS[o.t].coste) * (todo ? 1 : .5)); rehacer(S); return '';
  }
  function comprarAla(S, i) { const a = S.def.alas[i]; if (!a || S.alas[i]) return 'Ya es tuya'; if (a.p > S.caja) return 'No llega el dinero'; S.caja -= a.p; S.alas[i] = 1; rehacer(S); return ''; }

  // Busca sitio para una sala: pegada a otras, con la puerta a un pasillo
  function buscaSitio(S, t, w, h) {
    const M = S.M, d = SALAS[t]; w = w || d.ini[0]; h = h || d.ini[1]; const L = [], e = entrada(S), dist = M.campo(e.x | 0, e.y | 0);
    const frente = new Set(S.salas.map(puertaDe).filter(Boolean).map(q => M.N(q.fx, q.fy)));
    const ocup = (x, y) => x < 0 || y < 0 || x >= M.W || y >= M.H || !M.den[M.N(x, y)] || M.sala[M.N(x, y)] >= 0;
    for (const [a, b, ls] of w === h || d.abierta ? [[w, h, d.abierta ? [0] : [0, 1, 2, 3]]] : [[w, h, [0, 2]], [h, w, [1, 3]]]) for (let x = 0; x + a <= M.W; x++) for (let y = 0; y + b <= M.H - 2; y++) {
      let ok = 1; for (let i = 0; i < a && ok; i++) for (let j = 0; j < b; j++) { const k = M.N(x + i, y + j); if (!M.den[k] || M.sala[k] >= 0 || M.obj[k] >= 0 || frente.has(k)) { ok = 0; break; } } if (!ok) continue;
      let pg = 0; for (let i = 0; i < a; i++) pg += ocup(x + i, y - 1) + ocup(x + i, y + b); for (let j = 0; j < b; j++) pg += ocup(x - 1, y + j) + ocup(x + a, y + j);
      for (const l of ls) for (const p of [Math.floor(((l % 2 ? b : a) - 1) / 2), 0]) { const o = { t, x, y, w: a, h: b, l, p }, q = puertaDe(o); if (q) { if (ocup(q.fx, q.fy) || M.tapa[M.N(q.fx, q.fy)] || dist[M.N(q.fx, q.fy)] < 0) continue; } let hueco = 0; if (q) for (const [dx, dy] of M.DD) if (!ocup(q.fx + dx, q.fy + dy)) hueco++; L.push([pg / (a + b) * 10 + Math.min(hueco, 2) * 1.6 - (q ? dist[M.N(q.fx, q.fy)] : 6) * .1 - (p === 0 ? .4 : 0), o]); }
    }
    L.sort((a, b) => b[0] - a[0]); const vistos = {}; let n = 0; for (const [, o] of L) { const z = (o.x >> 1) + '_' + (o.y >> 1) + '_' + o.l; if ((vistos[z] = (vistos[z] || 0) + 1) > 2) continue; if (++n > 160) break; const m = sePuede(S, 'sala', o); if (!m || m === 'No llega el dinero') return o; } return null;
  }

  // ---------- Cuentas rápidas ----------
  const todos = S => [...S.res, ...S.vis, ...S.plant];
  const quien = (S, id) => S.res.find(p => p.id === id) || S.vis.find(p => p.id === id) || S.plant.find(p => p.id === id);
  const lugar = (S, id) => S.salas.find(o => o.id === id) || S.objs.find(o => o.id === id);
  const cuenta = (S, t) => S.salas.filter(o => o.t === t).length;
  const cuantos = (S, p) => S.plant.filter(x => x.p === p).length;
  const camas = S => S.salas.reduce((n, o) => n + (o.t === 'dorm' ? mueblesDe(o).st.length : 0), 0);
  const asientos = S => S.salas.reduce((n, o) => n + (o.t === 'comedor' ? mueblesDe(o).st.length : 0), 0);
  const tiene = (S, k) => S.inv.hechos.includes(k);
  const satisfaccion = S => S.res.length ? S.res.reduce((a, p) => a + p.sat, 0) / S.res.length : 0;
  const comidaCalidad = S => { const n = S.res.length, c = S.plant.filter(e => e.p === 'coc' && e.acc === 'puesto' && e.est === 'usa' && (lugar(S, e.sit) || {}).t === 'cocina').length; return n ? lim(c * 20 / n, .15, 1) : 1; };
  const sueldos = S => S.plant.reduce((a, e) => a + e.sueldo, 0);
  const superficie = S => S.salas.reduce((a, o) => a + o.w * o.h, 0);
  const gastosMes = S => ({ sueldos: sueldos(S), comida: S.res.length * 45, local: superficie(S) * 5, intereses: Math.round(S.deuda * .012) });
  const plantas = S => S.objs.filter(o => OBJETOS[o.t] && OBJETOS[o.t].planta).length + S.salas.filter(o => o.t === 'patio').length * 4;

  // ---------- Personas ----------
  const efecto = (S, x, y, tx, c) => { if (S.fx && S.fx.length < 40) S.fx.push({ x, y, tx, c }); };
  const aviso = (S, tx, tipo = '') => { S.avisos.unshift({ id: ++S.uid, mes: S.mes, tx, tipo }); S.avisos.length = Math.min(S.avisos.length, 40); };
  function base(S, x) { const e = entrada(S); return Object.assign({ id: ++S.uid, x: e.x + azar(S) * .6, y: e.y, tx: null, ty: null, sit: 0, si: -1, est: 'libre', acc: '', t: 0, dir: 1, paso: azar(S) * 6 }, x); }
  function mayor(S, k, esp) {
    const f = esp ? ['flora', 'gemelas', 'tiza', 'tabarra'].includes(esp) : azar(S) < .6, nom = esp ? GENTE[esp].corto || GENTE[esp].n : (f ? 'Doña ' : 'Don ') + uno(S, f ? D.NF : D.NM) + ' ' + uno(S, D.AP);
    return base(S, { k, f: f ? 1 : 0, nom, esp: esp || '', edad: 70 + Math.floor(azar(S) * 27), dep: [.8, 1, 1.25][Math.floor(azar(S) * 3)], look: { pelo: f ? uno(S, ['mono', 'rizo', 'melena', 'corto']) : uno(S, ['corto', 'calvo', 'calvo', 'rizo']), tono: Math.floor(azar(S) * 4), ropa: Math.floor(azar(S) * 8), gafas: azar(S) < .45 ? 1 : 0, ayuda: uno(S, ['', '', 'baston', 'andador']) }, com: 65 + azar(S) * 30, cui: 65 + azar(S) * 30, oci: 60 + azar(S) * 30, des: 85, sat: 58, hab: 0, cama: 0, ach: null, pac: 100, prox: 8 + azar(S) * 30, mal: 0, col: 0, atiende: 0 });
  }
  // Los achaques propios de este pueblo, y cómo van apareciendo: primero uno, luego otro
  const propios = S => S.nivel === 'libre' ? [] : S.def.ach.filter(a => !NIVELES.slice(0, S.nivel).some(l => l.ach.includes(a)));
  function presenta(S) {
    const L = S.def.ach.filter(a => !S.ach.includes(a)); if (!L.length) return; const u = propios(S), k = S.ach.length === 0 ? L[0] : (S.ach.length % 2 ? L.find(a => u.includes(a)) : L.find(a => !u.includes(a))) || L[0];
    S.ach.push(k); S.dato = k; if (S.suceso) S.pendAch = 1; else S.suceso = 'nuevo';
  }
  function nuevoAchaque(S, p, t) {
    if (!t) { let L = S.ach; if (p.k === 'v') L = L.filter(a => cuenta(S, ACHAQUES[a].sala)); if (!L.length) return; const u = propios(S).filter(a => L.includes(a)); t = uno(S, [...L, ...u]); }
    p.ach = { t, diag: 0, fallos: 0 }; p.pac = 100;
  }
  function candidato(S, p) { const h = 1 + Math.floor(Math.pow(azar(S), 1.3) * 4.99), r = azar(S) < .7 ? uno(S, Object.keys(RASGOS)) : ''; return { p, nom: uno(S, D.NS) + ' ' + uno(S, D.AP), hab: h, rasgo: r, sueldo: Math.round(PUESTOS[p].sueldo * (.8 + h * .1) * (r === 'sieso' ? .85 : 1) / 5) * 5, bio: uno(S, D.BIOS), look: { pelo: uno(S, ['corto', 'melena', 'mono', 'rizo']), tono: Math.floor(azar(S) * 4), color: Math.floor(azar(S) * 5) } }; }
  function bolsa(S) { S.cand = []; for (const p of Object.keys(PUESTOS)) for (let i = 0; i < 3; i++) S.cand.push(candidato(S, p)); }
  function contratar(S, i) { const c = S.cand[i]; if (!c) return null; const e = base(S, { k: 's', ...c, ene: 100, mor: 70, ocup: 0, fijo: 0, xp: 0 }); S.plant.push(e); S.cand[i] = null; if (S.cand.every(x => !x || x.p !== c.p)) S.cand[i] = candidato(S, c.p); return e; }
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
    let d = vel * dt, g = 0; const M = S.M;
    while (d > 0 && g++ < 40) {
      if (p.nx == null) {
        const cx = Math.floor(p.x), cy = Math.floor(p.y), tx = Math.floor(p.tx), ty = Math.floor(p.ty);
        if (cx === tx && cy === ty) { p.nx = p.tx; p.ny = p.ty; p.fin = 1; }
        else {
          const f = M.campo(tx, ty), v = f[M.N(cx, cy)]; if (v < 0) return 'perdido'; let op = null; const des = (p.id * 7) % 4;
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
  const VR = 2.9, VS = 4.4;
  function salaPara(S, p) { // la mejor cola para lo que necesita ahora
    const tipos = p.ach.diag < 100 ? ['consulta', 'camilla'] : [ACHAQUES[p.ach.t].sala]; let b = null, bv = 1e9;
    for (const o of S.salas) { if (!tipos.includes(o.t)) continue; const v = o.cola.length * 7 + lejos(S, p, o) * .5 + (o.rota ? 60 : 0) + (o.pocc.some(x => x) ? 0 : 6) + (p.ult === o.id && tipos.length > 1 ? 6 : 0); if (v < bv && lejos(S, p, o) < 900) { bv = v; b = o; } } return b;
  }
  function ponerCola(S, p, o) { soltar(S, p); p.col = o.id; o.cola.push(p.id); p.est = 'cola'; p.ci = -1; p.listo = 0; p.falta = ''; }
  function marchar(S, p) { soltar(S, p); p.acc = 'sale'; const q = parada(S); irA(p, q.x, q.y); }
  function vivir(S, p, dt) {
    const f = dt / DIA, noche = esNoche(S), vis = p.k === 'v', M = S.M, casilla = M.N(p.x | 0, p.y | 0), dormido = p.acc === 'duerme' && p.est === 'usa';
    if (!vis) {
      p.com = lim(p.com - 92 * f * (dormido ? .4 : 1) * (tiene(S, 'croq') ? .85 : 1), 0, 100); p.cui = lim(p.cui - 78 * f * p.dep * (dormido ? .4 : 1), 0, 100); p.oci = lim(p.oci - 84 * f * (dormido ? 0 : 1), 0, 100); if (!dormido) p.des = lim(p.des - 62 * f, 0, 100);
      if (p.cui < 52 && !p.atiende) p.pide = 1; if (!p.ach && !noche && (p.prox -= dt) <= 0) { nuevoAchaque(S, p); p.prox = 70 + azar(S) * 80; }
    }
    if (p.ach && p.acc !== 'servicio' && p.acc !== 'sale') { const ban = S.objs.some(o => o.t === 'banco' && Math.abs(o.x + .5 - p.x) + Math.abs(o.y + .5 - p.y) < 2.4); p.pac = lim(p.pac - dt * (vis ? 1.55 : .8) * (ban ? .55 : 1), 0, 100); if (vis && p.pac <= 0) { S.idos++; S.fama = lim(S.fama - .35, 0, 100); efecto(S, p.x, p.y, '¡Me voy!', 'mal'); marchar(S, p); } }

    if (p.est === 'cola') {
      const o = lugar(S, p.col), i = o ? o.cola.indexOf(p.id) : -1; if (i < 0) { p.col = 0; soltar(S, p); return; }
      if (!vis && (p.com < 14 || noche && !p.listo) || p.ach == null) { soltar(S, p); return; }
      if (p.ci !== i) { p.ci = i; const F = filaDe(S, o), q = F[Math.min(i, F.length - 1)], j = i >= F.length ? ((p.id % 5) - 2) * .12 : 0; p.tx = q.x + j; p.ty = q.y + j; p.nx = null; p.anda = 1; }
      if (p.anda) { const r = mover(S, p, dt, VR); if (r === 'llega') { p.anda = 0; p.listo = 1; } if (r === 'perdido') { soltar(S, p); p.t = 1; } if (Math.hypot(p.tx - p.x, p.ty - p.y) < 1.6) p.listo = 1; }
    } else if (p.est === 'anda') {
      const r = mover(S, p, dt, p.look.ayuda === 'andador' ? VR * .85 : VR);
      if (r === 'perdido') { const sale = p.acc === 'sale'; soltar(S, p); p.t = 1; if (sale) p.fuera = 1; else if (M.tapa[casilla]) { const e = entrada(S); p.x = e.x; p.y = e.y; } }
      if (r === 'llega') { p.est = 'usa'; const o = p.sit && lugar(S, p.sit); p.t = { come: 6, ocio: 8, duerme: 3, estar: 5, pasea: 1, espera: 6, servicio: o ? SALAS[o.t].t : 5 }[p.acc] || 3; if (p.acc === 'sale') p.fuera = 1; }
    } else if (p.est === 'usa') {
      if (p.acc === 'servicio') return; p.t -= dt; let sigue = false;
      if (p.acc === 'come') p.com = lim(p.com + 13 * dt * (.35 + .65 * comidaCalidad(S)), 0, 100);
      if (p.acc === 'ocio') { const o = lugar(S, p.sit), an = o && o.t === 'salon' && o.pocc[0] && (quien(S, o.pocc[0]) || {}).est === 'usa'; p.oci = lim(p.oci + dt * (4.4 + (an ? 4.4 : 0) + (o && o.t === 'patio' ? 1.2 : 0)), 0, 100); }
      if (p.acc === 'duerme') { p.des = lim(p.des + dt * (tiene(S, 'colchon') ? 9 : 6.5), 0, 100); sigue = noche || p.des < 55; }
      if (p.acc === 'estar') p.des = lim(p.des + dt * 1.2, 0, 100);
      if (p.t <= 0 && !sigue) soltar(S, p);
    } else {
      p.t -= dt; if (p.t > 0) { return; }
      if (vis) {
        if (!p.ach || noche) { if (p.ach) { S.idos++; S.fama = lim(S.fama - .15, 0, 100); } return marchar(S, p); }
        const o = salaPara(S, p); if (o && o.cola.length < 5) return ponerCola(S, p, o); p.falta = o ? '' : p.ach.diag < 100 ? 'consulta' : ACHAQUES[p.ach.t].sala;
        const s = mejorSitio(S, p, ['dia']); if (s) return sentar(S, p, s[0], s[1], 'espera');
      } else {
        const h = p.hab && S.salas.find(o => o.id === p.hab);
        if (!h) { const c = camaLibre(S); if (c) { p.hab = c[0].id; p.cama = c[1]; } }
        if ((noche && p.com > 8 || p.des < 10) && h) return sentar(S, p, h, p.cama, 'duerme');
        if (p.com < (p.ach ? 38 : 58) && cuenta(S, 'cocina')) { const s = mejorSitio(S, p, ['comedor']); if (s) return sentar(S, p, s[0], s[1], 'come'); }
        if (p.ach && !noche) { const o = salaPara(S, p); p.falta = o ? '' : p.ach.diag < 100 ? 'consulta' : ACHAQUES[p.ach.t].sala; if (o && !(o.cola.length > 7 && azar(S) < .6)) return ponerCola(S, p, o); } else p.falta = '';
        if (p.oci < 74) { const s = mejorSitio(S, p, S.levante > 0 ? ['salon', 'domino'] : ['salon', 'domino', 'patio']); if (s) return sentar(S, p, s[0], s[1], 'ocio'); }
        if (h && azar(S) < .45) return sentar(S, p, h, p.cama, 'estar');
      }
      pasear(S, p, 'pasea');
    }
    if (vis || p.acc === 'sale') return;
    const dm = p.hab && S.salas.find(o => o.id === p.hab), nb = dm ? mueblesDe(dm).st.length : 3, est = S.def.tiempo ? estacion(S) : '', incomodo = est && !M.cli[casilla] && M.den[casilla] ? 7 : 0;
    const obj = .27 * p.com + .2 * p.des + .21 * p.oci + .22 * p.cui + 10 + Math.min(11, M.amb[casilla]) + (nb === 1 ? 4 : nb > 2 ? -3 : 0) + (tiene(S, 'colchon') ? 3 : 0) - Math.min(12, S.mugre.length * .4) - incomodo - (p.ach ? 3 + (100 - p.pac) * .1 : 0) - (p.falta ? 3 : 0) - Math.max(0, (S.precio - 1) * 26) - (p.bos ? 8 : 0) + (S.fiesta > 0 ? 6 : 0);
    p.sat = lim(p.sat + (obj - p.sat) * f * 2.6, 0, 100);
    if (p.sat < 24 && !p.esp && p.acc !== 'sale') { p.mal += dt; if (p.mal > 26) { p.fuera2 = 1; p.hab = 0; aviso(S, p.nom + ' hace la maleta y se va.', 'mal'); S.fama = lim(S.fama - 1.2, 0, 100); efecto(S, p.x, p.y, '¡Adiós!', 'mal'); marchar(S, p); } } else p.mal = Math.max(0, p.mal - dt);
  }
  function pasear(S, p, acc) { const M = S.M, c = M.campo(p.x | 0, p.y | 0); for (let i = 0; i < 8; i++) { const [rx, ry, rw, rh] = uno(S, rects(S)), x = rx + Math.floor(azar(S) * rw), y = ry + Math.floor(azar(S) * rh), k = M.N(x, y); if (M.sala[k] < 0 && c[k] > 0 && c[k] < 22) { soltar(S, p); p.acc = acc; irA(p, x + .5, y + .5); return; } } p.t = 1; }
  function camaLibre(S) { for (const o of S.salas) if (o.t === 'dorm') { const n = mueblesDe(o).st.length; for (let i = 0; i < n; i++) if (!S.res.some(r => r.hab === o.id && r.cama === i)) return [o, i]; } return null; }

  // ---------- Consultas y curas ----------
  function atender(S, dt) {
    for (const o of S.salas) {
      const d = SALAS[o.t]; if (!d.serv) continue; if (o.cola.length) o.cola = o.cola.filter(id => { const p = quien(S, id); return p && p.col === o.id; });
      for (let i = 0; i < o.occ.length; i++) {
        const e = o.pocc[i] && quien(S, o.pocc[i]), esta = e && e.est === 'usa' && e.acc === 'puesto', p = o.occ[i] && quien(S, o.occ[i]);
        if (o.rota) { if (p) { soltar(S, p); p.t = 1; } continue; }
        if (!p) { o.occ[i] = 0; if (esta && o.cola.length) { const c = quien(S, o.cola[0]); if (c && c.listo) sentar(S, c, o, i, 'servicio'); } continue; }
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
    o.uso += 100 / d.vida * (e.rasgo === 'manazas' ? 1.6 : 1) * (tiene(S, 'aceite') ? .58 : 1);
    if (azar(S) < .6 + e.hab * .075 + (e.rasgo === 'fina' ? .12 : 0) + p.ach.fallos * .15) {
      const a = ACHAQUES[p.ach.t], pago = Math.round(a.pago * (tiene(S, 'receta') ? 1.25 : 1) * (.6 + S.precio * .4)); S.caja += pago; S.acum.curas += pago; S.curas++; S.curasPor[p.ach.t] = (S.curasPor[p.ach.t] || 0) + 1; S.fama = lim(S.fama + .42, 0, 100);
      efecto(S, q.x, q.y, '+' + euros(pago), 'cura'); p.ach = null; p.sat = lim(p.sat + 12, 0, 100); if (S.reto && S.reto.ids && S.reto.ids.includes(p.id)) S.reto.ok++; soltar(S, p); if (p.k === 'v') marchar(S, p);
    } else { p.ach.fallos++; p.sat = lim(p.sat - 4, 0, 100); efecto(S, q.x, q.y, uno(S, ['¡Huy!', 'Casi…', 'Por poco']), 'medio'); soltar(S, p); }
    if (o.uso >= 100) explota(S, o);
  }
  function explota(S, o) { o.uso = 100; o.rota = 1; const cx = o.x + o.w / 2, cy = o.y + o.h / 2; efecto(S, cx, cy, '¡BUM!', 'boom'); for (const id of [...o.occ, ...o.pocc]) { const p = id && quien(S, id); if (p) { p.fijo = 0; soltar(S, p); p.t = 1; } } for (let i = 0; i < 4; i++) mancha(S, o.x + azar(S) * o.w, o.y + azar(S) * o.h); aviso(S, SALAS[o.t].maq + ': ha explotado. Hace falta un manitas.', 'mal'); S.boom = 1; }

  // ---------- Plantilla ----------
  const comidaHora = h => h > 12 && h < 15.5 || h > 19.5 && h < 22;
  function valorSala(S, e, o) {
    const d = SALAS[o.t]; if (d.quien !== e.p || o.rota) return -1e9; if (d.serv) { const n = o.cola.length + o.occ.filter((x, i) => x && !o.pocc[i]).length, pers = o.pocc.filter(x => x && x !== e.id).length; return n > pers ? 24 + n * 7 : -35; }
    if (o.t === 'cocina') return 30 + (comidaHora(hora(S)) ? 30 : 0) - o.pocc.filter(x => x && x !== e.id).length * 14; if (o.t === 'taller') return S.inv.cur ? 6 : -40; return 0;
  }
  function buscarPuesto(S, e, minimo = -100) { let b = null, bv = minimo; for (const o of S.salas) { const v0 = valorSala(S, e, o); if (v0 < -1e8) continue; const i = o.pocc.findIndex((x, j) => !x && (!SALAS[o.t].serv || o.occ[j])), j = i >= 0 ? i : o.pocc.indexOf(0); if (j < 0) continue; const v = v0 - lejos(S, e, o) * .35; if (v > bv) { bv = v; b = [o, j, v]; } } return b; }
  function trabajar(S, e, dt) {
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
        const o = lugar(S, e.sit), d = o && SALAS[o.t], con = o && d.serv && o.occ[e.si]; e.t = 1.5; if (con) return; if (e.ene < 20 || !o || o.rota) return soltar(S, e); if (e.fijo === o.id) return;
        if (e.p === 'aux' && !o.cola.length) return soltar(S, e); const v = valorSala(S, e, o), m = buscarPuesto(S, e); if (m && m[0] !== o && m[2] > (o.t === 'cocina' ? (o.pocc.filter(x => x).length > 1 ? 10 : comidaHora(hora(S)) ? 200 : 20) : v + 12)) sentar(S, e, m[0], m[1], 'puesto'); return;
      }
      soltar(S, e);
    }
    e.t -= dt; if (e.t > 0) return;
    if (e.ene < 22) { const s = mejorSitio(S, e, ['pers']); if (s) return sentar(S, e, s[0], s[1], 'descansa'); e.est = 'usa'; e.acc = 'descansa'; e.t = 99; return; }
    if (e.fijo) { const o = lugar(S, e.fijo), i = o ? o.pocc.indexOf(0) : -1; if (o && i >= 0 && !o.rota) return sentar(S, e, o, i, o.t === 'aula' ? 'estudia' : 'puesto'); if (!o || o.t === 'aula' && e.hab > 4) e.fijo = 0; }
    const M = S.M, c = M.campo(e.x | 0, e.y | 0);
    if (e.p === 'man') {
      let b = null, bv = 1e9; const ot = t => S.plant.some(x => x !== e && x.p === 'man' && x.tarea === t && ['limpia', 'riega', 'arregla'].includes(x.acc));
      for (const o of S.salas) if (SALAS[o.t].maq && (o.rota || o.uso > 58 && !o.occ.some(x => x)) && !ot(o.id)) { const q = puertaDe(o), d = c[M.N(q.x, q.y)]; if (d >= 0 && d - (o.rota ? 80 : 22) < bv) { bv = d - (o.rota ? 80 : 22); b = ['arregla', q.x + .5, q.y + .5, o.id]; } }
      for (const o of S.objs) if (OBJETOS[o.t] && OBJETOS[o.t].planta && o.agua < 34 && !ot(o.id)) for (const [dx, dy] of M.DD) { const x = o.x + dx, y = o.y + dy; if (x < 0 || y < 0 || x >= M.W || y >= M.H) continue; const d = c[M.N(x, y)]; if (d >= 0 && d - 4 < bv) { bv = d - 4; b = ['riega', x + .5, y + .5, o.id]; } }
      for (const m of S.mugre) { if (ot(m.id)) continue; const d = c[M.N(m.x | 0, m.y | 0)]; if (d >= 0 && d < bv) { bv = d; b = ['limpia', m.x, m.y, m.id]; } }
      if (b) { e.acc = b[0]; e.tarea = b[3]; irA(e, b[1], b[2]); return; }
    } else {
      const p = buscarPuesto(S, e, e.p === 'aux' ? 0 : -100); let r = null, rv = 1e9;
      if (e.p === 'aux') { for (const q of S.res) { if (!q.pide || q.atiende || q.fuera || q.acc === 'sale' || q.acc === 'servicio') continue; const d = c[M.N(q.x | 0, q.y | 0)]; if (d >= 0 && d + q.cui * .6 < rv) { rv = d + q.cui * .6; r = q; } } if (r && !(p && r.cui > 26 && azar(S) < .75)) { r.atiende = e.id; e.ocup = r.id; e.acc = 'cuida'; irA(e, r.x, r.y); return; } }
      if (p) return sentar(S, e, p[0], p[1], 'puesto');
    }
    pasear(S, e, 'ronda');
  }
  function mancha(S, x, y) { if (S.mugre.length > 36) return; const k = S.M.N(x | 0, y | 0), e = entrada(S); if (S.M.tapa[k] || !S.M.den[k] || S.M.campo(e.x | 0, e.y | 0)[k] < 0) return; S.mugre.push({ id: ++S.uid, x: (x | 0) + .3 + azar(S) * .4, y: (y | 0) + .3 + azar(S) * .4, v: Math.floor(azar(S) * 4) }); }

  // ---------- Sucesos ----------
  const SUCESOS = {
    cole: { q: 'bando', ti: 'Visita del colegio', tx: () => 'Veinticinco niños con un villancico fuera de temporada. Traen macarrones pegados en cartulina.', op: [['Que pasen', S => { S.res.forEach(r => { r.oci = 100; r.sat = lim(r.sat + 6, 0, 100); }); for (let i = 0; i < 9; i++) { const p = uno(S, S.res); if (p) mancha(S, p.x + azar(S) * 2 - 1, p.y); } }], ['Mejor otro día', S => { S.fama = lim(S.fama - 1, 0, 100); }]] },
    feria: { q: 'bando', ti: 'Es la semana de la Feria', tx: () => 'Piden caseta, farolillos y un volumen que se oiga desde el pueblo de al lado.', op: [['Montar caseta (900 €)', S => { S.caja -= 900; S.fiesta = DIA * .8; S.res.forEach(r => { r.oci = 100; }); S.fama = lim(S.fama + 3, 0, 100); }], ['Sevillanas en la radio', S => S.res.forEach(r => { r.oci = lim(r.oci + 20, 0, 100); })]] },
    alcaldesa: { q: 'bando', ti: 'Viene la alcaldesa', tx: () => 'Quiere cortar una cinta. Da igual cuál. Mira los pasillos, las colas y las caras.', op: [['Que venga', S => visita(S, 'bando')], ['Hay obras', S => { S.fama = lim(S.fama - 1, 0, 100); }]] },
    inspeccion: { q: 'baremo', ti: 'Inspección', tx: () => 'He traído la cinta métrica, el termómetro y el gesto. Empezamos por los rincones.', op: [['Adelante, inspectora', S => visita(S, 'baremo')]] },
    levante: { q: 'reme', ti: 'Salta el levante', tx: () => 'Este viento despeina hasta las ideas. Hoy nadie sale al patio y se va a colar polvo por todas partes.', op: [['Cerrar ventanas', S => { S.levante = DIA * .7; for (let i = 0; i < 9; i++) { const [x, y, w, h] = uno(S, rects(S)); mancha(S, x + azar(S) * w, y + azar(S) * h); } }]] },
    palomas: { q: 'reme', ti: '¡Palomas!', tx: () => 'Se ha colado una bandada. Tócalas para espantarlas antes de que lo pongan todo perdido.', op: [['A por ellas', S => { S.palomas = []; for (let i = 0; i < 7; i++) { const [x, y, w, h] = uno(S, rects(S)); S.palomas.push({ id: ++S.uid, x: x + azar(S) * w, y: y + azar(S) * h, t: 2 + azar(S) * 6 }); } }]] },
    aumento: { q: 'emp', ti: 'Quiere hablar contigo', si: S => S.plant.length > 2, pre: S => { const e = [...S.plant].sort((a, b) => b.hab * 10 - b.mor * .1 - a.hab * 10 + a.mor * .1)[0]; S.dato = e.id; }, tx: S => { const e = quien(S, S.dato); return e ? `${e.nom} pide un aumento del 15 %. Dice que en otros sitios le ponen fruta.` : 'Falsa alarma.'; }, op: [['Concederlo', S => { const e = quien(S, S.dato); if (e) { e.sueldo = Math.round(e.sueldo * 1.15); e.mor = 100; } }], ['Ofrecer fruta', S => { const e = quien(S, S.dato); if (e) { e.mor = lim(e.mor - 35, 0, 100); if (e.mor < 25) { aviso(S, e.nom + ' se marcha. Se ha llevado la fruta.', 'mal'); despedir(S, e.id); } } }]] },
    rival: { q: 'ladrillo', ti: 'Una visita de cortesía', si: S => S.plant.length > 3, pre: S => { const L = S.plant.filter(e => e.hab > 1); S.dato = (uno(S, L.length ? L : S.plant)).id; }, tx: S => { const e = quien(S, S.dato); return e ? `Vengo a llevarme a ${e.nom}. En Residencias Ladrillo pagamos más y preguntamos menos.` : 'Volveré.'; }, op: [['Subirle el sueldo un 20 %', S => { const e = quien(S, S.dato); if (e) { e.sueldo = Math.round(e.sueldo * 1.2); e.mor = 100; aviso(S, e.nom + ' se queda. Don Próspero se va dando un portazo giratorio.', 'bien'); } }], ['Que se vaya', S => { const e = quien(S, S.dato); if (e) { aviso(S, e.nom + ' se pasa a Residencias Ladrillo.', 'mal'); despedir(S, e.id); } }]] },
    excursion: { q: 'reme', ti: 'Autobús averiado', si: S => S.ach.some(a => cuenta(S, ACHAQUES[a].sala)), pre: S => { S.dato = uno(S, S.ach.filter(a => cuenta(S, ACHAQUES[a].sala))); }, tx: S => `Se ha parado un autobús en la puerta y vienen todos con lo mismo: ${ACHAQUES[S.dato].n.toLowerCase()}. Si curas a la mayoría a tiempo, pagan muy bien.`, op: [['¡Que entren!', S => { const n = 4 + Math.min(4, Math.floor(S.res.length / 7)), ids = []; for (let i = 0; i < n; i++) { const p = mayor(S, 'v'), q = parada(S); p.x = q.x - azar(S) * 2; p.y = q.y; nuevoAchaque(S, p, S.dato); p.ach.diag = 100; p.pac = 260; S.vis.push(p); ids.push(p.id); } S.reto = { t: 'excursion', ids, ok: 0, tot: n, fin: 62 + n * 5, max: 62 + n * 5, premio: n * 350 }; }], ['Que llamen a la grúa', S => { S.fama = lim(S.fama - 2, 0, 100); }]] },
    bostezo: { q: 'reme', ti: 'Bostezo contagioso', si: S => S.res.length > 7, tx: () => 'Uno bosteza, el de al lado también, y en una hora no queda nadie despierto. Tócalos para darles café antes de que llegue la inspectora.', op: [['Preparar cafeteras', S => { const L = [...S.res]; for (let i = 0; i < 3 && L.length; i++) L.splice(Math.floor(azar(S) * L.length), 1)[0].bos = 6; S.reto = { t: 'bostezo', fin: 48, max: 48, ok: 0, tot: 0, premio: 1800 }; }]] },
    nuevo: { q: 'ach', ti: '', tx: S => ACHAQUES[S.dato].d + ' ' + ACHAQUES[S.dato].c, op: [['Apuntado', () => { }]] },
    resultado: { q: 'info', tx: S => S.info.tx, op: [['De acuerdo', () => { }]] }
  };
  function lanza(S, k) { const d = SUCESOS[k]; if (d.pre) d.pre(S); S.suceso = k; }
  function decidir(S, i) { const d = SUCESOS[S.suceso]; if (!d) return; S.suceso = ''; (d.op[i] || d.op[0])[1](S); }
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
      if (su > 2) v.notas.mugre = 1; else n++; if (sa < 52) v.notas.caras = 1; else n++; if (o && o.cola && o.cola.length > 4) v.notas.colas = 1; else n++; if (o && o.rota) v.notas.rota = 1; else n++; v.pts += n; v.vistos += 4; efecto(S, v.x, v.y, n === 4 ? 'Bien' : n > 2 ? 'Mmm…' : 'Mal', n === 4 ? 'cura' : n > 2 ? 'medio' : 'mal'); v.i++;
    } else if (v.est === 'mira') return finVisita(S, v);
    const q = v.i < v.ruta.length ? v.ruta[v.i] : entrada(S); irA(v, q.x, q.y); if (v.i >= v.ruta.length) v.i = 99;
  }
  function finVisita(S, v) {
    S.visita = null; const n = v.vistos ? v.pts / v.vistos : .5, q = { mugre: 'suciedad en los pasillos', caras: 'caras largas', colas: 'colas de procesión', rota: 'una máquina echando humo' }, L = Object.keys(v.notas).map(k => q[k]), p = L.length ? 'He visto ' + L.join(', ').replace(/, ([^,]*)$/, ' y $1') + '.' : 'No he encontrado nada que reprochar, y lo he intentado.';
    if (n > .84) { const m = v.quien === 'baremo' ? 1000 : 1400; S.caja += m; S.fama = lim(S.fama + 5, 0, 100); resultado(S, v.quien, v.quien === 'baremo' ? 'Apta. Y me fastidia' : '¡Qué maravilla!', p + ` Te corresponde una ayuda de ${euros(m)}.`); }
    else if (n > .62) { S.fama = lim(S.fama + 1, 0, 100); resultado(S, v.quien, 'Aceptable', p + ' Volveré.'); }
    else { const m = v.quien === 'baremo' ? 1200 : 0; S.caja -= m; S.fama = lim(S.fama - 5, 0, 100); resultado(S, v.quien, v.quien === 'baremo' ? 'Esto no puede ser' : 'Qué disgusto', p + (m ? ` Son ${euros(m)} de multa.` : ' No pienso cortar ninguna cinta.')); }
  }
  function pasoReto(S, dt) {
    const r = S.reto; if (!r) return; r.fin -= dt;
    if (r.t === 'excursion') { const quedan = r.ids.filter(id => S.vis.some(p => p.id === id && p.ach)).length; if (r.fin <= 0 || !quedan) { const b = r.ok >= Math.ceil(r.tot * .7); S.reto = null; if (b) { S.caja += r.premio; S.fama = lim(S.fama + 6, 0, 100); } else S.fama = lim(S.fama - 4, 0, 100); resultado(S, 'reme', b ? '¡Autobús despachado!' : 'El autobús se va enfadado', `Curados ${r.ok} de ${r.tot}. ` + (b ? `La compañía paga ${euros(r.premio)} y te recomienda.` : 'Han escrito una reseña. Larga.')); } }
    else { const L = S.res.filter(p => p.bos); r.tot = L.length; for (const p of L) { p.bos -= dt; if (p.bos <= 0) { p.bos = 5 + azar(S) * 4; const v = S.res.filter(q => !q.bos && !q.cafe && Math.hypot(q.x - p.x, q.y - p.y) < 3); if (v.length) { uno(S, v).bos = 5 + azar(S) * 4; } } } if (!L.length || r.fin <= 0) { const b = !L.length; S.reto = null; S.res.forEach(p => { p.bos = 0; p.cafe = 0; }); if (b) { S.caja += r.premio; S.fama = lim(S.fama + 5, 0, 100); } else { S.caja -= 900; S.fama = lim(S.fama - 5, 0, 100); } resultado(S, b ? 'reme' : 'baremo', b ? 'Todos despiertos' : 'Los he encontrado roncando', b ? `Ni un bostezo cuando ha llegado la inspectora. Premio de ${euros(r.premio)}.` : 'Todo el salón en siesta colectiva a las once de la mañana. 900 € de multa.'); } }
  }
  function tocarBostezo(S, p) { if (!p.bos) return false; p.bos = 0; p.cafe = 1; efecto(S, p.x, p.y, '¡Café!', 'cura'); return true; }
  function espantar(S, id) { const i = S.palomas.findIndex(p => p.id === id); if (i < 0) return false; const p = S.palomas[i]; S.palomas.splice(i, 1); S.caja += 40; efecto(S, p.x, p.y, '+40 €', 'cura'); return true; }

  // ---------- Objetivos y peticiones ----------
  const objetivos = S => { const m = S.def.meta || {}, L = []; if (m.res) L.push(['Residentes', S.res.length, m.res]); if (m.curas) L.push(['Achaques curados', S.curas, m.curas]); if (m.fama) L.push(['Fama', S.fama, m.fama]); if (m.sat) L.push(['Ánimo medio', satisfaccion(S), m.sat]); if (m.inventos) L.push(['Inventos', S.inv.hechos.length, m.inventos]); if (m.caja) L.push(['Dinero en caja', S.caja, m.caja]); return L; };
  const valorPeticion = (S, f) => f === 'plantas' ? plantas(S) : f === 'asientos' ? asientos(S) : f === 'patio' ? cuenta(S, 'patio') : f === 'clima' ? S.objs.filter(o => o.t === 'clima').length : f === 'compas' ? S.curasPor.compas || 0 : f === 'inventos' ? S.inv.hechos.length : f === 'maestros' ? S.plant.filter(e => e.hab === 5).length : satisfaccion(S);
  const estrellas = S => S.mes < S.def.oro ? 3 : S.mes < S.def.plata ? 2 : 1;

  // ---------- Paso de tiempo ----------
  function cierreMes(S) {
    const cuotas = Math.round(S.acum.res / DIA * CUOTA * S.precio), g = gastosMes(S), gasto = g.sueldos + g.comida + g.local + g.intereses; S.caja += cuotas - gasto;
    S.hist.push({ mes: S.mes, cuotas, curas: S.acum.curas, ...g, neto: cuotas + S.acum.curas - gasto, caja: S.caja, fama: S.fama, sat: satisfaccion(S), res: S.res.length }); if (S.hist.length > 60) S.hist.shift(); S.acum = { res: 0, curas: 0 }; S.mes++;
    if (S.res.length) S.fama = lim(S.fama + (satisfaccion(S) - 56) * .13, 0, 100); if (S.def.rival) S.rival = lim(S.rival + 1.5 + azar(S) * 2 - (S.fama > S.rival ? 1.5 : 0), 20, 95); bolsa(S);
    for (const e of [...S.plant]) if (e.mor < 6) { aviso(S, e.nom + ' deja una nota y se va a dormir.', 'mal'); despedir(S, e.id); }
    if (S.caja < -3000) { S.apuro++; aviso(S, S.apuro === 1 ? 'Números rojos. Si sigues así el mes que viene, cierran.' : 'El banco cambia la cerradura.', 'mal'); if (S.apuro > 1 && !S.def.libre) S.final = 'quiebra'; } else S.apuro = 0;
    if (S.fama < 8 && !S.def.libre) { S.mala++; aviso(S, S.mala === 1 ? 'La fama está por los suelos. Si no remonta este mes, os cierran.' : 'La Junta de vecinos ha votado. Unánime.', 'mal'); if (S.mala > 1) S.final = 'cierre'; } else S.mala = 0; S.cerrado = 1;
  }
  function paso(S, dt) {
    if (S.suceso || S.final && !S.sigue) return; if (S.pend) { S.pend = 0; S.suceso = 'resultado'; return; } if (S.pendAch) { S.pendAch = 0; S.dato = S.ach[S.ach.length - 1]; S.suceso = 'nuevo'; return; } if (!S.fx) S.fx = [];
    const f = S.t / DIA, noche = esNoche(S); S.acum.res += dt * S.res.length;
    // llegadas
    if (!noche && f > .02) {
      S.tRes -= dt * (.35 + S.fama / 62) * lim(2.1 - S.precio * 1.1, .15, 1.5) * (S.def.rival ? lim(1.15 - S.rival / 260, .7, 1.1) : 1);
      if (S.tRes <= 0) { S.tRes = 9; const c = camaLibre(S); if (c) { const esp = S.def.vip && !S.peti && S.res.length >= 3 ? S.def.vip : '', r = mayor(S, 'r', esp), q = parada(S); r.hab = c[0].id; r.cama = c[1]; r.x = q.x; r.y = q.y; S.res.push(r); sentar(S, r, c[0], c[1], 'estar'); S.llega = 1; if (esp) { S.peti = { k: esp, hecha: 0 }; const P = PETICIONES[esp]; resultado(S, esp, GENTE[esp].n, P.tx); } } else S.espera = Math.min(20, S.espera + 1); }
      const nd = cuenta(S, 'dia'), sit = nd ? S.salas.filter(o => o.t === 'dia').reduce((a, o) => a + o.occ.length, 0) : 0; if (nd && f < .62 && cuenta(S, 'consulta') && S.ach.some(a => cuenta(S, ACHAQUES[a].sala))) { S.tVis -= dt * (.3 + S.fama / 58); if (S.tVis <= 0) { S.tVis = 78 / (3 + Math.min(10, sit * .4)) + S.salas.reduce((a, o) => a + (o.cola ? o.cola.length : 0), 0) * .5; if (S.vis.length < sit + 2) { const p = mayor(S, 'v'), q = parada(S); p.x = q.x; p.y = q.y; nuevoAchaque(S, p); S.vis.push(p); p.t = 0; S.bus = 5; } } }
    }
    if (S.bus > 0) S.bus -= dt;
    for (const r of S.res) vivir(S, r, dt); for (const r of S.vis) vivir(S, r, dt); if (S.vis.some(p => p.fuera)) S.vis = S.vis.filter(p => !p.fuera); if (S.res.some(p => p.fuera)) S.res = S.res.filter(p => !p.fuera);
    atender(S, dt); for (const e of S.plant) trabajar(S, e, dt); if (S.visita) pasoVisita(S, S.visita, dt); pasoReto(S, dt);
    S.tMug -= dt; if (S.tMug <= 0) { const L = todos(S); S.tMug = 230 / (10 + L.length) * (tiene(S, 'escoba') ? 2 : 1); const p = L.length && uno(S, L); if (p) mancha(S, p.x, p.y); }
    let seca = 0; for (const o of S.objs) if (OBJETOS[o.t] && OBJETOS[o.t].planta) { const a = o.agua; o.agua = Math.max(0, o.agua - dt / DIA * 42); if (a >= 15 && o.agua < 15) seca = 1; } if (seca) rehacer(S);
    if (S.palomas.length) for (const p of [...S.palomas]) { p.t -= dt; if (p.t <= 0) { p.t = 3 + azar(S) * 5; mancha(S, p.x, p.y); const [x, y, w, h] = uno(S, rects(S)); p.vx = x + azar(S) * w; p.vy = y + azar(S) * h; } if (p.vx != null) { const a = p.vx - p.x, b = p.vy - p.y, l = Math.hypot(a, b); if (l < .1) p.vx = null; else { p.x += a / l * Math.min(l, 5 * dt); p.y += b / l * Math.min(l, 5 * dt); p.dir = a - b > 0 ? 1 : -1; } } if (S.gato && Math.hypot(S.gato.x - p.x, S.gato.y - p.y) < .8) S.palomas.splice(S.palomas.indexOf(p), 1); }
    if (S.gato) { const g = S.gato; if (g.est === 'anda') { const r = mover(S, g, dt, S.palomas.length ? 3.6 : 1.7); if (r) { g.est = 'usa'; g.t = S.palomas.length ? .3 : 3 + azar(S) * 9; } } else if ((g.t -= dt) <= 0) { if (S.palomas.length) { const p = S.palomas[0], k = S.M.N(p.x | 0, p.y | 0); if (S.M.campo(g.x | 0, g.y | 0)[k] >= 0) irA(g, p.x, p.y); else pasear(S, g, 'ronda'); } else pasear(S, g, 'ronda'); } }
    if (S.inv.cur) { const n = S.plant.filter(e => e.acc === 'puesto' && e.est === 'usa' && (lugar(S, e.sit) || {}).t === 'taller'); for (const e of n) S.inv.pts += dt * (.5 + e.hab * .14); if (S.inv.pts >= INVENTOS[S.inv.cur].pts) { const k = S.inv.cur; S.inv.hechos.push(k); S.inv.pts = 0; S.inv.cur = Object.keys(INVENTOS).find(q => !S.inv.hechos.includes(q)) || ''; resultado(S, 'reme', 'Invento terminado: ' + INVENTOS[k].n.toLowerCase(), INVENTOS[k].d); } }
    for (const k of ['levante', 'fiesta']) if (S[k] > 0) S[k] -= dt; S.tMeg -= dt; if (S.tMeg <= 0) { S.tMeg = 24 + azar(S) * 20; S.mega = S.salas.some(o => o.cola.length > 5) && azar(S) < .5 ? uno(S, D.QUEJAS) : uno(S, D.MEGA); }
    // achaques nuevos: cuando los anteriores ya tienen sala, o si te duermes en los laureles
    if (!noche && S.res.length >= 2 && S.ach.length < S.def.ach.length && (S.tAch -= dt) <= 0) { const listo = S.ach.every(a => cuenta(S, ACHAQUES[a].sala)); if (listo || S.tAch < -DIA * 1.6) { presenta(S); S.tAch = DIA * .55; return; } }
    // sucesos
    if (!noche && !S.reto && !S.visita && !S.palomas.length && S.res.length >= 4 && (S.tSuc -= dt) <= 0 && !S.suceso) { S.tSuc = DIA * (S.def.tutorial ? 2.4 : 1.05 + azar(S) * .6); const L = S.def.sucesos.filter(k => k !== S.ultSuc && (!SUCESOS[k].si || SUCESOS[k].si(S))); if (L.length) { const k = uno(S, L); S.ultSuc = k; lanza(S, k); } }
    // peticiones y final de nivel
    if ((S.tObj -= dt) <= 0) {
      S.tObj = .5; if (S.peti && !S.peti.hecha) { const P = PETICIONES[S.peti.k]; if (valorPeticion(S, P.f) >= P.v) { S.peti.hecha = 1; S.caja += P.premio; S.fama = lim(S.fama + 4, 0, 100); resultado(S, S.peti.k, 'Petición cumplida', `Bueno. No está mal. Aquí tienes ${euros(P.premio)} y mi bendición.`); } }
      const O = objetivos(S); if (O.length && !S.final && !S.sigue && O.every(o => Math.floor(o[1]) >= o[2])) { S.final = 'exito'; S.est = estrellas(S); }
    }
    S.t += dt; if (S.t >= DIA) { S.t -= DIA; cierreMes(S); }
  }

  // ---------- Partida ----------
  function nueva(nivel = 0, sem = Date.now() & 0xffffff) {
    const def = defNivel(nivel), S = { v: 3, nivel, sem, uid: 0, t: 0, mes: 0, caja: def.caja, deuda: 0, precio: 1, fama: def.fama, rival: 35, alas: (def.alas || []).map(() => 0), salas: [], objs: [], res: [], vis: [], plant: [], mugre: [], palomas: [], gato: null, visita: null, reto: null, espera: 0, curas: 0, curasPor: {}, idos: 0, inv: { hechos: [], cur: 'pantuflas', pts: 0 }, hist: [], avisos: [], cand: [], acum: { res: 0, curas: 0 }, suceso: '', ultSuc: '', dato: 0, info: null, pend: 0, pendAch: 0, ach: [], tAch: 26, peti: null, tRes: 2, tVis: 2, tMug: 6, tMeg: 14, tSuc: DIA * (def.tutorial ? 2.2 : .9), tObj: 1, mega: 'Residencia abierta. El café, recién hecho.', levante: 0, fiesta: 0, bus: 0, apuro: 0, mala: 0, final: '', sigue: 0, tuto: def.tutorial ? 0 : -1, fx: [] };
    Object.defineProperty(S, 'def', { get: () => defNivel(S.nivel), enumerable: false });
    const [ex, ey, ew, eh] = def.ed[0], by = ey + eh - 1, dn = (x, y) => def.ed.some(([a, b, w, h]) => x >= a && y >= b && x < a + w && y < b + h);
    ponObj(S, { t: 'mostrador', x: def.pu + 3, y: by - 1 });
    const jard = [[def.pu - 2, by + 2], [def.pu + 3, by + 2], [def.pu - 5, by + 2], [def.pu + 6, by + 2]]; for (const [x, y] of jard) if (x > 0 && x < def.W - 1 && y < def.H - 2 && !dn(x, y)) ponObj(S, { t: 'naranjo', x, y });
    for (const x of [def.pu - 1, def.pu + 2]) ponObj(S, { t: 'farola', x, y: by + 3 });
    rehacer(S); if (def.ini === 'basico') { ponSala(S, { t: 'cocina', x: ex, y: ey, w: 4, h: 3, l: 0, p: 1 }); ponSala(S, { t: 'comedor', x: ex + 4, y: ey, w: 5, h: 4, l: 0, p: 2 }); rehacer(S); }
    if (def.gato) S.gato = { id: ++S.uid, k: 'g', x: def.pu + .5, y: by - 2.5, est: 'libre', t: 3, dir: 1, paso: 0 };
    bolsa(S); return S;
  }
  function credito(S, imp) { if (imp > 0) { if (S.deuda + imp > TOPE_CREDITO) return 'El banco dice que ya vale'; S.deuda += imp; S.caja += imp; return ''; } imp = Math.min(-imp, S.deuda, Math.max(0, S.caja)); if (imp <= 0) return 'Nada que devolver'; S.deuda -= imp; S.caja -= imp; return ''; }

  // Coger a alguien de la plantilla y soltarlo en otra casilla. En una sala suya, se queda fijo.
  const leVale = (e, o) => SALAS[o.t].quien === e.p || o.t === 'aula' || o.t === 'pers';
  function dejar(S, id, x, y) {
    const e = S.plant.find(p => p.id === id), M = S.M; x |= 0; y |= 0; if (!e || x < 0 || y < 0 || x >= M.W || y >= M.H) return 'Ahí no'; const k = M.N(x, y), q = entrada(S);
    if (M.tapa[k] || M.campo(q.x | 0, q.y | 0)[k] < 0) return 'Ahí no se puede'; soltar(S, e); e.fijo = 0; e.x = x + .5; e.y = y + .5; e.t = .5; const o = M.sala[k] >= 0 && S.salas[M.sala[k]]; if (!o) return '';
    if (o.t === 'pers') { const j = o.pocc.indexOf(0); if (j >= 0 && e.ene < 95) sentar(S, e, o, j, 'descansa'); return 'A descansar un rato'; }
    if (leVale(e, o)) { e.fijo = o.id; return o.t === 'aula' ? (e.hab > 4 ? 'Ya lo sabe todo' : 'A estudiar') : 'Se queda fijo en ' + SALAS[o.t].n.toLowerCase(); } return '';
  }

  // El consejo más urgente de Reme: [texto, panel, pestaña, sala sugerida]
  function consejo(S) {
    const n = S.res.length, L = abiertas(S.nivel, 'salas'), cola = S.salas.filter(o => SALAS[o.t].serv && o.cola.length > 3).sort((a, b) => b.cola.length - a.cola.length)[0], falta = {}; for (const p of [...S.res, ...S.vis]) if (p.falta && !cuenta(S, p.falta)) falta[p.falta] = (falta[p.falta] || 0) + 1;
    const f = Object.keys(falta).sort((a, b) => falta[b] - falta[a])[0], rota = S.salas.find(o => o.rota);
    if (S.reto && S.reto.t === 'bostezo') return ['¡Café! Toca a quien bosteza.']; if (S.palomas.length) return ['Toca las palomas para espantarlas.'];
    if (!cuenta(S, 'dorm')) return ['Sin dormitorios no viene nadie. Empieza por ahí.', 'construir', 'vida', 'dorm'];
    if (!cuenta(S, 'cocina')) return ['Hace falta una cocina. Y alguien que sepa encenderla.', 'construir', 'vida', 'cocina']; if (!cuenta(S, 'comedor')) return ['¿Dónde van a comer, en la escalera? Pon un comedor.', 'construir', 'vida', 'comedor'];
    if (!cuantos(S, 'coc')) return ['La cocina no cocina sola. Contrata a alguien.', 'personal', 'coc']; if (!cuantos(S, 'aux')) return ['Necesitas auxiliares: son quienes ayudan a todo el mundo.', 'personal', 'aux'];
    if (S.caja < 0) return ['Estás en números rojos. Pide un crédito o sube la tarifa.', 'gestion', 'dinero']; if (rota && !cuantos(S, 'man')) return ['Ha explotado una máquina y no hay manitas. Contrata a uno.', 'personal', 'man'];
    if (f) return [falta[f] > 1 ? `Hay ${falta[f]} personas que necesitan esto: ${SALAS[f].n.toLowerCase()}.` : `Alguien necesita esto: ${SALAS[f].n.toLowerCase()}.`, 'construir', SALAS[f].g, f];
    for (const o of S.salas) if (SALAS[o.t].serv && o.cola.length && !o.pocc.some(x => x)) { const q = SALAS[o.t].quien; if (cuantos(S, q) < S.salas.filter(s => SALAS[s.t].quien === q && s.cola.length).length || !cuantos(S, q)) return [`En ${SALAS[o.t].n.toLowerCase()} hay gente y no hay quien atienda. Falta plantilla: ${PUESTOS[q].pl.toLowerCase()}.`, 'personal', q]; }
    if (n > 3 && !cuenta(S, 'salon')) return ['Se aburren. Un salón con tele y dominó obra milagros.', 'construir', 'vida', 'salon']; const esp = S.res.filter(r => r.pide && !r.atiende).length; if (esp > 2 + n * .18) return [`Hay ${esp} residentes pidiendo ayuda. Contrata auxiliares.`, 'personal', 'aux'];
    if (S.mugre.length > 9) return ['Esto está hecho una cuadra. Más manitas.', 'personal', 'man']; if (S.salas.some(o => SALAS[o.t].maq && o.uso > 75) && !cuantos(S, 'man')) return ['Una máquina echa chispas. Contrata un manitas antes de que explote.', 'personal', 'man'];
    if (n > cuantos(S, 'coc') * 20) return ['La cocina no da abasto. Otra persona, por favor.', 'personal', 'coc']; if (n * .5 > asientos(S)) return ['Comen por turnos y de pie. Amplía el comedor.', 'construir', 'vida', 'comedor'];
    if (cola) return [`Mira qué cola en ${SALAS[cola.t].n.toLowerCase()}. Otra igual ayudaría.`, 'construir', SALAS[cola.t].g, cola.t]; if (L.includes('pers') && S.plant.length > 5 && !cuenta(S, 'pers')) return ['La plantilla descansa en el suelo. Ponles una sala.', 'construir', 'vida', 'pers'];
    if (S.def.tiempo && estacion(S) && n > 5 && S.objs.filter(o => o.t === 'clima').length < 3) return [estacion(S) === 'calor' ? 'Se están derritiendo. Pon climatizadores.' : 'Hace un frío que pela. Pon climatizadores.', 'construir', 'objs', 'clima'];
    if (camas(S) - n < 2 && S.espera > 1) return [`No quedan camas y ${S.espera} familias han llamado. Más dormitorios.`, 'construir', 'vida', 'dorm']; if (L.includes('dia') && !cuenta(S, 'dia') && n > 7) return ['Con un centro de día vendrían visitantes, y pagan bien.', 'construir', 'vida', 'dia'];
    if (L.includes('bano') && n > 9 && !cuenta(S, 'bano')) return ['Un baño adaptado haría que cada ayuda cundiera más.', 'construir', 'vida', 'bano']; if (S.def.meta && S.def.meta.inventos && !cuenta(S, 'taller')) return ['Este pueblo pide inventos. Monta un taller.', 'construir', 'mejora', 'taller'];
    if (S.peti && !S.peti.hecha) return [`${GENTE[S.peti.k].corto || GENTE[S.peti.k].n} sigue esperando: ${PETICIONES[S.peti.k].n.toLowerCase()}.`, 'objetivos']; return ['Todo en orden. Me da mala espina.', 'objetivos'];
  }
  const guardar = S => { const { M, fx, ...r } = S; return JSON.stringify(r); };
  function cargar(t) { const S = typeof t === 'string' ? JSON.parse(t) : t; if (!S || S.v !== 3) return null; Object.defineProperty(S, 'def', { get: () => defNivel(S.nivel), enumerable: false }); S.fx = []; rehacer(S); return S; }

  return { DIA, CUOTA, TOPE_CREDITO, MESES, nueva, paso, hora, esNoche, mesDe, estacion, abiertas, canon, girar, punto, puertaDe, mueblesDe, precioSala, cabe, sePuede, construir, demoler, comprarAla, buscaSitio, todos, quien, lugar, cuenta, cuantos, camas, asientos, satisfaccion, comidaCalidad, gastosMes, plantas, contratar, despedir, soltar, credito, objetivos, valorPeticion, estrellas, SUCESOS, decidir, tocarBostezo, espantar, consejo, entrada, parada, filaDe, rects, euros, miles, tiene, aviso, efecto, guardar, cargar, lanza, rehacer, explota, dejar, leVale };
})();
if (typeof module !== 'undefined') module.exports = Motor;
