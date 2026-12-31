/* Para jugar sin conexión. Con red, manda siempre lo último que haya en la web y se guarda una copia;
   sin red, se usa la copia. No hay que cambiar nada aquí al tocar el juego, salvo la lista si se añade un archivo. */
const COPIA = 'achaque-mate-2', LETRAS = 'achaque-mate-letras';
const ARCHIVOS = [
  './', 'css/estilos.css', 'manifest.webmanifest', 'iconos/icono-180.png', 'iconos/icono-192.png', 'iconos/icono-512.png',
  'js/datos.js', 'js/cosas.js', 'js/gente.js', 'js/cruces.js', 'js/muebles.js', 'js/motor.js', 'js/vida.js', 'js/cuentos.js', 'js/adios.js', 'js/pincel.js', 'js/detalles.js', 'js/dibujo.js',
  'js/terreno.js', 'js/retratos.js', 'js/pueblos.js', 'js/musica.js', 'js/juegos.js', 'js/escena.js', 'js/foto.js', 'js/llevar.js', 'js/juego.js'
];

const TIPOS = 'https://fonts.googleapis.com/css2?family=Baloo+2:wght@500..800&family=Nunito+Sans:wght@400..800&display=swap';
// Las tipografías se guardan ya en la primera visita. Si fallan, el juego sigue con las del móvil
async function guardaLetras() {
  const c = await caches.open(LETRAS), q = await fetch(TIPOS); if (!q.ok) return; const t = await q.clone().text(); await c.put(TIPOS, q);
  const L = t.split('/*').filter(b => /^ latin \*\//.test(b)).flatMap(b => [...b.matchAll(/url\((https:[^)]+)\)/g)].map(m => m[1])); await Promise.all([...new Set(L)].map(async f => { const v = await fetch(f); if (v.ok) await c.put(f, v); }));
}

self.addEventListener('install', e => e.waitUntil(caches.open(COPIA).then(c => c.addAll(ARCHIVOS.map(u => new Request(u, { cache: 'reload' })))).then(() => guardaLetras().catch(() => { })).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(L => Promise.all(L.filter(k => k.startsWith('achaque-mate') && k !== COPIA && k !== LETRAS).map(k => caches.delete(k)))).then(() => self.clients.claim())));

const guardada = async r => (await caches.match(r, { ignoreSearch: true })) || (r.mode === 'navigate' ? caches.match('./') : undefined);
async function deLaRed(r) {
  try {
    const q = await fetch(r.mode === 'navigate' ? r : new Request(r, { cache: 'no-cache' })); if (q.ok) { const c = await caches.open(COPIA); await c.put(r.mode === 'navigate' ? './' : r, q.clone()); } return q;
  } catch (x) { return (await guardada(r)) || Response.error(); }
}
async function letras(r) { // tipografías: no cambian, así que primero la copia
  const c = await caches.open(LETRAS), v = await c.match(r); if (v) return v; const q = await fetch(r); if (q.ok || q.type === 'opaque') c.put(r, q.clone()); return q;
}
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET') return;
  if (/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) return e.respondWith(letras(r));
  if (u.origin === location.origin && u.href.startsWith(self.registration.scope)) e.respondWith(deLaRed(r));
});
