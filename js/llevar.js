/* Llevarse la partida: la convierte en un código de texto y lo vuelve a leer.
   El código puede venir de cualquiera, así que se limpia antes de usarlo. No toca la pantalla. */
const Llevar = (() => {
  'use strict';
  const MAX = 4e6, DE_AJ = ['prog', 'album', 'logros', 'historias', 'cruces', 'equipo', 'semanas'], hayC = () => typeof CompressionStream === 'function' && typeof DecompressionStream === 'function';
  const a64 = b => { let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const de64 = t => { const s = atob(t.replace(/-/g, '+').replace(/_/g, '/')), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b; };
  async function pasa(bytes, flujo) {
    const w = flujo.writable.getWriter(); w.write(bytes).catch(() => { }); w.close().catch(() => { }); const r = flujo.readable.getReader(), L = []; let n = 0;
    for (; ;) { const { done, value } = await r.read(); if (done) break; n += value.length; if (n > MAX) { r.cancel().catch(() => { }); throw new Error('grande'); } L.push(value); } const o = new Uint8Array(n); let i = 0; for (const v of L) { o.set(v, i); i += v.length; } return o;
  }
  // Fuera etiquetas y comillas de los textos y de los nombres de las propiedades
  const limpia = (v, h = 0) => {
    if (h > 14) return null; if (typeof v === 'string') return v.replace(/</g, '‹').replace(/>/g, '›').replace(/"/g, '”').replace(/`/g, '’').slice(0, 2000); if (Array.isArray(v)) return v.map(x => limpia(x, h + 1)); if (!v || typeof v !== 'object') return v;
    const o = {}; for (const k of Object.keys(v)) if (!['__proto__', 'constructor', 'prototype'].includes(k) && /^[\w-]{1,40}$|^[\wáéíóúüñÁÉÍÓÚÜÑ .'’-]{1,60}$/.test(k)) o[k] = limpia(v[k], h + 1); return o;
  };
  async function empaca(aj, partida) {
    const d = { v: 1, aj: Object.fromEntries(DE_AJ.filter(k => aj[k]).map(k => [k, aj[k]])), partida: partida ? JSON.parse(partida) : null }, b = new TextEncoder().encode(JSON.stringify(d));
    return hayC() ? 'ACHAQUE1.' + a64(await pasa(b, new CompressionStream('deflate-raw'))) : 'ACHAQUE0.' + a64(b);
  }
  async function abre(tx) { // null si no es un código o está cortado
    const m = /ACHAQUE([01])\.([\w-]+)/.exec(String(tx || '').replace(/\s+/g, '')); if (!m || m[2].length > MAX || m[1] === '1' && !hayC()) return null;
    try { let b = de64(m[2]); if (m[1] === '1') b = await pasa(b, new DecompressionStream('deflate-raw')); const d = limpia(JSON.parse(new TextDecoder().decode(b))); return d && d.v === 1 && d.aj && typeof d.aj === 'object' ? { aj: d.aj, partida: d.partida || null } : null; } catch (e) { return null; }
  }
  // Suma lo que trae a lo que ya hay: nunca quita estrellas, vecinos ni logros
  function junta(aj, x) {
    const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {}, num = v => Math.max(0, Math.min(3, Math.floor(+v) || 0)); aj.prog = aj.prog || []; if (Array.isArray(x.prog)) x.prog.slice(0, 40).forEach((e, i) => { if (num(e) > (aj.prog[i] || 0)) aj.prog[i] = num(e); });
    x = { ...x }; for (const k of ['album', 'equipo']) x[k] = Object.fromEntries(Object.entries(obj(x[k])).filter(([, v]) => v && typeof v === 'object' && v.l && typeof v.l === 'object')); // sin aspecto no hay quien los dibuje
    for (const k of ['album', 'logros', 'historias', 'cruces', 'equipo']) aj[k] = { ...obj(x[k]), ...obj(aj[k]) }; const s = { ...obj(aj.semanas) }; for (const [k, v] of Object.entries(obj(x.semanas))) s[k] = Math.max(num(s[k]), num(v)); if (Object.keys(s).length) aj.semanas = s; return aj;
  }
  return { empaca, abre, junta, limpia };
})();
if (typeof module !== 'undefined') module.exports = Llevar;
