/* La foto de la residencia: la escena, su nombre, las estrellas y cómo va. Se monta en un lienzo y sale como JPG. */
const Foto = (() => {
  'use strict';
  const { elipse, placa, poli } = Pincel, M = Motor, W = 1200, H = 1500, ALTO = 1024;
  const CAL = '#fbfbf7', VERDE = '#0f5a45', AZUL = '#1f51a5', AL = '#f0b429', TINTA = '#142f27', SUAVE = '#54695f', BU = '#c2246c';
  const LUCES = { ahora: ['Como está', 0], dia: ['De día', .3], tarde: ['Atardecer', .635], noche: ['De noche', .82] };
  const letra = (n, q = 800) => `${q} ${n}px 'Baloo 2', 'Trebuchet MS', sans-serif`;
  const cabe = (g, tx, an, n) => { do g.font = letra(n); while (g.measureText(tx).width > an && --n > 20); return n; };
  const imagen = svg => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="440" ')); });
  const estrella = (g, x, y, r, llena) => { const P = []; for (let i = 0; i < 10; i++) { const q = i & 1 ? r * .46 : r, a = i * .62832; P.push([x + Math.sin(a) * q, y - Math.cos(a) * q]); } g.lineJoin = 'round'; g.lineWidth = r * .24; g.strokeStyle = llena ? '#c98a12' : '#c3cfc6'; poli(g, P, llena ? AL : '#e6ede6'); g.stroke(); poli(g, P, llena ? AL : '#eef2ea'); if (llena) elipse(g, x - r * .22, y - r * .2, r * .16, r * .1, '#fff3c0'); };
  // Lo que dice Reme, según cómo vaya la cosa
  function frase(S) {
    const n = S.res.length, a = M.satisfaccion(S), v = S.salas.filter(o => o.est).length;
    if (!n) return 'Aún no ha venido nadie, pero ya he hecho café.'; if (S.fiesta > 0) return 'Hoy no se trabaja. Bueno, yo sí.'; if (M.duermeGato(S)) return 'El gato ha elegido sofá. Ya no es nuestro.'; if (S.caja < 0) return 'Vamos justos de dinero, pero de croquetas no.';
    if (a > 76) return `${n} residentes y ni una queja. Bueno, una.`; if (v > 7) return 'El color de las paredes lo elegí yo. En parte.'; if (S.curas > 120) return `${S.curas} achaques menos. El mío no cuenta.`; if (S.fama > 80) return 'Nos conocen hasta en el pueblo de al lado.'; return 'Pasad, que hay sitio y acabo de fregar.';
  }
  function logo(g, x, y, n) { g.save(); g.lineJoin = 'round'; g.textAlign = 'left'; g.font = letra(n); g.strokeStyle = VERDE; g.lineWidth = n * .24; g.strokeText('Achaque', x, y); g.strokeText('mate', x + n * .84, y + n * .82); g.fillStyle = '#fff'; g.fillText('Achaque', x, y); g.fillStyle = AL; g.fillText('mate', x + n * .84, y + n * .82); g.restore(); }

  async function monta(S, { toda, luz, estrellas, lugar }) {
    try { await document.fonts.load(letra(80)); await document.fonts.load("700 30px 'Nunito Sans'"); } catch (e) { /* con la letra que haya */ }
    const reme = await imagen(Retratos.svg('reme', M.satisfaccion(S) > 40 ? 'bien' : '')), q = LUCES[luz][1], t0 = S.t; let esc; try { if (q) S.t = M.DIA * q; esc = Escena.foto(W, ALTO, toda); } finally { S.t = t0; }
    const c = Pincel.lienzo(W, H), g = c.getContext('2d'), nom = M.nombre(S); g.fillStyle = CAL; g.fillRect(0, 0, W, H); g.drawImage(esc, 0, 0); const s = g.createLinearGradient(0, 0, 0, 230); s.addColorStop(0, 'rgba(15,60,46,.42)'); s.addColorStop(1, 'rgba(15,60,46,0)'); g.fillStyle = s; g.fillRect(0, 0, W, 230); logo(g, 44, 104, 78);
    // zócalo de azulejo entre la escena y el rótulo
    g.fillStyle = '#ffffff'; g.fillRect(0, ALTO - 26, W, 60); g.fillStyle = AZUL; g.fillRect(0, ALTO - 18, W, 44); for (let i = 0; i < 26; i++) { const x = i * 48 + 0, y = ALTO + 4; poli(g, [[x, y], [x + 24, y - 19], [x + 48, y], [x + 24, y + 19]], i % 2 ? '#ffffff' : AL); poli(g, [[x + 12, y], [x + 24, y - 9], [x + 36, y], [x + 24, y + 9]], i % 2 ? BU : AZUL); }
    if (reme) { g.save(); g.beginPath(); g.roundRect(48, ALTO + 66, 210, 231, 30); g.clip(); g.drawImage(reme, 48, ALTO + 66, 210, 231); g.restore(); g.lineWidth = 7; g.strokeStyle = AL; g.beginPath(); g.roundRect(48, ALTO + 66, 210, 231, 30); g.stroke(); }
    if (estrellas > 0) { const an = 330; g.save(); g.shadowColor = 'rgba(20,47,39,.35)'; g.shadowBlur = 24; g.shadowOffsetY = 8; placa(g, W - an - 44, ALTO - 78, an, 128, 40, CAL); g.restore(); for (let i = 0; i < 3; i++) estrella(g, W - an - 44 + 65 + i * 100, ALTO - 12 - (i === 1 ? 6 : 0), i === 1 ? 47 : 39, i < estrellas); }
    const X = 300, an = W - X - 48; g.textAlign = 'left'; g.fillStyle = VERDE; const n = cabe(g, nom, an, 96); g.fillText(nom, X, ALTO + 128 + n * .1); g.fillStyle = SUAVE; g.font = "700 34px 'Nunito Sans', sans-serif"; g.fillText(lugar, X, ALTO + 186); g.fillStyle = TINTA; g.font = "600 34px 'Nunito Sans', sans-serif"; const pa = ('«' + frase(S) + '»').split(' '); let li = '', y = ALTO + 242; for (const w of pa) { if (g.measureText(li + w).width > an) { g.fillText(li.trim(), X, y); y += 42; li = ''; } li += w + ' '; } g.fillText(li.trim(), X, y);
    const D = [[S.res.length, S.res.length === 1 ? 'residente' : 'residentes'], [S.curas, 'achaques curados'], [Math.round(S.fama), 'de fama'], [Math.round(M.satisfaccion(S)), 'de ánimo']]; g.textAlign = 'center'; D.forEach(([v, tx], i) => { const cx = 48 + (W - 96) / 4 * (i + .5), y = ALTO + 330; placa(g, cx - 130, y, 260, 120, 24, '#e9f0e8'); g.fillStyle = AZUL; g.font = letra(62); g.fillText(M.miles(v), cx, y + 68); g.fillStyle = SUAVE; g.font = "700 25px 'Nunito Sans', sans-serif"; g.fillText(tx, cx, y + 101); });
    return c;
  }
  const aJpg = c => new Promise(ok => c.toBlob(ok, 'image/jpeg', .9));
  return { monta, aJpg, LUCES };
})();
