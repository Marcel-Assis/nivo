/* Service worker do Nivo na web (o mesmo esquema do Homya):
   - A página (index.html) abre na hora pela cópia guardada e a nova é buscada por trás; se mudou, avisa a página
     (src/lib/pwa.ts recarrega uma vez), para ninguém ficar numa versão velha.
   - Os arquivos com hash no nome (/_expo/static, /assets) vêm da cópia, porque não mudam.
   - Ícones e manifest: rede primeiro, cópia sem internet. Outras origens passam direto. */
const CACHE = 'nivo-web-1';
const PAGINA = '/';

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.add(PAGINA)).catch(() => {}).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()),
  );
});

const avisar = () => self.clients.matchAll({ type: 'window' }).then(ws => ws.forEach(w => w.postMessage({ tipo: 'nova-versao' })));

const guardar = (chave, r) => {
  if (r && r.ok && r.type === 'basic') {
    const copia = r.clone();
    caches.open(CACHE).then(c => c.put(chave, copia));
  }
  return r;
};

self.addEventListener('fetch', e => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;

  if (req.mode === 'navigate') {
    const rede = fetch(PAGINA, { cache: 'no-store' });
    const copia = caches.match(PAGINA);
    e.respondWith(copia.then(c => c || rede.then(r => r.clone())).catch(() => copia.then(c => c || Response.error())));
    e.waitUntil(
      Promise.all([copia, rede])
        .then(async ([c, r]) => {
          if (!r.ok || r.type !== 'basic') return;
          const depois = await r.clone().text();
          const antes = c ? await c.clone().text() : depois;
          await caches.open(CACHE).then(x => x.put(PAGINA, r));
          if (depois !== antes) avisar();
        })
        .catch(() => {}),
    );
    return;
  }

  if (url.pathname.startsWith('/_expo/static/') || url.pathname.startsWith('/assets/')) {
    /* um arquivo que saiu do site volta como a página (o site responde qualquer endereço com ela): vira 404 e não fica guardado */
    const sumiu = r => ((r.headers.get('content-type') || '').includes('text/html') ? new Response('', { status: 404 }) : r);
    e.respondWith(caches.match(req).then(c => c || fetch(req).then(r => guardar(req, sumiu(r)))));
    return;
  }

  if (url.pathname.startsWith('/icons/') || url.pathname === '/manifest.json' || url.pathname === '/favicon.png') {
    e.respondWith(fetch(req).then(r => guardar(req, r)).catch(() => caches.match(req).then(c => c || Response.error())));
  }
});
