/* Service worker do Nivo na web (o mesmo esquema do Homya):
   - A página (index.html) vem da rede primeiro (até 3 s); sem internet ou demorando, vem da cópia guardada.
     Assim a versão publicada aparece na hora (a 1ª versão abria a cópia velha e só recarregava uma vez por sessão).
   - Os arquivos com hash no nome (/_expo/static, /assets) vêm da cópia, porque não mudam.
   - Ícones e manifest: rede primeiro, cópia sem internet. Outras origens passam direto. */
const CACHE = 'nivo-web-2'; // 2: a página passou a vir da rede primeiro
const PAGINA = '/';

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.add(PAGINA)).catch(() => {}).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()),
  );
});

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
    const copia = () => caches.match(PAGINA).then(c => c || Response.error());
    const rede = fetch(PAGINA, { cache: 'no-store' }).then(r => guardar(PAGINA, r));
    const espera = new Promise(ok => setTimeout(ok, 3000)).then(() => caches.match(PAGINA));
    e.respondWith(Promise.race([rede, espera.then(c => c || rede)]).catch(copia).then(r => r || copia()));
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
