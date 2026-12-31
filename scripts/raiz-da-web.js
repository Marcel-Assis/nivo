/* Depois do export: a web fica em dist/nivo (homya.app/nivo/* chega aqui com o caminho inteiro) e a raiz ganha só o que o endereço
   antigo (nivo.marcel-hrzn.workers.dev) e o Cloudflare pedem: a página (também a resposta de qualquer endereço que não é arquivo),
   o service worker que os navegadores antigos já registraram, a versão que o app antigo confere, o manifest e os cabeçalhos. */
const fs = require('node:fs');
const path = require('node:path');
const dist = path.join(__dirname, '..', 'dist');
for (const f of ['index.html', 'sw.js', 'versao.json', 'manifest.json', 'favicon.png']) fs.copyFileSync(path.join(dist, 'nivo', f), path.join(dist, f));
fs.renameSync(path.join(dist, 'nivo', '_headers'), path.join(dist, '_headers'));
