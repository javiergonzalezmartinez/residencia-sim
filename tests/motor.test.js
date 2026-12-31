// Pruebas del motor. Se lanzan con: node --test tests/motor.test.jsmotor.test.js
const test = require('node:test'), assert = require('node:assert'), M = require('../js/motor.js'), D = require('../js/datos.js'), Mu = require('../js/muebles.js'), { jugar } = require('./bot.js');
const corre = (S, s) => { for (let i = 0; i < s * 10; i++) { if (S.suceso) M.decidir(S, 0); if (S.duelo) M.finDuelo(S, 8); M.paso(S, .1); } };
const pon = (S, ...L) => { for (const t of L) { const o = M.buscaSitio(S, t); assert.ok(o, 'sin sitio para ' + t); assert.equal(M.construir(S, 'sala', o), '', t); } }, contrata = (S, ...L) => { for (const p of L) assert.ok(M.contratar(S, S.cand.findIndex(c => c && c.p === p)), p); };

test('cada achaque tiene su sala y cada sala con plantilla, su puesto', () => {
  for (const [k, a] of Object.entries(D.ACHAQUES)) assert.equal(D.SALAS[a.sala].serv, 'cura', k);
  for (const [k, s] of Object.entries(D.SALAS)) if (s.quien) assert.ok(D.PUESTOS[s.quien], k);
  for (const [i, n] of D.NIVELES.entries()) for (const a of n.ach) assert.ok(M.abiertas(i, 'salas').includes(D.ACHAQUES[a].sala), `${n.n} pide ${a} sin ofrecer la sala`);
});

test('los muebles caben en todas las medidas y con la puerta en cualquier sitio', () => {
  for (const [t, d] of Object.entries(D.SALAS)) for (let w = d.min[0]; w <= d.max[0]; w++) for (let h = d.min[1]; h <= d.max[1]; h++) for (let p = 0; p < (d.abierta ? 1 : w); p++) {
    const m = Mu.amuebla(t, w, h, p); for (const [u, v] of [...m.st, ...m.ps]) assert.ok(u > 0 && v > 0 && u < w && v < h, `${t} ${w}x${h}: sitio fuera`); if (d.serv) assert.equal(m.st.length, m.ps.length, t); if (d.serv || t === 'dorm') assert.ok(m.st.length > 0, `${t} ${w}x${h}: sin sitio`);
  }
});

test('no se puede construir donde no toca', () => {
  const S = M.nueva(1, 1), o = M.buscaSitio(S, 'dorm'); assert.equal(M.sePuede(S, 'sala', o), '');
  assert.match(M.sePuede(S, 'sala', { ...o, x: -3 }), /solar/); assert.match(M.sePuede(S, 'sala', { ...o, w: 1 }), /pequeña/); assert.match(M.sePuede(S, 'sala', { t: 'dorm', x: 22, y: 8, w: 3, h: 3, l: 0, p: 1 }), /tuya/);
  M.construir(S, 'sala', o); assert.match(M.sePuede(S, 'sala', o), /algo/); S.caja = 10; const q = M.buscaSitio(S, 'gim'); assert.match(M.sePuede(S, 'sala', q), /dinero/);
  const caja = S.caja, id = S.salas.at(-1).id; M.demoler(S, 'sala', id, true); assert.equal(S.caja, caja + M.precioSala('dorm', o.w, o.h));
});

test('una partida guardada sigue exactamente igual', () => {
  const A = jugar(2, 3, 3); A.fx = []; const B = M.cargar(M.guardar(A)); corre(A, 60); corre(B, 60); const { M: _, ...a } = A, { M: __, ...b } = B; assert.deepEqual(JSON.parse(JSON.stringify({ ...a, fx: 0 })), JSON.parse(JSON.stringify({ ...b, fx: 0 }))); assert.equal(M.cargar('{"v":1}'), null);
});

test('coger a alguien y soltarlo en su sala lo deja fijo, y el aula enseña', () => {
  const S = M.nueva('libre', 4); S.caja = 1e6; for (const t of ['consulta', 'aula', 'dorm']) M.construir(S, 'sala', M.buscaSitio(S, t)); const e = M.contratar(S, S.cand.findIndex(c => c.p === 'san' && c.hab < 5)), sala = t => S.salas.find(o => o.t === t);
  let o = sala('consulta'); M.dejar(S, e.id, o.x + 1, o.y + 1); assert.equal(e.fijo, o.id); o = sala('aula'); M.dejar(S, e.id, o.x + 1, o.y + 1); const n = e.hab; corre(S, 260); assert.ok(e.hab > n, 'no ha aprendido'); assert.match(M.dejar(S, e.id, 0, S.def.H - 1), /^Ahí/);
});

test('todos los sucesos tienen salida, elija lo que elija', () => {
  for (const [k, d] of Object.entries(M.SUCESOS)) for (let i = 0; i < d.op.length; i++) { const S = jugar(4, 3, 3); S.final = ''; S.sigue = 1; S.suceso = ''; S.reto = S.visita = null; S.palomas = []; if (k === 'nuevo') S.dato = 'siesta'; if (k === 'resultado') S.info = { q: 'reme', ti: '', tx: 'x' }; if (k === 'quedarse') { corre(S, 30); const p = S.vis.find(v => v.usu); if (!p) continue; S.suceso = ''; S.reto = null; S.dato = p.id; } if (k === 'brote') S.res.slice(0, 4).forEach(p => { p.bar = 100; }); if (d.si && !d.si(S)) continue; M.lanza(S, k); assert.ok(d.tx(S).length > 0, k); M.decidir(S, i); if (S.duelo) M.finDuelo(S, i ? 0 : 14); S.tSuc = 1e9; corre(S, 90); assert.ok(!S.reto && !S.visita && !S.duelo, `${k} se queda colgado`); }
});

test('nadie se queda clavado', () => {
  const S = jugar(5, 3, 5); S.final = ''; S.sigue = 1; const antes = new Map(), quieto = new Map(); for (let s = 0; s < 70; s++) { corre(S, 1); for (const p of M.todos(S)) { const k = p.x.toFixed(2) + p.y.toFixed(2); if (p.est === 'anda' && antes.get(p.id) === k) quieto.set(p.id, (quieto.get(p.id) || 0) + 1); else quieto.set(p.id, 0); antes.set(p.id, k); assert.ok(quieto.get(p.id) < 12, `${p.nom} lleva ${quieto.get(p.id)} s sin moverse (${p.acc})`); } }
});

test('la comida caduca, se puede tirar, y si se sirve hay barrigas', () => {
  const S = M.nueva(9, 3); S.caja = 1e5; S.coc.auto = 0; pon(S, 'cocina', 'comedor', 'dorm', 'dorm', 'bano'); contrata(S, 'coc', 'aux'); S.coc.lotes = [{ n: 90, v: 1, m: 90, mala: 1 }]; let enfermos = 0; for (let i = 0; i < 160 && !enfermos; i++) { corre(S, 1); enfermos = M.enfermos(S).length; S.caja = 1e5; } assert.ok(enfermos > 0, 'nadie se ha puesto malo');
  const p = M.enfermos(S)[0]; for (let i = 0; i < 3; i++) M.manzanilla(S, p); assert.equal(p.bar, 0); const n = M.malas(S); assert.ok(n > 0); assert.equal(M.tirar(S), n); assert.equal(M.malas(S), 0); assert.equal(M.pedir(S), ''); assert.match(M.pedir(S), /camino/); corre(S, 8); assert.ok(M.raciones(S) > 0, 'el pedido no llega');
});

test('la despensa alarga la vida de la comida', () => {
  const dura = con => { const S = M.nueva(9, 3); S.caja = 1e5; S.coc.auto = 0; pon(S, 'cocina', ...(con ? ['despensa'] : [])); S.coc.lotes = [{ n: 20, v: 100, m: 100 }]; let t = 0; while (M.raciones(S) && t < 400) { corre(S, 1); t++; } return t; }; assert.ok(dura(1) > dura(0) * 2, `${dura(0)} s sin despensa, ${dura(1)} s con ella`);
});

test('las familias vienen, se sientan y dejan reseña; de pie, peor', () => {
  const media = con => { const S = M.nueva(8, 5); S.caja = 1e6; pon(S, 'cocina', 'comedor', 'dorm', 'dorm', 'dorm', 'salon', ...(con ? ['visitas'] : [])); contrata(S, 'coc', 'aux', 'aux', 'man', 'art'); S.tAch = 1e9; S.tSuc = 1e9; corre(S, 640); assert.ok(S.fa.n > 8, 'solo ' + S.fa.n); assert.ok(S.fam.length < 14, 'se acumulan familiares'); assert.ok(!S.res.some(r => r.cita && !S.fam.some(f => f.id === r.cita.f)), 'cita colgada'); return S.fa.suma / S.fa.n; }; const a = media(1), b = media(0); assert.ok(a > b + .5, `${a.toFixed(2)} con sala, ${b.toFixed(2)} sin ella`);
});

test('la furgoneta trae a la misma gente, y quien coge confianza se queda', () => {
  const S = M.nueva(10, 4); S.caja = 1e6; pon(S, 'cocina', 'comedor', 'dorm', 'dorm', 'dorm', 'dorm', 'dorm', 'dia', 'consulta'); contrata(S, 'coc', 'con', 'san', 'art', 'aux', 'aux'); S.tSuc = 1e9; S.tAch = 1e9; corre(S, 200); assert.ok(S.cd.usu.length >= 3, 'solo ' + S.cd.usu.length); const antes = new Set(S.cd.usu.map(u => u.id)); corre(S, 80); assert.ok(S.cd.usu.filter(u => antes.has(u.id)).length >= antes.size - 1, 'cambia la gente'); corre(S, 1200); assert.ok(S.cd.vecinos > 0, 'nadie se queda'); assert.ok(!S.plant.some(e => e.est === 'fuera' && S.cd.est === 'base'), 'conductor perdido');
});

test('un ala comprada siempre tiene por dónde entrar', () => {
  for (const n of [...D.NIVELES.keys(), 'libre']) { const S = M.nueva(n, 1); S.caja = 1e6; const e = M.entrada(S); S.def.alas && S.def.alas.forEach((a, i) => { M.comprarAla(S, i); const [x, y, w, h] = a.r, c = S.M.campo(e.x | 0, e.y | 0); assert.ok(c[S.M.N(x + (w >> 1), y + (h >> 1))] >= 0, `${S.def.n}, ala ${i}`); }); }
});

test('se abren partidas guardadas con la versión anterior', () => {
  const S = jugar(3, 3, 3), v = JSON.parse(M.guardar(S)); for (const k of ['fam', 'fa', 'coc', 'cd', 'duelo', 'duelos', 'edi']) delete v[k]; v.acum = { res: 3, curas: 0 }; v.cand = v.cand.filter(c => !c || c.p !== 'con'); v.salas.forEach(o => { if (o.t === 'bano') o.occ = []; if (o.t === 'dia') { o.occ.push(0); o.pocc = []; } }); const X = M.cargar(JSON.stringify(v)); X.final = ''; X.sigue = 1; corre(X, 200); assert.ok(X.coc.platos > 0 && Number.isFinite(X.caja) && Number.isFinite(X.fama)); assert.ok(X.cand.some(c => c && c.p === 'con'));
});

test('los once pueblos se pueden ganar siguiendo a Reme', () => { for (let n = 0; n < D.NIVELES.length; n++) { const S = jugar(n, 3, 40); assert.equal(S.final, 'exito', `${D.NIVELES[n].n}: ${S.final || 'sin acabar'}`); } });
