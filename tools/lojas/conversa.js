/* Tira a imagem de conversa (conversa.html) nos tamanhos das lojas. Rode da raiz: node tools/lojas/conversa.js
   As fontes brico.ttf e inst500.ttf (Bricolage Grotesque 700, Instrument Sans 500) ficam em TRAB (padrão /tmp/lj), copiadas para perto do html. */
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const TRAB = process.env.TRAB || '/tmp/lj';
const html = path.join(TRAB, 'conversa.html');
fs.copyFileSync(path.join(__dirname, 'conversa.html'), html);
// [pasta, largura, altura, escala, variáveis]
const TAMANHOS = [
  ['iphone-6.9', 440, 956, 3, { pt: 16, fh: 7.2, mt: 9, gap: 2.6, fb: 4, pb: 2.9, rb: 5.2, fa: 7.4, fq: 3.2 }],
  ['ipad-13', 1032, 1376, 2, { pt: 8, fh: 6, mt: 6, gap: 1.9, fb: 3, pb: 2, rb: 3.4, fa: 5, fq: 2.3 }],
  ['play-celular', 360, 640, 3, { pt: 8, fh: 7, mt: 5, gap: 1.8, fb: 3.5, pb: 2.4, rb: 4.6, fa: 6.4, fq: 2.8 }],
];
(async () => {
  const b = await chromium.launch();
  for (const [pasta, w, h, dpr, v] of TAMANHOS) {
    const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: dpr });
    await p.goto('file://' + html);
    await p.addStyleTag({ content: `:root{--w:${w}px;--wpx:${w}px;--hpx:${h}px;${Object.entries(v).map(([k, x]) => `--${k}:${x}`).join(';')}}` });
    await p.evaluate(() => document.fonts.ready);
    const saida = `lojas/imagens/${pasta}/00-conversa-baloes.png`;
    await p.screenshot({ path: saida });
    console.log(saida);
    await p.close();
  }
  await b.close();
})();
