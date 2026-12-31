// Pruebas del motor. Se lanzan con: node --test tests/motor.test.js
const test = require('node:test'), assert = require('node:assert'), M = require('../js/motor.js'), D = require('../js/datos.js'), Mu = require('../js/muebles.js'), { jugar } = require('./bot.js');
const corre = (S, s) => { for (let i = 0; i < s * 10; i++) { if (S.suceso) M.decidir(S, 0); if (S.duelo) M.finDuelo(S, 8); if (S.juego) M.finJuego(S, 3); M.paso(S, .1); } };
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
  for (const [k, d] of Object.entries(M.SUCESOS)) for (let i = 0; i < (typeof d.op === 'function' ? 2 : d.op.length); i++) { const S = jugar(4, 3, 3); S.final = ''; S.sigue = 1; S.suceso = ''; S.reto = S.visita = null; S.palomas = []; if (k === 'nuevo') S.dato = 'siesta'; if (k === 'resultado') S.info = { q: 'reme', ti: '', tx: 'x' }; if (k === 'quedarse') { corre(S, 30); const p = S.vis.find(v => v.usu); if (!p) continue; S.suceso = ''; S.reto = null; S.dato = p.id; } if (k === 'percance') { S.per = 'mapa'; S.dato = S.res[0].id; Object.assign(S.via, { est: 'fuera', d: 'playa', t: 9, T: 33, ids: [], st: [] }); } if (k === 'cumple') S.cumple = S.res[0].id; if (/^adios|^carta$/.test(k)) { S.adios = { nom: 'Doña Inés Vela', f: 1, edad: 91, vec: 3, look: S.res[0].look, mes: 1, ob: 0 }; S.carta = { m: 0, nom: 'Doña Inés Vela', i: 0 }; S.info = { tx: 'x' }; } if (k === 'cruce') S.info = { q: 'emp', ti: 'x', tx: 'x', cab: 'x' }; if (k === 'pique') { const [a, b] = S.plant; a.pique = b.id; b.pique = a.id; S.pique = a.id; } if (k === 'romance' || k === 'boda') { S.amor = { a: S.res[0].id, b: S.res[1].id, f: k === 'boda' ? 1 : 0, mes: 0 }; S.dato = S.res[0].id; } if (k === 'brote') S.res.slice(0, 4).forEach(p => { p.bar = 100; }); if (d.si && !d.si(S)) continue; M.lanza(S, k); assert.ok(d.tx(S).length > 0, k); M.decidir(S, i); if (S.duelo) M.finDuelo(S, i ? 0 : 14); S.tSuc = 1e9; if (S.juego) M.finJuego(S, i ? 0 : 99); let fin = 0; for (let s = 0; s < 110 && !fin; s++) { corre(S, 1); fin = !S.reto && !S.visita && !S.duelo && !S.juego; } assert.ok(fin, `${k} se queda colgado`); assert.ok(Number.isFinite(S.caja) && Number.isFinite(S.fama), k); }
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

test('una excursión sale, tiene percance, vuelve entera y trae recuerdo', () => {
  const S = jugar(4, 3, 5); S.final = ''; S.sigue = 1; S.caja = 5e4; S.via.est = ''; S.via.enfriar = 0; S.reto = S.visita = null; S.res.forEach(r => { r.ach = null; }); S.tAch = S.tSuc = 1e9; const n = S.via.n; assert.equal(M.planear(S, { d: 'museo', gorras: 1, bocas: 1 }), ''); let fuera = 0, per = 0; for (let i = 0; i < 320 && S.via.n === n; i++) { if (S.suceso === 'percance') per = 1; corre(S, 1); fuera = Math.max(fuera, S.res.filter(r => r.est === 'fuera').length); } assert.ok(fuera >= 2, 'no ha ido nadie'); assert.equal(S.via.n, n + 1); assert.ok(S.res.every(r => r.est !== 'fuera'), 'alguien no ha vuelto'); assert.ok(S.regalos.croquetona > 0); assert.match(M.planear(S, { d: 'playa' }), /mes/);
  const L = []; for (let y = 0; y < S.def.H; y++) for (let x = 0; x < S.def.W; x++) if (!M.sePuede(S, 'obj', { t: 'croquetona', x, y })) L.push([x, y]); const k = S.regalos.croquetona, c = S.caja; assert.equal(M.construir(S, 'obj', { t: 'croquetona', x: L[0][0], y: L[0][1] }), ''); assert.equal(S.regalos.croquetona, k - 1); assert.equal(S.caja, c); M.demoler(S, 'obj', S.objs.at(-1).id); assert.equal(S.regalos.croquetona, k);
});

test('a la planta de arriba se sube en ascensor, y si se rompe lo arregla un manitas', () => {
  const S = M.nueva(11, 2); S.caja = 1e6; const [x, y, w, h] = S.def.alas[1].r, e = M.entrada(S), k = () => S.M.campo(e.x | 0, e.y | 0)[S.M.N(x + (w >> 1), y + (h >> 1))]; assert.ok(k() < 0, 'se llega sin comprarla'); assert.equal(M.comprarAla(S, 1), ''); assert.ok(k() > 0, 'no se puede subir');
  pon(S, 'cocina', 'comedor'); assert.equal(M.construir(S, 'sala', { t: 'dorm', x: x + 4, y: y + 1, w: 5, h: 3, l: 0, p: 2 }), ''); contrata(S, 'coc', 'aux', 'man'); S.tSuc = S.tAch = 1e9; corre(S, 150); assert.ok(S.res.some(r => r.hab), 'nadie duerme arriba'); assert.ok(S.asc.uso > 0, 'nadie usa el ascensor'); S.asc.rota = 1; corre(S, 90); assert.equal(S.asc.rota, 0); assert.match(M.demoler(S, 'obj', S.objs.find(o => o.t === 'ascensor').id), /edificio/);
});

test('los que asaltan la nevera vuelven a la cama con el turno de noche', () => {
  const asaltos = con => { const S = jugar(6, 3, 7); S.final = ''; S.sigue = 1; S.caja = 1e6; S.tSuc = S.tAch = 1e9; S.cuentas = {}; S.plant.filter(p => p.p === 'aux').slice(0, con).forEach(p => { p.turno = 1; }); corre(S, 480); assert.ok(S.plant.every(p => p.est !== 'fuera' || p.turno || p.acc === 'conduce' || p.acc === 'viaje')); return [S.cuentas.asaltos || 0, S.cuentas.noct || 0]; }; const a = asaltos(0), b = asaltos(3); assert.ok(a[0] > 0, 'nadie asalta la nevera'); assert.ok(b[1] > 0, 'nadie los devuelve a la cama'); assert.ok(b[0] < a[0], `${a[0]} asaltos sin turno, ${b[0]} con turno`);
});

test('la dentadura se atrapa y la urgencia pasa la primera', () => {
  const S = jugar(9, 3, 5); S.final = ''; S.sigue = 1; S.suceso = ''; S.reto = null; const p = S.res.find(r => !r.ach && r.est !== 'fuera'); p.ach = { t: 'dentadura', diag: 0, fallos: 0 }; p.pac = 100; M.paso(S, .1); assert.equal(S.dent.length, 1); assert.ok(M.atrapar(S, S.dent[0].id)); assert.equal(p.ach.diag, 100); corre(S, 2); assert.ok(S.dent.every(d => d.de !== p.id)); // puede haber otra suelta, pero no la suya
  const o = S.salas.find(q => D.SALAS[q.t].serv && q.t !== 'consulta'), { ponerCola, mayor } = M._; const L = [0, 1, 2].map(() => { const v = mayor(S, 'v'); S.vis.push(v); return v; }); o.cola.length = 0; ponerCola(S, L[0], o); ponerCola(S, L[1], o); L[2].urg = 1; ponerCola(S, L[2], o); assert.equal(o.cola[0], L[2].id);
});

test('hay boda, amistades y vecinos que cuentan su historia', () => {
  const S = jugar(11, 3, 40); assert.ok(S.bodas > 0); assert.ok(S.res.filter(r => r.casado).length !== 1); assert.ok(S.fiestas >= 10); assert.ok(S.album.length > 0); assert.ok(S.res.every(r => r.vec == null || D.VECINOS[r.vec][2] == null || D.VECINOS[r.vec][2] === (r.f ? 1 : 0)), 'historia que no pega');
});

test('el reto de la semana es el mismo toda la semana y cambia las reglas', () => {
  const a = D.semana(new Date(2027, 0, 4)), b = D.semana(new Date(2027, 0, 10)), c = D.semana(new Date(2027, 0, 11)); assert.deepEqual(a, b); assert.notEqual(a.id, c.id); assert.equal(D.semana(new Date(2026, 11, 31)).id, '2026-53'); for (let i = 0; i < 300; i++) { const R = D.semana(new Date(2027, 0, 4 + i * 7)); assert.ok(D.NIVELES[R.nivel] && R.mods.every(k => D.MODS[k]) && R.mods[0] !== R.mods[1]); }
  const S = M.nueva(3, 5, { mods: ['pobre', 'banco'], semana: 'x' }), N = M.nueva(3, 5); assert.ok(S.caja < N.caja); assert.match(M.credito(S, 5000), /banco/); const X = M.cargar(M.guardar(S)); assert.match(M.credito(X, 5000), /banco/); assert.equal(X.def.n, N.def.n);
});

test('el arranque: don Anselmo no pasa hambre, se cura y las puertas se abren una vez', () => {
  const S = M.apertura(M.nueva(0, 5)), sala = t => assert.equal(M.construir(S, 'sala', M.buscaSitio(S, t)), ''), ficha = p => M.contratar(S, S.cand.findIndex(c => c && c.p === p)); corre(S, 60); const a = S.res[0];
  assert.equal(S.res.length, 1); assert.equal(S.t, 0); assert.ok(a.ach && a.com > 80); sala('dorm'); corre(S, 5); assert.ok(a.hab); sala('siesta'); ficha('aux'); corre(S, 45); assert.equal(S.curas, 1); assert.equal(a.ach, null); const c = S.caja;
  corre(S, 30); assert.equal(S.caja, c); M.abrir(S); assert.equal(S.abre, 0); corre(S, 12); assert.ok(S.t > 5 && S.res.length > 1); assert.equal(M.cargar(M.guardar(S)).res[0].nom, a.nom);
});

test('Reme solo pide lo que se puede contratar o construir en ese pueblo', () => {
  for (let n = 0; n < D.NIVELES.length; n++) { const S = M.nueva(n, 9), sal = M.abiertas(n, 'salas'); for (let i = 0; i < 14; i++) S.mugre.push({ id: 9e5 + i, x: 7 + i % 6, y: 9 }); for (let i = 0; i < 900; i++) { M.paso(S, .1); if (S.suceso) M.decidir(S, 0); S.final = ''; if (i % 20) continue; const c = M.consejo(S); if (c[1] === 'personal') { assert.ok(M.oficios(S).includes(c[2]), c[0]); M.contratar(S, S.cand.findIndex(x => x && x.p === c[2])); } if (c[1] === 'construir' && D.SALAS[c[3]]) { assert.ok(sal.includes(c[3]), c[0]); const o = M.buscaSitio(S, c[3]); if (o) M.construir(S, 'sala', o); } } }
});

test('las historias de vecinos empiezan, se resuelven y pagan una sola vez', () => {
  assert.equal(D.CUENTOS.length, D.VECINOS.length); const base = M.guardar(jugar(4, 3, 4)); for (let v = 0; v < D.CUENTOS.length; v++) {
    const S = M.cargar(base); S.final = ''; S.sigue = 1; S.tuto = -1; S.caja = 60000; const p = S.res.find(r => r.est !== 'fuera' && !r.esp); p.vec = v; p.f = D.VECINOS[v][2] == null ? p.f : D.VECINOS[v][2]; S.cu = { a: null, h: {}, x: {}, cola: [], esp: 0, llama: p.id, cruce: -1 }; const h0 = S.caja; p.hab = p.hab || 1;
    assert.ok(M.atiende(S, p)); assert.ok(M.SUCESOS.cuentoA.tx(S).length > 20); M.decidir(S, 0); let g = 0; while (S.suceso !== 'cuentoF' && g++ < 4000) {
      const e = M.encargo(S), a = S.cu.a; assert.ok(a, 'se ha perdido la historia ' + v); if (a.c.length) M.mira(S, a.c[0].id); else if (e && e.ir) { const [c, , t] = e.ir, o = c && D.SALAS[t] ? M.buscaSitio(S, t) : null; if (o) M.construir(S, 'sala', o); else if (!D.SALAS[t]) for (let i = 0; i < 40; i++) M.construir(S, 'obj', { t, x: 5 + i % 9, y: 6 + (i / 9 | 0) }); else for (const q of S.salas.filter(s => s.t === 'siesta' || s.t === 'gim')) M.demoler(S, q.id); }
      else for (const q of [...S.res, ...S.plant]) if (M.pregunta(S, q)) break; if (S.suceso && S.suceso !== 'cuentoF') { M.decidir(S, 0); continue; } if (S.suceso) break; S.juego = null; S.duelo = null; S.reto = null; S.final = ''; for (const r of S.res) { r.sat = 80; r.com = r.cui = 90; } M.paso(S, .1);
    }
    assert.equal(S.suceso, 'cuentoF', D.CUENTOS[v].ti); assert.equal(M.opciones(S).length, 2); const c = S.caja; M.decidir(S, 1); assert.equal(S.suceso, 'cuentoR'); assert.equal(S.caja, c + 400); assert.equal(S.cu.h[v], 1); assert.ok(!/[{|}]/.test(M.SUCESOS.cuentoR.tx(S))); M.decidir(S, 0); assert.equal(S.cu.a, null); assert.equal(M.cargar(M.guardar(S)).cu.h[v], 1);
  }
});

test('las historias de dos se resuelven y vuelven unos meses después, si siguen los dos', () => {
  const base = M.guardar(jugar(4, 3, 4)); for (let i = 0; i < D.CRUCES.length; i++) for (const op of [0, 1]) {
    const c = D.CRUCES[i], S = M.cargar(base); S.final = ''; S.sigue = 1; S.tuto = -1; S.caja = 6e4; S.tAch = S.tSuc = S.tRes = 1e9; S.adi = 0; const L = S.res.filter(r => r.est !== 'fuera' && !r.esp), [p, q] = L; for (const r of S.res) if (c.v.includes(r.vec)) { r.vec = null; }
    [p, q].forEach((r, j) => { r.vec = c.v[j]; r.conoce = 1; r.ach = null; const g = D.VECINOS[c.v[j]][2]; if (g != null) r.f = g; }); S.cu = { a: null, h: {}, x: {}, cola: [], esp: 1e9, llama: p.id, cruce: i, edad: 0 }; S.suceso = ''; S.reto = S.visita = null;
    assert.ok(M.pareja(S, i)); assert.ok(M.atiende(S, p)); const tx = M.SUCESOS.cuentoA.tx(S); assert.ok(!/[{|}\[\]]/.test(tx), tx); assert.equal(M.tituloCuento(S), c.ti); M.decidir(S, 0); let g = 0; while (S.suceso !== 'cuentoF' && g++ < 4000) {
      const e = M.encargo(S), a = S.cu.a; assert.ok(a, 'se ha perdido ' + c.ti); assert.equal(M.preguntable(S, q), false); if (a.c.length) { assert.ok(!/[{|}\[\]]/.test(M.mira(S, a.c[0].id)[0])); } else if (e.ir) { for (let y = 0; y < S.def.H && M.encargo(S) && S.objs.filter(o => o.t === e.ir[2]).length < 4; y++) for (let x = 0; x < S.def.W; x++) if (!M.sePuede(S, 'obj', { t: e.ir[2], x, y })) { M.construir(S, 'obj', { t: e.ir[2], x, y }); break; } M.paso(S, .1); }
      else { let ya = 0; for (const r of [...S.res, ...S.plant]) { const d = M.pregunta(S, r); if (d) { assert.ok(!/[{|}\[\]]/.test(d), d); ya = 1; break; } } if (!ya) M.paso(S, .1); } if (S.suceso && S.suceso !== 'cuentoF') M.decidir(S, 0); S.juego = S.duelo = S.reto = null; S.final = ''; for (const r of [p, q]) { r.sat = 80; r.acc = r.acc === 'sale' ? '' : r.acc; }
    }
    assert.equal(S.suceso, 'cuentoF', c.ti); M.decidir(S, op); assert.equal(S.suceso, 'cuentoR'); assert.equal(S.cu.x[i].op, op); assert.equal(S.cu.cola.length, 1); M.decidir(S, 0); const X = M.cargar(M.guardar(S)), m0 = X.mes, dm = c.op[op][2].m;
    for (let k = 0; k < 4000 && X.suceso !== 'cruce'; k++) { M.paso(X, .1); if (X.suceso && X.suceso !== 'cruce') M.decidir(X, 0); X.juego = X.duelo = X.reto = X.visita = null; X.final = ''; X.caja = 6e4; X.cu.llama = 0; X.cu.esp = 1e9; X.adi = 0; for (const r of X.res) { r.sat = Math.max(r.sat, 70); r.ach = null; } } assert.equal(X.suceso, 'cruce', c.ti); assert.ok(X.mes - m0 >= dm && X.mes - m0 <= dm + 1, c.ti); assert.ok(!/[{|}\[\]]/.test(X.info.tx + X.info.nota)); assert.ok(X.info.tx.length > 60 && X.info.nota); M.decidir(X, 0); assert.equal(X.cu.cola.length, 0);
    if (!i) { const Y = M.cargar(M.guardar(S)); Y.res = Y.res.filter(r => r.id !== q.id); for (let k = 0; k < 3000; k++) { M.paso(Y, .1); assert.notEqual(Y.suceso, 'cruce'); if (Y.suceso) M.decidir(Y, 0); Y.juego = Y.duelo = Y.reto = null; Y.final = ''; } }
  }
});

test('en una casa nadie repite historia, nombre ni biografía', () => {
  assert.ok(D.VECINOS.length === 48 && D.AFICION.length === 48 && D.CUENTOS.length === 48 && D.ADIOS.length === 48); const P = Object.values(D.PLANTILLA).flat(); assert.equal(new Set(P.map(e => e[0])).size, P.length); assert.equal(new Set(P.flatMap(e => [e[1], e[2]])).size, P.length * 2); for (const p in D.PUESTOS) assert.ok(D.PLANTILLA[p].length > 5, p);
  for (const n of [0, 4, 7, 11]) { const S = jugar(n, 5, 40), un = L => assert.equal(new Set(L).size, L.length); un(S.res.map(r => r.vec).filter(v => v != null)); un(S.res.map(r => r.nom)); const E = [...S.plant, ...S.cand.filter(Boolean)]; un(E.map(e => e.nom)); un(E.map(e => e.bio)); if (S.mes > 3) assert.ok(S.plant.some(e => e.conf && e.mas), 'nadie coge confianza'); un(S.fa.resenas.slice(0, 7).map(x => x.tx)); }
  // aunque se contrate a todo el mundo
  const S = M.nueva('libre', 2); S.caja = 1e9; for (let i = 0; i < 60; i++) { const k = S.cand.findIndex(c => c && c.p === 'coc'); M.contratar(S, k); } assert.equal(new Set(S.plant.map(e => e.nom)).size, 60);
  // una partida vieja con repetidos se arregla al abrirla
  const V = JSON.parse(M.guardar(jugar(3, 3, 4))); V.res.forEach(r => { r.vec = 4; r.conoce = 1; }); V.plant.forEach(e => { e.bio = 'Corre poco, pero no para.'; delete e.mas; }); V.cand.forEach(c => { if (c) delete c.mas; }); const X = M.cargar(JSON.stringify(V)); assert.equal(X.res.filter(r => r.vec === 4).length, 1); assert.equal(new Set(X.plant.map(e => e.bio)).size, X.plant.length); assert.ok(X.cand.every(c => c.mas));
});

test('las despedidas son pocas, tienen límites, dejan recuerdo y se pueden quitar', () => {
  const mira = (n, sem, x = {}) => { const S = M.nueva(n, sem, { tranq: 1, ...(x.op || {}) }); S.caja = 1e7; S.sinAdios = x.sin || 0; const veces = []; for (const t of ['cocina', 'comedor', 'salon', 'bano', ...Array(6).fill('dorm')]) { const o = M.buscaSitio(S, t); if (o) M.construir(S, 'sala', o); } for (const p of ['coc', 'coc', 'aux', 'aux', 'aux', 'man', 'man', 'art', 'san']) contrata(S, p); S.tAch = 1e9;
    for (let i = 0; i < M.DIA * 34 * 10; i++) { M.paso(S, .1); S.caja = 1e7; S.final = ''; if (S.juego) M.finJuego(S, 3); if (S.duelo) M.finDuelo(S, 5); for (const r of S.res) { r.sat = Math.max(r.sat, 75); r.ach = null; } if (S.suceso === 'adios') { veces.push(S.mes); assert.ok(S.adios.edad >= 80); assert.ok(!/[{|}]/.test(M.SUCESOS.adios.tx(S) + M.SUCESOS.adios.nota(S))); assert.equal(M.opciones(S).length, 2); const c = S.caja, f = S.fama, b = M.satisfaccion(S), k = veces.length & 1; M.decidir(S, k ? 0 : 1); assert.equal(S.suceso, 'adiosR'); assert.equal(S.caja, c); assert.ok(S.fama >= f); assert.ok(M.satisfaccion(S) >= b - .01); assert.equal(S.memoria.length, veces.length); const o = S.objs.find(q => q.id === S.memoria.at(-1).ob); assert.ok(o, 'sin sitio'); assert.equal(o.t, k ? 'arbolito' : 'memoria'); } if (S.suceso) M.decidir(S, 0); } return { S, veces }; };
  let total = 0; for (const [n, s] of [[2, 1], [4, 2], ['libre', 3], ['libre', 4]]) { const { S, veces } = mira(n, s); total += veces.length; assert.ok(veces.length <= 6, veces.join()); veces.forEach((m, i) => assert.ok(m >= 4 && (!i || m - veces[i - 1] >= 6), veces.join())); if (veces.length > 1) assert.equal(S.carta === null || S.carta.m > S.mes - 1, true);
    for (const a of S.memoria) assert.ok(!S.res.some(r => r.vec === a.vec), 'vuelve la misma historia'); const o = S.objs.find(q => q.t === 'arbolito'); if (o) { const x = o.x, y = o.y; let ok = 0; for (let i = 1; i < 12 && !ok; i++) if (!M.pruebaMudar(S, o, x + i, y)) { assert.equal(M.mudar(S, o.id, x + i, y), ''); ok = 1; } assert.ok(ok); assert.notEqual(o.x, x); assert.equal(M.cargar(M.guardar(S)).objs.find(q => q.id === o.id).nom, o.nom); } }
  assert.ok(total >= 3, 'no hay ninguna: ' + total); assert.equal(mira('libre', 3, { sin: 1 }).veces.length, 0); assert.equal(mira(1, 3).veces.length, 0); assert.equal(mira(4, 2, { op: { mods: ['pobre', 'barro'], semana: 'x' } }).veces.length, 0);
});

test('la partida cabe en un código, vuelve igual y no se cuela nada raro', async () => {
  const L = require('../js/llevar.js'), S = jugar(5, 3, 6), aj = { prog: [3, 0, 2], album: { 4: { n: 'Doña Inés', f: 1, l: { pelo: 'mono' } } }, logros: { boda: 1 }, musica: false }, t = await L.empaca(aj, M.guardar(S)); assert.ok(t.startsWith('ACHAQUE1.') && t.length < 60000, t.length);
  const d = await L.abre('Mira mi partida:\n' + t.replace(/(.{70})/g, '$1\n')), X = M.cargar(JSON.stringify(d.partida)); assert.equal(M.guardar(X), M.guardar(M.cargar(M.guardar(S)))); assert.equal(d.aj.musica, undefined); assert.equal(await L.abre(t.slice(0, 900)), null); assert.equal(await L.abre('hola'), null); assert.equal(await L.abre('ACHAQUE1.AAAA'), null);
  const m = L.junta({ prog: [1, 2], album: { 4: { n: 'Aquí', l: {} }, 9: { n: 'B', l: {} } }, logros: {} }, { ...d.aj, semanas: { '2027-1': 99 } }); assert.deepEqual(m.prog.slice(0, 3), [3, 2, 2]); assert.equal(m.album[4].n, 'Aquí'); assert.ok(m.album[9] && m.logros.boda); assert.equal(m.semanas['2027-1'], 3);
  const malo = 'ACHAQUE0.' + Buffer.from(JSON.stringify({ v: 1, aj: { album: { 1: { n: '<img src=x onerror=alert(1)>' }, '"><b>': 1 }, prog: 'x' }, partida: { nomb: '"><script>' } })).toString('base64url'), q = await L.abre(malo); assert.ok(!/[<>"]/.test(q.aj.album[1].n + q.partida.nomb)); assert.equal(Object.keys(q.aj.album).length, 1); assert.deepEqual(L.junta({}, q.aj).album, {});
});

test('la lluvia empieza y acaba una vez al mes, aunque la partida avance', () => {
  const S = M.nueva('libre', 11); S.caja = 1e6; let cambios = 0, antes = false, mes = 0, max = 0, llovio = 0; for (let i = 0; i < M.DIA * 14 * 10; i++) { M.paso(S, .1); if (S.suceso) M.decidir(S, 0); S.final = ''; if (S.mes !== mes) { mes = S.mes; cambios = 0; } const a = M.clima(S).lluvia > .05; if (a !== antes) { antes = a; cambios++; max = Math.max(max, cambios); llovio += a; } }
  assert.ok(max <= 2, 'cambia ' + max + ' veces en un mes'); assert.ok(llovio > 1, 'no llueve');
});

test('el gato duerme donde hay sitio y se va si alguien lo quiere', () => {
  const S = jugar(4, 3, 4); S.final = ''; S.sigue = 1; let veces = 0, sent = 0; for (let i = 0; i < 9000; i++) { M.paso(S, .1); if (S.suceso) M.decidir(S, 0); S.juego = null; S.duelo = null; S.reto = null; S.final = ''; const l = M.duermeGato(S); if (l) { veces++; const o = M.lugar(S, l.o); assert.ok(o); if (!l.c) sent = Math.max(sent, (o.t === 'pers' ? o.pocc : o.occ)[l.i] ? 1 : 0); } }
  assert.ok(veces > 200, 'el gato no duerme'); assert.equal(sent, 0);
});

test('el tiempo es estable, llueve en su época y la lluvia vacía el patio', () => {
  const S = M.nueva('libre', 7); let mojados = 0, verano = 0; for (let m = 0; m < 240; m++) { S.mes = m; let l = 0; for (let f = 0; f < 1; f += .02) { S.t = M.DIA * f; const c = M.clima(S); assert.deepEqual(c, M.clima(S)); for (const k of ['lluvia', 'mojado', 'viento', 'arco']) assert.ok(c[k] >= 0 && c[k] <= 1, k); l = Math.max(l, c.lluvia); } if (l > .2) { mojados++; if ([5, 6, 7].includes(M.mesDe(S))) verano++; } } assert.ok(mojados > 40 && mojados < 100, 'llueve ' + mojados); assert.ok(verano < 12, 'verano ' + verano);
});

test('decorar cuesta, se guarda, sigue al reformar y sube el ánimo', () => {
  const S = M.nueva(1, 3); S.caja = 1e4; pon(S, 'dorm', 'dorm', 'consulta'); const [a, b] = S.salas.filter(o => o.t === 'dorm'), c = S.caja, est = { p: 'rosa', s: 'nogal', c: 'gatos' }, n = M.precioEstilo(S, a.id, a.est, est); assert.equal(n, 60 + 40 + a.w * a.h * 7); assert.equal(M.decorar(S, a.id, est), ''); assert.equal(S.caja, c - n); assert.deepEqual(a.est, est); assert.equal(M.precioEstilo(S, a.id, a.est, est), 0); assert.equal(M.decorar(S, a.id, est, 1), ''); assert.deepEqual(b.est, est); assert.equal(M.decorar(S, 0, { z: 'madera' }), ''); const X = M.cargar(M.guardar(S)); assert.deepEqual(X.salas.find(o => o.id === a.id).est, est); assert.equal(X.pas.z, 'madera'); const q = { ...a }; M.demoler(S, 'sala', a.id, true); assert.equal(M.construir(S, 'sala', q), ''); assert.deepEqual(S.salas.at(-1).est, est); S.caja = 5; assert.match(M.decorar(S, b.id, { p: 'cal' }), /dinero/); M.estilo(S, b.id, {}); assert.equal(b.est, undefined);
});

test('entre una carta y la siguiente hay un respiro, salvo lo que es consecuencia o tiene hora', () => {
  const CON = /^(resultado|cuento|adiosR|f_uvas|f_sanjuan|f_verbena|quejas)/; let n = 0, juntas = 0; for (const nivel of [3, 7, 11]) { const S = M.nueva(nivel, 4, { tranq: 1 }); S.caja = 1e6; pon(S, 'cocina', 'comedor', 'consulta', 'salon', 'dorm', 'dorm', 'dorm', 'dorm', 'bano'); contrata(S, 'coc', 'aux', 'aux', 'san', 'man', 'art'); let t = 0, ult = -99;
    for (let i = 0; i < M.DIA * 9 * 10; i++) { M.paso(S, .1); t += .1; S.caja = 1e6; S.final = ''; if (S.juego) { M.finJuego(S, 3); ult = t; } if (S.duelo) { M.finDuelo(S, 8); ult = t; } if (S.suceso) { const k = S.suceso; if (!CON.test(k)) { n++; if (t - ult < M.HUECO - .3) juntas++; } M.decidir(S, 0); ult = t; } } }
  assert.ok(n > 20, 'pocas cartas: ' + n); assert.equal(juntas, 0);
});

test('en modo tranquilo no hay quiebra', () => { const S = M.nueva(1, 2, { tranq: 1 }); S.caja = -9e4; corre(S, 400); assert.equal(S.final, ''); assert.equal(M.estrellas(S), 1); });

test('se abren partidas guardadas con la versión anterior', () => {
  const S = jugar(3, 3, 3), v = JSON.parse(M.guardar(S)); for (const k of ['fam', 'fa', 'coc', 'cd', 'duelo', 'duelos', 'edi']) delete v[k]; v.acum = { res: 3, curas: 0 }; v.cand = v.cand.filter(c => !c || c.p !== 'con'); v.salas.forEach(o => { if (o.t === 'bano') o.occ = []; if (o.t === 'dia') { o.occ.push(0); o.pocc = []; } }); const X = M.cargar(JSON.stringify(v)); X.final = ''; X.sigue = 1; corre(X, 200); assert.ok(X.coc.platos > 0 && Number.isFinite(X.caja) && Number.isFinite(X.fama)); assert.ok(X.cand.some(c => c && c.p === 'con'));
});

test('los doce pueblos se pueden ganar siguiendo a Reme', () => { for (let n = 0; n < D.NIVELES.length; n++) { const S = jugar(n, 3, 40); assert.equal(S.final, 'exito', `${D.NIVELES[n].n}: ${S.final || 'sin acabar'}`); } });

test('la copia sin conexión incluye todo lo que carga la página', () => {
  const fs = require('node:fs'), lee = f => fs.readFileSync(require('node:path').join(__dirname, '..', f), 'utf8'), h = lee('index.html'), sw = lee('sw.js'), m = JSON.parse(lee('manifest.webmanifest')), F = [...h.matchAll(/(?:src|href)="((?:js|css|iconos)\/[^"]+)"/g)].map(x => x[1]);
  assert.ok(F.length > 18); for (const f of F) assert.ok(sw.includes(`'${f}'`), `falta en sw.js: ${f}`); for (const [, f] of sw.matchAll(/'((?:js|css|iconos)\/[^']+)'/g)) assert.ok(lee(f).length, f); assert.ok(h.includes(sw.match(/TIPOS = '([^']+)'/)[1])); for (const i of m.icons) assert.ok(lee(i.src).length);
});
