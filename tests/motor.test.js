// Pruebas del motor. Se lanzan con: node --test tests/motor.test.jsmotor.test.js
const test = require('node:test'), assert = require('node:assert'), M = require('../js/motor.js'), D = require('../js/datos.js'), Mu = require('../js/muebles.js'), { jugar } = require('./bot.js');
const corre = (S, s) => { for (let i = 0; i < s * 10; i++) { if (S.suceso) M.decidir(S, 0); M.paso(S, .1); } };

test('cada achaque tiene su sala y cada sala con plantilla, su puesto', () => {
  for (const [k, a] of Object.entries(D.ACHAQUES)) assert.equal(D.SALAS[a.sala].serv, 'cura', k);
  for (const [k, s] of Object.entries(D.SALAS)) if (s.quien) assert.ok(D.PUESTOS[s.quien], k);
  for (const n of D.NIVELES) for (const a of n.ach) assert.ok(D.NIVELES.slice(0, D.NIVELES.indexOf(n) + 1).some(l => l.salas.includes(D.ACHAQUES[a].sala)), `${n.n} pide ${a} sin ofrecer la sala`);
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
  for (const [k, d] of Object.entries(M.SUCESOS)) for (let i = 0; i < d.op.length; i++) { const S = jugar(4, 3, 3); S.final = ''; S.sigue = 1; S.suceso = ''; S.reto = S.visita = null; S.palomas = []; if (k === 'nuevo') S.dato = 'siesta'; if (k === 'resultado') S.info = { q: 'reme', ti: '', tx: 'x' }; if (d.si && !d.si(S)) continue; M.lanza(S, k); assert.ok(d.tx(S).length > 0, k); M.decidir(S, i); corre(S, 90); assert.ok(!S.reto && !S.visita, `${k} se queda colgado`); }
});

test('nadie se queda clavado', () => {
  const S = jugar(5, 3, 5); S.final = ''; S.sigue = 1; const antes = new Map(), quieto = new Map(); for (let s = 0; s < 70; s++) { corre(S, 1); for (const p of M.todos(S)) { const k = p.x.toFixed(2) + p.y.toFixed(2); if (p.est === 'anda' && antes.get(p.id) === k) quieto.set(p.id, (quieto.get(p.id) || 0) + 1); else quieto.set(p.id, 0); antes.set(p.id, k); assert.ok(quieto.get(p.id) < 12, `${p.nom} lleva ${quieto.get(p.id)} s sin moverse (${p.acc})`); } }
});

test('los ocho pueblos se pueden ganar siguiendo a Reme', () => { for (let n = 0; n < D.NIVELES.length; n++) { const S = jugar(n, 3, 40); assert.equal(S.final, 'exito', `${D.NIVELES[n].n}: ${S.final || 'sin acabar'}`); } });
