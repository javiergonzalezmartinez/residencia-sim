/* Despedidas. De vez en cuando falta alguien, y la casa lo recuerda.
   Reglas: pocas, nunca en los dos primeros pueblos ni en un reto, sin coste para quien juega, sin chistes,
   y se pueden quitar en el menú de pausa (S.sinAdios). No toca la pantalla. */
(() => {
  'use strict';
  const D = typeof Datos !== 'undefined' ? Datos : require('./datos.js'), M = typeof Motor !== 'undefined' ? Motor : require('./motor.js');
  const { G, SUCESOS, DIA, quien, sePuede, rehacer, entrada } = M, { azar, uno, lim, casa } = M._;

  Object.assign(D.OBJETOS, {
    arbolito: { n: 'Árbol con nombre', coste: 0, regalo: 1, memo: 1, amb: 4, tapa: 1, fuera: 1, d: 'Lo plantó toda la casa.' },
    memoria: { n: 'Un recuerdo', coste: 0, regalo: 1, memo: 1, amb: 4, tapa: 1, d: 'Está donde se ve al entrar.' }
  });
  // adi: quién. adios: la ficha de quien se despide. memoria: todos los que se recuerdan. carta: la de la familia, un mes después
  G.extras.push(() => ({ adi: 0, adios: null, adiMes: -9, memoria: [], carta: null }));

  const PRIMERO = 2, ENTRE = 6; // tercer pueblo, y al menos seis meses entre una y otra
  const cabe = S => !S.sinAdios && !S.semana && !S.adi && !S.abre && (S.nivel === 'libre' || S.nivel >= PRIMERO) && S.mes >= 4 && S.mes - S.adiMes >= ENTRE && S.res.length >= 10;
  // Mayor, a gusto y con su historia contada. Nadie casado, con romance, enfermo o con algo a medias
  function puede(S, r) {
    const c = S.cu, a = S.amor && S.amor.f < 2 ? [S.amor.a, S.amor.b] : []; return !r.esp && r.k === 'r' && r.conoce && r.vec != null && r.hab && !r.ach && !(r.bar > 0) && r.edad >= 80 && r.sat > 50 && !r.casado && !a.includes(r.id) && c.llama !== r.id && !(c.a && (c.a.id === r.id || c.a.id2 === r.id)) && !c.cola.some(e => e.a === r.id || e.b === r.id) && S.cumple !== r.id;
  }
  G.cierre.push(S => { if (!cabe(S) || azar(S) > .16) return; const L = casa(S).filter(r => puede(S, r)); if (L.length) S.adi = uno(S, L).id; });

  function despide(S, r) {
    M.soltar(S, r); S.res = S.res.filter(q => q !== r); for (const q of S.res) if (q.amigo === r.id) q.amigo = 0; if (S.cu.cruce >= 0) { S.cu.cruce = -1; S.cu.llama = 0; }
    S.adi = 0; S.adiMes = S.mes; S.adios = { nom: r.nom, f: r.f, edad: r.edad, vec: r.vec, look: r.look, mes: S.mes, ob: 0 }; S.memoria.push(S.adios); S.carta = { m: S.mes + 1, nom: r.nom, i: Math.floor(azar(S) * D.CARTAS.length) }; S.fiesta = 0; S.tRes = Math.min(S.tRes, 6); S.suceso = 'adios';
  }
  G.paso.push(S => {
    if (!S.adi && !S.carta || S.suceso || S.reto || S.juego || S.duelo || S.visita || S.abre || !M.libre(S)) return; const h = M.hora(S);
    if (S.adi) { const r = quien(S, S.adi); if (S.sinAdios || !r || !puede(S, r)) { S.adi = 0; return; } if (h > 8.5 && h < 13 && S.via.est !== 'fuera' && S.via.est !== 'reune') despide(S, r); }
    else if (S.mes >= S.carta.m && h > 11 && h < 18) { if (S.sinAdios) S.carta = null; else S.suceso = 'carta'; }
  });

  // Dónde poner el árbol o el recuerdo: libre, cerca de la entrada y sin estorbar
  function sitio(S, t) {
    const e = entrada(S), L = [], f = D.OBJETOS[t].fuera; S.regalos[t] = 1; const y0 = f ? e.y | 0 : 0, y1 = f ? S.def.H - 3 : (e.y | 0) + 1;
    for (let y = y0; y < y1; y++) for (let x = Math.max(0, (e.x | 0) - 14); x < Math.min(S.def.W, (e.x | 0) + 15); x++) { const d = Math.hypot(x - e.x, (y - e.y) * (f ? 2 : 1.2)); if (d < 2.6 || d > 15) continue;
      // ni detrás del rótulo de la casa, ni pegado a otro árbol, ni tapado por una pared de delante
      const T = S.M, k = f ? (Math.abs(x + .5 - S.def.pu) < 3.6 && y - e.y < 7 ? 20 : 0) + (S.objs.some(o => Math.hypot(o.x - x, o.y - y) < 1.6) ? 6 : 0) : (T.mN[T.N(x, y + 1)] ? 4 : 0) + (T.mW[T.O(x + 1, y)] ? 4 : 0) + (T.mN[T.N(x, y + 2)] ? 2 : 0); L.push([d + k, x, y]); } L.sort((a, b) => a[0] - b[0]);
    const r = L.find(([, x, y]) => !sePuede(S, 'obj', { t, x, y })); delete S.regalos[t]; return r ? { x: r[1], y: r[2] } : null;
  }
  function recuerda(S, t) {
    const a = S.adios, otro = t === 'arbolito' ? 'memoria' : 'arbolito'; let k = t, c = sitio(S, t); if (!c) { k = otro; c = sitio(S, otro); }
    if (c) { const id = ++S.uid; S.objs.push({ id, t: k, x: c.x, y: c.y, occ: [], pocc: [], vec: a.vec, nom: a.nom }); a.ob = id; rehacer(S); }
    S.fama = lim(S.fama + 2, 0, 100); S.mega = `Esta tarde merendamos todos juntos, sin prisa. Por ${baja(a.nom)}.`; S.info = { tx: !c ? 'Reme ha escrito su nombre en la primera página del libro de la casa.' : k === 'arbolito' ? 'Lo han plantado entre todos, cada cual con un poco de tierra. El árbol lleva su nombre.' : 'Está cerca de recepción, donde se ve al entrar. Hay quien lo toca al pasar.' }; S.suceso = 'adiosR';
  }
  const baja = n => n.replace(/^Do/, 'do');
  // Un recuerdo se puede cambiar de sitio, no vender
  function mudar(S, id, x, y) {
    const o = S.objs.find(q => q.id === id); if (!o) return 'No está'; const err = prueba(S, o, x, y); if (err) return err; o.x = x; o.y = y; rehacer(S); return '';
  }
  function prueba(S, o, x, y) { if (o.x === x && o.y === y) return ''; const T = { ...S, objs: S.objs.filter(q => q !== o), regalos: { ...S.regalos, [o.t]: 1 } }; Object.defineProperty(T, 'def', { value: S.def }); rehacer(T); return sePuede(T, 'obj', { t: o.t, x, y }); }

  SUCESOS.adios = { q: 'adios', ti: '', tx: S => { const a = S.adios; return a ? `Se ha ido esta noche, en su cama y mientras dormía. Tenía ${a.edad} años.` : ''; }, nota: S => S.adios ? D.ADIOS[S.adios.vec][1] : '', op: S => [['Plantar un árbol con su nombre', S => recuerda(S, 'arbolito')], [`Poner ${S.adios ? D.ADIOS[S.adios.vec][0] : 'su foto'} junto a recepción`, S => recuerda(S, 'memoria')]] };
  SUCESOS.adios.op = (f => S => f(S).map(([n, h]) => [n.replace('Poner a ', 'Dejar a '), S => S.adios && h(S)]))(SUCESOS.adios.op);
  SUCESOS.adiosR = { q: 'adios', ti: '', tx: S => S.info.tx || '', op: [['Seguir', () => { }]] };
  SUCESOS.carta = { q: 'adios', ti: '', tx: S => S.carta ? D.CARTAS[S.carta.i] : '', op: [['Ponerla en recepción', S => { S.carta = null; S.fama = lim(S.fama + 3, 0, 100); for (const r of casa(S)) r.sat = lim(r.sat + 4, 0, 100); }]] };
  Object.assign(M, { mudar, pruebaMudar: prueba, puedeDespedirse: puede });
})();
