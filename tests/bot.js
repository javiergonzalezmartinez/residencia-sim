// Juega sola siguiendo los consejos de Reme. Sirve para comprobar que cada pueblo se puede ganar.
const M = require('../js/motor.js'), D = require('../js/datos.js');
function jugar(nivel, sem = 3, topeMeses = 40, ver = 0, op = {}) {
  const S = M.nueva(nivel, sem, op); let az = sem * 7919 + 1; const azar = () => (az = az * 16807 % 2147483647) / 2147483647; let reloj = 0, mes = -1, noSitio = 0;
  const contrata = p => { const L = S.cand.map((c, i) => [c, i]).filter(([c]) => c && c.p === p).sort((a, b) => b[0].hab - a[0].hab); return L.length && M.contratar(S, L[0][1]); };
  const pon = (t, w, h) => { const c = M.precioSala(t, w || D.SALAS[t].ini[0], h || D.SALAS[t].ini[1]); if (S.caja < c + 400) return false; const o = M.buscaSitio(S, t, w, h); if (!o) { noSitio++; const i = S.alas.findIndex((a, k) => !a && S.def.alas[k].p < S.caja - 1500); if (i >= 0) M.comprarAla(S, i); return false; } return !M.construir(S, 'sala', o); };
  while (S.mes < topeMeses && !S.final) {
    if (S.suceso) M.decidir(S, 0); if (S.duelo) M.finDuelo(S, 5 + Math.floor(azar() * 6)); if (S.juego) M.finJuego(S, M.TOPE_JUEGO[S.juego.t] * (.45 + azar() * .5));
    for (const d of [...S.dent]) if (azar() < .02) M.atrapar(S, d.id); for (const p of [...S.puntos]) if (azar() < .02) M.tocarPunto(S, p.id); for (const p of M.tocables(S)) if (azar() < .02) M.tocar(S, p);
    for (const p of M.enfermos(S)) if (azar() < .02) M.manzanilla(S, p); for (const p of S.fam) if (p.sosp && azar() < .02) M.calmar(S, p);
    for (const p of [...S.palomas]) if (azar() < .05) M.espantar(S, p.id); if (S.reto && S.reto.t === 'bostezo') for (const p of S.res) if (p.bos && azar() < .03) M.tocarBostezo(S, p);
    reloj += .1; if (reloj > 2.5) {
      reloj = 0; const c = M.consejo(S), nom = c[0];
      if (c[1] === 'construir' && c[2] !== 'objs') { if (c[3] === 'dorm') { if (M.camas(S) < (S.def.meta.res || 30) + 4 && !pon('dorm', 3, 3)) pon('dorm', 2, 2); } else pon(c[3]); }
      else if (c[1] === 'personal') { const fijos = M.gastosMes(S).sueldos; if (S.caja > 900 || !M.cuantos(S, c[2])) contrata(c[2]); }
      else if (c[1] === 'ala') M.comprarAla(S, c[2]); else if (c[1] === 'lugar') M.demoler(S, 'sala', c[2]);
      else if (c[1] === 'gestion' && c[2] === 'cocina') { M.tirar(S); if (!M.raciones(S)) M.pedir(S); }
      else if (c[1] === 'gestion' && c[2] === 'dia') { if (S.cd.ruta !== 'cortijos') S.cd.ruta = S.cd.ruta === 'barrio' ? 'pueblo' : 'cortijos'; else if (S.caja > 6000) M.comprarFurgo(S); }
      else if (c[1] === 'gestion' && c[2] === 'viajes') { const K = Object.keys(D.DESTINOS); M.planear(S, { d: K[S.mes % K.length], gorras: 1, bocas: 1 }); }
      else if (c[3] === 'tarifa') S.precio = 1.2; else if (c[1] === 'gestion') M.credito(S, 5000);
      else if (c[2] === 'objs' || c[1] === 'objetivos') { // adornos y peticiones
        const p = S.peti && !S.peti.hecha && D.PETICIONES[S.peti.k], e = M.entrada(S), camp = S.M.campo(e.x | 0, e.y | 0), abre = M.abiertas(S.nivel, 'objs');
        const t = c[3] || (p && p.f === 'clima' ? 'clima' : 'maceta'), hay = S.objs.filter(o => o.t === t).length, tope = t === 'clima' ? 8 : p && p.f === 'plantas' ? 6 : 2; if (p && p.f === 'furgos' && S.caja > 9000) M.comprarFurgo(S);
        if (abre.includes(t) && S.caja > 1500 && hay < tope) { const L = []; for (const [x, y, w, h] of M.rects(S)) for (let i = x; i < x + w; i++) for (let j = y; j < y + h; j++) { const k = S.M.N(i, j); if (S.M.sala[k] >= 0 || camp[k] < 3) continue; const m = (S.M.mN[k] ? 1 : 0) + (S.M.mN[S.M.N(i, j + 1)] ? 1 : 0) + (S.M.mW[S.M.O(i, j)] ? 1 : 0) + (S.M.mW[S.M.O(i + 1, j)] ? 1 : 0); const lejos = Math.min(9, ...S.objs.filter(o => o.t === t).map(o => Math.hypot(o.x - i, o.y - j))); L.push([m * 3 + (t === 'clima' ? lejos : 0), i, j]); } L.sort((a, b) => b[0] - a[0]); for (const [, x, y] of L.slice(0, 30)) if (!M.sePuede(S, 'obj', { t, x, y })) { M.construir(S, 'obj', { t, x, y }); break; } }
        if (p && p.f === 'patio' && !M.cuenta(S, 'patio')) pon('patio'); if (M.camas(S) - S.res.length < 2 && M.camas(S) < (S.def.meta.res || 30) + 4) pon('dorm', 3, 3);  if (p && p.f === 'asientos') pon('comedor', 6, 5);
      }
      if (S.caja < -500) M.credito(S, 5000);
      if (S.def.meta.inventos && !M.cuantos(S, 'san')) contrata('san');
      if (S.mes !== mes) { mes = S.mes; const h = S.hist.at(-1); if (ver && h) console.log(`m${S.mes} caja ${Math.round(S.caja)} neto ${Math.round(h.neto)} (cuotas ${h.cuotas} curas ${h.curas} sueldos ${h.sueldos}) res ${S.res.length}/${M.camas(S)} vis ${S.vis.length} curas ${S.curas} idos ${S.idos} fama ${S.fama.toFixed(0)} sat ${M.satisfaccion(S).toFixed(0)} plant ${S.plant.length} [${Object.keys(D.PUESTOS).map(p => M.cuantos(S, p))}] mugre ${S.mugre.length} salas ${S.salas.length} rotas ${S.salas.filter(o => o.rota).length} inv ${S.inv.hechos.length} peti ${S.peti ? S.peti.hecha : '-'} | plat ${S.coc.platos} rac ${M.raciones(S)}/${M.necesidad(S)} sin ${S.coc.sin} tir ${S.coc.tirado} bro ${S.coc.brotes} com ${h.comida} | usu ${S.cd.usu.length} conf ${S.cd.usu.map(u => Math.round(u.conf))} dia ${h.dia} vec ${S.cd.vecinos} | fam ${S.fa.n} media ${(S.fa.suma / Math.max(1, S.fa.n)).toFixed(1)} buenas ${S.fa.buenas} | fie ${S.fiestas} bod ${S.bodas} via ${S.via.n} ${S.via.est} noc ${S.cuentas.noct || 0} tor ${S.torneos} asc ${S.asc.uso | 0}${S.asc.rota ? 'R' : ''} | ${nom}`); }
    }
    M.paso(S, .1); S.fx.length = 0;
  }
  return S;
}
module.exports = { jugar };
if (require.main === module) { const a = process.argv.slice(2), L = a[0] === 'todos' ? D.NIVELES.map((_, i) => i) : [+a[0] || 0]; for (const n of L) { const t = Date.now(), S = jugar(n, +a[1] || 3, +a[2] || 40, a[0] !== 'todos'); console.log(`${n + 1}. ${S.def.n}: ${S.final || 'sin acabar'} en ${S.mes} meses (oro ${S.def.oro}, plata ${S.def.plata}) · ` + M.objetivos(S).map(o => o[0] + ' ' + Math.floor(o[1]) + '/' + o[2]).join(', ') + ` · ${Date.now() - t} ms`); } }
